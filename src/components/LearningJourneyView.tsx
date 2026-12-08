import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Layers,
  Mic,
  Pause,
  Send,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CURATED_STRUCTURED_LESSONS, CURRICULUM_CATEGORIES } from '../data/curriculum';
import { getCuratedStructuredLesson } from '../data/curatedLessons';
import {
  CefrLevel,
  CurriculumCategory,
  CurriculumTopic,
  LessonProgressRecord,
  MistakeReviewRecord,
  PracticeSessionRecord,
  PronunciationFeedback,
  RoleplayRubric,
  RoleplayTurn,
  SavedWordRecord,
  StructuredLessonData,
  VoiceAccent,
} from '../types';
import {
  apiPost,
  getVoicePreferences,
  playTtsAudio,
  RecordingSession,
  setVoicePreferences,
  startMicRecording,
  stopActiveAudio,
} from '../utils/audio';
import { ClickableTranscript } from './ClickableTranscript';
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
  onSaveWord,
  onSaveMistake,
  onSaveLessonProgress,
  onSaveRoleplaySession,
  onLookupWord,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CurriculumCategory | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(recommendedLevel);
  const [activeLesson, setActiveLesson] = useState<StructuredLessonData | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [step, setStep] = useState<LessonStep>('intro');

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

  // Roleplay state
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
  const [playingDialogueAll, setPlayingDialogueAll] = useState(false);
  const [activeDialogueLineIdx, setActiveDialogueLineIdx] = useState<number | null>(null);
  const dialogueSeqTokenRef = useRef(0);
  const lessonCacheRef = useRef<Record<string, StructuredLessonData>>({});
  const [lastRetryTarget, setLastRetryTarget] = useState<{ topic: CurriculumTopic; level: CefrLevel } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        await playTtsAudio(line.en, {
          accent: voiceAccent,
          gender: i % 2 === 0 ? 'female' : 'male',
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

  const openTopicLesson = async (topic: CurriculumTopic, level = topic.defaultLevel) => {
    setErrorMsg(null);
    setSelectedLevel(level);
    setLastRetryTarget({ topic, level });
    const cacheKey = `${topic.id}_${level}`;
    if (lessonCacheRef.current[cacheKey]) {
      initLesson(lessonCacheRef.current[cacheKey]);
      return;
    }
    const curated = CURATED_STRUCTURED_LESSONS[topic.id];
    if (curated && curated.level === level) {
      lessonCacheRef.current[cacheKey] = curated;
      initLesson(curated);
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

  const initLesson = (lesson: StructuredLessonData) => {
    setActiveLesson(lesson);
    setStep('intro');
    setQuizAnswers({});
    setQuizScore(null);
    setQuizMistakeIndices([]);
    setSpeakIdx(0);
    setSpeakFeedback(null);
    setLiveTranscript('');
    setLastSpeakPayload(null);
    setSpeakingScores([]);
    setTurns([
      {
        speaker: 'ai',
        roleName: lesson.aiRole,
        text: lesson.openingAiLine,
        translationVi: lesson.openingAiLineVi,
      },
    ]);
    setPendingRoleplayUserText(null);
    setLastFailedRoleplayPayload(null);
    setRubric(null);
    setErrorMsg(null);
  };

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
    try {
      const res = await apiPost<{
        userTranscript: string;
        turnScore: number;
        coachingVi: string;
        betterAlternativeEn: string;
        aiReplyEn: string;
        aiReplyVi: string;
      }>('/api/ai/roleplay/turn', {
        scenarioTitle: activeLesson.titleEn,
        level: activeLesson.level,
        userRole: activeLesson.userRole,
        aiRole: activeLesson.aiRole,
        history: turns.map((t) => ({ speaker: t.roleName, text: t.text })),
        ...payload,
      });
      const resolvedUserText =
        res.userTranscript?.trim() ||
        payload.userText?.trim() ||
        payload.spokenTextFallback?.trim() ||
        '(Đã ghi âm câu trả lời)';
      setTurns((prev) => [
        ...prev,
        {
          speaker: 'user',
          roleName: activeLesson.userRole,
          text: resolvedUserText,
          turnScore: res.turnScore,
          coachingVi: res.coachingVi,
          betterAlternativeEn: res.betterAlternativeEn,
        },
        {
          speaker: 'ai',
          roleName: activeLesson.aiRole,
          text: res.aiReplyEn,
          translationVi: res.aiReplyVi,
        },
      ]);
      setTextInput('');
      setPendingRoleplayUserText(null);
      setLiveTranscript('');
      playTtsAudio(res.aiReplyEn, { accent: voiceAccent }).catch(() => {});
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
        userRole: activeLesson.userRole,
        turns: turns.map((t) => ({ speaker: t.roleName, text: t.text })),
      });
      setRubric(evalRes);
      setStep('summary');

      const avgSpeak =
        speakingScores.length > 0
          ? Math.round(speakingScores.reduce((a, b) => a + b, 0) / speakingScores.length)
          : evalRes.pronunciation;

      await onSaveLessonProgress(
        {
          lessonKey: activeLesson.lessonKey,
          categoryId: activeLesson.categoryId,
          topicTitle: activeLesson.titleVi,
          level: activeLesson.level,
          quizScore: quizScore ?? 100,
          speakingScore: avgSpeak,
          roleplayScore: evalRes.overallScore,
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
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-sky-300 font-medium">
              Flow 2 · 8 Danh mục · 50 Chủ đề thực chiến A1–C1
            </div>
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-50 mt-1">
              {selectedCategory
                ? `${selectedCategory.number}. ${selectedCategory.titleEn} — ${selectedCategory.titleVi}`
                : 'Lộ Trình Học Theo Danh Mục & Chủ Đề'}
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              {selectedCategory
                ? selectedCategory.descriptionVi
                : 'Chọn 1 trong 8 danh mục chuyên đề bên dưới để học bài bản: Từ vựng → Cụm câu → Hội thoại → Quiz → Thực hành nói → AI Roleplay.'}
            </p>
          </div>

          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="px-4 py-2 bg-[#1E293B] hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Tất cả 8 danh mục
            </button>
          )}
        </div>

        {loadingLesson && (
          <div className="bg-[#1E293B] border border-sky-500/40 rounded-xl p-6 text-sm text-sky-300 flex items-center gap-3">
            <Sparkles className="w-5 h-5 animate-spin shrink-0" />
            <span>
              AI đang biên soạn bài học thực chiến cấp độ {selectedLevel}: từ vựng ứng dụng, cụm diễn đạt tự nhiên, hội thoại {EXPECTED_DIALOGUE_LINES[selectedLevel]} câu và Quiz...
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="bg-rose-950/40 border border-rose-800/60 rounded-xl p-4 text-xs text-rose-300 flex flex-wrap items-center justify-between gap-3">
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
                    className="px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-100 font-medium rounded-lg cursor-pointer"
                  >
                    Mở bài chuẩn {lastRetryTarget.topic.defaultLevel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openTopicLesson(lastRetryTarget.topic, lastRetryTarget.level)}
                  className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-100 font-medium rounded-lg cursor-pointer"
                >
                  Thử lại ngay
                </button>
              </div>
            )}
          </div>
        )}

        {selectedCategory && (
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A] h-40 md:h-44 flex items-end">
            <img
              src={selectedCategory.imageUrl}
              alt={selectedCategory.titleEn}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/70 to-[#0B1120]/30" />
            <div className="relative z-10 p-5 md:p-6 flex flex-wrap items-end justify-between gap-4 w-full">
              <div>
                <div className="text-xs font-mono text-sky-300">
                  0{selectedCategory.number} · {selectedCategory.topics.length} chủ đề thực chiến
                </div>
                <div className="text-xl md:text-2xl font-semibold text-slate-50 mt-0.5">
                  {selectedCategory.titleEn} — {selectedCategory.titleVi}
                </div>
              </div>
              <div className="text-xs text-slate-300 font-mono tabular-nums">
                Đã hoàn thành {lessonProgress.filter((p) => p.categoryId === selectedCategory.id).length}/
                {selectedCategory.topics.length} chủ đề
              </div>
            </div>
          </div>
        )}

        {!selectedCategory ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {CURRICULUM_CATEGORIES.map((cat) => {
              const isPreferred = preferredCategories.includes(cat.id);
              const doneCount = lessonProgress.filter((p) => p.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className="group text-left bg-[#1E293B] border border-slate-700/80 hover:border-sky-500/60 rounded-xl overflow-hidden flex flex-col justify-between transition-all cursor-pointer"
                >
                  <div>
                    <div className="h-32 bg-slate-900 relative overflow-hidden">
                      <img
                        src={cat.imageUrl}
                        alt={cat.titleEn}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E293B] via-[#1E293B]/35 to-transparent" />
                      <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-sky-300">
                          0{cat.number} · {cat.topics.length} chủ đề
                        </span>
                        {isPreferred && <span className="text-emerald-300 font-semibold">Ưu tiên</span>}
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <h3 className="text-base font-semibold text-slate-100">{cat.titleEn}</h3>
                      <div className="text-xs font-medium text-sky-300">{cat.titleVi}</div>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{cat.descriptionVi}</p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono tabular-nums">
                      Đã xong {doneCount}/{cat.topics.length}
                    </span>
                    <span className="text-sky-300 inline-flex items-center gap-1 font-medium group-hover:translate-x-0.5 transition-transform">
                      Mở danh mục <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Chọn độ khó & độ dài hội thoại:</span>
              {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border cursor-pointer ${
                    selectedLevel === lvl
                      ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                      : 'bg-[#1E293B] border-slate-700 text-slate-300'
                  }`}
                >
                  {lvl} · {EXPECTED_DIALOGUE_LINES[lvl]} câu
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedCategory.topics.map((topic) => {
                const completed = lessonProgress.find((p) => p.lessonKey.startsWith(topic.id));
                return (
                  <div
                    key={topic.id}
                    className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-mono text-sky-300">Gợi ý {topic.defaultLevel}</span>
                        {completed && (
                          <span className="text-emerald-300 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Đã học ({completed.roleplayScore}%)
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-slate-100">{topic.titleVi}</h3>
                      <div className="text-xs text-slate-400">{topic.titleEn}</div>
                      <p className="text-xs text-slate-300 leading-relaxed pt-1">{topic.summaryVi}</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openTopicLesson(topic, topic.defaultLevel)}
                        disabled={loadingLesson}
                        className="flex-1 px-3.5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        Học bài chuẩn ({topic.defaultLevel})
                      </button>
                      {selectedLevel !== topic.defaultLevel && (
                        <button
                          type="button"
                          onClick={() => openTopicLesson(topic, selectedLevel)}
                          disabled={loadingLesson}
                          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          Bản AI {selectedLevel}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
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
            className="p-2 bg-[#1E293B] hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs text-slate-400">
              <span className="font-mono text-sky-300">{activeLesson.level}</span> · {activeLesson.titleEn}
            </div>
            <h2 className="text-xl font-semibold text-slate-100">{activeLesson.titleVi}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg">
          {STEP_LABELS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                step === s.id || (step === 'review_mistakes' && s.id === 'quiz')
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 text-xs text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: Lesson Introduction */}
      {step === 'intro' && (
        <div className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-300">
            <BookOpen className="w-4 h-4" />
            Lesson Introduction — Tổng quan bài học
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{activeLesson.introVi}</p>
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Mục tiêu đạt được sau bài học:</div>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {activeLesson.objectivesVi.map((o, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setStep('vocab')}
            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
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
              <div key={i} className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-lg font-semibold text-slate-50">{v.word}</div>
                    <div className="text-xs font-mono text-sky-300">
                      {v.ipa} · {v.partOfSpeech}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => playTtsAudio(v.word)}
                      className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sky-300 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveWord(v)}
                      className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-emerald-300 cursor-pointer"
                      title="Lưu vào sổ tay"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="text-sm font-medium text-slate-100">{v.meaningVi}</div>
                <div className="bg-slate-900/70 rounded-lg p-3 text-xs space-y-1">
                  <div className="text-slate-200">"{v.exampleEn}"</div>
                  <div className="text-slate-400">{v.exampleVi}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep('expressions')}
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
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
              <div key={i} className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-base font-semibold text-sky-300">{ex.phrase}</div>
                  <button
                    type="button"
                    onClick={() => playTtsAudio(ex.exampleEn)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sky-300 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-sm text-slate-100 font-medium">{ex.meaningVi}</div>
                <p className="text-xs text-slate-300">{ex.usageNoteVi}</p>
                <div className="text-xs text-slate-400 bg-slate-900/70 rounded-lg p-2.5">
                  Ví dụ: "{ex.exampleEn}"
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep('dialogue')}
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              Bước 4: Nghe hội thoại mẫu
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Listen to Dialogue */}
      {step === 'dialogue' && (
        <div className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-100">
                Listen to Dialogue — Hội thoại thực chiến ({activeLesson.dialogue.length} câu · {activeLesson.level})
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Hai vai trò đọc xen kẽ Nam/Nữ · Bấm vào từ bất kỳ để tra từ điển
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-slate-900 border border-slate-700 rounded-lg text-xs">
                {(['US', 'UK'] as const).map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => {
                      setVoiceAccent(acc);
                      setVoicePreferences({ accent: acc });
                    }}
                    className={`px-2.5 py-1 rounded cursor-pointer font-mono ${
                      voiceAccent === acc ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300'
                    }`}
                  >
                    {acc}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleTogglePlayDialogueAll}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                  playingDialogueAll
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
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
              return (
                <div
                  key={idx}
                  className={`rounded-xl p-4 border flex items-start justify-between gap-3 transition-colors ${
                    isPlayingThis
                      ? 'bg-sky-500/15 border-sky-400/70'
                      : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                      <span className="font-mono text-slate-400">#{idx + 1}</span>
                      <span>{line.speaker}</span>
                      {line.focusPhoneme && (
                        <span className="text-[11px] font-normal text-amber-300/90">· {line.focusPhoneme}</span>
                      )}
                    </div>
                    <ClickableTranscript
                      text={line.en}
                      isPlaying={isPlayingThis}
                      onWordClick={onLookupWord}
                      className="text-base font-medium text-slate-100"
                    />
                    <div className="text-xs font-mono text-slate-400">{line.ipa}</div>
                    <div className="text-xs text-slate-300">{line.vi}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      stopDialoguePlayback();
                      playTtsAudio(line.en, {
                        accent: voiceAccent,
                        gender: idx % 2 === 0 ? 'female' : 'male',
                      });
                    }}
                    className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sky-300 shrink-0 cursor-pointer"
                    title="Nghe câu này"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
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
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              Bước 5: Làm Practice Quiz (Cần đạt ≥ 70%)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Practice Quiz */}
      {step === 'quiz' && (
        <div className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 space-y-5">
          <div className="text-sm font-semibold text-slate-100">
            Practice Quiz — Đạt ≥ 70% để mở khóa phần Thực hành nói
          </div>
          <div className="space-y-4">
            {activeLesson.quiz.map((q, idx) => (
              <div key={idx} className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="text-sm font-medium text-slate-100">{q.questionVi}</div>
                <div className="text-xs text-slate-400">{q.questionEn}</div>
                <div className="space-y-2 pt-1">
                  {q.choices.map((c, cIdx) => (
                    <button
                      key={cIdx}
                      type="button"
                      onClick={() => setQuizAnswers((prev) => ({ ...prev, [idx]: cIdx }))}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        quizAnswers[idx] === cIdx
                          ? 'bg-sky-500/20 border-sky-400 text-sky-100 font-medium'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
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
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm rounded-lg cursor-pointer disabled:opacity-50"
            >
              Nộp bài kiểm tra
            </button>
          </div>
        </div>
      )}

      {/* Gate Branch: Review Mistakes if Quiz < 70% */}
      {step === 'review_mistakes' && (
        <div className="bg-[#1E293B] border border-amber-500/50 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-amber-300 font-medium">Chưa đạt ngưỡng 70% — Ôn lại lỗi sai trước khi thử lại</div>
              <h3 className="text-xl font-semibold text-slate-100">
                Điểm Quiz: <span className="font-mono">{quizScore}%</span>
              </h3>
            </div>
            <XCircle className="w-8 h-8 text-amber-400" />
          </div>

          <div className="space-y-3">
            {quizMistakeIndices.map((idx) => {
              const q = activeLesson.quiz[idx];
              return (
                <div key={idx} className="bg-slate-900/70 border border-slate-800 rounded-lg p-4 space-y-1.5 text-xs">
                  <div className="font-medium text-slate-100">{q.questionVi}</div>
                  <div className="text-rose-300">Bạn chọn: {q.choices[quizAnswers[idx]] || '(Trống)'}</div>
                  <div className="text-emerald-300">Đáp án đúng: {q.choices[q.correctIndex]}</div>
                  <div className="text-slate-300">{q.explanationVi}</div>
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
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg cursor-pointer"
            >
              Làm lại Practice Quiz
            </button>
          </div>
        </div>
      )}

      {/* Step 6: Speaking Practice */}
      {step === 'speaking' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Speaking Practice · Câu {speakIdx + 1}/{activeLesson.dialogue.length}</span>
              <span className="text-emerald-300">Quiz đạt {quizScore ?? 100}%</span>
            </div>

            {activeLesson.dialogue[speakIdx] && (
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 space-y-2">
                <ClickableTranscript
                  text={activeLesson.dialogue[speakIdx].en}
                  onWordClick={onLookupWord}
                  className="text-xl font-medium text-slate-50"
                />
                <div className="text-xs font-mono text-sky-300">{activeLesson.dialogue[speakIdx].ipa}</div>
                <div className="text-sm text-slate-300">{activeLesson.dialogue[speakIdx].vi}</div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => playTtsAudio(activeLesson.dialogue[speakIdx].en)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-sm rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-sky-400" />
                Nghe mẫu
              </button>
              <button
                type="button"
                onClick={handleSpeakingRecord}
                disabled={analyzingSpeak}
                className={`px-4 py-2 text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer ${
                  isRecording ? 'bg-rose-500 text-white' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {isRecording ? 'Dừng & Chấm âm' : analyzingSpeak ? 'Đang chấm...' : 'Nói theo mẫu'}
              </button>
              {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
            </div>

            {isRecording && (
              <div className="bg-slate-900/80 border border-sky-500/40 rounded-lg px-3.5 py-2.5 text-xs space-y-1">
                <div className="text-sky-300 font-medium">Đang nhận diện giọng nói:</div>
                <div className="text-slate-100 min-h-[1.25rem]">
                  {liveTranscript || 'Hãy đọc rõ câu tiếng Anh mẫu ở trên...'}
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="bg-rose-950/40 border border-rose-800/60 rounded-lg p-3 text-xs text-rose-300 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {lastSpeakPayload && !analyzingSpeak && (
                    <button
                      type="button"
                      onClick={() => gradeSpeakingPayload(lastSpeakPayload)}
                      className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-100 font-medium rounded-lg cursor-pointer"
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

            <div className="space-y-3 pt-3 border-t border-slate-800">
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
                      speakIdx === i ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300'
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
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer disabled:opacity-40"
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
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer disabled:opacity-40"
                  >
                    Câu tiếp →
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setStep('roleplay');
                  }}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                >
                  Sang Bước 7: AI Roleplay
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 space-y-3">
            <div className="text-xs font-medium text-slate-400">Phản hồi phát âm chi tiết</div>
            {analyzingSpeak ? (
              <div className="bg-slate-900/70 border border-sky-500/30 rounded-lg p-4 text-xs text-sky-300 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  AI đang nghe và chấm từng âm vị IPA{liveTranscript ? ` ("${liveTranscript}")` : ''}...
                </span>
              </div>
            ) : speakFeedback ? (
              <PronunciationResultPanel
                feedback={speakFeedback}
                recordedAudioUrl={recordedAudioUrl}
                onPlaySample={() =>
                  playTtsAudio(activeLesson.dialogue[speakIdx].en, { accent: voiceAccent }).catch(() => {})
                }
                onWordLookup={(w) => onLookupWord(w, activeLesson.dialogue[speakIdx].en)}
              />
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">
                Hãy bấm "Nói theo mẫu" để AI nhận diện giọng nói, kiểm tra từng âm vị IPA (xanh/đỏ) và nghe lại bản thu của bạn.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Step 7: AI Roleplay */}
      {step === 'roleplay' && (
        <div className="bg-[#1E293B] border border-slate-700/80 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="text-xs text-slate-300">
              Bạn: <strong className="text-sky-300">{activeLesson.userRole}</strong> · AI:{' '}
              <strong className="text-emerald-300">{activeLesson.aiRole}</strong>
            </div>
            <button
              type="button"
              onClick={finishLessonRoleplay}
              disabled={evaluatingRoleplay || turns.filter((t) => t.speaker === 'user').length === 0}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
            >
              {evaluatingRoleplay ? 'Đang tổng kết...' : 'Hoàn thành & Tổng kết bài học'}
            </button>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {turns.map((t, i) => (
              <div key={i} className={`flex flex-col ${t.speaker === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-xl p-3.5 border text-sm space-y-1.5 ${
                    t.speaker === 'user'
                      ? 'bg-sky-500/15 border-sky-500/40'
                      : 'bg-slate-900/80 border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-[11px] text-slate-400">
                    <span className={t.speaker === 'user' ? 'text-sky-300 font-semibold' : 'text-emerald-300 font-semibold'}>
                      {t.roleName}
                    </span>
                    <div className="flex items-center gap-2">
                      {typeof t.turnScore === 'number' && (
                        <span className="font-mono text-amber-300">{t.turnScore}/100</span>
                      )}
                      {t.speaker === 'ai' && (
                        <button
                          type="button"
                          onClick={() => playTtsAudio(t.text, { accent: voiceAccent }).catch(() => {})}
                          className="text-sky-300 hover:text-sky-200 cursor-pointer"
                          title="Nghe lại câu AI"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-slate-100">{t.text}</div>
                  {t.translationVi && <div className="text-xs text-slate-400">{t.translationVi}</div>}
                  {t.coachingVi && <div className="text-xs text-amber-300">{t.coachingVi}</div>}
                  {t.betterAlternativeEn && (
                    <div className="text-xs text-emerald-300">Cách nói tự nhiên hơn: "{t.betterAlternativeEn}"</div>
                  )}
                </div>
              </div>
            ))}

            {pendingRoleplayUserText && (
              <div className="flex flex-col items-end">
                <div className="max-w-[88%] rounded-xl p-3.5 border bg-sky-500/10 border-sky-500/40 text-sm space-y-1">
                  <div className="text-[11px] text-sky-300 font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 animate-spin" />
                    <span>{activeLesson.userRole} · Đang xử lý lượt nói...</span>
                  </div>
                  <div className="text-slate-200">{pendingRoleplayUserText}</div>
                </div>
              </div>
            )}

            <div ref={roleplayBottomRef} />
          </div>

          {isRecording && (
            <div className="bg-slate-900/80 border border-sky-500/40 rounded-lg px-3.5 py-2.5 text-xs space-y-1">
              <div className="text-sky-300 font-medium">Đang thu âm & nhận diện câu nói:</div>
              <div className="text-slate-100 min-h-[1.25rem]">
                {liveTranscript || 'Hãy nói câu phản hồi tiếng Anh của bạn...'}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-950/40 border border-rose-800/60 rounded-lg p-3 text-xs text-rose-300 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {lastFailedRoleplayPayload && !processingRoleplay && (
                <button
                  type="button"
                  onClick={() => sendRoleplayTurn(lastFailedRoleplayPayload)}
                  className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-100 font-medium rounded-lg cursor-pointer shrink-0"
                >
                  Gửi lại lượt nói
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handleRoleplayMic}
              disabled={processingRoleplay}
              className={`px-4 py-2.5 text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                isRecording ? 'bg-rose-500 text-white' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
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
                placeholder="Hoặc gõ câu phản hồi..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
              />
              <button
                type="submit"
                disabled={processingRoleplay || !textInput.trim()}
                className="p-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg cursor-pointer disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Step 8: Lesson Summary & Progress Update */}
      {step === 'summary' && rubric && (
        <div className="bg-[#1E293B] border border-emerald-500/40 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-emerald-300 font-medium">Đã cập nhật tiến độ & +60 XP</div>
              <h3 className="text-2xl font-semibold text-slate-50">Tổng kết bài học: {activeLesson.titleVi}</h3>
            </div>
            <Layers className="w-8 h-8 text-emerald-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Practice Quiz</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-sky-300">{quizScore ?? 100}%</div>
            </div>
            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">Speaking Practice</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-300">
                {speakingScores.length > 0
                  ? Math.round(speakingScores.reduce((a, b) => a + b, 0) / speakingScores.length)
                  : rubric.pronunciation}
                %
              </div>
            </div>
            <div className="bg-slate-900/70 border border-slate-800 rounded-lg p-4">
              <div className="text-xs text-slate-400">AI Roleplay</div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-amber-300">
                {rubric.overallScore}/100
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{rubric.summaryVi}</p>

          {rubric.mistakes && rubric.mistakes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-amber-300">Lỗi sai & đề xuất sửa từ hội thoại</div>
              {rubric.mistakes.map((m, i) => (
                <div key={i} className="bg-slate-900/70 border border-slate-800 rounded-lg p-3 text-xs space-y-1">
                  <div className="text-rose-300">Bạn nói: "{m.userSentence}"</div>
                  <div className="text-emerald-300">Đề xuất chuẩn: "{m.correctionEn}"</div>
                  <div className="text-slate-300">{m.explanationVi}</div>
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
                    className="mt-1 text-sky-300 hover:underline cursor-pointer"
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
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg cursor-pointer"
            >
              Quay lại danh sách chủ đề
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
