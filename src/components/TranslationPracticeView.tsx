import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Languages,
  Mic,
  PenLine,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
import { getCategoryBentoStyle } from '../data/mediaImages';
import { ALL_TRANSLATION_EXERCISES, TRANSLATION_LEVEL_TARGET_COUNTS } from '../data/translation';
import {
  CefrLevel,
  MistakeReviewRecord,
  SavedWordRecord,
  TranslationExerciseItem,
  TranslationPracticeMode,
  TranslationProgressRecord,
  VoiceAccent,
  VoiceGender,
} from '../types';
import {
  apiPost,
  getVoicePreferences,
  playCompletionChime,
  playTtsAudio,
  RecordingSession,
  setVoicePreferences,
  startMicRecording,
} from '../utils/audio';
import { ClickableTranscript } from './ClickableTranscript';
import { CategoryArtwork, FeatureCardArtwork } from './MascotIllustrations';
import { WaveformMeter } from './WaveformMeter';

interface TranslationPracticeViewProps {
  progressRecords: TranslationProgressRecord[];
  recommendedLevel?: CefrLevel;
  onSaveProgress: (record: TranslationProgressRecord, xpEarned: number) => Promise<void>;
  onSaveMistake?: (mistake: Omit<MistakeReviewRecord, 'id' | 'createdAtMs' | 'reviewed'>) => Promise<void>;
  onSaveWord?: (entry: Omit<SavedWordRecord, 'id'>) => Promise<void>;
  onLookupWord: (word: string, context: string) => void;
}

interface TranslationEvalResult {
  userAnswerText: string;
  score: number;
  isAccurate: boolean;
  naturalnessScore: number;
  feedbackVi: string;
  correctedText: string;
  nativeAlternativeEn: string;
  grammarNoteVi: string;
  source?: 'sample' | 'ai';
}

function expandContractionsEn(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\byou're\b/g, 'you are')
    .replace(/\bwe're\b/g, 'we are')
    .replace(/\bthey're\b/g, 'they are')
    .replace(/\bhe's\b/g, 'he is')
    .replace(/\bshe's\b/g, 'she is')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bthat's\b/g, 'that is')
    .replace(/\bthere's\b/g, 'there is')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bshouldn't\b/g, 'should not')
    .replace(/\bwouldn't\b/g, 'would not')
    .replace(/\bcouldn't\b/g, 'could not')
    .replace(/\bhaven't\b/g, 'have not')
    .replace(/\bhasn't\b/g, 'has not')
    .replace(/\bi'd\b/g, 'i would')
    .replace(/\bi'll\b/g, 'i will')
    .replace(/\bi've\b/g, 'i have');
}

function tokenizeNormalizedEn(text: string): string[] {
  return expandContractionsEn(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function stripVietnameseDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function tokenizeVietnamese(text: string, foldDiacritics = false): string[] {
  const base = foldDiacritics ? stripVietnameseDiacritics(text) : text;
  return base
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function computeTokenF1(aTokens: string[], bTokens: string[]): { precision: number; recall: number; f1: number; missing: string[] } {
  if (aTokens.length === 0 || bTokens.length === 0) {
    return { precision: 0, recall: 0, f1: 0, missing: bTokens };
  }
  const aCounts = new Map<string, number>();
  for (const t of aTokens) aCounts.set(t, (aCounts.get(t) || 0) + 1);

  let overlap = 0;
  const missing: string[] = [];
  const used = new Map<string, number>();
  for (const bt of bTokens) {
    const avail = aCounts.get(bt) || 0;
    const u = used.get(bt) || 0;
    if (u < avail) {
      overlap += 1;
      used.set(bt, u + 1);
    } else {
      missing.push(bt);
    }
  }
  const precision = overlap / aTokens.length;
  const recall = overlap / bTokens.length;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { precision, recall, f1, missing };
}

function evaluateAgainstSampleLocally(
  item: TranslationExerciseItem,
  mode: TranslationPracticeMode,
  rawAnswer: string,
): TranslationEvalResult {
  const userText = rawAnswer.trim();

  if (mode === 'en_to_vi') {
    const userExact = tokenizeVietnamese(userText, false);
    const refExact = tokenizeVietnamese(item.vi, false);
    const userFold = tokenizeVietnamese(userText, true);
    const refFold = tokenizeVietnamese(item.vi, true);

    const exactMetrics = computeTokenF1(userExact, refExact);
    const foldMetrics = computeTokenF1(userFold, refFold);
    const combinedRatio = exactMetrics.f1 * 0.55 + foldMetrics.f1 * 0.45;
    const score = Math.max(20, Math.min(100, Math.round(combinedRatio * 100)));
    const naturalnessScore = Math.max(score - 4, Math.min(100, Math.round(foldMetrics.recall * 100)));

    let feedbackVi = '';
    if (score >= 90) {
      feedbackVi = 'Rất chuẩn! Bản dịch tiếng Việt của bạn sát nghĩa và tự nhiên gần như trùng khớp với đáp án mẫu.';
    } else if (score >= 75) {
      feedbackVi = 'Khá tốt! Bạn đã nắm đúng ý chính của câu. Có thể tinh chỉnh thêm một vài từ để mượt hơn như câu mẫu bên dưới.';
    } else {
      feedbackVi = `Bản dịch mới khớp khoảng ${score}% từ khóa so với câu mẫu. Nếu bạn diễn đạt theo cách khác đồng nghĩa, có thể bấm "Phân tích sâu bằng AI" để kiểm tra ngữ nghĩa.`;
    }

    return {
      userAnswerText: userText,
      score,
      isAccurate: score >= 75,
      naturalnessScore,
      feedbackVi,
      correctedText: item.vi,
      nativeAlternativeEn: item.alternativeEn || item.en,
      grammarNoteVi: `${item.pattern} — ${item.patternVi}`,
      source: 'sample',
    };
  }

  if (mode === 'sentence_build') {
    const userTokens = tokenizeNormalizedEn(userText);
    const sampleQ = item.sampleQuestionEn || item.en;
    const refTokens = tokenizeNormalizedEn(sampleQ);
    const refMetrics = computeTokenF1(userTokens, refTokens);

    const cues = (item.questionCues && item.questionCues.length > 0 ? item.questionCues : item.keywords).map((k) =>
      tokenizeNormalizedEn(k.word).join(' '),
    );
    const normUserJoined = userTokens.join(' ');
    const matchedCues = cues.filter((c) => c && normUserJoined.includes(c));

    const questionOpeners = new Set([
      'what', 'where', 'when', 'why', 'who', 'whom', 'whose', 'which', 'how',
      'do', 'does', 'did', 'can', 'could', 'would', 'will', 'shall', 'should',
      'is', 'are', 'am', 'was', 'were', 'have', 'has', 'had', 'may', 'might',
    ]);
    const startsLikeQuestion = userTokens.length > 0 && questionOpeners.has(userTokens[0]);
    const hasQuestionMark = userText.endsWith('?');

    let score = Math.round(refMetrics.f1 * 65);
    if (startsLikeQuestion) score += 20;
    if (hasQuestionMark) score += 8;
    if (matchedCues.length > 0) score += Math.min(18, matchedCues.length * 9);
    score = Math.max(25, Math.min(100, score));

    const naturalnessScore = Math.max(score - 3, Math.min(100, score));
    const missingHints: string[] = [];
    if (!startsLikeQuestion) missingHints.push('chưa thấy từ để hỏi/trợ động từ đầu câu (What/How/Do/Can/Would...)');
    if (!hasQuestionMark) missingHints.push('nên kết thúc câu hỏi bằng dấu "?"');

    const feedbackVi =
      score >= 85
        ? `Câu hỏi đạt yêu cầu (${matchedCues.length} từ gợi ý được dùng hợp lý). Đối chiếu nhanh với câu hỏi mẫu bên dưới.`
        : missingHints.length > 0
          ? `Lưu ý cấu trúc câu hỏi: ${missingHints.join('; ')}. Nếu bạn tự sáng tạo câu hỏi mới khác mẫu, hãy bấm "Kiểm tra với AI" để AI chấm ngữ pháp chi tiết.`
          : `Câu hỏi khớp ${Math.round(refMetrics.f1 * 100)}% so với câu hỏi mẫu${
              matchedCues.length > 0 ? ` và dùng ${matchedCues.length} cụm gợi ý` : ''
            }. Bạn có thể bấm "Kiểm tra với AI" nếu muốn chấm sáng tạo tự do.`;

    return {
      userAnswerText: userText,
      score,
      isAccurate: score >= 75,
      naturalnessScore,
      feedbackVi,
      correctedText: sampleQ,
      nativeAlternativeEn: item.en !== sampleQ ? item.en : item.alternativeEn || sampleQ,
      grammarNoteVi: `${item.questionPattern || item.pattern} — ${item.questionPatternVi || item.patternVi}`,
      source: 'sample',
    };
  }

  // vi_to_en
  const userTokens = tokenizeNormalizedEn(userText);
  const primaryRefTokens = tokenizeNormalizedEn(item.en);
  const altRefTokens = item.alternativeEn ? tokenizeNormalizedEn(item.alternativeEn) : [];

  const primaryMetrics = computeTokenF1(userTokens, primaryRefTokens);
  const altMetrics = altRefTokens.length > 0 ? computeTokenF1(userTokens, altRefTokens) : { precision: 0, recall: 0, f1: 0, missing: [] };
  const bestMetrics = altMetrics.f1 > primaryMetrics.f1 ? altMetrics : primaryMetrics;
  const bestRefText = altMetrics.f1 > primaryMetrics.f1 ? item.alternativeEn : item.en;

  const normJoined = userTokens.join(' ');
  const kwHits = item.keywords.filter((k) => normJoined.includes(tokenizeNormalizedEn(k.word).join(' ')));
  const kwBonus = item.keywords.length > 0 ? (kwHits.length / item.keywords.length) * 12 : 0;

  let score = Math.round(bestMetrics.f1 * 90 + kwBonus);
  if (normJoined === tokenizeNormalizedEn(item.en).join(' ') || (item.alternativeEn && normJoined === tokenizeNormalizedEn(item.alternativeEn).join(' '))) {
    score = 100;
  }
  score = Math.max(20, Math.min(100, score));

  const missingDisplay = bestMetrics.missing.slice(0, 5).join(', ');
  let feedbackVi = '';
  if (score >= 92) {
    feedbackVi = 'Xuất sắc! Câu tiếng Anh của bạn khớp rất sát với đáp án chuẩn.';
  } else if (score >= 75) {
    feedbackVi = `Khá chuẩn! Còn thiếu hoặc khác nhẹ vài từ so với mẫu${missingDisplay ? ` (${missingDisplay})` : ''}.`;
  } else {
    feedbackVi = `Khớp ${score}% theo đáp án mẫu${missingDisplay ? ` · Từ mẫu gợi ý: ${missingDisplay}` : ''}. Nếu bạn dùng cấu trúc đồng nghĩa khác, bấm "Kiểm tra với AI" để chấm linh hoạt.`;
  }

  return {
    userAnswerText: userText,
    score,
    isAccurate: score >= 75,
    naturalnessScore: Math.min(100, Math.max(score - 2, 0)),
    feedbackVi,
    correctedText: bestRefText,
    nativeAlternativeEn: item.alternativeEn && item.alternativeEn !== bestRefText ? item.alternativeEn : item.en,
    grammarNoteVi: `${item.pattern} — ${item.patternVi}`,
    source: 'sample',
  };
}

interface RewriteCheckResult {
  matched: boolean;
  similarity: number;
  missingWords: string[];
  extraWordsCount: number;
}

function checkRewriteAgainstTarget(
  targetText: string,
  userAttempt: string,
  mode: TranslationPracticeMode,
): RewriteCheckResult {
  const tokenize = (s: string) =>
    mode === 'en_to_vi' ? tokenizeVietnamese(s, false) : tokenizeNormalizedEn(s);

  const refTokens = tokenize(targetText);
  const userTokens = tokenize(userAttempt);

  if (refTokens.length === 0) {
    return { matched: false, similarity: 0, missingWords: [], extraWordsCount: 0 };
  }

  const exactOrderMatch =
    userTokens.length === refTokens.length &&
    refTokens.every((tok, idx) => userTokens[idx] === tok);

  const metrics = computeTokenF1(userTokens, refTokens);
  const similarity = exactOrderMatch ? 100 : Math.round(metrics.f1 * 100);

  return {
    matched: exactOrderMatch,
    similarity,
    missingWords: metrics.missing.slice(0, 6),
    extraWordsCount: Math.max(0, userTokens.length - refTokens.length),
  };
}

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const MODE_LABELS: Array<{ id: TranslationPracticeMode; label: string; desc: string }> = [
  { id: 'vi_to_en', label: '1. Dịch Việt → Anh', desc: 'Đọc câu tiếng Việt rồi nói hoặc viết câu tiếng Anh tự nhiên.' },
  { id: 'en_to_vi', label: '2. Dịch Anh → Việt', desc: 'Nghe & đọc câu tiếng Anh chuẩn CEFR rồi dịch sát nghĩa tiếng Việt.' },
  { id: 'sentence_build', label: '3. Luyện đặt câu hỏi', desc: 'Xem câu hỏi mẫu theo chủ đề, rồi dùng cấu trúc & từ gợi ý để tự đặt câu hỏi mới.' },
];

export const TranslationPracticeView: React.FC<TranslationPracticeViewProps> = ({
  progressRecords,
  recommendedLevel = 'B1',
  onSaveProgress,
  onSaveMistake,
  onSaveWord,
  onLookupWord,
}) => {
  const initialVoice = getVoicePreferences();
  const [mode, setMode] = useState<TranslationPracticeMode>('vi_to_en');
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(recommendedLevel);
  const [selectedCatId, setSelectedCatId] = useState<string>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);

  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(initialVoice.accent);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(initialVoice.gender);

  const [answerText, setAnswerText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSample, setShowSample] = useState(false);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<TranslationEvalResult | null>(null);
  const [rewriteText, setRewriteText] = useState('');
  const [rewriteChecked, setRewriteChecked] = useState<RewriteCheckResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [savedSentenceIds, setSavedSentenceIds] = useState<Record<string, boolean>>({});
  const [savedMistakeIds, setSavedMistakeIds] = useState<Record<string, boolean>>({});

  const progressMap = useMemo(() => {
    const map = new Map<string, TranslationProgressRecord>();
    for (const r of progressRecords) {
      map.set(`${r.itemId}__${r.mode}`, r);
    }
    return map;
  }, [progressRecords]);

  const levelExercises = useMemo(
    () => ALL_TRANSLATION_EXERCISES.filter((item) => item.level === selectedLevel),
    [selectedLevel],
  );

  const filteredExercises = useMemo(() => {
    if (selectedCatId === 'ALL') return levelExercises;
    return levelExercises.filter((item) => item.categoryId === selectedCatId);
  }, [levelExercises, selectedCatId]);

  const safeIdx = Math.min(activeIndex, Math.max(0, filteredExercises.length - 1));
  const currentItem: TranslationExerciseItem | undefined = filteredExercises[safeIdx];

  const uniqueCompletedTotal = useMemo(() => {
    const ids = new Set(progressRecords.filter((r) => r.bestScore >= 70).map((r) => r.itemId));
    return ids.size;
  }, [progressRecords]);

  const selectExerciseAt = (idx: number) => {
    setActiveIndex(idx);
    setAnswerText('');
    setEvalResult(null);
    setRewriteText('');
    setRewriteChecked(null);
    setShowSample(false);
    setShowHint(false);
    setErrorMsg(null);
  };

  const handleChangeLevel = (lvl: CefrLevel) => {
    setSelectedLevel(lvl);
    selectExerciseAt(0);
  };

  const handleChangeCategory = (catId: string) => {
    setSelectedCatId(catId);
    selectExerciseAt(0);
  };

  const handleChangeMode = (nextMode: TranslationPracticeMode) => {
    setMode(nextMode);
    setAnswerText('');
    setEvalResult(null);
    setRewriteText('');
    setRewriteChecked(null);
    setShowSample(false);
    setShowHint(false);
    setErrorMsg(null);
  };

  const updateVoiceAccent = (nextAccent: VoiceAccent) => {
    setVoiceAccent(nextAccent);
    setVoicePreferences({ accent: nextAccent });
  };

  const updateVoiceGender = (nextGender: VoiceGender) => {
    setVoiceGender(nextGender);
    setVoicePreferences({ gender: nextGender });
  };

  const handlePlaySentence = async (text: string, rate: 0.75 | 1.0 = 1.0) => {
    if (!text) return;
    setErrorMsg(null);
    setIsPlayingAudio(true);
    setAudioProgress(0);
    try {
      await playTtsAudio(text, {
        accent: voiceAccent,
        gender: voiceGender,
        playbackRate: rate,
        onProgress: (r) => setAudioProgress(r),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể phát âm thanh.');
    } finally {
      setIsPlayingAudio(false);
      setAudioProgress(0);
    }
  };

  const insertKeywordChip = (kw: string) => {
    setAnswerText((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return kw;
      return `${trimmed} ${kw}`;
    });
  };

  const saveEvaluationProgress = async (res: TranslationEvalResult, fallbackText?: string) => {
    if (!currentItem) return;
    const prevRec = progressMap.get(`${currentItem.id}__${mode}`);
    const nextScore = Math.max(prevRec?.bestScore || 0, Math.round(res.score));
    const xpEarned = res.score >= 70 ? 15 : 5;
    await onSaveProgress(
      {
        itemId: currentItem.id,
        level: currentItem.level,
        categoryId: currentItem.categoryId,
        mode,
        bestScore: nextScore,
        attempts: (prevRec?.attempts || 0) + 1,
        lastAnswer: (res.userAnswerText || fallbackText || '').slice(0, 480),
      },
      xpEarned,
    );
  };

  const handleQuickSampleGrade = async () => {
    if (!currentItem || !answerText.trim()) return;
    setErrorMsg(null);
    const localResult = evaluateAgainstSampleLocally(currentItem, mode, answerText);
    setEvalResult(localResult);
    setRewriteText('');
    setRewriteChecked(null);
    await saveEvaluationProgress(localResult, answerText.trim());
  };

  const handleCheckRewrite = () => {
    if (!evalResult || !rewriteText.trim()) return;
    const res = checkRewriteAgainstTarget(evalResult.correctedText, rewriteText, mode);
    setRewriteChecked(res);
    if (res.matched) {
      playCompletionChime();
    }
  };

  const submitEvaluation = async (payload: {
    userText?: string;
    spokenTextFallback?: string;
    audioBase64?: string;
    mimeType?: string;
  }) => {
    if (!currentItem) return;
    setEvaluating(true);
    setErrorMsg(null);
    try {
      const activePattern =
        mode === 'sentence_build' ? currentItem.questionPattern || currentItem.pattern : currentItem.pattern;
      const activeKeywords =
        mode === 'sentence_build'
          ? (currentItem.questionCues || currentItem.keywords).map((k) => k.word)
          : currentItem.keywords.map((k) => k.word);

      const res = await apiPost<TranslationEvalResult>('/api/ai/translation-evaluate', {
        mode,
        level: currentItem.level,
        topicTitleVi: currentItem.topicTitleVi,
        sourceVi: currentItem.vi,
        targetEn: currentItem.en,
        sampleQuestionEn: currentItem.sampleQuestionEn,
        sampleQuestionVi: currentItem.sampleQuestionVi,
        pattern: activePattern,
        keywords: activeKeywords,
        ...payload,
      });

      const finalResult: TranslationEvalResult = { ...res, source: 'ai' };
      setEvalResult(finalResult);
      setRewriteText('');
      setRewriteChecked(null);
      if (!payload.userText && res.userAnswerText) {
        setAnswerText(res.userAnswerText);
      }

      await saveEvaluationProgress(finalResult, payload.userText || payload.spokenTextFallback);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể chấm bài dịch lúc này.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleToggleMic = async () => {
    setErrorMsg(null);
    if (!isRecording) {
      try {
        const session = await startMicRecording((lvl) => setMicLevel(lvl), {
          onTranscript: (liveText) => {
            if (liveText.trim()) setAnswerText(liveText.trim());
          },
          lang: 'en-US',
        });
        setRecorderSession(session);
        setIsRecording(true);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể truy cập micro.');
      }
      return;
    }
    if (!recorderSession) return;
    setIsRecording(false);
    try {
      const { audioBase64, mimeType, transcript } = await recorderSession.stop();
      setRecorderSession(null);
      if (transcript.trim()) {
        setAnswerText(transcript.trim());
      }
      await submitEvaluation({ audioBase64, mimeType, spokenTextFallback: transcript });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi gửi bản thu âm.');
    }
  };

  const activeCategoryMeta = CURRICULUM_CATEGORIES.find((c) => c.id === currentItem?.categoryId);

  return (
    <div className="space-y-6">
      {/* Airy Bento EdTech Hero + Progress Summary */}
      <section className="hero-grid-bg rounded-3xl border border-slate-200/80 dark:border-slate-800 px-5 py-6 md:px-8 md:py-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-[#FEF3C7] dark:bg-amber-950/45 border border-amber-200/80 dark:border-amber-800/60 items-center justify-center shrink-0 p-1.5">
              <FeatureCardArtwork variant="translation" />
            </div>
            <div>
              <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                Cambridge CEFR · British Council · Oxford 3000/5000 · VOA Practical English
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-[#243658] dark:text-slate-50 tracking-tight leading-snug mt-1">
                <span className="inline-block bg-[#FDE047] dark:bg-amber-400 text-[#1E293B] px-2.5 py-0.5 rounded-lg -rotate-1 mr-1.5">
                  Luyện Dịch
                </span>
                &amp; Đặt Câu Thực Chiến ({ALL_TRANSLATION_EXERCISES.length} câu)
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                Rèn phản xạ dịch song ngữ 2 chiều và ghép từ khóa theo mẫu câu chuẩn cho 8 chủ đề đời sống — công việc từ A1 đến C1.
              </p>
            </div>
          </div>

          <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-2xl px-4 py-3 flex items-center gap-5 shrink-0 shadow-xs">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Hoàn thành</div>
              <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {uniqueCompletedTotal}/{ALL_TRANSLATION_EXERCISES.length}
              </div>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Cấp {selectedLevel}</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#243658] dark:text-sky-300">
                {levelExercises.length}/{TRANSLATION_LEVEL_TARGET_COUNTS[selectedLevel]} câu
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mode Switcher + Voice Preference Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
          {MODE_LABELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleChangeMode(m.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === m.id
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg">
            <span className="px-2 text-slate-500 dark:text-slate-400">Giọng mẫu:</span>
            <button
              type="button"
              onClick={() => updateVoiceAccent('US')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceAccent === 'US'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Anh-Mỹ (US)
            </button>
            <button
              type="button"
              onClick={() => updateVoiceAccent('UK')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceAccent === 'UK'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Anh-Anh (UK)
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => updateVoiceGender('female')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceGender === 'female'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Nữ
            </button>
            <button
              type="button"
              onClick={() => updateVoiceGender('male')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceGender === 'male'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Nam
            </button>
          </div>
        </div>
      </div>

      {/* Level Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
        {LEVELS.map((lvl) => {
          const totalInLevel = ALL_TRANSLATION_EXERCISES.filter((x) => x.level === lvl).length;
          const doneInLevel = new Set(
            progressRecords.filter((r) => r.level === lvl && r.mode === mode && r.bestScore >= 70).map((r) => r.itemId),
          ).size;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => handleChangeLevel(lvl)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                selectedLevel === lvl
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lvl} · {totalInLevel} câu ({doneInLevel} xong)
            </button>
          );
        })}
      </div>

      {/* 8-Category Pastel Bento Selector Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
        <button
          type="button"
          onClick={() => handleChangeCategory('ALL')}
          className={`rounded-2xl overflow-hidden flex flex-col justify-between text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer bg-white dark:bg-slate-800/90 ${
            selectedCatId === 'ALL'
              ? 'border-2 border-[#243658] dark:border-sky-400 shadow-[0_3px_0_#243658] dark:shadow-none'
              : 'border border-slate-200 dark:border-slate-700/80 hover:border-[#243658] dark:hover:border-sky-400 shadow-xs'
          }`}
        >
          <div className="w-full px-2.5 py-2 bg-[#F1F5F9] dark:bg-slate-800 flex items-center justify-between">
            <Languages className="w-5 h-5 text-[#243658] dark:text-sky-300" />
            <span className="text-[10px] font-mono font-bold text-[#243658] dark:text-sky-300 tabular-nums">
              {levelExercises.length}
            </span>
          </div>
          <div className="px-2.5 py-2 bg-white dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-700/80 w-full flex-1 flex items-center">
            <div className="text-[11px] font-bold text-[#243658] dark:text-slate-100 leading-tight">
              Tất cả 8 chủ đề
            </div>
          </div>
        </button>

        {CURRICULUM_CATEGORIES.map((cat) => {
          const catCount = levelExercises.filter((x) => x.categoryId === cat.id).length;
          const active = selectedCatId === cat.id;
          const bento = getCategoryBentoStyle(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleChangeCategory(cat.id)}
              className={`group rounded-2xl overflow-hidden flex flex-col text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer bg-white dark:bg-slate-800/90 ${
                active
                  ? 'border-2 border-[#243658] dark:border-sky-400 shadow-[0_3px_0_#243658] dark:shadow-none'
                  : 'border border-slate-200 dark:border-slate-700/80 hover:border-[#243658] dark:hover:border-sky-400 shadow-xs'
              }`}
            >
              <div className={`w-full px-2.5 py-2 flex items-center justify-between gap-1 ${bento.pastelBg}`}>
                <CategoryArtwork categoryId={cat.id} className="w-6 h-6 shrink-0" />
                <span className={`text-[10px] font-mono font-bold tabular-nums ${bento.badgeText}`}>
                  0{cat.number} · {catCount}
                </span>
              </div>
              <div className="px-2.5 py-2 bg-white dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-700/80 w-full flex-1 flex items-center">
                <div className="text-[11px] font-bold text-[#243658] dark:text-slate-100 leading-tight line-clamp-2">
                  {cat.titleVi}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Two-Zone Interactive Sandbox */}
      {currentItem && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Zone: Exercise Prompt + Answer + AI Evaluation */}
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 flex flex-col justify-between gap-5 shadow-xs">
            <div className="space-y-5">
              {/* Top Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sky-700 dark:text-sky-300 font-semibold">{currentItem.level}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    Câu {safeIdx + 1}/{filteredExercises.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeCategoryMeta?.titleVi || currentItem.categoryId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-300">{currentItem.topicTitleVi}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{currentItem.sourceLabel}</span>
              </div>

              {/* Prompt Box by Mode */}
              {mode === 'vi_to_en' && (
                <div className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-3">
                  <div className="text-xs text-sky-700 dark:text-sky-300 font-medium">Dịch câu sau sang tiếng Anh tự nhiên:</div>
                  <p className="text-xl md:text-2xl font-medium text-slate-900 dark:text-slate-50 leading-relaxed">{currentItem.vi}</p>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="text-xs text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      {showHint ? 'Ẩn gợi ý từ khóa & mẫu câu' : 'Xem gợi ý từ khóa & mẫu câu'}
                    </button>

                    {showHint && (
                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Mẫu câu: </span>
                          <span className="font-mono text-emerald-700 dark:text-emerald-300">{currentItem.pattern}</span>
                          <span className="text-slate-600 dark:text-slate-300 ml-2">({currentItem.patternVi})</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {currentItem.keywords.map((kw, idx) => (
                            <button
                              key={`${kw.word}-${idx}`}
                              type="button"
                              onClick={() => insertKeywordChip(kw.word)}
                              className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200 cursor-pointer"
                              title="Bấm để chèn vào ô trả lời"
                            >
                              + {kw.word} <span className="text-slate-500 dark:text-slate-400">({kw.meaningVi})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {mode === 'en_to_vi' && (
                <div className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-sky-700 dark:text-sky-300 font-medium">
                      Nghe và dịch câu sau sang tiếng Việt (bấm từ bất kỳ để tra từ điển):
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePlaySentence(currentItem.en, 1.0)}
                        className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                        {isPlayingAudio ? 'Đang đọc...' : 'Nghe 1.0x'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlaySentence(currentItem.en, 0.75)}
                        className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-mono text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        0.75x
                      </button>
                    </div>
                  </div>

                  <ClickableTranscript
                    text={currentItem.en}
                    isPlaying={isPlayingAudio}
                    progressRatio={audioProgress}
                    onWordClick={onLookupWord}
                    className="text-xl md:text-2xl font-medium text-slate-900 dark:text-slate-50 leading-relaxed"
                  />
                  <div className="font-mono text-xs text-sky-700 dark:text-sky-300/90">{currentItem.ipa}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Cấu trúc: <span className="text-emerald-700 dark:text-emerald-300 font-mono">{currentItem.pattern}</span> · {currentItem.patternVi}
                  </div>
                </div>
              )}

              {mode === 'sentence_build' && (() => {
                const sampleQEn = currentItem.sampleQuestionEn || currentItem.en;
                const sampleQVi = currentItem.sampleQuestionVi || currentItem.vi;
                const qPattern = currentItem.questionPattern || currentItem.pattern;
                const qPatternVi = currentItem.questionPatternVi || currentItem.patternVi;
                const qCues = currentItem.questionCues && currentItem.questionCues.length > 0
                  ? currentItem.questionCues
                  : currentItem.keywords;
                return (
                  <div className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-sky-700 dark:text-sky-300 font-medium">
                        Câu hỏi mẫu về chủ đề &quot;{currentItem.topicTitleVi}&quot; (bấm từ bất kỳ để tra):
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(sampleQEn, 1.0)}
                          className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          {isPlayingAudio ? 'Đang đọc...' : 'Nghe câu hỏi mẫu'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(sampleQEn, 0.75)}
                          className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-mono text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          0.75x
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <ClickableTranscript
                        text={sampleQEn}
                        isPlaying={isPlayingAudio}
                        progressRatio={audioProgress}
                        onWordClick={onLookupWord}
                        className="text-xl md:text-2xl font-medium text-slate-900 dark:text-slate-50 leading-relaxed"
                      />
                      <p className="text-sm text-slate-600 dark:text-slate-300">{sampleQVi}</p>
                    </div>

                    <div className="bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-1 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Mẫu đặt câu hỏi gợi ý: </span>
                        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">{qPattern}</span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">{qPatternVi}</div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Từ gợi ý để bạn tự đặt câu hỏi mới tương tự (bấm để chèn vào ô viết):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {qCues.map((kw, idx) => (
                          <button
                            key={`${kw.word}-${idx}`}
                            type="button"
                            onClick={() => insertKeywordChip(kw.word)}
                            className="px-3 py-1.5 bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 border border-sky-200 dark:border-sky-400/50 rounded-lg text-xs text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span className="font-semibold text-sky-700 dark:text-sky-300">+ {kw.word}</span>
                            <span className="text-slate-600 dark:text-slate-300">· {kw.meaningVi}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Answer Composer */}
              <div className="space-y-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {mode === 'en_to_vi'
                    ? 'Câu dịch tiếng Việt của bạn:'
                    : mode === 'sentence_build'
                      ? 'Câu hỏi tiếng Anh bạn tự đặt theo mẫu & từ gợi ý (gõ hoặc nói micro):'
                      : 'Câu tiếng Anh của bạn (gõ hoặc nói qua micro):'}
                </label>
                <textarea
                  rows={3}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  disabled={evaluating || isRecording}
                  placeholder={
                    mode === 'en_to_vi'
                      ? 'Nhập bản dịch tiếng Việt tự nhiên...'
                      : mode === 'sentence_build'
                        ? 'Dựa vào câu hỏi mẫu và các từ gợi ý trên, hãy đặt một câu hỏi tiếng Anh mới (nhớ kết thúc bằng dấu ?)...'
                        : 'Nhập hoặc bấm Nói đáp án tiếng Anh...'
                  }
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400 resize-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleQuickSampleGrade}
                      disabled={evaluating || isRecording || !answerText.trim()}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      title="So sánh tức thì với đáp án mẫu & từ khóa"
                    >
                      <Zap className="w-4 h-4" />
                      Chấm nhanh theo mẫu
                    </button>

                    <button
                      type="button"
                      onClick={() => submitEvaluation({ userText: answerText.trim() })}
                      disabled={evaluating || isRecording || !answerText.trim()}
                      className="px-3.5 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      {evaluating ? 'AI đang chấm...' : 'Kiểm tra với AI'}
                    </button>

                    {mode !== 'en_to_vi' && (
                      <button
                        type="button"
                        onClick={handleToggleMic}
                        disabled={evaluating}
                        className={`px-3.5 py-2 text-sm font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                          isRecording
                            ? 'bg-rose-500 hover:bg-rose-400 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
                        {isRecording ? 'Dừng & Chấm nói' : 'Nói đáp án'}
                      </button>
                    )}

                    {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}

                    <button
                      type="button"
                      onClick={() => setShowSample((v) => !v)}
                      className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {showSample ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showSample ? 'Ẩn đáp án mẫu' : 'Xem đáp án mẫu'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safeIdx === 0}
                      onClick={() => selectExerciseAt(Math.max(0, safeIdx - 1))}
                      className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Câu trước
                    </button>
                    <button
                      type="button"
                      disabled={safeIdx >= filteredExercises.length - 1}
                      onClick={() => selectExerciseAt(Math.min(filteredExercises.length - 1, safeIdx + 1))}
                      className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      Câu tiếp theo
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Sample Answer Reveal */}
              {showSample && (
                <div className="bg-emerald-50 dark:bg-slate-900/75 border border-emerald-200 dark:border-emerald-700/50 rounded-xl p-4 space-y-2 text-xs">
                  {mode === 'sentence_build' ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Gợi ý câu hỏi dùng từ khóa ({currentItem.level})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handlePlaySentence(currentItem.sampleQuestionEn || currentItem.en, 1.0)
                          }
                          className="text-sky-700 dark:text-sky-300 hover:text-sky-800 dark:hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe câu hỏi mẫu
                        </button>
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {currentItem.sampleQuestionEn || currentItem.en}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        Nghĩa: {currentItem.sampleQuestionVi || currentItem.vi}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Cấu trúc khung:{' '}
                        <span className="font-mono text-emerald-700 dark:text-emerald-300">
                          {currentItem.questionPattern || currentItem.pattern}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">Đáp án tham khảo chuẩn ({currentItem.level})</span>
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(currentItem.en, 1.0)}
                          className="text-sky-700 dark:text-sky-300 hover:text-sky-800 dark:hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe câu mẫu
                        </button>
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{currentItem.en}</div>
                      <div className="font-mono text-sky-700 dark:text-sky-300/90">{currentItem.ipa}</div>
                      <div className="text-slate-600 dark:text-slate-300">Tiếng Việt: {currentItem.vi}</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Cách diễn đạt khác: <span className="text-slate-800 dark:text-slate-200">&quot;{currentItem.alternativeEn}&quot;</span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* AI Evaluation Card */}
              {evalResult && (
                <div className="bg-slate-50 dark:bg-slate-900/80 border border-sky-200 dark:border-sky-500/40 rounded-xl p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-3">
                      {evalResult.isAccurate ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {evalResult.source === 'sample'
                            ? 'Chấm nhanh theo đáp án mẫu'
                            : 'Điểm chấm AI'}
                        </div>
                        <div className="text-2xl font-semibold font-mono tabular-nums text-sky-700 dark:text-sky-300">
                          {evalResult.score}/100
                        </div>
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        Độ tự nhiên: <span className="text-emerald-700 dark:text-emerald-300">{evalResult.naturalnessScore}%</span>
                      </div>
                      {evalResult.source === 'sample' && answerText.trim() && (
                        <button
                          type="button"
                          onClick={() => submitEvaluation({ userText: answerText.trim() })}
                          disabled={evaluating}
                          className="text-[11px] text-sky-700 dark:text-sky-300 hover:text-sky-800 dark:hover:text-sky-200 underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          {evaluating ? 'AI đang phân tích...' : 'Phân tích sâu thêm với AI'}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{evalResult.feedbackVi}</p>

                  <div className="bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">Câu chuẩn đề xuất:</span>
                      {mode !== 'en_to_vi' && (
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(evalResult.correctedText, 1.0)}
                          className="text-sky-700 dark:text-sky-300 hover:text-sky-800 dark:hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe câu sửa
                        </button>
                      )}
                    </div>
                    <div className="text-sm text-slate-900 dark:text-slate-100">{evalResult.correctedText}</div>

                    {evalResult.nativeAlternativeEn && (
                      <div className="pt-1 text-slate-500 dark:text-slate-400">
                        Cách nói bản ngữ khác:{' '}
                        <span className="text-sky-700 dark:text-sky-300">"{evalResult.nativeAlternativeEn}"</span>
                      </div>
                    )}
                    {evalResult.grammarNoteVi && (
                      <div className="pt-1 text-amber-700 dark:text-amber-300/90">Lưu ý: {evalResult.grammarNoteVi}</div>
                    )}
                  </div>

                  {/* Interactive Rewrite-to-Match-Answer Practice Box */}
                  {evalResult.correctedText && (() => {
                    const tokenize = (s: string) =>
                      mode === 'en_to_vi' ? tokenizeVietnamese(s, false) : tokenizeNormalizedEn(s);
                    const targetDisplayWords = evalResult.correctedText.trim().split(/\s+/).filter(Boolean);
                    const typedNormTokens = tokenize(rewriteText);
                    const alreadyExactBeforeRewrite = checkRewriteAgainstTarget(
                      evalResult.correctedText,
                      evalResult.userAnswerText || answerText,
                      mode,
                    ).matched;

                    return (
                      <div className="bg-white dark:bg-slate-950/75 border border-sky-200 dark:border-sky-500/35 rounded-lg p-3.5 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#243658] dark:text-sky-300 inline-flex items-center gap-1.5">
                            <PenLine className="w-3.5 h-3.5" />
                            Viết lại cho đúng với đáp án chuẩn
                          </span>
                          {alreadyExactBeforeRewrite && !rewriteChecked && (
                            <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                              Câu vừa chấm đã khớp 100% — bạn có thể gõ lại thêm 1 lần để nhớ sâu
                            </span>
                          )}
                        </div>

                        {/* Live word-by-word visual match guide */}
                        <div className="flex flex-wrap gap-x-1.5 gap-y-1 text-sm leading-relaxed bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-md px-3 py-2">
                          {(() => {
                            let tokCursor = 0;
                            return targetDisplayWords.map((rawWord, wIdx) => {
                              const wordToks = tokenize(rawWord);
                              const isMatchedSoFar =
                                wordToks.length > 0 &&
                                wordToks.every((t, k) => typedNormTokens[tokCursor + k] === t);
                              tokCursor += wordToks.length;
                              return (
                                <span
                                  key={`${rawWord}-${wIdx}`}
                                  className={
                                    isMatchedSoFar
                                      ? 'text-emerald-700 dark:text-emerald-300 font-semibold underline decoration-emerald-400 underline-offset-4'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }
                                >
                                  {rawWord}
                                </span>
                              );
                            });
                          })()}
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="text"
                            value={rewriteText}
                            onChange={(e) => {
                              setRewriteText(e.target.value);
                              if (rewriteChecked) setRewriteChecked(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCheckRewrite();
                              }
                            }}
                            placeholder="Gõ lại chính xác đáp án chuẩn ở trên (Enter để kiểm tra)..."
                            className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                          />
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={handleCheckRewrite}
                              disabled={!rewriteText.trim()}
                              className="px-3 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Kiểm tra viết lại
                            </button>
                            {rewriteText && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRewriteText('');
                                  setRewriteChecked(null);
                                }}
                                className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                                title="Xóa viết lại"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {rewriteChecked && (
                          <div
                            className={`rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 border ${
                              rewriteChecked.matched
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-200'
                                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-700/60 text-amber-800 dark:text-amber-200'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {rewriteChecked.matched ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              ) : (
                                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                              )}
                              <span>
                                {rewriteChecked.matched
                                  ? 'Chính xác! Bạn đã viết lại đúng hoàn toàn với đáp án chuẩn.'
                                  : `Khớp ${rewriteChecked.similarity}% với đáp án chuẩn${
                                      rewriteChecked.missingWords.length > 0
                                        ? ` · Cần kiểm tra lại từ: ${rewriteChecked.missingWords.join(', ')}`
                                        : ' · Kiểm tra lại thứ tự từ hoặc chính tả nhé'
                                    }.`}
                              </span>
                            </div>

                            {rewriteChecked.matched && safeIdx < filteredExercises.length - 1 && (
                              <button
                                type="button"
                                onClick={() => selectExerciseAt(Math.min(filteredExercises.length - 1, safeIdx + 1))}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer"
                              >
                                Câu tiếp theo
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onSaveWord && (
                      <button
                        type="button"
                        disabled={!!savedSentenceIds[currentItem.id]}
                        onClick={async () => {
                          await onSaveWord({
                            word: currentItem.pattern,
                            ipa: currentItem.ipa,
                            partOfSpeech: 'pattern',
                            meaningVi: `${currentItem.patternVi} (${currentItem.vi})`,
                            exampleEn: currentItem.en,
                            exampleVi: currentItem.vi,
                          });
                          setSavedSentenceIds((prev) => ({ ...prev, [currentItem.id]: true }));
                        }}
                        className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {savedSentenceIds[currentItem.id] ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            Đã lưu mẫu câu
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-3.5 h-3.5" />
                            Lưu mẫu câu vào Sổ tay
                          </>
                        )}
                      </button>
                    )}

                    {onSaveMistake && evalResult.score < 85 && (
                      <button
                        type="button"
                        disabled={!!savedMistakeIds[currentItem.id]}
                        onClick={async () => {
                          await onSaveMistake({
                            sourceTitle: `Dịch & Đặt câu ${currentItem.level} · ${currentItem.topicTitleVi}`,
                            userSentence: evalResult.userAnswerText || answerText,
                            correctionEn: evalResult.correctedText || currentItem.en,
                            explanationVi: evalResult.feedbackVi,
                            category: 'grammar',
                          });
                          setSavedMistakeIds((prev) => ({ ...prev, [currentItem.id]: true }));
                        }}
                        className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {savedMistakeIds[currentItem.id] ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            Đã lưu vào Review
                          </>
                        ) : (
                          <>
                            <Languages className="w-3.5 h-3.5" />
                            Lưu lỗi vào Review
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Zone: Exercise Navigator & Keyword Reference */}
          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 flex flex-col gap-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700/80">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Danh sách câu ({selectedLevel})</div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {selectedCatId === 'ALL'
                    ? `Toàn bộ ${filteredExercises.length} câu cấp ${selectedLevel}`
                    : `${CURRICULUM_CATEGORIES.find((c) => c.id === selectedCatId)?.titleVi || ''} (${filteredExercises.length} câu)`}
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums text-sky-700 dark:text-sky-300">
                {
                  filteredExercises.filter((item) => (progressMap.get(`${item.id}__${mode}`)?.bestScore || 0) >= 70)
                    .length
                }
                /{filteredExercises.length} đạt
              </span>
            </div>

            <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredExercises.map((item, idx) => {
                const prog = progressMap.get(`${item.id}__${mode}`);
                const isActive = idx === safeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectExerciseAt(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      isActive
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-400 dark:border-sky-400/60 text-slate-900 dark:text-slate-100'
                        : 'bg-slate-50 dark:bg-slate-900/55 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[11px] text-sky-700 dark:text-sky-300/90 flex items-center gap-1.5">
                        <span className="font-mono tabular-nums">#{idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.topicTitleVi}</span>
                      </div>
                      <div className="text-xs line-clamp-2 text-slate-800 dark:text-slate-200">
                        {mode === 'en_to_vi'
                          ? item.en
                          : mode === 'sentence_build'
                            ? item.sampleQuestionEn || item.en
                            : item.vi}
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-0.5">
                      {prog && prog.bestScore >= 70 ? (
                        <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          Đã hoàn thành ({prog.bestScore})
                        </span>
                      ) : prog ? (
                        <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap">
                          <Clock className="w-3 h-3 shrink-0" />
                          Đang làm dở ({prog.bestScore})
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
