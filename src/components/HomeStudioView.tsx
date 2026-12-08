import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  Mic,
  RefreshCw,
  Square,
  Volume2,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
import { HERO_STUDIO_IMAGE, PRESET_DAILY_TOPICS } from '../data/presets';
import {
  CefrLevel,
  DailyChunkData,
  NavTab,
  PronunciationFeedback,
  UserProfileData,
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
import { PronunciationResultPanel } from './PronunciationResultPanel';
import { WaveformMeter } from './WaveformMeter';

interface HomeStudioViewProps {
  userProfile: UserProfileData | null;
  dailyChunk: DailyChunkData;
  loadingChunk: boolean;
  dailyChunkError?: string | null;
  dueReviewCount: number;
  lessonProgressCount: number;
  pendingMistakesCount: number;
  selectedTopic: string;
  selectedLevel: CefrLevel;
  onChangeTopic: (topic: string) => void;
  onChangeLevel: (level: CefrLevel) => void;
  onRegenerateChunk: () => void;
  onRetryDailyChunk?: () => void;
  onMarkMemorized: (bestScore?: number) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenPlacementTest: () => void;
  onLookupWord: (word: string, context: string) => void;
  onSaveChunkPhrase: (phrase: string, meaningVi: string, exampleEn: string, exampleVi: string) => void;
}

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const HomeStudioView: React.FC<HomeStudioViewProps> = ({
  userProfile,
  dailyChunk,
  loadingChunk,
  dailyChunkError,
  dueReviewCount,
  lessonProgressCount,
  pendingMistakesCount,
  selectedTopic,
  selectedLevel,
  onChangeTopic,
  onChangeLevel,
  onRegenerateChunk,
  onRetryDailyChunk,
  onMarkMemorized,
  onNavigate,
  onOpenPlacementTest,
  onLookupWord,
  onSaveChunkPhrase,
}) => {
  const initialVoice = getVoicePreferences();
  const [activeChunkIndex, setActiveChunkIndex] = useState(0);
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(initialVoice.accent);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(initialVoice.gender);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1.0>(1.0);
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pronunciationResult, setPronunciationResult] = useState<PronunciationFeedback | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  useEffect(() => {
    setActiveChunkIndex(0);
    setPronunciationResult(null);
    setErrorMsg(null);
  }, [dailyChunk?.sentenceEn, selectedTopic, selectedLevel]);

  const [savedPhrases, setSavedPhrases] = useState<Record<string, boolean>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handlePlaySample = async (rate = playbackRate) => {
    setErrorMsg(null);
    setIsPlayingAudio(true);
    setAudioProgress(0);
    try {
      await playTtsAudio(dailyChunk.sentenceEn, {
        accent: voiceAccent,
        gender: voiceGender,
        playbackRate: rate,
        onProgress: (r) => setAudioProgress(r),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể phát âm thanh mẫu.');
    } finally {
      setIsPlayingAudio(false);
      setAudioProgress(0);
    }
  };

  const handleToggleRecord = async () => {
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
    setIsAnalyzing(true);
    try {
      const { audioBase64, mimeType, audioUrl, transcript } = await recorderSession.stop();
      setRecorderSession(null);
      setRecordedAudioUrl(audioUrl);
      const feedback = await apiPost<PronunciationFeedback>('/api/ai/pronunciation', {
        targetText: dailyChunk.sentenceEn,
        targetIpa: dailyChunk.ipa,
        audioBase64,
        mimeType,
        spokenTextFallback: transcript,
        level: dailyChunk.level,
      });
      setPronunciationResult(feedback);
      if (feedback.score >= 75) {
        onMarkMemorized(feedback.score);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể phân tích phát âm.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const chunks = Array.isArray(dailyChunk?.chunks) ? dailyChunk.chunks : [];
  const currentChunk = chunks[activeChunkIndex] || chunks[0];
  const preferredCats = userProfile?.preferredCategories || [];
  const recommendedCategory =
    CURRICULUM_CATEGORIES.find((c) => preferredCats.includes(c.id)) || CURRICULUM_CATEGORIES[0];

  return (
    <div className="space-y-8">
      {/* Animated Motivational Hero Stage */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A]">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {!heroImgFailed ? (
            <img
              src={HERO_STUDIO_IMAGE}
              alt="SuaSpeak Evening Study Studio"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover animate-hero-drift opacity-65"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#102038] to-slate-950" />
          )}
          <div className="animate-aurora-pulse absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-500/20 blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/80 to-[#0B1120]/45" />
        </div>

        <div className="relative z-10 p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span>Studio luyện nói song ngữ Việt - Anh</span>
              <span aria-hidden="true">·</span>
              <span>8 danh mục · 50 chủ đề A1–C1</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{dailyChunk.dateKey}</span>
            </div>

            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-50 text-balance max-w-2xl">
              Nói tiếng Anh tự nhiên từng câu một, bắt đầu từ những cụm Chunk người bản ngữ thực sự dùng.
            </h1>

            <p className="text-slate-300 text-sm md:text-base max-w-2xl leading-relaxed">
              Học trọn 1 câu thực chiến mỗi ngày bên dưới, đi theo lộ trình 8 lĩnh vực chuyên sâu và nhập vai cùng AI để sửa từng âm cuối và ngữ pháp.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                Lộ trình 8 danh mục (50 chủ đề)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('scenarios')}
                className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium text-sm rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                AI Roleplay
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('translation')}
                className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium text-sm rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dịch & Đặt câu (270 câu)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reflex')}
                className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium text-sm rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Phản Xạ 3 Buổi
                {dueReviewCount > 0 && (
                  <span className="font-mono tabular-nums text-amber-300 text-xs">
                    ({dueReviewCount} đến hạn)
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 grid grid-cols-3 gap-3 bg-slate-900/85 backdrop-blur-sm border border-slate-700/80 rounded-xl p-4">
            <div>
              <div className="text-xs text-slate-400">Chuỗi ngày</div>
              <div className="mt-1 flex items-center gap-1.5 text-xl font-semibold font-mono tabular-nums text-amber-300">
                <Flame className="w-4 h-4" />
                {userProfile?.streak ?? 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Điểm XP</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-sky-300">
                {userProfile?.xp ?? 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Ôn hôm nay</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-300">
                {dueReviewCount + pendingMistakesCount}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Flow 1: Personal Learning Path & Placement Test Strip */}
      <section className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {userProfile?.onboardingCompleted ? (
          <>
            <div className="flex items-start gap-3.5">
              <Award className="w-6 h-6 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-sky-300 font-medium">
                  <span>Learning Path cá nhân</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Ước lượng: Level {userProfile.estimatedLevel || selectedLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-emerald-300">
                    {lessonProgressCount}/50 bài đã hoàn thành
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-100">
                  Mục tiêu: {userProfile.learningGoal || 'Giao tiếp tiếng Anh tự tin'}
                </div>
                <div className="text-xs text-slate-400">
                  Danh mục ưu tiên: {recommendedCategory.titleVi} · Hệ thống tiếp tục điều chỉnh cấp độ qua Quiz & AI Roleplay.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenPlacementTest}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-medium rounded-lg cursor-pointer"
              >
                Làm lại Placement Test
              </button>
              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                Tiếp tục bài học
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start gap-3.5">
              <Compass className="w-6 h-6 text-sky-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs text-sky-300 font-medium">
                  Flow 1 · Thiết lập hồ sơ, Mục tiêu & Placement Test (3 phần)
                </div>
                <div className="text-sm font-semibold text-slate-100">
                  Kiểm tra trình độ A1–C1 để tạo Learning Path phù hợp nhất với công việc & đời sống của bạn
                </div>
                <div className="text-xs text-slate-400">
                  Gồm 10 câu Grammar & Vocabulary, 10 câu Reading & Listening có giọng đọc mẫu, và phần Speaking ngắn.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenPlacementTest}
              className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Bắt đầu Placement Test
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </section>

      {/* Daily Natural Chunk Sentence Studio (Two-Zone Sandbox) */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-sky-300 font-medium">Câu học thuộc hôm nay · Natural Lexical Chunks</div>
            <h2 className="text-2xl font-semibold text-slate-100 mt-0.5">
              Câu Tiếng Anh Thực Chiến Theo Chủ Đề
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Chọn chủ đề câu hôm nay"
              value={selectedTopic}
              onChange={(e) => onChangeTopic(e.target.value)}
              className="bg-[#1E293B] border border-slate-700 text-slate-100 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-sky-400"
            >
              {PRESET_DAILY_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-[#1E293B] border border-slate-700 rounded-lg">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeLevel(lvl)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedLevel === lvl
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRegenerateChunk}
              disabled={loadingChunk}
              className="px-3 py-2 bg-[#1E293B] hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingChunk ? 'animate-spin' : ''}`} />
              Câu khác
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Zone (Interactive Stage): Sentence, Highlighted Chunks, Audio & Mic */}
          <div className="lg:col-span-7 bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  {dailyChunk.topic} · Cấp độ {dailyChunk.level} · Bấm từ bất kỳ để tra cứu
                </span>
                {dailyChunk.memorized && (
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Đã thuộc hôm nay
                  </span>
                )}
              </div>

              {loadingChunk ? (
                <div className="py-10 space-y-3">
                  <div className="h-6 bg-slate-700/60 rounded w-11/12 animate-pulse" />
                  <div className="h-6 bg-slate-700/60 rounded w-3/4 animate-pulse" />
                  <div className="h-4 bg-slate-700/40 rounded w-1/2 animate-pulse" />
                </div>
              ) : (
                <>
                  <ClickableTranscript
                    text={dailyChunk?.sentenceEn || ''}
                    highlightPhrases={chunks.map((c) => c.phrase)}
                    isPlaying={isPlayingAudio}
                    progressRatio={audioProgress}
                    onWordClick={onLookupWord}
                    className="text-xl md:text-2xl font-medium leading-relaxed text-slate-50"
                  />

                  <div className="font-mono text-xs text-slate-400 break-words">{dailyChunk.ipa}</div>

                  <p className="text-sm md:text-base text-slate-200 leading-relaxed pt-1">
                    {dailyChunk.sentenceVi}
                  </p>

                  <p className="text-xs text-slate-400 leading-relaxed">{dailyChunk.contextNoteVi}</p>
                </>
              )}
            </div>

            {(errorMsg || dailyChunkError) && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg || dailyChunkError}</span>
                </div>
                {dailyChunkError && !errorMsg && onRetryDailyChunk && !loadingChunk && (
                  <button
                    type="button"
                    onClick={onRetryDailyChunk}
                    className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-100 font-medium rounded-lg cursor-pointer shrink-0"
                  >
                    Thử lại
                  </button>
                )}
              </div>
            )}

            {/* Playback & Mic Action Bar */}
            <div className="pt-4 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePlaySample(playbackRate)}
                  disabled={loadingChunk || isRecording}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  {isPlayingAudio ? 'Đang phát...' : 'Nghe mẫu'}
                </button>

                <button
                  type="button"
                  onClick={() => setPlaybackRate((r) => (r === 1.0 ? 0.75 : 1.0))}
                  className="px-3 py-2 bg-slate-800/70 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-mono tabular-nums rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {playbackRate === 0.75 ? '0.75x Chậm' : '1.0x Chuẩn'}
                </button>

                <div className="flex items-center gap-1 p-0.5 bg-slate-900/80 border border-slate-700 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const next: VoiceAccent = voiceAccent === 'US' ? 'UK' : 'US';
                      setVoiceAccent(next);
                      setVoicePreferences({ accent: next });
                    }}
                    className="px-2 py-1.5 rounded text-sky-300 hover:bg-slate-800 font-medium cursor-pointer"
                    title="Đổi giọng Anh-Mỹ / Anh-Anh"
                  >
                    {voiceAccent === 'US' ? 'US' : 'UK'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next: VoiceGender = voiceGender === 'female' ? 'male' : 'female';
                      setVoiceGender(next);
                      setVoicePreferences({ gender: next });
                    }}
                    className="px-2 py-1.5 rounded text-emerald-300 hover:bg-slate-800 font-medium cursor-pointer"
                    title="Đổi giọng Nữ / Nam"
                  >
                    {voiceGender === 'female' ? 'Nữ' : 'Nam'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleToggleRecord}
                  disabled={loadingChunk || isAnalyzing}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                    isRecording ? 'bg-rose-500 hover:bg-rose-400 text-white' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isRecording ? 'Dừng & Chấm điểm' : isAnalyzing ? 'Đang chấm âm...' : 'Đọc thử thuộc lòng'}
                </button>

                {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
              </div>

              <button
                type="button"
                onClick={() => onMarkMemorized(pronunciationResult?.score)}
                disabled={loadingChunk}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  dailyChunk.memorized
                    ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {dailyChunk.memorized ? 'Đã thuộc (+XP)' : 'Đánh dấu đã thuộc'}
              </button>
            </div>
          </div>

          {/* Right Zone (Control & Concept Deck): Chunk Breakdown + Pronunciation Feedback */}
          <div className="lg:col-span-5 bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 flex flex-col gap-5">
            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-400">
                Cụm Chunk thực tế trong câu ({chunks.length} cụm)
              </div>

              <div className="flex flex-wrap gap-1.5">
                {chunks.map((chunk, idx) => (
                  <button
                    key={chunk.phrase}
                    type="button"
                    onClick={() => setActiveChunkIndex(idx)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeChunkIndex === idx
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    {chunk.phrase}
                  </button>
                ))}
              </div>

              {currentChunk && (
                <div className="bg-slate-900/70 border border-slate-700/70 rounded-lg p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-base font-semibold text-sky-300">{currentChunk.phrase}</div>
                      <div className="text-sm text-slate-100 mt-0.5">{currentChunk.meaningVi}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveChunkPhrase(
                          currentChunk.phrase,
                          currentChunk.meaningVi,
                          currentChunk.exampleEn,
                          currentChunk.exampleVi,
                        );
                        setSavedPhrases((prev) => ({ ...prev, [currentChunk.phrase]: true }));
                      }}
                      className="px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {savedPhrases[currentChunk.phrase] ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                          Đã lưu
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5 text-sky-400" />
                          Lưu cụm
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{currentChunk.usageNoteVi}</p>

                  <div className="pt-2 border-t border-slate-800 text-xs space-y-1">
                    <div className="text-slate-200 font-medium">Ví dụ: "{currentChunk.exampleEn}"</div>
                    <div className="text-slate-400">{currentChunk.exampleVi}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-700/80 space-y-2.5">
              <div className="text-xs font-medium text-slate-400">
                {pronunciationResult ? 'Kết quả phát âm vừa đọc' : 'Mẹo phát âm câu hôm nay'}
              </div>

              {pronunciationResult ? (
                <PronunciationResultPanel
                  feedback={pronunciationResult}
                  recordedAudioUrl={recordedAudioUrl}
                  onPlaySample={() => handlePlaySample()}
                  onWordLookup={(w) => onLookupWord(w, dailyChunk.sentenceEn)}
                  compact
                />
              ) : (
                <p className="text-xs text-slate-300 leading-relaxed">{dailyChunk.pronunciationTipVi}</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
