import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Languages,
  Mic,
  Play,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Theater,
  Video,
  Volume2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
import { getCategoryBentoStyle, getCategoryImage, getYoutubeThumbnail } from '../data/mediaImages';
import {
  CefrLevel,
  CurriculumTopic,
  LanguageMode,
  MistakeReviewRecord,
  PracticeSessionRecord,
  PronunciationFeedback,
  RoleplayRubric,
  RoleplayTurn,
  ScenarioItem,
  ScenarioStudyPhrase,
  ScenarioStudyVocab,
  ShadowingLine,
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
  stopActiveAudio,
} from '../utils/audio';
import { ClickableTranscript } from './ClickableTranscript';
import { CategoryArtwork, FeatureCardArtwork } from './MascotIllustrations';
import { PronunciationResultPanel } from './PronunciationResultPanel';
import { WaveformMeter } from './WaveformMeter';

interface ScenariosViewProps {
  scenarios: ScenarioItem[];
  languageMode?: LanguageMode;
  onChangeLanguageMode?: (mode: LanguageMode) => void;
  onCreateCustomScenario: (scenario: ScenarioItem) => Promise<void>;
  onSaveCompletedSession: (session: Omit<PracticeSessionRecord, 'id' | 'createdAtMs'>, xpEarned: number) => Promise<void>;
  onSaveMistake?: (mistake: Omit<MistakeReviewRecord, 'id' | 'createdAtMs' | 'reviewed'>) => Promise<void>;
  onLookupWord: (word: string, context: string) => void;
  initialScenarioId?: string | null;
}

const LEVELS: Array<'ALL' | CefrLevel> = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'];
const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const LEVEL_LINE_LABELS: Record<CefrLevel, number> = {
  A1: 6,
  A2: 10,
  B1: 15,
  B2: 20,
  C1: 25,
};

function getSpeakerAutoGender(lines: ShadowingLine[], idx: number): VoiceGender {
  const seenSpeakers: string[] = [];
  for (const item of lines) {
    const key = item.speaker.trim().toLowerCase();
    if (key && !seenSpeakers.includes(key)) {
      seenSpeakers.push(key);
    }
  }
  const currentKey = lines[idx]?.speaker.trim().toLowerCase() || '';
  const speakerRank = seenSpeakers.indexOf(currentKey);
  if (speakerRank >= 0) {
    return speakerRank % 2 === 0 ? 'female' : 'male';
  }
  return idx % 2 === 0 ? 'female' : 'male';
}

export const ScenariosView: React.FC<ScenariosViewProps> = ({
  scenarios,
  languageMode: propLanguageMode,
  onChangeLanguageMode,
  onCreateCustomScenario,
  onSaveCompletedSession,
  onSaveMistake,
  onLookupWord,
  initialScenarioId,
}) => {
  const initialVoicePrefs = getVoicePreferences();
  const [filterLevel, setFilterLevel] = useState<'ALL' | CefrLevel>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'YOUTUBE'>('ALL');
  const [selectedCatId, setSelectedCatId] = useState<string>(CURRICULUM_CATEGORIES[0].id);
  const [topicLevel, setTopicLevel] = useState<CefrLevel>('B1');
  const [launchingTopicId, setLaunchingTopicId] = useState<string | null>(null);

  const [activeScenario, setActiveScenario] = useState<ScenarioItem | null>(
    () => scenarios.find((s) => s.id === initialScenarioId) || null,
  );
  const [stage, setStage] = useState<'shadowing' | 'roleplay' | 'rubric'>('shadowing');

  // Flow 3 Roleplay & Voice Configuration
  const [rolesSwapped, setRolesSwapped] = useState(false);
  const [localLanguageMode, setLocalLanguageMode] = useState<LanguageMode>('bilingual');
  const languageMode = propLanguageMode ?? localLanguageMode;
  const setLanguageMode = (mode: LanguageMode) => {
    setLocalLanguageMode(mode);
    onChangeLanguageMode?.(mode);
  };
  const [roleplayLevel, setRoleplayLevel] = useState<CefrLevel>('B1');
  const [regeneratingLevel, setRegeneratingLevel] = useState(false);
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(initialVoicePrefs.accent);
  const [aiVoiceGender, setAiVoiceGender] = useState<VoiceGender>(initialVoicePrefs.gender);
  const [voiceExpressive, setVoiceExpressive] = useState<boolean>(initialVoicePrefs.expressive);
  const [shadowVoiceMode, setShadowVoiceMode] = useState<'auto' | VoiceGender>('auto');

  // AI Scenario Generator State
  const [showAiCreator, setShowAiCreator] = useState(false);
  const [aiTopicInput, setAiTopicInput] = useState('');
  const [aiLevelInput, setAiLevelInput] = useState<CefrLevel>('B1');
  const [creatingScenario, setCreatingScenario] = useState(false);

  // Stage 1: Shadowing State
  const [lineIdx, setLineIdx] = useState(0);
  const [speed, setSpeed] = useState<0.75 | 1.0 | 1.25>(1.0);
  const [isPlayingLine, setIsPlayingLine] = useState(false);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const fullPlayAbortRef = useRef(false);
  const [lineProgress, setLineProgress] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recorderSession, setRecorderSession] = useState<RecordingSession | null>(null);
  const [analyzingPron, setAnalyzingPron] = useState(false);
  const [pronFeedback, setPronFeedback] = useState<PronunciationFeedback | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [completedLineIndices, setCompletedLineIndices] = useState<number[]>([]);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);
  const [stage1RightTab, setStage1RightTab] = useState<'study' | 'feedback'>('study');
  const [stage2RightTab, setStage2RightTab] = useState<'study' | 'dialogue' | 'guide'>('study');
  const [extraGuides, setExtraGuides] = useState<
    Record<string, { studyVocabulary: ScenarioStudyVocab[]; studyPhrases: ScenarioStudyPhrase[] }>
  >({});
  const [loadingGuide, setLoadingGuide] = useState(false);

  // Stage 2: Roleplay State (2A: Dialogue Content Q&A -> 2B: Open AI Roleplay)
  const [roleplayPhase, setRoleplayPhase] = useState<'dialogue_qa' | 'free_roleplay'>('dialogue_qa');
  const [loadingDialogueOpener, setLoadingDialogueOpener] = useState(false);
  const [dialogueQaReadyForNext, setDialogueQaReadyForNext] = useState(false);
  const [turns, setTurns] = useState<RoleplayTurn[]>([]);
  const [textReply, setTextReply] = useState('');
  const [suggestedHint, setSuggestedHint] = useState('');
  const [processingRoleplay, setProcessingRoleplay] = useState(false);
  const [showViTranslation, setShowViTranslation] = useState(true);
  const [rubric, setRubric] = useState<RoleplayRubric | null>(null);
  const [evaluatingRubric, setEvaluatingRubric] = useState(false);
  const [savedMistakeKeys, setSavedMistakeKeys] = useState<Record<number, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopFullDialoguePlayback = () => {
    fullPlayAbortRef.current = true;
    setIsPlayingAll(false);
    setIsPlayingLine(false);
    setLineProgress(0);
    stopActiveAudio();
  };

  useEffect(() => {
    return () => {
      fullPlayAbortRef.current = true;
      stopActiveAudio();
    };
  }, []);

  const youtubeScenarioCount = scenarios.filter((s) => Boolean(s.channelSource)).length;

  const filteredScenarios = scenarios.filter((s) => {
    if (filterLevel !== 'ALL' && s.level !== filterLevel) return false;
    if (sourceFilter === 'YOUTUBE' && !s.channelSource) return false;
    return true;
  });

  const selectedCurriculumCategory =
    CURRICULUM_CATEGORIES.find((c) => c.id === selectedCatId) || CURRICULUM_CATEGORIES[0];

  const effectiveUserRole = activeScenario
    ? rolesSwapped
      ? activeScenario.aiRole
      : activeScenario.userRole
    : '';
  const effectiveAiRole = activeScenario
    ? rolesSwapped
      ? activeScenario.userRole
      : activeScenario.aiRole
    : '';

  const openScenario = (scenario: ScenarioItem) => {
    stopFullDialoguePlayback();
    setActiveScenario(scenario);
    setStage('shadowing');
    setStage1RightTab('study');
    setStage2RightTab('study');
    setRolesSwapped(false);
    setRoleplayLevel(scenario.level);
    setRoleplayPhase('dialogue_qa');
    setDialogueQaReadyForNext(false);
    setLoadingDialogueOpener(false);
    setLineIdx(0);
    setPronFeedback(null);
    setCompletedLineIndices([]);
    setTurns([]);
    setSuggestedHint('');
    setRubric(null);
    setSavedMistakeKeys({});
    setErrorMsg(null);
  };

  const handleLaunchTopicScenario = async (topic: CurriculumTopic) => {
    setErrorMsg(null);
    setLaunchingTopicId(topic.id);
    try {
      const created = await apiPost<Omit<ScenarioItem, 'id'>>('/api/ai/generate-scenario', {
        topic: `${topic.titleEn} (${topic.titleVi})`,
        level: topicLevel,
        category: selectedCurriculumCategory.titleVi,
      });
      const fullScenario: ScenarioItem = {
        ...created,
        id: `topic-${topic.id}-${topicLevel}-${Date.now()}`,
        isCustom: true,
      };
      await onCreateCustomScenario(fullScenario);
      openScenario(fullScenario);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo tình huống từ chủ đề.');
    } finally {
      setLaunchingTopicId(null);
    }
  };

  const handleGenerateAiScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopicInput.trim()) return;
    setErrorMsg(null);
    setCreatingScenario(true);
    try {
      const created = await apiPost<Omit<ScenarioItem, 'id'>>('/api/ai/generate-scenario', {
        topic: aiTopicInput.trim(),
        level: aiLevelInput,
        category: 'Tình huống AI',
      });
      const fullScenario: ScenarioItem = {
        ...created,
        id: `custom-${Date.now()}`,
        isCustom: true,
      };
      await onCreateCustomScenario(fullScenario);
      setAiTopicInput('');
      setShowAiCreator(false);
      openScenario(fullScenario);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo tình huống AI.');
    } finally {
      setCreatingScenario(false);
    }
  };

  const startDialogueQaOpener = async (
    scenario: ScenarioItem,
    userRoleName: string,
    aiRoleName: string,
    resetExistingTurns = true,
  ) => {
    setLoadingDialogueOpener(true);
    setErrorMsg(null);
    try {
      const opener = await apiPost<{
        aiReplyEn: string;
        aiReplyVi: string;
        suggestedUserHintEn: string;
        aiVoiceStyle?: string;
      }>('/api/ai/roleplay/dialogue-opener', {
        scenarioTitle: scenario.title,
        level: roleplayLevel,
        userRole: userRoleName,
        aiRole: aiRoleName,
        languageMode,
        sampleDialogue: (scenario.shadowingLines || []).map((l) => ({
          speaker: l.speaker,
          en: l.en,
          vi: l.vi,
        })),
      });

      const openerTurn: RoleplayTurn = {
        speaker: 'ai',
        roleName: aiRoleName,
        text: opener.aiReplyEn,
        translationVi: opener.aiReplyVi,
        phase: 'dialogue_qa',
        voiceStyle: opener.aiVoiceStyle,
      };
      setTurns((prev) => (resetExistingTurns ? [openerTurn] : [...prev, openerTurn]));
      setSuggestedHint(opener.suggestedUserHintEn || '');
      playTtsAudio(opener.aiReplyEn, {
        accent: voiceAccent,
        gender: aiVoiceGender,
        style: opener.aiVoiceStyle,
        expressive: voiceExpressive,
      }).catch(() => {});
    } catch {
      const firstLine = scenario.shadowingLines?.[0]?.en;
      const fallbackEn = firstLine
        ? `Thinking back to what we just went over ("${firstLine}"), what stood out to you most or would you like to ask me about it?`
        : `Before we improvise freely, what stood out to you most from the sample dialogue? Feel free to ask me any question about it!`;
      const fallbackVi =
        'Nhắc lại đoạn hội thoại mẫu vừa rồi, điều gì làm bạn chú ý nhất hoặc bạn muốn hỏi thêm mình chi tiết nào không?';
      const fallbackStyle = 'Warm, friendly, genuinely curious conversational tone';
      const fallbackTurn: RoleplayTurn = {
        speaker: 'ai',
        roleName: aiRoleName,
        text: fallbackEn,
        translationVi: fallbackVi,
        phase: 'dialogue_qa',
        voiceStyle: fallbackStyle,
      };
      setTurns((prev) => (resetExistingTurns ? [fallbackTurn] : [...prev, fallbackTurn]));
      setSuggestedHint('Could you clarify why we decided to do that in the dialogue?');
      playTtsAudio(fallbackEn, {
        accent: voiceAccent,
        gender: aiVoiceGender,
        style: fallbackStyle,
        expressive: voiceExpressive,
      }).catch(() => {});
    } finally {
      setLoadingDialogueOpener(false);
    }
  };

  const handleSwapRoles = () => {
    if (!activeScenario) return;
    const nextSwapped = !rolesSwapped;
    setRolesSwapped(nextSwapped);
    const nextUserRole = nextSwapped ? activeScenario.aiRole : activeScenario.userRole;
    const nextAiRole = nextSwapped ? activeScenario.userRole : activeScenario.aiRole;
    setDialogueQaReadyForNext(false);
    setSuggestedHint('');

    if (stage === 'roleplay') {
      if (roleplayPhase === 'dialogue_qa') {
        startDialogueQaOpener(activeScenario, nextUserRole, nextAiRole, true);
      } else {
        const openingText = nextSwapped
          ? `Hello! Let's get started — please go ahead whenever you're ready.`
          : activeScenario.openingAiLine;
        const openingVi = nextSwapped
          ? 'Xin chào! Chúng ta bắt đầu nhé — bạn cứ mở lời trước khi sẵn sàng.'
          : activeScenario.openingAiLineVi;
        const voiceStyle = 'Warm, welcoming, natural conversational opening';
        setTurns([
          {
            speaker: 'ai',
            roleName: nextAiRole,
            text: openingText,
            translationVi: openingVi,
            phase: 'free_roleplay',
            voiceStyle,
          },
        ]);
        playTtsAudio(openingText, {
          accent: voiceAccent,
          gender: aiVoiceGender,
          style: voiceStyle,
          expressive: voiceExpressive,
        }).catch(() => {});
      }
    } else {
      setTurns([]);
    }
  };

  const handleRegenerateAtDifficulty = async () => {
    if (!activeScenario) return;
    setRegeneratingLevel(true);
    setErrorMsg(null);
    try {
      const created = await apiPost<Omit<ScenarioItem, 'id'>>('/api/ai/generate-scenario', {
        topic: `${activeScenario.title} (${activeScenario.titleVi})`,
        level: roleplayLevel,
        category: activeScenario.category,
      });
      const updated: ScenarioItem = {
        ...created,
        id: `custom-${Date.now()}`,
        imageUrl: activeScenario.imageUrl,
        isCustom: true,
      };
      await onCreateCustomScenario(updated);
      openScenario(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo lại tình huống theo độ khó mới.');
    } finally {
      setRegeneratingLevel(false);
    }
  };

  const updateVoiceAccent = (nextAccent: VoiceAccent) => {
    setVoiceAccent(nextAccent);
    setVoicePreferences({ accent: nextAccent });
  };

  const updateAiVoiceGender = (nextGender: VoiceGender) => {
    setAiVoiceGender(nextGender);
    setVoicePreferences({ gender: nextGender });
  };

  const updateVoiceExpressive = (nextExpressive: boolean) => {
    setVoiceExpressive(nextExpressive);
    setVoicePreferences({ expressive: nextExpressive });
  };

  const resolveLineGender = (idx: number): VoiceGender => {
    if (!activeScenario) return aiVoiceGender;
    if (shadowVoiceMode !== 'auto') return shadowVoiceMode;
    return getSpeakerAutoGender(activeScenario.shadowingLines, idx);
  };

  const handlePlayShadowLine = async (idx = lineIdx, overrideGender?: VoiceGender) => {
    if (!activeScenario) return;
    const line = activeScenario.shadowingLines[idx];
    if (!line) return;
    stopFullDialoguePlayback();
    setErrorMsg(null);
    setIsPlayingLine(true);
    setLineProgress(0);
    try {
      await playTtsAudio(line.en, {
        accent: voiceAccent,
        gender: overrideGender ?? resolveLineGender(idx),
        expressive: voiceExpressive,
        playbackRate: speed,
        onProgress: (r) => setLineProgress(r),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể phát âm thanh mẫu.');
    } finally {
      setIsPlayingLine(false);
      setLineProgress(0);
    }
  };

  const handleTogglePlayAllDialogue = async () => {
    if (!activeScenario) return;
    if (isPlayingAll) {
      stopFullDialoguePlayback();
      return;
    }

    const lines = activeScenario.shadowingLines;
    if (!lines.length) return;

    const startIdx = lineIdx >= lines.length - 1 ? 0 : lineIdx;
    fullPlayAbortRef.current = false;
    setErrorMsg(null);
    setIsPlayingAll(true);

    try {
      for (let i = startIdx; i < lines.length; i++) {
        if (fullPlayAbortRef.current) break;
        setLineIdx(i);
        setIsPlayingLine(true);
        setLineProgress(0);
        await playTtsAudio(lines[i].en, {
          accent: voiceAccent,
          gender: resolveLineGender(i),
          expressive: voiceExpressive,
          playbackRate: speed,
          onProgress: (r) => setLineProgress(r),
        });
        if (fullPlayAbortRef.current) break;
      }
    } catch (err) {
      if (!fullPlayAbortRef.current) {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể phát toàn bộ hội thoại.');
      }
    } finally {
      fullPlayAbortRef.current = false;
      setIsPlayingAll(false);
      setIsPlayingLine(false);
      setLineProgress(0);
    }
  };

  const handleNextShadowLine = () => {
    if (!activeScenario) return;
    stopFullDialoguePlayback();
    setPronFeedback(null);
    setRecordedAudioUrl(null);
    setLineIdx((i) => Math.min(activeScenario.shadowingLines.length - 1, i + 1));
  };

  const handleGenerateStudyGuide = async () => {
    if (!activeScenario || loadingGuide) return;
    setLoadingGuide(true);
    setErrorMsg(null);
    try {
      const guide = await apiPost<{
        studyVocabulary: ScenarioStudyVocab[];
        studyPhrases: ScenarioStudyPhrase[];
      }>('/api/ai/scenario-study-guide', {
        title: activeScenario.title,
        level: activeScenario.level,
        lines: activeScenario.shadowingLines.slice(0, 12).map((l) => ({ speaker: l.speaker, en: l.en })),
      });
      setExtraGuides((prev) => ({
        ...prev,
        [activeScenario.id]: guide,
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo gợi ý từ vựng và mẫu câu.');
    } finally {
      setLoadingGuide(false);
    }
  };

  const handleShadowRecordToggle = async () => {
    if (!activeScenario) return;
    setErrorMsg(null);
    if (!isRecording) {
      stopFullDialoguePlayback();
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
    setAnalyzingPron(true);
    try {
      const { audioBase64, mimeType, audioUrl, transcript } = await recorderSession.stop();
      setRecorderSession(null);
      setRecordedAudioUrl(audioUrl);
      const currentLine = activeScenario.shadowingLines[lineIdx];
      const fb = await apiPost<PronunciationFeedback>('/api/ai/pronunciation', {
        targetText: currentLine.en,
        targetIpa: currentLine.ipa,
        audioBase64,
        mimeType,
        spokenTextFallback: transcript,
        level: activeScenario.level,
      });
      setPronFeedback(fb);
      setStage1RightTab('feedback');
      setCompletedLineIndices((prev) => (prev.includes(lineIdx) ? prev : [...prev, lineIdx]));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi phân tích phát âm.');
    } finally {
      setAnalyzingPron(false);
    }
  };

  const enterRoleplayStage = () => {
    if (!activeScenario) return;
    stopFullDialoguePlayback();
    setStage('roleplay');
    setErrorMsg(null);
    if (turns.length === 0) {
      setRoleplayPhase('dialogue_qa');
      setDialogueQaReadyForNext(false);
      startDialogueQaOpener(activeScenario, effectiveUserRole, effectiveAiRole, true);
      return;
    }
    const lastAiTurn = [...turns].reverse().find((t) => t.speaker === 'ai');
    const firstAiText = lastAiTurn?.text || activeScenario.openingAiLine;
    playTtsAudio(firstAiText, {
      accent: voiceAccent,
      gender: aiVoiceGender,
      style: lastAiTurn?.voiceStyle,
      expressive: voiceExpressive,
    }).catch(() => {});
  };

  const switchRoleplayPhase = (nextPhase: 'dialogue_qa' | 'free_roleplay') => {
    if (!activeScenario || nextPhase === roleplayPhase) return;
    setRoleplayPhase(nextPhase);
    setErrorMsg(null);

    if (nextPhase === 'free_roleplay') {
      const hasFreeTurn = turns.some((t) => t.phase === 'free_roleplay');
      if (!hasFreeTurn) {
        const openingBase = rolesSwapped
          ? `Now let's jump into our open conversation! What would you like to discuss or ask me first?`
          : activeScenario.openingAiLine;
        const openingViBase = rolesSwapped
          ? 'Bây giờ mình cùng bước vào hội thoại tự do nhé! Bạn muốn trao đổi hoặc hỏi điều gì trước?'
          : activeScenario.openingAiLineVi;
        const transitionText =
          turns.length > 0 && !rolesSwapped
            ? `Great job reviewing the dialogue! Now let's continue freely in real life: ${openingBase}`
            : openingBase;
        const transitionVi =
          turns.length > 0 && !rolesSwapped
            ? `Bạn nắm nội dung hội thoại mẫu rất tốt! Giờ mình cùng nhập vai tự do nhé: ${openingViBase}`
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
        setSuggestedHint('');
        playTtsAudio(transitionText, {
          accent: voiceAccent,
          gender: aiVoiceGender,
          style: freeStyle,
          expressive: voiceExpressive,
        }).catch(() => {});
      }
      return;
    }

    const hasDialogueTurn = turns.some((t) => t.phase === 'dialogue_qa');
    if (!hasDialogueTurn) {
      startDialogueQaOpener(activeScenario, effectiveUserRole, effectiveAiRole, turns.length === 0);
    }
  };

  const submitRoleplayTurn = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    userText?: string;
    spokenTextFallback?: string;
  }) => {
    if (!activeScenario) return;
    setProcessingRoleplay(true);
    setErrorMsg(null);
    const dialogueQaTurnsCount = turns.filter(
      (t) => t.speaker === 'user' && (t.phase === 'dialogue_qa' || !t.phase),
    ).length;

    try {
      const res = await apiPost<{
        userTranscript: string;
        turnScore: number;
        coachingVi: string;
        betterAlternativeEn: string;
        aiReplyEn: string;
        aiReplyVi: string;
        suggestedUserHintEn: string;
        aiVoiceStyle?: string;
        readyForFreeRoleplay?: boolean;
      }>('/api/ai/roleplay/turn', {
        scenarioTitle: activeScenario.title,
        level: roleplayLevel,
        userRole: effectiveUserRole,
        aiRole: effectiveAiRole,
        languageMode,
        roleplayPhase,
        dialogueQaTurnsCount,
        sampleDialogue: (activeScenario.shadowingLines || []).map((l) => ({
          speaker: l.speaker,
          en: l.en,
          vi: l.vi,
        })),
        history: turns.map((t) => ({ speaker: t.roleName, text: t.text })),
        ...payload,
      });

      const userTurn: RoleplayTurn = {
        speaker: 'user',
        roleName: effectiveUserRole,
        text: res.userTranscript,
        turnScore: res.turnScore,
        coachingVi: res.coachingVi,
        betterAlternativeEn: res.betterAlternativeEn,
        phase: roleplayPhase,
      };
      const aiTurn: RoleplayTurn = {
        speaker: 'ai',
        roleName: effectiveAiRole,
        text: res.aiReplyEn,
        translationVi: res.aiReplyVi,
        phase: roleplayPhase,
        voiceStyle: res.aiVoiceStyle,
      };

      setTurns((prev) => [...prev, userTurn, aiTurn]);
      setSuggestedHint(res.suggestedUserHintEn);
      if (roleplayPhase === 'dialogue_qa' && (res.readyForFreeRoleplay || dialogueQaTurnsCount + 1 >= 2)) {
        setDialogueQaReadyForNext(true);
      }
      setTextReply('');
      playTtsAudio(res.aiReplyEn, {
        accent: voiceAccent,
        gender: aiVoiceGender,
        style: res.aiVoiceStyle,
        expressive: voiceExpressive,
      }).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi xử lý lượt hội thoại.');
    } finally {
      setProcessingRoleplay(false);
    }
  };

  const handleRoleplayMicToggle = async () => {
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
      const { audioBase64, mimeType, transcript } = await recorderSession.stop();
      setRecorderSession(null);
      await submitRoleplayTurn({ audioBase64, mimeType, spokenTextFallback: transcript });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi gửi ghi âm nhập vai.');
    }
  };

  const handleFinishAndEvaluate = async () => {
    if (!activeScenario) return;
    setEvaluatingRubric(true);
    setErrorMsg(null);
    try {
      const evalRes = await apiPost<RoleplayRubric>('/api/ai/roleplay/evaluate', {
        scenarioTitle: activeScenario.title,
        level: roleplayLevel,
        userRole: effectiveUserRole,
        turns: turns.map((t) => ({ speaker: t.roleName, text: t.text })),
      });
      setRubric(evalRes);
      setSavedMistakeKeys({});
      setStage('rubric');
      await onSaveCompletedSession(
        {
          scenarioId: activeScenario.id,
          scenarioTitle: activeScenario.titleVi,
          level: roleplayLevel,
          mode: 'roleplay',
          turns,
          overallScore: evalRes.overallScore,
          pronunciationScore: evalRes.pronunciation,
          fluencyScore: evalRes.fluency,
          vocabularyScore: evalRes.vocabulary,
          grammarScore: evalRes.grammar,
          summaryVi: evalRes.summaryVi,
        },
        Math.max(30, Math.round(evalRes.overallScore * 0.8)),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể chấm điểm tổng kết.');
    } finally {
      setEvaluatingRubric(false);
    }
  };

  // Scenario Directory View
  if (!activeScenario) {
    return (
      <div className="space-y-8">
        <section className="hero-grid-bg rounded-3xl border border-slate-200/80 dark:border-slate-800 px-5 py-6 md:px-8 md:py-7 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-[#FFEDD5] dark:bg-orange-950/45 border border-orange-200/80 dark:border-orange-800/60 items-center justify-center shrink-0 p-1.5">
                <FeatureCardArtwork variant="roleplay" />
              </div>
              <div>
                <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                  Nghe &amp; Nhại theo → Chọn vai &amp; Độ khó A1–C1 → AI Roleplay → Sửa lỗi vào Review
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#243658] dark:text-slate-50 tracking-tight leading-snug mt-1">
                  <span className="inline-block bg-[#FDE047] dark:bg-amber-400 text-[#1E293B] px-2.5 py-0.5 rounded-lg -rotate-1 mr-1.5">
                    AI Roleplay
                  </span>
                  &amp; Tình Huống Thực Tế
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  Luyện nghe và nhại theo hội thoại mẫu trước, sau đó tự chọn vai nhân vật, độ khó A1–C1 và chế độ Song ngữ / English Only để đối đáp cùng AI.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1 p-1 bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs shadow-xs">
                <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ml-1 mr-0.5" />
                <button
                  type="button"
                  onClick={() => setLanguageMode('bilingual')}
                  className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                    languageMode === 'bilingual'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Song ngữ
                </button>
                <button
                  type="button"
                  onClick={() => setLanguageMode('english_only')}
                  className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                    languageMode === 'english_only'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  English Only
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowAiCreator((v) => !v)}
                className="px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Tạo tình huống bằng AI
              </button>
            </div>
          </div>
        </section>

        {showAiCreator && (
          <form
            onSubmit={handleGenerateAiScenario}
            className="bg-white dark:bg-[#1E293B] border border-sky-300 dark:border-sky-500/40 rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-700 dark:text-sky-300">
              <Sparkles className="w-4 h-4" />
              AI Biên Soạn Tình Huống Theo Yêu Cầu (A1–C1)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <input
                type="text"
                value={aiTopicInput}
                onChange={(e) => setAiTopicInput(e.target.value)}
                placeholder="Ví dụ: Xin nghỉ phép gấp với sếp, Báo lỗi máy CNC với nhà cung cấp..."
                className="md:col-span-8 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
              />
              <select
                value={aiLevelInput}
                onChange={(e) => setAiLevelInput(e.target.value as CefrLevel)}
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
                disabled={creatingScenario || !aiTopicInput.trim()}
                className="md:col-span-2 px-4 py-2.5 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {creatingScenario ? 'Đang tạo...' : 'Tạo bài học'}
              </button>
            </div>
          </form>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Level Filter Bar + YouTube Source Switch + Standard Voice Selector */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-fit shadow-sm dark:shadow-none">
              {LEVELS.map((lvl) => {
                const count =
                  lvl === 'ALL'
                    ? scenarios.filter((s) => (sourceFilter === 'YOUTUBE' ? Boolean(s.channelSource) : true)).length
                    : scenarios.filter(
                        (s) => s.level === lvl && (sourceFilter === 'YOUTUBE' ? Boolean(s.channelSource) : true),
                      ).length;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setFilterLevel(lvl)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      filterLevel === lvl
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lvl === 'ALL'
                      ? `Tất cả (${count})`
                      : `${lvl} · ${count} bài (${LEVEL_LINE_LABELS[lvl]} câu)`}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm dark:shadow-none">
                <button
                  type="button"
                  onClick={() => setSourceFilter('ALL')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                    sourceFilter === 'ALL'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Toàn bộ kho
                </button>
                <button
                  type="button"
                  onClick={() => setSourceFilter('YOUTUBE')}
                  className={`px-2.5 py-1 rounded inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    sourceFilter === 'YOUTUBE'
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  Kênh YouTube ({youtubeScenarioCount})
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm dark:shadow-none">
                <span className="px-2 text-slate-500 dark:text-slate-400">Giọng:</span>
                <button
                  type="button"
                  onClick={() => updateVoiceAccent('US')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                    voiceAccent === 'US'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Anh - Mỹ (US)
                </button>
                <button
                  type="button"
                  onClick={() => updateVoiceAccent('UK')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                    voiceAccent === 'UK'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Anh - Anh (UK)
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm dark:shadow-none">
                <span className="px-2 text-slate-500 dark:text-slate-400">AI:</span>
                <button
                  type="button"
                  onClick={() => updateAiVoiceGender('female')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                    aiVoiceGender === 'female'
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Nữ
                </button>
                <button
                  type="button"
                  onClick={() => updateAiVoiceGender('male')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                    aiVoiceGender === 'male'
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Nam
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Scenario Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredScenarios.map((sc) => {
            const matchedCat = CURRICULUM_CATEGORIES.find(
              (c) =>
                c.titleVi.toLowerCase() === sc.category.toLowerCase() ||
                sc.category.toLowerCase().includes(c.titleEn.toLowerCase()),
            );
            const catId = matchedCat?.id || 'daily_life';
            const bento = getCategoryBentoStyle(catId);
            const ytThumb = sc.youtubeVideoId ? getYoutubeThumbnail(sc.youtubeVideoId) : null;
            return (
              <div
                key={sc.id}
                className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#243658] dark:hover:border-sky-400 transition-all hover:-translate-y-0.5 shadow-xs"
              >
                <div>
                  {ytThumb ? (
                    <div className="aspect-video bg-slate-950 relative overflow-hidden border-b border-slate-100 dark:border-slate-800">
                      <img
                        src={ytThumb}
                        alt={sc.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = getCategoryImage(sc.category);
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className={`px-5 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-700/80 ${bento.pastelBg}`}>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CategoryArtwork categoryId={catId} className="w-8 h-8 shrink-0" />
                        <span className={`text-xs font-semibold truncate ${bento.badgeText}`}>
                          {sc.category}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#243658] dark:text-sky-300 shrink-0">
                        {sc.level}
                      </span>
                    </div>
                  )}

                  <div className="p-5 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">{sc.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{sc.shadowingLines.length} câu mẫu</span>
                    </div>
                    {sc.channelSource && (
                      <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5 shrink-0" />
                        <span>Kênh: {sc.channelSource}</span>
                      </div>
                    )}
                    <h3 className="text-lg font-bold text-[#243658] dark:text-slate-100">{sc.titleVi}</h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{sc.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">{sc.descriptionVi}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2">
                  <button
                    type="button"
                    onClick={() => openScenario(sc)}
                    className="w-full px-4 py-2.5 bg-slate-100 hover:bg-[#243658] hover:text-white dark:bg-slate-800 dark:hover:bg-sky-500 dark:hover:text-slate-950 border border-slate-200 dark:border-slate-600 hover:border-[#243658] dark:hover:border-sky-400 text-[#243658] dark:text-slate-100 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Nghe mẫu & Nhập vai AI
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* 50-Topic Instant Roleplay Launcher across 8 Categories */}
        <section className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
                Kho 50 tình huống mở rộng theo 8 lĩnh vực
              </div>
              <h2 className="text-xl font-bold text-[#243658] dark:text-slate-100 mt-0.5">
                Chọn Nhanh Tình Huống Từ 8 Danh Mục
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Độ khó tạo tình huống:</span>
              <select
                value={topicLevel}
                onChange={(e) => setTopicLevel(e.target.value as CefrLevel)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
              >
                {CEFR_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    Level {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {CURRICULUM_CATEGORIES.map((cat) => {
              const active = selectedCatId === cat.id;
              const bento = getCategoryBentoStyle(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`group rounded-2xl overflow-hidden flex flex-col text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer bg-white dark:bg-slate-800/90 ${
                    active
                      ? 'border-2 border-[#243658] dark:border-sky-400 shadow-[0_3px_0_#243658] dark:shadow-none'
                      : 'border border-slate-200 dark:border-slate-700/80 hover:border-[#243658] dark:hover:border-sky-400 shadow-xs'
                  }`}
                >
                  <div className={`w-full px-2.5 py-2.5 flex items-center justify-between gap-1 ${bento.pastelBg}`}>
                    <CategoryArtwork categoryId={cat.id} className="w-8 h-8 shrink-0" />
                    <span className={`text-[10px] font-mono font-bold tabular-nums ${bento.badgeText}`}>
                      0{cat.number} · {cat.topics.length}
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {selectedCurriculumCategory.topics.map((topic) => (
              <div
                key={topic.id}
                className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-sky-700 dark:text-sky-300">Gợi ý {topic.defaultLevel}</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedCurriculumCategory.titleEn}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{topic.titleVi}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{topic.titleEn}</div>
                </div>
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => handleLaunchTopicScenario(topic)}
                    disabled={launchingTopicId !== null}
                    className="w-full px-3 py-2 bg-white hover:bg-[#243658] hover:text-white dark:bg-slate-800 dark:hover:bg-sky-500 dark:hover:text-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#243658] dark:text-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {launchingTopicId === topic.id
                      ? 'AI đang chuẩn bị...'
                      : `Mở tình huống (${topicLevel})`}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const safeShadowLines = Array.isArray(activeScenario.shadowingLines) ? activeScenario.shadowingLines : [];
  const currentLine = safeShadowLines[lineIdx] || safeShadowLines[0] || {
    speaker: activeScenario.aiRole || 'Speaker',
    en: activeScenario.openingAiLine || '',
    vi: activeScenario.openingAiLineVi || '',
    ipa: '',
    focusPhoneme: '',
  };
  const hideViInRoleplay = languageMode === 'english_only' || !showViTranslation;
  const activeStudyVocab =
    activeScenario.studyVocabulary && activeScenario.studyVocabulary.length > 0
      ? activeScenario.studyVocabulary
      : extraGuides[activeScenario.id]?.studyVocabulary || [];
  const activeStudyPhrases =
    activeScenario.studyPhrases && activeScenario.studyPhrases.length > 0
      ? activeScenario.studyPhrases
      : extraGuides[activeScenario.id]?.studyPhrases || [];

  // Active Two-Stage Sandbox View
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopFullDialoguePlayback();
              setActiveScenario(null);
            }}
            className="p-2 bg-white dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer shadow-sm dark:shadow-none"
            title="Quay lại danh sách tình huống"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
              <span className="font-mono text-sky-700 dark:text-sky-300 font-semibold">{roleplayLevel}</span>
              <span aria-hidden="true">·</span>
              <span>{activeScenario.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                Vai bạn: <span className="text-slate-800 dark:text-slate-200 font-medium">{effectiveUserRole}</span>
              </span>
              {activeScenario.channelSource && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-300">
                    Kênh {activeScenario.channelSource}
                  </span>
                </>
              )}
              {activeScenario.youtubeVideoId && (
                <a
                  href={`https://www.youtube.com/watch?v=${activeScenario.youtubeVideoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 hover:text-sky-600 dark:hover:text-sky-200 underline underline-offset-2"
                >
                  <ExternalLink className="w-3 h-3" />
                  Xem video gốc
                </a>
              )}
            </div>
            <h2 className="text-xl font-semibold text-[#243658] dark:text-slate-100">{activeScenario.titleVi}</h2>
          </div>
        </div>

        {/* 2-Stage Progress Switcher */}
        <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg w-fit shadow-sm dark:shadow-none">
          <button
            type="button"
            onClick={() => setStage('shadowing')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stage === 'shadowing'
                ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            1. Nghe & Nhại theo
          </button>
          <button
            type="button"
            onClick={enterRoleplayStage}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stage === 'roleplay'
                ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            2. AI Roleplay
          </button>
          {rubric && (
            <button
              type="button"
              onClick={() => setStage('rubric')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                stage === 'rubric'
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              3. Bảng điểm & Sửa lỗi
            </button>
          )}
        </div>
      </div>

      {/* Roleplay & Voice Configurator Bar */}
      <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm dark:shadow-none">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5">
            <span className="text-slate-500 dark:text-slate-400">Vai của bạn:</span>
            <strong className="text-sky-700 dark:text-sky-300">{effectiveUserRole}</strong>
            <span className="text-slate-400 dark:text-slate-500">vs AI:</span>
            <strong className="text-emerald-700 dark:text-emerald-300">{effectiveAiRole}</strong>
            <button
              type="button"
              onClick={handleSwapRoles}
              className="ml-1 px-2 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded inline-flex items-center gap-1 cursor-pointer"
              title="Đổi vai trò"
            >
              <ArrowLeftRight className="w-3 h-3" />
              Đổi vai
            </button>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5">
            <span className="text-slate-500 dark:text-slate-400">Độ khó:</span>
            <select
              value={roleplayLevel}
              onChange={(e) => setRoleplayLevel(e.target.value as CefrLevel)}
              className="bg-transparent font-mono font-semibold text-sky-700 dark:text-sky-300 focus:outline-none cursor-pointer"
            >
              {CEFR_LEVELS.map((l) => (
                <option key={l} value={l} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                  {l}
                </option>
              ))}
            </select>
            {roleplayLevel !== activeScenario.level && (
              <button
                type="button"
                onClick={handleRegenerateAtDifficulty}
                disabled={regeneratingLevel}
                className="px-2 py-0.5 bg-sky-50 dark:bg-sky-500/20 hover:bg-sky-100 dark:hover:bg-sky-500/30 border border-sky-200 dark:border-sky-500/40 text-sky-700 dark:text-sky-200 rounded inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${regeneratingLevel ? 'animate-spin' : ''}`} />
                {regeneratingLevel ? 'Đang tạo...' : `Tạo lại bản ${roleplayLevel}`}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* US / UK Accent Switch */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg">
            <span className="px-1.5 text-slate-500 dark:text-slate-400">Giọng:</span>
            <button
              type="button"
              onClick={() => updateVoiceAccent('US')}
              className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                voiceAccent === 'US'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Anh-Mỹ
            </button>
            <button
              type="button"
              onClick={() => updateVoiceAccent('UK')}
              className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                voiceAccent === 'UK'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Anh-Anh
            </button>
          </div>

          {/* Male / Female / Auto Dual Voice Switch */}
          {stage === 'shadowing' ? (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg">
              <button
                type="button"
                onClick={() => setShadowVoiceMode('auto')}
                className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                  shadowVoiceMode === 'auto'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Nam & Nữ
              </button>
              <button
                type="button"
                onClick={() => setShadowVoiceMode('female')}
                className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                  shadowVoiceMode === 'female'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Nữ
              </button>
              <button
                type="button"
                onClick={() => setShadowVoiceMode('male')}
                className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                  shadowVoiceMode === 'male'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Nam
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg">
              <span className="px-1.5 text-slate-500 dark:text-slate-400">Giọng AI:</span>
              <button
                type="button"
                onClick={() => updateAiVoiceGender('female')}
                className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                  aiVoiceGender === 'female'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Nữ
              </button>
              <button
                type="button"
                onClick={() => updateAiVoiceGender('male')}
                className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                  aiVoiceGender === 'male'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Nam
              </button>
            </div>
          )}

          {/* Voice Expressiveness Mode */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg">
            <span className="px-1.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">Sắc thái:</span>
            <button
              type="button"
              onClick={() => updateVoiceExpressive(true)}
              className={`px-2 py-1 rounded cursor-pointer transition-colors whitespace-nowrap ${
                voiceExpressive
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Giọng AI tự nhiên giàu cảm xúc và ngữ điệu thật"
            >
              Cảm xúc
            </button>
            <button
              type="button"
              onClick={() => updateVoiceExpressive(false)}
              className={`px-2 py-1 rounded cursor-pointer transition-colors whitespace-nowrap ${
                !voiceExpressive
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Giọng đọc chuẩn mực rõ từng âm"
            >
              Chuẩn rõ
            </button>
          </div>

          {/* Language Mode */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg">
            <Languages className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ml-1 mr-0.5" />
            <button
              type="button"
              onClick={() => setLanguageMode('bilingual')}
              className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                languageMode === 'bilingual'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Song ngữ
            </button>
            <button
              type="button"
              onClick={() => setLanguageMode('english_only')}
              className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                languageMode === 'english_only'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              English Only
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STAGE 1: SHADOWING MODE */}
      {stage === 'shadowing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-6 flex flex-col justify-between gap-6 shadow-sm dark:shadow-none">
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Câu <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-semibold">{lineIdx + 1}/{activeScenario.shadowingLines.length}</span> · Nhân vật: <span className="text-slate-800 dark:text-slate-200 font-medium">{currentLine.speaker}</span> · Giọng {voiceAccent} {resolveLineGender(lineIdx) === 'female' ? 'Nữ' : 'Nam'}
                </span>
                <div className="flex items-center gap-1">
                  {([0.75, 1.0, 1.25] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setSpeed(spd)}
                      className={`px-2 py-1 rounded text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                        speed === spd
                          ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/70 rounded-xl p-5 space-y-3">
                <ClickableTranscript
                  text={currentLine.en}
                  isPlaying={isPlayingLine}
                  progressRatio={lineProgress}
                  onWordClick={onLookupWord}
                  className="text-xl md:text-2xl font-medium text-slate-900 dark:text-slate-50 leading-relaxed"
                />
                <div className="font-mono text-xs text-sky-700 dark:text-sky-300/90">{currentLine.ipa}</div>
                {languageMode === 'bilingual' && (
                  <div className="text-sm text-slate-600 dark:text-slate-300">{currentLine.vi}</div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Danh sách câu trong tình huống ({activeScenario.shadowingLines.length} câu)</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={lineIdx === 0}
                      onClick={() => {
                        setLineIdx((i) => Math.max(0, i - 1));
                        setPronFeedback(null);
                      }}
                      className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 rounded text-slate-700 dark:text-slate-200 inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={lineIdx >= activeScenario.shadowingLines.length - 1}
                      onClick={() => {
                        setLineIdx((i) => Math.min(activeScenario.shadowingLines.length - 1, i + 1));
                        setPronFeedback(null);
                      }}
                      className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 rounded text-slate-700 dark:text-slate-200 inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      Tiếp
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {activeScenario.shadowingLines.map((l, idx) => {
                    const lineGender =
                      shadowVoiceMode === 'auto'
                        ? getSpeakerAutoGender(activeScenario.shadowingLines, idx)
                        : shadowVoiceMode;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          stopFullDialoguePlayback();
                          setLineIdx(idx);
                          setPronFeedback(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                          idx === lineIdx
                            ? 'bg-sky-50 border-sky-400 text-[#243658] dark:bg-sky-500/15 dark:border-sky-400/60 dark:text-slate-100'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 dark:bg-slate-900/50 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        <span className="truncate">
                          <span className="font-mono mr-2 tabular-nums">{idx + 1}.</span>
                          <span className="text-sky-700 dark:text-sky-300/90 mr-1.5 font-medium">
                            [{l.speaker} · {lineGender === 'female' ? 'Nữ' : 'Nam'}]
                          </span>
                          {l.en}
                        </span>
                        {completedLineIndices.includes(idx) && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePlayShadowLine(lineIdx)}
                  disabled={isRecording}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-sm font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  {isPlayingLine && !isPlayingAll
                    ? 'Đang đọc...'
                    : `Nghe mẫu (${voiceAccent} · ${resolveLineGender(lineIdx) === 'female' ? 'Nữ' : 'Nam'})`}
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlayAllDialogue}
                  disabled={isRecording}
                  className={`px-3.5 py-2 border text-sm font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    isPlayingAll
                      ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100 dark:bg-amber-500/20 dark:border-amber-400 dark:text-amber-200 dark:hover:bg-amber-500/30'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {isPlayingAll ? (
                    <>
                      <Square className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                      Dừng toàn bài
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Nghe toàn bài
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleShadowRecordToggle}
                  disabled={analyzingPron}
                  className={`px-3.5 py-2 text-sm font-semibold rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    isRecording
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                  }`}
                >
                  {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isRecording ? 'Dừng & Chấm âm' : analyzingPron ? 'Đang chấm...' : 'Nói nhại theo'}
                </button>

                <button
                  type="button"
                  onClick={handleNextShadowLine}
                  disabled={lineIdx >= activeScenario.shadowingLines.length - 1}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-sm font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40 cursor-pointer"
                >
                  Câu tiếp theo
                  <ChevronRight className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                </button>
                {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}
              </div>

              <button
                type="button"
                onClick={enterRoleplayStage}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold rounded-lg whitespace-nowrap cursor-pointer"
              >
                Sang Chặng 2: AI Roleplay
              </button>
            </div>
          </div>

          {/* Right Zone: Study Vocabulary & Patterns OR Pronunciation Feedback */}
          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-6 flex flex-col gap-4 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700/80">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setStage1RightTab('study')}
                  className={`px-2.5 py-1 rounded inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    stage1RightTab === 'study'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Từ & Mẫu câu ({activeStudyVocab.length + activeStudyPhrases.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStage1RightTab('feedback')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                    stage1RightTab === 'feedback'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Chấm phát âm {pronFeedback ? `(${pronFeedback.ipaAccuracyPercent ?? pronFeedback.score}% IPA)` : ''}
                </button>
              </div>
            </div>

            {stage1RightTab === 'study' ? (
              <div className="space-y-4 overflow-y-auto max-h-[520px] pr-1">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Trọng tâm phát âm câu {lineIdx + 1}</div>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 font-medium">{currentLine.focusPhoneme}</p>
                </div>

                {activeStudyVocab.length === 0 && activeStudyPhrases.length === 0 ? (
                  <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 text-xs text-slate-600 dark:text-slate-300">
                    <p>Chưa có danh sách từ vựng & mẫu câu tóm tắt cho tình huống này.</p>
                    <button
                      type="button"
                      onClick={handleGenerateStudyGuide}
                      disabled={loadingGuide}
                      className="px-3 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {loadingGuide ? 'AI đang trích xuất...' : 'AI gợi ý từ vựng & mẫu câu'}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                        Từ vựng cần học ({activeStudyVocab.length})
                      </div>
                      <div className="space-y-2">
                        {activeStudyVocab.map((v, idx) => (
                          <div
                            key={`${v.word}-${idx}`}
                            className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onLookupWord(v.word, v.exampleEn || currentLine.en)}
                                  className="font-semibold text-slate-900 dark:text-slate-100 hover:text-sky-700 dark:hover:text-sky-300 underline decoration-slate-400 dark:decoration-slate-600 underline-offset-2 cursor-pointer"
                                >
                                  {v.word}
                                </button>
                                <span className="font-mono text-sky-700 dark:text-sky-300/90">{v.ipa}</span>
                                {v.partOfSpeech && (
                                  <span className="text-slate-500 dark:text-slate-400 italic">({v.partOfSpeech})</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  playTtsAudio(v.word, { accent: voiceAccent, gender: aiVoiceGender }).catch(() => {})
                                }
                                className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 cursor-pointer shrink-0"
                                title="Nghe phát âm từ"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="text-slate-800 dark:text-slate-200">{v.meaningVi}</div>
                            {v.exampleEn && <div className="text-slate-500 dark:text-slate-400 italic">"{v.exampleEn}"</div>}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700/70">
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Mẫu câu cần học ({activeStudyPhrases.length})
                      </div>
                      <div className="space-y-2">
                        {activeStudyPhrases.map((p, idx) => (
                          <div
                            key={`${p.phrase}-${idx}`}
                            className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-1 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-emerald-700 dark:text-emerald-300">{p.phrase}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  playTtsAudio(p.exampleEn || p.phrase, {
                                    accent: voiceAccent,
                                    gender: aiVoiceGender,
                                  }).catch(() => {})
                                }
                                className="p-1 text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer shrink-0"
                                title="Nghe mẫu câu"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="text-slate-800 dark:text-slate-200">{p.meaningVi}</div>
                            {p.usageNoteVi && <div className="text-slate-500 dark:text-slate-400">{p.usageNoteVi}</div>}
                            {p.exampleEn && <div className="text-sky-700 dark:text-sky-300/90 italic">VD: "{p.exampleEn}"</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Trọng tâm phát âm câu này</div>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-1 font-medium">{currentLine.focusPhoneme}</p>
                </div>

                {pronFeedback ? (
                  <PronunciationResultPanel
                    feedback={pronFeedback}
                    recordedAudioUrl={recordedAudioUrl}
                    onPlaySample={() => handlePlayShadowLine(lineIdx)}
                    onWordLookup={(w) => onLookupWord(w, currentLine.en)}
                  />
                ) : (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Hãy bấm <strong className="text-slate-900 dark:text-slate-200">Nghe mẫu</strong> hoặc{' '}
                    <strong className="text-slate-900 dark:text-slate-200">Nghe toàn bài</strong> để làm quen nhịp điệu, sau đó bấm{' '}
                    <strong className="text-slate-900 dark:text-slate-200">Nói nhại theo</strong>. Khi sẵn sàng, chuyển sang Chặng 2 để nhập vai cùng AI.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAGE 2: ROLEPLAY WITH AI (2A: Sample Dialogue Q&A -> 2B: Open AI Roleplay) */}
      {stage === 'roleplay' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-6 flex flex-col justify-between gap-4 min-h-[500px] shadow-sm dark:shadow-none">
            <div className="space-y-3 border-b border-slate-200 dark:border-slate-700/80 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Bạn nhập vai <strong className="text-sky-700 dark:text-sky-300">{effectiveUserRole}</strong> · AI đóng vai{' '}
                  <strong className="text-emerald-700 dark:text-emerald-300">{effectiveAiRole}</strong>
                </div>
                {languageMode === 'bilingual' ? (
                  <button
                    type="button"
                    onClick={() => setShowViTranslation((v) => !v)}
                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showViTranslation ? 'Ẩn dịch tiếng Việt' : 'Hiện dịch tiếng Việt'}
                  </button>
                ) : (
                  <span className="text-xs font-mono text-amber-700 dark:text-amber-300">English Only Mode</span>
                )}
              </div>

              {/* 2-Step Roleplay Flow Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => switchRoleplayPhase('dialogue_qa')}
                    className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      roleplayPhase === 'dialogue_qa'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Bước 2A · Hỏi đáp hội thoại mẫu
                  </button>
                  <button
                    type="button"
                    onClick={() => switchRoleplayPhase('free_roleplay')}
                    className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      roleplayPhase === 'free_roleplay'
                        ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Bước 2B · Hỏi đáp tự do với AI
                  </button>
                </div>

                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {roleplayPhase === 'dialogue_qa'
                    ? 'Đóng vai hỏi & đáp về nội dung hội thoại Chặng 1'
                    : 'Mở rộng hỏi đáp & ứng biến trực tiếp cùng AI'}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto max-h-96 pr-1">
              {loadingDialogueOpener && turns.length === 0 && (
                <div className="text-xs text-sky-700 dark:text-sky-300 italic py-4">
                  AI đang nhập vai và chuẩn bị câu hỏi từ đoạn hội thoại mẫu Chặng 1...
                </div>
              )}

              {turns.map((turn, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${turn.speaker === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    {turn.roleName}
                    {turn.phase && (
                      <span className="ml-1.5 text-slate-400 dark:text-slate-500">
                        · {turn.phase === 'dialogue_qa' ? 'Hội thoại mẫu' : 'Hỏi đáp tự do'}
                      </span>
                    )}
                    {turn.turnScore !== undefined && (
                      <span className="ml-2 font-mono text-sky-700 dark:text-sky-300 font-semibold">· {turn.turnScore}/100</span>
                    )}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-xl p-3.5 border text-sm space-y-1.5 ${
                      turn.speaker === 'user'
                        ? 'bg-sky-50 border-sky-200 text-slate-900 dark:bg-sky-500/15 dark:border-sky-500/40 dark:text-slate-100'
                        : 'bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-900/80 dark:border-slate-700 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <ClickableTranscript
                        text={turn.text}
                        onWordClick={onLookupWord}
                        className="text-sm leading-relaxed text-slate-900 dark:text-slate-100"
                      />
                      {turn.speaker === 'ai' && (
                        <button
                          type="button"
                          onClick={() =>
                            playTtsAudio(turn.text, {
                              accent: voiceAccent,
                              gender: aiVoiceGender,
                              style: turn.voiceStyle,
                              expressive: voiceExpressive,
                            })
                          }
                          className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 shrink-0 cursor-pointer"
                          title={`Nghe lại câu AI (${voiceAccent} · ${aiVoiceGender === 'female' ? 'Nữ' : 'Nam'}${voiceExpressive ? ' · Cảm xúc' : ''})`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {!hideViInRoleplay && turn.translationVi && (
                      <div className="text-xs text-slate-500 dark:text-slate-400">{turn.translationVi}</div>
                    )}
                    {turn.coachingVi && (
                      <div className="pt-1.5 border-t border-sky-200 dark:border-sky-500/20 text-xs text-amber-700 dark:text-amber-300">
                        {languageMode === 'english_only' ? 'Coach: ' : 'Góp ý: '}
                        {turn.coachingVi}
                        {turn.betterAlternativeEn && (
                          <div className="text-emerald-700 dark:text-emerald-300 mt-0.5 font-medium">
                            {languageMode === 'english_only' ? 'More natural: ' : 'Cách nói tự nhiên hơn: '}"
                            {turn.betterAlternativeEn}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {processingRoleplay && (
                <div className="text-xs text-sky-700 dark:text-sky-300 italic">
                  AI đang lắng nghe và phản hồi trong vai nhân vật...
                </div>
              )}
            </div>

            {roleplayPhase === 'dialogue_qa' && dialogueQaReadyForNext && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-700/60 rounded-lg px-3.5 py-2.5 text-xs">
                <span className="text-emerald-800 dark:text-emerald-200 font-medium">
                  Bạn đã hoàn thành phần hỏi đáp nội dung hội thoại mẫu. Sẵn sàng sang hỏi đáp mở rộng chưa?
                </span>
                <button
                  type="button"
                  onClick={() => switchRoleplayPhase('free_roleplay')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold rounded-md inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  Sang Bước 2B: Hỏi đáp tự do với AI
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {suggestedHint && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-300">
                <span>
                  Gợi ý đáp lại: <span className="text-sky-700 dark:text-sky-300 font-medium">"{suggestedHint}"</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    playTtsAudio(suggestedHint, {
                      accent: voiceAccent,
                      gender: aiVoiceGender === 'female' ? 'male' : 'female',
                      expressive: voiceExpressive,
                    }).catch(() => {})
                  }
                  className="text-sky-700 dark:text-sky-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  title="Nghe mẫu câu gợi ý"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Nghe gợi ý
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={handleRoleplayMicToggle}
                disabled={processingRoleplay || loadingDialogueOpener}
                className={`px-4 py-2.5 text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                  isRecording
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
                }`}
              >
                {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {isRecording ? 'Dừng & Gửi giọng nói' : 'Nói đáp lại'}
              </button>
              {isRecording && <WaveformMeter level={micLevel} active={isRecording} />}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (textReply.trim()) submitRoleplayTurn({ userText: textReply.trim() });
                }}
                className="flex-1 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={textReply}
                  onChange={(e) => setTextReply(e.target.value)}
                  disabled={processingRoleplay || loadingDialogueOpener || isRecording}
                  placeholder={
                    roleplayPhase === 'dialogue_qa'
                      ? 'Hỏi hoặc trả lời về đoạn hội thoại mẫu bằng tiếng Anh...'
                      : 'Nhập câu hỏi hoặc câu trả lời tiếng Anh của bạn...'
                  }
                  className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={processingRoleplay || loadingDialogueOpener || !textReply.trim()}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer"
                  title="Gửi văn bản"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-6 flex flex-col justify-between gap-4 shadow-sm dark:shadow-none">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs w-fit">
                <button
                  type="button"
                  onClick={() => setStage2RightTab('study')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors whitespace-nowrap ${
                    stage2RightTab === 'study'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Từ &amp; Mẫu câu
                </button>
                <button
                  type="button"
                  onClick={() => setStage2RightTab('dialogue')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors whitespace-nowrap ${
                    stage2RightTab === 'dialogue'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Hội thoại mẫu ({safeShadowLines.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStage2RightTab('guide')}
                  className={`px-2.5 py-1 rounded cursor-pointer transition-colors whitespace-nowrap ${
                    stage2RightTab === 'guide'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Hướng dẫn
                </button>
              </div>

              {stage2RightTab === 'study' ? (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1 text-xs">
                  {activeStudyVocab.length === 0 && activeStudyPhrases.length === 0 ? (
                    <button
                      type="button"
                      onClick={handleGenerateStudyGuide}
                      disabled={loadingGuide}
                      className="px-3 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {loadingGuide ? 'AI đang tạo gợi ý...' : 'AI gợi ý từ & mẫu câu'}
                    </button>
                  ) : (
                    <>
                      <div className="font-semibold text-emerald-700 dark:text-emerald-300">Mẫu câu áp dụng ngay</div>
                      {activeStudyPhrases.map((p, idx) => (
                        <div
                          key={`${p.phrase}-${idx}`}
                          className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{p.phrase}</span>
                            <button
                              type="button"
                              onClick={() => setTextReply(p.exampleEn || p.phrase)}
                              className="px-2 py-0.5 bg-sky-50 dark:bg-sky-500/20 hover:bg-sky-100 dark:hover:bg-sky-500/30 border border-sky-200 dark:border-sky-500/40 text-sky-700 dark:text-sky-300 rounded whitespace-nowrap cursor-pointer shrink-0 font-medium"
                            >
                              Dùng mẫu
                            </button>
                          </div>
                          <div className="text-slate-600 dark:text-slate-300">{p.meaningVi}</div>
                        </div>
                      ))}

                      <div className="font-semibold text-sky-700 dark:text-sky-300 pt-1">Từ khóa nên dùng</div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeStudyVocab.map((v, idx) => (
                          <button
                            key={`${v.word}-${idx}`}
                            type="button"
                            onClick={() => onLookupWord(v.word, v.exampleEn || '')}
                            className="px-2.5 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-sky-400 rounded-lg text-slate-800 dark:text-slate-200 cursor-pointer"
                            title={`${v.ipa} — ${v.meaningVi}`}
                          >
                            {v.word} <span className="text-slate-500 dark:text-slate-400">· {v.meaningVi}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : stage2RightTab === 'dialogue' ? (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1 text-xs">
                  <div className="text-slate-500 dark:text-slate-400">
                    Xem nhanh đoạn hội thoại mẫu Chặng 1 để đặt câu hỏi hoặc trả lời đúng ngữ cảnh:
                  </div>
                  {safeShadowLines.map((l, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sky-700 dark:text-sky-300">
                          {idx + 1}. {l.speaker}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            playTtsAudio(l.en, {
                              accent: voiceAccent,
                              gender: getSpeakerAutoGender(safeShadowLines, idx),
                              expressive: voiceExpressive,
                            }).catch(() => {})
                          }
                          className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 cursor-pointer"
                          title="Nghe lại câu này"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-slate-900 dark:text-slate-100 leading-snug">{l.en}</div>
                      {!hideViInRoleplay && l.vi && (
                        <div className="text-slate-500 dark:text-slate-400">{l.vi}</div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <h3 className="text-base font-semibold text-[#243658] dark:text-slate-100">Lộ trình Chặng 2</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{activeScenario.descriptionVi}</p>
                  <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1.5 pt-2">
                    <div>
                      <strong className="text-slate-800 dark:text-slate-200">Bước 2A:</strong> Nhập vai hỏi &amp; đáp về nội dung đoạn hội thoại mẫu vừa học ở Chặng 1.
                    </div>
                    <div>
                      <strong className="text-slate-800 dark:text-slate-200">Bước 2B:</strong> Chuyển sang hỏi đáp mở rộng &amp; ứng biến thực tế cùng AI.
                    </div>
                    <div>• Bấm vào bất kỳ từ nào trong khung chat để tra từ điển tức thì.</div>
                    <div>• Khi kết thúc, bạn có thể lưu các lỗi sai vào mục Review để ôn lại.</div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {roleplayPhase === 'dialogue_qa' && (
                <button
                  type="button"
                  onClick={() => switchRoleplayPhase('free_roleplay')}
                  className="w-full px-4 py-2.5 bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 border border-sky-200 dark:border-sky-500/40 text-sky-800 dark:text-sky-200 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Chuyển sang Bước 2B: Hỏi đáp tự do với AI →
                </button>
              )}

              <button
                type="button"
                onClick={handleFinishAndEvaluate}
                disabled={evaluatingRubric || turns.filter((t) => t.speaker === 'user').length === 0}
                className="w-full px-4 py-3 bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                {evaluatingRubric ? 'AI đang chấm điểm & lọc lỗi sai...' : 'Kết thúc & Chấm điểm giao tiếp'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 3: FINAL COMMUNICATION RUBRIC + MISTAKES REVIEW SAVE */}
      {stage === 'rubric' && rubric && (
        <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl p-6 space-y-6 shadow-sm dark:shadow-none">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-700/80 pb-5">
            <div>
              <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                Đã lưu vào Lịch sử hội thoại để ôn tập
              </div>
              <h3 className="text-2xl font-semibold text-[#243658] dark:text-slate-50 mt-1">
                Bảng Chấm Điểm & Sửa Lỗi — {activeScenario.titleVi}
              </h3>
            </div>
            <div className="text-left md:text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">Tổng điểm năng lực</div>
              <div className="text-4xl font-semibold font-mono tabular-nums text-sky-700 dark:text-sky-300">
                {rubric.overallScore}/100
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Phát âm', val: rubric.pronunciation },
              { label: 'Độ trôi chảy', val: rubric.fluency },
              { label: 'Từ vựng ngữ cảnh', val: rubric.vocabulary },
              { label: 'Ngữ pháp', val: rubric.grammar },
            ].map((item) => (
              <div key={item.label} className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/70 rounded-lg p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                  {item.val}%
                </div>
              </div>
            ))}
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{rubric.summaryVi}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Điểm làm tốt</div>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {(Array.isArray(rubric.strengthsVi) ? rubric.strengthsVi : []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">Điểm cần cải thiện</div>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {(Array.isArray(rubric.improvementsVi) ? rubric.improvementsVi : []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Flow 3: Mistakes & Upgrades + Save to Review */}
          {Array.isArray(rubric.mistakes) && rubric.mistakes.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700/80">
              <div className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                Sửa lỗi & Đề xuất cách nói hay hơn (Lưu vào Review để ôn lại)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rubric.mistakes.map((m, idx) => {
                  const isSaved = !!savedMistakeKeys[idx];
                  return (
                    <div
                      key={idx}
                      className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono uppercase text-sky-700 dark:text-sky-300 font-semibold">{m.category}</span>
                        <button
                          type="button"
                          onClick={() =>
                            playTtsAudio(m.correctionEn, { accent: voiceAccent, gender: aiVoiceGender })
                          }
                          className="text-sky-700 dark:text-sky-300 hover:text-sky-600 dark:hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe câu chuẩn
                        </button>
                      </div>
                      <div className="text-rose-600 dark:text-rose-300">Câu của bạn: "{m.userSentence}"</div>
                      <div className="text-emerald-700 dark:text-emerald-300 font-medium">Nên sửa thành: "{m.correctionEn}"</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{m.explanationVi}</p>

                      {onSaveMistake && (
                        <button
                          type="button"
                          disabled={isSaved}
                          onClick={async () => {
                            await onSaveMistake({
                              sourceTitle: activeScenario.titleVi,
                              userSentence: m.userSentence,
                              correctionEn: m.correctionEn,
                              explanationVi: m.explanationVi,
                              category: m.category,
                            });
                            setSavedMistakeKeys((prev) => ({ ...prev, [idx]: true }));
                          }}
                          className={`mt-1 px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                            isSaved
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-300'
                              : 'bg-white hover:bg-slate-100 border-slate-200 text-sky-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 dark:text-sky-300'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <BookmarkCheck className="w-3.5 h-3.5" />
                              Đã lưu vào Review
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="w-3.5 h-3.5" />
                              Lưu lỗi sai vào Review
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-sky-700 dark:text-sky-300">Mục tiêu kế tiếp: {rubric.nextGoalVi}</div>
            <button
              type="button"
              onClick={() => openScenario(activeScenario)}
              className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm rounded-lg cursor-pointer"
            >
              Luyện lại tình huống này
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
