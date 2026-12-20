import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Headphones,
  HelpCircle,
  Keyboard,
  Languages,
  Link2,
  MessageSquare,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  Search,
  Send,
  SkipForward,
  Sparkles,
  Square,
  StepForward,
  Video,
  Volume2,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
import { getCategoryBentoStyle, getCategoryImage, getShadowingLessonImage } from '../data/mediaImages';
import { YOUTUBE_ENGLISH_CHANNELS } from '../data/shadowingBank';
import {
  ActivityProgressRecord,
  CefrLevel,
  LanguageMode,
  PronunciationFeedback,
  ShadowingLessonData,
  VoiceAccent,
  VoiceGender,
} from '../types';
import {
  apiPost,
  buildLineSpeechStyle,
  cancelActiveMicRecording,
  formatTimeDisplay,
  getVoicePreferences,
  parseMediaUrl,
  pauseActiveAudio,
  playCompletionChime,
  playTtsAudio,
  prefetchTtsClips,
  RecordingSession,
  resumeActiveAudio,
  setVoicePreferences,
  startMicRecording,
  stopActiveAudio,
} from '../utils/audio';
import { ClickableTranscript } from './ClickableTranscript';
import { CategoryArtwork, FeatureCardArtwork } from './MascotIllustrations';
import { PronunciationResultPanel } from './PronunciationResultPanel';
import { WaveformMeter } from './WaveformMeter';
import { findCachedShadowingLesson } from '../utils/shadowingCache';
import {
  loadPracticeDraft,
  makeActivityItemId,
  savePracticeDraft,
} from '../utils/progressStorage';

interface YtPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setPlaybackRate: (rate: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  destroy: () => void;
}

interface YtNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (ev: { target: YtPlayerInstance }) => void;
        onStateChange?: (ev: { data: number; target: YtPlayerInstance }) => void;
        onError?: () => void;
      };
    },
  ) => YtPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YtNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YtNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YtNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YtNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        ytApiPromise = null;
        reject(new Error('YouTube API failed to initialize'));
      }
    };

    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        ytApiPromise = null;
        reject(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(tag);
    }

    window.setTimeout(() => {
      if (window.YT?.Player) {
        resolve(window.YT);
      }
    }, 4500);
  });

  return ytApiPromise;
}

interface MediaShadowingViewProps {
  lessons: ShadowingLessonData[];
  initialPracticeTab?: 'shadowing' | 'dictation' | 'qa';
  activityProgressMap?: Record<string, ActivityProgressRecord>;
  progressScopeKey?: string;
  languageMode?: LanguageMode;
  onChangeLanguageMode?: (mode: LanguageMode) => void;
  onSaveLesson: (lesson: ShadowingLessonData) => Promise<void>;
  onSaveActivityProgress?: (
    record: Omit<ActivityProgressRecord, 'itemId' | 'updatedAtMs'> & { rawId: string },
  ) => Promise<void>;
  onLookupWord: (word: string, context: string) => void;
}

interface DictationDiffWord {
  target: string;
  matched: boolean;
  typed?: string;
}

interface DictationCheckResult {
  accuracy: number;
  words: DictationDiffWord[];
  userText: string;
}

interface ShadowingLineScoreItem {
  score: number;
  ipaAccuracyPercent: number;
  heardText: string;
  missingWords: string[];
  summaryVi: string;
}

interface ShadowingSessionEvaluation {
  overallScore: number;
  completionPercent: number;
  practicedCount: number;
  totalLines: number;
  pronunciationAvg: number;
  summaryVi: string;
  strengthsVi: string[];
  improvementsVi: string[];
  recommendedRetryIndices: number[];
}

interface DictationAidUsage {
  hintedWords: number;
  revealedAnswer: boolean;
}

interface DictationSubmissionEvaluation {
  score: number;
  selfCompletedPercent: number;
  accuracyPercent: number;
  completedSentences: number;
  totalSentences: number;
  summaryVi: string;
  commonWeaknessesVi: string[];
  improvementPlanVi: string[];
}

interface MaskedWordChar {
  char: string;
  isMaskTarget: boolean;
  revealed: boolean;
}

interface MaskedWordToken {
  rawTarget: string;
  chars: MaskedWordChar[];
  fullyMatched: boolean;
  isActive: boolean;
  hasTypo: boolean;
}

interface MaskedSentenceState {
  tokens: MaskedWordToken[];
  revealedChars: number;
  totalMaskChars: number;
  matchedWordsCount: number;
  activeWordIndex: number;
  isComplete: boolean;
  hasActiveTypo: boolean;
}

function buildMaskedDictationState(targetSentence: string, userAttempt: string): MaskedSentenceState {
  const rawTokens = targetSentence.trim().split(/\s+/).filter(Boolean);
  const endsWithSpace = /\s$/.test(userAttempt);
  const typedRawTokens = userAttempt.trim() ? userAttempt.trim().split(/\s+/) : [];
  const typedCleanList = typedRawTokens
    .map((tok, idx) => ({
      clean: tok.toLowerCase().replace(/[^a-z0-9]/g, ''),
      isFinished: idx < typedRawTokens.length - 1 || endsWithSpace,
    }))
    .filter((item) => item.clean.length > 0);

  const wordRevealedCounts = new Array<number>(rawTokens.length).fill(0);
  const wordTypos = new Array<boolean>(rawTokens.length).fill(false);
  const wordCleans = rawTokens.map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, ''));

  let cursor = 0;
  let activeIdx = 0;

  for (let tIdx = 0; tIdx < typedCleanList.length && cursor < rawTokens.length; tIdx += 1) {
    const { clean: typedClean, isFinished } = typedCleanList[tIdx];

    // Skip target tokens that contain zero alphanumeric characters (standalone punctuation)
    while (cursor < rawTokens.length && wordCleans[cursor].length === 0) {
      cursor += 1;
    }
    if (cursor >= rawTokens.length) break;

    let targetClean = wordCleans[cursor];

    // If current token doesn't start matching at cursor, check a small lookahead (1-2 words)
    // in case learner skipped a short word (e.g. "a", "the")
    if (typedClean[0] !== targetClean[0]) {
      for (let offset = 1; offset <= 2 && cursor + offset < rawTokens.length; offset += 1) {
        const ahead = wordCleans[cursor + offset];
        if (!ahead) continue;
        if (ahead === typedClean || (typedClean.length >= 3 && ahead.startsWith(typedClean))) {
          cursor += offset;
          targetClean = ahead;
          break;
        }
      }
    }

    let prefixMatch = 0;
    while (
      prefixMatch < typedClean.length &&
      prefixMatch < targetClean.length &&
      typedClean[prefixMatch] === targetClean[prefixMatch]
    ) {
      prefixMatch += 1;
    }

    wordRevealedCounts[cursor] = Math.max(wordRevealedCounts[cursor], prefixMatch);
    const exactWord = prefixMatch === targetClean.length && typedClean.length === targetClean.length;
    const wrongChar = typedClean.length > prefixMatch;
    if (wrongChar) {
      wordTypos[cursor] = true;
    }

    if (exactWord || isFinished) {
      activeIdx = Math.min(rawTokens.length - 1, cursor + (exactWord ? 1 : 0));
      if (exactWord || isFinished) {
        cursor += 1;
      }
    } else {
      activeIdx = cursor;
    }
  }

  // Ensure activeIdx points to the first unrevealed word if earlier words are already complete
  const firstUnfinished = rawTokens.findIndex((_, i) => wordRevealedCounts[i] < wordCleans[i].length);
  if (firstUnfinished >= 0 && firstUnfinished > activeIdx) {
    activeIdx = firstUnfinished;
  }

  let revealedChars = 0;
  let totalMaskChars = 0;
  let matchedWordsCount = 0;
  let hasActiveTypo = false;

  const tokens: MaskedWordToken[] = rawTokens.map((rawTarget, idx) => {
    const cleanLen = wordCleans[idx].length;
    const revCount = wordRevealedCounts[idx];
    const fullyMatched = cleanLen === 0 || revCount >= cleanLen;
    if (fullyMatched) matchedWordsCount += 1;
    if (wordTypos[idx] && !fullyMatched) hasActiveTypo = true;

    let seenMaskIdx = 0;
    const chars: MaskedWordChar[] = Array.from(rawTarget).map((ch) => {
      const isMaskTarget = /[a-zA-Z0-9]/.test(ch);
      if (!isMaskTarget) {
        return { char: ch, isMaskTarget: false, revealed: true };
      }
      totalMaskChars += 1;
      const revealed = seenMaskIdx < revCount;
      if (revealed) revealedChars += 1;
      seenMaskIdx += 1;
      return { char: ch, isMaskTarget: true, revealed };
    });

    return {
      rawTarget,
      chars,
      fullyMatched,
      isActive: idx === (firstUnfinished >= 0 ? firstUnfinished : rawTokens.length - 1) && !fullyMatched,
      hasTypo: wordTypos[idx] && !fullyMatched,
    };
  });

  return {
    tokens,
    revealedChars,
    totalMaskChars,
    matchedWordsCount,
    activeWordIndex: firstUnfinished >= 0 ? firstUnfinished : rawTokens.length - 1,
    isComplete: totalMaskChars > 0 ? revealedChars >= totalMaskChars : true,
    hasActiveTypo,
  };
}

interface LessonQaMessage {
  role: 'user' | 'ai';
  text: string;
  takeaways?: string[];
  exampleEn?: string;
  exampleVi?: string;
  followUps?: string[];
}

const LEVELS: Array<'ALL' | CefrLevel> = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'];

function normalizeWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9']/g, '');
}

function gradeDictationSentence(targetSentence: string, userAttempt: string): DictationCheckResult {
  const targetTokens = targetSentence.trim().split(/\s+/).filter(Boolean);
  const typedTokens = userAttempt.trim().split(/\s+/).filter(Boolean);

  let matchedCount = 0;
  let typedCursor = 0;

  const words: DictationDiffWord[] = targetTokens.map((tWord) => {
    const cleanTarget = normalizeWord(tWord);
    // Look ahead up to 2 words in typedTokens to handle missing/extra words gracefully
    let foundOffset = -1;
    for (let offset = 0; offset <= 2 && typedCursor + offset < typedTokens.length; offset += 1) {
      if (normalizeWord(typedTokens[typedCursor + offset]) === cleanTarget) {
        foundOffset = offset;
        break;
      }
    }

    if (foundOffset >= 0) {
      matchedCount += 1;
      const matchedTyped = typedTokens[typedCursor + foundOffset];
      typedCursor = typedCursor + foundOffset + 1;
      return { target: tWord, matched: true, typed: matchedTyped };
    }

    const fallbackTyped = typedTokens[typedCursor];
    if (fallbackTyped) {
      typedCursor += 1;
    }
    return { target: tWord, matched: false, typed: fallbackTyped };
  });

  const accuracy = targetTokens.length > 0 ? Math.round((matchedCount / targetTokens.length) * 100) : 0;
  return { accuracy, words, userText: userAttempt.trim() };
}

function computeYoutubeSegmentStartSec(
  lines: ShadowingLessonData['lines'],
  lineIdx: number,
  mode: 'shadowing' | 'dictation' | 'qa',
): number {
  const line = lines[lineIdx];
  if (!line) return 0;
  if (mode !== 'dictation') return line.startSec;
  const prevLine = lineIdx > 0 ? lines[lineIdx - 1] : null;
  const prevGap = prevLine ? Math.max(0, line.startSec - prevLine.endSec) : line.startSec;
  return Math.max(0, Number((line.startSec - Math.min(0.12, prevGap * 0.5)).toFixed(2)));
}

function computeYoutubeSegmentStopSec(
  lines: ShadowingLessonData['lines'],
  lineIdx: number,
  mode: 'shadowing' | 'dictation' | 'qa',
): number {
  const line = lines[lineIdx];
  if (!line) return 0;
  const nextLine = lines[lineIdx + 1];
  if (!nextLine) {
    return line.endSec + (mode === 'dictation' ? 0.65 : 0.45);
  }
  const gap = Math.max(0, nextLine.startSec - line.endSec);
  if (mode === 'dictation') {
    // Dictation isolates one sentence at a time: allow natural decay tail so the final word isn't clipped
    if (gap >= 0.35) {
      return line.endSec + Math.min(0.45, gap * 0.78);
    }
    return line.endSec + 0.24;
  }
  if (gap >= 0.25) {
    return line.endSec + Math.min(0.28, gap * 0.65);
  }
  return line.endSec + 0.15;
}

export const MediaShadowingView: React.FC<MediaShadowingViewProps> = ({
  lessons,
  initialPracticeTab,
  activityProgressMap = {},
  progressScopeKey = 'guest',
  languageMode: propLanguageMode,
  onChangeLanguageMode,
  onSaveLesson,
  onSaveActivityProgress,
  onLookupWord,
}) => {
  const initialVoice = getVoicePreferences();
  const [localLanguageMode, setLocalLanguageMode] = useState<LanguageMode>('bilingual');
  const effectiveLanguageMode = propLanguageMode ?? localLanguageMode;
  const setLanguageMode = (mode: LanguageMode) => {
    setLocalLanguageMode(mode);
    onChangeLanguageMode?.(mode);
  };

  // Directory / Mode State
  const [directoryMode, setDirectoryMode] = useState<'library' | 'link'>('library');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [selectedChannelFilter, setSelectedChannelFilter] = useState<string>('ALL');
  const [filterLevel, setFilterLevel] = useState<'ALL' | CefrLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const lastMediaSaveSigRef = useRef<string>('');

  // Curated YouTube Channel Live Browser State (Mode A)
  const [channelInput, setChannelInput] = useState('https://www.youtube.com/@DailyEnglishStories27/videos');
  const [activeChannelId, setActiveChannelId] = useState<string>(YOUTUBE_ENGLISH_CHANNELS[0].id);
  const [channelVideosResult, setChannelVideosResult] = useState<{
    channelId: string;
    channelTitle: string;
    videos: Array<{
      videoId: string;
      title: string;
      url: string;
      thumbnail: string;
      descriptionSnippet: string;
    }>;
  } | null>(null);
  const [loadingChannelVideos, setLoadingChannelVideos] = useState(false);
  const [channelFetchError, setChannelFetchError] = useState<string | null>(null);
  const [creatingVideoId, setCreatingVideoId] = useState<string | null>(null);
  const initialChannelLoadedRef = useRef(false);

  // Active Lesson State (null = Directory View, ShadowingLessonData = Active Practice Studio)
  const [activeLesson, setActiveLesson] = useState<ShadowingLessonData | null>(null);
  const [practiceTab, setPracticeTab] = useState<'shadowing' | 'dictation' | 'qa'>(
    initialPracticeTab ?? 'shadowing'
  );
  const [blindDictationOverlay, setBlindDictationOverlay] = useState(true);

  useEffect(() => {
    if (initialPracticeTab) {
      setPracticeTab(initialPracticeTab);
    }
  }, [initialPracticeTab]);

  // Voice Controls (US/UK + Male/Female)
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(initialVoice.accent);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(initialVoice.gender);

  // Create-from-Link Form State
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [levelInput, setLevelInput] = useState<CefrLevel>('B1');
  const [categoryInput, setCategoryInput] = useState<string>('daily_life');
  const [rawTranscript, setRawTranscript] = useState('');
  const [generating, setGenerating] = useState(false);

  // Synced Subtitle & Video Playback State
  const [currentTime, setCurrentTime] = useState(0);
  const [syncPlaying, setSyncPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1.0 | 1.25>(1.0);
  const [selectedLineIdx, setSelectedLineIdx] = useState(0);
  const [ttsPlayingLine, setTtsPlayingLine] = useState(false);
  const [loopSentence, setLoopSentence] = useState(false);
  const [autoPausePerSentence, setAutoPausePerSentence] = useState(true);
  const [shadowingPaused, setShadowingPaused] = useState(false);
  const [pausedAtSentenceEnd, setPausedAtSentenceEnd] = useState(false);

  // YouTube Player Refs & Sync Flags
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YtPlayerInstance | null>(null);
  const [ytReady, setYtReady] = useState(false);
  const [ytFallbackMode, setYtFallbackMode] = useState(false);
  const [ytDuration, setYtDuration] = useState(0);
  const ytSyncingFromTtsRef = useRef(false);
  const ytPrevMutedRef = useRef(false);
  const ytSegmentEndSecRef = useRef<number | null>(null);
  const ytSegmentLineIdxRef = useRef<number | null>(null);
  const ytSeekGuardRef = useRef<{ targetStartSec: number; setAtMs: number; settled: boolean } | null>(null);
  const playbackTokenRef = useRef(0);
  const loopSentenceRef = useRef(false);
  const autoPausePerSentenceRef = useRef(true);
  const pausedAtSentenceEndRef = useRef(false);
  const suppressYtPausedEventRef = useRef(false);
  const speedRef = useRef<0.75 | 1.0 | 1.25>(1.0);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeLessonRef = useRef<ShadowingLessonData | null>(null);
  const selectedLineIdxRef = useRef(0);
  const autoSyncedIdsRef = useRef<Set<string>>(new Set());
  activeLessonRef.current = activeLesson;
  selectedLineIdxRef.current = selectedLineIdx;

  useEffect(() => {
    loopSentenceRef.current = loopSentence;
  }, [loopSentence]);

  useEffect(() => {
    autoPausePerSentenceRef.current = autoPausePerSentence;
  }, [autoPausePerSentence]);

  useEffect(() => {
    pausedAtSentenceEndRef.current = pausedAtSentenceEnd;
  }, [pausedAtSentenceEnd]);

  useEffect(() => {
    speedRef.current = speed;
    if (ytPlayerRef.current && ytReady) {
      try {
        ytPlayerRef.current.setPlaybackRate(speed);
      } catch {
        // Ignore unsupported rate errors
      }
    }
  }, [speed, ytReady]);

  useEffect(() => {
    if (!activeLesson || !activeLesson.lines || activeLesson.lines.length === 0) return;
    const controller = new AbortController();
    const lines = activeLesson.lines;
    const start = Math.max(0, Math.min(selectedLineIdx, lines.length - 1));
    const ordered = [...lines.slice(start), ...lines.slice(0, start)].slice(0, 16);
    const items = ordered.map((l) => {
      const speechMeta = buildLineSpeechStyle(
        { en: l.en },
        {
          accent: voiceAccent,
          gender: voiceGender,
          expressive: true,
          contextTitle: activeLesson.title,
        },
      );
      return {
        text: l.en,
        gender: voiceGender,
        expressive: true,
        style: speechMeta.style,
        emotion: speechMeta.emotion,
      };
    });
    void prefetchTtsClips(items, {
      accent: voiceAccent,
      gender: voiceGender,
      expressive: true,
      allowAi: true,
      batchSize: 4,
      signal: controller.signal,
    });
    return () => controller.abort();
  }, [activeLesson?.id, selectedLineIdx, voiceAccent, voiceGender]);

  // Mic & Shadowing Pronunciation
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState<PronunciationFeedback | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  // Shadowing Session Tracking & End-of-Lesson AI Evaluation
  const [shadowingLineScores, setShadowingLineScores] = useState<Record<number, ShadowingLineScoreItem>>({});
  const [shadowingSummary, setShadowingSummary] = useState<ShadowingSessionEvaluation | null>(null);
  const [evaluatingShadowing, setEvaluatingShadowing] = useState(false);
  const [syncingFullVideo, setSyncingFullVideo] = useState(false);

  // Dictation Mode State (Parroto-style masked letter reveal)
  const [dictIdx, setDictIdx] = useState(0);
  const [dictInput, setDictInput] = useState('');
  const [dictStarted, setDictStarted] = useState(false);
  const [dictShowHint, setDictShowHint] = useState(false);
  const [dictRevealAnswer, setDictRevealAnswer] = useState(false);
  const [dictResults, setDictResults] = useState<Record<number, DictationCheckResult>>({});
  const [dictAidUsage, setDictAidUsage] = useState<Record<number, DictationAidUsage>>({});
  const [dictSubmissionEval, setDictSubmissionEval] = useState<DictationSubmissionEvaluation | null>(null);
  const [submittingDictation, setSubmittingDictation] = useState(false);
  const dictInputRef = useRef<HTMLInputElement | null>(null);
  const shiftChordUsedRef = useRef(false);
  const dictHandlersRef = useRef<{ replay: () => void; next: () => void }>({
    replay: () => {},
    next: () => {},
  });
  const practiceTabRef = useRef<'shadowing' | 'dictation' | 'qa'>('shadowing');

  useEffect(() => {
    practiceTabRef.current = practiceTab;
  }, [practiceTab]);

  // AI Lesson Q&A State
  const [qaMessages, setQaMessages] = useState<LessonQaMessage[]>([]);
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaRecording, setQaRecording] = useState(false);

  const linesMaxEndSec = activeLesson
    ? activeLesson.lines.reduce((acc, l) => Math.max(acc, l.endSec), 20)
    : 20;
  const maxEndSec =
    activeLesson?.sourceType === 'youtube' && ytDuration > linesMaxEndSec
      ? ytDuration
      : linesMaxEndSec;

  const isYoutubeLesson = Boolean(
    activeLesson && activeLesson.sourceType === 'youtube' && activeLesson.embedId && !ytFallbackMode,
  );

  // Initialize / Cleanup YouTube IFrame API Player for bidirectional sync across Shadowing & Dictation
  useEffect(() => {
    const needsPlayer =
      activeLesson &&
      activeLesson.sourceType === 'youtube' &&
      activeLesson.embedId &&
      (practiceTab === 'shadowing' || practiceTab === 'dictation');

    if (!needsPlayer) {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore destroy errors
        }
        ytPlayerRef.current = null;
      }
      setYtReady(false);
      setYtDuration(0);
      return;
    }

    let cancelled = false;
    setYtReady(false);
    setYtFallbackMode(false);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytContainerRef.current) return;
        ytContainerRef.current.innerHTML = '';
        const mountEl = document.createElement('div');
        ytContainerRef.current.appendChild(mountEl);

        const player = new YT.Player(mountEl, {
          videoId: activeLesson.embedId,
          width: '100%',
          height: '100%',
          playerVars: {
            enablejsapi: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              ytPlayerRef.current = ev.target;
              setYtReady(true);
              try {
                ev.target.setPlaybackRate(speedRef.current);
                const dur = ev.target.getDuration();
                if (dur > 0) setYtDuration(dur);
              } catch {
                // Ignore
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              if (ev.data === YT.PlayerState.PLAYING) {
                suppressYtPausedEventRef.current = false;
                setSyncPlaying(true);
                setShadowingPaused(false);
                setPausedAtSentenceEnd(false);
                pausedAtSentenceEndRef.current = false;
                try {
                  const dur = ev.target.getDuration();
                  if (dur > 0) setYtDuration(dur);
                } catch {
                  // Ignore
                }
                if (!ytSyncingFromTtsRef.current) {
                  playbackTokenRef.current += 1;
                  stopActiveAudio();
                  setTtsPlayingLine(false);
                }
              } else if (ev.data === YT.PlayerState.PAUSED) {
                if (suppressYtPausedEventRef.current) {
                  suppressYtPausedEventRef.current = false;
                  return;
                }
                // Ignore transient PAUSED events emitted by YouTube while seeking to a new sentence segment
                if (
                  ytSeekGuardRef.current &&
                  !ytSeekGuardRef.current.settled &&
                  Date.now() - ytSeekGuardRef.current.setAtMs < 1000
                ) {
                  return;
                }
                if (!ytSyncingFromTtsRef.current) {
                  setSyncPlaying(false);
                  if (practiceTabRef.current === 'shadowing') {
                    setShadowingPaused(true);
                  }
                }
              } else if (ev.data === YT.PlayerState.ENDED) {
                if (!ytSyncingFromTtsRef.current) {
                  if (
                    practiceTabRef.current === 'shadowing' &&
                    loopSentenceRef.current &&
                    activeLessonRef.current &&
                    activeLessonRef.current.lines.length > 0
                  ) {
                    const segIdx =
                      ytSegmentLineIdxRef.current !== null
                        ? ytSegmentLineIdxRef.current
                        : selectedLineIdxRef.current;
                    const lineForSeg =
                      activeLessonRef.current.lines[segIdx] || activeLessonRef.current.lines[0];
                    if (lineForSeg) {
                      ytSegmentLineIdxRef.current = segIdx;
                      ytSegmentEndSecRef.current = computeYoutubeSegmentStopSec(
                        activeLessonRef.current.lines,
                        segIdx,
                        'shadowing',
                      );
                      ytSeekGuardRef.current = {
                        targetStartSec: lineForSeg.startSec,
                        setAtMs: Date.now(),
                        settled: false,
                      };
                      setSelectedLineIdx(segIdx);
                      setCurrentTime(lineForSeg.startSec);
                      try {
                        ev.target.seekTo(lineForSeg.startSec, true);
                        ev.target.playVideo();
                      } catch {
                        // Ignore transient player errors
                      }
                      return;
                    }
                  }
                  setSyncPlaying(false);
                  ytSegmentEndSecRef.current = null;
                  ytSegmentLineIdxRef.current = null;
                  ytSeekGuardRef.current = null;
                  if (practiceTabRef.current === 'shadowing') {
                    setShadowingPaused(false);
                    setPausedAtSentenceEnd(false);
                    pausedAtSentenceEndRef.current = false;
                  }
                }
              }
            },
            onError: () => {
              if (!cancelled) {
                setYtFallbackMode(true);
                setYtReady(false);
              }
            },
          },
        });
        ytPlayerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setYtFallbackMode(true);
        }
      });

    return () => {
      cancelled = true;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore
        }
        ytPlayerRef.current = null;
      }
      setYtReady(false);
    };
  }, [activeLesson?.id, activeLesson?.sourceType, activeLesson?.embedId, practiceTab]);

  // High-frequency poll: Keep transcript & karaoke synced to real YouTube video timestamp
  useEffect(() => {
    if (!isYoutubeLesson || !ytReady || !syncPlaying || !activeLesson) return;

    const timer = window.setInterval(() => {
      const player = ytPlayerRef.current;
      if (!player) return;
      try {
        const ytTime = player.getCurrentTime();
        if (typeof ytTime !== 'number' || Number.isNaN(ytTime)) return;

        // Wait until an asynchronous seekTo() finishes moving the playhead before enforcing segment end
        const seekGuard = ytSeekGuardRef.current;
        if (seekGuard && !seekGuard.settled) {
          const pState = typeof player.getPlayerState === 'function' ? player.getPlayerState() : 1;
          if (pState === window.YT?.PlayerState.BUFFERING || pState === -1) {
            seekGuard.setAtMs = Date.now();
            return;
          }
          const stopBound = ytSegmentEndSecRef.current;
          const inSegmentRange =
            ytTime >= Math.max(0, seekGuard.targetStartSec - 0.8) &&
            (stopBound === null || ytTime < stopBound - 0.15);
          if (inSegmentRange || Date.now() - seekGuard.setAtMs >= 1400) {
            seekGuard.settled = true;
          } else {
            return;
          }
        }

        const matchIdx = activeLesson.lines.findIndex((l) => ytTime >= l.startSec && ytTime < l.endSec);

        // Ensure native YouTube play also honors autoPausePerSentence when enabled in Shadowing
        if (
          !ytSyncingFromTtsRef.current &&
          practiceTabRef.current === 'shadowing' &&
          autoPausePerSentenceRef.current &&
          ytSegmentEndSecRef.current === null &&
          !loopSentenceRef.current &&
          matchIdx >= 0
        ) {
          ytSegmentLineIdxRef.current = matchIdx;
          ytSegmentEndSecRef.current = computeYoutubeSegmentStopSec(
            activeLesson.lines,
            matchIdx,
            'shadowing',
          );
        }

        // If playing a single sentence segment on YouTube, either loop it (only in Shadowing) or pause cleanly after segment finishes
        if (!ytSyncingFromTtsRef.current && ytSegmentEndSecRef.current !== null) {
          const segIdx =
            ytSegmentLineIdxRef.current !== null
              ? ytSegmentLineIdxRef.current
              : matchIdx >= 0
                ? matchIdx
                : selectedLineIdxRef.current;
          const lineForSeg = activeLesson.lines[segIdx];
          if (ytTime >= ytSegmentEndSecRef.current) {
            if (practiceTabRef.current === 'shadowing' && loopSentenceRef.current && lineForSeg) {
              ytSeekGuardRef.current = {
                targetStartSec: lineForSeg.startSec,
                setAtMs: Date.now(),
                settled: false,
              };
              player.seekTo(lineForSeg.startSec, true);
              if (segIdx >= 0) setSelectedLineIdx(segIdx);
              setCurrentTime(lineForSeg.startSec);
              return;
            }
            ytSegmentEndSecRef.current = null;
            ytSegmentLineIdxRef.current = null;
            ytSeekGuardRef.current = null;
            if (practiceTabRef.current === 'shadowing' && segIdx >= 0 && lineForSeg) {
              const endHoldSec = Math.max(lineForSeg.startSec, lineForSeg.endSec - 0.05);
              setSelectedLineIdx(segIdx);
              setCurrentTime(endHoldSec);
              pausedAtSentenceEndRef.current = true;
              setPausedAtSentenceEnd(true);
              setShadowingPaused(true);
            }
            player.pauseVideo();
            setSyncPlaying(false);
            return;
          }
        }

        setCurrentTime(ytTime);
        if (matchIdx >= 0) {
          setSelectedLineIdx(matchIdx);
        }
      } catch {
        // Ignore transient player state errors
      }
    }, 80);

    return () => window.clearInterval(timer);
  }, [isYoutubeLesson, ytReady, syncPlaying, activeLesson]);

  // Cleanup audio, mic recording & playback state when leaving shadowing tab, switching lessons, or unmounting
  useEffect(() => {
    return () => {
      playbackTokenRef.current += 1;
      stopActiveAudio();
      cancelActiveMicRecording();
      ytSyncingFromTtsRef.current = false;
      ytSegmentEndSecRef.current = null;
      ytSegmentLineIdxRef.current = null;
      ytSeekGuardRef.current = null;
      pausedAtSentenceEndRef.current = false;
      setSyncPlaying(false);
      setTtsPlayingLine(false);
      setShadowingPaused(false);
      setPausedAtSentenceEnd(false);
      setIsRecording(false);
      setQaRecording(false);
      setRecorderSession(null);
      setMicLevel(0);
    };
  }, [activeLesson?.id, practiceTab]);

  const activeLineIndex = useMemo(() => {
    if (!activeLesson) return 0;
    if (pausedAtSentenceEnd && !syncPlaying && !ttsPlayingLine) return -1;
    const exact = activeLesson.lines.findIndex((l) => currentTime >= l.startSec && currentTime < l.endSec);
    if (exact >= 0) return exact;
    if (syncPlaying || ttsPlayingLine) {
      let lastStarted = -1;
      for (let i = 0; i < activeLesson.lines.length; i += 1) {
        if (currentTime >= activeLesson.lines[i].startSec) lastStarted = i;
      }
      if (lastStarted >= 0) return lastStarted;
    }
    return -1;
  }, [activeLesson, currentTime, syncPlaying, ttsPlayingLine, pausedAtSentenceEnd]);

  const effectiveLineIdx = activeLineIndex >= 0 ? activeLineIndex : selectedLineIdx;
  const currentLine = activeLesson ? activeLesson.lines[effectiveLineIdx] || activeLesson.lines[0] : null;
  const dictLine = activeLesson ? activeLesson.lines[dictIdx] || activeLesson.lines[0] : null;

  // Auto-scroll active sentence smoothly into view during video/audio playback
  useEffect(() => {
    if (practiceTab !== 'shadowing' || (!syncPlaying && !ttsPlayingLine)) return;
    const el = lineRefs.current[effectiveLineIdx];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [effectiveLineIdx, syncPlaying, ttsPlayingLine, practiceTab]);

  const lineProgress = currentLine
    ? Math.max(
        0,
        Math.min(1, (currentTime - currentLine.startSec) / Math.max(0.5, currentLine.endSec - currentLine.startSec)),
      )
    : 0;

  const getMediaProgressInfo = (lesson: ShadowingLessonData) => {
    const key = lesson.sourceType === 'youtube' && lesson.embedId ? `yt_${lesson.embedId}` : lesson.id;
    const act =
      activityProgressMap[makeActivityItemId('media', key)] ||
      activityProgressMap[makeActivityItemId('media', lesson.id)];
    const total = Math.max(1, lesson.lines?.length || 1);
    if (!act) {
      return { status: 'not_started' as const, completedCount: 0, totalCount: total, bestScore: 0, lastStage: 'shadowing' };
    }
    return {
      status: act.status,
      completedCount: act.completedCount || 0,
      totalCount: Math.max(total, act.totalCount || total),
      bestScore: act.bestScore || 0,
      lastStage: act.lastStage || 'shadowing',
    };
  };

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lessons.filter((les) => {
      if (selectedCategoryId !== 'ALL') {
        const cat = les.categoryId || 'custom_link';
        if (selectedCategoryId === 'custom_link') {
          if (les.sourceType === 'custom' && les.categoryId) return false;
        } else if (cat !== selectedCategoryId) {
          return false;
        }
      }
      if (selectedChannelFilter === 'YOUTUBE_ONLY') {
        if (les.sourceType !== 'youtube') return false;
      } else if (selectedChannelFilter !== 'ALL') {
        const handleMatch =
          les.channelHandle?.toLowerCase() === selectedChannelFilter.toLowerCase() ||
          les.channelName?.toLowerCase().includes(selectedChannelFilter.replace('@', '').toLowerCase());
        if (!handleMatch) return false;
      }
      if (filterLevel !== 'ALL' && les.level !== filterLevel) return false;
      if (statusFilter !== 'all') {
        const info = getMediaProgressInfo(les);
        if (statusFilter === 'completed' && info.status !== 'completed') return false;
        if (statusFilter === 'in_progress' && info.status !== 'in_progress') return false;
      }
      if (q) {
        const matchTitle = les.title.toLowerCase().includes(q);
        const matchDesc = (les.descriptionVi || '').toLowerCase().includes(q);
        const matchCat = (les.categoryTitleVi || '').toLowerCase().includes(q);
        const matchChannel =
          (les.channelName || '').toLowerCase().includes(q) ||
          (les.channelHandle || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchCat && !matchChannel) return false;
      }
      return true;
    });
  }, [lessons, selectedCategoryId, selectedChannelFilter, filterLevel, statusFilter, searchQuery, activityProgressMap]);

  const linkLessons = useMemo(
    () => lessons.filter((l) => l.sourceType === 'youtube' || l.sourceType === 'spotify' || !l.categoryId),
    [lessons],
  );

  const youtubeLessonsCount = useMemo(
    () => lessons.filter((l) => l.sourceType === 'youtube').length,
    [lessons],
  );

  const handleLoadYoutubeChannel = async (targetUrlOrHandle: string, presetId?: string) => {
    if (!targetUrlOrHandle.trim()) return;
    if (presetId) setActiveChannelId(presetId);
    setChannelInput(targetUrlOrHandle);
    setChannelFetchError(null);
    setLoadingChannelVideos(true);
    try {
      const data = await apiPost<{
        channelId: string;
        channelTitle: string;
        videos: Array<{
          videoId: string;
          title: string;
          url: string;
          thumbnail: string;
          descriptionSnippet: string;
        }>;
      }>('/api/youtube/channel-videos', {
        channelUrlOrHandle: targetUrlOrHandle.trim(),
      });
      setChannelVideosResult(data);
    } catch (err) {
      setChannelFetchError(
        err instanceof Error ? err.message : 'Không thể tải danh sách video từ kênh YouTube này.',
      );
    } finally {
      setLoadingChannelVideos(false);
    }
  };

  useEffect(() => {
    if (directoryMode === 'link' && !initialChannelLoadedRef.current) {
      initialChannelLoadedRef.current = true;
      handleLoadYoutubeChannel(YOUTUBE_ENGLISH_CHANNELS[0].url, YOUTUBE_ENGLISH_CHANNELS[0].id);
    }
  }, [directoryMode]);

  const handleBuildFromFetchedVideo = async (
    video: { videoId: string; title: string; url: string; thumbnail: string },
    targetTab: 'shadowing' | 'dictation',
  ) => {
    setErrorMsg(null);
    setStatusMsg(null);

    const existingInState = lessons.find(
      (l) => l.sourceType === 'youtube' && l.embedId === video.videoId,
    );
    const cached = findCachedShadowingLesson(existingInState?.id, video.videoId);
    const readyLesson =
      existingInState?.fullSynced
        ? existingInState
        : cached?.fullSynced
          ? {
              ...(existingInState || cached),
              lines:
                cached.lines.length >= (existingInState?.lines.length || 0)
                  ? cached.lines
                  : existingInState!.lines,
              fullSynced: true,
              syncedAtMs: cached.syncedAtMs || existingInState?.syncedAtMs,
            }
          : null;

    if (readyLesson) {
      openLesson(readyLesson, targetTab);
      setStatusMsg(
        `Đã mở ngay ${readyLesson.lines.length} câu đã đồng bộ và lưu trước đó cho video này (không cần đồng bộ lại).`,
      );
      return;
    }

    setCreatingVideoId(video.videoId);
    const catMeta = CURRICULUM_CATEGORIES.find((c) => c.id === categoryInput);
    const matchedPresetChannel = YOUTUBE_ENGLISH_CHANNELS.find((c) => c.id === activeChannelId);
    try {
      const res = await apiPost<{
        lessonTitle: string;
        channelName?: string;
        lines: ShadowingLessonData['lines'];
      }>('/api/ai/shadowing-script', {
        title: video.title,
        sourceType: 'youtube',
        sourceUrl: video.url,
        rawText: '',
        level: levelInput,
      });

      const newLesson: ShadowingLessonData = {
        ...(existingInState || {}),
        id: existingInState?.id || `yt-${video.videoId}`,
        title: existingInState?.title || res.lessonTitle || video.title,
        categoryId: existingInState?.categoryId || categoryInput,
        categoryTitleVi: existingInState?.categoryTitleVi || catMeta?.titleVi || 'Video YouTube',
        descriptionVi:
          existingInState?.descriptionVi ||
          `Bài Shadowing & Dictation trích xuất toàn bộ video kênh ${
            res.channelName || channelVideosResult?.channelTitle || matchedPresetChannel?.name || 'YouTube'
          }.`,
        imageUrl:
          existingInState?.imageUrl ||
          video.thumbnail ||
          `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`,
        sourceType: 'youtube',
        sourceUrl: existingInState?.sourceUrl || video.url,
        embedId: video.videoId,
        level: existingInState?.level || levelInput,
        channelName:
          existingInState?.channelName ||
          res.channelName ||
          channelVideosResult?.channelTitle ||
          matchedPresetChannel?.name,
        channelHandle: existingInState?.channelHandle || matchedPresetChannel?.handle,
        channelUrl: existingInState?.channelUrl || matchedPresetChannel?.url,
        lines: res.lines,
        fullSynced: true,
        syncedAtMs: Date.now(),
      };
      await onSaveLesson(newLesson);
      openLesson(newLesson, targetTab);
      setStatusMsg(
        `Đã đồng bộ đủ ${res.lines.length} câu từ toàn bộ video và lưu lại cho các lần học sau.`,
      );
    } catch (err) {
      setChannelFetchError(
        err instanceof Error ? err.message : 'Không thể tạo bài từ video YouTube này.',
      );
    } finally {
      setCreatingVideoId(null);
    }
  };

  const stopAllPlayback = () => {
    playbackTokenRef.current += 1;
    stopActiveAudio();
    setSyncPlaying(false);
    setTtsPlayingLine(false);
    setShadowingPaused(false);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;
    ytSegmentEndSecRef.current = null;
    ytSegmentLineIdxRef.current = null;
    ytSeekGuardRef.current = null;
    if (ytPlayerRef.current && ytReady) {
      try {
        if (ytPlayerRef.current.getPlayerState() === window.YT?.PlayerState.PLAYING) {
          suppressYtPausedEventRef.current = true;
          window.setTimeout(() => {
            suppressYtPausedEventRef.current = false;
          }, 500);
        }
        ytPlayerRef.current.pauseVideo();
        if (ytSyncingFromTtsRef.current && !ytPrevMutedRef.current) {
          ytPlayerRef.current.unMute();
        }
      } catch {
        // Ignore
      }
    }
    ytSyncingFromTtsRef.current = false;
  };

  const openLesson = (lesson: ShadowingLessonData, initialTab: 'shadowing' | 'dictation' | 'qa' = 'shadowing') => {
    stopAllPlayback();
    const cached = findCachedShadowingLesson(lesson.id, lesson.embedId);
    const stateMatch = lessons.find(
      (l) =>
        l.id === lesson.id ||
        (lesson.sourceType === 'youtube' && Boolean(lesson.embedId) && l.embedId === lesson.embedId),
    );
    const bestCandidate =
      cached &&
      ((cached.fullSynced && !lesson.fullSynced) || cached.lines.length > lesson.lines.length)
        ? cached
        : stateMatch &&
            ((stateMatch.fullSynced && !lesson.fullSynced) || stateMatch.lines.length > lesson.lines.length)
          ? stateMatch
          : null;

    const effectiveLesson: ShadowingLessonData = bestCandidate
      ? {
          ...lesson,
          lines:
            bestCandidate.lines.length >= lesson.lines.length || bestCandidate.fullSynced
              ? bestCandidate.lines
              : lesson.lines,
          channelName: bestCandidate.channelName || lesson.channelName,
          fullSynced: Boolean(lesson.fullSynced || bestCandidate.fullSynced),
          syncedAtMs: Math.max(lesson.syncedAtMs || 0, bestCandidate.syncedAtMs || 0) || undefined,
        }
      : lesson;

    const draftKey = `media_${effectiveLesson.sourceType === 'youtube' && effectiveLesson.embedId ? `yt_${effectiveLesson.embedId}` : effectiveLesson.id}`;
    const draft = loadPracticeDraft<{
      selectedLineIdx?: number;
      shadowingLineScores?: Record<number, ShadowingLineScoreItem>;
      dictIdx?: number;
      dictResults?: Record<number, DictationCheckResult>;
      dictAidUsage?: Record<number, DictationAidUsage>;
    }>(progressScopeKey, draftKey);
    const maxLine = Math.max(0, (effectiveLesson.lines?.length || 1) - 1);
    const restoredLineIdx = typeof draft?.selectedLineIdx === 'number' ? Math.max(0, Math.min(maxLine, draft.selectedLineIdx)) : 0;
    const restoredDictIdx = typeof draft?.dictIdx === 'number' ? Math.max(0, Math.min(maxLine, draft.dictIdx)) : 0;

    lastMediaSaveSigRef.current = '';
    setActiveLesson(effectiveLesson);
    setPracticeTab(initialTab);
    setCurrentTime(effectiveLesson.lines[restoredLineIdx]?.startSec ?? effectiveLesson.lines[0]?.startSec ?? 0);
    setSelectedLineIdx(restoredLineIdx);
    setFeedback(null);
    setRecordedAudioUrl(null);
    setShadowingLineScores(draft?.shadowingLineScores || {});
    setShadowingSummary(null);
    setDictIdx(restoredDictIdx);
    setDictInput(draft?.dictResults?.[restoredDictIdx]?.userText || '');
    setDictStarted(false);
    setDictShowHint(false);
    setDictRevealAnswer(false);
    setDictResults(draft?.dictResults || {});
    setDictAidUsage(draft?.dictAidUsage || {});
    setDictSubmissionEval(null);
    setQaMessages([
      {
        role: 'ai',
        text: `Chào bạn! Mình đã đọc kỹ nội dung bài "${effectiveLesson.title}" (${effectiveLesson.level}). Bạn muốn hỏi về nghĩa cụm từ hay dùng, cấu trúc ngữ pháp, hay mẹo phát âm/nối âm của câu nào?`,
        followUps: [
          'Giải thích các cụm từ hay và tự nhiên nhất trong bài này',
          'Câu nào dễ nghe nhầm khi luyện Dictation và mẹo nối âm?',
        ],
      },
    ]);
    setErrorMsg(null);
    setStatusMsg(null);

    if (
      effectiveLesson.sourceType === 'youtube' &&
      effectiveLesson.embedId &&
      !effectiveLesson.fullSynced &&
      !autoSyncedIdsRef.current.has(effectiveLesson.id)
    ) {
      autoSyncedIdsRef.current.add(effectiveLesson.id);
      void syncFullVideoScriptForLesson(effectiveLesson, true);
    }
  };

  const handleAccentChange = (accent: VoiceAccent) => {
    setVoiceAccent(accent);
    setVoicePreferences({ accent });
  };

  const handleGenderChange = (gender: VoiceGender) => {
    setVoiceGender(gender);
    setVoicePreferences({ gender });
  };

  // Play a single sentence with synced timeline & synced muted YouTube video
  const handlePlaySentenceWithVideoSync = async (
    lineIdx: number,
    options?: { muteYoutubeForTts?: boolean },
  ) => {
    if (!activeLesson) return;
    const line = activeLesson.lines[lineIdx];
    if (!line) return;

    const myToken = ++playbackTokenRef.current;
    stopActiveAudio();
    setErrorMsg(null);
    setSyncPlaying(false);
    setShadowingPaused(false);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;
    setSelectedLineIdx(lineIdx);
    setCurrentTime(line.startSec);
    setTtsPlayingLine(true);

    const player = ytPlayerRef.current;
    const syncYt = Boolean(isYoutubeLesson && ytReady && player && (options?.muteYoutubeForTts ?? true));

    if (syncYt && player) {
      try {
        ytPrevMutedRef.current = player.isMuted();
        ytSyncingFromTtsRef.current = true;
        player.mute();
        player.setPlaybackRate(speedRef.current);
        player.seekTo(line.startSec, true);
        player.playVideo();
      } catch {
        // Ignore YouTube sync errors
      }
    }

    let finishedNaturally = false;
    try {
      do {
        if (playbackTokenRef.current !== myToken) break;
        if (syncYt && player) {
          try {
            player.seekTo(line.startSec, true);
            player.playVideo();
          } catch {
            // Ignore
          }
        }
        const speechMeta = buildLineSpeechStyle(
          { en: line.en },
          {
            accent: voiceAccent,
            gender: voiceGender,
            expressive: true,
            contextTitle: activeLesson.title,
          },
        );
        await playTtsAudio(line.en, {
          accent: voiceAccent,
          gender: voiceGender,
          style: speechMeta.style,
          emotion: speechMeta.emotion,
          expressive: true,
          playbackRate: speedRef.current,
          onProgress: (ratio) => {
            if (playbackTokenRef.current !== myToken) return;
            const span = Math.max(0.8, line.endSec - line.startSec);
            setCurrentTime(line.startSec + ratio * span);
          },
        });
      } while (loopSentenceRef.current && playbackTokenRef.current === myToken);

      if (playbackTokenRef.current === myToken && !loopSentenceRef.current) {
        finishedNaturally = true;
      }
    } catch (err) {
      if (playbackTokenRef.current === myToken) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể phát âm thanh mẫu.');
      }
    } finally {
      if (playbackTokenRef.current === myToken) {
        setTtsPlayingLine(false);
        if (
          finishedNaturally &&
          practiceTabRef.current === 'shadowing' &&
          autoPausePerSentenceRef.current
        ) {
          setSelectedLineIdx(lineIdx);
          setCurrentTime(Math.max(line.startSec, line.endSec - 0.05));
          pausedAtSentenceEndRef.current = true;
          setPausedAtSentenceEnd(true);
          setShadowingPaused(true);
        }
      }
      if (syncYt && player && ytSyncingFromTtsRef.current) {
        try {
          player.pauseVideo();
          if (!ytPrevMutedRef.current) player.unMute();
        } catch {
          // Ignore
        }
        ytSyncingFromTtsRef.current = false;
      }
    }
  };

  // Play original YouTube video segment for a single sentence
  const handlePlayYoutubeSentenceClip = (lineIdx: number, overrideRate?: 0.75 | 1.0 | 1.25) => {
    if (!activeLesson || !isYoutubeLesson || !ytReady || !ytPlayerRef.current) return;
    const line = activeLesson.lines[lineIdx];
    if (!line) return;

    const seekStartSec = computeYoutubeSegmentStartSec(activeLesson.lines, lineIdx, practiceTabRef.current);
    const stopEndSec = computeYoutubeSegmentStopSec(activeLesson.lines, lineIdx, practiceTabRef.current);

    playbackTokenRef.current += 1;
    stopActiveAudio();
    setTtsPlayingLine(false);
    setShadowingPaused(false);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;
    setSelectedLineIdx(lineIdx);
    setCurrentTime(line.startSec);
    ytSegmentLineIdxRef.current = lineIdx;
    ytSegmentEndSecRef.current = stopEndSec;
    ytSeekGuardRef.current = {
      targetStartSec: seekStartSec,
      setAtMs: Date.now(),
      settled: false,
    };

    try {
      const player = ytPlayerRef.current;
      player.unMute();
      ytSyncingFromTtsRef.current = false;
      player.setPlaybackRate(overrideRate ?? speedRef.current);
      player.seekTo(seekStartSec, true);
      player.playVideo();
      setSyncPlaying(true);
    } catch {
      ytSeekGuardRef.current = null;
      // Fallback to AI voice + synced stage
      handlePlaySentenceWithVideoSync(lineIdx);
    }
  };

  const handlePlayYoutubeFromLine = (lineIdx: number, stopAtLineEnd: boolean) => {
    if (!activeLesson || !isYoutubeLesson || !ytReady || !ytPlayerRef.current) return;
    const line = activeLesson.lines[lineIdx];
    if (!line) return;

    playbackTokenRef.current += 1;
    stopActiveAudio();
    setTtsPlayingLine(false);
    setShadowingPaused(false);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;
    ytSyncingFromTtsRef.current = false;

    setSelectedLineIdx(lineIdx);
    setCurrentTime(line.startSec);

    if (stopAtLineEnd) {
      ytSegmentLineIdxRef.current = lineIdx;
      ytSegmentEndSecRef.current = computeYoutubeSegmentStopSec(
        activeLesson.lines,
        lineIdx,
        practiceTabRef.current,
      );
    } else {
      ytSegmentLineIdxRef.current = null;
      ytSegmentEndSecRef.current = null;
    }
    ytSeekGuardRef.current = {
      targetStartSec: line.startSec,
      setAtMs: Date.now(),
      settled: false,
    };

    try {
      const player = ytPlayerRef.current;
      player.unMute();
      player.setPlaybackRate(speedRef.current);
      player.seekTo(line.startSec, true);
      player.playVideo();
      setSyncPlaying(true);
    } catch {
      ytSeekGuardRef.current = null;
      setErrorMsg('Không thể điều khiển trình phát YouTube, chuyển sang chế độ giọng AI.');
    }
  };

  const startSequentialShadowing = async (startIdx: number) => {
    if (!activeLesson) return;
    const myToken = ++playbackTokenRef.current;
    stopActiveAudio();
    setErrorMsg(null);
    setSyncPlaying(true);
    setTtsPlayingLine(true);
    setShadowingPaused(false);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;

    let stoppedAtSentenceBoundary = false;
    let boundaryIdx = startIdx;
    let boundaryEndSec = activeLesson.lines[startIdx]?.endSec ?? 0;

    try {
      for (let i = startIdx; i < activeLesson.lines.length; i += 1) {
        if (playbackTokenRef.current !== myToken) break;
        const line = activeLesson.lines[i];
        setSelectedLineIdx(i);
        setCurrentTime(line.startSec);

        const speechMeta = buildLineSpeechStyle(
          { en: line.en },
          {
            accent: voiceAccent,
            gender: voiceGender,
            expressive: true,
            contextTitle: activeLesson.title,
          },
        );
        await playTtsAudio(line.en, {
          accent: voiceAccent,
          gender: voiceGender,
          style: speechMeta.style,
          emotion: speechMeta.emotion,
          expressive: true,
          playbackRate: speedRef.current,
          onProgress: (ratio) => {
            if (playbackTokenRef.current !== myToken) return;
            const span = Math.max(0.8, line.endSec - line.startSec);
            setCurrentTime(line.startSec + ratio * span);
          },
        });

        if (playbackTokenRef.current !== myToken) break;
        if (loopSentenceRef.current) {
          i -= 1; // Stay on current sentence while loop is enabled
          continue;
        }
        if (practiceTabRef.current === 'shadowing' && autoPausePerSentenceRef.current) {
          stoppedAtSentenceBoundary = true;
          boundaryIdx = i;
          boundaryEndSec = Math.max(line.startSec, line.endSec - 0.05);
          break;
        }
      }
    } catch (err) {
      if (playbackTokenRef.current === myToken) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể phát âm thanh đồng bộ.');
      }
    } finally {
      if (playbackTokenRef.current === myToken) {
        setSyncPlaying(false);
        setTtsPlayingLine(false);
        if (stoppedAtSentenceBoundary) {
          setSelectedLineIdx(boundaryIdx);
          setCurrentTime(boundaryEndSec);
          pausedAtSentenceEndRef.current = true;
          setPausedAtSentenceEnd(true);
          setShadowingPaused(true);
        }
      }
    }
  };

  const handlePauseShadowing = () => {
    if (!activeLesson) return;

    if (isYoutubeLesson && ytReady && ytPlayerRef.current && !ytSyncingFromTtsRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // Ignore
      }
      setSyncPlaying(false);
      setShadowingPaused(true);
      setPausedAtSentenceEnd(false);
      pausedAtSentenceEndRef.current = false;
      return;
    }

    const pausedMode = pauseActiveAudio();
    if (pausedMode === 'audio') {
      setSyncPlaying(false);
      setTtsPlayingLine(false);
      setShadowingPaused(true);
      setPausedAtSentenceEnd(false);
      pausedAtSentenceEndRef.current = false;
      if (ytSyncingFromTtsRef.current && ytPlayerRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // Ignore
        }
      }
      return;
    }

    // Browser speech synthesis or pending fetch: cancel cleanly and mark paused at current line
    playbackTokenRef.current += 1;
    stopActiveAudio();
    setSyncPlaying(false);
    setTtsPlayingLine(false);
    setShadowingPaused(true);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;
    if (ytSyncingFromTtsRef.current && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
        if (!ytPrevMutedRef.current) ytPlayerRef.current.unMute();
      } catch {
        // Ignore
      }
      ytSyncingFromTtsRef.current = false;
    }
  };

  const handleNextShadowingLine = () => {
    if (!activeLesson || activeLesson.lines.length === 0) return;
    const nextIdx = Math.min(activeLesson.lines.length - 1, effectiveLineIdx + 1);
    setFeedback(null);
    setRecordedAudioUrl(null);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;
    setShadowingPaused(false);

    if (isYoutubeLesson && ytReady && ytPlayerRef.current) {
      handlePlayYoutubeFromLine(nextIdx, autoPausePerSentenceRef.current || loopSentenceRef.current);
      return;
    }
    void startSequentialShadowing(nextIdx);
  };

  const handleResumeShadowing = async () => {
    if (!activeLesson) return;

    // If auto-paused at the end of a sentence, "Tiếp tục" moves forward to the next sentence (or wraps to 0 at end)
    if (pausedAtSentenceEndRef.current) {
      if (effectiveLineIdx < activeLesson.lines.length - 1) {
        handleNextShadowingLine();
      } else {
        setFeedback(null);
        setRecordedAudioUrl(null);
        if (isYoutubeLesson && ytReady && ytPlayerRef.current) {
          handlePlayYoutubeFromLine(0, autoPausePerSentenceRef.current || loopSentenceRef.current);
        } else {
          void startSequentialShadowing(0);
        }
      }
      return;
    }

    // Resuming from mid-sentence pause
    if (isYoutubeLesson && ytReady && ytPlayerRef.current && !ytSyncingFromTtsRef.current) {
      try {
        const player = ytPlayerRef.current;
        if (autoPausePerSentenceRef.current || loopSentenceRef.current) {
          const line = activeLesson.lines[effectiveLineIdx];
          if (line && ytSegmentEndSecRef.current === null) {
            ytSegmentLineIdxRef.current = effectiveLineIdx;
            ytSegmentEndSecRef.current = computeYoutubeSegmentStopSec(
              activeLesson.lines,
              effectiveLineIdx,
              practiceTabRef.current,
            );
          }
        } else {
          ytSegmentLineIdxRef.current = null;
          ytSegmentEndSecRef.current = null;
        }
        player.unMute();
        player.setPlaybackRate(speedRef.current);
        player.playVideo();
        setSyncPlaying(true);
        setShadowingPaused(false);
      } catch {
        setErrorMsg('Không thể tiếp tục phát video YouTube.');
      }
      return;
    }

    const resumedAudio = await resumeActiveAudio(speedRef.current);
    if (resumedAudio) {
      setSyncPlaying(true);
      setTtsPlayingLine(true);
      setShadowingPaused(false);
      if (ytSyncingFromTtsRef.current && ytPlayerRef.current) {
        try {
          ytPlayerRef.current.setPlaybackRate(speedRef.current);
          ytPlayerRef.current.playVideo();
        } catch {
          // Ignore
        }
      }
      return;
    }

    // Fallback (e.g. browser SpeechSynthesis): replay from current sentence
    void startSequentialShadowing(effectiveLineIdx);
  };

  const handleToggleAutoPausePerSentence = () => {
    const next = !autoPausePerSentence;
    autoPausePerSentenceRef.current = next;
    setAutoPausePerSentence(next);
    if (next && loopSentence) {
      loopSentenceRef.current = false;
      setLoopSentence(false);
    }

    if (syncPlaying && isYoutubeLesson && ytReady && ytPlayerRef.current && !ytSyncingFromTtsRef.current && activeLesson) {
      if (next) {
        const line = activeLesson.lines[effectiveLineIdx];
        if (line) {
          ytSegmentLineIdxRef.current = effectiveLineIdx;
          ytSegmentEndSecRef.current = computeYoutubeSegmentStopSec(
            activeLesson.lines,
            effectiveLineIdx,
            practiceTabRef.current,
          );
        }
      } else if (!loopSentenceRef.current) {
        ytSegmentLineIdxRef.current = null;
        ytSegmentEndSecRef.current = null;
      }
    }
  };

  // Play / Pause / Resume Shadowing lesson (YouTube video OR sequential synced AI voice)
  const handleToggleSyncPlay = async () => {
    if (!activeLesson) return;

    if (syncPlaying || ttsPlayingLine) {
      handlePauseShadowing();
      return;
    }

    if (shadowingPaused) {
      await handleResumeShadowing();
      return;
    }

    const startIdx =
      effectiveLineIdx >= activeLesson.lines.length - 1 && currentTime >= maxEndSec - 0.5
        ? 0
        : effectiveLineIdx;

    if (isYoutubeLesson && ytReady && ytPlayerRef.current) {
      handlePlayYoutubeFromLine(startIdx, autoPausePerSentenceRef.current || loopSentenceRef.current);
      return;
    }

    await startSequentialShadowing(startIdx);
  };

  const handleSelectTranscriptLine = (idx: number) => {
    if (!activeLesson) return;
    const line = activeLesson.lines[idx];
    if (!line) return;
    setFeedback(null);
    setRecordedAudioUrl(null);
    setShadowingPaused(false);
    setPausedAtSentenceEnd(false);
    pausedAtSentenceEndRef.current = false;

    if (isYoutubeLesson && ytReady && ytPlayerRef.current) {
      handlePlayYoutubeSentenceClip(idx);
      return;
    }
    handlePlaySentenceWithVideoSync(idx);
  };

  const handleSeekTimeline = (targetSec: number) => {
    if (!activeLesson) return;
    const clamped = Math.max(0, Math.min(maxEndSec, targetSec));
    setCurrentTime(clamped);
    const matchedIdx = activeLesson.lines.findIndex((l) => clamped >= l.startSec && clamped < l.endSec);
    if (matchedIdx >= 0) {
      setSelectedLineIdx(matchedIdx);
    }

    if (isYoutubeLesson && ytReady && ytPlayerRef.current) {
      try {
        ytSegmentEndSecRef.current = null;
        ytSeekGuardRef.current = null;
        ytPlayerRef.current.seekTo(clamped, true);
      } catch {
        // Ignore
      }
    } else if (syncPlaying || ttsPlayingLine) {
      const targetIdx = matchedIdx >= 0 ? matchedIdx : 0;
      handlePlaySentenceWithVideoSync(targetIdx);
    }
  };

  const handlePlaySentenceAudio = async (text: string, rate = speed) => {
    stopAllPlayback();
    const myToken = ++playbackTokenRef.current;
    setErrorMsg(null);
    setTtsPlayingLine(true);
    try {
      const speechMeta = buildLineSpeechStyle(
        { en: text },
        {
          accent: voiceAccent,
          gender: voiceGender,
          expressive: true,
          contextTitle: activeLesson?.title,
        },
      );
      await playTtsAudio(text, {
        accent: voiceAccent,
        gender: voiceGender,
        style: speechMeta.style,
        emotion: speechMeta.emotion,
        expressive: true,
        playbackRate: rate,
      });
    } catch (err) {
      if (playbackTokenRef.current === myToken) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể phát âm thanh mẫu.');
      }
    } finally {
      if (playbackTokenRef.current === myToken) {
        setTtsPlayingLine(false);
      }
    }
  };

  const handleBuildFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!urlInput.trim() && !titleInput.trim() && !rawTranscript.trim()) {
      setErrorMsg('Vui lòng dán link YouTube/Spotify hoặc nhập tên bài học.');
      return;
    }

    const parsed = parseMediaUrl(urlInput);
    const existingYoutube =
      parsed.sourceType === 'youtube' && parsed.embedId
        ? lessons.find((l) => l.sourceType === 'youtube' && l.embedId === parsed.embedId) ||
          findCachedShadowingLesson(undefined, parsed.embedId)
        : null;

    if (existingYoutube?.fullSynced && !rawTranscript.trim()) {
      setUrlInput('');
      setTitleInput('');
      openLesson(existingYoutube, 'shadowing');
      setStatusMsg(
        `Video này đã được đồng bộ đủ ${existingYoutube.lines.length} câu và lưu sẵn — mở ngay không cần đồng bộ lại.`,
      );
      return;
    }

    const catMeta = CURRICULUM_CATEGORIES.find((c) => c.id === categoryInput);
    setGenerating(true);
    try {
      const res = await apiPost<{
        lessonTitle: string;
        channelName?: string;
        lines: ShadowingLessonData['lines'];
      }>('/api/ai/shadowing-script', {
        title:
          titleInput.trim() ||
          existingYoutube?.title ||
          (parsed.sourceType === 'spotify' ? 'Spotify English Podcast' : 'YouTube English Lesson'),
        sourceType: parsed.sourceType,
        sourceUrl: urlInput.trim(),
        rawText: rawTranscript.trim(),
        level: levelInput,
      });

      const newLesson: ShadowingLessonData = {
        ...(existingYoutube || {}),
        id:
          existingYoutube?.id ||
          (parsed.sourceType === 'youtube' && parsed.embedId
            ? `yt-${parsed.embedId}`
            : `media-${Date.now()}`),
        title: titleInput.trim() || existingYoutube?.title || res.lessonTitle,
        categoryId: existingYoutube?.categoryId || categoryInput,
        categoryTitleVi: existingYoutube?.categoryTitleVi || catMeta?.titleVi || 'Tạo từ liên kết',
        descriptionVi:
          existingYoutube?.descriptionVi ||
          (parsed.sourceType === 'custom'
            ? 'Kịch bản luyện nói nhại & chính tả tùy chỉnh bằng AI.'
            : `Bài học trích xuất toàn bộ nội dung từ ${
                parsed.sourceType === 'youtube' ? 'YouTube' : 'Spotify'
              }${res.channelName ? ` · ${res.channelName}` : ''}.`),
        imageUrl:
          existingYoutube?.imageUrl ||
          (parsed.sourceType === 'youtube' && parsed.embedId
            ? `https://i.ytimg.com/vi/${parsed.embedId}/hqdefault.jpg`
            : getCategoryImage(categoryInput)),
        sourceType: parsed.sourceType,
        sourceUrl: urlInput.trim() || existingYoutube?.sourceUrl || '',
        embedId: parsed.embedId || existingYoutube?.embedId || '',
        level: existingYoutube?.level || levelInput,
        channelName: res.channelName || existingYoutube?.channelName || undefined,
        lines: res.lines,
        fullSynced: true,
        syncedAtMs: Date.now(),
      };
      await onSaveLesson(newLesson);
      setUrlInput('');
      setTitleInput('');
      setRawTranscript('');
      openLesson(newLesson, 'shadowing');
      setStatusMsg(
        `Đã đồng bộ đủ ${res.lines.length} câu từ toàn bộ nội dung và lưu lại cho các lần học sau.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo bài Shadowing từ liên kết này.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePracticeLineMic = async () => {
    if (!currentLine || !activeLesson) return;
    setErrorMsg(null);
    if (!isRecording) {
      stopAllPlayback();
      try {
        const session = await startMicRecording((lvl) => setMicLevel(lvl));
        setRecorderSession(session);
        setIsRecording(true);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể mở micro.');
      }
      return;
    }

    if (!recorderSession) return;
    setIsRecording(false);
    setAnalyzing(true);
    try {
      const { audioBase64, mimeType, audioUrl, transcript } = await recorderSession.stop();
      setRecorderSession(null);
      setRecordedAudioUrl(audioUrl);
      const fb = await apiPost<PronunciationFeedback>('/api/ai/pronunciation', {
        targetText: currentLine.en,
        targetIpa: currentLine.ipa,
        audioBase64,
        mimeType,
        spokenTextFallback: transcript,
        level: activeLesson.level,
      });
      setFeedback(fb);
      setShadowingLineScores((prev) => ({
        ...prev,
        [effectiveLineIdx]: {
          score: fb.score,
          ipaAccuracyPercent: fb.ipaAccuracyPercent,
          heardText: fb.heardText,
          missingWords: (fb.words || [])
            .filter((w) => w.status === 'wrong' || w.status === 'missing')
            .map((w) => w.word),
          summaryVi: fb.summaryVi,
        },
      }));
      setShadowingSummary(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể chấm phát âm.');
    } finally {
      setAnalyzing(false);
    }
  };

  const syncFullVideoScriptForLesson = async (targetLesson: ShadowingLessonData, isAuto = false) => {
    if (targetLesson.sourceType !== 'youtube' || !targetLesson.embedId) return;
    if (!isAuto) {
      setErrorMsg(null);
      setStatusMsg(null);
    }
    setSyncingFullVideo(true);
    try {
      const videoUrl =
        targetLesson.sourceUrl || `https://www.youtube.com/watch?v=${targetLesson.embedId}`;
      const knownDurationSec = ytDuration > 15 ? Math.round(ytDuration) : undefined;
      const res = await apiPost<{
        lessonTitle: string;
        channelName?: string;
        lines: ShadowingLessonData['lines'];
      }>('/api/ai/shadowing-script', {
        title: targetLesson.title,
        sourceType: 'youtube',
        sourceUrl: videoUrl,
        rawText: '',
        level: targetLesson.level,
        videoDurationSec: knownDurationSec,
        forceRefresh: !isAuto,
      });

      if (!res.lines || res.lines.length === 0) {
        if (!isAuto) {
          setErrorMsg('Không tìm thấy thêm câu phụ đề mới cho video này.');
        }
        return;
      }

      const finalLines =
        isAuto && res.lines.length < targetLesson.lines.length ? targetLesson.lines : res.lines;

      const updatedLesson: ShadowingLessonData = {
        ...targetLesson,
        lines: finalLines,
        channelName: res.channelName || targetLesson.channelName,
        fullSynced: true,
        syncedAtMs: Date.now(),
      };
      if (activeLessonRef.current?.id === targetLesson.id) {
        setActiveLesson(updatedLesson);
      }
      await onSaveLesson(updatedLesson);
      setStatusMsg(
        `Đã đồng bộ đủ ${finalLines.length} câu từ toàn bộ video và lưu lại cho các lần học sau.`,
      );
    } catch (err) {
      if (!isAuto) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể đồng bộ toàn bộ phụ đề video lúc này.');
      }
    } finally {
      setSyncingFullVideo(false);
    }
  };

  const handleSyncFullVideoScript = async () => {
    if (!activeLesson) return;
    await syncFullVideoScriptForLesson(activeLesson, false);
  };

  const handleEvaluateShadowingLesson = async () => {
    if (!activeLesson) return;
    const practicedEntries = Object.entries(shadowingLineScores);
    if (practicedEntries.length === 0) {
      setErrorMsg('Bạn hãy bấm "Nói nhại theo" và thu âm ít nhất 1 câu trước khi chấm điểm tổng kết.');
      return;
    }

    setErrorMsg(null);
    setEvaluatingShadowing(true);
    try {
      const lineEvaluations = practicedEntries.map(([idxStr, item]) => {
        const idx = Number(idxStr);
        const line = activeLesson.lines[idx];
        return {
          index: idx,
          en: line?.en || '',
          score: item.score,
          transcript: item.heardText,
          missingWords: item.missingWords,
        };
      });

      const res = await apiPost<ShadowingSessionEvaluation>('/api/ai/shadowing-evaluate', {
        lessonTitle: activeLesson.title,
        level: activeLesson.level,
        totalLines: activeLesson.lines.length,
        practicedCount: practicedEntries.length,
        lineEvaluations,
      });
      setShadowingSummary(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tổng kết điểm bài Shadowing.');
    } finally {
      setEvaluatingShadowing(false);
    }
  };

  // Dictation Handlers (Parroto-style masked reveal + Start / Replay)
  const maskedDictation = useMemo(
    () => (dictLine ? buildMaskedDictationState(dictLine.en, dictInput) : null),
    [dictLine, dictInput],
  );

  // Auto-record 100% completion + play crisp "ting!" chime the moment all hidden '*' letters are revealed
  useEffect(() => {
    if (practiceTab !== 'dictation' || !dictLine || !maskedDictation?.isComplete) return;
    if (dictResults[dictIdx]?.accuracy === 100) return;
    const result = gradeDictationSentence(dictLine.en, dictLine.en);
    setDictResults((prev) => ({
      ...prev,
      [dictIdx]: { ...result, userText: dictInput.trim() || dictLine.en },
    }));
    setDictSubmissionEval(null);
    if (dictStarted) {
      playCompletionChime();
    }
  }, [practiceTab, dictIdx, dictLine, maskedDictation?.isComplete, dictInput, dictResults, dictStarted]);

  const handlePlayCurrentDictationLine = (targetIdx = dictIdx, overrideRate?: 0.75 | 1.0 | 1.25) => {
    if (!activeLesson) return;
    const targetLine = activeLesson.lines[targetIdx];
    if (!targetLine) return;
    setDictStarted(true);
    window.setTimeout(() => dictInputRef.current?.focus(), 40);

    if (isYoutubeLesson && ytReady && ytPlayerRef.current) {
      handlePlayYoutubeSentenceClip(targetIdx, overrideRate ?? speed);
      return;
    }
    handlePlaySentenceAudio(targetLine.en, overrideRate ?? speed);
  };

  const handleHintNextWord = () => {
    if (!dictLine || !maskedDictation || maskedDictation.isComplete) return;
    const targetTokens = dictLine.en.trim().split(/\s+/).filter(Boolean);
    const hintIdx = maskedDictation.activeWordIndex;
    const nextWordRaw = targetTokens[hintIdx];
    if (!nextWordRaw) return;
    const cleanNextWord = nextWordRaw.replace(/[^a-zA-Z0-9'-]/g, '') || nextWordRaw;

    const priorTargetWords = targetTokens
      .slice(0, hintIdx)
      .map((w) => w.replace(/[^a-zA-Z0-9'-]/g, '') || w);
    const updatedText = [...priorTargetWords, cleanNextWord].join(' ') + ' ';
    setDictAidUsage((prev) => {
      const cur = prev[dictIdx] || { hintedWords: 0, revealedAnswer: false };
      return { ...prev, [dictIdx]: { ...cur, hintedWords: cur.hintedWords + 1 } };
    });
    setDictInput(updatedText);
    setDictStarted(true);
    window.setTimeout(() => dictInputRef.current?.focus(), 20);
  };

  const handleToggleRevealAnswer = () => {
    setDictRevealAnswer((prev) => {
      const next = !prev;
      if (next) {
        setDictAidUsage((usagePrev) => {
          const cur = usagePrev[dictIdx] || { hintedWords: 0, revealedAnswer: false };
          return { ...usagePrev, [dictIdx]: { ...cur, revealedAnswer: true } };
        });
      }
      return next;
    });
  };

  const handleCheckDictation = () => {
    if (!dictLine || !dictInput.trim()) return;
    const result = gradeDictationSentence(dictLine.en, dictInput);
    setDictResults((prev) => ({ ...prev, [dictIdx]: result }));
    setDictSubmissionEval(null);
    if (result.accuracy === 100) {
      playCompletionChime();
    }
  };

  const handleSelectDictLine = (nextIndex: number, autoPlay = false) => {
    stopAllPlayback();
    if (dictLine && dictInput.trim() && nextIndex !== dictIdx && dictResults[dictIdx]?.accuracy !== 100) {
      const currentTyped = dictInput.trim();
      const savedResult = maskedDictation?.isComplete
        ? { ...gradeDictationSentence(dictLine.en, dictLine.en), userText: currentTyped }
        : gradeDictationSentence(dictLine.en, currentTyped);
      setDictResults((prev) => ({ ...prev, [dictIdx]: savedResult }));
    }
    setDictIdx(nextIndex);
    setDictInput(dictResults[nextIndex]?.userText || '');
    setDictRevealAnswer(false);
    setDictShowHint(false);
    if (autoPlay) {
      handlePlayCurrentDictationLine(nextIndex);
    } else if (dictStarted) {
      window.setTimeout(() => dictInputRef.current?.focus(), 30);
    }
  };

  const handleDictationNextSentence = () => {
    if (!activeLesson) return;
    if (dictIdx < activeLesson.lines.length - 1) {
      handleSelectDictLine(dictIdx + 1, true);
      return;
    }
    if (dictLine && dictInput.trim() && dictResults[dictIdx]?.accuracy !== 100) {
      handleCheckDictation();
    }
  };

  dictHandlersRef.current = {
    replay: () => handlePlayCurrentDictationLine(dictIdx),
    next: handleDictationNextSentence,
  };

  useEffect(() => {
    if (!activeLesson || practiceTab !== 'dictation') return;

    const isOtherEditableTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el || el === dictInputRef.current) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (isOtherEditableTarget(e.target)) return;

      if (e.key === 'Shift') {
        if (!e.repeat) {
          shiftChordUsedRef.current = false;
        }
        return;
      }

      if (e.shiftKey) {
        shiftChordUsedRef.current = true;
      }

      const el = e.target as HTMLElement | null;
      const isDictInput = el === dictInputRef.current;

      if ((e.key === 'Tab' && isDictInput) || (e.ctrlKey && e.code === 'Space')) {
        e.preventDefault();
        dictHandlersRef.current.replay();
        return;
      }

      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const tag = el?.tagName;
        if (!isDictInput && (tag === 'BUTTON' || tag === 'A')) return;
        e.preventDefault();
        dictHandlersRef.current.next();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Shift') return;
      if (!isOtherEditableTarget(e.target) && !shiftChordUsedRef.current) {
        e.preventDefault();
        dictHandlersRef.current.replay();
      }
      shiftChordUsedRef.current = false;
    };

    const handleWindowBlur = () => {
      shiftChordUsedRef.current = true;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [activeLesson?.id, practiceTab]);

  const completedDictCount = Object.values(dictResults).filter((r) => r.accuracy === 100).length;
  const attemptedDictCount = Object.keys(dictResults).length;
  const avgDictAccuracy =
    attemptedDictCount > 0
      ? Math.round(
          Object.values(dictResults).reduce((sum, r) => sum + r.accuracy, 0) / attemptedDictCount,
        )
      : 0;

  const selfCompletedPercent = useMemo(() => {
    if (!activeLesson || activeLesson.lines.length === 0) return 0;
    let totalSelfScore = 0;
    activeLesson.lines.forEach((line, i) => {
      const res = dictResults[i];
      if (!res) return;
      const aid = dictAidUsage[i];
      if (aid?.revealedAnswer) return;
      const wordCount = Math.max(1, line.en.trim().split(/\s+/).filter(Boolean).length);
      const hinted = Math.min(wordCount, aid?.hintedWords || 0);
      const indepRatio = Math.max(0, (wordCount - hinted) / wordCount);
      totalSelfScore += (res.accuracy / 100) * indepRatio;
    });
    return Math.round((totalSelfScore / activeLesson.lines.length) * 100);
  }, [activeLesson, dictResults, dictAidUsage]);

  const handleSubmitDictation = async () => {
    if (!activeLesson) return;
    setErrorMsg(null);

    // Include any unsaved typing in the active sentence before submitting
    const mergedResults: Record<number, DictationCheckResult> = { ...dictResults };
    if (dictLine && dictInput.trim() && !mergedResults[dictIdx]) {
      mergedResults[dictIdx] = gradeDictationSentence(dictLine.en, dictInput);
      setDictResults(mergedResults);
    }

    const sentenceDetails = activeLesson.lines.map((line, i) => {
      const r = mergedResults[i];
      const aid = dictAidUsage[i];
      return {
        index: i,
        targetEn: line.en,
        userText: r?.userText || '',
        accuracy: r?.accuracy || 0,
        hintedWords: aid?.hintedWords || 0,
        revealedAnswer: Boolean(aid?.revealedAnswer),
      };
    });

    const attempted = sentenceDetails.filter((d) => d.userText.trim().length > 0);
    if (attempted.length === 0) {
      setErrorMsg('Bạn hãy nghe chép ít nhất 1 câu trước khi nộp bài Dictation.');
      return;
    }

    const totalLen = Math.max(1, activeLesson.lines.length);
    const completedTotal = sentenceDetails.filter((d) => d.accuracy === 100).length;
    const avgAcc = Math.round(
      attempted.reduce((acc, d) => acc + d.accuracy, 0) / attempted.length,
    );

    let selfSum = 0;
    activeLesson.lines.forEach((line, i) => {
      const r = mergedResults[i];
      if (!r) return;
      const aid = dictAidUsage[i];
      if (aid?.revealedAnswer) return;
      const wordCount = Math.max(1, line.en.trim().split(/\s+/).filter(Boolean).length);
      const hinted = Math.min(wordCount, aid?.hintedWords || 0);
      selfSum += (r.accuracy / 100) * Math.max(0, (wordCount - hinted) / wordCount);
    });
    const computedSelfPct = Math.round((selfSum / totalLen) * 100);

    setSubmittingDictation(true);
    try {
      const res = await apiPost<DictationSubmissionEvaluation>('/api/ai/dictation-evaluate', {
        lessonTitle: activeLesson.title,
        level: activeLesson.level,
        totalSentences: totalLen,
        completedSentences: completedTotal,
        selfCompletedPercent: computedSelfPct,
        avgAccuracy: avgAcc,
        sentenceDetails: attempted,
      });
      setDictSubmissionEval(res);
      if (onSaveActivityProgress && activeLesson) {
        const rawKey = activeLesson.sourceType === 'youtube' && activeLesson.embedId ? `yt_${activeLesson.embedId}` : activeLesson.id;
        const doneStatus = completedTotal >= totalLen || avgAcc >= 70 ? 'completed' : 'in_progress';
        void onSaveActivityProgress({
          rawId: rawKey,
          itemType: 'media',
          status: doneStatus,
          completedCount: completedTotal,
          totalCount: Math.max(1, totalLen),
          bestScore: avgAcc,
          lastStage: 'dictation',
          lastIndex: dictIdx,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể nộp bài và chấm điểm Dictation.');
    } finally {
      setSubmittingDictation(false);
    }
  };

  useEffect(() => {
    if (!activeLesson) return;
    const rawKey = activeLesson.sourceType === 'youtube' && activeLesson.embedId ? `yt_${activeLesson.embedId}` : activeLesson.id;
    const shadowDoneCount = Object.keys(shadowingLineScores).length;
    const dictDoneCount = Object.keys(dictResults).length;
    const totalCount = Math.max(1, activeLesson.lines?.length || 1);

    if (shadowDoneCount > 0 || dictDoneCount > 0) {
      savePracticeDraft(progressScopeKey, `media_${rawKey}`, {
        selectedLineIdx,
        shadowingLineScores,
        dictIdx,
        dictResults,
        dictAidUsage,
      });
    }

    if (!onSaveActivityProgress || (shadowDoneCount === 0 && dictDoneCount === 0)) return;
    const completedCount = Math.max(shadowDoneCount, dictDoneCount);
    const avgShadow =
      shadowDoneCount > 0
        ? Math.round(
            Object.values(shadowingLineScores).reduce((sum, s) => sum + (s.score || 0), 0) / shadowDoneCount,
          )
        : 0;
    const avgDict =
      dictDoneCount > 0
        ? Math.round(
            Object.values(dictResults).reduce((sum, r) => sum + (r.accuracy || 0), 0) / dictDoneCount,
          )
        : 0;
    const bestScore = Math.max(avgShadow, avgDict);
    const status: 'in_progress' | 'completed' =
      shadowDoneCount >= totalCount || dictDoneCount >= totalCount ? 'completed' : 'in_progress';
    const sig = `${rawKey}|${practiceTab}|${shadowDoneCount}|${dictDoneCount}|${bestScore}|${status}`;
    if (lastMediaSaveSigRef.current === sig) return;
    lastMediaSaveSigRef.current = sig;

    void onSaveActivityProgress({
      rawId: rawKey,
      itemType: 'media',
      status,
      completedCount,
      totalCount,
      bestScore,
      lastStage: practiceTab,
      lastIndex: practiceTab === 'dictation' ? dictIdx : selectedLineIdx,
    });
  }, [activeLesson?.id, activeLesson?.embedId, practiceTab, selectedLineIdx, dictIdx, shadowingLineScores, dictResults, dictAidUsage]);

  // AI Q&A Handlers
  const submitLessonQuestion = async (payload: {
    questionText?: string;
    audioBase64?: string;
    mimeType?: string;
  }) => {
    if (!activeLesson) return;
    setQaLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiPost<{
        userQuestionTranscript: string;
        answerVi: string;
        keyTakeawaysVi: string[];
        exampleEn: string;
        exampleVi: string;
        suggestedFollowUpQuestions: string[];
      }>('/api/ai/shadowing-qa', {
        lessonTitle: activeLesson.title,
        level: activeLesson.level,
        transcriptLines: activeLesson.lines,
        question: payload.questionText,
        audioBase64: payload.audioBase64,
        mimeType: payload.mimeType,
        history: qaMessages.map((m) => ({ role: m.role, text: m.text })),
      });

      setQaMessages((prev) => [
        ...prev,
        { role: 'user', text: res.userQuestionTranscript },
        {
          role: 'ai',
          text: res.answerVi,
          takeaways: res.keyTakeawaysVi,
          exampleEn: res.exampleEn,
          exampleVi: res.exampleVi,
          followUps: res.suggestedFollowUpQuestions,
        },
      ]);
      setQaInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi câu hỏi tới AI.');
    } finally {
      setQaLoading(false);
    }
  };

  const handleQaMicToggle = async () => {
    setErrorMsg(null);
    if (!qaRecording) {
      try {
        const session = await startMicRecording((lvl) => setMicLevel(lvl));
        setRecorderSession(session);
        setQaRecording(true);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể mở micro.');
      }
      return;
    }
    if (!recorderSession) return;
    setQaRecording(false);
    try {
      const { audioBase64, mimeType } = await recorderSession.stop();
      setRecorderSession(null);
      await submitLessonQuestion({ audioBase64, mimeType });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi gửi câu hỏi giọng nói.');
    }
  };

  // =========================================================================
  // VIEW 1: SHADOWING & DICTATION DIRECTORY (8 CATEGORIES × 10 + LINK BUILDER)
  // =========================================================================
  if (!activeLesson) {
    return (
      <div className="space-y-8">
        {/* Airy Bento EdTech Hero Banner */}
        <section className="hero-grid-bg rounded-3xl border border-slate-200/80 dark:border-slate-800 px-5 py-6 md:px-8 md:py-7 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-[#FCE7F3] dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/60 items-center justify-center shrink-0 p-1.5">
                <FeatureCardArtwork variant="shadowing" />
              </div>
              <div className="space-y-2.5">
                <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                  Shadowing và Phản xạ · Kho {lessons.length} bài ({youtubeLessonsCount} Video YouTube thật) & Nhập kênh YouTube
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#243658] dark:text-slate-50 tracking-tight leading-snug">
                  <span className="inline-block bg-[#FDE047] dark:bg-amber-400 text-[#1E293B] px-2.5 py-0.5 rounded-lg -rotate-1 mr-1.5">
                    Shadowing
                  </span>
                  Nghe Chép Chính Tả &amp; Hỏi Đáp AI
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Luyện nói nhại đồng bộ video từ @DailyEnglishStories27, @EnglishFluent94, @EnglishEasyPractice, @EnglishLifeStory24h, @ImBrian1287, BBC, Vanessa và nhiều kênh uy tín khác.
                </p>

                {/* Mode Switcher Tabs */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDirectoryMode('library')}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      directoryMode === 'library'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 shadow-xs'
                        : 'bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 text-[#243658] dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    Kho bài & Video YouTube ({lessons.length} bài)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirectoryMode('link')}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      directoryMode === 'link'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 shadow-xs'
                        : 'bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 text-[#243658] dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Link2 className="w-4 h-4" />
                    Kênh YouTube & Tạo từ Link
                  </button>
                </div>
              </div>
            </div>

            {/* Compact Voice Config */}
            <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3.5 space-y-2 shrink-0 text-xs shadow-xs">
              <div className="text-slate-600 dark:text-slate-300 font-medium">
                Giọng đọc mẫu chuẩn (Shadowing & Dictation)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleAccentChange('US')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      voiceAccent === 'US'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Anh - Mỹ (US)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAccentChange('UK')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      voiceAccent === 'UK'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Anh - Anh (UK)
                  </button>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleGenderChange('female')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      voiceGender === 'female'
                        ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Nữ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenderChange('male')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      voiceGender === 'male'
                        ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Nam
                  </button>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ml-1 mr-0.5" />
                  <button
                    type="button"
                    onClick={() => setLanguageMode('bilingual')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      effectiveLanguageMode === 'bilingual'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Song ngữ
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguageMode('english_only')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      effectiveLanguageMode === 'english_only'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    English Only
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MODE A: CREATE FROM YOUTUBE / SPOTIFY LINK */}
        {directoryMode === 'link' && (
          <div className="space-y-6">
            <form
              onSubmit={handleBuildFromUrl}
              className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#243658] dark:text-slate-100">
                <Link2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Tạo bài Shadowing & Dictation mới từ YouTube, Spotify hoặc văn bản tự nhập
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Dán link YouTube (youtube.com/watch?v=...) hoặc Spotify (open.spotify.com/episode/...)"
                  className="md:col-span-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Tên bài học / chủ đề (VD: TED Talk Habits)"
                  className="md:col-span-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
                <select
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  className="md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                >
                  {CURRICULUM_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.titleVi}
                    </option>
                  ))}
                </select>
                <select
                  value={levelInput}
                  onChange={(e) => setLevelInput(e.target.value as CefrLevel)}
                  className="md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                >
                  {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((l) => (
                    <option key={l} value={l}>
                      Cấp độ {l}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                <textarea
                  rows={3}
                  value={rawTranscript}
                  onChange={(e) => setRawTranscript(e.target.value)}
                  placeholder="(Tùy chọn) Dán sẵn lời thoại / transcript tiếng Anh để AI tách mốc thời gian, dịch nghĩa Việt và IPA; hoặc để trống để AI tự biên soạn kịch bản chuẩn theo chủ đề."
                  className="md:col-span-9 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={generating}
                  className="md:col-span-3 h-full min-h-[48px] px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {generating ? 'AI đang tạo bài...' : 'Tạo bài Shadowing'}
                </button>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </form>

            {/* LIVE YOUTUBE CHANNEL EXPLORER & IMPORTER */}
            <section className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                    {YOUTUBE_ENGLISH_CHANNELS.length} Kênh YouTube Học Tiếng Anh Chọn Lọc & Tải Video Trực Tiếp
                  </div>
                  <h2 className="text-lg font-semibold text-[#243658] dark:text-slate-100 mt-0.5">
                    Chọn Kênh Hoặc Dán Link Kênh YouTube Để Lấy Video Tạo Shadowing & Dictation
                  </h2>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleLoadYoutubeChannel(channelInput);
                  }}
                  className="flex items-center gap-2 w-full md:w-auto"
                >
                  <input
                    type="text"
                    value={channelInput}
                    onChange={(e) => setChannelInput(e.target.value)}
                    placeholder="Dán link kênh (VD: youtube.com/@DailyEnglishStories27/videos)"
                    className="w-full md:w-80 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    disabled={loadingChannelVideos || !channelInput.trim()}
                    className="px-3.5 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingChannelVideos ? 'animate-spin' : ''}`} />
                    {loadingChannelVideos ? 'Đang tải...' : 'Tải video kênh'}
                  </button>
                </form>
              </div>

              {/* 8 Curated Channels Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {YOUTUBE_ENGLISH_CHANNELS.map((ch) => {
                  const isActive = activeChannelId === ch.id;
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                        isActive
                          ? 'bg-sky-50 dark:bg-sky-500/10 border-sky-500 dark:border-sky-400'
                          : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="text-sky-700 dark:text-sky-300 font-semibold">{ch.accent} · {ch.levelRange}</span>
                          <a
                            href={ch.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1"
                            title="Mở kênh trên YouTube"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <div className="text-sm font-semibold text-[#243658] dark:text-slate-100">{ch.name}</div>
                        <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 truncate">{ch.handle}</div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">{ch.focusVi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLoadYoutubeChannel(ch.url, ch.id)}
                        disabled={loadingChannelVideos}
                        className={`w-full px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold'
                            : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {loadingChannelVideos && isActive ? 'Đang tải video...' : 'Xem video mới nhất'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {channelFetchError && (
                <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{channelFetchError}</span>
                </div>
              )}

              {/* Live Fetched Channel Videos */}
              {channelVideosResult && (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-[#243658] dark:text-slate-100">
                      Video mới nhất từ kênh:{' '}
                      <span className="text-sky-700 dark:text-sky-300">{channelVideosResult.channelTitle}</span> (
                      {channelVideosResult.videos.length} video)
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Chọn cấp độ ở form trên ({levelInput}) rồi bấm tạo bài học ngay từ video bất kỳ
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {channelVideosResult.videos.map((vid) => {
                      const isBuilding = creatingVideoId === vid.videoId;
                      const savedMatch =
                        lessons.find((l) => l.sourceType === 'youtube' && l.embedId === vid.videoId) ||
                        findCachedShadowingLesson(undefined, vid.videoId);
                      const isAlreadyFullSynced = Boolean(savedMatch?.fullSynced);
                      return (
                        <div
                          key={vid.videoId}
                          className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="aspect-video bg-slate-950 relative overflow-hidden">
                              <img
                                src={vid.thumbnail}
                                alt={vid.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover opacity-90"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                            </div>
                            <div className="p-4 space-y-1.5">
                              {isAlreadyFullSynced && (
                                <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Đã lưu đủ {savedMatch?.lines.length} câu</span>
                                </div>
                              )}
                              <h3 className="text-sm font-semibold text-[#243658] dark:text-slate-100 line-clamp-2">{vid.title}</h3>
                              {vid.descriptionSnippet && (
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">{vid.descriptionSnippet}</p>
                              )}
                            </div>
                          </div>

                          <div className="px-4 pb-4 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleBuildFromFetchedVideo(vid, 'shadowing')}
                              disabled={creatingVideoId !== null}
                              className="flex-1 px-2.5 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              {isBuilding
                                ? 'Đang đồng bộ full video...'
                                : isAlreadyFullSynced
                                  ? 'Mở Shadowing đã lưu'
                                  : 'Tạo Shadowing'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBuildFromFetchedVideo(vid, 'dictation')}
                              disabled={creatingVideoId !== null}
                              className="px-2.5 py-2 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-medium rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              {isAlreadyFullSynced ? 'Dictation đã lưu' : 'Dictation'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Saved Link Lessons List */}
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-[#243658] dark:text-slate-100">
                Kho Video YouTube có sẵn & Bài bạn đã tạo ({linkLessons.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {linkLessons.map((les) => (
                  <div
                    key={les.id}
                    className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-xs rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#243658] dark:hover:border-sky-400 transition-all hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="aspect-video relative bg-slate-950 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                        <img
                          src={getShadowingLessonImage(les)}
                          alt={les.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = getCategoryImage(les.categoryId);
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">{les.level}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {les.sourceType === 'youtube'
                              ? 'Video YouTube'
                              : les.sourceType === 'spotify'
                                ? 'Spotify'
                                : 'Tự tạo'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{les.lines.length} câu</span>
                          {les.fullSynced && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-700 dark:text-emerald-300 font-medium">Đã đồng bộ đủ</span>
                            </>
                          )}
                        </div>
                        {(les.channelHandle || les.channelName) && (
                          <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                            <Video className="w-3.5 h-3.5 shrink-0" />
                            <span>{les.channelHandle || les.channelName}</span>
                          </div>
                        )}
                        <h3 className="text-base font-semibold text-[#243658] dark:text-slate-100">{les.title}</h3>
                        {les.descriptionVi && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{les.descriptionVi}</p>
                        )}
                      </div>
                    </div>
                    <div className="px-5 pb-5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openLesson(les, 'shadowing')}
                        className="flex-1 px-3 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                      >
                        Mở Shadowing
                      </button>
                      <button
                        type="button"
                        onClick={() => openLesson(les, 'dictation')}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg cursor-pointer"
                      >
                        Dictation
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODE B: 8 CATEGORIES × 10 CURATED LESSONS LIBRARY */}
        {directoryMode === 'library' && (
          <div className="space-y-6">
            {/* Visual 8-Category Selector Grid */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#243658] dark:text-slate-100">
                  Chọn 1 trong 8 chủ đề (10 bài / chủ đề · đủ cấp độ A1–C1)
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('ALL')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    selectedCategoryId === 'ALL'
                      ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 font-semibold'
                      : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Tất cả 8 chủ đề ({lessons.length} bài)
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {CURRICULUM_CATEGORIES.map((cat) => {
                  const catCount = lessons.filter((l) => l.categoryId === cat.id).length;
                  const isSelected = selectedCategoryId === cat.id;
                  const bento = getCategoryBentoStyle(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(isSelected ? 'ALL' : cat.id)}
                      className={`group rounded-2xl overflow-hidden flex flex-col text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer bg-white dark:bg-slate-800/90 ${
                        isSelected
                          ? 'border-2 border-[#243658] dark:border-sky-400 shadow-[0_3px_0_#243658] dark:shadow-none'
                          : 'border border-slate-200 dark:border-slate-700 hover:border-[#243658] dark:hover:border-sky-400 shadow-xs'
                      }`}
                    >
                      <div className={`w-full px-3 py-3 flex items-center justify-between gap-2 ${bento.pastelBg}`}>
                        <CategoryArtwork categoryId={cat.id} className="w-10 h-10 shrink-0" />
                        <div className="text-right">
                          <div className={`text-[11px] font-mono font-bold tabular-nums ${bento.badgeText}`}>
                            0{cat.number} · {catCount} bài
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-[#243658] dark:text-sky-300 ml-auto mt-1" />
                          )}
                        </div>
                      </div>
                      <div className="px-3 py-2.5 bg-white dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-700/80 w-full flex-1 flex flex-col justify-center">
                        <div className="text-xs font-bold text-[#243658] dark:text-slate-100 leading-snug line-clamp-1">
                          {cat.titleVi}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{cat.titleEn}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Level Filter + Channel Filter + Search Bar */}
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none rounded-lg w-fit">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFilterLevel(lvl)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                        filterLevel === lvl ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {lvl === 'ALL' ? 'Tất cả cấp' : lvl}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm bài học Shadowing / YouTube..."
                    className="w-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                  />
                </div>
              </div>

              {/* YouTube Channel Source Filter Strip */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400 mr-1">Nguồn YouTube:</span>
                <button
                  type="button"
                  onClick={() => setSelectedChannelFilter('ALL')}
                  className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                    selectedChannelFilter === 'ALL'
                      ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 font-semibold'
                      : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Tất cả ({lessons.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChannelFilter('YOUTUBE_ONLY')}
                  className={`px-2.5 py-1 rounded-md border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    selectedChannelFilter === 'YOUTUBE_ONLY'
                      ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 border-emerald-600 dark:border-emerald-400 font-semibold'
                      : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300 hover:border-emerald-400 dark:hover:border-emerald-500/60'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  Video YouTube ({youtubeLessonsCount})
                </button>
                {YOUTUBE_ENGLISH_CHANNELS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannelFilter(ch.handle)}
                    className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                      selectedChannelFilter === ch.handle
                        ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 font-semibold'
                        : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {ch.handle}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-600 dark:text-slate-400 mr-1">Tiến độ:</span>
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'in_progress', label: 'Đang làm dở' },
                    { id: 'completed', label: 'Đã hoàn thành' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                      statusFilter === opt.id
                        ? opt.id === 'completed'
                          ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                          : opt.id === 'in_progress'
                            ? 'bg-amber-500 text-slate-950 border-amber-500 font-semibold'
                            : 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 font-semibold'
                        : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Lesson Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredLessons.map((les) => {
                const prog = getMediaProgressInfo(les);
                return (
                  <div
                    key={les.id}
                    className={`bg-white dark:bg-[#1E293B] border shadow-xs rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#243658] dark:hover:border-sky-400 transition-all hover:-translate-y-0.5 ${
                      prog.status === 'completed'
                        ? 'border-emerald-300 dark:border-emerald-700/70'
                        : prog.status === 'in_progress'
                          ? 'border-amber-300 dark:border-amber-700/70'
                          : 'border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    <div>
                      <div className="aspect-video bg-slate-950 relative overflow-hidden border-b border-slate-100 dark:border-slate-800">
                        <img
                          src={getShadowingLessonImage(les)}
                          alt={les.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = getCategoryImage(les.categoryId);
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="p-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">{les.level}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{les.lines.length} câu</span>
                            {les.fullSynced && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-700 dark:text-emerald-300 font-medium">Đã đồng bộ đủ</span>
                              </>
                            )}
                          </div>
                          {prog.status === 'completed' && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              Đã hoàn thành{prog.bestScore > 0 ? ` (${prog.bestScore}%)` : ''}
                            </span>
                          )}
                          {prog.status === 'in_progress' && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 font-semibold">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              Đang làm dở ({prog.completedCount}/{prog.totalCount} câu)
                            </span>
                          )}
                        </div>
                        {les.sourceType === 'youtube' && (
                          <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                            <Video className="w-3.5 h-3.5 shrink-0" />
                            <span>Video YouTube{les.channelHandle ? ` · ${les.channelHandle}` : ''}</span>
                          </div>
                        )}
                        <h3 className="text-base font-semibold text-[#243658] dark:text-slate-100">{les.title}</h3>
                        {les.descriptionVi && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{les.descriptionVi}</p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-1 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => openLesson(les, 'shadowing')}
                      className="px-2.5 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Shadowing
                    </button>
                    <button
                      type="button"
                      onClick={() => openLesson(les, 'dictation')}
                      className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Dictation
                    </button>
                    <button
                      type="button"
                      onClick={() => openLesson(les, 'qa')}
                      className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-emerald-700 dark:text-emerald-300 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Hỏi AI
                    </button>
                  </div>
                </div>
                );
              })}
            </div>

            {filteredLessons.length === 0 && (
              <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Không tìm thấy bài học phù hợp bộ lọc hiện tại. Thử đổi chủ đề hoặc từ khóa tìm kiếm.
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ACTIVE LESSON STUDIO (1. SHADOWING | 2. DICTATION | 3. AI Q&A)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Studio Header Bar */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => {
              stopAllPlayback();
              setActiveLesson(null);
            }}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
            title="Quay lại thư viện bài học"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <img
            src={getShadowingLessonImage(activeLesson)}
            alt={activeLesson.title}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = getCategoryImage(activeLesson.categoryId);
            }}
            className="w-16 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 hidden sm:block"
          />
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">{activeLesson.level}</span>
              <span aria-hidden="true">·</span>
              <span>{activeLesson.categoryTitleVi || 'Media Lesson'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeLesson.lines.length} câu</span>
              {activeLesson.fullSynced && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-medium inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Đã lưu đủ câu
                  </span>
                </>
              )}
              {(activeLesson.channelHandle || activeLesson.channelName) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-300">
                    {activeLesson.channelHandle || activeLesson.channelName}
                  </span>
                </>
              )}
              {activeLesson.sourceType === 'youtube' && activeLesson.embedId && (
                <>
                  <a
                    href={activeLesson.sourceUrl || `https://www.youtube.com/watch?v=${activeLesson.embedId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 hover:text-sky-800 dark:hover:text-sky-200 underline underline-offset-2"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Mở trên YouTube
                  </a>
                  <button
                    type="button"
                    onClick={handleSyncFullVideoScript}
                    disabled={syncingFullVideo}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-300 rounded text-[11px] font-medium cursor-pointer disabled:opacity-50"
                    title="Tải toàn bộ câu phụ đề đầy đủ từ video YouTube"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncingFullVideo ? 'animate-spin' : ''}`} />
                    {syncingFullVideo
                      ? 'Đang đồng bộ hết video...'
                      : activeLesson.fullSynced
                        ? 'Đồng bộ lại'
                        : 'Đồng bộ full câu từ video'}
                  </button>
                </>
              )}
            </div>
            <h2 className="text-lg md:text-xl font-semibold text-[#243658] dark:text-slate-50">{activeLesson.title}</h2>
          </div>
        </div>

        {/* 3 Practice Mode Switcher + Voice Selector + Language Mode */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => handleAccentChange(voiceAccent === 'US' ? 'UK' : 'US')}
              className="px-2.5 py-1.5 rounded bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-transparent text-sky-700 dark:text-sky-300 font-mono font-semibold cursor-pointer"
              title="Đổi giọng Anh-Mỹ / Anh-Anh"
            >
              {voiceAccent}
            </button>
            <button
              type="button"
              onClick={() => handleGenderChange(voiceGender === 'female' ? 'male' : 'female')}
              className="px-2.5 py-1.5 rounded bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-transparent text-emerald-700 dark:text-emerald-300 font-medium cursor-pointer"
              title="Đổi giọng Nam / Nữ"
            >
              {voiceGender === 'female' ? 'Nữ' : 'Nam'}
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
            <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ml-1 mr-0.5" />
            <button
              type="button"
              onClick={() => setLanguageMode('bilingual')}
              className={`px-2.5 py-1.5 rounded cursor-pointer ${
                effectiveLanguageMode === 'bilingual'
                  ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Song ngữ
            </button>
            <button
              type="button"
              onClick={() => setLanguageMode('english_only')}
              className={`px-2.5 py-1.5 rounded cursor-pointer ${
                effectiveLanguageMode === 'english_only'
                  ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              English Only
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
            <button
              type="button"
              onClick={() => {
                stopAllPlayback();
                setPracticeTab('shadowing');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                practiceTab === 'shadowing'
                  ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              1. Shadowing
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllPlayback();
                setPracticeTab('dictation');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                practiceTab === 'dictation'
                  ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              2. Dictation (Chép chính tả)
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllPlayback();
                setPracticeTab('qa');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                practiceTab === 'qa'
                  ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              3. Hỏi đáp AI
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {syncingFullVideo && (
        <div className="flex items-center gap-2 text-xs text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/60 rounded-lg p-3">
          <RefreshCw className="w-4 h-4 shrink-0 animate-spin" />
          <span>
            Đang đồng bộ toàn bộ câu thoại trong video cho cả Shadowing &amp; Dictation... Kết quả sẽ được lưu lại để các lần sau mở ngay lập tức.
          </span>
        </div>
      )}
      {statusMsg && (
        <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/60 rounded-lg p-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* TAB 1: SHADOWING STUDIO */}
      {practiceTab === 'shadowing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Câu hiện tại{' '}
                  <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">
                    {effectiveLineIdx + 1}/{activeLesson.lines.length}
                  </span>
                  {isYoutubeLesson && (
                    <span className="ml-2 text-emerald-700 dark:text-emerald-300">
                      · Đồng bộ video {ytReady ? 'sẵn sàng' : 'đang kết nối...'}
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums">
                  {formatTimeDisplay(currentTime)} / {formatTimeDisplay(maxEndSec)}
                </span>
              </div>

              {/* Video Player OR Interactive 16:9 Shadowing Video Stage */}
              {activeLesson.sourceType === 'youtube' && activeLesson.embedId && !ytFallbackMode ? (
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 relative">
                  <div ref={ytContainerRef} className="w-full h-full" />
                  {!ytReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 text-xs text-slate-300">
                      Đang tải trình phát YouTube đồng bộ...
                    </div>
                  )}
                </div>
              ) : activeLesson.sourceType === 'spotify' && activeLesson.embedId ? (
                <div className="w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <iframe
                    title={activeLesson.title}
                    src={`https://open.spotify.com/embed/${activeLesson.embedId}?theme=0`}
                    width="100%"
                    height="152"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0B1120]">
                  <img
                    src={getShadowingLessonImage(activeLesson)}
                    alt={activeLesson.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = getCategoryImage(activeLesson.categoryId);
                    }}
                    className={`w-full h-full object-cover opacity-65 transition-transform duration-700 ${
                      syncPlaying || ttsPlayingLine ? 'animate-hero-drift scale-105' : ''
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/55 to-[#0B1120]/30" />

                  {/* Top Studio Overlay Bar */}
                  <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-sky-300 truncate">
                      {syncPlaying || ttsPlayingLine
                        ? `Đang phát đồng bộ (${voiceAccent} · ${voiceGender === 'female' ? 'Nữ' : 'Nam'} · ${speed}x)`
                        : shadowingPaused
                          ? pausedAtSentenceEnd
                            ? `Đã dừng cuối câu #${effectiveLineIdx + 1}`
                            : `Đang tạm dừng câu #${effectiveLineIdx + 1}`
                          : activeLesson.categoryTitleVi || 'Video Shadowing Studio'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleToggleSyncPlay}
                        className="px-3 py-1.5 bg-slate-950/80 hover:bg-sky-500 hover:text-slate-950 border border-slate-700 text-slate-100 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {syncPlaying || ttsPlayingLine ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            Tạm dừng
                          </>
                        ) : shadowingPaused ? (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Tiếp tục
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            {autoPausePerSentence ? 'Phát từng câu' : 'Phát video & phụ đề'}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleNextShadowingLine}
                        disabled={effectiveLineIdx >= activeLesson.lines.length - 1}
                        className="px-2.5 py-1.5 bg-slate-950/80 hover:bg-emerald-500 hover:text-slate-950 border border-slate-700 text-slate-100 text-xs font-medium rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        title="Chuyển sang câu tiếp theo"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        Câu tiếp
                      </button>
                    </div>
                  </div>

                  {/* Animated Audio Visualizer Bars when actively speaking */}
                  <div className="absolute inset-x-4 bottom-24 flex items-end justify-center gap-1.5 h-8 pointer-events-none">
                    {[0.45, 0.85, 0.6, 1.0, 0.75, 0.9, 0.55, 0.8, 0.5].map((h, barIdx) => (
                      <span
                        key={barIdx}
                        className={`w-1.5 rounded-full transition-all duration-200 ${
                          syncPlaying || ttsPlayingLine
                            ? 'bg-sky-400/90 animate-pulse'
                            : 'bg-slate-600/40'
                        }`}
                        style={{
                          height: syncPlaying || ttsPlayingLine ? `${Math.round(h * 100)}%` : '22%',
                        }}
                      />
                    ))}
                  </div>

                  {/* Cinema Subtitle Overlay */}
                  {currentLine && (
                    <div className="absolute inset-x-4 bottom-3.5 bg-slate-950/85 backdrop-blur-sm border border-slate-700/70 rounded-xl px-4 py-3 space-y-1">
                      <div className="text-sm md:text-base font-medium text-slate-50 leading-snug">
                        {currentLine.en}
                      </div>
                      {effectiveLanguageMode === 'bilingual' && (
                        <div className="text-xs text-slate-300">{currentLine.vi}</div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Clickable Timeline Scrubber */}
              <div className="space-y-1.5">
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Thanh thời gian bài học"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(maxEndSec)}
                  aria-valuenow={Math.round(currentTime)}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    handleSeekTimeline(ratio * maxEndSec);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') handleSeekTimeline(currentTime + 2);
                    if (e.key === 'ArrowLeft') handleSeekTimeline(currentTime - 2);
                  }}
                  className="h-2 w-full bg-slate-200 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-full overflow-hidden cursor-pointer relative"
                >
                  <div
                    className="h-full bg-[#243658] dark:bg-sky-400 transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.max(0, (currentTime / Math.max(1, maxEndSec)) * 100))}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <span>Bấm vào thanh thời gian hoặc câu bên phải để tua video & phụ đề</span>
                  <span>
                    {formatTimeDisplay(currentTime)} / {formatTimeDisplay(maxEndSec)}
                  </span>
                </div>
              </div>

              {/* Synced Karaoke Card */}
              <div className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/70 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleSyncPlay}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        syncPlaying || ttsPlayingLine
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : shadowingPaused
                            ? 'bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950'
                            : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                      }`}
                    >
                      {syncPlaying || ttsPlayingLine ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      {syncPlaying || ttsPlayingLine
                        ? 'Tạm dừng'
                        : shadowingPaused
                          ? 'Tiếp tục'
                          : autoPausePerSentence
                            ? 'Phát từng câu'
                            : isYoutubeLesson
                              ? 'Phát Video + Phụ đề'
                              : 'Phát đồng bộ cả bài'}
                    </button>

                    <button
                      type="button"
                      onClick={handleNextShadowingLine}
                      disabled={effectiveLineIdx >= activeLesson.lines.length - 1}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                        pausedAtSentenceEnd
                          ? 'bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border-sky-500 dark:border-sky-400 text-sky-800 dark:text-sky-200'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-600 text-[#243658] dark:text-slate-100'
                      }`}
                      title="Chuyển ngay sang câu tiếp theo và phát"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      Câu tiếp theo
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleAutoPausePerSentence}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        autoPausePerSentence
                          ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-500 dark:border-sky-400 text-sky-700 dark:text-sky-200 font-semibold'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                      title="Tự động dừng sau khi phát xong từng câu để bạn có thời gian nói nhại theo"
                    >
                      <StepForward className="w-3.5 h-3.5" />
                      Dừng từng câu: {autoPausePerSentence ? 'Bật' : 'Tắt'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setLoopSentence((v) => {
                          const next = !v;
                          loopSentenceRef.current = next;
                          if (next) {
                            autoPausePerSentenceRef.current = false;
                            setAutoPausePerSentence(false);
                          }
                          return next;
                        })
                      }
                      className={`px-3 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                        loopSentence
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 dark:border-emerald-400 text-emerald-700 dark:text-emerald-200'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                      title="Lặp lại liên tục câu đang chọn"
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      Lặp câu này
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        stopAllPlayback();
                        setCurrentTime(0);
                        setSelectedLineIdx(0);
                        if (isYoutubeLesson && ytReady && ytPlayerRef.current) {
                          try {
                            ytPlayerRef.current.seekTo(0, true);
                          } catch {
                            // Ignore
                          }
                        }
                      }}
                      className="p-2 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer"
                      title="Đặt lại từ đầu"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {([0.75, 1.0, 1.25] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSpeed(spd)}
                        className={`px-2 py-1 rounded text-xs font-mono tabular-nums cursor-pointer ${
                          speed === spd ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-transparent text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                {shadowingPaused && !syncPlaying && !ttsPlayingLine && (
                  <div className="text-xs px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/70 text-sky-800 dark:text-sky-200">
                    {pausedAtSentenceEnd
                      ? `Đã dừng tự động cuối câu #${effectiveLineIdx + 1}/${activeLesson.lines.length} — Hãy nói nhại theo, bấm "Tiếp tục" hoặc "Câu tiếp theo" để qua câu mới.`
                      : `Đang tạm dừng ở câu #${effectiveLineIdx + 1}/${activeLesson.lines.length} — Bấm "Tiếp tục" để nghe tiếp hoặc "Câu tiếp theo" để chuyển câu.`}
                  </div>
                )}

                {currentLine && (
                  <div className="space-y-2 pt-1">
                    <ClickableTranscript
                      text={currentLine.en}
                      isPlaying={syncPlaying || ttsPlayingLine}
                      progressRatio={lineProgress}
                      onWordClick={onLookupWord}
                      className="text-lg md:text-xl font-medium text-[#243658] dark:text-slate-50 leading-relaxed"
                    />
                    <div className="font-mono text-xs text-sky-700 dark:text-sky-300/90">{currentLine.ipa}</div>
                    {effectiveLanguageMode === 'bilingual' ? (
                      <div className="text-sm text-slate-600 dark:text-slate-300">{currentLine.vi}</div>
                    ) : (
                      <div className="text-xs font-mono text-amber-700 dark:text-amber-300/90">
                        English Only · Đang ẩn nghĩa tiếng Việt
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                  {isYoutubeLesson && (
                    <button
                      type="button"
                      onClick={() => handlePlayYoutubeSentenceClip(effectiveLineIdx)}
                      className="px-3.5 py-2 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-sky-300 dark:border-sky-500/50 text-sky-700 dark:text-sky-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      Phát đoạn video câu này
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handlePlaySentenceWithVideoSync(effectiveLineIdx)}
                    className="px-3.5 py-2 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    {isYoutubeLesson ? 'Đọc giọng AI + Chạy video' : `Đọc câu (${voiceAccent} · ${voiceGender === 'female' ? 'Nữ' : 'Nam'} · ${speed}x)`}
                  </button>

                  <button
                    type="button"
                    onClick={handlePracticeLineMic}
                    disabled={analyzing}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                      isRecording ? 'bg-rose-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950'
                    }`}
                  >
                    {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {isRecording ? 'Dừng & Chấm' : analyzing ? 'Đang chấm...' : 'Nói nhại theo'}
                  </button>
                  {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
                </div>
              </div>
            </div>
          </div>

          {/* Right Zone: Subtitle Timeline & Pronunciation Feedback & Session Evaluation */}
          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#243658] dark:text-slate-100">
                Danh sách câu trong bài ({activeLesson.lines.length} câu)
              </h3>
              <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-semibold">
                Đã nói {Object.keys(shadowingLineScores).length}/{activeLesson.lines.length}
              </span>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {activeLesson.lines.map((line, idx) => {
                const isCurrent = idx === effectiveLineIdx;
                const lineEval = shadowingLineScores[idx];
                return (
                  <button
                    key={idx}
                    ref={(el) => {
                      lineRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => handleSelectTranscriptLine(idx)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                      isCurrent
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-400 dark:border-sky-400/70'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      <span>
                        #{idx + 1} · {formatTimeDisplay(line.startSec)} – {formatTimeDisplay(line.endSec)}
                      </span>
                      <div className="flex items-center gap-2">
                        {lineEval && (
                          <span
                            className={`font-semibold ${
                              lineEval.score >= 80 ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {lineEval.score}đ · IPA {lineEval.ipaAccuracyPercent}%
                          </span>
                        )}
                        {isCurrent && (
                          <span className="text-sky-700 dark:text-sky-300 font-sans font-medium">
                            {syncPlaying || ttsPlayingLine ? 'Đang chạy' : 'Đang chọn'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-sm text-[#243658] dark:text-slate-100 font-medium">{line.en}</div>
                    {effectiveLanguageMode === 'bilingual' && line.vi && (
                      <div className="text-xs text-slate-600 dark:text-slate-400">{line.vi}</div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {Object.keys(shadowingLineScores).length === 0
                  ? 'Nói nhại ít nhất 1 câu để mở đánh giá tổng kết'
                  : `Đã luyện ${Object.keys(shadowingLineScores).length}/${activeLesson.lines.length} câu`}
              </span>
              <button
                type="button"
                onClick={handleEvaluateShadowingLesson}
                disabled={evaluatingShadowing || Object.keys(shadowingLineScores).length === 0}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {evaluatingShadowing ? 'AI đang tổng kết...' : 'Kết thúc & Chấm điểm bài'}
              </button>
            </div>

            {shadowingSummary && (
              <div className="bg-emerald-50/70 dark:bg-slate-900/90 border border-emerald-300 dark:border-emerald-500/45 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3 border-b border-emerald-200 dark:border-slate-800 pb-2.5">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Đánh giá bài Shadowing</div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                      {shadowingSummary.overallScore}/100
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums space-y-0.5 text-slate-600 dark:text-slate-300">
                    <div>
                      Hoàn thành: <span className="text-sky-700 dark:text-sky-300 font-semibold">{shadowingSummary.completionPercent}%</span> (
                      {shadowingSummary.practicedCount}/{shadowingSummary.totalLines})
                    </div>
                    <div>
                      Phát âm TB: <span className="text-emerald-700 dark:text-emerald-300 font-semibold">{shadowingSummary.pronunciationAvg}đ</span>
                    </div>
                  </div>
                </div>

                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{shadowingSummary.summaryVi}</p>

                {shadowingSummary.strengthsVi.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-semibold text-emerald-700 dark:text-emerald-300">Điểm làm tốt:</div>
                    <ul className="space-y-0.5 text-slate-700 dark:text-slate-300">
                      {shadowingSummary.strengthsVi.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {shadowingSummary.improvementsVi.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-semibold text-amber-700 dark:text-amber-300">Điểm cần cải thiện:</div>
                    <ul className="space-y-0.5 text-slate-700 dark:text-slate-300">
                      {shadowingSummary.improvementsVi.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {shadowingSummary.recommendedRetryIndices.length > 0 && (
                  <div className="pt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Luyện lại câu chưa chắc:</span>
                    {shadowingSummary.recommendedRetryIndices.map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectTranscriptLine(idx)}
                        className="px-2 py-1 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-300 rounded font-mono cursor-pointer"
                      >
                        Câu #{idx + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {feedback && (
              <PronunciationResultPanel
                feedback={feedback}
                recordedAudioUrl={recordedAudioUrl}
                onPlaySample={
                  currentLine
                    ? () =>
                        isYoutubeLesson && ytReady && ytPlayerRef.current
                          ? handlePlayYoutubeSentenceClip(effectiveLineIdx)
                          : handlePlaySentenceWithVideoSync(effectiveLineIdx)
                    : undefined
                }
                onWordLookup={currentLine ? (w) => onLookupWord(w, currentLine.en) : undefined}
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DICTATION (PARROTO-STYLE MASKED LETTER REVEAL) */}
      {practiceTab === 'dictation' && dictLine && maskedDictation && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Top Status & Speed Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    Câu <strong className="font-mono tabular-nums text-sky-700 dark:text-sky-300">{dictIdx + 1}/{activeLesson.lines.length}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Hoàn thành <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-semibold">{completedDictCount}/{activeLesson.lines.length}</span> câu
                    {attemptedDictCount > 0 && ` (TB ${avgDictAccuracy}%)`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Tự làm độc lập: <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">{selfCompletedPercent}%</span>
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {([0.75, 1.0, 1.25] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setSpeed(spd)}
                      className={`px-2.5 py-1 rounded text-xs font-mono tabular-nums cursor-pointer ${
                        speed === spd ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              {/* YouTube Video Mini-Stage for Dictation (with Blind-Listening Cover so captions don't spoil) */}
              {isYoutubeLesson && (
                <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-full sm:w-52 aspect-video rounded-lg overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 relative shrink-0">
                    <div ref={ytContainerRef} className="w-full h-full" />
                    {blindDictationOverlay && (
                      <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-3 text-center gap-1.5">
                        <Headphones className="w-5 h-5 text-sky-400" />
                        <span className="text-[11px] font-medium text-slate-200">
                          Đang che video để nghe chép tập trung
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2 text-xs">
                    <div className="text-[#243658] dark:text-slate-200 font-medium">
                      Đoạn video câu #{dictIdx + 1}/{activeLesson.lines.length} · {formatTimeDisplay(dictLine.startSec)} – {formatTimeDisplay(dictLine.endSec)}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlayCurrentDictationLine(dictIdx)}
                        disabled={!ytReady}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Video className="w-3.5 h-3.5" />
                        {ytReady ? 'Phát đoạn video gốc' : 'Đang nạp video...'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlindDictationOverlay((v) => !v)}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {blindDictationOverlay ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        {blindDictationOverlay ? 'Hiện hình video' : 'Che hình luyện nghe'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSyncFullVideoScript}
                        disabled={syncingFullVideo}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncingFullVideo ? 'animate-spin' : ''}`} />
                        {syncingFullVideo
                          ? 'Đang lấy toàn bộ câu video...'
                          : activeLesson.fullSynced
                            ? `Đã đồng bộ đủ ${activeLesson.lines.length} câu (Đồng bộ lại)`
                            : 'Tải full câu trong video'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Primary Playback Controls: Bắt đầu & Phát lại câu đang đọc */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {!dictStarted ? (
                    <button
                      type="button"
                      onClick={() => handlePlayCurrentDictationLine(dictIdx)}
                      className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Bắt đầu nghe chép
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handlePlayCurrentDictationLine(dictIdx)}
                      className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {syncPlaying || ttsPlayingLine ? 'Đang phát câu...' : 'Phát lại câu đang đọc'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handlePlayCurrentDictationLine(dictIdx, 0.75)}
                    className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Nghe chậm 0.75x
                  </button>

                  {isYoutubeLesson && (
                    <button
                      type="button"
                      onClick={() => handlePlaySentenceAudio(dictLine.en, speed)}
                      className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      title="Nghe lại bằng giọng AI chuẩn để đối chiếu phát âm"
                    >
                      <Headphones className="w-3.5 h-3.5" />
                      Giọng AI
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleHintNextWord}
                    disabled={maskedDictation.isComplete}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-amber-700 dark:text-amber-300 font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Gợi ý 1 từ
                  </button>
                  <button
                    type="button"
                    onClick={() => setDictShowHint((v) => !v)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                    {dictShowHint ? 'Ẩn nghĩa' : 'Nghĩa Việt'}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleRevealAnswer}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {dictRevealAnswer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {dictRevealAnswer ? 'Ẩn đáp án' : 'Xem đáp án'}
                  </button>
                </div>
              </div>

              {/* Masked '*' Sentence Display (Parroto-style: correct letters reveal immediately) */}
              <div className="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {maskedDictation.isComplete
                      ? 'Hoàn thành chính xác câu này!'
                      : 'Gõ chữ cái nghe được — chữ đúng sẽ tự động hiện thay dấu *'}
                  </span>
                  <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">
                    {maskedDictation.revealedChars}/{maskedDictation.totalMaskChars} ký tự
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2.5 text-xl md:text-2xl leading-relaxed tracking-wide py-1">
                  {maskedDictation.tokens.map((tok, wordIdx) => (
                    <span
                      key={wordIdx}
                      className={`inline-flex items-baseline pb-0.5 border-b-2 transition-colors ${
                        tok.fullyMatched
                          ? 'border-emerald-500 dark:border-emerald-500/60'
                          : tok.hasTypo
                            ? 'border-rose-500 dark:border-rose-400/80'
                            : tok.isActive
                              ? 'border-sky-600 dark:border-sky-400'
                              : 'border-slate-300 dark:border-slate-700/70'
                      }`}
                    >
                      {tok.chars.map((chObj, charIdx) => {
                        if (!chObj.isMaskTarget) {
                          return (
                            <span key={charIdx} className="text-slate-500 dark:text-slate-400 font-normal">
                              {chObj.char}
                            </span>
                          );
                        }
                        if (chObj.revealed || dictRevealAnswer) {
                          return (
                            <span
                              key={charIdx}
                              className={
                                chObj.revealed
                                  ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                  : 'text-amber-700 dark:text-amber-300/90 font-semibold'
                              }
                            >
                              {chObj.char}
                            </span>
                          );
                        }
                        return (
                          <span key={charIdx} className="font-mono text-slate-400 dark:text-slate-500 select-none">
                            *
                          </span>
                        );
                      })}
                    </span>
                  ))}
                </div>

                {maskedDictation.hasActiveTypo && !maskedDictation.isComplete && (
                  <div className="text-xs text-rose-700 dark:text-rose-300">
                    Có ký tự chưa khớp ở từ đang gạch đỏ — bạn cứ sửa lại chữ hoặc bấm &quot;Phát lại câu đang đọc&quot;.
                  </div>
                )}

                {dictShowHint && !maskedDictation.isComplete && !dictRevealAnswer && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-slate-800">
                    Nghĩa câu ({dictLine.en.split(/\s+/).length} từ): <span className="text-slate-900 dark:text-slate-100 font-medium">{dictLine.vi}</span>
                  </div>
                )}

                {(maskedDictation.isComplete || dictRevealAnswer) && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                    <ClickableTranscript
                      text={dictLine.en}
                      isPlaying={false}
                      progressRatio={0}
                      onWordClick={onLookupWord}
                      className="text-base font-medium text-emerald-700 dark:text-emerald-200"
                    />
                    <div className="font-mono text-xs text-sky-700 dark:text-sky-300">{dictLine.ipa}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">{dictLine.vi}</div>
                  </div>
                )}
              </div>

              {/* Typing Input Box + Shortcuts */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    ref={dictInputRef}
                    type="text"
                    value={dictInput}
                    onChange={(e) => {
                      if (!dictStarted) setDictStarted(true);
                      setDictInput(e.target.value);
                    }}
                    placeholder="Bấm 'Bắt đầu nghe chép' rồi gõ câu tiếng Anh (Shift: phát lại · Enter: câu tiếp)..."
                    className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setDictInput('');
                      dictInputRef.current?.focus();
                    }}
                    disabled={!dictInput}
                    className="px-3.5 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-xl cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    Xóa gõ lại
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span>Phím tắt:</span>
                    <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-[#243658] dark:text-slate-200">
                      Shift
                    </kbd>
                    <span>phát lại câu đang đọc ·</span>
                    <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-[#243658] dark:text-slate-200">
                      Enter
                    </kbd>
                    <span>sang câu tiếp theo</span>
                  </span>

                  <div className="flex items-center gap-2">
                    {dictIdx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSelectDictLine(dictIdx - 1, true)}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg cursor-pointer"
                      >
                        ← Câu trước
                      </button>
                    )}

                    {dictIdx < activeLesson.lines.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleSelectDictLine(dictIdx + 1, true)}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                          maskedDictation.isComplete
                            ? 'bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950'
                            : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        Câu tiếp theo →
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSubmitDictation}
                      disabled={submittingDictation}
                      className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {submittingDictation ? 'AI đang chấm bài...' : 'Nộp bài Dictation'}
                    </button>
                  </div>
                </div>
              </div>

              {dictSubmissionEval && (
                <div className="bg-emerald-50/70 dark:bg-slate-900/90 border border-emerald-300 dark:border-emerald-500/45 rounded-xl p-5 space-y-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 dark:border-slate-800 pb-3">
                    <div>
                      <div className="text-slate-500 dark:text-slate-400">Kết quả chấm bài Dictation bằng AI</div>
                      <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                        {dictSubmissionEval.score}/100 điểm
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums space-y-0.5 text-slate-600 dark:text-slate-300">
                      <div>
                        Tự làm độc lập:{' '}
                        <span className="text-sky-700 dark:text-sky-300 font-semibold">
                          {dictSubmissionEval.selfCompletedPercent}%
                        </span>
                      </div>
                      <div>
                        Hoàn thành: {dictSubmissionEval.completedSentences}/{dictSubmissionEval.totalSentences} câu (Chính xác TB {dictSubmissionEval.accuracyPercent}%)
                      </div>
                    </div>
                  </div>

                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{dictSubmissionEval.summaryVi}</p>

                  {dictSubmissionEval.commonWeaknessesVi.length > 0 && (
                    <div className="space-y-1">
                      <div className="font-semibold text-amber-700 dark:text-amber-300">Điểm cần cải thiện khi nghe chép:</div>
                      <ul className="space-y-0.5 text-slate-700 dark:text-slate-300">
                        {dictSubmissionEval.commonWeaknessesVi.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {dictSubmissionEval.improvementPlanVi.length > 0 && (
                    <div className="space-y-1">
                      <div className="font-semibold text-sky-700 dark:text-sky-300">Gợi ý luyện tập tiếp theo:</div>
                      <ul className="space-y-0.5 text-slate-700 dark:text-slate-300">
                        {dictSubmissionEval.improvementPlanVi.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Dictation Progress List & Submit Action */}
          <div className="lg:col-span-4 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#243658] dark:text-slate-100">
                  Danh sách câu nghe chép ({completedDictCount}/{activeLesson.lines.length})
                </h3>
                <span className="text-xs font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">
                  Tự làm {selfCompletedPercent}%
                </span>
              </div>
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {activeLesson.lines.map((line, i) => {
                  const res = dictResults[i];
                  const isSelected = i === dictIdx;
                  const wordCount = line.en.trim().split(/\s+/).filter(Boolean).length;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSelectDictLine(i, dictStarted)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-400 dark:border-sky-400/70 text-[#243658] dark:text-slate-100'
                          : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          Câu #{i + 1} · {wordCount} từ
                        </div>
                        <div className="text-xs text-slate-700 dark:text-slate-300 truncate mt-0.5">
                          {res && res.accuracy === 100
                            ? line.en
                            : isSelected
                              ? 'Đang nghe chép...'
                              : Array.from({ length: Math.min(wordCount, 5) }, () => '****').join(' ')}
                        </div>
                      </div>
                      {res ? (
                        <span
                          className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                            res.accuracy >= 85 ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {res.accuracy}%
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">Chờ làm</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmitDictation}
              disabled={submittingDictation}
              className="w-full px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {submittingDictation ? 'Đang nộp & chấm bài...' : 'Nộp bài & Xem đánh giá AI'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: AI LESSON Q&A (HỎI ĐÁP CÙNG AI VỀ BÀI HỌC) */}
      {practiceTab === 'qa' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 flex flex-col justify-between gap-4 min-h-[480px]">
            <div className="space-y-4 overflow-y-auto max-h-[420px] pr-1">
              {qaMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl p-4 border text-sm space-y-2.5 ${
                      msg.role === 'user'
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-500/40 text-slate-900 dark:text-slate-100'
                        : 'bg-slate-50 dark:bg-slate-900/85 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      {msg.role === 'ai' ? (
                        <>
                          <Bot className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-700 dark:text-emerald-300 font-medium">Gia sư AI bài học</span>
                        </>
                      ) : (
                        <span className="text-sky-700 dark:text-sky-300 font-medium">Câu hỏi của bạn</span>
                      )}
                    </div>

                    <p className="leading-relaxed text-slate-900 dark:text-slate-100">{msg.text}</p>

                    {msg.takeaways && msg.takeaways.length > 0 && (
                      <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800 pt-2">
                        {msg.takeaways.map((tip, i) => (
                          <li key={i}>• {tip}</li>
                        ))}
                      </ul>
                    )}

                    {msg.exampleEn && (
                      <div className="bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-sky-700 dark:text-sky-300">Ví dụ ứng dụng: "{msg.exampleEn}"</span>
                          <button
                            type="button"
                            onClick={() => handlePlaySentenceAudio(msg.exampleEn!, 1.0)}
                            className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 cursor-pointer shrink-0"
                            title="Nghe câu ví dụ"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {msg.exampleVi && <div className="text-slate-600 dark:text-slate-400">{msg.exampleVi}</div>}
                      </div>
                    )}

                    {msg.followUps && msg.followUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.followUps.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => submitLessonQuestion({ questionText: q })}
                            disabled={qaLoading}
                            className="px-2.5 py-1 text-[11px] bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-200 rounded-md text-left cursor-pointer"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {qaLoading && (
                <div className="text-xs text-sky-700 dark:text-sky-300">AI đang đọc ngữ cảnh bài học và trả lời bạn...</div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={handleQaMicToggle}
                disabled={qaLoading}
                className={`px-3.5 py-2.5 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  qaRecording
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100'
                }`}
              >
                {qaRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />}
                {qaRecording ? 'Gửi câu hỏi nói' : 'Hỏi bằng giọng nói'}
              </button>
              {qaRecording && <WaveformMeter level={micLevel} active={qaRecording} />}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (qaInput.trim()) submitLessonQuestion({ questionText: qaInput.trim() });
                }}
                className="flex-1 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  placeholder="Hỏi AI bất cứ điều gì về từ vựng, nối âm, ngữ pháp trong bài..."
                  className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={qaLoading || !qaInput.trim()}
                  className="px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Hỏi AI
                </button>
              </form>
            </div>
          </div>

          {/* Right Panel: Transcript Reference & Quick Starter Prompts */}
          <div className="lg:col-span-4 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-5 space-y-4">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#243658] dark:text-slate-100">Gợi ý câu hỏi nhanh</h3>
              <div className="space-y-1.5">
                {[
                  'Phân tích những cụm chunk đắt giá nhất trong bài này',
                  'Câu nào có nối âm hoặc nuốt âm dễ nghe sai nhất?',
                  'Tạo thêm 2 biến thể câu trang trọng và thân mật từ bài học',
                  'Từ vựng nào trong bài dễ dùng sai ngữ cảnh?',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitLessonQuestion({ questionText: prompt })}
                    disabled={qaLoading}
                    className="w-full text-left px-3 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Nội dung bài để đối chiếu nhanh</div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 text-xs">
                {activeLesson.lines.map((l, idx) => (
                  <div key={idx} className="p-2 rounded bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80">
                    <div className="text-[#243658] dark:text-slate-200 font-medium">
                      {idx + 1}. {l.en}
                    </div>
                    {effectiveLanguageMode === 'bilingual' && l.vi && (
                      <div className="text-slate-600 dark:text-slate-400 mt-0.5">{l.vi}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
