import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Languages,
  Layers,
  Mic,
  Pause,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
import { getCuratedStructuredLesson } from '../data/curatedLessons';
import { getCategoryBentoStyle } from '../data/mediaImages';
import {
  CefrLevel,
  CurriculumCategory,
  CurriculumTopic,
  LanguageMode,
  LessonProgressRecord,
  MistakeReviewRecord,
  PracticeSessionRecord,
  PronunciationFeedback,
  RoleplayRubric,
  RoleplayTurn,
  SavedWordRecord,
  ShadowingLine,
  StructuredLessonData,
  VoiceAccent,
} from '../types';
import {
  apiPost,
  buildLineSpeechStyle,
  fetchSampleAudioSyncStatus,
  getVoicePreferences,
  playTtsAudio,
  prefetchTtsClips,
  RecordingSession,
  SampleAudioSyncStatus,
  setVoicePreferences,
  startMicRecording,
  stopActiveAudio,
  triggerSampleAudioSync,
} from '../utils/audio';
import {
  buildDialogueScript,
  buildSavedDialogueEntry,
  collectConsecutiveAiLines,
  isDialogueLineSaved,
} from '../utils/roleplayScript';
import {
  clearPracticeDraft,
  getLessonStepLabelVi,
  getLessonStepOrder,
  isLessonCompleted,
  loadPracticeDraft,
  savePracticeDraft,
} from '../utils/progressStorage';
import { ClickableTranscript } from './ClickableTranscript';
import { CategoryArtwork, FeatureCardArtwork } from './MascotIllustrations';
import { PronunciationResultPanel } from './PronunciationResultPanel';
import { WaveformMeter } from './WaveformMeter';

const EXPECTED_DIALOGUE_LINES: Record<CefrLevel, number> = {
  A1: 10,
  A2: 14,
  B1: 16,
  B2: 18,
  C1: 20,
};

interface LearningJourneyViewProps {
  recommendedLevel?: CefrLevel;
  preferredCategories?: string[];
  lessonProgress: LessonProgressRecord[];
  progressScopeKey?: string;
  savedWords?: SavedWordRecord[];
  languageMode?: LanguageMode;
  onChangeLanguageMode?: (mode: LanguageMode) => void;
  onSaveWord: (entry: Omit<SavedWordRecord, 'id'>) => Promise<void>;
  onSaveMistake: (mistake: Omit<MistakeReviewRecord, 'id' | 'createdAtMs' | 'reviewed'>) => Promise<void>;
  onSaveLessonProgress: (progress: LessonProgressRecord, xpEarned: number) => Promise<void>;
  onSaveRoleplaySession: (session: Omit<PracticeSessionRecord, 'id' | 'createdAtMs'>, xpEarned: number) => Promise<void>;
  onLookupWord: (word: string, context: string) => void;
}

type LessonStep =
  | 'intro'
  | 'vocab'
  | 'expressions'
  | 'dialogue'
  | 'quiz'
  | 'review_mistakes'
  | 'speaking'
  | 'roleplay'
  | 'summary';

export const LearningJourneyView: React.FC<LearningJourneyViewProps> = ({
  recommendedLevel = 'B1',
  preferredCategories = [],
  lessonProgress,
  savedWords = [],
  languageMode: propLanguageMode,
  onChangeLanguageMode,
  progressScopeKey = 'guest',
  onSaveWord,
  onSaveMistake,
  onSaveLessonProgress,
  onSaveRoleplaySession,
  onLookupWord,
}) => {
  const [localLanguageMode, setLocalLanguageMode] = useState<LanguageMode>('bilingual');
  const effectiveLanguageMode = propLanguageMode ?? localLanguageMode;
  const setLanguageMode = (mode: LanguageMode) => {
    setLocalLanguageMode(mode);
    onChangeLanguageMode?.(mode);
  };
  const [selectedCategory, setSelectedCategory] = useState<CurriculumCategory | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(recommendedLevel);
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'completed'>('all');
  const [activeLesson, setActiveLesson] = useState<StructuredLessonData | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [step, setStep] = useState<LessonStep>('intro');
  const lastSavedSnapshotRef = useRef<string>('');

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizMistakeIndices, setQuizMistakeIndices] = useState<number[]>([]);

  // Speaking Practice state
  const [speakIdx, setSpeakIdx] = useState(0);
  const [speakFeedback, setSpeakFeedback] = useState<PronunciationFeedback | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [speakingScores, setSpeakingScores] = useState<number[]>([]);
  const [analyzingSpeak, setAnalyzingSpeak] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastSpeakPayload, setLastSpeakPayload] = useState<{
    targetText: string;
    targetIpa: string;
    audioBase64: string;
    mimeType: string;
    spokenTextFallback: string;
    level: CefrLevel;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  // Roleplay state (Step 7A: Sample-Dialogue Character Roleplay -> Step 7B: Open AI Roleplay)
  const [roleplayPhase, setRoleplayPhase] = useState<'dialogue_qa' | 'free_roleplay'>('dialogue_qa');
  const [rolesSwapped, setRolesSwapped] = useState(false);
  const [scriptCursor, setScriptCursor] = useState(0);
  const [showScriptHint, setShowScriptHint] = useState(true);
  const [dialogueQaReadyForNext, setDialogueQaReadyForNext] = useState(false);
  const [showRoleplayDialogueRef, setShowRoleplayDialogueRef] = useState(false);
  const [turns, setTurns] = useState<RoleplayTurn[]>([]);
  const [textInput, setTextInput] = useState('');
  const [processingRoleplay, setProcessingRoleplay] = useState(false);
  const [pendingRoleplayUserText, setPendingRoleplayUserText] = useState<string | null>(null);
  const [lastFailedRoleplayPayload, setLastFailedRoleplayPayload] = useState<{
    audioBase64?: string;
    mimeType?: string;
    userText?: string;
    spokenTextFallback?: string;
  } | null>(null);
  const [rubric, setRubric] = useState<RoleplayRubric | null>(null);
  const [evaluatingRoleplay, setEvaluatingRoleplay] = useState(false);
  const roleplayBottomRef = useRef<HTMLDivElement | null>(null);

  // Shared Mic, Dialogue Playback & Cache
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(() => getVoicePreferences().accent);
  const [voiceExpressive, setVoiceExpressive] = useState<boolean>(() => getVoicePreferences().expressive);
  const [playingDialogueAll, setPlayingDialogueAll] = useState(false);
  const [activeDialogueLineIdx, setActiveDialogueLineIdx] = useState<number | null>(null);
  const dialogueSeqTokenRef = useRef(0);
  const lessonCacheRef = useRef<Record<string, StructuredLessonData>>({});
  const [lastRetryTarget, setLastRetryTarget] = useState<{ topic: CurriculumTopic; level: CefrLevel } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateVoiceExpressive = (nextExpressive: boolean) => {
    setVoiceExpressive(nextExpressive);
    setVoicePreferences({ expressive: nextExpressive });
  };

  useEffect(() => {
    if (step === 'roleplay') {
      roleplayBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [step, turns.length, pendingRoleplayUserText, processingRoleplay]);

  useEffect(() => {
    return () => {
      dialogueSeqTokenRef.current += 1;
      stopActiveAudio();
    };
  }, [activeLesson?.lessonKey, step]);

  const [sampleSyncStatus, setSampleSyncStatus] = useState<SampleAudioSyncStatus | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const poll = async () => {
      const status = await fetchSampleAudioSyncStatus('topics');
      if (!active || !status) return;
      setSampleSyncStatus(status);
      if (status.running) {
        timer = setTimeout(poll, 4500);
      }
    };
    void poll();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleTriggerTopicSync = async () => {
    const status = await triggerSampleAudioSync('topics');
    if (status) {
      setSampleSyncStatus(status);
    }
  };

  useEffect(() => {
    if (!activeLesson) return;
    const lines = activeLesson.dialogue || [];
    if (lines.length === 0) return;

    const controller = new AbortController();
    const startIdx =
      step === 'speaking'
        ? speakIdx
        : step === 'roleplay'
          ? Math.max(0, Math.min(scriptCursor, lines.length - 1))
          : 0;
    const orderedIndices = [
      ...Array.from({ length: lines.length - startIdx }, (_, k) => startIdx + k),
      ...Array.from({ length: startIdx }, (_, k) => k),
    ];
    const items = orderedIndices.map((idx) => {
      const l = lines[idx];
      const gender: 'female' | 'male' = idx % 2 === 0 ? 'female' : 'male';
      const speechMeta = buildLineSpeechStyle(l, {
        accent: voiceAccent,
        gender,
        expressive: voiceExpressive,
        contextTitle: activeLesson.titleEn,
      });
      return {
        text: l.en,
        gender,
        expressive: voiceExpressive,
        style: speechMeta.style,
        emotion: speechMeta.emotion,
      };
    });

    void prefetchTtsClips(items, {
      accent: voiceAccent,
      expressive: voiceExpressive,
      allowAi: true,
      batchSize: 4,
      signal: controller.signal,
    });

    return () => controller.abort();
  }, [activeLesson?.lessonKey, step, speakIdx, scriptCursor, voiceAccent, voiceExpressive]);

  const stopDialoguePlayback = () => {
    dialogueSeqTokenRef.current += 1;
    stopActiveAudio();
    setPlayingDialogueAll(false);
    setActiveDialogueLineIdx(null);
  };

  const handleTogglePlayDialogueAll = async () => {
    if (!activeLesson) return;
    if (playingDialogueAll) {
      stopDialoguePlayback();
      return;
    }

    const token = ++dialogueSeqTokenRef.current;
    setPlayingDialogueAll(true);
    setErrorMsg(null);
    try {
      for (let i = 0; i < activeLesson.dialogue.length; i += 1) {
        if (dialogueSeqTokenRef.current !== token) break;
        setActiveDialogueLineIdx(i);
        const line = activeLesson.dialogue[i];
        const gender = i % 2 === 0 ? 'female' : 'male';
        const speechMeta = buildLineSpeechStyle(line, {
          accent: voiceAccent,
          gender,
          expressive: voiceExpressive,
          contextTitle: activeLesson.titleEn,
        });
        await playTtsAudio(line.en, {
          accent: voiceAccent,
          gender,
          style: speechMeta.style,
          emotion: speechMeta.emotion,
          expressive: voiceExpressive,
        });
      }
    } catch (err) {
      if (dialogueSeqTokenRef.current === token) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể phát hội thoại mẫu.');
      }
    } finally {
      if (dialogueSeqTokenRef.current === token) {
        setPlayingDialogueAll(false);
        setActiveDialogueLineIdx(null);
      }
    }
  };

  const openTopicLesson = async (topic: CurriculumTopic, level = selectedLevel) => {
    setErrorMsg(null);
    setSelectedLevel(level);
    setLastRetryTarget({ topic, level });
    const cacheKey = `${topic.id}_${level}`;
    if (lessonCacheRef.current[cacheKey]) {
      initLesson(lessonCacheRef.current[cacheKey]);
      return;
    }
    const curatedFromTopic = getCuratedStructuredLesson(topic, level);
    if (curatedFromTopic) {
      lessonCacheRef.current[cacheKey] = curatedFromTopic;
      initLesson(curatedFromTopic);
      return;
    }

    setLoadingLesson(true);
    try {
      const catMeta = CURRICULUM_CATEGORIES.find((c) => c.id === topic.categoryId);
      const generated = await apiPost<StructuredLessonData>('/api/ai/generate-lesson', {
        categoryId: topic.categoryId,
        categoryTitleVi: catMeta?.titleVi,
        topicId: topic.id,
        titleEn: topic.titleEn,
        titleVi: topic.titleVi,
        summaryVi: topic.summaryVi,
        level,
      });
      if (
        !Array.isArray(generated.dialogue) ||
        generated.dialogue.length === 0 ||
        !Array.isArray(generated.vocabulary) ||
        !Array.isArray(generated.expressions) ||
        !Array.isArray(generated.quiz)
      ) {
        throw new Error('Dữ liệu bài học từ AI chưa đầy đủ. Vui lòng thử lại.');
      }
      lessonCacheRef.current[cacheKey] = generated;
      initLesson(generated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải bài học.');
    } finally {
      setLoadingLesson(false);
    }
  };

  const effectiveUserRole = activeLesson
    ? rolesSwapped
      ? activeLesson.aiRole
      : activeLesson.userRole
    : '';
  const effectiveAiRole = activeLesson
    ? rolesSwapped
      ? activeLesson.userRole
      : activeLesson.aiRole
    : '';
  const lessonDialogueScript = activeLesson
    ? buildDialogueScript(
        activeLesson.dialogue || [],
        activeLesson.userRole,
        activeLesson.aiRole,
        rolesSwapped,
        activeLesson.openingAiLine,
      )
    : null;
  const currentScriptItem =
    lessonDialogueScript &&
    roleplayPhase === 'dialogue_qa' &&
    scriptCursor < lessonDialogueScript.items.length
      ? lessonDialogueScript.items[scriptCursor]
      : null;

  const playLessonScriptAiLinesSequentially = async (aiLines: Array<{ line: ShadowingLine }>) => {
    for (const item of aiLines) {
      const speechMeta = buildLineSpeechStyle(item.line, {
        accent: voiceAccent,
        gender: 'female',
        expressive: voiceExpressive,
        contextTitle: activeLesson?.titleEn,
      });
      try {
        await playTtsAudio(item.line.en, {
          accent: voiceAccent,
          style: speechMeta.style,
          emotion: speechMeta.emotion,
          expressive: voiceExpressive,
        });
      } catch {
        break;
      }
    }
  };

  const handleSaveSampleLine = async (line: ShadowingLine) => {
    if (!activeLesson) return;
    await onSaveWord(buildSavedDialogueEntry(line, activeLesson.titleVi || activeLesson.titleEn));
  };

  const startLessonScriptedRoleplay = (
    lesson: StructuredLessonData,
    useSwapped = rolesSwapped,
    resetExistingTurns = true,
    autoplay = true,
  ) => {
    stopDialoguePlayback();
    setErrorMsg(null);
    setShowScriptHint(true);

    const script = buildDialogueScript(
      lesson.dialogue || [],
      lesson.userRole,
      lesson.aiRole,
      useSwapped,
      lesson.openingAiLine,
    );

    if (script.items.length === 0) {
      const fallbackTurn: RoleplayTurn = {
        speaker: 'ai',
        roleName: useSwapped ? lesson.userRole : lesson.aiRole,
        text: lesson.openingAiLine,
        translationVi: lesson.openingAiLineVi,
        phase: 'dialogue_qa',
      };
      setTurns((prev) => (resetExistingTurns ? [fallbackTurn] : [...prev, fallbackTurn]));
      setScriptCursor(0);
      setDialogueQaReadyForNext(true);
      if (autoplay) {
        const speechMeta = buildLineSpeechStyle(
          { speaker: fallbackTurn.roleName, en: lesson.openingAiLine },
          {
            accent: voiceAccent,
            gender: 'female',
            expressive: voiceExpressive,
            contextTitle: lesson.titleEn,
          },
        );
        playTtsAudio(lesson.openingAiLine, {
          accent: voiceAccent,
          style: speechMeta.style,
          emotion: speechMeta.emotion,
          expressive: voiceExpressive,
        }).catch(() => {});
      }
      return;
    }

    const { aiItems, nextUserIndex, completed } = collectConsecutiveAiLines(script.items, 0);
    const aiTurns: RoleplayTurn[] = aiItems.map((it) => ({
      speaker: 'ai',
      roleName: it.line.speaker,
      text: it.line.en,
      translationVi: it.line.vi,
      ipa: it.line.ipa,
      focusPhoneme: it.line.focusPhoneme,
      phase: 'dialogue_qa',
      voiceStyle: 'Warm, natural in-character delivery following the sample dialogue',
    }));

    setTurns((prev) => (resetExistingTurns ? aiTurns : [...prev, ...aiTurns]));
    setScriptCursor(nextUserIndex ?? script.items.length);
    setDialogueQaReadyForNext(completed);

    if (autoplay && aiItems.length > 0) {
      void playLessonScriptAiLinesSequentially(aiItems);
    }
  };

  const enterLessonRoleplayStep = () => {
    if (!activeLesson) return;
    stopDialoguePlayback();
    setErrorMsg(null);
    setStep('roleplay');
    if (turns.length === 0) {
      setRoleplayPhase('dialogue_qa');
      startLessonScriptedRoleplay(activeLesson, rolesSwapped, true, true);
      return;
    }
    const lastAiTurn = [...turns].reverse().find((t) => t.speaker === 'ai');
    if (lastAiTurn) {
      const speechMeta = buildLineSpeechStyle(
        { speaker: lastAiTurn.roleName, en: lastAiTurn.text },
        {
          accent: voiceAccent,
          gender: 'female',
          expressive: voiceExpressive,
          contextTitle: activeLesson.titleEn,
        },
      );
      playTtsAudio(lastAiTurn.text, {
        accent: voiceAccent,
        style: lastAiTurn.voiceStyle || speechMeta.style,
        emotion: speechMeta.emotion,
        expressive: voiceExpressive,
      }).catch(() => {});
    }
  };

  const handleSwapLessonRoles = () => {
    if (!activeLesson) return;
    const nextSwapped = !rolesSwapped;
    setRolesSwapped(nextSwapped);
    const nextAiRole = nextSwapped ? activeLesson.userRole : activeLesson.aiRole;
    setDialogueQaReadyForNext(false);
    setScriptCursor(0);

    if (roleplayPhase === 'dialogue_qa') {
      startLessonScriptedRoleplay(activeLesson, nextSwapped, true, true);
    } else {
      const openingText = nextSwapped
        ? `Hello! Let's get started — please go ahead whenever you're ready.`
        : activeLesson.openingAiLine;
      const openingVi = nextSwapped
        ? 'Xin chào! Chúng ta bắt đầu nhé — bạn cứ mở lời trước khi sẵn sàng.'
        : activeLesson.openingAiLineVi;
      const freeStyle = 'Warm, welcoming, natural conversational opening';
      setTurns([
        {
          speaker: 'ai',
          roleName: nextAiRole,
          text: openingText,
          translationVi: openingVi,
          phase: 'free_roleplay',
          voiceStyle: freeStyle,
        },
      ]);
      const speechMeta = buildLineSpeechStyle(
        { speaker: nextAiRole, en: openingText },
        {
          accent: voiceAccent,
          gender: 'female',
          expressive: voiceExpressive,
          contextTitle: activeLesson.titleEn,
        },
      );
      playTtsAudio(openingText, {
        accent: voiceAccent,
        style: freeStyle || speechMeta.style,
        emotion: speechMeta.emotion,
        expressive: voiceExpressive,
      }).catch(() => {});
    }
  };

  const switchLessonRoleplayPhase = (nextPhase: 'dialogue_qa' | 'free_roleplay') => {
    if (!activeLesson || nextPhase === roleplayPhase) return;
    setRoleplayPhase(nextPhase);
    setErrorMsg(null);

    if (nextPhase === 'free_roleplay') {
      const hasFreeTurn = turns.some((t) => t.phase === 'free_roleplay');
      if (!hasFreeTurn) {
        const openingBase = rolesSwapped
          ? `Now let's jump into our open conversation! What would you like to ask or discuss first?`
          : activeLesson.openingAiLine;
        const openingViBase = rolesSwapped
          ? 'Bây giờ mình cùng bước vào hội thoại tự do nhé! Bạn muốn trao đổi hoặc hỏi điều gì trước?'
          : activeLesson.openingAiLineVi;
        const transitionText =
          turns.length > 0 && !rolesSwapped
            ? `Great job acting out the sample dialogue! Now let's talk freely: ${openingBase}`
            : openingBase;
        const transitionVi =
          turns.length > 0 && !rolesSwapped
            ? `Bạn nhập vai theo hội thoại mẫu rất tốt! Giờ mình sang ứng biến tự do nhé: ${openingViBase}`
            : openingViBase;
        const freeStyle = 'Warm, enthusiastic, encouraging conversational tone moving into live roleplay';
        setTurns((prev) => [
          ...prev,
          {
            speaker: 'ai',
            roleName: effectiveAiRole,
            text: transitionText,
            translationVi: transitionVi,
            phase: 'free_roleplay',
            voiceStyle: freeStyle,
          },
        ]);
        const speechMeta = buildLineSpeechStyle(
          { speaker: effectiveAiRole, en: transitionText },
          {
            accent: voiceAccent,
            gender: 'female',
            expressive: voiceExpressive,
            contextTitle: activeLesson.titleEn,
          },
        );
        playTtsAudio(transitionText, {
          accent: voiceAccent,
          style: freeStyle || speechMeta.style,
          emotion: speechMeta.emotion,
          expressive: voiceExpressive,
        }).catch(() => {});
      }
      return;
    }

    const hasDialogueTurn = turns.some((t) => t.phase === 'dialogue_qa');
    if (!hasDialogueTurn) {
      startLessonScriptedRoleplay(activeLesson, rolesSwapped, turns.length === 0, true);
    }
  };

  const initLesson = (lesson: StructuredLessonData) => {
    setActiveLesson(lesson);
    const existingRecord = lessonProgress.find((p) => p.lessonKey === lesson.lessonKey);
    const isAlreadyDone = isLessonCompleted(existingRecord);
    const savedDraft = !isAlreadyDone
      ? loadPracticeDraft<{
          step?: LessonStep;
          quizAnswers?: Record<number, number>;
          quizScore?: number | null;
          quizMistakeIndices?: number[];
          speakIdx?: number;
          speakingScores?: number[];
          roleplayPhase?: 'dialogue_qa' | 'free_roleplay';
          rolesSwapped?: boolean;
          scriptCursor?: number;
          dialogueQaReadyForNext?: boolean;
          turns?: RoleplayTurn[];
        }>(progressScopeKey, `lesson_${lesson.lessonKey}`)
      : null;

    lastSavedSnapshotRef.current = '';
    setQuizAnswers(savedDraft?.quizAnswers || {});
    setQuizScore(typeof savedDraft?.quizScore === 'number' ? savedDraft.quizScore : null);
    setQuizMistakeIndices(Array.isArray(savedDraft?.quizMistakeIndices) ? savedDraft.quizMistakeIndices : []);
    setSpeakIdx(typeof savedDraft?.speakIdx === 'number' ? Math.max(0, Math.min((lesson.dialogue?.length || 1) - 1, savedDraft.speakIdx)) : 0);
    setSpeakFeedback(null);
    setLiveTranscript('');
    setLastSpeakPayload(null);
    setSpeakingScores(Array.isArray(savedDraft?.speakingScores) ? savedDraft.speakingScores : []);
    setRoleplayPhase(savedDraft?.roleplayPhase === 'free_roleplay' ? 'free_roleplay' : 'dialogue_qa');
    setRolesSwapped(Boolean(savedDraft?.rolesSwapped));
    setShowScriptHint(true);
    setShowRoleplayDialogueRef(false);

    if (savedDraft?.turns && Array.isArray(savedDraft.turns) && savedDraft.turns.length > 0) {
      setTurns(savedDraft.turns.slice(-24));
      setScriptCursor(typeof savedDraft.scriptCursor === 'number' ? savedDraft.scriptCursor : 0);
      setDialogueQaReadyForNext(Boolean(savedDraft.dialogueQaReadyForNext));
    } else {
      startLessonScriptedRoleplay(lesson, false, true, false);
    }

    const restoredStep = savedDraft?.step && savedDraft.step !== 'summary' ? savedDraft.step : 'intro';
    setStep(restoredStep);
    setPendingRoleplayUserText(null);
    setLastFailedRoleplayPayload(null);
    setRubric(null);
    setErrorMsg(null);
  };

  useEffect(() => {
    if (!activeLesson || step === 'summary') return;
    const avgSpeak =
      speakingScores.length > 0
        ? Math.round(speakingScores.reduce((a, b) => a + b, 0) / speakingScores.length)
        : 0;
    const userTurnsCount = turns.filter((t) => t.speaker === 'user').length;
    const completedSteps = getLessonStepOrder(step);

    savePracticeDraft(progressScopeKey, `lesson_${activeLesson.lessonKey}`, {
      step,
      quizAnswers,
      quizScore,
      quizMistakeIndices,
      speakIdx,
      speakingScores,
      roleplayPhase,
      rolesSwapped,
      scriptCursor,
      dialogueQaReadyForNext,
      turns: turns.slice(-24),
    });

    const saveSig = `${activeLesson.lessonKey}|${step}|${quizScore ?? -1}|${avgSpeak}|${speakingScores.length}|${userTurnsCount}`;
    if (lastSavedSnapshotRef.current === saveSig) return;
    lastSavedSnapshotRef.current = saveSig;

    const existing = lessonProgress.find((p) => p.lessonKey === activeLesson.lessonKey);
    if (existing && isLessonCompleted(existing)) return;

    void onSaveLessonProgress(
      {
        lessonKey: activeLesson.lessonKey,
        categoryId: activeLesson.categoryId,
        topicTitle: activeLesson.titleVi,
        level: activeLesson.level,
        quizScore: quizScore ?? 0,
        speakingScore: avgSpeak,
        roleplayScore: existing?.roleplayScore || 0,
        status: 'in_progress',
        currentStep: step,
        completedSteps,
      },
      0,
    );
  }, [activeLesson?.lessonKey, step, quizScore, speakingScores.length, turns.length, speakIdx, roleplayPhase, scriptCursor]);

  const handleGradeQuiz = async () => {
    if (!activeLesson) return;
    let correct = 0;
    const wrongIndices: number[] = [];
    activeLesson.quiz.forEach((q, idx) => {
      if (quizAnswers[idx] === q.correctIndex) correct += 1;
      else wrongIndices.push(idx);
    });
    const pct = Math.round((correct / Math.max(1, activeLesson.quiz.length)) * 100);
    setQuizScore(pct);
    setQuizMistakeIndices(wrongIndices);

    if (pct >= 70) {
      setStep('speaking');
    } else {
      for (const idx of wrongIndices) {
        const q = activeLesson.quiz[idx];
        await onSaveMistake({
          sourceTitle: `${activeLesson.titleVi} (Quiz)`,
          userSentence: q.choices[quizAnswers[idx]] || '(Chưa chọn)',
          correctionEn: q.choices[q.correctIndex],
          explanationVi: q.explanationVi,
          category: 'quiz',
        });
      }
      setStep('review_mistakes');
    }
  };

  const gradeSpeakingPayload = async (payload: {
    targetText: string;
    targetIpa: string;
    audioBase64: string;
    mimeType: string;
    spokenTextFallback: string;
    level: CefrLevel;
  }) => {
    setAnalyzingSpeak(true);
    setErrorMsg(null);
    try {
      const fb = await apiPost<PronunciationFeedback>('/api/ai/pronunciation', payload);
      setSpeakFeedback(fb);
      setSpeakingScores((prev) => [...prev, fb.score]);
      setLastSpeakPayload(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi phân tích phát âm.');
    } finally {
      setAnalyzingSpeak(false);
    }
  };

  const handleSpeakingRecord = async () => {
    if (!activeLesson) return;
    setErrorMsg(null);
    if (!isRecording) {
      setLiveTranscript('');
      setLastSpeakPayload(null);
      try {
        const session = await startMicRecording((lvl) => setMicLevel(lvl), {
          onTranscript: (text) => setLiveTranscript(text),
          lang: 'en-US',
        });
        setRecorderSession(session);
        setIsRecording(true);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể mở micro.');
      }
      return;
    }
    if (!recorderSession) return;
    setIsRecording(false);
    try {
      const { audioBase64, mimeType, audioUrl, transcript, durationMs } = await recorderSession.stop();
      setRecorderSession(null);
      if (audioUrl) {
        setRecordedAudioUrl(audioUrl);
      }
      if (!audioBase64 && !transcript) {
        setErrorMsg('Chưa thu được giọng nói. Vui lòng kiểm tra micro và đọc lại câu mẫu.');
        return;
      }
      if (durationMs < 250 && !transcript) {
        setErrorMsg('Thời gian thu quá ngắn. Hãy giữ nói ít nhất 1 giây rồi bấm Dừng & Chấm âm.');
        return;
      }
      const line = activeLesson.dialogue[speakIdx];
      const payload = {
        targetText: line.en,
        targetIpa: line.ipa,
        audioBase64,
        mimeType,
        spokenTextFallback: transcript,
        level: activeLesson.level,
      };
      setLastSpeakPayload(payload);
      await gradeSpeakingPayload(payload);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi đọc dữ liệu ghi âm.');
    }
  };

  const sendRoleplayTurn = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    userText?: string;
    spokenTextFallback?: string;
  }) => {
    if (!activeLesson) return;
    setProcessingRoleplay(true);
    setErrorMsg(null);
    setLastFailedRoleplayPayload(null);
    setPendingRoleplayUserText(
      payload.userText?.trim() || payload.spokenTextFallback?.trim() || 'Đang nhận diện giọng nói bạn vừa nói...',
    );

    const dialogueQaTurnsCount = turns.filter(
      (t) => t.speaker === 'user' && (t.phase === 'dialogue_qa' || !t.phase),
    ).length;

    const currentScript = buildDialogueScript(
      activeLesson.dialogue || [],
      activeLesson.userRole,
      activeLesson.aiRole,
      rolesSwapped,
      activeLesson.openingAiLine,
    );
    const activeExpectedItem =
      roleplayPhase === 'dialogue_qa' &&
      scriptCursor < currentScript.items.length &&
      currentScript.items[scriptCursor]?.actor === 'user'
        ? currentScript.items[scriptCursor]
        : null;

    try {
      const res = await apiPost<{
        userTranscript: string;
        turnScore: number;
        coachingVi: string;
        betterAlternativeEn: string;
        aiReplyEn: string;
        aiReplyVi: string;
        aiVoiceStyle?: string;
      }>('/api/ai/roleplay/turn', {
        scenarioTitle: activeLesson.titleEn,
        level: activeLesson.level,
        userRole: activeExpectedItem ? activeExpectedItem.line.speaker : effectiveUserRole,
        aiRole: effectiveAiRole,
        languageMode: effectiveLanguageMode,
        roleplayPhase,
        dialogueQaTurnsCount,
        expectedUserLine: activeExpectedItem?.line.en || '',
        expectedUserLineVi: activeExpectedItem?.line.vi || '',
        sampleDialogue: (activeLesson.dialogue || []).map((l) => ({
          speaker: l.speaker,
          en: l.en,
          vi: l.vi,
        })),
        history: turns.map((t) => ({ speaker: t.roleName, text: t.text })),
        ...payload,
      });
      const resolvedUserText =
        res.userTranscript?.trim() ||
        payload.userText?.trim() ||
        payload.spokenTextFallback?.trim() ||
        '(Đã ghi âm câu trả lời)';

      const userTurn: RoleplayTurn = {
        speaker: 'user',
        roleName: activeExpectedItem ? activeExpectedItem.line.speaker : effectiveUserRole,
        text: resolvedUserText,
        translationVi: activeExpectedItem?.line.vi,
        ipa: activeExpectedItem?.line.ipa,
        focusPhoneme: activeExpectedItem?.line.focusPhoneme,
        turnScore: res.turnScore,
        coachingVi: res.coachingVi,
        betterAlternativeEn: res.betterAlternativeEn,
        phase: roleplayPhase,
      };

      if (roleplayPhase === 'dialogue_qa' && activeExpectedItem) {
        const { aiItems, nextUserIndex, completed } = collectConsecutiveAiLines(
          currentScript.items,
          scriptCursor + 1,
        );
        const scriptedAiTurns: RoleplayTurn[] = aiItems.map((it) => ({
          speaker: 'ai',
          roleName: it.line.speaker,
          text: it.line.en,
          translationVi: it.line.vi,
          ipa: it.line.ipa,
          focusPhoneme: it.line.focusPhoneme,
          phase: 'dialogue_qa',
          voiceStyle: 'Warm, expressive in-character delivery from the sample dialogue',
        }));

        setTurns((prev) => [...prev, userTurn, ...scriptedAiTurns]);
        setScriptCursor(nextUserIndex ?? currentScript.items.length);
        setDialogueQaReadyForNext(completed);
        setTextInput('');
        setPendingRoleplayUserText(null);
        setLiveTranscript('');

        if (aiItems.length > 0) {
          void playLessonScriptAiLinesSequentially(aiItems);
        }
      } else {
        setTurns((prev) => [
          ...prev,
          userTurn,
          {
            speaker: 'ai',
            roleName: effectiveAiRole,
            text: res.aiReplyEn,
            translationVi: res.aiReplyVi,
            voiceStyle: res.aiVoiceStyle,
            phase: roleplayPhase,
          },
        ]);
        setTextInput('');
        setPendingRoleplayUserText(null);
        setLiveTranscript('');
        const speechMeta = buildLineSpeechStyle(
          { speaker: effectiveAiRole, en: res.aiReplyEn },
          {
            accent: voiceAccent,
            gender: 'female',
            expressive: voiceExpressive,
            contextTitle: activeLesson.titleEn,
          },
        );
        playTtsAudio(res.aiReplyEn, {
          accent: voiceAccent,
          style: res.aiVoiceStyle || speechMeta.style,
          emotion: speechMeta.emotion,
          expressive: voiceExpressive,
        }).catch(() => {});
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi xử lý hội thoại.';
      setErrorMsg(msg);
      setPendingRoleplayUserText(null);
      setLastFailedRoleplayPayload(payload);
      const preservedSpeech = payload.spokenTextFallback?.trim() || payload.userText?.trim();
      if (preservedSpeech && !textInput.trim()) {
        setTextInput(preservedSpeech);
      }
    } finally {
      setProcessingRoleplay(false);
    }
  };

  const handleRoleplayMic = async () => {
    setErrorMsg(null);
    if (!isRecording) {
      setLiveTranscript('');
      setLastFailedRoleplayPayload(null);
      try {
        const session = await startMicRecording((lvl) => setMicLevel(lvl), {
          onTranscript: (text) => setLiveTranscript(text),
          lang: 'en-US',
        });
        setRecorderSession(session);
        setIsRecording(true);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể mở micro.');
      }
      return;
    }
    if (!recorderSession) return;
    setIsRecording(false);
    try {
      const { audioBase64, mimeType, transcript, durationMs } = await recorderSession.stop();
      setRecorderSession(null);
      if (!audioBase64 && !transcript) {
        setErrorMsg('Chưa thu được giọng nói. Vui lòng nói gần micro hoặc gõ câu trả lời.');
        return;
      }
      if (durationMs < 250 && !transcript) {
        setErrorMsg('Thời gian thu quá ngắn. Hãy nói trọn câu rồi bấm Dừng & Gửi.');
        return;
      }
      await sendRoleplayTurn({ audioBase64, mimeType, spokenTextFallback: transcript });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi gửi ghi âm.');
    }
  };

  const finishLessonRoleplay = async () => {
    if (!activeLesson) return;
    setEvaluatingRoleplay(true);
    setErrorMsg(null);
    try {
      const evalRes = await apiPost<RoleplayRubric>('/api/ai/roleplay/evaluate', {
        scenarioTitle: activeLesson.titleEn,
        level: activeLesson.level,
        userRole: effectiveUserRole,
        turns: turns.map((t) => ({ speaker: t.roleName, text: t.text })),
      });
      setRubric(evalRes);
      setStep('summary');

      const avgSpeak =
        speakingScores.length > 0
          ? Math.round(speakingScores.reduce((a, b) => a + b, 0) / speakingScores.length)
          : evalRes.pronunciation;

      clearPracticeDraft(progressScopeKey, `lesson_${activeLesson.lessonKey}`);
      await onSaveLessonProgress(
        {
          lessonKey: activeLesson.lessonKey,
          categoryId: activeLesson.categoryId,
          topicTitle: activeLesson.titleVi,
          level: activeLesson.level,
          quizScore: quizScore ?? 100,
          speakingScore: avgSpeak,
          roleplayScore: evalRes.overallScore,
          status: 'completed',
          currentStep: 'summary',
          completedSteps: 8,
        },
        60,
      );

      await onSaveRoleplaySession(
        {
          scenarioId: activeLesson.topicId,
          scenarioTitle: activeLesson.titleVi,
          level: activeLesson.level,
          mode: 'roleplay',
          turns,
          overallScore: evalRes.overallScore,
          pronunciationScore: evalRes.pronunciation,
          fluencyScore: evalRes.fluency,
          vocabularyScore: evalRes.vocabulary,
          grammarScore: evalRes.grammar,
          summaryVi: evalRes.summaryVi,
        },
        0,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi tổng kết bài học.');
    } finally {
      setEvaluatingRoleplay(false);
    }
  };

  // VIEW 1: 8 CATEGORIES & 50 TOPICS DIRECTORY
  if (!activeLesson) {
    return (
      <div className="space-y-6">
        <section className="hero-grid-bg rounded-3xl border border-slate-200/80 dark:border-slate-800 px-5 py-6 md:px-8 md:py-7 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-[#DCEAFE] dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-800/60 items-center justify-center shrink-0 p-1.5">
                <FeatureCardArtwork variant="lessons" />
              </div>
              <div>
                <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                  8 Danh mục · 50 Chủ đề thực chiến A1–C1
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#243658] dark:text-slate-50 tracking-tight leading-snug mt-1">
                  {selectedCategory ? (
                    `${selectedCategory.number}. ${selectedCategory.titleEn} — ${selectedCategory.titleVi}`
                  ) : (
                    <>
                      <span className="inline-block bg-[#FDE047] dark:bg-amber-400 text-[#1E293B] px-2.5 py-0.5 rounded-lg -rotate-1 mr-1.5">
                        Lộ Trình Học
                      </span>
                      Theo Danh Mục &amp; Chủ Đề
                    </>
                  )}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {selectedCategory
                    ? selectedCategory.descriptionVi
                    : 'Chọn 1 trong 8 danh mục chuyên đề bên dưới để học bài bản: Từ vựng → Cụm câu → Hội thoại → Quiz → Thực hành nói → AI Roleplay.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {sampleSyncStatus && (
                <button
                  type="button"
                  onClick={handleTriggerTopicSync}
                  disabled={sampleSyncStatus.running || sampleSyncStatus.pending === 0}
                  className={`px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-default transition-colors ${
                    sampleSyncStatus.pending === 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-700/60 dark:text-emerald-300'
                      : 'bg-white/95 hover:bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-900/90 dark:border-slate-700 dark:text-slate-200'
                  }`}
                  title={
                    sampleSyncStatus.pending === 0
                      ? 'Toàn bộ hội thoại mẫu đã được đồng bộ giọng cảm xúc'
                      : 'Đồng bộ sẵn giọng đọc cảm xúc cho các bài mẫu 8 chủ đề'
                  }
                >
                  {sampleSyncStatus.pending === 0 ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <RefreshCw className={`w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ${sampleSyncStatus.running ? 'animate-spin' : ''}`} />
                  )}
                  <span>
                    {sampleSyncStatus.pending === 0
                      ? `Đã đồng bộ ${sampleSyncStatus.synced}/${sampleSyncStatus.total} câu mẫu`
                      : sampleSyncStatus.running
                        ? `Đang đồng bộ giọng (${sampleSyncStatus.synced}/${sampleSyncStatus.total})`
                        : `Đồng bộ giọng mẫu (${sampleSyncStatus.synced}/${sampleSyncStatus.total})`}
                  </span>
                </button>
              )}

              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#243658] dark:text-slate-200 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Tất cả 8 danh mục
                </button>
              )}
            </div>
          </div>
        </section>

        {loadingLesson && (
          <div className="bg-white dark:bg-[#1E293B] border border-sky-300 dark:border-sky-500/40 rounded-xl p-6 text-sm text-sky-700 dark:text-sky-300 flex items-center gap-3 shadow-sm dark:shadow-none">
            <Sparkles className="w-5 h-5 animate-spin shrink-0" />
            <span>
              AI đang biên soạn bài học thực chiến cấp độ {selectedLevel}: từ vựng ứng dụng, cụm diễn đạt tự nhiên, hội thoại {EXPECTED_DIALOGUE_LINES[selectedLevel]} câu và Quiz...
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl p-4 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {lastRetryTarget && !loadingLesson && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {lastRetryTarget.level !== lastRetryTarget.topic.defaultLevel && (
                  <button
                    type="button"
                    onClick={() => openTopicLesson(lastRetryTarget.topic, lastRetryTarget.topic.defaultLevel)}
                    className="px-3 py-1.5 bg-sky-100 hover:bg-sky-200 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 border border-sky-300 dark:border-sky-400/50 text-sky-800 dark:text-sky-100 font-medium rounded-lg cursor-pointer"
                  >
                    Mở bài chuẩn {lastRetryTarget.topic.defaultLevel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openTopicLesson(lastRetryTarget.topic, lastRetryTarget.level)}
                  className="px-3 py-1.5 bg-rose-100 hover:bg-rose-200 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 border border-rose-300 dark:border-rose-400/50 text-rose-800 dark:text-rose-100 font-medium rounded-lg cursor-pointer"
                >
                  Thử lại ngay
                </button>
              </div>
            )}
          </div>
        )}

        {selectedCategory && (() => {
          const selBento = getCategoryBentoStyle(selectedCategory.id);
          return (
            <div
              className={`rounded-2xl border-2 border-[#243658] dark:border-sky-400/70 shadow-[0_3px_0_#243658] dark:shadow-none ${selBento.pastelBg} p-5 md:p-6 flex flex-wrap items-center justify-between gap-4`}
            >
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <CategoryArtwork categoryId={selectedCategory.id} className="w-11 h-11" />
                </div>
                <div>
                  <div className={`text-xs font-mono font-bold ${selBento.badgeText}`}>
                    0{selectedCategory.number} · {selectedCategory.topics.length} chủ đề thực chiến
                  </div>
                  <div className="text-xl md:text-2xl font-bold text-[#243658] dark:text-slate-50 mt-0.5">
                    {selectedCategory.titleEn} — {selectedCategory.titleVi}
                  </div>
                </div>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700 text-xs text-[#243658] dark:text-slate-200 font-mono font-semibold tabular-nums">
                {(() => {
                  const doneIds = new Set(
                    lessonProgress
                      .filter((p) => p.categoryId === selectedCategory.id && isLessonCompleted(p))
                      .map((p) => p.lessonKey.replace(/_(A1|A2|B1|B2|C1)$/, '')),
                  );
                  const inProgIds = new Set(
                    lessonProgress
                      .filter((p) => p.categoryId === selectedCategory.id && !isLessonCompleted(p))
                      .map((p) => p.lessonKey.replace(/_(A1|A2|B1|B2|C1)$/, ''))
                      .filter((id) => !doneIds.has(id)),
                  );
                  return (
                    <>
                      Đã hoàn thành {doneIds.size}/{selectedCategory.topics.length} chủ đề
                      {inProgIds.size > 0 && (
                        <span className="text-amber-700 dark:text-amber-300"> · {inProgIds.size} đang làm dở</span>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          );
        })()}

        {!selectedCategory ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {CURRICULUM_CATEGORIES.map((cat) => {
              const isPreferred = preferredCategories.includes(cat.id);
              const doneIds = new Set(
                lessonProgress
                  .filter((p) => p.categoryId === cat.id && isLessonCompleted(p))
                  .map((p) => p.lessonKey.replace(/_(A1|A2|B1|B2|C1)$/, '')),
              );
              const inProgIds = new Set(
                lessonProgress
                  .filter((p) => p.categoryId === cat.id && !isLessonCompleted(p))
                  .map((p) => p.lessonKey.replace(/_(A1|A2|B1|B2|C1)$/, ''))
                  .filter((id) => !doneIds.has(id)),
              );
              const doneCount = doneIds.size;
              const inProgCount = inProgIds.size;
              const bento = getCategoryBentoStyle(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`group text-left bg-white dark:bg-[#1E293B] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                    isPreferred
                      ? 'border-2 border-[#243658] dark:border-sky-400 shadow-[0_3px_0_#243658] dark:shadow-none'
                      : 'border border-slate-200 dark:border-slate-700/80 hover:border-[#243658] dark:hover:border-sky-400 shadow-xs'
                  }`}
                >
                  <div>
                    <div className={`px-4 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-700/80 ${bento.pastelBg}`}>
                      <CategoryArtwork categoryId={cat.id} className="w-12 h-12 group-hover:scale-105 transition-transform" />
                      <div className="text-right space-y-1">
                        <div className={`text-xs font-mono font-bold tabular-nums ${bento.badgeText}`}>
                          0{cat.number} · {cat.topics.length} chủ đề
                        </div>
                        {isPreferred && (
                          <div className="text-[11px] font-bold text-[#243658] dark:text-amber-200 bg-[#FDE047] dark:bg-amber-500/20 px-2 py-0.5 rounded-md inline-block">
                            Gợi ý cho bạn
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <h3 className="text-base font-bold text-[#243658] dark:text-slate-100">{cat.titleEn}</h3>
                      <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">{cat.titleVi}</div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {cat.descriptionVi}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums truncate">
                      Xong {doneCount}/{cat.topics.length}
                      {inProgCount > 0 && (
                        <span className="text-amber-700 dark:text-amber-300 font-semibold"> · {inProgCount} dở</span>
                      )}
                    </span>
                    <span className="text-[#243658] dark:text-sky-300 inline-flex items-center gap-1 font-semibold group-hover:translate-x-0.5 transition-transform shrink-0">
                      Mở danh mục <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Chọn độ khó & độ dài hội thoại:</span>
                {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={`px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border cursor-pointer transition-colors ${
                      selectedLevel === lvl
                        ? 'bg-[#243658] text-white border-[#243658] dark:bg-sky-500 dark:text-slate-950 dark:border-sky-400 font-semibold'
                        : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {lvl} · {EXPECTED_DIALOGUE_LINES[lvl]} câu
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-fit">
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
                    className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                      statusFilter === opt.id
                        ? opt.id === 'completed'
                          ? 'bg-emerald-600 text-white font-semibold'
                          : opt.id === 'in_progress'
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedCategory.topics
                .map((topic) => {
                  const atLevel = lessonProgress.find((p) => p.lessonKey === `${topic.id}_${selectedLevel}`);
                  const anyRecords = lessonProgress.filter(
                    (p) => p.lessonKey.replace(/_(A1|A2|B1|B2|C1)$/, '') === topic.id,
                  );
                  const bestRecord =
                    atLevel ||
                    anyRecords.find((r) => isLessonCompleted(r)) ||
                    anyRecords[0];
                  const isDone = bestRecord ? isLessonCompleted(bestRecord) : false;
                  const isInProg = Boolean(bestRecord && !isDone);
                  return { topic, atLevel, bestRecord, isDone, isInProg };
                })
                .filter(({ isDone, isInProg }) => {
                  if (statusFilter === 'completed') return isDone;
                  if (statusFilter === 'in_progress') return isInProg;
                  return true;
                })
                .map(({ topic, atLevel, bestRecord, isDone, isInProg }) => {
                  const activeIsInProg = Boolean(atLevel && !isLessonCompleted(atLevel));
                  const activeIsDone = Boolean(atLevel && isLessonCompleted(atLevel));
                  return (
                    <div
                      key={topic.id}
                      className={`bg-white dark:bg-[#1E293B] border rounded-xl p-5 flex flex-col justify-between gap-4 shadow-sm dark:shadow-none ${
                        isDone
                          ? 'border-emerald-300 dark:border-emerald-700/70'
                          : isInProg
                            ? 'border-amber-300 dark:border-amber-700/70'
                            : 'border-slate-200 dark:border-slate-700/80'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono text-sky-700 dark:text-sky-300 font-semibold">
                            Gợi ý {topic.defaultLevel} · Chuẩn A1–C1
                          </span>
                          {isDone && bestRecord && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              Đã hoàn thành ({bestRecord.roleplayScore}%)
                            </span>
                          )}
                          {isInProg && bestRecord && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 font-semibold">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              Đang làm dở · {getLessonStepLabelVi(bestRecord.currentStep)}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-[#243658] dark:text-slate-100">{topic.titleVi}</h3>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{topic.titleEn}</div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">{topic.summaryVi}</p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openTopicLesson(topic, selectedLevel)}
                          disabled={loadingLesson}
                          className={`flex-1 px-3.5 py-2 font-semibold text-xs rounded-lg cursor-pointer disabled:opacity-50 transition-colors ${
                            activeIsInProg
                              ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                              : activeIsDone
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                          }`}
                        >
                          {activeIsInProg
                            ? `Tiếp tục ${selectedLevel} (${getLessonStepLabelVi(atLevel?.currentStep)})`
                            : activeIsDone
                              ? `Học lại cấp độ ${selectedLevel}`
                              : `Học cấp độ ${selectedLevel} (${EXPECTED_DIALOGUE_LINES[selectedLevel]} câu)`}
                        </button>
                        {selectedLevel !== topic.defaultLevel && (
                          <button
                            type="button"
                            onClick={() => openTopicLesson(topic, topic.defaultLevel)}
                            disabled={loadingLesson}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg cursor-pointer disabled:opacity-50"
                          >
                            Gợi ý {topic.defaultLevel}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
            {selectedCategory.topics.filter((topic) => {
              const atLevel = lessonProgress.find((p) => p.lessonKey === `${topic.id}_${selectedLevel}`);
              const anyRecords = lessonProgress.filter(
                (p) => p.lessonKey.replace(/_(A1|A2|B1|B2|C1)$/, '') === topic.id,
              );
              const bestRecord = atLevel || anyRecords.find((r) => isLessonCompleted(r)) || anyRecords[0];
              const isDone = bestRecord ? isLessonCompleted(bestRecord) : false;
              const isInProg = Boolean(bestRecord && !isDone);
              if (statusFilter === 'completed') return isDone;
              if (statusFilter === 'in_progress') return isInProg;
              return true;
            }).length === 0 && (
              <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                {statusFilter === 'completed'
                  ? 'Chưa có bài học nào đã hoàn thành trong danh mục này.'
                  : 'Không có bài học nào đang làm dở trong danh mục này.'}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // VIEW 2: ACTIVE LESSON JOURNEY (9 STEPS)
  const STEP_LABELS: Array<{ id: LessonStep; label: string }> = [
    { id: 'intro', label: '1. Giới thiệu' },
    { id: 'vocab', label: '2. Từ vựng' },
    { id: 'expressions', label: '3. Cụm câu' },
    { id: 'dialogue', label: '4. Hội thoại' },
    { id: 'quiz', label: '5. Quiz' },
    { id: 'speaking', label: '6. Luyện nói' },
    { id: 'roleplay', label: '7. AI Roleplay' },
    { id: 'summary', label: '8. Tổng kết' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveLesson(null)}
            className="p-2 bg-white dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer shadow-sm dark:shadow-none"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono text-sky-700 dark:text-sky-300 font-semibold">{activeLesson.level}</span> · {activeLesson.titleEn}
            </div>
            <h2 className="text-xl font-semibold text-[#243658] dark:text-slate-100">{activeLesson.titleVi}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(() => {
            const currentTopic = CURRICULUM_CATEGORIES.flatMap((c) => c.topics).find(
              (t) => t.id === activeLesson.topicId,
            );
            if (!currentTopic) return null;
            return (
              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg text-xs shadow-sm dark:shadow-none">
                {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => openTopicLesson(currentTopic, lvl)}
                    className={`px-2 py-1 rounded-md font-mono transition-colors cursor-pointer ${
                      activeLesson.level === lvl
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            );
          })()}

          <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg text-xs shadow-sm dark:shadow-none">
            <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ml-1 mr-0.5" />
            <button
              type="button"
              onClick={() => setLanguageMode('bilingual')}
              className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                effectiveLanguageMode === 'bilingual'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Song ngữ
            </button>
            <button
              type="button"
              onClick={() => setLanguageMode('english_only')}
              className={`px-2 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                effectiveLanguageMode === 'english_only'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              English Only
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm dark:shadow-none">
            {STEP_LABELS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id === 'roleplay') {
                    enterLessonRoleplayStep();
                  } else {
                    setStep(s.id);
                  }
                }}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  step === s.id || (step === 'review_mistakes' && s.id === 'quiz')
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: Lesson Introduction */}
      {step === 'intro' && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-6 space-y-5 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-700 dark:text-sky-300">
            <BookOpen className="w-4 h-4" />
            Lesson Introduction — Tổng quan bài học
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{activeLesson.introVi}</p>
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-300">Mục tiêu đạt được sau bài học:</div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              {activeLesson.objectivesVi.map((o, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setStep('vocab')}
            className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            Bước 2: Học Từ vựng
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Step 2: Learn Vocabulary */}
      {step === 'vocab' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeLesson.vocabulary.map((v, i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-2.5 shadow-sm dark:shadow-none"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-lg font-semibold text-[#243658] dark:text-slate-50">{v.word}</div>
                    <div className="text-xs font-mono text-sky-700 dark:text-sky-300">
                      {v.ipa} · {v.partOfSpeech}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => playTtsAudio(v.word)}
                      className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-sky-700 dark:text-sky-300 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveWord(v)}
                      className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-emerald-700 dark:text-emerald-300 cursor-pointer"
                      title="Lưu vào sổ tay"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {effectiveLanguageMode === 'bilingual' && (
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{v.meaningVi}</div>
                )}
                <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-transparent rounded-lg p-3 text-xs space-y-1">
                  <div className="text-slate-800 dark:text-slate-200">"{v.exampleEn}"</div>
                  {effectiveLanguageMode === 'bilingual' && (
                    <div className="text-slate-500 dark:text-slate-400">{v.exampleVi}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep('expressions')}
              className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              Bước 3: Học Cụm câu thực tế
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Learn Expressions */}
      {step === 'expressions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeLesson.expressions.map((ex, i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-2.5 shadow-sm dark:shadow-none"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-base font-semibold text-sky-700 dark:text-sky-300">{ex.phrase}</div>
                  <button
                    type="button"
                    onClick={() => playTtsAudio(ex.exampleEn)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-sky-700 dark:text-sky-300 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                {effectiveLanguageMode === 'bilingual' && (
                  <>
                    <div className="text-sm text-slate-900 dark:text-slate-100 font-medium">{ex.meaningVi}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{ex.usageNoteVi}</p>
                  </>
                )}
                <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-transparent rounded-lg p-2.5">
                  Example: "{ex.exampleEn}"
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep('dialogue')}
              className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              Bước 4: Nghe hội thoại mẫu
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Listen to Dialogue */}
      {step === 'dialogue' && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-6 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#243658] dark:text-slate-100">
                Listen to Dialogue — Hội thoại thực chiến ({activeLesson.dialogue.length} câu · {activeLesson.level})
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hai vai trò đọc xen kẽ Nam/Nữ · Bấm vào từ bất kỳ để tra từ điển
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                {(['US', 'UK'] as const).map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => {
                      setVoiceAccent(acc);
                      setVoicePreferences({ accent: acc });
                    }}
                    className={`px-2.5 py-1 rounded cursor-pointer font-mono transition-colors ${
                      voiceAccent === acc
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {acc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                <span className="px-1.5 text-slate-500 dark:text-slate-400">Sắc thái:</span>
                <button
                  type="button"
                  onClick={() => updateVoiceExpressive(true)}
                  className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                    voiceExpressive
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Cảm xúc
                </button>
                <button
                  type="button"
                  onClick={() => updateVoiceExpressive(false)}
                  className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                    !voiceExpressive
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Chuẩn rõ
                </button>
              </div>

              <button
                type="button"
                onClick={handleTogglePlayDialogueAll}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                  playingDialogueAll
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                }`}
              >
                {playingDialogueAll ? <Pause className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {playingDialogueAll ? 'Dừng hội thoại' : `Nghe toàn bộ (${activeLesson.dialogue.length} câu)`}
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {activeLesson.dialogue.map((line, idx) => {
              const isPlayingThis = activeDialogueLineIdx === idx;
              const lineSaved = isDialogueLineSaved(savedWords, line.en);
              return (
                <div
                  key={idx}
                  className={`rounded-xl p-4 border flex items-start justify-between gap-3 transition-colors ${
                    isPlayingThis
                      ? 'bg-sky-50 border-sky-400 dark:bg-sky-500/15 dark:border-sky-400/70'
                      : 'bg-slate-50 border-slate-200 dark:bg-slate-900/70 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
                      <span className="font-mono text-slate-500 dark:text-slate-400">#{idx + 1}</span>
                      <span>{line.speaker}</span>
                      {line.focusPhoneme && (
                        <span className="text-[11px] font-normal text-amber-700 dark:text-amber-300/90">
                          · {line.focusPhoneme}
                        </span>
                      )}
                    </div>
                    <ClickableTranscript
                      text={line.en}
                      isPlaying={isPlayingThis}
                      onWordClick={onLookupWord}
                      className="text-base font-medium text-slate-900 dark:text-slate-100"
                    />
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">{line.ipa}</div>
                    {effectiveLanguageMode === 'bilingual' && (
                      <div className="text-xs text-slate-600 dark:text-slate-300">{line.vi}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={lineSaved}
                      onClick={() => handleSaveSampleLine(line)}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                        lineSaved
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-300'
                          : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300'
                      }`}
                      title={lineSaved ? 'Đã lưu câu thoại mẫu' : 'Lưu câu thoại mẫu vào Sổ tay'}
                    >
                      {lineSaved ? <BookmarkCheck className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                      <span className="hidden sm:inline">{lineSaved ? 'Đã lưu' : 'Lưu câu thoại'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopDialoguePlayback();
                        const gender = idx % 2 === 0 ? 'female' : 'male';
                        const speechMeta = buildLineSpeechStyle(line, {
                          accent: voiceAccent,
                          gender,
                          expressive: voiceExpressive,
                          contextTitle: activeLesson.titleEn,
                        });
                        playTtsAudio(line.en, {
                          accent: voiceAccent,
                          gender,
                          style: speechMeta.style,
                          emotion: speechMeta.emotion,
                          expressive: voiceExpressive,
                        });
                      }}
                      className="p-2 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-transparent rounded-lg text-sky-700 dark:text-sky-300 cursor-pointer"
                      title="Nghe câu này"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                stopDialoguePlayback();
                setStep('quiz');
              }}
              className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              Bước 5: Làm Practice Quiz (Cần đạt ≥ 70%)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Practice Quiz */}
      {step === 'quiz' && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 space-y-5">
          <div className="text-sm font-semibold text-[#243658] dark:text-slate-100">
            Practice Quiz — Đạt ≥ 70% để mở khóa phần Thực hành nói
          </div>
          <div className="space-y-4">
            {activeLesson.quiz.map((q, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{q.questionVi}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{q.questionEn}</div>
                <div className="space-y-2 pt-1">
                  {q.choices.map((c, cIdx) => (
                    <button
                      key={cIdx}
                      type="button"
                      onClick={() => setQuizAnswers((prev) => ({ ...prev, [idx]: cIdx }))}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        quizAnswers[idx] === cIdx
                          ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-500 dark:border-sky-400 text-[#243658] dark:text-sky-100 font-semibold'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {String.fromCharCode(65 + cIdx)}. {c}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleGradeQuiz}
              disabled={Object.keys(quizAnswers).length < activeLesson.quiz.length}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg cursor-pointer disabled:opacity-50"
            >
              Nộp bài kiểm tra
            </button>
          </div>
        </div>
      )}

      {/* Gate Branch: Review Mistakes if Quiz < 70% */}
      {step === 'review_mistakes' && (
        <div className="bg-white dark:bg-[#1E293B] border border-amber-400/70 dark:border-amber-500/50 shadow-sm dark:shadow-none rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-amber-700 dark:text-amber-300 font-medium">Chưa đạt ngưỡng 70% — Ôn lại lỗi sai trước khi thử lại</div>
              <h3 className="text-xl font-semibold text-[#243658] dark:text-slate-100">
                Điểm Quiz: <span className="font-mono">{quizScore}%</span>
              </h3>
            </div>
            <XCircle className="w-8 h-8 text-amber-500 dark:text-amber-400" />
          </div>

          <div className="space-y-3">
            {quizMistakeIndices.map((idx) => {
              const q = activeLesson.quiz[idx];
              return (
                <div key={idx} className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-1.5 text-xs">
                  <div className="font-medium text-slate-900 dark:text-slate-100">{q.questionVi}</div>
                  <div className="text-rose-700 dark:text-rose-300">Bạn chọn: {q.choices[quizAnswers[idx]] || '(Trống)'}</div>
                  <div className="text-emerald-700 dark:text-emerald-300">Đáp án đúng: {q.choices[q.correctIndex]}</div>
                  <div className="text-slate-600 dark:text-slate-300">{q.explanationVi}</div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setQuizAnswers({});
                setStep('quiz');
              }}
              className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg cursor-pointer"
            >
              Làm lại Practice Quiz
            </button>
          </div>
        </div>
      )}

      {/* Step 6: Speaking Practice */}
      {step === 'speaking' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Speaking Practice · Câu {speakIdx + 1}/{activeLesson.dialogue.length}</span>
              <span className="text-emerald-700 dark:text-emerald-300 font-medium">Quiz đạt {quizScore ?? 100}%</span>
            </div>

            {activeLesson.dialogue[speakIdx] && (
              <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-sky-700 dark:text-sky-300 font-semibold">
                  <span>{activeLesson.dialogue[speakIdx].speaker}</span>
                  {(() => {
                    const activeLine = activeLesson.dialogue[speakIdx];
                    const activeSaved = isDialogueLineSaved(savedWords, activeLine.en);
                    return (
                      <button
                        type="button"
                        disabled={activeSaved}
                        onClick={() => handleSaveSampleLine(activeLine)}
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                          activeSaved
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-300'
                            : 'bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {activeSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                        {activeSaved ? 'Đã lưu' : 'Lưu câu thoại'}
                      </button>
                    );
                  })()}
                </div>
                <ClickableTranscript
                  text={activeLesson.dialogue[speakIdx].en}
                  onWordClick={onLookupWord}
                  className="text-xl font-medium text-[#243658] dark:text-slate-50"
                />
                <div className="text-xs font-mono text-sky-700 dark:text-sky-300">{activeLesson.dialogue[speakIdx].ipa}</div>
                {effectiveLanguageMode === 'bilingual' ? (
                  <div className="text-sm text-slate-700 dark:text-slate-300">{activeLesson.dialogue[speakIdx].vi}</div>
                ) : (
                  <div className="text-xs font-mono text-amber-700 dark:text-amber-300/90">English Only · Đang ẩn nghĩa Việt</div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const activeLine = activeLesson.dialogue[speakIdx];
                  const gender = speakIdx % 2 === 0 ? 'female' : 'male';
                  const speechMeta = buildLineSpeechStyle(activeLine, {
                    accent: voiceAccent,
                    gender,
                    expressive: voiceExpressive,
                    contextTitle: activeLesson.titleEn,
                  });
                  playTtsAudio(activeLine.en, {
                    accent: voiceAccent,
                    gender,
                    style: speechMeta.style,
                    emotion: speechMeta.emotion,
                    expressive: voiceExpressive,
                  }).catch(() => {});
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Nghe mẫu
              </button>
              <button
                type="button"
                onClick={handleSpeakingRecord}
                disabled={analyzingSpeak}
                className={`px-4 py-2 text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer ${
                  isRecording ? 'bg-rose-500 text-white' : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                }`}
              >
                {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {isRecording ? 'Dừng & Chấm âm' : analyzingSpeak ? 'Đang chấm...' : 'Nói theo mẫu'}
              </button>
              {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
            </div>

            {isRecording && (
              <div className="bg-sky-50 dark:bg-slate-900/80 border border-sky-300 dark:border-sky-500/40 rounded-lg px-3.5 py-2.5 text-xs space-y-1">
                <div className="text-sky-700 dark:text-sky-300 font-medium">Đang nhận diện giọng nói:</div>
                <div className="text-slate-900 dark:text-slate-100 min-h-[1.25rem]">
                  {liveTranscript || 'Hãy đọc rõ câu tiếng Anh mẫu ở trên...'}
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {lastSpeakPayload && !analyzingSpeak && (
                    <button
                      type="button"
                      onClick={() => gradeSpeakingPayload(lastSpeakPayload)}
                      className="px-3 py-1.5 bg-rose-100 hover:bg-rose-200 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 border border-rose-300 dark:border-rose-400/50 text-rose-800 dark:text-rose-100 font-medium rounded-lg cursor-pointer"
                    >
                      Chấm lại bản thu vừa rồi
                    </button>
                  )}
                  {recordedAudioUrl && (
                    <audio controls src={recordedAudioUrl} className="h-8 max-w-full" />
                  )}
                </div>
              </div>
            )}

            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap gap-1.5">
                {activeLesson.dialogue.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setSpeakIdx(i);
                      setSpeakFeedback(null);
                      setRecordedAudioUrl(null);
                      setLastSpeakPayload(null);
                      setErrorMsg(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-mono rounded cursor-pointer ${
                      speakIdx === i ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    #{i + 1}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={speakIdx === 0}
                    onClick={() => {
                      setSpeakIdx((i) => Math.max(0, i - 1));
                      setSpeakFeedback(null);
                      setRecordedAudioUrl(null);
                      setLastSpeakPayload(null);
                      setErrorMsg(null);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer disabled:opacity-40"
                  >
                    ← Câu trước
                  </button>
                  <button
                    type="button"
                    disabled={speakIdx >= activeLesson.dialogue.length - 1}
                    onClick={() => {
                      setSpeakIdx((i) => Math.min(activeLesson.dialogue.length - 1, i + 1));
                      setSpeakFeedback(null);
                      setRecordedAudioUrl(null);
                      setLastSpeakPayload(null);
                      setErrorMsg(null);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer disabled:opacity-40"
                  >
                    Câu tiếp →
                  </button>
                </div>
                <button
                  type="button"
                  onClick={enterLessonRoleplayStep}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                >
                  Sang Bước 7: AI Roleplay
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 space-y-3">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Phản hồi phát âm chi tiết</div>
            {analyzingSpeak ? (
              <div className="bg-sky-50 dark:bg-slate-900/70 border border-sky-200 dark:border-sky-500/30 rounded-lg p-4 text-xs text-sky-700 dark:text-sky-300 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  AI đang nghe và chấm từng âm vị IPA{liveTranscript ? ` ("${liveTranscript}")` : ''}...
                </span>
              </div>
            ) : speakFeedback ? (
              <PronunciationResultPanel
                feedback={speakFeedback}
                recordedAudioUrl={recordedAudioUrl}
                onPlaySample={() => {
                  const activeLine = activeLesson.dialogue[speakIdx];
                  const gender = speakIdx % 2 === 0 ? 'female' : 'male';
                  const speechMeta = buildLineSpeechStyle(activeLine, {
                    accent: voiceAccent,
                    gender,
                    expressive: voiceExpressive,
                    contextTitle: activeLesson.titleEn,
                  });
                  playTtsAudio(activeLine.en, {
                    accent: voiceAccent,
                    gender,
                    style: speechMeta.style,
                    emotion: speechMeta.emotion,
                    expressive: voiceExpressive,
                  }).catch(() => {});
                }}
                onWordLookup={(w) => onLookupWord(w, activeLesson.dialogue[speakIdx].en)}
              />
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Hãy bấm "Nói theo mẫu" để AI nhận diện giọng nói, kiểm tra từng âm vị IPA (xanh/đỏ) và nghe lại bản thu của bạn.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Step 7: AI Roleplay */}
      {step === 'roleplay' && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 shadow-sm dark:shadow-none rounded-xl p-6 space-y-4">
          <div className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  Bạn: <strong className="text-sky-700 dark:text-sky-300">{effectiveUserRole}</strong> · AI:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-300">{effectiveAiRole}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleSwapLessonRoles}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Đổi vai
                </button>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-md p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => updateVoiceExpressive(true)}
                    className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                      voiceExpressive
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Cảm xúc
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVoiceExpressive(false)}
                    className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                      !voiceExpressive
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Chuẩn rõ
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={finishLessonRoleplay}
                disabled={evaluatingRoleplay || turns.filter((t) => t.speaker === 'user').length === 0}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
              >
                {evaluatingRoleplay ? 'Đang tổng kết...' : 'Hoàn thành & Tổng kết bài học'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => switchLessonRoleplayPhase('dialogue_qa')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    roleplayPhase === 'dialogue_qa'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Bước 1 · Nhập vai theo hội thoại mẫu
                </button>
                <button
                  type="button"
                  onClick={() => switchLessonRoleplayPhase('free_roleplay')}
                  className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    roleplayPhase === 'free_roleplay'
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Bước 2 · Hỏi đáp tự do với AI
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {roleplayPhase === 'dialogue_qa' && (
                  <button
                    type="button"
                    onClick={() => startLessonScriptedRoleplay(activeLesson, rolesSwapped, true, true)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Nhập vai lại từ đầu
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowRoleplayDialogueRef((v) => !v)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md font-medium text-sky-700 dark:text-sky-300 cursor-pointer"
                >
                  {showRoleplayDialogueRef
                    ? 'Ẩn hội thoại mẫu'
                    : `Hội thoại mẫu (${activeLesson.dialogue.length} câu)`}
                </button>
                {lessonDialogueScript && roleplayPhase === 'dialogue_qa' && (
                  <span className="text-slate-500 dark:text-slate-400 font-mono">
                    {Math.min(scriptCursor, lessonDialogueScript.items.length)}/{lessonDialogueScript.items.length}
                  </span>
                )}
              </div>
            </div>
          </div>

          {showRoleplayDialogueRef && (
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 max-h-60 overflow-y-auto">
              <div className="text-xs font-semibold text-[#243658] dark:text-slate-200">
                Kịch bản hội thoại mẫu ({activeLesson.dialogue.length} câu) — bấm biểu tượng lưu để giữ câu thoại hay:
              </div>
              {activeLesson.dialogue.map((line, idx) => {
                const lineSaved = isDialogueLineSaved(savedWords, line.en);
                const isCurrentCue = roleplayPhase === 'dialogue_qa' && currentScriptItem?.index === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-lg p-2.5 border text-xs flex items-start justify-between gap-2 ${
                      isCurrentCue
                        ? 'bg-sky-50 border-sky-400 dark:bg-sky-950/40 dark:border-sky-500'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-sky-700 dark:text-sky-300">
                        #{idx + 1} · {line.speaker}
                      </div>
                      <div className="text-slate-900 dark:text-slate-100">{line.en}</div>
                      {effectiveLanguageMode === 'bilingual' && line.vi && (
                        <div className="text-slate-500 dark:text-slate-400">{line.vi}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={lineSaved}
                        onClick={() => handleSaveSampleLine(line)}
                        className={`p-1.5 rounded cursor-pointer ${
                          lineSaved
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300'
                        }`}
                        title={lineSaved ? 'Đã lưu câu thoại mẫu' : 'Lưu câu thoại mẫu'}
                      >
                        {lineSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const gender = idx % 2 === 0 ? 'female' : 'male';
                          const speechMeta = buildLineSpeechStyle(line, {
                            accent: voiceAccent,
                            gender,
                            expressive: voiceExpressive,
                            contextTitle: activeLesson.titleEn,
                          });
                          playTtsAudio(line.en, {
                            accent: voiceAccent,
                            gender,
                            style: speechMeta.style,
                            emotion: speechMeta.emotion,
                            expressive: voiceExpressive,
                          }).catch(() => {});
                        }}
                        className="p-1.5 text-slate-400 hover:text-sky-600 dark:hover:text-sky-300 cursor-pointer"
                        title="Nghe câu mẫu"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {turns.map((t, i) => {
              const turnSaved = isDialogueLineSaved(savedWords, t.text);
              return (
                <div key={i} className={`flex flex-col ${t.speaker === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-xl p-3.5 border text-sm space-y-1.5 ${
                      t.speaker === 'user'
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-500/40'
                        : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className={t.speaker === 'user' ? 'text-sky-700 dark:text-sky-300 font-semibold' : 'text-emerald-700 dark:text-emerald-300 font-semibold'}>
                        {t.roleName}
                        {t.phase && (
                          <span className="ml-1.5 font-normal text-slate-400 dark:text-slate-500">
                            · {t.phase === 'dialogue_qa' ? 'Hội thoại mẫu' : 'Hỏi đáp tự do'}
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-2">
                        {typeof t.turnScore === 'number' && (
                          <span className="font-mono text-amber-700 dark:text-amber-300 font-semibold">{t.turnScore}/100</span>
                        )}
                        {(t.phase === 'dialogue_qa' || t.speaker === 'ai') && (
                          <button
                            type="button"
                            disabled={turnSaved}
                            onClick={() =>
                              handleSaveSampleLine({
                                speaker: t.roleName,
                                en: t.text,
                                vi: t.translationVi || t.text,
                                ipa: t.ipa || '',
                                focusPhoneme: t.focusPhoneme || '',
                              })
                            }
                            className={`cursor-pointer ${
                              turnSaved
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300'
                            }`}
                            title={turnSaved ? 'Đã lưu câu thoại mẫu' : 'Lưu câu thoại này vào Sổ tay'}
                          >
                            {turnSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        {t.speaker === 'ai' && (
                          <button
                            type="button"
                            onClick={() => {
                              const speechMeta = buildLineSpeechStyle(
                                { speaker: t.roleName, en: t.text },
                                {
                                  accent: voiceAccent,
                                  gender: 'female',
                                  expressive: voiceExpressive,
                                  contextTitle: activeLesson.titleEn,
                                },
                              );
                              playTtsAudio(t.text, {
                                accent: voiceAccent,
                                style: t.voiceStyle || speechMeta.style,
                                emotion: speechMeta.emotion,
                                expressive: voiceExpressive,
                              }).catch(() => {});
                            }}
                            className="text-sky-600 dark:text-sky-300 hover:text-sky-700 dark:hover:text-sky-200 cursor-pointer"
                            title="Nghe lại câu AI"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <ClickableTranscript
                      text={t.text}
                      onWordClick={onLookupWord}
                      className="text-slate-900 dark:text-slate-100"
                    />
                    {effectiveLanguageMode === 'bilingual' && t.translationVi && (
                      <div className="text-xs text-slate-500 dark:text-slate-400">{t.translationVi}</div>
                    )}
                    {t.coachingVi && (
                      <div className="text-xs text-amber-700 dark:text-amber-300">
                        {effectiveLanguageMode === 'english_only' ? 'Coach: ' : 'Góp ý: '}
                        {t.coachingVi}
                      </div>
                    )}
                    {t.betterAlternativeEn && (
                      <div className="text-xs text-emerald-700 dark:text-emerald-300">
                        {t.phase === 'dialogue_qa'
                          ? effectiveLanguageMode === 'english_only'
                            ? 'Sample line: '
                            : 'Câu thoại chuẩn: '
                          : effectiveLanguageMode === 'english_only'
                            ? 'More natural: '
                            : 'Cách nói tự nhiên hơn: '}
                        "{t.betterAlternativeEn}"
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {pendingRoleplayUserText && (
              <div className="flex flex-col items-end">
                <div className="max-w-[88%] rounded-xl p-3.5 border bg-sky-50 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/40 text-sm space-y-1">
                  <div className="text-[11px] text-sky-700 dark:text-sky-300 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 animate-spin" />
                    <span>{currentScriptItem ? currentScriptItem.line.speaker : effectiveUserRole} · Đang xử lý lượt nói...</span>
                  </div>
                  <div className="text-slate-800 dark:text-slate-200">{pendingRoleplayUserText}</div>
                </div>
              </div>
            )}

            <div ref={roleplayBottomRef} />
          </div>

          {/* Active Character Script Cue for Sample-Dialogue Roleplay */}
          {roleplayPhase === 'dialogue_qa' && currentScriptItem && currentScriptItem.actor === 'user' && (() => {
            const cueSaved = isDialogueLineSaved(savedWords, currentScriptItem.line.en);
            return (
              <div className="bg-sky-50/90 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-700/60 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-[#243658] dark:text-sky-200">
                    Đến lượt vai <span className="text-sky-700 dark:text-sky-300">{currentScriptItem.line.speaker}</span> · Câu #{currentScriptItem.index + 1}/{lessonDialogueScript?.items.length ?? activeLesson.dialogue.length}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowScriptHint((v) => !v)}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {showScriptHint ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {showScriptHint ? 'Ẩn câu mẫu' : 'Hiện câu mẫu'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const speechMeta = buildLineSpeechStyle(currentScriptItem.line, {
                          accent: voiceAccent,
                          gender: 'male',
                          expressive: voiceExpressive,
                          contextTitle: activeLesson.titleEn,
                        });
                        playTtsAudio(currentScriptItem.line.en, {
                          accent: voiceAccent,
                          style: speechMeta.style,
                          emotion: speechMeta.emotion,
                          expressive: voiceExpressive,
                        }).catch(() => {});
                      }}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      Nghe mẫu
                    </button>
                    <button
                      type="button"
                      disabled={cueSaved}
                      onClick={() => handleSaveSampleLine(currentScriptItem.line)}
                      className={`px-2 py-1 rounded border inline-flex items-center gap-1 cursor-pointer ${
                        cueSaved
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-300'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {cueSaved ? <BookmarkCheck className="w-3 h-3" /> : <BookmarkPlus className="w-3 h-3" />}
                      {cueSaved ? 'Đã lưu' : 'Lưu câu thoại'}
                    </button>
                  </div>
                </div>

                {showScriptHint ? (
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      "{currentScriptItem.line.en}"
                    </div>
                    {effectiveLanguageMode === 'bilingual' && currentScriptItem.line.vi && (
                      <div className="text-slate-600 dark:text-slate-300">{currentScriptItem.line.vi}</div>
                    )}
                  </div>
                ) : (
                  <div className="text-slate-600 dark:text-slate-300 italic">
                    {currentScriptItem.line.vi
                      ? `Gợi ý ý nghĩa: "${currentScriptItem.line.vi}" — Hãy tự nói câu tiếng Anh của nhân vật!`
                      : 'Đang ẩn câu mẫu — hãy tự nói lại câu thoại của nhân vật bằng tiếng Anh.'}
                  </div>
                )}
              </div>
            );
          })()}

          {roleplayPhase === 'dialogue_qa' && dialogueQaReadyForNext && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-700/60 rounded-lg px-3.5 py-2.5 text-xs">
              <span className="text-emerald-800 dark:text-emerald-200 font-medium">
                Bạn đã nhập vai trọn vẹn đoạn hội thoại mẫu! Muốn đổi vai tập lại hay sang hỏi đáp tự do?
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSwapLessonRoles}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-medium rounded-md inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Đổi vai tập lại
                </button>
                <button
                  type="button"
                  onClick={() => switchLessonRoleplayPhase('free_roleplay')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold rounded-md inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  Sang Bước 2: Hỏi đáp tự do với AI
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {isRecording && (
            <div className="bg-sky-50 dark:bg-slate-900/80 border border-sky-300 dark:border-sky-500/40 rounded-lg px-3.5 py-2.5 text-xs space-y-1">
              <div className="text-sky-700 dark:text-sky-300 font-medium">Đang thu âm & nhận diện câu nói:</div>
              <div className="text-slate-900 dark:text-slate-100 min-h-[1.25rem]">
                {liveTranscript || 'Hãy nói câu phản hồi tiếng Anh của bạn...'}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {lastFailedRoleplayPayload && !processingRoleplay && (
                <button
                  type="button"
                  onClick={() => sendRoleplayTurn(lastFailedRoleplayPayload)}
                  className="px-3 py-1.5 bg-rose-100 hover:bg-rose-200 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 border border-rose-300 dark:border-rose-400/50 text-rose-800 dark:text-rose-100 font-medium rounded-lg cursor-pointer shrink-0"
                >
                  Gửi lại lượt nói
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleRoleplayMic}
              disabled={processingRoleplay}
              className={`px-4 py-2.5 text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                isRecording ? 'bg-rose-500 text-white' : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
              }`}
            >
              {processingRoleplay ? (
                <Sparkles className="w-4 h-4 animate-spin" />
              ) : isRecording ? (
                <Square className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
              {processingRoleplay
                ? 'Đang nhận diện & phản hồi...'
                : isRecording
                  ? 'Dừng & Gửi'
                  : roleplayPhase === 'dialogue_qa' && currentScriptItem
                    ? 'Nói câu thoại của bạn'
                    : 'Nói nhập vai'}
            </button>
            {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (textInput.trim()) sendRoleplayTurn({ userText: textInput.trim() });
              }}
              className="flex-1 flex gap-2"
            >
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  roleplayPhase === 'dialogue_qa'
                    ? 'Nói hoặc gõ câu thoại nhân vật của bạn theo mẫu...'
                    : 'Hoặc gõ câu phản hồi...'
                }
                className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={processingRoleplay || !textInput.trim()}
                className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-100 rounded-lg cursor-pointer disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Step 8: Lesson Summary & Progress Update */}
      {step === 'summary' && rubric && (
        <div className="bg-white dark:bg-[#1E293B] border border-emerald-400/70 dark:border-emerald-500/40 shadow-sm dark:shadow-none rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Đã cập nhật tiến độ & +60 XP</div>
              <h3 className="text-2xl font-semibold text-[#243658] dark:text-slate-50">Tổng kết bài học: {activeLesson.titleVi}</h3>
            </div>
            <Layers className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Practice Quiz</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-sky-700 dark:text-sky-300">{quizScore ?? 100}%</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Speaking Practice</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {speakingScores.length > 0
                  ? Math.round(speakingScores.reduce((a, b) => a + b, 0) / speakingScores.length)
                  : rubric.pronunciation}
                %
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">AI Roleplay</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-300">
                {rubric.overallScore}/100
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{rubric.summaryVi}</p>

          {rubric.mistakes && rubric.mistakes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">Lỗi sai & đề xuất sửa từ hội thoại</div>
              {rubric.mistakes.map((m, i) => (
                <div key={i} className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-xs space-y-1">
                  <div className="text-rose-700 dark:text-rose-300">Bạn nói: "{m.userSentence}"</div>
                  <div className="text-emerald-700 dark:text-emerald-300">Đề xuất chuẩn: "{m.correctionEn}"</div>
                  <div className="text-slate-600 dark:text-slate-300">{m.explanationVi}</div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveMistake({
                        sourceTitle: activeLesson.titleVi,
                        userSentence: m.userSentence,
                        correctionEn: m.correctionEn,
                        explanationVi: m.explanationVi,
                        category: m.category,
                      })
                    }
                    className="mt-1 text-sky-700 dark:text-sky-300 hover:underline cursor-pointer font-medium"
                  >
                    + Lưu lỗi này vào Review
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setActiveLesson(null)}
              className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg cursor-pointer"
            >
              Quay lại danh sách chủ đề
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
