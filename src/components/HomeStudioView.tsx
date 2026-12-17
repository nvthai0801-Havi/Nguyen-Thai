import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Compass,
  Edit3,
  Flame,
  Languages,
  LogIn,
  LogOut,
  Mail,
  Mic,
  Moon,
  RefreshCw,
  Save,
  Search,
  Square,
  Sun,
  User as UserIcon,
  Volume2,
  X,
} from 'lucide-react';
import { CURRICULUM_CATEGORIES } from '../data/curriculum';
import {
  PRESET_DAILY_TOPICS,
  PRESET_REFLEX_TOPICS,
  PRESET_SCENARIOS,
  PRESET_SHADOWING_LESSONS,
} from '../data/presets';
import {
  CefrLevel,
  DailyChunkData,
  LanguageMode,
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
import {
  FeatureArtworkVariant,
  FeatureCardArtwork,
  SuaSpeakHeroMascot,
} from './MascotIllustrations';
import { PronunciationResultPanel } from './PronunciationResultPanel';
import { SuaSpeakLogo } from './SuaSpeakLogo';
import { WaveformMeter } from './WaveformMeter';

interface HomeAuthUserInfo {
  uid: string;
  email?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
}

interface HomeStudioViewProps {
  userProfile: UserProfileData | null;
  authUser: HomeAuthUserInfo | null;
  dailyChunk: DailyChunkData;
  loadingChunk: boolean;
  dailyChunkError?: string | null;
  dueReviewCount: number;
  lessonProgressCount: number;
  savedWordsCount: number;
  pendingMistakesCount: number;
  selectedTopic: string;
  selectedLevel: CefrLevel;
  languageMode?: LanguageMode;
  themeMode?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onChangeLanguageMode?: (mode: LanguageMode) => void;
  onChangeTopic: (topic: string) => void;
  onChangeLevel: (level: CefrLevel) => void;
  onRegenerateChunk: () => void;
  onRetryDailyChunk?: () => void;
  onMarkMemorized: (bestScore?: number) => void;
  onNavigate: (tab: NavTab) => void;
  onNavigateMedia?: (mode: 'shadowing' | 'dictation') => void;
  onOpenDictionary?: (word?: string) => void;
  onOpenPlacementTest: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateProfile: (updates: {
    displayName: string;
    learningGoal: string;
    dailyGoalMinutes: number;
    estimatedLevel: CefrLevel;
  }) => Promise<void>;
  onLookupWord: (word: string, context: string) => void;
  onSaveChunkPhrase: (phrase: string, meaningVi: string, exampleEn: string, exampleVi: string) => void;
}

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

interface FeatureTileItem {
  id: string;
  label: string;
  variant: FeatureArtworkVariant;
  bgClass: string;
  onClick: () => void;
}

export const HomeStudioView: React.FC<HomeStudioViewProps> = ({
  userProfile,
  authUser,
  dailyChunk,
  loadingChunk,
  dailyChunkError,
  dueReviewCount,
  lessonProgressCount,
  savedWordsCount,
  pendingMistakesCount,
  selectedTopic,
  selectedLevel,
  languageMode: propLanguageMode,
  themeMode = 'light',
  onToggleTheme,
  onChangeLanguageMode,
  onChangeTopic,
  onChangeLevel,
  onRegenerateChunk,
  onRetryDailyChunk,
  onMarkMemorized,
  onNavigate,
  onNavigateMedia,
  onOpenDictionary,
  onOpenPlacementTest,
  onSignIn,
  onSignOut,
  onUpdateProfile,
  onLookupWord,
  onSaveChunkPhrase,
}) => {
  const initialVoice = getVoicePreferences();
  const [localLanguageMode, setLocalLanguageMode] = useState<LanguageMode>('bilingual');
  const effectiveLanguageMode = propLanguageMode ?? localLanguageMode;
  const setLanguageMode = (mode: LanguageMode) => {
    setLocalLanguageMode(mode);
    onChangeLanguageMode?.(mode);
  };
  const [peekVi, setPeekVi] = useState(false);

  // Global Home Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const dailySectionRef = useRef<HTMLElement | null>(null);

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
    setPeekVi(false);
  }, [dailyChunk?.sentenceEn, selectedTopic, selectedLevel, effectiveLanguageMode]);

  const [savedPhrases, setSavedPhrases] = useState<Record<string, boolean>>({});
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);
  const [draftName, setDraftName] = useState(
    userProfile?.displayName || authUser?.displayName || 'Người học SuaSpeak',
  );
  const [draftGoal, setDraftGoal] = useState(
    userProfile?.learningGoal || 'Giao tiếp tiếng Anh tự tin mỗi ngày',
  );
  const [draftMinutes, setDraftMinutes] = useState(userProfile?.dailyGoalMinutes ?? 15);
  const [draftLevel, setDraftLevel] = useState<CefrLevel>(
    (userProfile?.estimatedLevel as CefrLevel) || selectedLevel,
  );

  useEffect(() => {
    setDraftName(userProfile?.displayName || authUser?.displayName || 'Người học SuaSpeak');
    setDraftGoal(userProfile?.learningGoal || 'Giao tiếp tiếng Anh tự tin mỗi ngày');
    setDraftMinutes(userProfile?.dailyGoalMinutes ?? 15);
    setDraftLevel((userProfile?.estimatedLevel as CefrLevel) || selectedLevel);
  }, [userProfile, authUser, selectedLevel]);

  const handleSaveUserProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg(null);
    setProfileErrorMsg(null);
    try {
      await onUpdateProfile({
        displayName: draftName,
        learningGoal: draftGoal,
        dailyGoalMinutes: draftMinutes,
        estimatedLevel: draftLevel,
      });
      setEditingProfile(false);
      setProfileSavedMsg('Đã cập nhật thông tin người dùng.');
    } catch (err) {
      setProfileErrorMsg(
        err instanceof Error ? err.message : 'Không thể lưu thông tin người dùng. Vui lòng thử lại.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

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

  // Search suggestions across lessons, scenarios, videos, reflex, and dictionary
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ id: string; title: string; subtitle: string; onSelect: () => void }> = [];

    for (const cat of CURRICULUM_CATEGORIES) {
      for (const topic of cat.topics) {
        if (
          topic.titleVi.toLowerCase().includes(q) ||
          topic.titleEn.toLowerCase().includes(q)
        ) {
          results.push({
            id: `topic-${topic.id}`,
            title: topic.titleVi,
            subtitle: `Bài học 8 chủ đề · ${cat.titleVi} · ${topic.defaultLevel}`,
            onSelect: () => onNavigate('learning'),
          });
        }
        if (results.length >= 4) break;
      }
      if (results.length >= 4) break;
    }

    for (const les of PRESET_SHADOWING_LESSONS) {
      if (les.title.toLowerCase().includes(q) || (les.categoryTitleVi || '').toLowerCase().includes(q)) {
        results.push({
          id: `media-${les.id}`,
          title: les.title,
          subtitle: `Shadowing & Dictation · ${les.level}`,
          onSelect: () => (onNavigateMedia ? onNavigateMedia('shadowing') : onNavigate('media')),
        });
      }
      if (results.length >= 7) break;
    }

    for (const sc of PRESET_SCENARIOS) {
      if (sc.titleVi.toLowerCase().includes(q) || sc.title.toLowerCase().includes(q)) {
        results.push({
          id: `sc-${sc.id}`,
          title: sc.titleVi,
          subtitle: `AI Roleplay · ${sc.level}`,
          onSelect: () => onNavigate('scenarios'),
        });
      }
      if (results.length >= 9) break;
    }

    for (const rf of PRESET_REFLEX_TOPICS) {
      if (rf.titleVi.toLowerCase().includes(q) || rf.title.toLowerCase().includes(q)) {
        results.push({
          id: `rf-${rf.id}`,
          title: rf.titleVi,
          subtitle: `Phản xạ 3 buổi · ${rf.level}`,
          onSelect: () => onNavigate('reflex'),
        });
      }
      if (results.length >= 11) break;
    }

    return results.slice(0, 8);
  }, [searchQuery, onNavigate, onNavigateMedia]);

  const featureTiles: FeatureTileItem[] = [
    {
      id: 'learning',
      label: 'Bài học 8 chủ đề',
      variant: 'lessons',
      bgClass: 'bg-[#DCEAFE] dark:bg-sky-950/50',
      onClick: () => onNavigate('learning'),
    },
    {
      id: 'vocab',
      label: 'Học từ vựng',
      variant: 'vocab',
      bgClass: 'bg-[#DCFCE7] dark:bg-emerald-950/45',
      onClick: () => onNavigate('vocab'),
    },
    {
      id: 'dictation',
      label: 'Dictation',
      variant: 'dictation',
      bgClass: 'bg-[#EDE9FE] dark:bg-violet-950/45',
      onClick: () => (onNavigateMedia ? onNavigateMedia('dictation') : onNavigate('media')),
    },
    {
      id: 'translation',
      label: 'Dịch & Đặt câu',
      variant: 'translation',
      bgClass: 'bg-[#FEF3C7] dark:bg-amber-950/45',
      onClick: () => onNavigate('translation'),
    },
    {
      id: 'scenarios',
      label: 'AI Roleplay',
      variant: 'roleplay',
      bgClass: 'bg-[#FFEDD5] dark:bg-orange-950/45',
      onClick: () => onNavigate('scenarios'),
    },
    {
      id: 'shadowing',
      label: 'Shadowing Video',
      variant: 'shadowing',
      bgClass: 'bg-[#FCE7F3] dark:bg-rose-950/45',
      onClick: () => (onNavigateMedia ? onNavigateMedia('shadowing') : onNavigate('media')),
    },
    {
      id: 'reflex',
      label: 'Phản xạ 3 buổi',
      variant: 'reflex',
      bgClass: 'bg-[#E0F2FE] dark:bg-cyan-950/45',
      onClick: () => onNavigate('reflex'),
    },
    {
      id: 'community',
      label: 'Bảng chăm chỉ',
      variant: 'leaderboard',
      bgClass: 'bg-[#FEF9C3] dark:bg-yellow-950/40',
      onClick: () => onNavigate('community'),
    },
  ];

  const chunks = Array.isArray(dailyChunk?.chunks) ? dailyChunk.chunks : [];
  const currentChunk = chunks[activeChunkIndex] || chunks[0];
  const preferredCats = userProfile?.preferredCategories || [];
  const recommendedCategory =
    CURRICULUM_CATEGORIES.find((c) => preferredCats.includes(c.id)) || CURRICULUM_CATEGORIES[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (searchResults.length > 0) {
      searchResults[0].onSelect();
      setSearchFocused(false);
    } else if (onOpenDictionary) {
      onOpenDictionary(searchQuery.trim());
      setSearchFocused(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Airy Hero Stage + Mascot + Search + 8-Card Bento Directory */}
      <section className="hero-grid-bg rounded-3xl border border-slate-200/80 dark:border-slate-800 px-5 py-8 md:px-10 md:py-10 space-y-8 shadow-xs">
        {/* Centered Mascot + Headline */}
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <SuaSpeakHeroMascot className="w-20 h-20 sm:w-24 sm:h-24 shrink-0" />
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#243658] dark:text-slate-50 leading-snug text-balance">
              <span className="inline-block bg-[#FDE047] dark:bg-amber-400 text-[#1E293B] px-3 py-0.5 rounded-lg -rotate-1 mr-2">
                Nền tảng
              </span>
              học giao tiếp tiếng Anh
              <span className="block text-[#5C93C4] dark:text-sky-400 mt-1">
                Luyện nói &amp; Phản xạ AI chất lượng cao
              </span>
            </h1>
          </div>

          {/* Interactive Global Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative max-w-xl mx-auto">
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 shadow-sm focus-within:border-sky-500">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Tìm chủ đề học, bài shadowing, tình huống hoặc từ vựng..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Xóa tìm kiếm"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-2 z-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg overflow-hidden text-left">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={() => {
                      item.onSelect();
                      setSearchFocused(false);
                    }}
                    className="w-full px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100 dark:border-slate-800 last:border-b-0 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.subtitle}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  </button>
                ))}
                <button
                  type="button"
                  onMouseDown={() => {
                    if (onOpenDictionary) onOpenDictionary(searchQuery.trim());
                    setSearchFocused(false);
                  }}
                  className="w-full px-4 py-2.5 bg-sky-50/70 dark:bg-sky-950/40 hover:bg-sky-100/80 dark:hover:bg-sky-900/50 text-xs font-semibold text-sky-700 dark:text-sky-300 flex items-center justify-between cursor-pointer"
                >
                  <span>Tra từ điển AI cho "{searchQuery.trim()}"</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </form>
        </div>

        {/* 8-Card Illustrated Feature Row ("HỌC MIỄN PHÍ" style from reference) */}
        <div className="bg-white/90 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                Học miễn phí · 8 kỹ năng thực chiến
              </span>
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#243658] dark:hover:text-sky-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {themeMode === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      Chuyển giao diện Sáng
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-slate-600" />
                      Bật chế độ Dark Mode
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {featureTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={tile.onClick}
                  className="group bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-[#243658] dark:hover:border-sky-400 rounded-2xl overflow-hidden flex flex-col transition-all duration-150 hover:-translate-y-0.5 shadow-xs cursor-pointer text-center"
                >
                  <div className={`w-full aspect-square flex items-center justify-center p-3 ${tile.bgClass}`}>
                    <FeatureCardArtwork variant={tile.variant} />
                  </div>
                  <div className="px-2 py-2.5 bg-white dark:bg-slate-900/90 border-t border-slate-100 dark:border-slate-700/80 text-xs font-bold text-[#243658] dark:text-slate-100 truncate w-full">
                    {tile.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Two Highlighted Wide Feature Strips (matching bottom two cards in reference) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                if (userProfile?.onboardingCompleted) {
                  dailySectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                } else {
                  onOpenPlacementTest();
                }
              }}
              className="text-left bg-[#FEF3C7]/90 dark:bg-amber-950/35 border-2 border-[#243658] dark:border-amber-400/70 shadow-[0_4px_0_#243658] dark:shadow-none hover:brightness-[0.98] rounded-2xl p-4 flex items-center justify-between gap-4 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <SuaSpeakLogo size={44} />
                <div className="min-w-0">
                  <div className="text-sm md:text-base font-bold text-[#1E293B] dark:text-amber-200 truncate">
                    {userProfile?.onboardingCompleted
                      ? `Lộ trình ${userProfile.estimatedLevel || selectedLevel} · ${recommendedCategory.titleVi}`
                      : 'Placement Test & Tạo Learning Path cá nhân'}
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 truncate">
                    {userProfile?.onboardingCompleted
                      ? `${lessonProgressCount}/50 bài đã hoàn thành · Câu học hôm nay bên dưới`
                      : 'Kiểm tra nhanh Grammar, Nghe & Nói 3 phần để chọn lộ trình đúng trình độ'}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-emerald-700 dark:text-amber-300 shrink-0" />
            </button>

            <div className="bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 text-amber-500" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Tiến độ tích lũy hôm nay
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums mt-0.5">
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300 font-semibold">
                      <Flame className="w-3.5 h-3.5" />
                      {userProfile?.streak ?? 0} ngày
                    </span>
                    <span className="text-sky-700 dark:text-sky-300 font-semibold">{userProfile?.xp ?? 0} XP</span>
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      {dueReviewCount + pendingMistakesCount} cần ôn
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-[#243658] dark:text-sky-300 rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                Học tiếp
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* User Profile & Account Section on Home Screen */}
      <section className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 md:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            {authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt={userProfile?.displayName || authUser.displayName || 'Ảnh đại diện'}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-600 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-sky-700 dark:text-sky-300 font-semibold text-lg shrink-0">
                <UserIcon className="w-6 h-6" />
              </div>
            )}

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="text-sky-700 dark:text-sky-300 font-semibold">Thông tin người dùng</span>
                <span aria-hidden="true">·</span>
                <span className={authUser ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-amber-700 dark:text-amber-300 font-medium'}>
                  {authUser ? 'Đã đồng bộ tài khoản Google' : 'Chế độ khách (chưa đăng nhập)'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  Trình độ {userProfile?.estimatedLevel || selectedLevel}
                </span>
              </div>

              <h2 className="text-lg md:text-xl font-semibold text-slate-900 dark:text-slate-50 truncate">
                {userProfile?.displayName || authUser?.displayName || 'Người học SuaSpeak'}
              </h2>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {authUser?.email || 'Đăng nhập Google để lưu lịch sử & tiến độ trên mọi thiết bị'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300">
                  Mục tiêu {userProfile?.dailyGoalMinutes ?? 15} phút/ngày
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                  {lessonProgressCount}/50 bài · {savedWordsCount} từ đã lưu
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingProfile((v) => !v);
                setProfileSavedMsg(null);
                setProfileErrorMsg(null);
              }}
              className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {editingProfile ? <X className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />}
              {editingProfile ? 'Đóng chỉnh sửa' : 'Chỉnh sửa thông tin'}
            </button>

            <button
              type="button"
              onClick={onOpenPlacementTest}
              className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              {userProfile?.onboardingCompleted ? 'Làm lại Placement Test' : 'Placement Test'}
            </button>

            {authUser ? (
              <button
                type="button"
                onClick={onSignOut}
                className="px-3.5 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Đăng xuất
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Đăng nhập Google
              </button>
            )}
          </div>
        </div>

        {profileSavedMsg && (
          <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{profileSavedMsg}</span>
          </div>
        )}

        {profileErrorMsg && (
          <div className="text-xs text-rose-600 dark:text-rose-300 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{profileErrorMsg}</span>
          </div>
        )}

        {editingProfile && (
          <form
            onSubmit={handleSaveUserProfile}
            className="pt-4 border-t border-slate-200 dark:border-slate-700/80 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-3 space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400 block">Tên hiển thị</label>
              <input
                type="text"
                required
                maxLength={80}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-4 space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400 block">Mục tiêu học tập</label>
              <input
                type="text"
                maxLength={120}
                value={draftGoal}
                onChange={(e) => setDraftGoal(e.target.value)}
                placeholder="VD: Giao tiếp công việc & phỏng vấn tiếng Anh"
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400 block">Mục tiêu (phút/ngày)</label>
              <input
                type="number"
                min={5}
                max={240}
                value={draftMinutes}
                onChange={(e) => setDraftMinutes(Number(e.target.value) || 15)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="md:col-span-1 space-y-1">
              <label className="text-xs text-slate-500 dark:text-slate-400 block">Trình độ</label>
              <select
                value={draftLevel}
                onChange={(e) => setDraftLevel(e.target.value as CefrLevel)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {savingProfile ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Daily Natural Chunk Sentence Studio (Two-Zone Sandbox) */}
      <section ref={dailySectionRef} className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">
              Câu học thuộc hôm nay · Natural Lexical Chunks ({dailyChunk.dateKey})
            </div>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              Câu Tiếng Anh Thực Chiến Theo Chủ Đề
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Chọn chủ đề câu hôm nay"
              value={selectedTopic}
              onChange={(e) => onChangeTopic(e.target.value)}
              className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-sky-500"
            >
              {PRESET_DAILY_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeLevel(lvl)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedLevel === lvl
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
              <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ml-1 mr-0.5 shrink-0" />
              <button
                type="button"
                onClick={() => setLanguageMode('bilingual')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  effectiveLanguageMode === 'bilingual'
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Song ngữ
              </button>
              <button
                type="button"
                onClick={() => setLanguageMode('english_only')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  effectiveLanguageMode === 'english_only'
                    ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                English Only
              </button>
            </div>

            <button
              type="button"
              onClick={onRegenerateChunk}
              disabled={loadingChunk}
              className="px-3 py-2 bg-white dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingChunk ? 'animate-spin' : ''}`} />
              Câu khác
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Zone (Interactive Stage): Sentence, Highlighted Chunks, Audio & Mic */}
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {dailyChunk.topic} · Cấp độ {dailyChunk.level} · Bấm từ bất kỳ để tra cứu
                </span>
                {dailyChunk.memorized && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Đã thuộc hôm nay
                  </span>
                )}
              </div>

              {loadingChunk ? (
                <div className="py-10 space-y-3">
                  <div className="h-6 bg-slate-200 dark:bg-slate-700/60 rounded w-11/12 animate-pulse" />
                  <div className="h-6 bg-slate-200 dark:bg-slate-700/60 rounded w-3/4 animate-pulse" />
                  <div className="h-4 bg-slate-200/70 dark:bg-slate-700/40 rounded w-1/2 animate-pulse" />
                </div>
              ) : (
                <>
                  <ClickableTranscript
                    text={dailyChunk?.sentenceEn || ''}
                    highlightPhrases={chunks.map((c) => c.phrase)}
                    isPlaying={isPlayingAudio}
                    progressRatio={audioProgress}
                    onWordClick={onLookupWord}
                    className="text-xl md:text-2xl font-medium leading-relaxed text-slate-900 dark:text-slate-50"
                  />

                  <div className="font-mono text-xs text-sky-700 dark:text-sky-300/90 break-words">
                    {dailyChunk.ipa}
                  </div>

                  {effectiveLanguageMode === 'bilingual' || peekVi ? (
                    <>
                      <p className="text-sm md:text-base text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                        {dailyChunk.sentenceVi}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {dailyChunk.contextNoteVi}
                      </p>
                      {effectiveLanguageMode === 'english_only' && (
                        <button
                          type="button"
                          onClick={() => setPeekVi(false)}
                          className="text-xs text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                        >
                          Ẩn nghĩa tiếng Việt
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-amber-700 dark:text-amber-300/90">
                      <span>Chế độ English Only · đang ẩn nghĩa tiếng Việt</span>
                      <button
                        type="button"
                        onClick={() => setPeekVi(true)}
                        className="text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                      >
                        Xem nhanh nghĩa Việt
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {(errorMsg || dailyChunkError) && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg || dailyChunkError}</span>
                </div>
                {dailyChunkError && !errorMsg && onRetryDailyChunk && !loadingChunk && (
                  <button
                    type="button"
                    onClick={onRetryDailyChunk}
                    className="px-3 py-1.5 bg-rose-100 dark:bg-rose-500/20 hover:bg-rose-200 dark:hover:bg-rose-500/30 border border-rose-300 dark:border-rose-400/50 text-rose-800 dark:text-rose-100 font-medium rounded-lg cursor-pointer shrink-0"
                  >
                    Thử lại
                  </button>
                )}
              </div>
            )}

            {/* Playback & Mic Action Bar */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePlaySample(playbackRate)}
                  disabled={loadingChunk || isRecording}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-100 text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  {isPlayingAudio ? 'Đang phát...' : 'Nghe mẫu'}
                </button>

                <button
                  type="button"
                  onClick={() => setPlaybackRate((r) => (r === 1.0 ? 0.75 : 1.0))}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-mono tabular-nums rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {playbackRate === 0.75 ? '0.75x Chậm' : '1.0x Chuẩn'}
                </button>

                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const next: VoiceAccent = voiceAccent === 'US' ? 'UK' : 'US';
                      setVoiceAccent(next);
                      setVoicePreferences({ accent: next });
                    }}
                    className="px-2 py-1.5 rounded text-sky-700 dark:text-sky-300 hover:bg-white dark:hover:bg-slate-800 font-medium cursor-pointer"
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
                    className="px-2 py-1.5 rounded text-emerald-700 dark:text-emerald-300 hover:bg-white dark:hover:bg-slate-800 font-medium cursor-pointer"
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
                    isRecording
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950'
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
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700/70 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {dailyChunk.memorized ? 'Đã thuộc (+XP)' : 'Đánh dấu đã thuộc'}
              </button>
            </div>
          </div>

          {/* Right Zone (Control & Concept Deck): Chunk Breakdown + Pronunciation Feedback */}
          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-2xl p-6 flex flex-col gap-5 shadow-xs">
            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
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
                        ? 'bg-sky-50 dark:bg-sky-500/20 border-sky-500 dark:border-sky-400 text-sky-800 dark:text-sky-200'
                        : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {chunk.phrase}
                  </button>
                ))}
              </div>

              {currentChunk && (
                <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/70 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-base font-semibold text-sky-700 dark:text-sky-300">
                        {currentChunk.phrase}
                      </div>
                      {(effectiveLanguageMode === 'bilingual' || peekVi) && (
                        <div className="text-sm text-slate-800 dark:text-slate-100 mt-0.5">
                          {currentChunk.meaningVi}
                        </div>
                      )}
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
                      className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {savedPhrases[currentChunk.phrase] ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          Đã lưu
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          Lưu cụm
                        </>
                      )}
                    </button>
                  </div>

                  {(effectiveLanguageMode === 'bilingual' || peekVi) && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {currentChunk.usageNoteVi}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs space-y-1">
                    <div className="text-slate-800 dark:text-slate-200 font-medium">
                      Example: "{currentChunk.exampleEn}"
                    </div>
                    {(effectiveLanguageMode === 'bilingual' || peekVi) && (
                      <div className="text-slate-500 dark:text-slate-400">{currentChunk.exampleVi}</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 space-y-2.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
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
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {dailyChunk.pronunciationTipVi}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
