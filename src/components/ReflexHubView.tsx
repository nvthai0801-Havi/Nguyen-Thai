import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Headphones,
  MessageSquare,
  Mic,
  PenLine,
  Plus,
  Search,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
import { getCategoryBentoStyle, getCategoryImage } from '../data/mediaImages';
import { CefrLevel, LanguageMode, ReflexTopicData, VoiceAccent, VoiceGender } from '../types';
import {
  addDaysToDateKey,
  apiPost,
  getLocalDateKey,
  getVoicePreferences,
  playTtsAudio,
  RecordingSession,
  setVoicePreferences,
  startMicRecording,
} from '../utils/audio';
import { CategoryArtwork, FeatureCardArtwork } from './MascotIllustrations';
import { WaveformMeter } from './WaveformMeter';

interface ReflexHubViewProps {
  topics: ReflexTopicData[];
  languageMode?: LanguageMode;
  onChangeLanguageMode?: (mode: LanguageMode) => void;
  onCreateAiTopic: (topic: ReflexTopicData) => Promise<void>;
  onCompleteTopicSession: (topicId: string, nextSessionsCompleted: number, nextReviewDate: string) => Promise<void>;
}

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const FILTER_LEVELS: Array<'ALL' | CefrLevel> = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'];

export const ReflexHubView: React.FC<ReflexHubViewProps> = ({
  topics,
  languageMode: propLanguageMode,
  onChangeLanguageMode,
  onCreateAiTopic,
  onCompleteTopicSession,
}) => {
  const initialVoice = getVoicePreferences();
  const todayKey = getLocalDateKey();

  // Directory Filters
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<'ALL' | CefrLevel>('ALL');
  const [filterMode, setFilterMode] = useState<'all' | 'due' | 'mastered'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Voice Preferences
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(initialVoice.accent);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(initialVoice.gender);

  // Active Practice State
  const [activeTopic, setActiveTopic] = useState<ReflexTopicData | null>(null);
  const [subTab, setSubTab] = useState<'listening' | 'qa' | 'sentence'>('listening');
  const [adaptingLevel, setAdaptingLevel] = useState<string | null>(null);

  // AI Topic Generator State
  const [showCreator, setShowCreator] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [levelInput, setLevelInput] = useState<CefrLevel>('B1');
  const [categoryInput, setCategoryInput] = useState<string>('daily_life');
  const [creating, setCreating] = useState(false);

  // Listening Drill State
  const [listeningIdx, setListeningIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [listeningDone, setListeningDone] = useState(false);
  const [listeningDisplayMode, setListeningDisplayMode] = useState<'bilingual' | 'en'>(
    propLanguageMode === 'english_only' ? 'en' : 'bilingual',
  );

  useEffect(() => {
    if (propLanguageMode) {
      setListeningDisplayMode(propLanguageMode === 'english_only' ? 'en' : 'bilingual');
    }
  }, [propLanguageMode]);

  // Topic Q&A State
  const [qaIdx, setQaIdx] = useState(0);
  const [qaMessages, setQaMessages] = useState<Array<{ role: 'ai' | 'user'; text: string; note?: string; upgrade?: string }>>([]);
  const [qaTextInput, setQaTextInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaDone, setQaDone] = useState(false);

  // Sentence Building State
  const [sentIdx, setSentIdx] = useState(0);
  const [sentenceInput, setSentenceInput] = useState('');
  const [sentenceResult, setSentenceResult] = useState<{
    submittedSentence: string;
    score: number;
    isNatural: boolean;
    grammarAndContextVi: string;
    correctedEn: string;
    nativeAlternativeEn: string;
  } | null>(null);
  const [checkingSentence, setCheckingSentence] = useState(false);
  const [sentenceDone, setSentenceDone] = useState(false);

  // Mic state shared
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completingSession, setCompletingSession] = useState(false);
  const [sessionToast, setSessionToast] = useState<string | null>(null);

  const isTopicDue = (t: ReflexTopicData) =>
    t.sessionsCompleted < 3 && (t.sessionsCompleted === 0 || t.nextReviewDate <= todayKey);

  const dueTopics = topics.filter(isTopicDue);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topics.filter((t) => {
      if (selectedCategoryId !== 'ALL' && (t.categoryId || 'daily_life') !== selectedCategoryId) {
        return false;
      }
      if (levelFilter !== 'ALL' && t.level !== levelFilter) return false;
      if (filterMode === 'due' && !isTopicDue(t)) return false;
      if (filterMode === 'mastered' && t.sessionsCompleted < 3) return false;
      if (q) {
        const hitVi = t.titleVi.toLowerCase().includes(q);
        const hitEn = t.title.toLowerCase().includes(q);
        const hitCtx = t.contextVi.toLowerCase().includes(q);
        if (!hitVi && !hitEn && !hitCtx) return false;
      }
      return true;
    });
  }, [topics, selectedCategoryId, levelFilter, filterMode, searchQuery, todayKey]);

  const updateAccent = (accent: VoiceAccent) => {
    setVoiceAccent(accent);
    setVoicePreferences({ accent });
  };

  const updateGender = (gender: VoiceGender) => {
    setVoiceGender(gender);
    setVoicePreferences({ gender });
  };

  const openTopic = (t: ReflexTopicData) => {
    setActiveTopic(t);
    setSubTab('listening');
    setListeningIdx(0);
    setSelectedChoice(null);
    setListeningDone(false);

    setQaIdx(0);
    const firstPrompt = t.qaPrompts[0];
    setQaMessages(
      firstPrompt ? [{ role: 'ai', text: firstPrompt.questionEn, note: firstPrompt.questionVi }] : [],
    );
    setQaDone(false);

    setSentIdx(0);
    setSentenceInput('');
    setSentenceResult(null);
    setSentenceDone(false);
    setErrorMsg(null);
    setSessionToast(null);
  };

  const handleOpenOrAdaptLevel = async (baseTopic: ReflexTopicData, targetLevel: CefrLevel) => {
    if (baseTopic.level === targetLevel) {
      openTopic(baseTopic);
      return;
    }

    // Reuse an existing variant if already generated/available
    const existingVariant = topics.find(
      (item) =>
        item.level === targetLevel &&
        (item.title.toLowerCase() === baseTopic.title.toLowerCase() ||
          item.topicKey === `${baseTopic.topicKey}-${targetLevel}`),
    );
    if (existingVariant) {
      openTopic(existingVariant);
      return;
    }

    setErrorMsg(null);
    setAdaptingLevel(`${baseTopic.id}-${targetLevel}`);
    try {
      const catMeta = CURRICULUM_CATEGORIES.find((c) => c.id === baseTopic.categoryId);
      const res = await apiPost<{
        title: string;
        titleVi: string;
        contextVi: string;
        listeningItems: ReflexTopicData['listeningItems'];
        qaPrompts: ReflexTopicData['qaPrompts'];
        sentenceTasks: ReflexTopicData['sentenceTasks'];
      }>('/api/ai/generate-reflex-topic', {
        topic: `${baseTopic.titleVi} (${baseTopic.title}) - lĩnh vực ${catMeta?.titleVi || ''}`,
        level: targetLevel,
      });

      const variantId = `${baseTopic.topicKey || baseTopic.id}-${targetLevel}`;
      const adapted: ReflexTopicData = {
        id: variantId,
        topicKey: variantId,
        categoryId: baseTopic.categoryId || 'daily_life',
        imageUrl: baseTopic.imageUrl || getCategoryImage(baseTopic.categoryId),
        title: res.title || baseTopic.title,
        titleVi: res.titleVi || baseTopic.titleVi,
        contextVi: res.contextVi || baseTopic.contextVi,
        level: targetLevel,
        isAiGenerated: true,
        sessionsCompleted: 0,
        nextReviewDate: todayKey,
        lastStudiedDate: '',
        listeningItems: res.listeningItems,
        qaPrompts: res.qaPrompts,
        sentenceTasks: res.sentenceTasks,
      };
      await onCreateAiTopic(adapted);
      openTopic(adapted);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : `Không thể tạo phiên bản cấp độ ${targetLevel}.`);
    } finally {
      setAdaptingLevel(null);
    }
  };

  const handleGenerateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim()) return;
    setErrorMsg(null);
    setCreating(true);
    try {
      const res = await apiPost<{
        title: string;
        titleVi: string;
        contextVi: string;
        listeningItems: ReflexTopicData['listeningItems'];
        qaPrompts: ReflexTopicData['qaPrompts'];
        sentenceTasks: ReflexTopicData['sentenceTasks'];
      }>('/api/ai/generate-reflex-topic', {
        topic: topicInput.trim(),
        level: levelInput,
      });

      const id = `reflex-${Date.now()}`;
      const newTopic: ReflexTopicData = {
        id,
        topicKey: id,
        categoryId: categoryInput,
        imageUrl: getCategoryImage(categoryInput),
        title: res.title,
        titleVi: res.titleVi,
        contextVi: res.contextVi,
        level: levelInput,
        isAiGenerated: true,
        sessionsCompleted: 0,
        nextReviewDate: todayKey,
        lastStudiedDate: '',
        listeningItems: res.listeningItems,
        qaPrompts: res.qaPrompts,
        sentenceTasks: res.sentenceTasks,
      };
      await onCreateAiTopic(newTopic);
      setTopicInput('');
      setShowCreator(false);
      openTopic(newTopic);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo chủ đề phản xạ bằng AI.');
    } finally {
      setCreating(false);
    }
  };

  const handleAnswerListening = (choiceIdx: number) => {
    if (selectedChoice !== null || !activeTopic) return;
    setSelectedChoice(choiceIdx);
    if (listeningIdx >= activeTopic.listeningItems.length - 1) {
      setListeningDone(true);
    }
  };

  const submitQaAnswer = async (payload: { audioBase64?: string; mimeType?: string; userText?: string }) => {
    if (!activeTopic) return;
    const currentPrompt = activeTopic.qaPrompts[qaIdx] || activeTopic.qaPrompts[0];
    setQaLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiPost<{
        userTranscript: string;
        score: number;
        feedbackVi: string;
        upgradedAnswerEn: string;
        followUpQuestionEn: string;
        followUpQuestionVi: string;
      }>('/api/ai/topic-qa', {
        topicTitle: activeTopic.title,
        level: activeTopic.level,
        currentQuestionEn: currentPrompt.questionEn,
        history: qaMessages.map((m) => ({ role: m.role, text: m.text })),
        ...payload,
      });

      setQaMessages((prev) => [
        ...prev,
        {
          role: 'user',
          text: res.userTranscript,
          note: `Điểm phản xạ ${res.score}/100 · ${res.feedbackVi}`,
          upgrade: res.upgradedAnswerEn,
        },
        {
          role: 'ai',
          text: res.followUpQuestionEn,
          note: res.followUpQuestionVi,
        },
      ]);
      setQaTextInput('');
      setQaDone(true);
      playTtsAudio(res.followUpQuestionEn, { accent: voiceAccent, gender: voiceGender }).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi xử lý AI hỏi đáp.');
    } finally {
      setQaLoading(false);
    }
  };

  const submitSentenceCheck = async (payload: { userSentence?: string; audioBase64?: string; mimeType?: string }) => {
    if (!activeTopic) return;
    const task = activeTopic.sentenceTasks[sentIdx];
    if (!task) return;
    setCheckingSentence(true);
    setErrorMsg(null);
    try {
      const res = await apiPost<NonNullable<typeof sentenceResult>>('/api/ai/sentence-check', {
        situationVi: task.situationVi,
        targetChunks: task.targetChunks,
        level: activeTopic.level,
        ...payload,
      });
      setSentenceResult(res);
      setSentenceDone(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi kiểm tra đặt câu.');
    } finally {
      setCheckingSentence(false);
    }
  };

  const toggleMicFor = async (target: 'qa' | 'sentence') => {
    setErrorMsg(null);
    if (!isRecording) {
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
    try {
      const { audioBase64, mimeType } = await recorderSession.stop();
      setRecorderSession(null);
      if (target === 'qa') {
        await submitQaAnswer({ audioBase64, mimeType });
      } else {
        await submitSentenceCheck({ audioBase64, mimeType });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi xử lý âm thanh.');
    }
  };

  const handleCompleteStudySession = async () => {
    if (!activeTopic) return;
    if (activeTopic.sessionsCompleted >= 3) return;
    setCompletingSession(true);
    setErrorMsg(null);
    try {
      const nextCount = Math.min(3, activeTopic.sessionsCompleted + 1);
      const nextReview = nextCount < 3 ? addDaysToDateKey(todayKey, 1) : todayKey;
      await onCompleteTopicSession(activeTopic.id, nextCount, nextReview);
      setActiveTopic({
        ...activeTopic,
        sessionsCompleted: nextCount,
        lastStudiedDate: todayKey,
        nextReviewDate: nextReview,
      });
      setSessionToast(
        nextCount < 3
          ? `Đã hoàn thành Buổi ${nextCount}/3! Hệ thống sẽ nhắc bạn ôn lại chủ đề này vào ngày mai (${nextReview}).`
          : 'Xuất sắc! Bạn đã hoàn thành đủ 3/3 buổi ôn tập cho chủ đề này.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể cập nhật tiến độ ôn tập.');
    } finally {
      setCompletingSession(false);
    }
  };

  // =========================================================================
  // VIEW 1: 8 CATEGORIES × 10 TOPICS REFLEX DIRECTORY (A1–C1)
  // =========================================================================
  if (!activeTopic) {
    return (
      <div className="space-y-8">
        {/* Airy Bento EdTech Hero Banner */}
        <section className="hero-grid-bg rounded-3xl border border-slate-200/80 dark:border-slate-800 px-5 py-6 md:px-8 md:py-7 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-[#E0F2FE] dark:bg-cyan-950/45 border border-cyan-200/80 dark:border-cyan-800/60 items-center justify-center shrink-0 p-1.5">
                <FeatureCardArtwork variant="reflex" />
              </div>
              <div className="space-y-2">
                <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                  Shadowing và Phản xạ · 8 Chủ đề × 10 bài chuyên sâu đủ cấp độ A1–C1 · Lặp lại 3 buổi
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#243658] dark:text-slate-50 tracking-tight leading-snug">
                  <span className="inline-block bg-[#FDE047] dark:bg-amber-400 text-[#1E293B] px-2.5 py-0.5 rounded-lg -rotate-1 mr-1.5">
                    Phản Xạ
                  </span>
                  Nghe · AI Hỏi Đáp · Đặt Câu Theo Ngữ Cảnh
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Luyện 8 lĩnh vực giao tiếp trọng tâm, mỗi chủ đề gồm 10 tình huống trải dài từ A1 đến C1 và cho phép đổi cấp độ linh hoạt A1–C1 theo mục tiêu của bạn.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex items-center gap-1 bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 p-1 rounded-xl text-xs shadow-xs">
                <button
                  type="button"
                  onClick={() => updateAccent('US')}
                  className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                    voiceAccent === 'US'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  US
                </button>
                <button
                  type="button"
                  onClick={() => updateAccent('UK')}
                  className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                    voiceAccent === 'UK'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  UK
                </button>
                <button
                  type="button"
                  onClick={() => updateGender(voiceGender === 'female' ? 'male' : 'female')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 font-medium cursor-pointer"
                >
                  {voiceGender === 'female' ? 'Giọng Nữ' : 'Giọng Nam'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowCreator((v) => !v)}
                className="px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Tạo bài bằng AI
              </button>
            </div>
          </div>
        </section>

        {/* AI Topic Creator */}
        {showCreator && (
          <form
            onSubmit={handleGenerateTopic}
            className="bg-white dark:bg-[#1E293B] border border-sky-200 dark:border-sky-500/40 rounded-xl p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-700 dark:text-sky-300">
              <Sparkles className="w-4 h-4" />
              AI Tự Tạo Bộ Bài Tập Phản Xạ Theo Chủ Đề & Cấp Độ
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Nhập chủ đề muốn luyện (VD: Báo cáo lỗi sản phẩm với khách Nhật, Đàm phán gia hạn hợp đồng...)"
                className="md:col-span-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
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
                className="md:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
              >
                {CEFR_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    Cấp độ {l}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={creating || !topicInput.trim()}
                className="md:col-span-2 px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {creating ? 'Đang tạo...' : 'Tạo bài học'}
              </button>
            </div>
            {errorMsg && <div className="text-xs text-rose-600 dark:text-rose-300">{errorMsg}</div>}
          </form>
        )}

        {/* Due Today Highlight Banner */}
        {dueTopics.length > 0 && (
          <div className="bg-[#FEF3C7]/90 dark:bg-amber-950/35 border-2 border-[#243658] dark:border-amber-400/70 shadow-[0_3px_0_#243658] dark:shadow-none rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CalendarClock className="w-5 h-5 text-[#243658] dark:text-amber-300 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-[#1E293B] dark:text-amber-200">
                  Có <span className="font-mono tabular-nums">{dueTopics.length}</span> chủ đề sẵn sàng luyện / đến hạn ôn hôm nay
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                  Học lặp lại đủ 3 buổi qua các ngày kế tiếp giúp phản xạ nghe hiểu và bật câu thành thói quen tự nhiên.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openTopic(dueTopics[0])}
              className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Bắt đầu: {dueTopics[0].titleVi}
            </button>
          </div>
        )}

        {/* 8 Pastel Bento Domain Cards */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#243658] dark:text-slate-100">
              8 Chủ đề chuyên sâu (10 bài mỗi chủ đề · tổng {topics.length} bộ bài)
            </h2>
            <button
              type="button"
              onClick={() => setSelectedCategoryId('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                selectedCategoryId === 'ALL'
                  ? 'bg-[#243658] text-white border-[#243658] dark:bg-sky-500 dark:text-slate-950 dark:border-sky-400 font-semibold'
                  : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Tất cả 8 chủ đề ({topics.length})
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {CURRICULUM_CATEGORIES.map((cat) => {
              const catTopics = topics.filter((t) => (t.categoryId || 'daily_life') === cat.id);
              const doneSessions = catTopics.reduce((sum, t) => sum + t.sessionsCompleted, 0);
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
                    <div className="text-right font-mono tabular-nums leading-tight">
                      <div className={`text-[11px] font-bold ${bento.badgeText}`}>
                        0{cat.number} · {catTopics.length} bài
                      </div>
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold mt-0.5">
                        {doneSessions}/{catTopics.length * 3}
                      </div>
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

        {/* Filters Row: Status + CEFR Level + Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
              {[
                { id: 'all', label: `Tất cả (${topics.length})` },
                { id: 'due', label: `Cần ôn (${dueTopics.length})` },
                { id: 'mastered', label: `Đã xong 3 buổi (${topics.filter((t) => t.sessionsCompleted >= 3).length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id as typeof filterMode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filterMode === tab.id
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-fit">
              {FILTER_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                    levelFilter === lvl
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lvl === 'ALL' ? 'A1–C1' : lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full xl:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm chủ đề phản xạ..."
              className="w-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Topic Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTopics.map((topic) => {
            const due = isTopicDue(topic);
            const mastered = topic.sessionsCompleted >= 3;
            const catMeta = CURRICULUM_CATEGORIES.find((c) => c.id === topic.categoryId);
            const bento = getCategoryBentoStyle(topic.categoryId);
            return (
              <div
                key={topic.id}
                className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#243658] dark:hover:border-sky-400 transition-all hover:-translate-y-0.5 shadow-xs"
              >
                <div>
                  <div className={`px-5 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-700/80 ${bento.pastelBg}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CategoryArtwork categoryId={topic.categoryId || 'daily_life'} className="w-8 h-8 shrink-0" />
                      <div className="text-xs truncate">
                        <span className={`font-mono font-bold ${bento.badgeText}`}>{topic.level}</span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {' · '}
                          {catMeta?.titleVi || (topic.isAiGenerated ? 'AI biên soạn' : 'Chủ đề chuẩn')}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <span
                        className={`text-xs font-mono tabular-nums font-bold ${
                          mastered ? 'text-emerald-700 dark:text-emerald-300' : due ? 'text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Buổi {topic.sessionsCompleted}/3
                      </span>
                      {mastered ? (
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          Đã hoàn thành
                        </span>
                      ) : topic.sessionsCompleted > 0 ? (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" />
                          Đang làm dở
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <h3 className="text-base font-bold text-[#243658] dark:text-slate-100">{topic.titleVi}</h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{topic.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{topic.contextVi}</p>

                    {/* 3-session progress bars */}
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full ${
                            topic.sessionsCompleted >= step ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>

                    {/* Quick CEFR A1-C1 switcher per card */}
                    <div className="pt-1 flex flex-wrap items-center gap-1">
                      <span className="text-[11px] text-slate-500 mr-1">Cấp độ:</span>
                      {CEFR_LEVELS.map((lvl) => {
                        const isBusy = adaptingLevel === `${topic.id}-${lvl}`;
                        const isNative = topic.level === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            disabled={adaptingLevel !== null}
                            onClick={() => handleOpenOrAdaptLevel(topic, lvl)}
                            className={`px-1.5 py-0.5 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                              isNative
                                ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-400 dark:border-sky-400/70 text-sky-700 dark:text-sky-200 font-semibold'
                                : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-400 dark:hover:border-slate-500'
                            }`}
                            title={isNative ? `Mở bài chuẩn ${lvl}` : `Chuyển & luyện chủ đề này ở cấp ${lvl}`}
                          >
                            {isBusy ? '...' : lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-1">
                  <button
                    type="button"
                    onClick={() => openTopic(topic)}
                    className={`w-full px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      due
                        ? 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {mastered
                      ? 'Xem lại & luyện thêm'
                      : topic.sessionsCompleted === 0
                        ? `Luyện ngay (${topic.level} · Buổi 1/3)`
                        : `Ôn tập Buổi ${topic.sessionsCompleted + 1}/3`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredTopics.length === 0 && (
          <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Không tìm thấy bài phản xạ khớp bộ lọc hiện tại.
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ACTIVE REFLEX SANDBOX (LISTENING | AI Q&A | SENTENCE BUILDING)
  // =========================================================================
  const currentListening = activeTopic.listeningItems[listeningIdx] || activeTopic.listeningItems[0];
  const currentSentenceTask = activeTopic.sentenceTasks[sentIdx] || activeTopic.sentenceTasks[0];
  const currentQaPrompt = activeTopic.qaPrompts[qaIdx] || activeTopic.qaPrompts[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setActiveTopic(null)}
            className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className={`w-11 h-11 rounded-xl ${getCategoryBentoStyle(activeTopic.categoryId).pastelBg} border border-slate-200/80 dark:border-slate-700 hidden sm:flex items-center justify-center shrink-0`}>
            <CategoryArtwork categoryId={activeTopic.categoryId || 'daily_life'} className="w-8 h-8" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">{activeTopic.level}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-300">
                Buổi {activeTopic.sessionsCompleted}/3
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Giọng {voiceAccent} {voiceGender === 'female' ? 'Nữ' : 'Nam'}
              </span>
            </div>
            <h2 className="text-lg md:text-xl font-semibold text-slate-900 dark:text-slate-100">{activeTopic.titleVi}</h2>
          </div>
        </div>

        {/* Level Adapt + 3 Sub-Skill Tabs */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg">
            {CEFR_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                disabled={adaptingLevel !== null}
                onClick={() => handleOpenOrAdaptLevel(activeTopic, lvl)}
                className={`px-2 py-1 text-[11px] font-mono rounded cursor-pointer ${
                  activeTopic.level === lvl
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {adaptingLevel === `${activeTopic.id}-${lvl}` ? '...' : lvl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setSubTab('listening')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                subTab === 'listening'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              1. Nghe hiểu
              {listeningDone && <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-600" />}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('qa')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                subTab === 'qa'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              2. AI Hỏi đáp
              {qaDone && <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-600" />}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('sentence')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                subTab === 'sentence'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              3. Đặt câu
              {sentenceDone && <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-600" />}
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

      {sessionToast && (
        <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700/70 rounded-lg p-3.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{sessionToast}</span>
        </div>
      )}

      {/* SUB-TAB 1: LISTENING DRILL */}
      {subTab === 'listening' && currentListening && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Câu nghe <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{listeningIdx + 1}/{activeTopic.listeningItems.length}</span>
            </span>
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900/70 p-0.5">
              <button
                type="button"
                onClick={() => {
                  setListeningDisplayMode('bilingual');
                  onChangeLanguageMode?.('bilingual');
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  listeningDisplayMode === 'bilingual'
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Song ngữ (Anh - Việt)
              </button>
              <button
                type="button"
                onClick={() => {
                  setListeningDisplayMode('en');
                  onChangeLanguageMode?.('english_only');
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  listeningDisplayMode === 'en'
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Chỉ tiếng Anh
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => playTtsAudio(currentListening.spokenEn, { accent: voiceAccent, gender: voiceGender })}
              className="px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Nghe câu thoại ({voiceAccent} · {voiceGender === 'female' ? 'Nữ' : 'Nam'})
            </button>
            <button
              type="button"
              onClick={() =>
                playTtsAudio(currentListening.spokenEn, {
                  accent: voiceAccent,
                  gender: voiceGender,
                  playbackRate: 0.75,
                })
              }
              className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-mono rounded-lg cursor-pointer"
            >
              Nghe chậm 0.75x
            </button>
          </div>

          <div className="space-y-1">
            {currentListening.promptEn ? (
              <>
                <div className="text-base font-medium text-slate-900 dark:text-slate-100">{currentListening.promptEn}</div>
                {(listeningDisplayMode === 'bilingual' || selectedChoice !== null) && (
                  <div className="text-xs text-slate-500 dark:text-slate-400">{currentListening.promptVi}</div>
                )}
              </>
            ) : (
              <div className="text-base font-medium text-slate-900 dark:text-slate-100">{currentListening.promptVi}</div>
            )}
          </div>

          <div className="space-y-2.5">
            {currentListening.choices.map((choice, idx) => {
              const enChoice = currentListening.choicesEn?.[idx];
              const isSelected = selectedChoice === idx;
              const isCorrect = idx === currentListening.correctIndex;
              let style = 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-sky-500/60';
              if (selectedChoice !== null) {
                if (isCorrect) style = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                else if (isSelected) style = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAnswerListening(idx)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${style}`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0 mt-0.5">{String.fromCharCode(65 + idx)}.</span>
                    {enChoice ? (
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-medium leading-snug">{enChoice}</div>
                        {(listeningDisplayMode === 'bilingual' || selectedChoice !== null) && (
                          <div
                            className={`text-xs leading-snug ${
                              selectedChoice !== null && (isCorrect || isSelected)
                                ? 'opacity-85'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {choice}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="leading-snug">{choice}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedChoice !== null && (
            <div className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-2">
              <div className="text-xs font-mono text-sky-700 dark:text-sky-300">Câu đã nghe: "{currentListening.spokenEn}"</div>
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{currentListening.explanationVi}</p>
              <div className="pt-1 flex justify-end">
                {listeningIdx < activeTopic.listeningItems.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setListeningIdx((i) => i + 1);
                      setSelectedChoice(null);
                    }}
                    className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                  >
                    Câu tiếp theo
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubTab('qa')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                  >
                    Sang phần 2: AI Hỏi đáp
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: AI TOPIC Q&A */}
      {subTab === 'qa' && currentQaPrompt && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 flex flex-col justify-between gap-4 min-h-[400px] shadow-xs">
            <div className="space-y-3 overflow-y-auto max-h-80 pr-1">
              {qaMessages.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-xl p-3.5 border text-sm space-y-1.5 ${
                      m.role === 'user'
                        ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-200 dark:border-sky-500/40 text-slate-900 dark:text-slate-100'
                        : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span>{m.text}</span>
                      {m.role === 'ai' && (
                        <button
                          type="button"
                          onClick={() => playTtsAudio(m.text, { accent: voiceAccent, gender: voiceGender })}
                          className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-300 shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {m.note && <div className="text-xs text-slate-500 dark:text-slate-400">{m.note}</div>}
                    {m.upgrade && (
                      <div className="text-xs text-emerald-700 dark:text-emerald-300">Gợi ý diễn đạt tự nhiên hơn: "{m.upgrade}"</div>
                    )}
                  </div>
                </div>
              ))}
              {qaLoading && <div className="text-xs text-sky-700 dark:text-sky-300">AI đang phản hồi và đặt câu hỏi tiếp...</div>}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={() => toggleMicFor('qa')}
                disabled={qaLoading}
                className={`px-4 py-2.5 text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                  isRecording
                    ? 'bg-rose-500 text-white'
                    : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                }`}
              >
                {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {isRecording ? 'Dừng & Gửi câu trả lời' : 'Nói phản xạ'}
              </button>
              {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (qaTextInput.trim()) submitQaAnswer({ userText: qaTextInput.trim() });
                }}
                className="flex-1 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={qaTextInput}
                  onChange={(e) => setQaTextInput(e.target.value)}
                  placeholder="Hoặc gõ nhanh câu trả lời..."
                  className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={qaLoading || !qaTextInput.trim()}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Cụm từ gợi ý cho chủ đề ({qaIdx + 1}/{activeTopic.qaPrompts.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {currentQaPrompt.targetChunks.map((chunk) => (
                <span
                  key={chunk}
                  className="text-xs font-mono text-sky-700 dark:text-sky-300 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-md"
                >
                  {chunk}
                </span>
              ))}
            </div>
            <div className="pt-2 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">Chuyển câu hỏi chủ đề khác:</div>
              <div className="flex flex-wrap gap-1.5">
                {activeTopic.qaPrompts.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setQaIdx(i);
                      setQaMessages([{ role: 'ai', text: p.questionEn, note: p.questionVi }]);
                    }}
                    className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                      qaIdx === i
                        ? 'bg-[#243658] text-white border-[#243658] dark:bg-sky-500 dark:text-slate-950 dark:border-sky-400 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Câu hỏi {i + 1}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSubTab('sentence')}
              className="w-full px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Sang phần 3: Đặt câu tình huống
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CONTEXTUAL SENTENCE BUILDING */}
      {subTab === 'sentence' && currentSentenceTask && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Tình huống đặt câu{' '}
              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {sentIdx + 1}/{activeTopic.sentenceTasks.length}
              </span>
            </span>
            <div className="flex items-center gap-1.5">
              {activeTopic.sentenceTasks.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSentIdx(i);
                    setSentenceInput('');
                    setSentenceResult(null);
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-mono cursor-pointer ${
                    sentIdx === i
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  #{i + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/70 rounded-xl p-5 space-y-3">
            <div className="text-base font-medium text-slate-900 dark:text-slate-100">{currentSentenceTask.situationVi}</div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Từ khóa / Chunk gợi ý:</span>
              {currentSentenceTask.targetChunks.map((c) => (
                <span key={c} className="font-mono text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded">
                  {c}
                </span>
              ))}
            </div>
            <div className="text-xs text-amber-700 dark:text-amber-300/90">Gợi ý ngữ pháp: {currentSentenceTask.grammarFocusVi}</div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="text"
              value={sentenceInput}
              onChange={(e) => setSentenceInput(e.target.value)}
              placeholder="Viết câu tiếng Anh của bạn theo tình huống trên..."
              className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => sentenceInput.trim() && submitSentenceCheck({ userSentence: sentenceInput.trim() })}
              disabled={checkingSentence || !sentenceInput.trim()}
              className="px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {checkingSentence ? 'Đang chấm...' : 'Kiểm tra câu'}
            </button>
            <button
              type="button"
              onClick={() => toggleMicFor('sentence')}
              disabled={checkingSentence}
              className={`px-4 py-2.5 text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                isRecording
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100'
              }`}
            >
              {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4 text-sky-600 dark:text-sky-400" />}
              {isRecording ? 'Dừng & Chấm' : 'Nói câu'}
            </button>
            {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
          </div>

          {sentenceResult && (
            <div className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Câu của bạn: "{sentenceResult.submittedSentence}"
                </span>
                <span className="text-2xl font-semibold font-mono tabular-nums text-sky-700 dark:text-sky-300">
                  {sentenceResult.score}/100
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{sentenceResult.grammarAndContextVi}</p>
              <div className="text-xs text-emerald-700 dark:text-emerald-300">
                Câu chuẩn xác: "{sentenceResult.correctedEn}"
              </div>
              <div className="text-xs text-sky-700 dark:text-sky-300 flex items-center gap-2">
                <span>Người bản ngữ hay nói: "{sentenceResult.nativeAlternativeEn}"</span>
                <button
                  type="button"
                  onClick={() =>
                    playTtsAudio(sentenceResult.nativeAlternativeEn, {
                      accent: voiceAccent,
                      gender: voiceGender,
                    })
                  }
                  className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-300 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Footer Session Completion Bar */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            Chu kỳ ghi nhớ 3 buổi cho chủ đề "{activeTopic.titleVi}"
          </div>
          <div>
            {activeTopic.sessionsCompleted < 3
              ? `Hoàn thành buổi hôm nay để ghi nhận Buổi ${activeTopic.sessionsCompleted + 1}/3 và hẹn lịch nhắc ôn lại vào ngày mai.`
              : 'Chủ đề này đã hoàn thành trọn vẹn 3 buổi ôn tập.'}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCompleteStudySession}
          disabled={completingSession || activeTopic.sessionsCompleted >= 3}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          {activeTopic.sessionsCompleted >= 3
            ? 'Đã hoàn thành 3/3 buổi'
            : completingSession
              ? 'Đang lưu...'
              : `Hoàn tất Buổi ${activeTopic.sessionsCompleted + 1}/3 (+40 XP)`}
        </button>
      </div>
    </div>
  );
};
