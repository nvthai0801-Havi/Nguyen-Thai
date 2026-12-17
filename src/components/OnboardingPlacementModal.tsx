import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Mic,
  Square,
  Target,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES, PLACEMENT_QUESTIONS } from '../data/curriculum';
import { CefrLevel } from '../types';
import {
  apiPost,
  cancelActiveMicRecording,
  playTtsAudio,
  RecordingSession,
  startMicRecording,
} from '../utils/audio';
import { WaveformMeter } from './WaveformMeter';

interface OnboardingPlacementModalProps {
  open: boolean;
  initialDisplayName: string;
  initialGoal?: string;
  initialCategories?: string[];
  initialDailyGoalMinutes?: number;
  onClose: () => void;
  onComplete: (result: {
    displayName: string;
    learningGoal: string;
    preferredCategories: string[];
    dailyGoalMinutes: number;
    estimatedLevel: CefrLevel;
    recommendedTopicId: string;
  }) => Promise<void>;
}

const LEARNING_GOALS = [
  'Giao tiếp tự tin trong cuộc sống hằng ngày',
  'Thăng tiến công việc & họp hành nơi công sở',
  'Tiếng Anh kỹ thuật cho sản xuất & vận hành',
  'Phỏng vấn xin việc & phát triển sự nghiệp',
  'Du lịch, ăn uống & xử lý tình huống nước ngoài',
];

const LEVEL_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const OnboardingPlacementModal: React.FC<OnboardingPlacementModalProps> = ({
  open,
  initialDisplayName,
  initialGoal = LEARNING_GOALS[1],
  initialCategories = ['workplace', 'daily_life'],
  initialDailyGoalMinutes = 15,
  onClose,
  onComplete,
}) => {
  const [step, setStep] = useState<'profile' | 'goals' | 'placement' | 'result'>('profile');
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(initialDailyGoalMinutes);
  const [learningGoal, setLearningGoal] = useState(initialGoal);
  const [preferredCategories, setPreferredCategories] = useState<string[]>(initialCategories);

  // Placement Test State (Part 1: 10 G&V, Part 2: 10 R&L, Part 3: Speaking)
  const [part, setPart] = useState<'part1' | 'part2' | 'part3'>('part1');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [speakingPromptIdx, setSpeakingPromptIdx] = useState(0);
  const [speakingFallback, setSpeakingFallback] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [speakingResult, setSpeakingResult] = useState<{
    transcript: string;
    estimatedLevel: string;
    score: number;
    feedbackVi: string;
  } | null>(null);
  const [analyzingSpeaking, setAnalyzingSpeaking] = useState(false);
  const [estimatedLevel, setEstimatedLevel] = useState<CefrLevel>('B1');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const part1Questions = PLACEMENT_QUESTIONS.filter((q) => q.section === 'grammar_vocab');
  const part2Questions = PLACEMENT_QUESTIONS.filter((q) => q.section === 'reading_listening');
  const speakingPrompts = [
    'Introduce yourself, your current job or study, and why you want to improve your English.',
    'Describe a typical problem you face at work or in daily life and how you handle it.',
  ];

  const toggleCategory = (catId: string) => {
    setPreferredCategories((prev) =>
      prev.includes(catId) ? (prev.length > 1 ? prev.filter((c) => c !== catId) : prev) : [...prev, catId],
    );
  };

  const calculatePlacementResult = () => {
    let correctCount = 0;
    let weightedScore = 0;
    const weights: Record<CefrLevel, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

    for (const q of PLACEMENT_QUESTIONS) {
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
        weightedScore += weights[q.levelWeight];
      }
    }

    const ratio = weightedScore / 60; // max weighted = 4*(1+2+3+4+5) = 60
    let objLevel: CefrLevel = 'A1';
    if (ratio >= 0.8) objLevel = 'C1';
    else if (ratio >= 0.62) objLevel = 'B2';
    else if (ratio >= 0.44) objLevel = 'B1';
    else if (ratio >= 0.25) objLevel = 'A2';

    if (speakingResult) {
      const spIdx = LEVEL_ORDER.indexOf(speakingResult.estimatedLevel as CefrLevel);
      const objIdx = LEVEL_ORDER.indexOf(objLevel);
      if (spIdx >= 0) {
        const avgIdx = Math.round((spIdx + objIdx) / 2);
        objLevel = LEVEL_ORDER[avgIdx];
      }
    }

    setEstimatedLevel(objLevel);
    setStep('result');
    return { correctCount, objLevel };
  };

  const handleSpeakingMic = async () => {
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
    setAnalyzingSpeaking(true);
    try {
      const { audioBase64, mimeType } = await recorderSession.stop();
      setRecorderSession(null);
      const res = await apiPost<NonNullable<typeof speakingResult>>('/api/ai/placement-speaking', {
        promptEn: speakingPrompts[speakingPromptIdx],
        audioBase64,
        mimeType,
      });
      setSpeakingResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi đánh giá phần nói.');
    } finally {
      setAnalyzingSpeaking(false);
    }
  };

  const handleSpeakingText = async () => {
    if (!speakingFallback.trim()) return;
    setErrorMsg(null);
    setAnalyzingSpeaking(true);
    try {
      const res = await apiPost<NonNullable<typeof speakingResult>>('/api/ai/placement-speaking', {
        promptEn: speakingPrompts[speakingPromptIdx],
        textFallback: speakingFallback.trim(),
      });
      setSpeakingResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi đánh giá phần nói.');
    } finally {
      setAnalyzingSpeaking(false);
    }
  };

  const recommendedCatObj =
    CURRICULUM_CATEGORIES.find((c) => preferredCategories.includes(c.id)) || CURRICULUM_CATEGORIES[0];
  const recommendedTopic =
    recommendedCatObj.topics.find((t) => t.defaultLevel === estimatedLevel) || recommendedCatObj.topics[0];

  useEffect(() => {
    if (!open) {
      cancelActiveMicRecording();
      setIsRecording(false);
    }
    return () => {
      cancelActiveMicRecording();
    };
  }, [open]);

  const handleFinishOnboarding = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      await onComplete({
        displayName: displayName.trim() || 'Người học SuaSpeak',
        learningGoal,
        preferredCategories,
        dailyGoalMinutes,
        estimatedLevel,
        recommendedTopicId: recommendedTopic.id,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể lưu lộ trình học. Vui lòng thử lại.',
      );
    } finally {
      setSaving(false);
    }
  };

  const totalAnswered = Object.keys(answers).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 dark:bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-sky-700 dark:text-sky-300 font-medium">Thiết lập lộ trình & Kiểm tra trình độ</div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {step === 'profile' && 'Bước 1: Thiết lập hồ sơ cá nhân'}
              {step === 'goals' && 'Bước 2: Chọn mục tiêu & danh mục ưu tiên'}
              {step === 'placement' && 'Bước 3: Placement Test (Đánh giá trình độ đầu vào)'}
              {step === 'result' && 'Bước 4: Đề xuất Level & Tạo Learning Path'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {step === 'profile' && (
            <div className="space-y-5">
              <div className="flex items-start gap-3 bg-sky-50 dark:bg-[#1E293B] border border-sky-200 dark:border-slate-700/80 rounded-xl p-4">
                <UserCheck className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Hãy thiết lập thông tin cơ bản để SuaSpeak cá nhân hóa bài học và bảng xếp hạng của bạn.
                </p>
              </div>

              <label className="block space-y-1.5 text-xs">
                <span className="text-slate-700 dark:text-slate-300 font-medium">Tên hiển thị của bạn</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ví dụ: Minh Thái"
                  className="w-full bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
              </label>

              <div className="space-y-2">
                <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">Thời lượng luyện tập mục tiêu mỗi ngày</span>
                <div className="grid grid-cols-3 gap-3">
                  {[10, 15, 30].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDailyGoalMinutes(mins)}
                      className={`py-3 rounded-lg border text-sm font-mono tabular-nums cursor-pointer ${
                        dailyGoalMinutes === mins
                          ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-500 dark:border-sky-400 text-sky-800 dark:text-sky-200 font-semibold'
                          : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {mins} phút/ngày
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 'goals' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <Target className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  Mục tiêu học tiếng Anh chính của bạn
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {LEARNING_GOALS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setLearningGoal(g)}
                      className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${
                        learningGoal === g
                          ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-500 dark:border-sky-400 text-slate-900 dark:text-slate-100 font-medium'
                          : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Chọn các lĩnh vực muốn ưu tiên trong Learning Path (8 danh mục)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CURRICULUM_CATEGORIES.map((cat) => {
                    const active = preferredCategories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`text-left p-3 rounded-lg border text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-50 dark:bg-sky-500/15 border-sky-500 dark:border-sky-400 text-slate-900 dark:text-slate-100'
                            : 'bg-slate-50 dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {cat.number}. {cat.titleEn} — {cat.titleVi}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{cat.topics.length} chủ đề</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 'placement' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPart('part1')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      part === 'part1'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    1. Grammar & Vocab (10 câu)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPart('part2')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      part === 'part2'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    2. Reading & Listening (10 câu)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPart('part3')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      part === 'part3'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    3. Speaking (Tùy chọn)
                  </button>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Đã trả lời {totalAnswered}/20 câu
                </span>
              </div>

              {part === 'part1' && (
                <div className="space-y-4">
                  {part1Questions.map((q) => (
                    <div key={q.id} className="bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{q.prompt}</div>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">{q.levelWeight}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.choices.map((ch, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                            className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                              answers[q.id] === idx
                                ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-500 dark:border-sky-400 text-sky-900 dark:text-sky-100 font-medium'
                                : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}. {ch}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {part === 'part2' && (
                <div className="space-y-4">
                  {part2Questions.map((q) => (
                    <div key={q.id} className="bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{q.prompt}</div>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">{q.levelWeight}</span>
                      </div>

                      {q.listenText && (
                        <button
                          type="button"
                          onClick={() => playTtsAudio(q.listenText!)}
                          className="px-3.5 py-2 bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 border border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-200 text-xs font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                          Nghe đoạn audio câu này
                        </button>
                      )}

                      {q.readingPassage && (
                        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-xs text-slate-700 dark:text-slate-200 italic">
                          "{q.readingPassage}"
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2">
                        {q.choices.map((ch, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                            className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                              answers[q.id] === idx
                                ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-500 dark:border-sky-400 text-sky-900 dark:text-sky-100 font-medium'
                                : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}. {ch}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {part === 'part3' && (
                <div className="bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-4">
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    Phần nói ngắn giúp AI ước lượng phản xạ giao tiếp thực tế chính xác hơn (bạn có thể ghi âm hoặc nhập nhanh, hoặc bỏ qua nếu chưa tiện mở mic).
                  </div>

                  <div className="flex gap-2">
                    {speakingPrompts.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSpeakingPromptIdx(i);
                          setSpeakingResult(null);
                        }}
                        className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                          speakingPromptIdx === i
                            ? 'bg-[#243658] text-white border-[#243658] dark:bg-sky-500 dark:text-slate-950 dark:border-sky-400 font-semibold'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        Câu hỏi {i + 1}
                      </button>
                    ))}
                  </div>

                  <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg p-4 text-sm text-slate-900 dark:text-slate-100">
                    {speakingPrompts[speakingPromptIdx]}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSpeakingMic}
                      disabled={analyzingSpeaking}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer ${
                        isRecording
                          ? 'bg-rose-500 text-white'
                          : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                      }`}
                    >
                      {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      {isRecording ? 'Dừng & Đánh giá' : analyzingSpeaking ? 'Đang phân tích...' : 'Trả lời bằng micro'}
                    </button>
                    {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={speakingFallback}
                      onChange={(e) => setSpeakingFallback(e.target.value)}
                      placeholder="Hoặc gõ 2-3 câu tự giới thiệu bằng tiếng Anh..."
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={handleSpeakingText}
                      disabled={analyzingSpeaking || !speakingFallback.trim()}
                      className="px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 rounded-lg cursor-pointer"
                    >
                      Chấm câu này
                    </button>
                  </div>

                  {errorMsg && <div className="text-xs text-rose-600 dark:text-rose-300">{errorMsg}</div>}

                  {speakingResult && (
                    <div className="bg-emerald-50 dark:bg-slate-900/80 border border-emerald-300 dark:border-emerald-700/50 rounded-lg p-3.5 text-xs space-y-1">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Ước lượng phần nói: {speakingResult.estimatedLevel} ({speakingResult.score}/100)
                      </div>
                      <div className="text-slate-700 dark:text-slate-300">{speakingResult.feedbackVi}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 'result' && (
            <div className="space-y-5">
              <div className="bg-sky-50 dark:bg-[#1E293B] border border-sky-200 dark:border-sky-500/40 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-sky-700 dark:text-sky-300 font-medium">Kết quả ước lượng ban đầu</div>
                  <div className="text-3xl font-bold font-mono text-slate-900 dark:text-slate-50">Level {estimatedLevel}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed">
                    Lưu ý: Đây là trình độ ước lượng ban đầu từ bài kiểm tra nhanh. SuaSpeak sẽ tiếp tục điều chỉnh mức độ đề xuất theo kết quả thực hành Quiz, Speaking và Roleplay của bạn.
                  </p>
                </div>
                <Award className="w-12 h-12 text-amber-500 dark:text-amber-300 shrink-0" />
              </div>

              <div className="bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 space-y-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Lộ trình Learning Path đề xuất cho bạn</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Mục tiêu: {learningGoal} · {dailyGoalMinutes} phút/ngày</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {CURRICULUM_CATEGORIES.filter((c) => preferredCategories.includes(c.id)).map((c) => (
                    <div key={c.id} className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-xs space-y-1">
                      <div className="font-semibold text-sky-700 dark:text-sky-300">
                        {c.number}. {c.titleVi}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">{c.descriptionVi}</div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Bài học đầu tiên đề xuất: {recommendedTopic.titleVi} ({estimatedLevel})</span>
                </div>
              </div>

              {errorMsg && <div className="text-xs text-rose-600 dark:text-rose-300">{errorMsg}</div>}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          {step === 'profile' && (
            <>
              <button type="button" onClick={onClose} className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                Để sau
              </button>
              <button
                type="button"
                onClick={() => setStep('goals')}
                className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                Tiếp theo: Chọn mục tiêu
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {step === 'goals' && (
            <>
              <button
                type="button"
                onClick={() => setStep('profile')}
                className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Quay lại
              </button>
              <button
                type="button"
                onClick={() => setStep('placement')}
                className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                Vào Placement Test
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {step === 'placement' && (
            <>
              <button
                type="button"
                onClick={() => setStep('goals')}
                className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Quay lại
              </button>
              <div className="flex items-center gap-2">
                {part === 'part1' && (
                  <button
                    type="button"
                    onClick={() => setPart('part2')}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Sang Phần 2 (Reading & Listening)
                  </button>
                )}
                {part === 'part2' && (
                  <button
                    type="button"
                    onClick={() => setPart('part3')}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Sang Phần 3 (Speaking)
                  </button>
                )}
                <button
                  type="button"
                  onClick={calculatePlacementResult}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg cursor-pointer"
                >
                  Xem kết quả & Tạo Learning Path
                </button>
              </div>
            </>
          )}

          {step === 'result' && (
            <>
              <button
                type="button"
                onClick={() => setStep('placement')}
                className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Làm lại test
              </button>
              <button
                type="button"
                onClick={handleFinishOnboarding}
                disabled={saving}
                className="px-5 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                {saving ? 'Đang tạo lộ trình...' : 'Vào Trang chủ & Bắt đầu học'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
