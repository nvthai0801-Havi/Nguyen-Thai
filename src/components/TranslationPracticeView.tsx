import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Languages,
  Mic,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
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
  playTtsAudio,
  RecordingSession,
  setVoicePreferences,
  startMicRecording,
} from '../utils/audio';
import { ClickableTranscript } from './ClickableTranscript';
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

  const submitEvaluation = async (payload: { userText?: string; audioBase64?: string; mimeType?: string }) => {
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

      setEvalResult(res);
      if (!payload.userText && res.userAnswerText) {
        setAnswerText(res.userAnswerText);
      }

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
          lastAnswer: (res.userAnswerText || payload.userText || '').slice(0, 480),
        },
        xpEarned,
      );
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
        const session = await startMicRecording((lvl) => setMicLevel(lvl));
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
      const { audioBase64, mimeType } = await recorderSession.stop();
      setRecorderSession(null);
      await submitEvaluation({ audioBase64, mimeType });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi gửi bản thu âm.');
    }
  };

  const activeCategoryMeta = CURRICULUM_CATEGORIES.find((c) => c.id === currentItem?.categoryId);

  return (
    <div className="space-y-6">
      {/* Header + Progress Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-sky-300 font-medium">
            Cambridge CEFR · British Council · Oxford 3000/5000 · VOA Practical English
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-50 mt-1">
            Luyện Dịch & Đặt Câu Thực Chiến (270 câu)
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Rèn phản xạ dịch song ngữ 2 chiều và ghép từ khóa theo mẫu câu chuẩn cho 8 chủ đề đời sống — công việc từ A1 đến C1.
          </p>
        </div>

        <div className="bg-[#1E293B] border border-slate-700/80 rounded-xl px-4 py-3 flex items-center gap-5 shrink-0">
          <div>
            <div className="text-[11px] text-slate-400">Hoàn thành</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-emerald-300">
              {uniqueCompletedTotal}/{ALL_TRANSLATION_EXERCISES.length}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-700" />
          <div>
            <div className="text-[11px] text-slate-400">Cấp {selectedLevel}</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-sky-300">
              {levelExercises.length}/{TRANSLATION_LEVEL_TARGET_COUNTS[selectedLevel]} câu
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher + Voice Preference Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg w-fit">
          {MODE_LABELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleChangeMode(m.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === m.id ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg">
            <span className="px-2 text-slate-400">Giọng mẫu:</span>
            <button
              type="button"
              onClick={() => updateVoiceAccent('US')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceAccent === 'US' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Anh-Mỹ (US)
            </button>
            <button
              type="button"
              onClick={() => updateVoiceAccent('UK')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceAccent === 'UK' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Anh-Anh (UK)
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => updateVoiceGender('female')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceGender === 'female' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Nữ
            </button>
            <button
              type="button"
              onClick={() => updateVoiceGender('male')}
              className={`px-2.5 py-1 rounded cursor-pointer ${
                voiceGender === 'male' ? 'bg-emerald-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Nam
            </button>
          </div>
        </div>
      </div>

      {/* Level Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#1E293B] border border-slate-800 rounded-lg w-fit">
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
                selectedLevel === lvl ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {lvl} · {totalInLevel} câu ({doneInLevel} xong)
            </button>
          );
        })}
      </div>

      {/* 8-Category Selector Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
        <button
          type="button"
          onClick={() => handleChangeCategory('ALL')}
          className={`rounded-xl border p-2.5 text-left h-20 flex flex-col justify-between transition-all cursor-pointer ${
            selectedCatId === 'ALL'
              ? 'bg-sky-500/20 border-sky-400 ring-2 ring-sky-400/25'
              : 'bg-[#1E293B] border-slate-700/80 hover:border-slate-500'
          }`}
        >
          <span className="text-[10px] font-mono text-sky-300 tabular-nums">
            ALL · {levelExercises.length} câu
          </span>
          <div className="text-xs font-semibold text-slate-100 leading-tight">Tất cả 8 chủ đề</div>
        </button>

        {CURRICULUM_CATEGORIES.map((cat) => {
          const catCount = levelExercises.filter((x) => x.categoryId === cat.id).length;
          const active = selectedCatId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleChangeCategory(cat.id)}
              className={`group relative overflow-hidden rounded-xl border text-left h-20 transition-all cursor-pointer ${
                active ? 'border-sky-400 ring-2 ring-sky-400/30' : 'border-slate-700/80 hover:border-slate-500'
              }`}
            >
              <img
                src={cat.imageUrl}
                alt={cat.titleEn}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-300"
              />
              <div
                className={`absolute inset-0 ${
                  active
                    ? 'bg-gradient-to-t from-slate-950 via-slate-950/65 to-sky-900/30'
                    : 'bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/35'
                }`}
              />
              <div className="relative z-10 h-full p-2 flex flex-col justify-between">
                <span className="text-[10px] font-mono text-sky-300 tabular-nums">
                  0{cat.number} · {catCount} câu
                </span>
                <div className="text-[11px] font-semibold text-slate-100 leading-tight line-clamp-2">
                  {cat.titleVi}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 text-xs text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Two-Zone Interactive Sandbox */}
      {currentItem && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Zone: Exercise Prompt + Answer + AI Evaluation */}
          <div className="lg:col-span-7 bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Top Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sky-300 font-semibold">{currentItem.level}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    Câu {safeIdx + 1}/{filteredExercises.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeCategoryMeta?.titleVi || currentItem.categoryId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300">{currentItem.topicTitleVi}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">{currentItem.sourceLabel}</span>
              </div>

              {/* Prompt Box by Mode */}
              {mode === 'vi_to_en' && (
                <div className="bg-slate-900/75 border border-slate-700/80 rounded-xl p-5 space-y-3">
                  <div className="text-xs text-sky-300 font-medium">Dịch câu sau sang tiếng Anh tự nhiên:</div>
                  <p className="text-xl md:text-2xl font-medium text-slate-50 leading-relaxed">{currentItem.vi}</p>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="text-xs text-amber-300 hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      {showHint ? 'Ẩn gợi ý từ khóa & mẫu câu' : 'Xem gợi ý từ khóa & mẫu câu'}
                    </button>

                    {showHint && (
                      <div className="mt-3 pt-3 border-t border-slate-800 space-y-2 text-xs">
                        <div>
                          <span className="text-slate-400">Mẫu câu: </span>
                          <span className="font-mono text-emerald-300">{currentItem.pattern}</span>
                          <span className="text-slate-300 ml-2">({currentItem.patternVi})</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {currentItem.keywords.map((kw, idx) => (
                            <button
                              key={`${kw.word}-${idx}`}
                              type="button"
                              onClick={() => insertKeywordChip(kw.word)}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-slate-200 cursor-pointer"
                              title="Bấm để chèn vào ô trả lời"
                            >
                              + {kw.word} <span className="text-slate-400">({kw.meaningVi})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {mode === 'en_to_vi' && (
                <div className="bg-slate-900/75 border border-slate-700/80 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-sky-300 font-medium">
                      Nghe và dịch câu sau sang tiếng Việt (bấm từ bất kỳ để tra từ điển):
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePlaySentence(currentItem.en, 1.0)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-xs text-slate-100 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                        {isPlayingAudio ? 'Đang đọc...' : 'Nghe 1.0x'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlaySentence(currentItem.en, 0.75)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-xs font-mono text-slate-300 cursor-pointer"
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
                    className="text-xl md:text-2xl font-medium text-slate-50 leading-relaxed"
                  />
                  <div className="font-mono text-xs text-sky-300/90">{currentItem.ipa}</div>
                  <div className="text-xs text-slate-400">
                    Cấu trúc: <span className="text-emerald-300 font-mono">{currentItem.pattern}</span> · {currentItem.patternVi}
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
                  <div className="bg-slate-900/75 border border-slate-700/80 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-sky-300 font-medium">
                        Câu hỏi mẫu về chủ đề &quot;{currentItem.topicTitleVi}&quot; (bấm từ bất kỳ để tra):
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(sampleQEn, 1.0)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-xs text-slate-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                          {isPlayingAudio ? 'Đang đọc...' : 'Nghe câu hỏi mẫu'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(sampleQEn, 0.75)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-xs font-mono text-slate-300 cursor-pointer"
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
                        className="text-xl md:text-2xl font-medium text-slate-50 leading-relaxed"
                      />
                      <p className="text-sm text-slate-300">{sampleQVi}</p>
                    </div>

                    <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1 text-xs">
                      <div>
                        <span className="text-slate-400">Mẫu đặt câu hỏi gợi ý: </span>
                        <span className="font-mono font-semibold text-emerald-300">{qPattern}</span>
                      </div>
                      <div className="text-slate-300">{qPatternVi}</div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-400">
                        Từ gợi ý để bạn tự đặt câu hỏi mới tương tự (bấm để chèn vào ô viết):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {qCues.map((kw, idx) => (
                          <button
                            key={`${kw.word}-${idx}`}
                            type="button"
                            onClick={() => insertKeywordChip(kw.word)}
                            className="px-3 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/50 rounded-lg text-xs text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span className="font-semibold text-sky-300">+ {kw.word}</span>
                            <span className="text-slate-300">· {kw.meaningVi}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Answer Composer */}
              <div className="space-y-3">
                <label className="block text-xs font-medium text-slate-300">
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
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400 resize-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => submitEvaluation({ userText: answerText.trim() })}
                      disabled={evaluating || isRecording || !answerText.trim()}
                      className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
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
                            : 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100'
                        }`}
                      >
                        {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4 text-sky-400" />}
                        {isRecording ? 'Dừng & Chấm nói' : 'Nói đáp án'}
                      </button>
                    )}

                    {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}

                    <button
                      type="button"
                      onClick={() => setShowSample((v) => !v)}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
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
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 rounded-lg text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Câu trước
                    </button>
                    <button
                      type="button"
                      disabled={safeIdx >= filteredExercises.length - 1}
                      onClick={() => selectExerciseAt(Math.min(filteredExercises.length - 1, safeIdx + 1))}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 rounded-lg text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      Câu tiếp theo
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Sample Answer Reveal */}
              {showSample && (
                <div className="bg-slate-900/75 border border-emerald-700/50 rounded-xl p-4 space-y-2 text-xs">
                  {mode === 'sentence_build' ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-300">
                          Gợi ý câu hỏi dùng từ khóa ({currentItem.level})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handlePlaySentence(currentItem.sampleQuestionEn || currentItem.en, 1.0)
                          }
                          className="text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe câu hỏi mẫu
                        </button>
                      </div>
                      <div className="text-sm font-medium text-slate-100">
                        {currentItem.sampleQuestionEn || currentItem.en}
                      </div>
                      <div className="text-slate-300">
                        Nghĩa: {currentItem.sampleQuestionVi || currentItem.vi}
                      </div>
                      <div className="text-slate-400">
                        Cấu trúc khung:{' '}
                        <span className="font-mono text-emerald-300">
                          {currentItem.questionPattern || currentItem.pattern}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-300">Đáp án tham khảo chuẩn ({currentItem.level})</span>
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(currentItem.en, 1.0)}
                          className="text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe câu mẫu
                        </button>
                      </div>
                      <div className="text-sm font-medium text-slate-100">{currentItem.en}</div>
                      <div className="font-mono text-sky-300/90">{currentItem.ipa}</div>
                      <div className="text-slate-300">Tiếng Việt: {currentItem.vi}</div>
                      <div className="text-slate-400">
                        Cách diễn đạt khác: <span className="text-slate-200">&quot;{currentItem.alternativeEn}&quot;</span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* AI Evaluation Card */}
              {evalResult && (
                <div className="bg-slate-900/80 border border-sky-500/40 rounded-xl p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-3">
                      {evalResult.isAccurate ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-amber-400 shrink-0" />
                      )}
                      <div>
                        <div className="text-xs text-slate-400">Điểm chấm AI</div>
                        <div className="text-2xl font-semibold font-mono tabular-nums text-sky-300">
                          {evalResult.score}/100
                        </div>
                      </div>
                    </div>
                    <div className="text-right text-xs font-mono tabular-nums text-slate-300">
                      Độ tự nhiên: <span className="text-emerald-300">{evalResult.naturalnessScore}%</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed">{evalResult.feedbackVi}</p>

                  <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-emerald-300 font-semibold">Câu chuẩn đề xuất:</span>
                      {mode !== 'en_to_vi' && (
                        <button
                          type="button"
                          onClick={() => handlePlaySentence(evalResult.correctedText, 1.0)}
                          className="text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe câu sửa
                        </button>
                      )}
                    </div>
                    <div className="text-sm text-slate-100">{evalResult.correctedText}</div>

                    {evalResult.nativeAlternativeEn && (
                      <div className="pt-1 text-slate-400">
                        Cách nói bản ngữ khác:{' '}
                        <span className="text-sky-300">"{evalResult.nativeAlternativeEn}"</span>
                      </div>
                    )}
                    {evalResult.grammarNoteVi && (
                      <div className="pt-1 text-amber-300/90">Lưu ý: {evalResult.grammarNoteVi}</div>
                    )}
                  </div>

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
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-sky-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {savedSentenceIds[currentItem.id] ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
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
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-amber-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {savedMistakeIds[currentItem.id] ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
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
          <div className="lg:col-span-5 bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-700/80">
              <div>
                <div className="text-xs text-slate-400">Danh sách câu ({selectedLevel})</div>
                <div className="text-sm font-semibold text-slate-100">
                  {selectedCatId === 'ALL'
                    ? `Toàn bộ ${filteredExercises.length} câu cấp ${selectedLevel}`
                    : `${CURRICULUM_CATEGORIES.find((c) => c.id === selectedCatId)?.titleVi || ''} (${filteredExercises.length} câu)`}
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums text-sky-300">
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
                        ? 'bg-sky-500/15 border-sky-400/60 text-slate-100'
                        : 'bg-slate-900/55 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[11px] text-sky-300/90 flex items-center gap-1.5">
                        <span className="font-mono tabular-nums">#{idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.topicTitleVi}</span>
                      </div>
                      <div className="text-xs line-clamp-2 text-slate-200">
                        {mode === 'en_to_vi'
                          ? item.en
                          : mode === 'sentence_build'
                            ? item.sampleQuestionEn || item.en
                            : item.vi}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5">
                      {prog && (
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            prog.bestScore >= 70 ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {prog.bestScore}
                        </span>
                      )}
                      {prog && prog.bestScore >= 70 && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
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
