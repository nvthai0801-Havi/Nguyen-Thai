import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  Layers,
  Mic,
  PenLine,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { getCategoryBentoStyle } from '../data/mediaImages';
import {
  ALL_VOCAB_WORDS,
  PRACTICAL_VOCAB_WORDS,
  TOEIC_VOCAB_WORDS,
  VOCAB_TOPICS,
} from '../data/vocab';
import {
  CefrLevel,
  LanguageMode,
  PronunciationFeedback,
  SavedWordRecord,
  VocabAiEvaluation,
  VocabAiQuestion,
  VocabSourceType,
  VocabSrsRating,
  VocabSrsRecord,
  VocabStudyMode,
  VocabTopicMeta,
  VocabWordItem,
  VoiceAccent,
  VoiceGender,
} from '../types';
import {
  apiPost,
  cancelActiveMicRecording,
  getVoicePreferences,
  playCompletionChime,
  playTtsAudio,
  prefetchTtsClips,
  RecordingSession,
  setVoicePreferences,
  startMicRecording,
  stopActiveAudio,
} from '../utils/audio';
import {
  getTodayDateKey,
  getVocabWordAnalytics,
  previewNextIntervals,
  sortFrequentlyMissedWords,
} from '../utils/vocabSrs';
import { ClickableTranscript } from './ClickableTranscript';
import { CategoryArtwork } from './MascotIllustrations';
import { PronunciationResultPanel } from './PronunciationResultPanel';
import { VocabWordIllustration } from './VocabIllustrations';
import { WaveformMeter } from './WaveformMeter';

interface VocabularyStudioViewProps {
  savedWords: SavedWordRecord[];
  vocabSrsMap?: Record<string, VocabSrsRecord>;
  recommendedLevel?: CefrLevel;
  languageMode?: LanguageMode;
  onSaveWord: (entry: Omit<SavedWordRecord, 'id'>) => Promise<void>;
  onRecordVocabSrs?: (
    meta: { wordId: string; word: string; topicId: string },
    rating: VocabSrsRating,
    awardXp?: boolean,
  ) => Promise<void> | void;
  onLookupWord: (word: string, context: string) => void;
  onOpenDictionaryDrawer: () => void;
}

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const MASTERY_STORAGE_KEY = 'suaspeak_vocab_mastery_v1';

type TestFormatMode = 'mcq' | 'typing';
type TestDirectionMode = 'both' | 'vi_to_en' | 'en_to_vi';

interface QuizQuestionItem {
  id: string;
  kind: 'mcq_en_vi' | 'mcq_vi_en' | 'type_vi_en' | 'type_en_vi';
  wordItem: VocabWordItem;
  promptLabelVi: string;
  promptTitle: string;
  promptHint?: string;
  choices?: string[];
  correctIndex?: number;
  standardAnswerDisplay: string;
  explanationVi: string;
}

function loadMasteredIds(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(MASTERY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function stripVietnameseDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function normalizeAnswerText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[.,!?;:"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractVietnameseCandidates(meaningVi: string): string[] {
  const candidates = new Set<string>();
  const fullClean = normalizeAnswerText(meaningVi);
  if (fullClean) candidates.add(fullClean);
  const noParens = normalizeAnswerText(meaningVi.replace(/\([^)]*\)/g, ' '));
  if (noParens) candidates.add(noParens);

  for (const part of meaningVi.split(/[,;/]/)) {
    const clean = normalizeAnswerText(part);
    if (clean) candidates.add(clean);
    const cleanNoParens = normalizeAnswerText(part.replace(/\([^)]*\)/g, ' '));
    if (cleanNoParens) candidates.add(cleanNoParens);
  }
  return Array.from(candidates);
}

function checkVietnameseMeaningMatch(userInput: string, expectedMeaningVi: string): boolean {
  const normInput = normalizeAnswerText(userInput);
  if (normInput.length < 2) return false;
  const normInputAscii = stripVietnameseDiacritics(normInput);
  const candidates = extractVietnameseCandidates(expectedMeaningVi);

  for (const cand of candidates) {
    if (normInput === cand || normInputAscii === stripVietnameseDiacritics(cand)) {
      return true;
    }
    const candTokens = stripVietnameseDiacritics(cand).split(' ').filter(Boolean);
    const inputTokens = normInputAscii.split(' ').filter(Boolean);
    if (candTokens.length >= 2 && inputTokens.length >= 2) {
      const matched = inputTokens.filter((t) => candTokens.includes(t)).length;
      if (
        matched === candTokens.length ||
        (matched >= 2 &&
          matched / candTokens.length >= 0.75 &&
          matched / inputTokens.length >= 0.75)
      ) {
        return true;
      }
    }
  }
  return false;
}

function checkEnglishWordMatch(userInput: string, expectedWord: string): boolean {
  const normInput = normalizeAnswerText(userInput);
  const normExpected = normalizeAnswerText(expectedWord);
  if (!normInput || !normExpected) return false;
  if (normInput === normExpected) return true;
  // Also allow space instead of hyphen (e.g. "full time" for "full-time")
  return normInput.replace(/-/g, ' ') === normExpected.replace(/-/g, ' ');
}

function normalizeWordToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9']/g, '');
}

function tokenizeWordsExact(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .map(normalizeWordToken)
    .filter(Boolean);
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuizSession(
  deck: VocabWordItem[],
  testFormat: TestFormatMode,
  testDirection: TestDirectionMode,
): QuizQuestionItem[] {
  if (deck.length === 0) return [];
  // Test ALL words in the active deck
  const chosen = shuffleArray(deck);

  return chosen.map((item, idx) => {
    const useViToEn =
      testDirection === 'vi_to_en'
        ? true
        : testDirection === 'en_to_vi'
          ? false
          : idx % 2 === 0;

    if (testFormat === 'typing') {
      if (useViToEn) {
        return {
          id: `q-${item.id}-${idx}`,
          kind: 'type_vi_en',
          wordItem: item,
          promptLabelVi: 'Gõ từ · Nghĩa tiếng Việt → Gõ từ tiếng Anh',
          promptTitle: item.meaningVi,
          promptHint: `${item.partOfSpeech} · Gõ từ tiếng Anh tương ứng`,
          standardAnswerDisplay: item.word,
          explanationVi: `Đáp án đúng là "${item.word}" (${item.ipa}) — Ví dụ: ${item.exampleEn}`,
        };
      }
      return {
        id: `q-${item.id}-${idx}`,
        kind: 'type_en_vi',
        wordItem: item,
        promptLabelVi: 'Gõ từ · Từ tiếng Anh → Gõ nghĩa tiếng Việt',
        promptTitle: item.word,
        promptHint: `${item.ipa} · ${item.partOfSpeech} · Gõ nghĩa tiếng Việt`,
        standardAnswerDisplay: item.meaningVi,
        explanationVi: `"${item.word}" (${item.ipa}) có nghĩa là "${item.meaningVi}".`,
      };
    }

    // Multiple Choice (MCQ): Build 3 distractors preferring same deck, falling back to ALL_VOCAB_WORDS
    const sameDeckPool = deck.filter((w) => w.id !== item.id);
    const globalPool = ALL_VOCAB_WORDS.filter(
      (w) => w.id !== item.id && w.word.toLowerCase() !== item.word.toLowerCase(),
    );
    const distractorCandidates = shuffleArray([
      ...shuffleArray(sameDeckPool).slice(0, 6),
      ...shuffleArray(globalPool).slice(0, 6),
    ]);

    const distractors: VocabWordItem[] = [];
    const seenMeaning = new Set([item.meaningVi.toLowerCase()]);
    const seenWord = new Set([item.word.toLowerCase()]);
    for (const cand of distractorCandidates) {
      if (distractors.length >= 3) break;
      if (
        !seenMeaning.has(cand.meaningVi.toLowerCase()) &&
        !seenWord.has(cand.word.toLowerCase())
      ) {
        seenMeaning.add(cand.meaningVi.toLowerCase());
        seenWord.add(cand.word.toLowerCase());
        distractors.push(cand);
      }
    }

    if (useViToEn) {
      const optionsRaw = [item.word, ...distractors.map((d) => d.word)];
      const shuffled = shuffleArray(
        optionsRaw.map((text, oIdx) => ({ text, isCorrect: oIdx === 0 })),
      );
      const correctIndex = shuffled.findIndex((o) => o.isCorrect);
      return {
        id: `q-${item.id}-${idx}`,
        kind: 'mcq_vi_en',
        wordItem: item,
        promptLabelVi: 'Trắc nghiệm · Nghĩa tiếng Việt → Chọn từ tiếng Anh',
        promptTitle: item.meaningVi,
        promptHint: `${item.partOfSpeech} · Chọn từ tiếng Anh đúng`,
        choices: shuffled.map((o) => o.text),
        correctIndex,
        standardAnswerDisplay: item.word,
        explanationVi: `Từ đúng là "${item.word}" (${item.ipa}) — "${item.exampleEn}"`,
      };
    }

    const optionsRaw = [item.meaningVi, ...distractors.map((d) => d.meaningVi)];
    const shuffled = shuffleArray(
      optionsRaw.map((text, oIdx) => ({ text, isCorrect: oIdx === 0 })),
    );
    const correctIndex = shuffled.findIndex((o) => o.isCorrect);
    return {
      id: `q-${item.id}-${idx}`,
      kind: 'mcq_en_vi',
      wordItem: item,
      promptLabelVi: 'Trắc nghiệm · Từ tiếng Anh → Chọn nghĩa tiếng Việt',
      promptTitle: item.word,
      promptHint: `${item.ipa} · ${item.partOfSpeech}`,
      choices: shuffled.map((o) => o.text),
      correctIndex,
      standardAnswerDisplay: item.meaningVi,
      explanationVi: `"${item.word}" (${item.ipa}) có nghĩa là "${item.meaningVi}".`,
    };
  });
}

export const VocabularyStudioView: React.FC<VocabularyStudioViewProps> = ({
  savedWords,
  vocabSrsMap = {},
  recommendedLevel = 'B1',
  languageMode = 'bilingual',
  onSaveWord,
  onRecordVocabSrs,
  onLookupWord,
  onOpenDictionaryDrawer,
}) => {
  const initialVoice = getVoicePreferences();
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(initialVoice.accent);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(initialVoice.gender);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1.0>(1.0);

  // Catalog Filters
  const [sourceFilter, setSourceFilter] = useState<'all' | VocabSourceType | 'saved'>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | CefrLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedSubtopic, setSelectedSubtopic] = useState<string>('all');
  const [studyMode, setStudyMode] = useState<VocabStudyMode>('flashcard');

  // Mastery tracking in localStorage
  const [masteredMap, setMasteredMap] = useState<Record<string, boolean>>(() => loadMasteredIds());
  const toggleMastered = (id: string, forceValue?: boolean) => {
    setMasteredMap((prev) => {
      const nextVal = forceValue !== undefined ? forceValue : !prev[id];
      const next = { ...prev, [id]: nextVal };
      try {
        localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const todayKey = getTodayDateKey();
  const [srsToastVi, setSrsToastVi] = useState<string | null>(null);
  const [srsScope, setSrsScope] = useState<'deck' | 'all'>('deck');

  const isWordMastered = (id: string) => {
    const rec = vocabSrsMap[id];
    if (rec?.lastResult === 'again') return false;
    if (rec && getVocabWordAnalytics(rec, todayKey).status === 'mastered') return true;
    return Boolean(masteredMap[id]);
  };

  const [savedNotebookFilter, setSavedNotebookFilter] = useState<'all' | 'vocab' | 'dialogue'>('all');

  const isSavedDialoguePartOfSpeech = (pos: string) =>
    pos.toLowerCase().includes('câu thoại mẫu');

  // Convert savedWords into VocabWordItem format when user clicks "Từ đã lưu"
  const savedAsVocabItems: VocabWordItem[] = useMemo(() => {
    return savedWords.map((sw) => ({
      id: `saved-${sw.id}`,
      word: sw.word,
      ipa: sw.ipa || '',
      partOfSpeech: sw.partOfSpeech || 'phrase',
      meaningVi: sw.meaningVi,
      collocations: [],
      exampleEn: sw.exampleEn || sw.word,
      exampleVi: sw.exampleVi || sw.meaningVi,
      topicId: 'saved-notebook',
      topicTitleVi: 'Sổ tay từ & câu thoại đã lưu',
      subtopicVi: isSavedDialoguePartOfSpeech(sw.partOfSpeech || '')
        ? 'Câu thoại mẫu'
        : 'Từ vựng cá nhân',
      source: 'Thực tế',
      level: recommendedLevel,
    }));
  }, [savedWords, recommendedLevel]);

  const savedDialogueItemsCount = useMemo(
    () => savedAsVocabItems.filter((item) => isSavedDialoguePartOfSpeech(item.partOfSpeech)).length,
    [savedAsVocabItems],
  );
  const savedVocabOnlyCount = savedAsVocabItems.length - savedDialogueItemsCount;

  const filteredSavedVocabItems = useMemo(() => {
    if (savedNotebookFilter === 'dialogue') {
      return savedAsVocabItems.filter((item) => isSavedDialoguePartOfSpeech(item.partOfSpeech));
    }
    if (savedNotebookFilter === 'vocab') {
      return savedAsVocabItems.filter((item) => !isSavedDialoguePartOfSpeech(item.partOfSpeech));
    }
    return savedAsVocabItems;
  }, [savedAsVocabItems, savedNotebookFilter]);

  const savedWordSet = useMemo(
    () => new Set(savedWords.map((w) => w.word.trim().toLowerCase())),
    [savedWords],
  );

  // Global SRS & missed-word analytics across ALL_VOCAB_WORDS + saved items
  const allSearchableItems = useMemo(() => {
    const map = new Map<string, VocabWordItem>();
    for (const w of ALL_VOCAB_WORDS) map.set(w.id, w);
    for (const sw of savedAsVocabItems) {
      if (!map.has(sw.id)) map.set(sw.id, sw);
    }
    return Array.from(map.values());
  }, [savedAsVocabItems]);

  const srsDueGlobalWords = useMemo(() => {
    const due = allSearchableItems.filter((w) => {
      const rec = vocabSrsMap[w.id];
      if (!rec) return false;
      const analytics = getVocabWordAnalytics(rec, todayKey);
      return analytics.isDue || analytics.isFrequentlyMissed;
    });
    return due.sort((a, b) => {
      const aa = getVocabWordAnalytics(vocabSrsMap[a.id], todayKey);
      const bb = getVocabWordAnalytics(vocabSrsMap[b.id], todayKey);
      return bb.weaknessScore - aa.weaknessScore;
    });
  }, [allSearchableItems, vocabSrsMap, todayKey]);

  const missedGlobalEntries = useMemo(
    () => sortFrequentlyMissedWords(allSearchableItems, vocabSrsMap, todayKey),
    [allSearchableItems, vocabSrsMap, todayKey],
  );

  const missedGlobalWords = useMemo(
    () => missedGlobalEntries.map((e) => e.word),
    [missedGlobalEntries],
  );

  // Filtered words across catalog
  const basePool: VocabWordItem[] = useMemo(() => {
    if (sourceFilter === 'saved') return savedAsVocabItems;
    return ALL_VOCAB_WORDS.filter((w) => {
      if (sourceFilter !== 'all' && w.source !== sourceFilter) return false;
      if (levelFilter !== 'all' && w.level !== levelFilter) return false;
      return true;
    });
  }, [sourceFilter, levelFilter, savedAsVocabItems]);

  const searchedPool: VocabWordItem[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return basePool;
    return basePool.filter(
      (w) =>
        w.word.toLowerCase().includes(q) ||
        w.meaningVi.toLowerCase().includes(q) ||
        w.topicTitleVi.toLowerCase().includes(q) ||
        w.subtopicVi.toLowerCase().includes(q),
    );
  }, [basePool, searchQuery]);

  // Visible topics (each part has 30 words) matching current source/level/search filters
  const visibleTopics: Array<{
    topic: VocabTopicMeta;
    count: number;
    mastered: number;
    dueCount: number;
    missedCount: number;
  }> = useMemo(() => {
    if (sourceFilter === 'saved') return [];
    return VOCAB_TOPICS.filter((t) => sourceFilter === 'all' || t.source === sourceFilter)
      .map((topic) => {
        const items = searchedPool.filter((w) => w.topicId === topic.id);
        let mastered = 0;
        let dueCount = 0;
        let missedCount = 0;
        for (const w of items) {
          const rec = vocabSrsMap[w.id];
          const analytics = getVocabWordAnalytics(rec, todayKey);
          if ((masteredMap[w.id] && rec?.lastResult !== 'again') || analytics.status === 'mastered') {
            mastered += 1;
          }
          if (rec && analytics.isDue) dueCount += 1;
          if (rec && analytics.isFrequentlyMissed) missedCount += 1;
        }
        return { topic, count: items.length, mastered, dueCount, missedCount };
      })
      .filter((entry) => entry.count > 0);
  }, [sourceFilter, searchedPool, masteredMap, vocabSrsMap, todayKey]);

  // Group part-topics into parent cards (each card shows Part 1 - 30 words & Part 2 - 30 words)
  const groupedParentTopics = useMemo(() => {
    const groups: Array<{
      parentTopicId: string;
      parentTitleVi: string;
      source: VocabSourceType;
      categoryStyleId: string;
      defaultLevel: CefrLevel;
      descriptionVi: string;
      parts: typeof visibleTopics;
    }> = [];
    const indexByParent = new Map<string, number>();

    for (const entry of visibleTopics) {
      const existingIdx = indexByParent.get(entry.topic.parentTopicId);
      if (existingIdx !== undefined) {
        groups[existingIdx].parts.push(entry);
      } else {
        indexByParent.set(entry.topic.parentTopicId, groups.length);
        groups.push({
          parentTopicId: entry.topic.parentTopicId,
          parentTitleVi: entry.topic.parentTitleVi,
          source: entry.topic.source,
          categoryStyleId: entry.topic.categoryStyleId,
          defaultLevel: entry.topic.defaultLevel,
          descriptionVi: entry.topic.descriptionVi,
          parts: [entry],
        });
      }
    }
    return groups;
  }, [visibleTopics]);

  // Active Deck when in Workspace
  const topicWords = useMemo(() => {
    if (!selectedTopicId) return [];
    if (selectedTopicId === '__filtered__') return searchedPool;
    if (selectedTopicId === '__srs_due__') return srsDueGlobalWords;
    if (selectedTopicId === '__frequently_missed__') return missedGlobalWords;
    if (selectedTopicId === 'saved-notebook') {
      return filteredSavedVocabItems.length > 0 ? filteredSavedVocabItems : savedAsVocabItems;
    }
    return searchedPool.filter((w) => w.topicId === selectedTopicId);
  }, [selectedTopicId, searchedPool, srsDueGlobalWords, missedGlobalWords, filteredSavedVocabItems, savedAsVocabItems]);

  const subtopicsInTopic = useMemo(() => {
    const set = new Set<string>();
    for (const w of topicWords) {
      if (w.subtopicVi) set.add(w.subtopicVi);
    }
    return Array.from(set);
  }, [topicWords]);

  const activeDeck = useMemo(() => {
    if (selectedSubtopic === 'all') return topicWords;
    return topicWords.filter((w) => w.subtopicVi === selectedSubtopic);
  }, [topicWords, selectedSubtopic]);

  // Orderable deck (supports shuffle in Flashcard mode)
  const [shuffledOrderIds, setShuffledOrderIds] = useState<string[] | null>(null);
  const orderedDeck = useMemo(() => {
    if (!shuffledOrderIds) return activeDeck;
    const byId = new Map(activeDeck.map((w) => [w.id, w]));
    const mapped = shuffledOrderIds.map((id) => byId.get(id)).filter((x): x is VocabWordItem => Boolean(x));
    return mapped.length === activeDeck.length ? mapped : activeDeck;
  }, [activeDeck, shuffledOrderIds]);

  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
    setShuffledOrderIds(null);
    setSrsToastVi(null);
  }, [selectedTopicId, selectedSubtopic]);

  useEffect(() => {
    if (cardIndex >= orderedDeck.length && orderedDeck.length > 0) {
      setCardIndex(0);
    }
  }, [orderedDeck.length, cardIndex]);

  const currentWord: VocabWordItem | undefined = orderedDeck[cardIndex];

  // -------------------
  // Mode 1: Audio & Pronunciation State
  // -------------------
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [pronTarget, setPronTarget] = useState<'word' | 'example'>('word');
  const [isRecordingCard, setIsRecordingCard] = useState(false);
  const [cardMicLevel, setCardMicLevel] = useState(0);
  const [cardRecorder, setCardRecorder] = useState<RecordingSession | null>(null);
  const [analyzingCardPron, setAnalyzingCardPron] = useState(false);
  const [cardPronResult, setCardPronResult] = useState<PronunciationFeedback | null>(null);
  const [cardPronError, setCardPronError] = useState<string | null>(null);

  useEffect(() => {
    setCardPronResult(null);
    setCardPronError(null);
    setIsFlipped(false);
  }, [currentWord?.id]);

  const speakText = async (text: string, customRate = playbackRate) => {
    if (!text.trim()) return;
    setIsPlayingAudio(true);
    try {
      await playTtsAudio(text, {
        accent: voiceAccent,
        gender: voiceGender,
        expressive: false,
        playbackRate: customRate,
      });
    } catch {
      // Ignore playback interruption errors
    } finally {
      setIsPlayingAudio(false);
    }
  };

  const handleToggleCardRecord = async () => {
    if (!currentWord) return;
    setCardPronError(null);
    if (!isRecordingCard) {
      try {
        const session = await startMicRecording((lvl) => setCardMicLevel(lvl));
        setCardRecorder(session);
        setIsRecordingCard(true);
      } catch (err) {
        setCardPronError(err instanceof Error ? err.message : 'Không thể bật micro.');
      }
      return;
    }

    if (!cardRecorder) return;
    setIsRecordingCard(false);
    setAnalyzingCardPron(true);
    try {
      const { audioBase64, mimeType, transcript } = await cardRecorder.stop();
      setCardRecorder(null);
      const targetText = pronTarget === 'word' ? currentWord.word : currentWord.exampleEn;
      const feedback = await apiPost<PronunciationFeedback>('/api/ai/pronunciation', {
        targetText,
        targetIpa: pronTarget === 'word' ? currentWord.ipa : '',
        audioBase64,
        mimeType,
        spokenTextFallback: transcript,
        level: currentWord.level,
      });
      setCardPronResult(feedback);
      if (feedback.score >= 80) {
        toggleMastered(currentWord.id, true);
        void onRecordVocabSrs?.(
          { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
          'good',
          true,
        );
        playCompletionChime();
      } else if (feedback.score < 60) {
        toggleMastered(currentWord.id, false);
        void onRecordVocabSrs?.(
          { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
          'again',
          false,
        );
      }
    } catch (err) {
      setCardPronError(err instanceof Error ? err.message : 'Không thể chấm phát âm.');
    } finally {
      setAnalyzingCardPron(false);
    }
  };

  const handleRateSrs = (wordItem: VocabWordItem, rating: VocabSrsRating, advance = true) => {
    const intervals = previewNextIntervals(vocabSrsMap[wordItem.id]);
    void onRecordVocabSrs?.(
      { wordId: wordItem.id, word: wordItem.word, topicId: wordItem.topicId },
      rating,
      rating === 'good' || rating === 'easy',
    );
    if (rating === 'again') {
      toggleMastered(wordItem.id, false);
      setSrsToastVi(
        `Đã đánh dấu "${wordItem.word}" là Quên / Hay sai — cần ôn lại hôm nay.`,
      );
    } else {
      if (rating === 'good' || rating === 'easy') {
        toggleMastered(wordItem.id, true);
      }
      setSrsToastVi(
        `Đã lưu lịch ôn SRS cho "${wordItem.word}": hẹn ôn lại sau ${intervals[rating]}.`,
      );
    }
    if (advance && orderedDeck.length > 1) {
      setCardIndex((i) => (i + 1) % orderedDeck.length);
      setIsFlipped(false);
    }
  };

  // -------------------
  // Mode 2: Full-Deck Test (Trắc nghiệm & Gõ từ Việt ↔ Anh — kiểm tra hết các từ đang học)
  // -------------------
  const [quizFormat, setQuizFormat] = useState<TestFormatMode>('mcq');
  const [quizDirection, setQuizDirection] = useState<TestDirectionMode>('both');
  const [quizSession, setQuizSession] = useState<QuizQuestionItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [typingInput, setTypingInput] = useState('');
  const [showTypingHint, setShowTypingHint] = useState(false);
  const [quizChecked, setQuizChecked] = useState(false);
  const [quizWasCorrect, setQuizWasCorrect] = useState(false);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizAnsweredCount, setQuizAnsweredCount] = useState(0);
  const [quizWrongItems, setQuizWrongItems] = useState<VocabWordItem[]>([]);

  const startNewQuiz = (
    fmt: TestFormatMode = quizFormat,
    dir: TestDirectionMode = quizDirection,
    customDeck?: VocabWordItem[],
  ) => {
    const sourceDeck = customDeck && customDeck.length > 0 ? customDeck : activeDeck;
    const questions = buildQuizSession(sourceDeck, fmt, dir);
    setQuizSession(questions);
    setQuizIdx(0);
    setSelectedChoice(null);
    setTypingInput('');
    setShowTypingHint(false);
    setQuizChecked(false);
    setQuizWasCorrect(false);
    setQuizCorrectCount(0);
    setQuizAnsweredCount(0);
    setQuizWrongItems([]);
  };

  useEffect(() => {
    if (studyMode === 'quiz_cloze' && activeDeck.length > 0) {
      startNewQuiz(quizFormat, quizDirection);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studyMode, quizFormat, quizDirection, selectedTopicId, selectedSubtopic]);

  const currentQuiz = quizSession[quizIdx];

  const recordQuizOutcome = (wordItem: VocabWordItem, isCorrect: boolean) => {
    setQuizChecked(true);
    setQuizWasCorrect(isCorrect);
    setQuizAnsweredCount((c) => c + 1);
    if (isCorrect) {
      setQuizCorrectCount((c) => c + 1);
      toggleMastered(wordItem.id, true);
      void onRecordVocabSrs?.(
        {
          wordId: wordItem.id,
          word: wordItem.word,
          topicId: wordItem.topicId,
        },
        'good',
        true,
      );
      playCompletionChime();
    } else {
      toggleMastered(wordItem.id, false);
      setQuizWrongItems((prev) =>
        prev.some((w) => w.id === wordItem.id) ? prev : [...prev, wordItem],
      );
      void onRecordVocabSrs?.(
        {
          wordId: wordItem.id,
          word: wordItem.word,
          topicId: wordItem.topicId,
        },
        'again',
        false,
      );
    }
  };

  const handleSelectMcqChoice = (choiceIdx: number) => {
    if (!currentQuiz || quizChecked) return;
    setSelectedChoice(choiceIdx);
    const isCorrect = choiceIdx === currentQuiz.correctIndex;
    recordQuizOutcome(currentQuiz.wordItem, isCorrect);
  };

  const handleCheckTyping = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentQuiz) return;
    if (quizChecked) {
      handleNextQuizQuestion();
      return;
    }
    if (!typingInput.trim()) return;
    const isCorrect =
      currentQuiz.kind === 'type_vi_en'
        ? checkEnglishWordMatch(typingInput, currentQuiz.wordItem.word)
        : checkVietnameseMeaningMatch(typingInput, currentQuiz.wordItem.meaningVi);
    recordQuizOutcome(currentQuiz.wordItem, isCorrect);
  };

  const handleSkipQuizQuestion = () => {
    if (!currentQuiz || quizChecked) return;
    recordQuizOutcome(currentQuiz.wordItem, false);
  };

  const handleNextQuizQuestion = () => {
    if (quizIdx + 1 < quizSession.length) {
      setQuizIdx((i) => i + 1);
      setSelectedChoice(null);
      setTypingInput('');
      setShowTypingHint(false);
      setQuizChecked(false);
      setQuizWasCorrect(false);
    } else {
      setQuizIdx(quizSession.length); // finished summary
    }
  };

  // Keyboard shortcuts during Mode 2 Test (Enter advances after checking; 1-4 selects MCQ)
  useEffect(() => {
    if (!selectedTopicId || studyMode !== 'quiz_cloze' || !currentQuiz) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && quizChecked) {
        e.preventDefault();
        handleNextQuizQuestion();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        !quizChecked &&
        (currentQuiz.kind === 'mcq_en_vi' || currentQuiz.kind === 'mcq_vi_en') &&
        ['1', '2', '3', '4'].includes(e.key)
      ) {
        const idx = Number(e.key) - 1;
        if (currentQuiz.choices && idx < currentQuiz.choices.length) {
          handleSelectMcqChoice(idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTopicId, studyMode, currentQuiz?.id, quizChecked, quizIdx, quizSession.length]);

  // -------------------
  // Mode 3: AI Question -> User Reply -> Feedback + Multi-Level Samples -> Repeat/Rewrite
  // -------------------
  const [aiLevel, setAiLevel] = useState<CefrLevel>(recommendedLevel);
  const [aiQuestion, setAiQuestion] = useState<VocabAiQuestion | null>(null);
  const [loadingAiQuestion, setLoadingAiQuestion] = useState(false);
  const [aiQuestionError, setAiQuestionError] = useState<string | null>(null);
  const [userUsageAnswer, setUserUsageAnswer] = useState('');
  const [isRecordingUsage, setIsRecordingUsage] = useState(false);
  const [usageMicLevel, setUsageMicLevel] = useState(0);
  const [usageRecorder, setUsageRecorder] = useState<RecordingSession | null>(null);
  const [evaluatingUsage, setEvaluatingUsage] = useState(false);
  const [usageEvaluation, setUsageEvaluation] = useState<VocabAiEvaluation | null>(null);
  const [usageEvalError, setUsageEvalError] = useState<string | null>(null);
  const [showQuestionVi, setShowQuestionVi] = useState(false);

  // Step D: Selected Sample Level + Repeat / Rewrite Practice
  const [selectedSampleLevel, setSelectedSampleLevel] = useState<CefrLevel | 'corrected'>(recommendedLevel);
  const [samplePracticeTab, setSamplePracticeTab] = useState<'speak' | 'rewrite'>('speak');
  const [rewriteSampleInput, setRewriteSampleInput] = useState('');
  const [rewriteSampleChecked, setRewriteSampleChecked] = useState(false);
  const [isRecordingSample, setIsRecordingSample] = useState(false);
  const [sampleMicLevel, setSampleMicLevel] = useState(0);
  const [sampleRecorder, setSampleRecorder] = useState<RecordingSession | null>(null);
  const [analyzingSamplePron, setAnalyzingSamplePron] = useState(false);
  const [samplePronResult, setSamplePronResult] = useState<PronunciationFeedback | null>(null);
  const [samplePronError, setSamplePronError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopActiveAudio();
      cancelActiveMicRecording();
      setIsPlayingAudio(false);
      setIsRecordingCard(false);
      setCardRecorder(null);
      setCardMicLevel(0);
      setIsRecordingUsage(false);
      setUsageRecorder(null);
      setUsageMicLevel(0);
      setIsRecordingSample(false);
      setSampleRecorder(null);
      setSampleMicLevel(0);
    };
  }, [selectedTopicId, studyMode]);

  const loadAiQuestionForWord = async (wordItem: VocabWordItem, lvl = aiLevel) => {
    setLoadingAiQuestion(true);
    setAiQuestionError(null);
    setUsageEvaluation(null);
    setUsageEvalError(null);
    setUserUsageAnswer('');
    setRewriteSampleInput('');
    setRewriteSampleChecked(false);
    setSamplePronResult(null);
    setSamplePronError(null);
    try {
      const data = await apiPost<VocabAiQuestion>('/api/ai/vocab-question', {
        word: wordItem.word,
        partOfSpeech: wordItem.partOfSpeech,
        meaningVi: wordItem.meaningVi,
        topicTitleVi: wordItem.topicTitleVi,
        exampleEn: wordItem.exampleEn,
        level: lvl,
      });
      setAiQuestion(data);
    } catch (err) {
      setAiQuestionError(err instanceof Error ? err.message : 'Không thể tạo câu hỏi từ AI.');
    } finally {
      setLoadingAiQuestion(false);
    }
  };

  useEffect(() => {
    if (studyMode === 'ai_usage' && currentWord) {
      if (!aiQuestion || aiQuestion.targetWord.toLowerCase() !== currentWord.word.toLowerCase()) {
        loadAiQuestionForWord(currentWord, aiLevel);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studyMode, currentWord?.id]);

  const handleEvaluateUsageText = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentWord || !aiQuestion || !userUsageAnswer.trim()) return;
    setEvaluatingUsage(true);
    setUsageEvalError(null);
    setRewriteSampleInput('');
    setRewriteSampleChecked(false);
    setSamplePronResult(null);
    try {
      const res = await apiPost<VocabAiEvaluation>('/api/ai/vocab-evaluate', {
        targetWord: currentWord.word,
        partOfSpeech: currentWord.partOfSpeech,
        meaningVi: currentWord.meaningVi,
        questionEn: aiQuestion.questionEn,
        userText: userUsageAnswer.trim(),
        level: aiLevel,
      });
      setUsageEvaluation(res);
      setSelectedSampleLevel(aiLevel);
      if (res.score >= 80 && res.usedTargetWord) {
        toggleMastered(currentWord.id, true);
        void onRecordVocabSrs?.(
          { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
          'good',
          true,
        );
        playCompletionChime();
      } else if (res.score < 65 || !res.usedTargetWord) {
        toggleMastered(currentWord.id, false);
        void onRecordVocabSrs?.(
          { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
          'again',
          false,
        );
      }
    } catch (err) {
      setUsageEvalError(err instanceof Error ? err.message : 'Không thể chấm câu trả lời.');
    } finally {
      setEvaluatingUsage(false);
    }
  };

  const handleToggleUsageMic = async () => {
    if (!currentWord || !aiQuestion) return;
    setUsageEvalError(null);
    if (!isRecordingUsage) {
      try {
        const session = await startMicRecording((lvl) => setUsageMicLevel(lvl));
        setUsageRecorder(session);
        setIsRecordingUsage(true);
      } catch (err) {
        setUsageEvalError(err instanceof Error ? err.message : 'Không thể bật micro.');
      }
      return;
    }

    if (!usageRecorder) return;
    setIsRecordingUsage(false);
    setEvaluatingUsage(true);
    setRewriteSampleInput('');
    setRewriteSampleChecked(false);
    setSamplePronResult(null);
    try {
      const { audioBase64, mimeType, transcript } = await usageRecorder.stop();
      setUsageRecorder(null);
      const res = await apiPost<VocabAiEvaluation>('/api/ai/vocab-evaluate', {
        targetWord: currentWord.word,
        partOfSpeech: currentWord.partOfSpeech,
        meaningVi: currentWord.meaningVi,
        questionEn: aiQuestion.questionEn,
        spokenTextFallback: transcript,
        audioBase64,
        mimeType,
        level: aiLevel,
      });
      setUserUsageAnswer(res.userAnswerText || transcript || '');
      setUsageEvaluation(res);
      setSelectedSampleLevel(aiLevel);
      if (res.score >= 80 && res.usedTargetWord) {
        toggleMastered(currentWord.id, true);
        void onRecordVocabSrs?.(
          { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
          'good',
          true,
        );
        playCompletionChime();
      } else if (res.score < 65 || !res.usedTargetWord) {
        toggleMastered(currentWord.id, false);
        void onRecordVocabSrs?.(
          { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
          'again',
          false,
        );
      }
    } catch (err) {
      setUsageEvalError(err instanceof Error ? err.message : 'Không thể chấm câu nói.');
    } finally {
      setEvaluatingUsage(false);
    }
  };

  const activeSampleObj = useMemo(() => {
    if (!usageEvaluation) return null;
    if (selectedSampleLevel === 'corrected') {
      return {
        level: aiLevel,
        answerEn: usageEvaluation.correctedEn,
        answerVi: 'Câu trả lời của chính bạn đã được AI chỉnh sửa tự nhiên & chuẩn ngữ pháp.',
        focusNoteVi: 'Luyện nói hoặc chép lại chính xác câu đã sửa để nhớ sâu cách diễn đạt.',
      };
    }
    const samples = Array.isArray(usageEvaluation.levelSamples) ? usageEvaluation.levelSamples : [];
    return (
      samples.find((s) => s.level === selectedSampleLevel) ||
      samples[0] ||
      null
    );
  }, [usageEvaluation, selectedSampleLevel, aiLevel]);

  const activeSampleText = activeSampleObj?.answerEn || '';

  useEffect(() => {
    setRewriteSampleInput('');
    setRewriteSampleChecked(false);
    setSamplePronResult(null);
    setSamplePronError(null);
  }, [selectedSampleLevel, usageEvaluation]);

  const handleToggleSampleRepeatMic = async () => {
    if (!activeSampleText || !currentWord) return;
    setSamplePronError(null);
    if (!isRecordingSample) {
      try {
        const session = await startMicRecording((lvl) => setSampleMicLevel(lvl));
        setSampleRecorder(session);
        setIsRecordingSample(true);
      } catch (err) {
        setSamplePronError(err instanceof Error ? err.message : 'Không thể bật micro.');
      }
      return;
    }

    if (!sampleRecorder) return;
    setIsRecordingSample(false);
    setAnalyzingSamplePron(true);
    try {
      const { audioBase64, mimeType, transcript } = await sampleRecorder.stop();
      setSampleRecorder(null);
      const feedback = await apiPost<PronunciationFeedback>('/api/ai/pronunciation', {
        targetText: activeSampleText,
        targetIpa: '',
        audioBase64,
        mimeType,
        spokenTextFallback: transcript,
        level: activeSampleObj?.level || aiLevel,
      });
      setSamplePronResult(feedback);
      if (feedback.score >= 75) {
        toggleMastered(currentWord.id, true);
        void onRecordVocabSrs?.(
          { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
          'good',
          true,
        );
        playCompletionChime();
      }
    } catch (err) {
      setSamplePronError(err instanceof Error ? err.message : 'Không thể chấm phát âm câu mẫu.');
    } finally {
      setAnalyzingSamplePron(false);
    }
  };

  const sampleTargetTokens = useMemo(() => tokenizeWordsExact(activeSampleText), [activeSampleText]);
  const sampleTypedTokens = useMemo(() => tokenizeWordsExact(rewriteSampleInput), [rewriteSampleInput]);
  const isRewriteExactMatch = useMemo(() => {
    if (sampleTargetTokens.length === 0) return false;
    if (sampleTypedTokens.length !== sampleTargetTokens.length) return false;
    return sampleTargetTokens.every((t, i) => t === sampleTypedTokens[i]);
  }, [sampleTargetTokens, sampleTypedTokens]);

  const handleCheckSampleRewrite = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!rewriteSampleInput.trim()) return;
    setRewriteSampleChecked(true);
    if (isRewriteExactMatch && currentWord) {
      toggleMastered(currentWord.id, true);
      void onRecordVocabSrs?.(
        { wordId: currentWord.id, word: currentWord.word, topicId: currentWord.topicId },
        'good',
        true,
      );
      playCompletionChime();
    }
  };

  // Keyboard shortcuts for Flashcards
  useEffect(() => {
    if (!selectedTopicId || studyMode !== 'flashcard') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        setCardIndex((i) => (orderedDeck.length > 0 ? (i + 1) % orderedDeck.length : 0));
      } else if (e.key === 'ArrowLeft') {
        setCardIndex((i) =>
          orderedDeck.length > 0 ? (i - 1 + orderedDeck.length) % orderedDeck.length : 0,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTopicId, studyMode, orderedDeck.length]);

  const activeTopicMeta = VOCAB_TOPICS.find((t) => t.id === selectedTopicId);
  const siblingParts = useMemo(
    () =>
      activeTopicMeta
        ? VOCAB_TOPICS.filter((t) => t.parentTopicId === activeTopicMeta.parentTopicId)
        : [],
    [activeTopicMeta],
  );
  const activeWorkspaceTitle =
    selectedTopicId === 'saved-notebook'
      ? `Sổ tay từ đã lưu (${savedWords.length})`
      : selectedTopicId === '__filtered__'
        ? `Luyện tập theo bộ lọc (${searchedPool.length} từ)`
        : selectedTopicId === '__srs_due__'
          ? `Ôn tập SRS đến hạn hôm nay (${srsDueGlobalWords.length} từ)`
          : selectedTopicId === '__frequently_missed__'
            ? `Từ hay sai cần ôn gấp (${missedGlobalWords.length} từ)`
            : activeTopicMeta?.titleVi || 'Kho từ vựng';

  const masteredInActiveDeck = useMemo(
    () => activeDeck.filter((w) => isWordMastered(w.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeDeck, masteredMap, vocabSrsMap, todayKey],
  );
  const totalMastered = useMemo(
    () => ALL_VOCAB_WORDS.filter((w) => isWordMastered(w.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [masteredMap, vocabSrsMap, todayKey],
  );

  // Scoped SRS Analytics (used by Mode 4: srs_review)
  const scopedWordPool = useMemo(
    () => (srsScope === 'deck' && activeDeck.length > 0 ? activeDeck : allSearchableItems),
    [srsScope, activeDeck, allSearchableItems],
  );

  const scopedMissedEntries = useMemo(
    () => sortFrequentlyMissedWords(scopedWordPool, vocabSrsMap, todayKey),
    [scopedWordPool, vocabSrsMap, todayKey],
  );

  const scopedSrsSummary = useMemo(() => {
    let dueCount = 0;
    let totalCorrect = 0;
    let totalWrong = 0;
    let weakCount = 0;
    let masteredSrsCount = 0;
    const dueWords: Array<{ word: VocabWordItem; record: VocabSrsRecord }> = [];

    for (const w of scopedWordPool) {
      const rec = vocabSrsMap[w.id];
      if (!rec) continue;
      totalCorrect += rec.correctCount;
      totalWrong += rec.wrongCount;
      const analytics = getVocabWordAnalytics(rec, todayKey);
      if (analytics.isFrequentlyMissed) weakCount += 1;
      if (analytics.status === 'mastered') masteredSrsCount += 1;
      if (analytics.isDue) {
        dueCount += 1;
        dueWords.push({ word: w, record: rec });
      }
    }

    dueWords.sort((a, b) => a.record.nextReviewDate.localeCompare(b.record.nextReviewDate));
    const totalAttempts = totalCorrect + totalWrong;
    const accuracyPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 100;

    return {
      dueCount,
      weakCount,
      totalCorrect,
      totalWrong,
      totalAttempts,
      accuracyPct,
      masteredSrsCount,
      dueWords,
    };
  }, [scopedWordPool, vocabSrsMap, todayKey]);

  // Priority preload: current word, example, collocations, and next upcoming cards/questions
  useEffect(() => {
    if (!selectedTopicId) return;
    const controller = new AbortController();
    const priorityTexts: string[] = [];

    if (studyMode === 'flashcard' && orderedDeck.length > 0) {
      if (currentWord) {
        priorityTexts.push(currentWord.word, currentWord.exampleEn, ...(currentWord.collocations || []).slice(0, 3));
      }
      for (let offset = 1; offset <= 5; offset += 1) {
        const nextItem = orderedDeck[(cardIndex + offset) % orderedDeck.length];
        if (!nextItem) continue;
        priorityTexts.push(nextItem.word);
        if (offset <= 2) {
          priorityTexts.push(nextItem.exampleEn);
        }
      }
    } else if (studyMode === 'quiz_cloze' && quizSession.length > 0) {
      if (currentQuiz) {
        priorityTexts.push(currentQuiz.wordItem.word, currentQuiz.wordItem.exampleEn);
      }
      for (let offset = 1; offset <= 6; offset += 1) {
        const q = quizSession[quizIdx + offset];
        if (q) priorityTexts.push(q.wordItem.word);
      }
    } else if (studyMode === 'ai_usage' && currentWord) {
      priorityTexts.push(currentWord.word, currentWord.exampleEn);
      if (aiQuestion?.questionEn) priorityTexts.push(aiQuestion.questionEn);
      if (usageEvaluation?.correctedEn) priorityTexts.push(usageEvaluation.correctedEn);
      if (activeSampleText) priorityTexts.push(activeSampleText);
    } else if (studyMode === 'srs_review') {
      for (const entry of scopedMissedEntries.slice(0, 8)) {
        priorityTexts.push(entry.word.word);
      }
      for (const d of scopedSrsSummary.dueWords.slice(0, 8)) {
        priorityTexts.push(d.word.word);
      }
    }

    if (priorityTexts.length > 0) {
      void prefetchTtsClips(priorityTexts, {
        accent: voiceAccent,
        gender: voiceGender,
        expressive: false,
        allowAi: false,
        batchSize: 10,
        signal: controller.signal,
      });
    }

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedTopicId,
    studyMode,
    cardIndex,
    quizIdx,
    quizSession.length,
    currentWord?.id,
    aiQuestion?.questionEn,
    usageEvaluation?.correctedEn,
    activeSampleText,
    voiceAccent,
    voiceGender,
  ]);

  // Background deck warm-up: quietly pre-fetch all words in the active 30-word deck via fast studio dictionary MP3s
  useEffect(() => {
    if (!selectedTopicId || orderedDeck.length === 0) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const allDeckWords = orderedDeck.slice(0, 60).map((w) => w.word);
      void prefetchTtsClips(allDeckWords, {
        accent: voiceAccent,
        gender: voiceGender,
        expressive: false,
        allowAi: false,
        batchSize: 10,
        signal: controller.signal,
      });
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [selectedTopicId, orderedDeck, voiceAccent, voiceGender]);

  // Helper to jump from SRS Missed List straight to Flashcard/AI for a specific word
  const jumpToWordPractice = (wordItem: VocabWordItem, mode: VocabStudyMode) => {
    setSelectedSubtopic('all');
    if (wordItem.topicId && VOCAB_TOPICS.some((t) => t.id === wordItem.topicId)) {
      setSelectedTopicId(wordItem.topicId);
      const partWords = ALL_VOCAB_WORDS.filter((w) => w.topicId === wordItem.topicId);
      const foundIdx = partWords.findIndex((w) => w.id === wordItem.id);
      if (foundIdx >= 0) {
        setTimeout(() => setCardIndex(foundIdx), 0);
      }
    } else {
      const idxInDeck = orderedDeck.findIndex((w) => w.id === wordItem.id);
      if (idxInDeck >= 0) {
        setCardIndex(idxInDeck);
      }
    }
    setStudyMode(mode);
  };

  // =========================================================================
  // RENDER: Topic Library Directory View (when no topic is selected)
  // =========================================================================
  if (!selectedTopicId) {
    return (
      <div className="space-y-6">
        {/* Header Bar */}
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                Bộ 600 Từ Vựng Cần Thiết TOEIC &amp; Từ Vựng Thực Tế ({ALL_VOCAB_WORDS.length} từ · 36 phần × 30 từ) · {totalMastered}/{ALL_VOCAB_WORDS.length} đã thuộc
              </div>
              <h1 className="text-2xl font-bold text-[#243658] dark:text-slate-50 mt-0.5">
                Học Từ Vựng Theo Chủ Đề · 30 Từ / Phần
              </h1>
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 mt-1">
                1. Flashcard &amp; Phát âm (học từ mới) → 2. Kiểm tra đủ các từ (Trắc nghiệm &amp; Gõ từ Việt ↔ Anh) → 3. Dùng từ trả lời AI → 4. SRS &amp; Từ hay sai
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenDictionaryDrawer}
                className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                Tra từ điển &amp; Sổ tay ({savedWords.length})
              </button>
              {searchedPool.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubtopic('all');
                    setSelectedTopicId('__filtered__');
                    setStudyMode('flashcard');
                  }}
                  className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Luyện nhanh ({searchedPool.length} từ)
                </button>
              )}
            </div>
          </div>

          {/* SRS & Error Radar Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
            <div className="p-3.5 rounded-xl bg-sky-50/75 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                  Đến hạn ôn SRS hôm nay
                </div>
                <div className="text-lg font-bold text-[#243658] dark:text-slate-50 font-mono tabular-nums mt-0.5">
                  {srsDueGlobalWords.length} từ
                </div>
              </div>
              <button
                type="button"
                disabled={srsDueGlobalWords.length === 0}
                onClick={() => {
                  setSelectedSubtopic('all');
                  setSelectedTopicId('__srs_due__');
                  setStudyMode('flashcard');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                Ôn SRS ngay
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Từ hay sai cần đánh giá
                </div>
                <div className="text-lg font-bold text-[#243658] dark:text-slate-50 font-mono tabular-nums mt-0.5">
                  {missedGlobalEntries.length} từ
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSrsScope('all');
                    setSelectedSubtopic('all');
                    setSelectedTopicId(missedGlobalWords.length > 0 ? '__frequently_missed__' : VOCAB_TOPICS[0].id);
                    setStudyMode('srs_review');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Xem bảng lỗi
                </button>
                {missedGlobalWords.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubtopic('all');
                      setSelectedTopicId('__frequently_missed__');
                      setStudyMode('flashcard');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Luyện lại
                  </button>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                  Tiến độ thuộc &amp; nhớ vững
                </div>
                <div className="text-lg font-bold text-[#243658] dark:text-slate-50 font-mono tabular-nums mt-0.5">
                  {totalMastered}/{ALL_VOCAB_WORDS.length} từ
                </div>
              </div>
              <div className="text-right font-mono tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {Math.round((totalMastered / ALL_VOCAB_WORDS.length) * 100)}%
              </div>
            </div>
          </div>

          {/* Filter Row: Source + Level + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-fit">
              {(
                [
                  { id: 'all', label: `Tất cả (${ALL_VOCAB_WORDS.length})` },
                  { id: 'TOEIC 600', label: `Bộ 600 TOEIC (${TOEIC_VOCAB_WORDS.length})` },
                  { id: 'Thực tế', label: `Chủ đề thực tế (${PRACTICAL_VOCAB_WORDS.length})` },
                  { id: 'saved', label: `Đã lưu (${savedWords.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSourceFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    sourceFilter === tab.id
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
                <button
                  type="button"
                  onClick={() => setLevelFilter('all')}
                  className={`px-2 py-1 rounded text-xs font-medium cursor-pointer whitespace-nowrap ${
                    levelFilter === 'all'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Mọi cấp
                </button>
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`px-2 py-1 rounded text-xs font-mono font-medium cursor-pointer whitespace-nowrap ${
                      levelFilter === lvl
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[240px] flex-1 sm:flex-none">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm từ tiếng Anh, nghĩa Việt, bài TOEIC..."
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Saved Notebook Mode */}
        {sourceFilter === 'saved' ? (
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#243658] dark:text-slate-50">
                  Sổ tay từ vựng &amp; câu thoại mẫu ({savedWords.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Luyện lại toàn bộ từ vựng và câu thoại mẫu bạn đã lưu từ Bài học, AI Roleplay hoặc Kho từ vựng.
                </p>
              </div>
              {filteredSavedVocabItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubtopic('all');
                    setSelectedTopicId('saved-notebook');
                    setStudyMode('flashcard');
                  }}
                  className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Học bộ đã lọc ({filteredSavedVocabItems.length})
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {savedAsVocabItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all' as const, label: `Tất cả (${savedAsVocabItems.length})` },
                  { id: 'vocab' as const, label: `Từ vựng (${savedVocabOnlyCount})` },
                  { id: 'dialogue' as const, label: `Câu thoại mẫu (${savedDialogueItemsCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSavedNotebookFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      savedNotebookFilter === f.id
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {filteredSavedVocabItems.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {savedAsVocabItems.length === 0
                  ? 'Bạn chưa lưu mục nào vào Sổ tay. Hãy lưu từ vựng hoặc bấm "Lưu câu thoại" trong phần AI Roleplay!'
                  : 'Chưa có câu thoại mẫu nào được lưu. Hãy bấm "Lưu câu thoại" trong Hội thoại mẫu hoặc AI Roleplay.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredSavedVocabItems.map((item) => {
                  const isDialogue = isSavedDialoguePartOfSpeech(item.partOfSpeech);
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          {isDialogue && (
                            <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                              Câu thoại mẫu
                            </span>
                          )}
                          <div className="font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            {item.word}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakText(item.word)}
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 cursor-pointer shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {(item.ipa || item.partOfSpeech) && (
                        <div className="text-[11px] font-mono text-sky-700 dark:text-sky-300">
                          {item.ipa} {item.partOfSpeech ? `· ${item.partOfSpeech}` : ''}
                        </div>
                      )}
                      <div className="text-xs text-slate-700 dark:text-slate-200">{item.meaningVi}</div>
                      {isDialogue && item.exampleEn && item.exampleEn !== item.word && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Ngữ cảnh: {item.exampleEn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Grouped Parent Topic Cards — Each Topic Split into 2 Parts × 30 Words */}
            {groupedParentTopics.length === 0 ? (
              <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Không tìm thấy chủ đề hoặc từ vựng khớp bộ lọc "{searchQuery}".
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {groupedParentTopics.map((group) => {
                  const style = getCategoryBentoStyle(group.categoryStyleId);
                  const totalGroupCount = group.parts.reduce((sum, p) => sum + p.count, 0);
                  const totalGroupMastered = group.parts.reduce((sum, p) => sum + p.mastered, 0);
                  const totalGroupMissed = group.parts.reduce((sum, p) => sum + p.missedCount, 0);

                  return (
                    <div
                      key={group.parentTopicId}
                      className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs"
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-14 h-14 rounded-xl flex items-center justify-center p-2 shrink-0 border ${style.pastelBg} ${style.accentBorder}`}
                        >
                          <CategoryArtwork categoryId={group.categoryStyleId} className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold">
                            <span
                              className={
                                group.source === 'TOEIC 600'
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-emerald-700 dark:text-emerald-300'
                              }
                            >
                              {group.source}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              {totalGroupCount} từ · {group.parts.length} phần · {group.defaultLevel}
                            </span>
                            {totalGroupMissed > 0 && (
                              <>
                                <span aria-hidden="true" className="text-slate-400">·</span>
                                <span className="font-mono tabular-nums text-amber-700 dark:text-amber-300">
                                  {totalGroupMissed} từ hay sai
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base md:text-lg font-bold text-[#243658] dark:text-slate-50">
                            {group.parentTitleVi}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                            {group.descriptionVi}
                          </p>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-0.5">
                            Tổng tiến độ: {totalGroupMastered}/{totalGroupCount} từ
                          </div>
                        </div>
                      </div>

                      {/* 2 Clickable 30-Word Part Sub-Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/70">
                        {group.parts.map(({ topic, count, mastered, dueCount, missedCount }) => {
                          const pct = count > 0 ? Math.round((mastered / count) * 100) : 0;
                          return (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() => {
                                setSelectedSubtopic('all');
                                setSelectedTopicId(topic.id);
                                setStudyMode('flashcard');
                              }}
                              className="group/part text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/75 hover:bg-sky-50/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#243658] dark:hover:border-sky-400 transition-all cursor-pointer flex flex-col justify-between gap-2.5"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-mono font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                                    Phần {topic.partNumber} · {count} từ
                                  </span>
                                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover/part:text-[#243658] dark:group-hover/part:text-sky-300 group-hover/part:translate-x-0.5 transition-transform shrink-0" />
                                </div>
                                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                                  {topic.titleVi}
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                  <span>{mastered}/{count} ({pct}%)</span>
                                  {count > 0 && mastered >= count ? (
                                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold inline-flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                                      Đã hoàn thành
                                    </span>
                                  ) : mastered > 0 ? (
                                    <span className="text-amber-700 dark:text-amber-300 font-semibold inline-flex items-center gap-1">
                                      <Clock className="w-3 h-3 shrink-0" />
                                      Đang làm dở
                                    </span>
                                  ) : missedCount > 0 ? (
                                    <span className="text-amber-700 dark:text-amber-300 font-semibold">
                                      {missedCount} hay sai
                                    </span>
                                  ) : dueCount > 0 ? (
                                    <span className="text-sky-700 dark:text-sky-300 font-semibold">
                                      {dueCount} cần ôn
                                    </span>
                                  ) : null}
                                </div>
                                <div className="h-1.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-500 dark:bg-sky-400 transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick matching word preview when searching */}
            {searchQuery.trim() && searchedPool.length > 0 && (
              <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-[#243658] dark:text-slate-100">
                    Từ khớp tìm kiếm ({searchedPool.length})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubtopic('all');
                      setSelectedTopicId('__filtered__');
                      setStudyMode('flashcard');
                    }}
                    className="text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                  >
                    Luyện tập toàn bộ kết quả →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {searchedPool.slice(0, 9).map((w) => (
                    <div
                      key={w.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {w.word} <span className="font-mono text-[11px] font-normal text-sky-600 dark:text-sky-300">{w.ipa}</span>
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 truncate">{w.meaningVi}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{w.topicTitleVi}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakText(w.word)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER: Active Topic Workspace (4 Modes)
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* Top Workspace Header + Back + Part Switcher + Subtopic Filter + 4 Mode Switcher */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 md:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedTopicId(null)}
              className="mt-0.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Chọn chủ đề khác
            </button>

            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {activeDeck.length} từ đang học · {masteredInActiveDeck}/{activeDeck.length} đã thuộc
              </div>
              <h1 className="text-lg md:text-xl font-bold text-[#243658] dark:text-slate-50 truncate">
                {activeWorkspaceTitle}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* 1-click Part 1 / Part 2 Switcher (30 words each) */}
            {siblingParts.length > 1 && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                {siblingParts.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      setSelectedSubtopic('all');
                      setSelectedTopicId(part.id);
                    }}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      part.id === selectedTopicId
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Phần {part.partNumber} (30 từ)
                  </button>
                ))}
              </div>
            )}

            {/* Voice Preferences */}
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => {
                  const next: VoiceAccent = voiceAccent === 'US' ? 'UK' : 'US';
                  setVoiceAccent(next);
                  setVoicePreferences({ accent: next });
                }}
                className="px-2 py-1 rounded font-semibold text-sky-700 dark:text-sky-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {voiceAccent}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: VoiceGender = voiceGender === 'female' ? 'male' : 'female';
                  setVoiceGender(next);
                  setVoicePreferences({ gender: next });
                }}
                className="px-2 py-1 rounded font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {voiceGender === 'female' ? 'Nữ' : 'Nam'}
              </button>
              <button
                type="button"
                onClick={() => setPlaybackRate((r) => (r === 1.0 ? 0.75 : 1.0))}
                className="px-2 py-1 rounded font-mono text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                {playbackRate === 0.75 ? '0.75x' : '1.0x'}
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenDictionaryDrawer}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              Sổ tay ({savedWords.length})
            </button>
          </div>
        </div>

        {/* Subtopic Chips */}
        {subtopicsInTopic.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-700/70">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Bài học:
            </span>
            <button
              type="button"
              onClick={() => setSelectedSubtopic('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedSubtopic === 'all'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Tất cả ({topicWords.length})
            </button>
            {subtopicsInTopic.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubtopic(sub)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSubtopic === sub
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {/* 4 Learning Mode Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/70">
          <button
            type="button"
            onClick={() => setStudyMode('flashcard')}
            className={`px-4 py-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-3 ${
              studyMode === 'flashcard'
                ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">1. Flashcard &amp; Phát âm</div>
              <div className={`text-[11px] truncate ${studyMode === 'flashcard' ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}`}>
                Học từ mới · Hình ảnh · Chấm IPA
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStudyMode('quiz_cloze')}
            className={`px-4 py-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-3 ${
              studyMode === 'quiz_cloze'
                ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate tabular-nums">
                2. Kiểm tra ({activeDeck.length} từ)
              </div>
              <div className={`text-[11px] truncate ${studyMode === 'quiz_cloze' ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}`}>
                Trắc nghiệm &amp; Gõ từ Việt ↔ Anh
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStudyMode('ai_usage')}
            className={`px-4 py-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-3 ${
              studyMode === 'ai_usage'
                ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">3. Dùng từ trả lời AI</div>
              <div className={`text-[11px] truncate ${studyMode === 'ai_usage' ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}`}>
                Phản hồi AI · Câu mẫu A1–C1 · Nói/Nhập lại
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStudyMode('srs_review')}
            className={`px-4 py-2.5 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-3 ${
              studyMode === 'srs_review'
                ? 'bg-[#243658] dark:bg-sky-500 text-white dark:text-slate-950 border-[#243658] dark:border-sky-400 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">
                4. SRS &amp; Từ hay sai
                {missedGlobalEntries.length > 0 ? ` (${missedGlobalEntries.length})` : ''}
              </div>
              <div className={`text-[11px] truncate ${studyMode === 'srs_review' ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}`}>
                Spaced Repetition · Xếp hạng lỗi sai
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Empty Deck Fallback (always allow Mode 4 SRS & Error Analytics) */}
      {studyMode !== 'srs_review' && orderedDeck.length === 0 ? (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center space-y-3">
          <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {selectedTopicId === '__srs_due__'
              ? 'Tuyệt vời! Bạn đã hoàn thành toàn bộ thẻ SRS đến hạn hôm nay.'
              : 'Chưa có từ vựng trong bộ lọc này.'}
          </div>
          <button
            type="button"
            onClick={() => setSelectedTopicId(null)}
            className="px-4 py-2 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Quay lại danh sách chủ đề
          </button>
        </div>
      ) : (
        <>
          {/* =============================================================== */}
          {/* MODE 1: FLASHCARD & PRONUNCIATION                               */}
          {/* =============================================================== */}
          {studyMode === 'flashcard' && currentWord && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 Cols: Interactive Flip Card & Controls */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-7 shadow-xs space-y-5">
                  {/* Card Top Meta */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      Thẻ {cardIndex + 1}/{orderedDeck.length} · {currentWord.source} · {currentWord.level} · {currentWord.subtopicVi}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleMastered(currentWord.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer border ${
                          isWordMastered(currentWord.id)
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-600/50'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isWordMastered(currentWord.id) ? 'Đã thuộc' : 'Đánh dấu thuộc'}
                      </button>

                      <button
                        type="button"
                        disabled={savedWordSet.has(currentWord.word.toLowerCase())}
                        onClick={() =>
                          onSaveWord({
                            word: currentWord.word,
                            ipa: currentWord.ipa,
                            partOfSpeech: currentWord.partOfSpeech,
                            meaningVi: currentWord.meaningVi,
                            exampleEn: currentWord.exampleEn,
                            exampleVi: currentWord.exampleVi,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {savedWordSet.has(currentWord.word.toLowerCase()) ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            Đã lưu
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            Lưu sổ tay
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Flip Card Surface with Vocabulary Illustration */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setIsFlipped((f) => !f)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setIsFlipped((f) => !f);
                    }}
                    className={`min-h-[290px] rounded-2xl border-2 p-6 md:p-7 flex flex-col justify-between gap-5 transition-all cursor-pointer select-none ${
                      isFlipped
                        ? 'bg-[#F8FAFC] dark:bg-slate-900/90 border-sky-400 dark:border-sky-500/70'
                        : 'bg-gradient-to-br from-[#F4F8FF] to-white dark:from-slate-900 dark:to-slate-800/90 border-slate-200 dark:border-slate-700 hover:border-[#243658] dark:hover:border-sky-400'
                    }`}
                  >
                    {!isFlipped ? (
                      <div className="my-auto text-center space-y-3">
                        <div className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                          Mặt trước · Bấm thẻ hoặc phím Space để lật nghĩa
                        </div>
                        <div className="flex justify-center pt-1">
                          <VocabWordIllustration wordItem={currentWord} size="lg" />
                        </div>
                        <div className="text-3xl md:text-4xl font-bold text-[#243658] dark:text-slate-50 tracking-tight">
                          {currentWord.word}
                        </div>
                        <div className="text-sm font-mono text-sky-700 dark:text-sky-300">
                          {currentWord.ipa} · {currentWord.partOfSpeech}
                        </div>
                        <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakText(currentWord.word);
                            }}
                            className="px-3.5 py-2 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                            {isPlayingAudio ? 'Đang phát...' : 'Nghe phát âm từ'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakText(currentWord.exampleEn);
                            }}
                            className="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            Nghe câu ví dụ
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <VocabWordIllustration wordItem={currentWord} size="md" showCaption={false} />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                                {currentWord.word} · <span className="font-mono">{currentWord.ipa}</span> · {currentWord.partOfSpeech}
                              </div>
                              <div className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
                                {currentWord.meaningVi}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakText(currentWord.word);
                            }}
                            className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>

                        {currentWord.collocations.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              Cụm từ hay đi kèm (Collocations · bấm để nghe)
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {currentWord.collocations.map((col) => (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    speakText(col);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-xs font-mono text-sky-700 dark:text-sky-300 cursor-pointer"
                                >
                                  {col}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="p-3.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <ClickableTranscript
                              text={currentWord.exampleEn}
                              highlightPhrases={[currentWord.word]}
                              onWordClick={onLookupWord}
                              className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed"
                            />
                            <button
                              type="button"
                              onClick={() => speakText(currentWord.exampleEn)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {languageMode === 'bilingual' && (
                            <p className="text-xs text-slate-600 dark:text-slate-300">{currentWord.exampleVi}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SM-2 Spaced Repetition Rating Bar */}
                  {(() => {
                    const srsRec = vocabSrsMap[currentWord.id];
                    const analytics = getVocabWordAnalytics(srsRec, todayKey);
                    const nextLabels = previewNextIntervals(srsRec);
                    return (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                            <CalendarClock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                            Đánh giá trí nhớ Spaced Repetition (SRS)
                          </span>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {analytics.statusLabelVi}
                            {analytics.totalAttempts > 0
                              ? ` · Đúng ${analytics.correctCount} / Sai ${analytics.wrongCount}`
                              : ''}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <button
                            type="button"
                            onClick={() => handleRateSrs(currentWord, 'again', true)}
                            className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-700/60 text-left cursor-pointer transition-colors"
                          >
                            <div className="text-xs font-bold text-rose-800 dark:text-rose-200">Quên hẳn</div>
                            <div className="text-[11px] font-mono tabular-nums text-rose-600 dark:text-rose-300">
                              {nextLabels.again}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRateSrs(currentWord, 'hard', true)}
                            className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-700/60 text-left cursor-pointer transition-colors"
                          >
                            <div className="text-xs font-bold text-amber-800 dark:text-amber-200">Hơi khó</div>
                            <div className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-300">
                              {nextLabels.hard}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRateSrs(currentWord, 'good', true)}
                            className="px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-700/60 text-left cursor-pointer transition-colors"
                          >
                            <div className="text-xs font-bold text-sky-800 dark:text-sky-200">Nhớ tốt</div>
                            <div className="text-[11px] font-mono tabular-nums text-sky-700 dark:text-sky-300">
                              {nextLabels.good}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRateSrs(currentWord, 'easy', true)}
                            className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 text-left cursor-pointer transition-colors"
                          >
                            <div className="text-xs font-bold text-emerald-800 dark:text-emerald-200">Rất dễ</div>
                            <div className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                              {nextLabels.easy}
                            </div>
                          </button>
                        </div>

                        {srsToastVi && (
                          <div className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                            {srsToastVi}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Navigation Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCardIndex((i) => (i - 1 + orderedDeck.length) % orderedDeck.length)
                        }
                        className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Thẻ trước
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardIndex((i) => (i + 1) % orderedDeck.length)}
                        className="px-4 py-2 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        Thẻ tiếp theo
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsFlipped((f) => !f)}
                        className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {isFlipped ? 'Xem mặt trước' : 'Lật xem nghĩa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShuffledOrderIds(shuffleArray(activeDeck.map((w) => w.id)));
                          setCardIndex(0);
                          setIsFlipped(false);
                        }}
                        className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Trộn thẻ
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Integrated Pronunciation Studio for Current Word / Example */}
              <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
                <div>
                  <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                    Luyện phát âm &amp; Chấm IPA từng âm tiết
                  </div>
                  <h2 className="text-lg font-bold text-[#243658] dark:text-slate-50 mt-0.5">
                    Nói theo từ hoặc câu ví dụ
                  </h2>
                </div>

                {/* Toggle Word vs Example */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPronTarget('word');
                      setCardPronResult(null);
                    }}
                    className={`flex-1 py-1.5 rounded-md font-medium cursor-pointer ${
                      pronTarget === 'word'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Đọc từ "{currentWord.word}"
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPronTarget('example');
                      setCardPronResult(null);
                    }}
                    className={`flex-1 py-1.5 rounded-md font-medium cursor-pointer ${
                      pronTarget === 'example'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Đọc cả câu ví dụ
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {pronTarget === 'word' ? currentWord.word : currentWord.exampleEn}
                  </div>
                  {pronTarget === 'word' && (
                    <div className="text-xs font-mono text-sky-700 dark:text-sky-300">{currentWord.ipa}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        speakText(pronTarget === 'word' ? currentWord.word : currentWord.exampleEn)
                      }
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      Nghe mẫu
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleCardRecord}
                      disabled={analyzingCardPron}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                        isRecordingCard
                          ? 'bg-rose-500 hover:bg-rose-400 text-white'
                          : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                      }`}
                    >
                      {isRecordingCard ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {isRecordingCard ? 'Dừng & Chấm' : analyzingCardPron ? 'Đang chấm...' : 'Bấm nói kiểm tra'}
                    </button>
                  </div>
                </div>

                {isRecordingCard && <WaveformMeter active={isRecordingCard} level={cardMicLevel} />}

                {cardPronError && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{cardPronError}</span>
                  </div>
                )}

                {cardPronResult ? (
                  <PronunciationResultPanel
                    feedback={cardPronResult}
                    onPlaySample={() =>
                      speakText(pronTarget === 'word' ? currentWord.word : currentWord.exampleEn)
                    }
                    onWordLookup={(word) => onLookupWord(word, currentWord.exampleEn)}
                    compact
                  />
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Bấm <strong>Bấm nói kiểm tra</strong>, phát âm rõ ràng rồi bấm dừng. AI sẽ chấm điểm IPA từng từ và tự động đánh dấu "Đã thuộc" khi đạt từ 80 điểm trở lên.
                  </div>
                )}

                {/* Quick jump strip: Step 2 Full-Deck Test + Step 3 AI Usage */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700/70 space-y-2">
                  <button
                    type="button"
                    onClick={() => setStudyMode('quiz_cloze')}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Học xong thẻ? Kiểm tra hết {activeDeck.length} từ ngay →
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudyMode('ai_usage')}
                    className="w-full px-3.5 py-2 rounded-lg bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 border border-sky-200 dark:border-sky-500/40 text-xs font-semibold text-sky-800 dark:text-sky-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Dùng từ "{currentWord.word}" trả lời câu hỏi AI →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODE 2: KIỂM TRA TOÀN BỘ TỪ (TRẮC NGHIỆM & GÕ TỪ VIỆT ↔ ANH)   */}
          {/* =============================================================== */}
          {studyMode === 'quiz_cloze' && (
            <div className="max-w-3xl mx-auto bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-7 shadow-xs space-y-5">
              {/* Top Controls: 2 Test Formats + Direction + Live Progress */}
              <div className="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-700/70">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {/* 2 Hình thức kiểm tra */}
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                    <button
                      type="button"
                      onClick={() => setQuizFormat('mcq')}
                      className={`px-3.5 py-1.5 rounded-md font-medium cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                        quizFormat === 'mcq'
                          ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      1. Trắc nghiệm
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizFormat('typing')}
                      className={`px-3.5 py-1.5 rounded-md font-medium cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                        quizFormat === 'typing'
                          ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      2. Gõ từ (Việt ↔ Anh)
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      Đúng: {quizCorrectCount}/{quizAnsweredCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => startNewQuiz(quizFormat, quizDirection)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 font-sans font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Làm lại ({activeDeck.length} từ)
                    </button>
                  </div>
                </div>

                {/* Direction selector + full-deck bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px]">
                    {(
                      [
                        { id: 'both', label: 'Hai chiều (Việt ↔ Anh)' },
                        { id: 'vi_to_en', label: 'Việt → Anh' },
                        { id: 'en_to_vi', label: 'Anh → Việt' },
                      ] as const
                    ).map((dir) => (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() => setQuizDirection(dir.id)}
                        className={`px-2.5 py-1 rounded font-medium cursor-pointer whitespace-nowrap ${
                          quizDirection === dir.id
                            ? 'bg-white dark:bg-slate-800 text-[#243658] dark:text-sky-300 font-semibold shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {dir.label}
                      </button>
                    ))}
                  </div>

                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Đang kiểm tra đủ {quizSession.length} từ trong thẻ này
                  </span>
                </div>

                {quizSession.length > 0 && (
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#243658] dark:bg-sky-400 transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((Math.min(quizIdx, quizSession.length) / quizSession.length) * 100))}%`,
                      }}
                    />
                  </div>
                )}
              </div>

              {quizSession.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  Không đủ dữ liệu để tạo bài kiểm tra.
                </div>
              ) : quizIdx >= quizSession.length ? (
                <div className="py-6 space-y-6">
                  <div className="text-center space-y-3">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-xl font-bold text-[#243658] dark:text-slate-50">
                        Hoàn thành kiểm tra toàn bộ {quizSession.length} từ!
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                        Kết quả: {quizCorrectCount}/{quizSession.length} từ đúng (
                        {Math.round((quizCorrectCount / quizSession.length) * 100)}%)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      {quizWrongItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => startNewQuiz(quizFormat, quizDirection, quizWrongItems)}
                          className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Flame className="w-4 h-4" />
                          Kiểm tra lại {quizWrongItems.length} từ vừa sai
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startNewQuiz(quizFormat, quizDirection)}
                        className="px-4 py-2.5 rounded-xl bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Kiểm tra lại đủ {activeDeck.length} từ
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuizFormat(quizFormat === 'mcq' ? 'typing' : 'mcq')}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                      >
                        {quizFormat === 'mcq' ? 'Chuyển sang Gõ từ →' : 'Chuyển sang Trắc nghiệm →'}
                      </button>
                    </div>
                  </div>

                  {quizWrongItems.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                        Các từ bạn cần xem lại ({quizWrongItems.length} từ — đã tự động lưu vào mục SRS &amp; Từ hay sai):
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {quizWrongItems.map((w) => (
                          <div
                            key={w.id}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <VocabWordIllustration wordItem={w} size="sm" showCaption={false} />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                  {w.word} <span className="text-[11px] font-mono font-normal text-sky-700 dark:text-sky-300">{w.ipa}</span>
                                </div>
                                <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                                  {w.meaningVi}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakText(w.word)}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                currentQuiz && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>
                        Câu {quizIdx + 1}/{quizSession.length} · {currentQuiz.promptLabelVi}
                      </span>
                      <span>{currentQuiz.wordItem.level}</span>
                    </div>

                    {/* Prompt Box with Vocabulary Illustration */}
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 flex items-start gap-4">
                      <VocabWordIllustration
                        wordItem={currentQuiz.wordItem}
                        size="sm"
                        showCaption={false}
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="text-xl md:text-2xl font-bold text-[#243658] dark:text-slate-50 leading-snug">
                            {currentQuiz.promptTitle}
                          </div>
                          {(currentQuiz.kind === 'mcq_en_vi' ||
                            currentQuiz.kind === 'type_en_vi' ||
                            quizChecked) && (
                            <button
                              type="button"
                              onClick={() => speakText(currentQuiz.wordItem.word)}
                              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                              title="Nghe phát âm tiếng Anh"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {currentQuiz.promptHint && (
                          <div className="text-xs font-mono text-sky-700 dark:text-sky-300">
                            {currentQuiz.promptHint}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* FORMAT 1: TRẮC NGHIỆM (MCQ) */}
                    {(currentQuiz.kind === 'mcq_en_vi' || currentQuiz.kind === 'mcq_vi_en') &&
                      currentQuiz.choices && (
                        <div className="grid grid-cols-1 gap-2.5">
                          {currentQuiz.choices.map((choice, cIdx) => {
                            const isSelected = selectedChoice === cIdx;
                            const isCorrectOption = cIdx === currentQuiz.correctIndex;
                            let btnStyle =
                              'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-sky-400';
                            if (quizChecked) {
                              if (isCorrectOption) {
                                btnStyle =
                                  'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-900 dark:text-emerald-100 font-semibold';
                              } else if (isSelected) {
                                btnStyle =
                                  'bg-rose-50 dark:bg-rose-500/20 border-rose-500 text-rose-900 dark:text-rose-100';
                              } else {
                                btnStyle =
                                  'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500';
                              }
                            }
                            return (
                              <button
                                key={`${cIdx}-${choice}`}
                                type="button"
                                disabled={quizChecked}
                                onClick={() => handleSelectMcqChoice(cIdx)}
                                className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
                              >
                                <span>
                                  <span className="font-mono text-xs font-bold mr-2.5 opacity-70">
                                    {cIdx + 1}.
                                  </span>
                                  {choice}
                                </span>
                                {quizChecked && isCorrectOption && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                                {quizChecked && isSelected && !isCorrectOption && (
                                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                    {/* FORMAT 2: GÕ TỪ (VIỆT → ANH & ANH → VIỆT) */}
                    {(currentQuiz.kind === 'type_vi_en' || currentQuiz.kind === 'type_en_vi') && (
                      <form onSubmit={handleCheckTyping} className="space-y-3">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            key={currentQuiz.id}
                            type="text"
                            autoFocus
                            value={typingInput}
                            onChange={(e) => setTypingInput(e.target.value)}
                            readOnly={quizChecked}
                            placeholder={
                              currentQuiz.kind === 'type_vi_en'
                                ? 'Gõ từ tiếng Anh tương ứng rồi nhấn Enter...'
                                : 'Gõ nghĩa tiếng Việt (ví dụ: hợp đồng) rồi nhấn Enter...'
                            }
                            className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                          />
                          {!quizChecked ? (
                            <button
                              type="submit"
                              disabled={!typingInput.trim()}
                              className="px-5 py-2.5 rounded-xl bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              Kiểm tra (Enter)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleNextQuizQuestion}
                              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              {quizIdx + 1 < quizSession.length ? 'Câu tiếp theo (Enter)' : 'Xem tổng kết (Enter)'}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {!quizChecked && (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setShowTypingHint((v) => !v)}
                                className="text-sky-700 dark:text-sky-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                {showTypingHint ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                {showTypingHint ? 'Ẩn gợi ý' : 'Gợi ý chữ cái đầu'}
                              </button>
                              {showTypingHint && (
                                <span className="font-mono text-amber-700 dark:text-amber-300">
                                  {currentQuiz.kind === 'type_vi_en'
                                    ? `Bắt đầu bằng "${currentQuiz.wordItem.word.slice(0, 2)}..." (${currentQuiz.wordItem.word.length} ký tự)`
                                    : `Gợi ý nghĩa: "${currentQuiz.wordItem.meaningVi.split(/[,;/]/)[0].trim().slice(0, 4)}..."`}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={handleSkipQuizQuestion}
                              className="text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 underline cursor-pointer"
                            >
                              Quên từ · Xem đáp án
                            </button>
                          </div>
                        )}
                      </form>
                    )}

                    {/* Post-check Feedback & Advance */}
                    {quizChecked && (
                      <div
                        className={`p-4 rounded-xl border space-y-2 ${
                          quizWasCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-600/50 text-emerald-900 dark:text-emerald-100'
                            : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-600/50 text-rose-900 dark:text-rose-100'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold">
                            {quizWasCorrect
                              ? 'Chính xác!'
                              : `Chưa đúng — Đáp án chuẩn: "${currentQuiz.standardAnswerDisplay}"`}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakText(currentQuiz.wordItem.exampleEn)}
                            className="text-xs font-semibold inline-flex items-center gap-1 underline cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            Nghe câu ví dụ
                          </button>
                        </div>
                        <p className="text-xs leading-relaxed">{currentQuiz.explanationVi}</p>
                        {(currentQuiz.kind === 'mcq_en_vi' || currentQuiz.kind === 'mcq_vi_en') && (
                          <div className="pt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={handleNextQuizQuestion}
                              className="px-4 py-2 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {quizIdx + 1 < quizSession.length ? 'Câu tiếp theo (Enter)' : 'Xem tổng kết (Enter)'}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* MODE 3: DÙNG TỪ TRẢ LỜI AI -> PHẢN HỒI + CÂU MẪU A1-C1 -> NÓI/NHẬP LẠI */}
          {/* =============================================================== */}
          {studyMode === 'ai_usage' && currentWord && (
            <div className="space-y-5">
              {/* Target Word & Level Selector Strip */}
              <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 md:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <VocabWordIllustration wordItem={currentWord} size="sm" showCaption={false} />
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                      Từ mục tiêu đang luyện ({cardIndex + 1}/{orderedDeck.length})
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="text-xl font-bold text-[#243658] dark:text-slate-50">
                        {currentWord.word}
                      </span>
                      <span className="text-xs font-mono text-sky-700 dark:text-sky-300">
                        {currentWord.ipa} · {currentWord.partOfSpeech}
                      </span>
                      <span className="text-sm text-slate-600 dark:text-slate-300">
                        — {currentWord.meaningVi}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                    {LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          setAiLevel(lvl);
                          loadAiQuestionForWord(currentWord, lvl);
                        }}
                        className={`px-2.5 py-1 rounded font-mono font-medium cursor-pointer ${
                          aiLevel === lvl
                            ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCardIndex((i) => (i - 1 + orderedDeck.length) % orderedDeck.length)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Từ trước
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardIndex((i) => (i + 1) % orderedDeck.length)}
                    className="px-3 py-1.5 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Đổi từ tiếp theo →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 6 Cols: Step 1 (AI Question) + Step 2 (Speak or Type Answer using Target Word) */}
                <div className="lg:col-span-6 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                        Bước 1 · Câu hỏi tình huống từ AI (Cấp độ {aiLevel})
                      </div>
                      <h2 className="text-base font-bold text-[#243658] dark:text-slate-50 mt-0.5">
                        Dùng từ "{currentWord.word}" để trả lời câu hỏi sau
                      </h2>
                    </div>

                    <button
                      type="button"
                      disabled={loadingAiQuestion}
                      onClick={() => loadAiQuestionForWord(currentWord, aiLevel)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingAiQuestion ? 'animate-spin' : ''}`} />
                      Câu hỏi khác
                    </button>
                  </div>

                  {loadingAiQuestion ? (
                    <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-11/12 animate-pulse" />
                      <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-3/4 animate-pulse" />
                      <div className="h-3.5 bg-slate-200/70 dark:bg-slate-700/40 rounded w-1/2 animate-pulse" />
                    </div>
                  ) : aiQuestionError ? (
                    <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                      <div>{aiQuestionError}</div>
                      <button
                        type="button"
                        onClick={() => loadAiQuestionForWord(currentWord, aiLevel)}
                        className="px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-500/20 font-semibold cursor-pointer"
                      >
                        Thử lại
                      </button>
                    </div>
                  ) : (
                    aiQuestion && (
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <ClickableTranscript
                            text={aiQuestion.questionEn}
                            onWordClick={onLookupWord}
                            className="text-base md:text-lg font-semibold text-slate-900 dark:text-slate-50 leading-relaxed"
                          />
                          <button
                            type="button"
                            onClick={() => speakText(aiQuestion.questionEn)}
                            className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                            title="Nghe câu hỏi AI"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>

                        {(languageMode === 'bilingual' || showQuestionVi) && (
                          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {aiQuestion.questionVi}
                          </div>
                        )}

                        {languageMode === 'english_only' && (
                          <button
                            type="button"
                            onClick={() => setShowQuestionVi((v) => !v)}
                            className="text-xs text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                          >
                            {showQuestionVi ? 'Ẩn nghĩa Việt' : 'Xem nhanh nghĩa Việt'}
                          </button>
                        )}

                        <div className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 rounded-lg p-2.5">
                          Mẹo dùng từ: {aiQuestion.usageHintVi}
                        </div>

                        {aiQuestion.starterPhrases.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              Gợi ý mở đầu câu (bấm để chèn nhanh):
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {aiQuestion.starterPhrases.map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() =>
                                    setUserUsageAnswer((prev) =>
                                      prev.trim() ? `${prev.trim()} ${st}` : `${st} `,
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:border-sky-400 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
                                >
                                  + {st}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  )}

                  {/* Step 2: Answer Form (Type OR Mic) */}
                  <form onSubmit={handleEvaluateUsageText} className="space-y-3">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                      Bước 2 · Câu trả lời của bạn (hãy lồng từ "{currentWord.word}" vào câu)
                    </label>
                    <textarea
                      rows={3}
                      value={userUsageAnswer}
                      onChange={(e) => setUserUsageAnswer(e.target.value)}
                      placeholder={`Ví dụ: Nhập câu trả lời có dùng "${currentWord.word}" hoặc bấm Micro để nói trực tiếp...`}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                    />

                    {isRecordingUsage && <WaveformMeter active={isRecordingUsage} level={usageMicLevel} />}

                    {usageEvalError && (
                      <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300">
                        {usageEvalError}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={evaluatingUsage || !userUsageAnswer.trim() || !aiQuestion}
                        className="px-4 py-2.5 rounded-xl bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {evaluatingUsage ? 'AI đang chấm & tạo câu mẫu...' : 'Gửi AI phản hồi & xem câu mẫu'}
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleUsageMic}
                        disabled={evaluatingUsage || !aiQuestion}
                        className={`px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                          isRecordingUsage
                            ? 'bg-rose-500 hover:bg-rose-400 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {isRecordingUsage ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />}
                        {isRecordingUsage ? 'Dừng nói & Gửi AI' : 'Trả lời bằng giọng nói'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Right 6 Cols: Step 3 (AI Feedback + A1-C1 Sample Answers) + Step 4 (Repeat or Rewrite) */}
                <div className="lg:col-span-6 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-5">
                  <div>
                    <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                      Bước 3 &amp; 4 · Phản hồi AI · Câu mẫu từng cấp độ (A1–C1) · Nói hoặc Nhập lại
                    </div>
                    <h2 className="text-base font-bold text-[#243658] dark:text-slate-50 mt-0.5">
                      Nhận xét cách dùng từ &amp; Luyện theo câu mẫu chuẩn
                    </h2>
                  </div>

                  {!usageEvaluation ? (
                    <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 leading-relaxed space-y-2">
                      <p>
                        Sau khi bạn nhập hoặc nói câu trả lời dùng từ <strong>"{currentWord.word}"</strong>, AI sẽ:
                      </p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>Chấm điểm ngữ pháp và độ tự nhiên khi lồng ghép từ vào câu hỏi.</li>
                        <li>Chỉnh sửa câu của chính bạn thành câu tiếng Anh tự nhiên.</li>
                        <li>Đưa ra <strong>5 câu mẫu theo từng cấp độ A1, A2, B1, B2, C1</strong> cho câu hỏi đó.</li>
                        <li>Cho phép bạn chọn bất kỳ câu mẫu nào để <strong>Nói lại chấm phát âm</strong> hoặc <strong>Nhập lại cho chuẩn</strong>.</li>
                      </ul>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {/* Feedback Summary */}
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#243658] dark:text-sky-300 font-mono tabular-nums">
                            Điểm: {usageEvaluation.score}/100
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              usageEvaluation.usedTargetWord
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {usageEvaluation.usedTargetWord
                              ? `Đã dùng trúng từ "${currentWord.word}"`
                              : `Chưa dùng rõ từ "${currentWord.word}" trong câu`}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          {usageEvaluation.feedbackVi}
                        </p>

                        {usageEvaluation.correctedEn && (
                          <div className="p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                Câu của bạn được sửa tự nhiên:
                              </div>
                              <div className="text-sm font-medium text-slate-900 dark:text-slate-50">
                                {usageEvaluation.correctedEn}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakText(usageEvaluation.correctedEn)}
                              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Level Selector for Sample Answers (A1 - C1 + Corrected) */}
                      <div className="space-y-3">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Chọn câu mẫu theo cấp độ để nghe và luyện lại:
                        </div>

                        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl">
                          {(Array.isArray(usageEvaluation.levelSamples) ? usageEvaluation.levelSamples : []).map((sample, sIdx) => (
                            <button
                              key={`${sIdx}-${sample.level}`}
                              type="button"
                              onClick={() => setSelectedSampleLevel(sample.level)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold cursor-pointer transition-colors ${
                                selectedSampleLevel === sample.level
                                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              Mẫu {sample.level}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setSelectedSampleLevel('corrected')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                              selectedSampleLevel === 'corrected'
                                ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            Câu đã sửa
                          </button>
                        </div>

                        {activeSampleObj && (
                          <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-700/50 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <ClickableTranscript
                                text={activeSampleObj.answerEn}
                                highlightPhrases={[currentWord.word]}
                                onWordClick={onLookupWord}
                                className="text-sm md:text-base font-semibold text-slate-900 dark:text-slate-50 leading-relaxed"
                              />
                              <button
                                type="button"
                                onClick={() => speakText(activeSampleObj.answerEn)}
                                className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 shrink-0 cursor-pointer"
                                title="Nghe câu mẫu"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {activeSampleObj.answerVi}
                            </p>
                            <div className="text-[11px] text-sky-800 dark:text-sky-300 font-medium">
                              Điểm nhấn: {activeSampleObj.focusNoteVi}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Step 4: Nói lại hoặc Nhập lại cho đúng theo câu mẫu */}
                      {activeSampleObj && (
                        <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 space-y-3">
                          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-fit">
                            <button
                              type="button"
                              onClick={() => setSamplePracticeTab('speak')}
                              className={`px-3 py-1.5 rounded-md font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                                samplePracticeTab === 'speak'
                                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                                  : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <Mic className="w-3.5 h-3.5" />
                              Nói lại theo câu mẫu
                            </button>
                            <button
                              type="button"
                              onClick={() => setSamplePracticeTab('rewrite')}
                              className={`px-3 py-1.5 rounded-md font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                                samplePracticeTab === 'rewrite'
                                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                                  : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <PenLine className="w-3.5 h-3.5" />
                              Nhập lại cho đúng
                            </button>
                          </div>

                          {samplePracticeTab === 'speak' ? (
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => speakText(activeSampleText)}
                                  className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                  Nghe lại mẫu
                                </button>
                                <button
                                  type="button"
                                  onClick={handleToggleSampleRepeatMic}
                                  disabled={analyzingSamplePron}
                                  className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                                    isRecordingSample
                                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                                      : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                                  }`}
                                >
                                  {isRecordingSample ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                                  {isRecordingSample
                                    ? 'Dừng & Chấm nói lại'
                                    : analyzingSamplePron
                                      ? 'Đang chấm...'
                                      : 'Bấm nói lại câu mẫu'}
                                </button>
                              </div>

                              {isRecordingSample && (
                                <WaveformMeter active={isRecordingSample} level={sampleMicLevel} />
                              )}

                              {samplePronError && (
                                <div className="text-xs text-rose-600 dark:text-rose-300">
                                  {samplePronError}
                                </div>
                              )}

                              {samplePronResult && (
                                <PronunciationResultPanel
                                  feedback={samplePronResult}
                                  onPlaySample={() => speakText(activeSampleText)}
                                  onWordLookup={(word) => onLookupWord(word, activeSampleText)}
                                  compact
                                />
                              )}
                            </div>
                          ) : (
                            <form onSubmit={handleCheckSampleRewrite} className="space-y-3">
                              {/* Live Word Match Visualizer */}
                              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 flex flex-wrap gap-1.5 text-xs">
                                {sampleTargetTokens.map((tok, idx) => {
                                  const typedTok = sampleTypedTokens[idx];
                                  let cls =
                                    'text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700';
                                  if (typedTok !== undefined) {
                                    cls =
                                      typedTok === tok
                                        ? 'text-emerald-800 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-600/50 font-semibold'
                                        : 'text-rose-800 dark:text-rose-200 bg-rose-100 dark:bg-rose-500/20 border-rose-300 dark:border-rose-600/50';
                                  }
                                  return (
                                    <span key={`${tok}-${idx}`} className={`px-2 py-0.5 rounded border ${cls}`}>
                                      {tok}
                                    </span>
                                  );
                                })}
                              </div>

                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={rewriteSampleInput}
                                  onChange={(e) => {
                                    setRewriteSampleInput(e.target.value);
                                    setRewriteSampleChecked(false);
                                  }}
                                  placeholder="Nhập lại chính xác từng từ của câu mẫu bên trên..."
                                  className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
                                />
                                <button
                                  type="submit"
                                  disabled={!rewriteSampleInput.trim()}
                                  className="px-4 py-2 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                >
                                  Kiểm tra (Enter)
                                </button>
                              </div>

                              {rewriteSampleChecked && (
                                <div
                                  className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
                                    isRewriteExactMatch
                                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-600/50'
                                      : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-600/50'
                                  }`}
                                >
                                  {isRewriteExactMatch ? (
                                    <>
                                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                                      <span>Tuyệt vời! Bạn đã nhập lại chuẩn xác 100% câu mẫu và ghi nhớ từ "{currentWord.word}".</span>
                                    </>
                                  ) : (
                                    <>
                                      <AlertCircle className="w-4 h-4 shrink-0" />
                                      <span>Còn vài từ chưa khớp hoàn toàn (xem ô màu đỏ phía trên), chỉnh lại và bấm Kiểm tra nhé.</span>
                                    </>
                                  )}
                                </div>
                              )}
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {/* =============================================================== */}
          {/* MODE 4: SPACED REPETITION (SRS) & ĐÁNH GIÁ TỪ HAY SAI           */}
          {/* =============================================================== */}
          {studyMode === 'srs_review' && (
            <div className="space-y-6">
              {/* Top Controls + Summary KPIs */}
              <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Spaced Repetition (SM-2) &amp; Đánh giá lỗi sai theo từ
                    </div>
                    <h2 className="text-lg md:text-xl font-bold text-[#243658] dark:text-slate-50 mt-0.5">
                      Phân tích từ hay sai &amp; Lịch ôn tập tự động
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                      <button
                        type="button"
                        onClick={() => setSrsScope('deck')}
                        className={`px-3 py-1.5 rounded-md font-medium cursor-pointer whitespace-nowrap ${
                          srsScope === 'deck'
                            ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Trong bộ đang học ({activeDeck.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSrsScope('all')}
                        className={`px-3 py-1.5 rounded-md font-medium cursor-pointer whitespace-nowrap ${
                          srsScope === 'all'
                            ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Toàn bộ kho từ ({allSearchableItems.length})
                      </button>
                    </div>

                    {missedGlobalWords.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubtopic('all');
                            setSelectedTopicId('__frequently_missed__');
                            setStudyMode('flashcard');
                          }}
                          className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          Ôn Flashcard từ hay sai ({missedGlobalWords.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubtopic('all');
                            setSelectedTopicId('__frequently_missed__');
                            setStudyMode('quiz_cloze');
                          }}
                          className="px-3.5 py-2 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          Làm Quiz từ hay sai
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* 4 Typographic KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/70">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Đến hạn ôn hôm nay
                    </div>
                    <div className="text-2xl font-bold text-[#243658] dark:text-sky-300 font-mono tabular-nums mt-1">
                      {scopedSrsSummary.dueCount}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60">
                    <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      Từ cần chú ý / hay sai
                    </div>
                    <div className="text-2xl font-bold text-amber-700 dark:text-amber-200 font-mono tabular-nums mt-1">
                      {scopedMissedEntries.length}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Lượt trả lời Đúng / Sai
                    </div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                      {scopedSrsSummary.totalCorrect} / {scopedSrsSummary.totalWrong}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/60">
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Tỷ lệ chính xác SRS
                    </div>
                    <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-200 font-mono tabular-nums mt-1">
                      {scopedSrsSummary.totalAttempts > 0 ? `${scopedSrsSummary.accuracyPct}%` : '—'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 7 Cols: Ranked Frequently-Missed Words Table */}
                <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#243658] dark:text-slate-50">
                        Bảng đánh giá từ hay sai nhất ({scopedMissedEntries.length})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Hệ thống tự thống kê từ bạn chọn "Quên hẳn", làm sai Quiz/Điền từ hoặc chấm phát âm dưới 60 điểm.
                      </p>
                    </div>
                  </div>

                  {scopedMissedEntries.length === 0 ? (
                    <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                      <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
                      <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        Chưa có từ nào bị đánh dấu sai trong phạm vi này!
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Khi bạn học Flashcard (bấm nút "Quên hẳn"), làm Quiz/Điền từ hoặc dùng AI đặt câu, những từ hay nhầm sẽ tự động xếp hạng tại đây để bạn ôn đúng trọng tâm.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {scopedMissedEntries.map(({ word, record, analytics }, idx) => (
                        <div
                          key={word.id}
                          className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300 mt-1 shrink-0 tabular-nums">
                              #{idx + 1}
                            </span>
                            <VocabWordIllustration wordItem={word} size="sm" showCaption={false} />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-bold text-[#243658] dark:text-slate-50">
                                  {word.word}
                                </span>
                                <span className="text-xs font-mono text-sky-700 dark:text-sky-300">
                                  {word.ipa}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => speakText(word.word)}
                                  className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 cursor-pointer"
                                  title="Nghe phát âm"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="text-xs text-slate-700 dark:text-slate-200">
                                {word.meaningVi}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                <span className="text-rose-600 dark:text-rose-300 font-semibold">
                                  Sai {record.wrongCount}/{analytics.totalAttempts} lượt ({analytics.errorRatePct}% lỗi)
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className={analytics.isFrequentlyMissed ? 'text-amber-700 dark:text-amber-300 font-semibold' : ''}>
                                  {analytics.statusLabelVi}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{word.topicTitleVi}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => jumpToWordPractice(word, 'flashcard')}
                              className="px-3 py-1.5 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Ôn thẻ này
                            </button>
                            <button
                              type="button"
                              onClick={() => jumpToWordPractice(word, 'ai_usage')}
                              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap cursor-pointer"
                            >
                              Đặt câu AI
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: SRS Due Queue */}
                <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#243658] dark:text-slate-50">
                        Lịch ôn SRS đến hạn ({scopedSrsSummary.dueWords.length})
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Từ được lên lịch lặp lại theo đường cong quên Ebbinghaus.
                      </p>
                    </div>
                    {srsDueGlobalWords.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSubtopic('all');
                          setSelectedTopicId('__srs_due__');
                          setStudyMode('flashcard');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/40 text-xs font-semibold text-sky-800 dark:text-sky-200 whitespace-nowrap cursor-pointer"
                      >
                        Ôn toàn bộ →
                      </button>
                    )}
                  </div>

                  {scopedSrsSummary.dueWords.length === 0 ? (
                    <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Hiện chưa có từ nào đến hạn ôn SRS trong phạm vi này. Hãy dùng 4 nút đánh giá trí nhớ dưới thẻ Flashcard (Quên hẳn · Hơi khó · Nhớ tốt · Rất dễ) để hệ thống tự lập lịch ôn tập thông minh cho bạn.
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                      {scopedSrsSummary.dueWords.map(({ word, record }) => (
                        <div
                          key={word.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                {word.word}
                              </span>
                              <span className="text-[11px] font-mono text-sky-700 dark:text-sky-300">
                                {word.ipa}
                              </span>
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                              {word.meaningVi}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                              Hạn ôn: {record.nextReviewDate} · Chuỗi nhớ: {record.streak}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => speakText(word.word)}
                              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => jumpToWordPractice(word, 'flashcard')}
                              className="px-2.5 py-1.5 rounded-lg bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                            >
                              Ôn
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
