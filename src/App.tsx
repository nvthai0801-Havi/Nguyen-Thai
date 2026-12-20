import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  Bell,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Home,
  Languages,
  LogIn,
  Menu,
  Moon,
  PenLine,
  Sparkles,
  Sun,
  Theater,
  Trophy,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { DictionaryDrawer } from './components/DictionaryDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeStudioView } from './components/HomeStudioView';
import { LearningJourneyView } from './components/LearningJourneyView';
import { MediaShadowingView } from './components/MediaShadowingView';
import { OnboardingPlacementModal } from './components/OnboardingPlacementModal';
import { ProgressHistoryLeaderboardView } from './components/ProgressHistoryLeaderboardView';
import { ReflexHubView } from './components/ReflexHubView';
import { ScenariosView } from './components/ScenariosView';
import { SuaSpeakLogo } from './components/SuaSpeakLogo';
import { TranslationPracticeView } from './components/TranslationPracticeView';
import { VocabularyStudioView } from './components/VocabularyStudioView';
import { getCategoryImage, SHADOWING_STUDIO_IMAGE } from './data/mediaImages';
import {
  getCuratedDailyChunk,
  INITIAL_DAILY_CHUNK,
  PRESET_DAILY_TOPICS,
  PRESET_REFLEX_TOPICS,
  PRESET_SCENARIOS,
  PRESET_SHADOWING_LESSONS,
} from './data/presets';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  ActivityProgressRecord,
  CefrLevel,
  DailyChunkData,
  LanguageMode,
  LeaderboardEntryData,
  LessonProgressRecord,
  MistakeReviewRecord,
  NavTab,
  PracticeSessionRecord,
  ReflexTopicData,
  SavedWordRecord,
  ScenarioItem,
  ShadowingLessonData,
  TranslationProgressRecord,
  UserProfileData,
  VocabSrsRating,
  VocabSrsRecord,
} from './types';
import { addDaysToDateKey, apiPost, getLocalDateKey } from './utils/audio';
import {
  isLessonCompleted,
  loadLocalActivityProgress,
  loadLocalLessonProgress,
  makeActivityItemId,
  mergeActivityProgressMaps,
  mergeActivityProgressRecord,
  mergeLessonProgressLists,
  saveLocalActivityProgress,
  saveLocalLessonProgress,
} from './utils/progressStorage';
import {
  loadSyncedShadowingCache,
  mergeShadowingLessons,
  saveSyncedLessonToCache,
} from './utils/shadowingCache';
import { scheduleVocabSrs } from './utils/vocabSrs';

const GUEST_VOCAB_SRS_STORAGE_KEY = 'suaspeak_vocab_srs_v1';
const GUEST_SAVED_WORDS_STORAGE_KEY = 'suaspeak_saved_words_v1';

function loadGuestVocabSrs(): Record<string, VocabSrsRecord> {
  try {
    const raw = localStorage.getItem(GUEST_VOCAB_SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, VocabSrsRecord>) : {};
  } catch {
    return {};
  }
}

function loadGuestSavedWords(): SavedWordRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_SAVED_WORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedWordRecord[]) : [];
  } catch {
    return [];
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'SS';
}

function makeDocKey(raw: string): string {
  const sanitized = raw.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (sanitized.length <= 120 && raw.length <= 120) {
    return sanitized || `doc_${Date.now()}`;
  }
  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) + hash + raw.charCodeAt(i)) >>> 0;
  }
  const suffix = hash.toString(36);
  const prefix = sanitized.slice(0, Math.max(1, 118 - suffix.length));
  return `${prefix}_${suffix}` || `doc_${suffix}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Onboarding / Placement Test Modal (triggered cleanly by user CTA)
  const [placementOpen, setPlacementOpen] = useState(false);

  // Collapsible Sidebar & Theme (Light default matching reference + Dark Mode toggle)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mediaSubTab, setMediaSubTab] = useState<'shadowing' | 'dictation'>('shadowing');
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('suaspeak_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    try {
      localStorage.setItem('suaspeak_theme', themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [themeMode]);

  const handleToggleTheme = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Global Bilingual / English Only Mode (persisted in localStorage)
  const [languageMode, setLanguageMode] = useState<LanguageMode>(() => {
    try {
      return localStorage.getItem('suaspeak_language_mode') === 'english_only'
        ? 'english_only'
        : 'bilingual';
    } catch {
      return 'bilingual';
    }
  });

  const handleChangeLanguageMode = (mode: LanguageMode) => {
    setLanguageMode(mode);
    try {
      localStorage.setItem('suaspeak_language_mode', mode);
    } catch {
      // Ignore storage failures
    }
  };

  // Daily Chunk State
  const [dailyTopic, setDailyTopic] = useState(PRESET_DAILY_TOPICS[0]);
  const [dailyLevel, setDailyLevel] = useState<CefrLevel>('B1');
  const [dailyChunk, setDailyChunk] = useState<DailyChunkData>(INITIAL_DAILY_CHUNK);
  const [loadingChunk, setLoadingChunk] = useState(false);
  const [dailyChunkError, setDailyChunkError] = useState<string | null>(null);

  // Scenarios, Structured Lessons, Reflex, Media, History, Mistakes, Leaderboard, Saved Words
  const [customScenarios, setCustomScenarios] = useState<ScenarioItem[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);
  const [reflexTopics, setReflexTopics] = useState<ReflexTopicData[]>(PRESET_REFLEX_TOPICS);
  const [shadowingLessons, setShadowingLessons] = useState<ShadowingLessonData[]>(() =>
    mergeShadowingLessons(PRESET_SHADOWING_LESSONS, loadSyncedShadowingCache()),
  );
  const [sessions, setSessions] = useState<PracticeSessionRecord[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgressRecord[]>(() =>
    loadLocalLessonProgress('guest'),
  );
  const [activityProgressMap, setActivityProgressMap] = useState<Record<string, ActivityProgressRecord>>(() =>
    loadLocalActivityProgress('guest'),
  );
  const [translationProgress, setTranslationProgress] = useState<TranslationProgressRecord[]>([]);
  const [mistakeReviews, setMistakeReviews] = useState<MistakeReviewRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryData[]>([]);
  const [savedWords, setSavedWords] = useState<SavedWordRecord[]>(() => loadGuestSavedWords());
  const [vocabProgressMap, setVocabProgressMap] = useState<Record<string, VocabSrsRecord>>(() =>
    loadGuestVocabSrs(),
  );

  // Quick Dictionary Drawer
  const [dictOpen, setDictOpen] = useState(false);
  const [dictQuery, setDictQuery] = useState('');
  const [dictContext, setDictContext] = useState('');

  // In-App Daily Reminder Banner
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);
  const [lastNotifiedMinute, setLastNotifiedMinute] = useState('');

  const todayKey = getLocalDateKey();
  const allScenarios = [
    ...customScenarios.map((sc) => ({
      ...sc,
      imageUrl: sc.imageUrl || getCategoryImage(sc.category || sc.title),
    })),
    ...PRESET_SCENARIOS,
  ];
  const dueReviewCount = reflexTopics.filter(
    (t) => t.sessionsCompleted < 3 && (t.sessionsCompleted === 0 || t.nextReviewDate <= todayKey),
  ).length;
  const pendingMistakesCount = mistakeReviews.filter((m) => !m.reviewed).length;

  // 1. Firebase Auth Listener + Profile Initialization
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setUserProfile(null);
        setCustomScenarios([]);
        setSessions([]);
        setLessonProgress([]);
        setTranslationProgress([]);
        setMistakeReviews([]);
        setSavedWords(loadGuestSavedWords());
        setVocabProgressMap(loadGuestVocabSrs());
        setReflexTopics(PRESET_REFLEX_TOPICS);
        setShadowingLessons(
          mergeShadowingLessons(PRESET_SHADOWING_LESSONS, loadSyncedShadowingCache()),
        );
        return;
      }

      const userRef = doc(db, 'users', fbUser.uid);
      try {
        const snap = await getDoc(userRef);
        const displayName = (fbUser.displayName || '').trim().slice(0, 80) || 'Người học SuaSpeak';
        const avatarInitials = getInitials(displayName).slice(0, 4) || 'SS';
        if (!snap.exists()) {
          const initialProfile = {
            uid: fbUser.uid,
            displayName,
            xp: 0,
            streak: 0,
            lastPracticeDate: '',
            dailyGoalMinutes: 15,
            reminderEnabled: false,
            reminderTime: '20:00',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
          await setDoc(doc(db, 'leaderboard', fbUser.uid), {
            uid: fbUser.uid,
            displayName,
            avatarInitials,
            xp: 0,
            streak: 0,
            avgScore: 0,
            scenariosCompleted: 0,
            isPublic: true,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
      }
    });
    return () => unsub();
  }, []);

  // 2. Public Leaderboard Listener
  useEffect(() => {
    const q = query(collection(db, 'leaderboard'), where('isPublic', '==', true), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const entries: LeaderboardEntryData[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              uid: data.uid,
              displayName: data.displayName,
              avatarInitials: data.avatarInitials,
              xp: data.xp,
              streak: data.streak,
              avgScore: data.avgScore,
              scenariosCompleted: data.scenariosCompleted,
            };
          })
          .sort((a, b) => b.xp - a.xp);
        setLeaderboard(entries);
      },
      (err) => {
        console.warn('Leaderboard snapshot notice:', err);
      },
    );
    return () => unsub();
  }, []);

  // 3. Authenticated Private Listeners
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setUserProfile({
            uid: d.uid,
            displayName: d.displayName,
            xp: d.xp,
            streak: d.streak,
            lastPracticeDate: d.lastPracticeDate,
            dailyGoalMinutes: d.dailyGoalMinutes,
            reminderEnabled: d.reminderEnabled,
            reminderTime: d.reminderTime,
            learningGoal: d.learningGoal,
            estimatedLevel: d.estimatedLevel,
            onboardingCompleted: d.onboardingCompleted,
            preferredCategories: d.preferredCategories,
          });
          if (d.estimatedLevel) {
            setDailyLevel(d.estimatedLevel as CefrLevel);
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const unsubCustomScenarios = onSnapshot(
      query(collection(db, `users/${uid}/customScenarios`), where('uid', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<ScenarioItem, 'id'>),
            id: d.id,
            isCustom: true,
            _ts: d.data().createdAt?.toMillis?.() || 0,
          }))
          .sort((a, b) => b._ts - a._ts)
          .map(({ _ts: _unused, ...rest }) => rest);
        setCustomScenarios(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/customScenarios`),
    );

    const unsubSessions = onSnapshot(
      query(collection(db, `users/${uid}/sessions`), where('uid', '==', uid), limit(30)),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              scenarioId: data.scenarioId,
              scenarioTitle: data.scenarioTitle,
              level: data.level,
              mode: data.mode,
              turns: data.turns || [],
              overallScore: data.overallScore,
              pronunciationScore: data.pronunciationScore,
              fluencyScore: data.fluencyScore,
              vocabularyScore: data.vocabularyScore,
              grammarScore: data.grammarScore,
              summaryVi: data.summaryVi,
              createdAtMs: data.createdAt?.toMillis?.() || Date.now(),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setSessions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/sessions`),
    );

    const unsubReflex = onSnapshot(
      query(collection(db, `users/${uid}/reflexTopics`), where('uid', '==', uid), limit(100)),
      (snap) => {
        const remoteTopics: ReflexTopicData[] = snap.docs.map((d) => {
          const data = d.data() as Omit<ReflexTopicData, 'id'>;
          const presetMatch = PRESET_REFLEX_TOPICS.find(
            (p) => p.topicKey === data.topicKey || data.topicKey?.startsWith(`${p.topicKey}-`),
          );
          const resolvedCategoryId = data.categoryId || presetMatch?.categoryId || 'daily_life';
          return {
            ...data,
            id: d.id,
            categoryId: resolvedCategoryId,
            categoryTitleVi: data.categoryTitleVi || presetMatch?.categoryTitleVi,
            imageUrl:
              data.imageUrl ||
              presetMatch?.imageUrl ||
              getCategoryImage(resolvedCategoryId || data.title || data.titleVi),
          };
        });
        const remoteIds = new Set(remoteTopics.map((r) => r.topicKey));
        const merged = [
          ...remoteTopics,
          ...PRESET_REFLEX_TOPICS.filter((p) => !remoteIds.has(p.topicKey)),
        ];
        setReflexTopics(merged);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/reflexTopics`),
    );

    const unsubLessons = onSnapshot(
      query(collection(db, `users/${uid}/shadowingLessons`), where('uid', '==', uid), limit(150)),
      (snap) => {
        const remote = snap.docs
          .map((d) => {
            const data = d.data() as Omit<ShadowingLessonData, 'id'>;
            const syncedAtMs = d.data().createdAt?.toMillis?.() || Date.now();
            const normalized: ShadowingLessonData & { _ts: number } = {
              ...data,
              id: d.id,
              fullSynced: data.fullSynced ?? true,
              syncedAtMs,
              categoryTitleVi: data.categoryTitleVi || 'Bài đã đồng bộ & lưu',
              imageUrl:
                data.sourceType === 'youtube' &&
                data.embedId &&
                (!data.imageUrl || data.imageUrl.includes('/src/assets/images/'))
                  ? `https://i.ytimg.com/vi/${data.embedId}/hqdefault.jpg`
                  : data.imageUrl || SHADOWING_STUDIO_IMAGE,
              _ts: syncedAtMs,
            };
            saveSyncedLessonToCache(normalized);
            return normalized;
          })
          .sort((a, b) => b._ts - a._ts)
          .map(({ _ts: _unused, ...rest }) => rest);
        setShadowingLessons(
          mergeShadowingLessons(PRESET_SHADOWING_LESSONS, [...remote, ...loadSyncedShadowingCache()]),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/shadowingLessons`),
    );

    const unsubWords = onSnapshot(
      query(collection(db, `users/${uid}/savedWords`), where('uid', '==', uid), limit(500)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            word: d.data().word,
            ipa: d.data().ipa,
            partOfSpeech: d.data().partOfSpeech,
            meaningVi: d.data().meaningVi,
            exampleEn: d.data().exampleEn,
            exampleVi: d.data().exampleVi,
            _ts: d.data().createdAt?.toMillis?.() || 0,
          }))
          .sort((a, b) => b._ts - a._ts)
          .map(({ _ts: _unused, ...rest }) => rest);
        setSavedWords(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/savedWords`),
    );

    const unsubMistakes = onSnapshot(
      query(collection(db, `users/${uid}/mistakeReviews`), where('uid', '==', uid), limit(300)),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              sourceTitle: data.sourceTitle,
              userSentence: data.userSentence,
              correctionEn: data.correctionEn,
              explanationVi: data.explanationVi,
              category: data.category,
              reviewed: !!data.reviewed,
              createdAtMs: data.createdAt?.toMillis?.() || Date.now(),
            } as MistakeReviewRecord;
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setMistakeReviews(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/mistakeReviews`),
    );

    const unsubLessonProgress = onSnapshot(
      query(collection(db, `users/${uid}/lessonProgress`), where('uid', '==', uid), limit(200)),
      (snap) => {
        const list: LessonProgressRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            lessonKey: data.lessonKey,
            categoryId: data.categoryId,
            topicTitle: data.topicTitle,
            level: data.level,
            quizScore: data.quizScore,
            speakingScore: data.speakingScore,
            roleplayScore: data.roleplayScore,
            status: data.status === 'in_progress' ? 'in_progress' : 'completed',
            currentStep: typeof data.currentStep === 'string' ? data.currentStep : undefined,
            completedSteps: typeof data.completedSteps === 'number' ? data.completedSteps : undefined,
            updatedAtMs: data.updatedAt?.toMillis?.() || undefined,
          };
        });
        setLessonProgress((prev) => {
          const merged = mergeLessonProgressLists(list, prev.length > 0 ? [] : loadLocalLessonProgress(uid));
          saveLocalLessonProgress(uid, merged);
          return merged;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/lessonProgress`),
    );

    const unsubActivityProgress = onSnapshot(
      query(collection(db, `users/${uid}/activityProgress`), where('uid', '==', uid), limit(500)),
      (snap) => {
        const remoteMap: Record<string, ActivityProgressRecord> = {};
        for (const d of snap.docs) {
          const data = d.data();
          const itemId = typeof data.itemId === 'string' ? data.itemId : d.id;
          remoteMap[itemId] = {
            itemId,
            itemType: data.itemType,
            status: data.status === 'completed' ? 'completed' : 'in_progress',
            completedCount: Number(data.completedCount) || 0,
            totalCount: Number(data.totalCount) || 0,
            bestScore: Number(data.bestScore) || 0,
            lastStage: typeof data.lastStage === 'string' ? data.lastStage : '',
            lastIndex: Number(data.lastIndex) || 0,
            updatedAtMs: data.updatedAt?.toMillis?.() || undefined,
          };
        }
        setActivityProgressMap(() => {
          const merged = mergeActivityProgressMaps(remoteMap, loadLocalActivityProgress(uid));
          saveLocalActivityProgress(uid, merged);
          return merged;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/activityProgress`),
    );

    const unsubTranslationProgress = onSnapshot(
      query(collection(db, `users/${uid}/translationProgress`), where('uid', '==', uid), limit(500)),
      (snap) => {
        const list: TranslationProgressRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            itemId: data.itemId,
            level: data.level,
            categoryId: data.categoryId,
            mode: data.mode,
            bestScore: data.bestScore,
            attempts: data.attempts,
            lastAnswer: data.lastAnswer || '',
          };
        });
        setTranslationProgress(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/translationProgress`),
    );

    const unsubVocabProgress = onSnapshot(
      query(collection(db, `users/${uid}/vocabProgress`), where('uid', '==', uid), limit(1500)),
      (snap) => {
        const nextMap: Record<string, VocabSrsRecord> = {};
        for (const d of snap.docs) {
          const data = d.data();
          nextMap[data.wordId || d.id] = {
            wordId: data.wordId || d.id,
            word: data.word || '',
            topicId: data.topicId || '',
            easeFactor: Number(data.easeFactor) || 2.5,
            intervalDays: Number(data.intervalDays) || 0,
            repetitions: Number(data.repetitions) || 0,
            correctCount: Number(data.correctCount) || 0,
            wrongCount: Number(data.wrongCount) || 0,
            lapseCount: Number(data.lapseCount) || 0,
            streak: Number(data.streak) || 0,
            lastResult: (data.lastResult as VocabSrsRating) || 'good',
            nextReviewDate: data.nextReviewDate || todayKey,
            lastReviewedDate: data.lastReviewedDate || todayKey,
            updatedAtMs: data.updatedAt?.toMillis?.() || Date.now(),
          };
        }
        setVocabProgressMap(nextMap);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/vocabProgress`),
    );

    return () => {
      unsubProfile();
      unsubCustomScenarios();
      unsubSessions();
      unsubReflex();
      unsubLessons();
      unsubWords();
      unsubMistakes();
      unsubLessonProgress();
      unsubActivityProgress();
      unsubTranslationProgress();
      unsubVocabProgress();
    };
  }, [authReady, user]);

  // 4. Load / Generate Daily Chunk Sentence
  const loadDailyChunk = async (topic: string, level: CefrLevel, forceNew = false) => {
    const key = makeDocKey(`${todayKey}_${topic}_${level}`);
    setDailyChunkError(null);
    setLoadingChunk(true);
    try {
      if (user && !forceNew) {
        const snap = await getDoc(doc(db, `users/${user.uid}/dailyChunks`, key));
        if (snap.exists()) {
          const d = snap.data();
          setDailyChunk({
            id: snap.id,
            dateKey: d.dateKey || todayKey,
            topic: d.topic || topic,
            level: d.level || level,
            sentenceEn: d.sentenceEn || '',
            sentenceVi: d.sentenceVi || '',
            ipa: d.ipa || '',
            contextNoteVi: d.contextNoteVi || '',
            pronunciationTipVi: d.pronunciationTipVi || '',
            chunks: Array.isArray(d.chunks) ? d.chunks : [],
            memorized: !!d.memorized,
            bestScore: d.bestScore || 0,
          });
          setLoadingChunk(false);
          return;
        }
      }

      if (!forceNew) {
        const curated = getCuratedDailyChunk(topic, level, todayKey);
        if (curated) {
          setDailyChunk(curated);
          setLoadingChunk(false);
          return;
        }
      }

      const generated = await apiPost<
        Omit<DailyChunkData, 'dateKey' | 'topic' | 'level' | 'memorized' | 'bestScore'>
      >('/api/ai/daily-chunk', {
        topic,
        level,
        dateKey: todayKey,
        forceNew,
        avoidSentence: forceNew ? dailyChunk.sentenceEn : '',
      });

      const safeChunks = (Array.isArray(generated?.chunks) ? generated.chunks : []).slice(0, 6);
      const validChunks: DailyChunkData['chunks'] =
        safeChunks.length > 0
          ? safeChunks
          : [
              {
                phrase: (generated?.sentenceEn || 'Practice daily').slice(0, 120),
                meaningVi: (generated?.sentenceVi || 'Luyện tập hằng ngày').slice(0, 160),
                usageNoteVi: 'Cụm từ trọng tâm của câu hôm nay.',
                exampleEn: (generated?.sentenceEn || 'Practice daily.').slice(0, 240),
                exampleVi: (generated?.sentenceVi || 'Luyện tập hằng ngày.').slice(0, 240),
              },
            ];
      const nextChunk: DailyChunkData = {
        id: key,
        dateKey: todayKey,
        topic: topic.slice(0, 80) || 'Daily Conversation',
        level,
        sentenceEn: (generated?.sentenceEn || '').slice(0, 500),
        sentenceVi: (generated?.sentenceVi || '').slice(0, 500),
        ipa: (generated?.ipa || '').slice(0, 500),
        contextNoteVi: (generated?.contextNoteVi || '').slice(0, 1000),
        pronunciationTipVi: (generated?.pronunciationTipVi || '').slice(0, 1000),
        chunks: validChunks,
        memorized: false,
        bestScore: 0,
      };
      setDailyChunk(nextChunk);

      if (user && nextChunk.sentenceEn && nextChunk.sentenceVi) {
        await setDoc(doc(db, `users/${user.uid}/dailyChunks`, key), {
          uid: user.uid,
          dateKey: todayKey.slice(0, 10),
          topic: nextChunk.topic,
          level,
          sentenceEn: nextChunk.sentenceEn,
          sentenceVi: nextChunk.sentenceVi,
          ipa: nextChunk.ipa,
          contextNoteVi: nextChunk.contextNoteVi,
          pronunciationTipVi: nextChunk.pronunciationTipVi,
          chunks: validChunks,
          memorized: false,
          bestScore: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error('Daily chunk error:', err);
      const curatedFallback = !forceNew ? getCuratedDailyChunk(topic, level, todayKey) : null;
      if (curatedFallback) {
        setDailyChunk(curatedFallback);
      } else {
        setDailyChunkError(
          err instanceof Error ? err.message : 'Không thể tải câu tiếng Anh mới từ AI. Vui lòng thử lại.',
        );
      }
    } finally {
      setLoadingChunk(false);
    }
  };

  useEffect(() => {
    loadDailyChunk(dailyTopic, dailyLevel, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyTopic, dailyLevel, user?.uid]);

  // 5. Daily Reminder Scheduler (Browser Notifications + In-App Banner)
  useEffect(() => {
    if (!userProfile?.reminderEnabled) return;
    const timer = window.setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (hhmm === userProfile.reminderTime && lastNotifiedMinute !== hhmm) {
        setLastNotifiedMinute(hhmm);
        const msg =
          dueReviewCount > 0
            ? `Đến giờ học tiếng Anh! Bạn có ${dueReviewCount} chủ đề phản xạ cần ôn hôm nay và 1 câu Chunk mới.`
            : 'Đến giờ luyện nói tiếng Anh cùng SuaSpeak để giữ vững chuỗi Streak!';
        setReminderBanner(msg);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('SuaSpeak — Nhắc học mỗi ngày', { body: msg });
        }
      }
    }, 20000);
    return () => window.clearInterval(timer);
  }, [userProfile, dueReviewCount, lastNotifiedMinute]);

  const awardXpAndStreak = async (xpDelta: number, latestScore?: number, incrementScenarios = false) => {
    if (!user || !userProfile || xpDelta <= 0) return;
    const yesterday = addDaysToDateKey(todayKey, -1);
    let nextStreak = Number(userProfile.streak) || 0;
    if (userProfile.lastPracticeDate !== todayKey) {
      nextStreak = userProfile.lastPracticeDate === yesterday ? nextStreak + 1 : 1;
    }
    nextStreak = Math.max(0, Math.min(10000, Math.round(nextStreak)));
    const nextXp = Math.max(0, Math.min(10000000, Math.round((Number(userProfile.xp) || 0) + xpDelta)));
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        xp: nextXp,
        streak: nextStreak,
        lastPracticeDate: todayKey.slice(0, 10),
        updatedAt: serverTimestamp(),
      });

      const lbRef = doc(db, 'leaderboard', user.uid);
      const lbSnap = await getDoc(lbRef);
      const prevLb = lbSnap.exists() ? lbSnap.data() : null;
      const prevCount = Math.max(0, Math.round(Number(prevLb?.scenariosCompleted) || 0));
      const prevAvg = Math.max(0, Math.min(100, Math.round(Number(prevLb?.avgScore) || 0)));
      const nextCount = incrementScenarios ? Math.min(100000, prevCount + 1) : prevCount;
      let nextAvg = prevAvg;
      if (latestScore !== undefined && Number.isFinite(latestScore)) {
        const clampedLatest = Math.max(0, Math.min(100, Math.round(latestScore)));
        if (prevCount === 0 && prevAvg === 0) {
          nextAvg = clampedLatest;
        } else {
          const denom = Math.max(1, prevCount) + 1;
          nextAvg = Math.max(
            0,
            Math.min(100, Math.round((prevAvg * Math.max(1, prevCount) + clampedLatest) / denom)),
          );
        }
      }

      await updateDoc(lbRef, {
        xp: nextXp,
        streak: nextStreak,
        avgScore: nextAvg,
        scenariosCompleted: nextCount,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleCompleteOnboarding = async (result: {
    displayName: string;
    learningGoal: string;
    preferredCategories: string[];
    dailyGoalMinutes: number;
    estimatedLevel: CefrLevel;
    recommendedTopicId: string;
  }) => {
    const cleanName = (result.displayName || '').trim().slice(0, 80) || 'Người học SuaSpeak';
    const cleanGoal = (result.learningGoal || '').trim().slice(0, 120);
    const cleanMinutes = Math.max(5, Math.min(240, Math.round(Number(result.dailyGoalMinutes) || 15)));
    const cleanCats = (result.preferredCategories || [])
      .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      .slice(0, 8);

    setDailyLevel(result.estimatedLevel);
    if (!user) {
      setUserProfile((prev) => ({
        uid: prev?.uid || 'guest',
        displayName: cleanName,
        xp: prev?.xp || 0,
        streak: prev?.streak || 0,
        lastPracticeDate: prev?.lastPracticeDate || '',
        dailyGoalMinutes: cleanMinutes,
        reminderEnabled: prev?.reminderEnabled || false,
        reminderTime: prev?.reminderTime || '20:00',
        learningGoal: cleanGoal,
        estimatedLevel: result.estimatedLevel,
        onboardingCompleted: true,
        preferredCategories: cleanCats,
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: cleanName,
        learningGoal: cleanGoal,
        estimatedLevel: result.estimatedLevel,
        onboardingCompleted: true,
        preferredCategories: cleanCats,
        dailyGoalMinutes: cleanMinutes,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'leaderboard', user.uid), {
        displayName: cleanName,
        avatarInitials: getInitials(cleanName).slice(0, 4) || 'SS',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleMarkDailyMemorized = async (bestScore?: number) => {
    const rawScore = bestScore !== undefined ? Math.max(dailyChunk.bestScore, bestScore) : dailyChunk.bestScore;
    const scoreVal = Math.max(0, Math.min(100, Math.round(Number(rawScore) || 0)));
    setDailyChunk((prev) => ({ ...prev, memorized: true, bestScore: scoreVal }));
    if (!user || !dailyChunk.id) return;
    try {
      await updateDoc(doc(db, `users/${user.uid}/dailyChunks`, dailyChunk.id), {
        memorized: true,
        bestScore: scoreVal,
        updatedAt: serverTimestamp(),
      });
      await awardXpAndStreak(25, bestScore !== undefined ? scoreVal : undefined);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/dailyChunks/${dailyChunk.id}`);
    }
  };

  const handleCreateCustomScenario = async (scenario: ScenarioItem) => {
    setCustomScenarios((prev) => [scenario, ...prev]);
    if (!user) return;
    try {
      const safeLines = (scenario.shadowingLines || []).slice(0, 30);
      await setDoc(doc(db, `users/${user.uid}/customScenarios`, makeDocKey(scenario.id)), {
        uid: user.uid,
        title: (scenario.title || 'Custom Scenario').slice(0, 138),
        titleVi: (scenario.titleVi || scenario.title || 'Tình huống AI').slice(0, 138),
        category: (scenario.category || 'Custom').slice(0, 58),
        level: scenario.level,
        descriptionVi: (scenario.descriptionVi || 'Tình huống giao tiếp thực tế').slice(0, 580),
        userRole: (scenario.userRole || 'Learner').slice(0, 95),
        aiRole: (scenario.aiRole || 'Partner').slice(0, 95),
        openingAiLine: (scenario.openingAiLine || safeLines[0]?.en || 'Hello!').slice(0, 480),
        openingAiLineVi: (scenario.openingAiLineVi || safeLines[0]?.vi || 'Xin chào!').slice(0, 480),
        shadowingLines: safeLines.length > 0 ? safeLines : [{ speaker: 'Partner', en: 'Hello!', vi: 'Xin chào!', ipa: '/həˈləʊ/', focusPhoneme: 'Phát âm rõ âm cuối.' }],
        studyVocabulary: (scenario.studyVocabulary || []).slice(0, 12),
        studyPhrases: (scenario.studyPhrases || []).slice(0, 10),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/customScenarios`);
    }
  };

  const handleSaveCompletedSession = async (
    session: Omit<PracticeSessionRecord, 'id' | 'createdAtMs'>,
    xpEarned: number,
  ) => {
    const clampScore = (v: number) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    const safeOverall = clampScore(session.overallScore);
    const safeTurns: PracticeSessionRecord['turns'] =
      session.turns && session.turns.length > 0
        ? session.turns.slice(0, 40)
        : [{ speaker: 'ai', roleName: 'Coach', text: 'Completed practice session' }];
    const localRecord: PracticeSessionRecord = {
      ...session,
      overallScore: safeOverall,
      pronunciationScore: clampScore(session.pronunciationScore),
      fluencyScore: clampScore(session.fluencyScore),
      vocabularyScore: clampScore(session.vocabularyScore),
      grammarScore: clampScore(session.grammarScore),
      turns: safeTurns,
      id: `ses-${Date.now()}`,
      createdAtMs: Date.now(),
    };
    if (!user) {
      setSessions((prev) => [localRecord, ...prev]);
      return;
    }
    try {
      await addDoc(collection(db, `users/${user.uid}/sessions`), {
        uid: user.uid,
        scenarioId: (session.scenarioId || 'session').slice(0, 128),
        scenarioTitle: (session.scenarioTitle || 'Phiên luyện nói').slice(0, 140),
        level: session.level,
        mode: session.mode,
        turns: safeTurns,
        overallScore: safeOverall,
        pronunciationScore: localRecord.pronunciationScore,
        fluencyScore: localRecord.fluencyScore,
        vocabularyScore: localRecord.vocabularyScore,
        grammarScore: localRecord.grammarScore,
        summaryVi: (session.summaryVi || '').slice(0, 2000),
        createdAt: serverTimestamp(),
      });
      if (xpEarned > 0) {
        await awardXpAndStreak(xpEarned, safeOverall, true);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/sessions`);
    }
  };

  const handleSaveMistake = async (
    mistake: Omit<MistakeReviewRecord, 'id' | 'createdAtMs' | 'reviewed'>,
  ) => {
    const validCat = ['pronunciation', 'grammar', 'vocabulary', 'quiz'].includes(mistake.category)
      ? mistake.category
      : 'grammar';
    const cleanSource = (mistake.sourceTitle || 'Luyện tập').slice(0, 140);
    const cleanUser = (mistake.userSentence || '(Trống)').slice(0, 500);
    const cleanCorr = (mistake.correctionEn || '(Cần xem lại)').slice(0, 500);
    const cleanExp = (mistake.explanationVi || 'Hãy nghe lại câu chuẩn và luyện đọc lại.').slice(0, 800);

    if (!user) {
      setMistakeReviews((prev) => [
        {
          id: `mk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sourceTitle: cleanSource,
          userSentence: cleanUser,
          correctionEn: cleanCorr,
          explanationVi: cleanExp,
          category: validCat,
          reviewed: false,
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
      return;
    }

    try {
      await addDoc(collection(db, `users/${user.uid}/mistakeReviews`), {
        uid: user.uid,
        sourceTitle: cleanSource,
        userSentence: cleanUser,
        correctionEn: cleanCorr,
        explanationVi: cleanExp,
        category: validCat,
        reviewed: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/mistakeReviews`);
    }
  };

  const handleToggleMistakeReviewed = async (id: string, reviewed: boolean) => {
    setMistakeReviews((prev) => prev.map((m) => (m.id === id ? { ...m, reviewed } : m)));
    if (!user) return;
    try {
      await updateDoc(doc(db, `users/${user.uid}/mistakeReviews`, id), { reviewed });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/mistakeReviews/${id}`);
    }
  };

  const handleDeleteMistake = async (id: string) => {
    setMistakeReviews((prev) => prev.filter((m) => m.id !== id));
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/mistakeReviews`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/mistakeReviews/${id}`);
    }
  };

  const handleSaveLessonProgress = async (progress: LessonProgressRecord, xpEarned: number) => {
    const scope = user?.uid || 'guest';
    const nextStatus = progress.status === 'in_progress' ? 'in_progress' : 'completed';
    const cleanStep = (progress.currentStep || (nextStatus === 'completed' ? 'summary' : 'intro')).slice(0, 40);
    const cleanSteps = Math.max(0, Math.min(20, Math.round(progress.completedSteps ?? (nextStatus === 'completed' ? 8 : 1))));
    const nowMs = Date.now();

    let resolvedRecord: LessonProgressRecord = {
      ...progress,
      quizScore: Math.max(0, Math.min(100, Math.round(progress.quizScore || 0))),
      speakingScore: Math.max(0, Math.min(100, Math.round(progress.speakingScore || 0))),
      roleplayScore: Math.max(0, Math.min(100, Math.round(progress.roleplayScore || 0))),
      status: nextStatus,
      currentStep: cleanStep,
      completedSteps: cleanSteps,
      updatedAtMs: nowMs,
    };

    setLessonProgress((prev) => {
      const existing = prev.find((p) => p.lessonKey === progress.lessonKey);
      if (existing && isLessonCompleted(existing) && nextStatus === 'in_progress') {
        resolvedRecord = {
          ...existing,
          quizScore: Math.max(existing.quizScore || 0, resolvedRecord.quizScore),
          speakingScore: Math.max(existing.speakingScore || 0, resolvedRecord.speakingScore),
          roleplayScore: Math.max(existing.roleplayScore || 0, resolvedRecord.roleplayScore),
          status: 'completed',
          updatedAtMs: nowMs,
        };
      } else if (existing) {
        resolvedRecord = {
          ...resolvedRecord,
          quizScore: Math.max(existing.quizScore || 0, resolvedRecord.quizScore),
          speakingScore: Math.max(existing.speakingScore || 0, resolvedRecord.speakingScore),
          roleplayScore: Math.max(existing.roleplayScore || 0, resolvedRecord.roleplayScore),
          completedSteps: Math.max(existing.completedSteps || 0, cleanSteps),
          status: isLessonCompleted(existing) || nextStatus === 'completed' ? 'completed' : 'in_progress',
        };
      }
      const nextList = [
        resolvedRecord,
        ...prev.filter((p) => p.lessonKey !== progress.lessonKey),
      ];
      saveLocalLessonProgress(scope, nextList);
      return nextList;
    });

    if (!user) return;
    const key = makeDocKey(progress.lessonKey);
    const ref = doc(db, `users/${user.uid}/lessonProgress`, key);
    try {
      const snap = await getDoc(ref);
      const qScore = Math.max(0, Math.min(100, Math.round(resolvedRecord.quizScore)));
      const sScore = Math.max(0, Math.min(100, Math.round(resolvedRecord.speakingScore)));
      const rScore = Math.max(0, Math.min(100, Math.round(resolvedRecord.roleplayScore)));

      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          lessonKey: progress.lessonKey.slice(0, 128),
          categoryId: progress.categoryId.slice(0, 64),
          topicTitle: progress.topicTitle.slice(0, 140),
          level: progress.level,
          quizScore: qScore,
          speakingScore: sScore,
          roleplayScore: rScore,
          status: resolvedRecord.status,
          currentStep: cleanStep,
          completedSteps: Math.max(0, Math.min(20, Math.round(resolvedRecord.completedSteps ?? 1))),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = snap.data();
        const existingCompleted = existingData.status !== 'in_progress';
        const finalStatus = existingCompleted || nextStatus === 'completed' ? 'completed' : 'in_progress';
        await updateDoc(ref, {
          quizScore: Math.max(Number(existingData.quizScore) || 0, qScore),
          speakingScore: Math.max(Number(existingData.speakingScore) || 0, sScore),
          roleplayScore: Math.max(Number(existingData.roleplayScore) || 0, rScore),
          status: finalStatus,
          currentStep: existingCompleted && nextStatus === 'in_progress'
            ? (typeof existingData.currentStep === 'string' ? existingData.currentStep : 'summary')
            : cleanStep,
          completedSteps: Math.max(
            Number(existingData.completedSteps) || (existingCompleted ? 8 : 0),
            Math.max(0, Math.min(20, Math.round(resolvedRecord.completedSteps ?? 1))),
          ),
          updatedAt: serverTimestamp(),
        });
      }
      if (nextStatus === 'completed' && xpEarned > 0) {
        await awardXpAndStreak(xpEarned, rScore, true);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/lessonProgress/${key}`);
    }
  };

  const handleSaveActivityProgress = async (
    record: Omit<ActivityProgressRecord, 'itemId' | 'updatedAtMs'> & { rawId: string },
  ) => {
    const scope = user?.uid || 'guest';
    const itemId = makeActivityItemId(record.itemType, record.rawId);
    const incoming: ActivityProgressRecord = {
      itemId,
      itemType: record.itemType,
      status: record.status === 'completed' ? 'completed' : 'in_progress',
      completedCount: Math.max(0, Math.min(5000, Math.round(record.completedCount || 0))),
      totalCount: Math.max(0, Math.min(5000, Math.round(record.totalCount || 0))),
      bestScore: Math.max(0, Math.min(100, Math.round(record.bestScore || 0))),
      lastStage: (record.lastStage || '').slice(0, 40),
      lastIndex: Math.max(0, Math.min(5000, Math.round(record.lastIndex || 0))),
      updatedAtMs: Date.now(),
    };

    let mergedRecord: ActivityProgressRecord = incoming;
    let shouldPersistRemote = true;
    setActivityProgressMap((prev) => {
      const existing = prev[itemId];
      mergedRecord = mergeActivityProgressRecord(existing, incoming);
      if (
        existing &&
        existing.status === mergedRecord.status &&
        existing.completedCount === mergedRecord.completedCount &&
        existing.totalCount === mergedRecord.totalCount &&
        existing.bestScore === mergedRecord.bestScore &&
        existing.lastStage === mergedRecord.lastStage &&
        existing.lastIndex === mergedRecord.lastIndex
      ) {
        shouldPersistRemote = false;
        return prev;
      }
      const next = { ...prev, [itemId]: mergedRecord };
      saveLocalActivityProgress(scope, next);
      return next;
    });

    if (!user || !shouldPersistRemote) return;
    const ref = doc(db, `users/${user.uid}/activityProgress`, itemId);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          itemId,
          itemType: mergedRecord.itemType,
          status: mergedRecord.status,
          completedCount: mergedRecord.completedCount,
          totalCount: mergedRecord.totalCount,
          bestScore: mergedRecord.bestScore,
          lastStage: mergedRecord.lastStage,
          lastIndex: mergedRecord.lastIndex,
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = snap.data();
        const finalStatus =
          existingData.status === 'completed' || mergedRecord.status === 'completed'
            ? 'completed'
            : 'in_progress';
        await updateDoc(ref, {
          status: finalStatus,
          completedCount: Math.max(Number(existingData.completedCount) || 0, mergedRecord.completedCount),
          totalCount: Math.max(Number(existingData.totalCount) || 0, mergedRecord.totalCount),
          bestScore: Math.max(Number(existingData.bestScore) || 0, mergedRecord.bestScore),
          lastStage: mergedRecord.lastStage,
          lastIndex: mergedRecord.lastIndex,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/activityProgress/${itemId}`);
    }
  };

  const handleSaveTranslationProgress = async (
    record: TranslationProgressRecord,
    xpEarned: number,
  ) => {
    const docId = makeDocKey(`${record.itemId}__${record.mode}`);
    const cleanScore = Math.max(0, Math.min(100, Math.round(record.bestScore)));
    const cleanAttempts = Math.max(1, Math.round(record.attempts));
    const cleanAnswer = (record.lastAnswer || '').slice(0, 480);

    setTranslationProgress((prev) => [
      { ...record, bestScore: cleanScore, attempts: cleanAttempts, lastAnswer: cleanAnswer },
      ...prev.filter((p) => !(p.itemId === record.itemId && p.mode === record.mode)),
    ]);

    if (!user) return;
    const ref = doc(db, `users/${user.uid}/translationProgress`, docId);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          itemId: record.itemId.slice(0, 128) || 'item',
          level: record.level,
          categoryId: record.categoryId.slice(0, 64) || 'daily_life',
          mode: record.mode,
          bestScore: cleanScore,
          attempts: cleanAttempts,
          lastAnswer: cleanAnswer,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          mode: record.mode,
          bestScore: cleanScore,
          attempts: cleanAttempts,
          lastAnswer: cleanAnswer,
          updatedAt: serverTimestamp(),
        });
      }
      await awardXpAndStreak(xpEarned, cleanScore);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/translationProgress/${docId}`);
    }
  };

  const handleRecordVocabSrsReview = async (
    meta: { wordId: string; word: string; topicId: string },
    rating: VocabSrsRating,
    awardXp = true,
  ) => {
    const docId = makeDocKey(meta.wordId);
    const prevRecord = vocabProgressMap[meta.wordId] || vocabProgressMap[docId];
    const nextRecord = scheduleVocabSrs(prevRecord, { ...meta, wordId: docId }, rating, todayKey);
    const storedRecord: VocabSrsRecord = { ...nextRecord, wordId: meta.wordId };

    setVocabProgressMap((prev) => {
      const updated = { ...prev, [meta.wordId]: storedRecord, [docId]: storedRecord };
      if (!user) {
        try {
          localStorage.setItem(GUEST_VOCAB_SRS_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore localStorage quota
        }
      }
      return updated;
    });

    if (!user) return;
    const ref = doc(db, `users/${user.uid}/vocabProgress`, docId);
    try {
      const snap = await getDoc(ref);
      const safeDateNext = nextRecord.nextReviewDate.slice(0, 10).padEnd(10, '0');
      const safeDateLast = nextRecord.lastReviewedDate.slice(0, 10).padEnd(10, '0');

      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          wordId: docId,
          word: nextRecord.word.slice(0, 120) || 'word',
          topicId: nextRecord.topicId.slice(0, 128) || 'general',
          easeFactor: Math.max(1.3, Math.min(3.5, nextRecord.easeFactor)),
          intervalDays: Math.max(0, Math.min(36500, Math.round(nextRecord.intervalDays))),
          repetitions: Math.max(0, Math.min(10000, Math.round(nextRecord.repetitions))),
          correctCount: Math.max(0, Math.min(100000, Math.round(nextRecord.correctCount))),
          wrongCount: Math.max(0, Math.min(100000, Math.round(nextRecord.wrongCount))),
          lapseCount: Math.max(0, Math.min(100000, Math.round(nextRecord.lapseCount))),
          streak: Math.max(0, Math.min(100000, Math.round(nextRecord.streak))),
          lastResult: nextRecord.lastResult,
          nextReviewDate: safeDateNext,
          lastReviewedDate: safeDateLast,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          topicId: nextRecord.topicId.slice(0, 128) || 'general',
          easeFactor: Math.max(1.3, Math.min(3.5, nextRecord.easeFactor)),
          intervalDays: Math.max(0, Math.min(36500, Math.round(nextRecord.intervalDays))),
          repetitions: Math.max(0, Math.min(10000, Math.round(nextRecord.repetitions))),
          correctCount: Math.max(0, Math.min(100000, Math.round(nextRecord.correctCount))),
          wrongCount: Math.max(0, Math.min(100000, Math.round(nextRecord.wrongCount))),
          lapseCount: Math.max(0, Math.min(100000, Math.round(nextRecord.lapseCount))),
          streak: Math.max(0, Math.min(100000, Math.round(nextRecord.streak))),
          lastResult: nextRecord.lastResult,
          nextReviewDate: safeDateNext,
          lastReviewedDate: safeDateLast,
          updatedAt: serverTimestamp(),
        });
      }

      if (awardXp && (rating === 'good' || rating === 'easy')) {
        await awardXpAndStreak(5);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/vocabProgress/${docId}`);
    }
  };

  const handleCreateReflexTopic = async (topic: ReflexTopicData) => {
    setReflexTopics((prev) => [topic, ...prev.filter((t) => t.id !== topic.id)]);
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/reflexTopics`, makeDocKey(topic.id)), {
        uid: user.uid,
        topicKey: (topic.topicKey || topic.id).slice(0, 120),
        title: (topic.title || 'Reflex Topic').slice(0, 138),
        titleVi: (topic.titleVi || topic.title || 'Chủ đề phản xạ').slice(0, 138),
        contextVi: (topic.contextVi || 'Luyện phản xạ theo chủ đề').slice(0, 580),
        level: topic.level,
        isAiGenerated: true,
        sessionsCompleted: 0,
        nextReviewDate: todayKey,
        lastStudiedDate: '',
        listeningItems: (topic.listeningItems || []).slice(0, 10),
        qaPrompts: (topic.qaPrompts || []).slice(0, 10),
        sentenceTasks: (topic.sentenceTasks || []).slice(0, 10),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/reflexTopics`);
    }
  };

  const handleCompleteReflexSession = async (
    topicId: string,
    nextSessionsCompleted: number,
    nextReviewDate: string,
  ) => {
    const target = reflexTopics.find((t) => t.id === topicId);
    const safeSessionsCompleted = Math.max(0, Math.min(3, Math.round(Number(nextSessionsCompleted) || 1)));
    const safeNextDate = (nextReviewDate || todayKey).slice(0, 10);
    const safeToday = todayKey.slice(0, 10);

    setReflexTopics((prev) =>
      prev.map((t) =>
        t.id === topicId
          ? {
              ...t,
              sessionsCompleted: safeSessionsCompleted,
              nextReviewDate: safeNextDate,
              lastStudiedDate: safeToday,
            }
          : t,
      ),
    );
    if (!user || !target) return;
    const docId = makeDocKey(target.topicKey || topicId);
    const ref = doc(db, `users/${user.uid}/reflexTopics`, docId);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          topicKey: (target.topicKey || topicId).slice(0, 128),
          title: (target.title || 'Reflex Topic').slice(0, 138),
          titleVi: (target.titleVi || target.title || 'Chủ đề phản xạ').slice(0, 138),
          contextVi: (target.contextVi || 'Luyện phản xạ theo chủ đề').slice(0, 580),
          level: target.level,
          isAiGenerated: Boolean(target.isAiGenerated),
          sessionsCompleted: safeSessionsCompleted,
          nextReviewDate: safeNextDate,
          lastStudiedDate: safeToday,
          listeningItems: (target.listeningItems || []).slice(0, 10),
          qaPrompts: (target.qaPrompts || []).slice(0, 10),
          sentenceTasks: (target.sentenceTasks || []).slice(0, 10),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingSessions = Number(snap.data()?.sessionsCompleted) || 0;
        if (existingSessions < 3) {
          await updateDoc(ref, {
            sessionsCompleted: safeSessionsCompleted,
            nextReviewDate: safeNextDate,
            lastStudiedDate: safeToday,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await awardXpAndStreak(40);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/reflexTopics/${docId}`);
    }
  };

  const handleSaveShadowingLesson = async (lesson: ShadowingLessonData) => {
    const lessonToSave: ShadowingLessonData = {
      ...lesson,
      fullSynced: lesson.fullSynced ?? true,
      syncedAtMs: lesson.syncedAtMs ?? Date.now(),
    };
    saveSyncedLessonToCache(lessonToSave);
    setShadowingLessons((prev) => mergeShadowingLessons(prev, [lessonToSave]));
    if (!user) return;
    const docId = makeDocKey(lessonToSave.id);
    const ref = doc(db, `users/${user.uid}/shadowingLessons`, docId);
    const safeLines = (lessonToSave.lines || []).slice(0, 1800).map((line) => ({
      startSec: Number(line.startSec) || 0,
      endSec: Number(line.endSec) || 0,
      en: (line.en || '').slice(0, 320),
      vi: (line.vi || '').slice(0, 420),
      ipa: (line.ipa || '').slice(0, 320),
    }));
    if (safeLines.length === 0) return;

    const safeTitle = (lessonToSave.title || 'Shadowing Lesson').slice(0, 155);
    const optionalMetadata: Record<string, unknown> = {
      fullSynced: Boolean(lessonToSave.fullSynced),
    };
    if (lessonToSave.categoryId) optionalMetadata.categoryId = lessonToSave.categoryId.slice(0, 64);
    if (lessonToSave.categoryTitleVi)
      optionalMetadata.categoryTitleVi = lessonToSave.categoryTitleVi.slice(0, 100);
    if (lessonToSave.descriptionVi)
      optionalMetadata.descriptionVi = lessonToSave.descriptionVi.slice(0, 400);
    if (lessonToSave.imageUrl && !lessonToSave.imageUrl.startsWith('data:'))
      optionalMetadata.imageUrl = lessonToSave.imageUrl.slice(0, 500);
    if (lessonToSave.channelName)
      optionalMetadata.channelName = lessonToSave.channelName.slice(0, 120);
    if (lessonToSave.channelHandle)
      optionalMetadata.channelHandle = lessonToSave.channelHandle.slice(0, 80);
    if (lessonToSave.channelUrl)
      optionalMetadata.channelUrl = lessonToSave.channelUrl.slice(0, 300);

    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          title: safeTitle,
          sourceType: lessonToSave.sourceType,
          sourceUrl: (lessonToSave.sourceUrl || '').slice(0, 490),
          embedId: (lessonToSave.embedId || '').slice(0, 195),
          level: lessonToSave.level,
          lines: safeLines,
          ...optionalMetadata,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          title: safeTitle,
          lines: safeLines,
          ...optionalMetadata,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/shadowingLessons/${docId}`);
    }
  };

  const handleSaveWord = async (entry: Omit<SavedWordRecord, 'id'>) => {
    const cleanWord = (entry.word || '').trim().slice(0, 500);
    if (!cleanWord) return;
    const docId = makeDocKey(cleanWord.toLowerCase());
    const normalizedEntry: Omit<SavedWordRecord, 'id'> = {
      word: cleanWord,
      ipa: (entry.ipa || '').slice(0, 500),
      partOfSpeech: (entry.partOfSpeech || 'phrase').slice(0, 60),
      meaningVi: (entry.meaningVi || cleanWord).trim().slice(0, 500) || cleanWord,
      exampleEn: (entry.exampleEn || '').slice(0, 500),
      exampleVi: (entry.exampleVi || '').slice(0, 500),
    };
    if (!user) {
      setSavedWords((prev) => {
        const next = [
          { ...normalizedEntry, id: docId },
          ...prev.filter((w) => w.id !== docId && w.word.trim().toLowerCase() !== cleanWord.toLowerCase()),
        ];
        try {
          localStorage.setItem(GUEST_SAVED_WORDS_STORAGE_KEY, JSON.stringify(next.slice(0, 500)));
        } catch {
          // ignore localStorage quota
        }
        return next;
      });
      return;
    }
    if (savedWords.some((w) => w.id === docId || w.word.trim().toLowerCase() === cleanWord.toLowerCase())) {
      return;
    }
    try {
      await setDoc(doc(db, `users/${user.uid}/savedWords`, docId), {
        uid: user.uid,
        word: normalizedEntry.word,
        ipa: normalizedEntry.ipa,
        partOfSpeech: normalizedEntry.partOfSpeech,
        meaningVi: normalizedEntry.meaningVi,
        exampleEn: normalizedEntry.exampleEn,
        exampleVi: normalizedEntry.exampleVi,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/savedWords/${docId}`);
    }
  };

  const handleDeleteWord = async (id: string) => {
    setSavedWords((prev) => {
      const next = prev.filter((w) => w.id !== id);
      if (!user) {
        try {
          localStorage.setItem(GUEST_SAVED_WORDS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/savedWords`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/savedWords/${id}`);
    }
  };

  const handleUpdateReminder = async (enabled: boolean, time: string, dailyGoalMinutes: number) => {
    const cleanTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '20:00';
    const cleanGoal = Math.max(5, Math.min(240, Math.round(Number(dailyGoalMinutes) || 15)));
    if (!user || !userProfile) {
      setUserProfile((prev) =>
        prev
          ? { ...prev, reminderEnabled: Boolean(enabled), reminderTime: cleanTime, dailyGoalMinutes: cleanGoal }
          : prev,
      );
      return;
    }
    const cleanName = (userProfile.displayName || '').trim().slice(0, 80) || 'Người học SuaSpeak';
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: cleanName,
        reminderEnabled: Boolean(enabled),
        reminderTime: cleanTime,
        dailyGoalMinutes: cleanGoal,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleUpdateUserProfile = async (updates: {
    displayName: string;
    learningGoal: string;
    dailyGoalMinutes: number;
    estimatedLevel: CefrLevel;
  }) => {
    const cleanName = (updates.displayName || 'Người học SuaSpeak').trim().slice(0, 80) || 'Người học SuaSpeak';
    const cleanGoal = (updates.learningGoal || '').trim().slice(0, 120);
    const cleanMinutes = Math.max(5, Math.min(240, Math.round(Number(updates.dailyGoalMinutes) || 15)));
    const cleanLevel = updates.estimatedLevel;

    setDailyLevel(cleanLevel);
    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: cleanName,
            learningGoal: cleanGoal,
            dailyGoalMinutes: cleanMinutes,
            estimatedLevel: cleanLevel,
          }
        : {
            uid: user?.uid || 'guest',
            displayName: cleanName,
            xp: 0,
            streak: 0,
            lastPracticeDate: '',
            dailyGoalMinutes: cleanMinutes,
            reminderEnabled: false,
            reminderTime: '20:00',
            learningGoal: cleanGoal,
            estimatedLevel: cleanLevel,
            onboardingCompleted: false,
          },
    );

    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: cleanName,
        learningGoal: cleanGoal,
        estimatedLevel: cleanLevel,
        dailyGoalMinutes: cleanMinutes,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'leaderboard', user.uid), {
        displayName: cleanName,
        avatarInitials: getInitials(cleanName),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleTestNotification = async () => {
    const msg =
      dueReviewCount > 0
        ? `Bạn có ${dueReviewCount} chủ đề đến hạn ôn lại hôm nay (chu kỳ 3 buổi) và 1 câu Chunk mới!`
        : 'Thông báo nhắc học hằng ngày của SuaSpeak đang hoạt động tốt!';
    setReminderBanner(msg);
    try {
      if (typeof Notification !== 'undefined') {
        if (Notification.permission === 'default') {
          await Notification.requestPermission();
        }
        if (Notification.permission === 'granted') {
          new Notification('SuaSpeak', { body: msg });
        }
      }
    } catch {
      // Ignore Notification permission errors inside restricted iframes
    }
  };

  const openDictionaryForWord = (word: string, context: string) => {
    setDictQuery(word);
    setDictContext(context);
    setDictOpen(true);
  };

  const isMediaOrReflex = activeTab === 'media' || activeTab === 'reflex';

  const navigateTo = (tab: NavTab, mediaMode?: 'shadowing' | 'dictation') => {
    if (tab === 'media' && mediaMode) {
      setMediaSubTab(mediaMode);
    }
    setActiveTab(tab);
    setMobileSidebarOpen(false);
  };

  const primaryLearningNav: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: string;
    onClick: () => void;
  }> = [
    {
      id: 'learning',
      label: 'Bài học 8 chủ đề',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
      active: activeTab === 'learning',
      onClick: () => navigateTo('learning'),
    },
    {
      id: 'vocab',
      label: 'Học từ vựng',
      icon: <BookmarkCheck className="w-4 h-4 shrink-0" />,
      active: activeTab === 'vocab',
      onClick: () => navigateTo('vocab'),
    },
    {
      id: 'dictation',
      label: 'Dictation',
      icon: <Headphones className="w-4 h-4 shrink-0" />,
      active: activeTab === 'media' && mediaSubTab === 'dictation',
      onClick: () => navigateTo('media', 'dictation'),
    },
    {
      id: 'translation',
      label: 'Dịch & Đặt câu',
      icon: <PenLine className="w-4 h-4 shrink-0" />,
      active: activeTab === 'translation',
      onClick: () => navigateTo('translation'),
    },
    {
      id: 'scenarios',
      label: 'AI Roleplay',
      icon: <Theater className="w-4 h-4 shrink-0" />,
      active: activeTab === 'scenarios',
      badge: 'AI',
      onClick: () => navigateTo('scenarios'),
    },
    {
      id: 'shadowing',
      label: 'Shadowing Video',
      icon: <Video className="w-4 h-4 shrink-0" />,
      active: activeTab === 'media' && mediaSubTab === 'shadowing',
      onClick: () => navigateTo('media', 'shadowing'),
    },
    {
      id: 'reflex',
      label: 'Phản xạ 3 buổi',
      icon: <Zap className="w-4 h-4 shrink-0" />,
      active: activeTab === 'reflex',
      badge: dueReviewCount > 0 ? `${dueReviewCount}` : undefined,
      onClick: () => navigateTo('reflex'),
    },
  ];

  const activeSectionLabel =
    activeTab === 'home'
      ? 'Trang chủ'
      : activeTab === 'learning'
        ? 'Bài học 8 chủ đề'
        : activeTab === 'vocab'
          ? 'Học từ vựng · TOEIC 600 & Thực tế'
          : activeTab === 'scenarios'
            ? 'AI Roleplay'
            : activeTab === 'translation'
              ? 'Dịch & Đặt câu'
              : activeTab === 'media'
                ? mediaSubTab === 'dictation'
                  ? 'Dictation (Chép chính tả)'
                  : 'Shadowing Video'
                : activeTab === 'reflex'
                  ? 'Phản xạ 3 buổi'
                  : 'Xếp hạng & Ôn tập';

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0B1120] text-slate-900 dark:text-[#F1F5F9] flex transition-colors duration-200">
        {/* Mobile Sidebar Backdrop */}
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Left Collapsible Navigation Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 lg:z-30 h-screen shrink-0 bg-[#EAF0F7] dark:bg-[#0F172A] border-r border-slate-200/90 dark:border-slate-800 flex flex-col justify-between transition-all duration-200 ${
            sidebarCollapsed ? 'lg:w-[78px]' : 'lg:w-[252px]'
          } w-[264px] ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex flex-col flex-1 overflow-y-auto px-3 py-4 gap-5">
            {/* Sidebar Top Brand + Collapse Control */}
            <div className="flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="inline-flex items-center gap-2.5 text-left cursor-pointer min-w-0"
              >
                <SuaSpeakLogo size={34} showWordmark={!sidebarCollapsed} />
              </button>

              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-xs cursor-pointer shrink-0"
              >
                {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Đóng menu"
                className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Primary Home Action */}
            <button
              type="button"
              onClick={() => navigateTo('home')}
              title="Trang chủ"
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'home'
                  ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70'
              } ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
            >
              <Home className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span>Trang chủ</span>}
            </button>

            {/* Section 1: Core Learning */}
            <div className="space-y-1.5">
              {!sidebarCollapsed && (
                <div className="px-1.5 pb-1">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-[#FDE047] dark:bg-amber-400/20 text-[#1E293B] dark:text-amber-300 border border-[#1E293B]/70 dark:border-amber-500/40 text-[10px] font-bold tracking-wider uppercase">
                    Học miễn phí · AI
                  </span>
                </div>
              )}

              <div className="space-y-0.5">
                {primaryLearningNav.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    title={item.label}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      item.active
                        ? 'bg-white dark:bg-slate-800 text-[#243658] dark:text-sky-300 font-semibold shadow-xs border border-slate-200/80 dark:border-slate-700'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
                    } ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span className={item.active ? 'text-[#243658] dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'}>
                        {item.icon}
                      </span>
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </span>

                    {!sidebarCollapsed && item.badge && (
                      <span className="px-1.5 py-0.5 rounded-md bg-orange-500 text-white text-[10px] font-bold leading-none">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 2: Progress & Community */}
            <div className="space-y-1.5">
              {!sidebarCollapsed && (
                <div className="px-1.5 pb-1">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-[#FDE047] dark:bg-amber-400/20 text-[#1E293B] dark:text-amber-300 border border-[#1E293B]/70 dark:border-amber-500/40 text-[10px] font-bold tracking-wider uppercase">
                    Tiến độ & Ôn tập
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => navigateTo('community')}
                title="Xếp hạng & Ôn lỗi sai"
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'community'
                    ? 'bg-white dark:bg-slate-800 text-[#243658] dark:text-sky-300 font-semibold shadow-xs border border-slate-200/80 dark:border-slate-700'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60'
                } ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Trophy
                    className={`w-4 h-4 shrink-0 ${
                      activeTab === 'community' ? 'text-[#243658] dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  {!sidebarCollapsed && <span className="truncate">Xếp hạng & Ôn tập</span>}
                </span>
                {!sidebarCollapsed && pendingMistakesCount > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-300 font-semibold">
                    {pendingMistakesCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Bottom Sidebar Onboarding Box (matches reference layout) */}
          <div className="p-3 border-t border-slate-200/80 dark:border-slate-800">
            {sidebarCollapsed ? (
              <button
                type="button"
                onClick={() => setPlacementOpen(true)}
                title="Làm Placement Test"
                className="w-full py-2.5 rounded-xl bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 flex items-center justify-center cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            ) : (
              <div className="bg-white dark:bg-slate-900 border-2 border-[#243658] dark:border-sky-500/70 rounded-xl p-3.5 space-y-2.5">
                <div className="text-xs font-bold text-[#243658] dark:text-slate-100 leading-snug">
                  Chưa biết bắt đầu từ đâu?
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPlacementOpen(true);
                    setMobileSidebarOpen(false);
                  }}
                  className="w-full px-3 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Làm Placement Test</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Right Main Content Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Compact Top Utility Header */}
          <header className="sticky top-0 z-30 bg-[#F4F7FB]/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
            <div className="max-w-[1320px] mx-auto px-4 md:px-8 h-14 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-label="Mở menu điều hướng"
                  className="lg:hidden p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {activeSectionLabel}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Light / Dark Mode Switcher */}
                <div
                  role="group"
                  aria-label="Chế độ giao diện Sáng hoặc Tối"
                  className="inline-flex items-center gap-0.5 p-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setThemeMode('light')}
                    title="Chế độ Sáng"
                    className={`px-2 py-1 rounded-md inline-flex items-center gap-1 font-medium transition-colors cursor-pointer ${
                      themeMode === 'light'
                        ? 'bg-[#243658] text-white font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sáng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setThemeMode('dark')}
                    title="Chế độ Tối (Dark Mode)"
                    className={`px-2 py-1 rounded-md inline-flex items-center gap-1 font-medium transition-colors cursor-pointer ${
                      themeMode === 'dark'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Tối</span>
                  </button>
                </div>

                {/* Song ngữ / English Only Switcher */}
                <div
                  role="group"
                  aria-label="Chế độ ngôn ngữ học"
                  title="Chuyển nhanh giữa Song ngữ (Anh - Việt) và English Only"
                  className="inline-flex items-center gap-0.5 p-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                >
                  <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ml-1.5 mr-0.5 hidden md:block shrink-0" />
                  <button
                    type="button"
                    onClick={() => handleChangeLanguageMode('bilingual')}
                    className={`px-2 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      languageMode === 'bilingual'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Song ngữ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeLanguageMode('english_only')}
                    className={`px-2 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      languageMode === 'english_only'
                        ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>

                {user ? (
                  <button
                    type="button"
                    onClick={() => navigateTo('home')}
                    title={user.email || userProfile?.displayName || 'Thông tin người dùng'}
                    className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={userProfile?.displayName || user.displayName || 'Avatar'}
                        referrerPolicy="no-referrer"
                        className="w-5 h-5 rounded-md object-cover"
                      />
                    ) : (
                      <span className="w-5 h-5 rounded-md bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold flex items-center justify-center text-[10px]">
                        {getInitials(userProfile?.displayName || user.displayName || 'SS')}
                      </span>
                    )}
                    <span className="max-w-[100px] truncate font-medium">
                      {userProfile?.displayName || user.displayName || 'Tài khoản'}
                    </span>
                  </button>
                ) : (
                  authReady && (
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      Đăng nhập
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => {
                    setDictQuery('');
                    setDictContext('');
                    setDictOpen(true);
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Từ điển nhanh
                </button>
              </div>
            </div>
          </header>

          {/* Main Workspace Container */}
          <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 md:px-8 py-6 md:py-8 space-y-6">
            {/* Cloud Sync / Daily Reminder Strip */}
            {(!user || reminderBanner || authError) && (
              <div className="space-y-3">
                {!user && authReady && (
                  <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      Đăng nhập Google để lưu lộ trình Learning Path, lịch sử hội thoại, lỗi sai Review và tham gia bảng xếp hạng trực tuyến.
                    </div>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      className="px-3.5 py-2 bg-[#243658] hover:bg-[#1B2A47] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Đăng nhập Google
                    </button>
                  </div>
                )}

                {authError && (
                  <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                    {authError}
                  </div>
                )}

                {reminderBanner && (
                  <div className="bg-amber-50 dark:bg-[#1E293B] border border-amber-300 dark:border-amber-500/50 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
                      <Bell className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
                      <span>{reminderBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReminderBanner(null)}
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Shadowing & Reflex Sub-switcher */}
            {isMediaOrReflex && (
              <div className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-800 rounded-lg w-fit shadow-xs">
                <button
                  type="button"
                  onClick={() => navigateTo('media', 'shadowing')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'media'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Shadowing & Dictation (80+ bài & Link)
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('reflex')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'reflex'
                      ? 'bg-[#243658] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Phản xạ Nghe · Hỏi đáp · Đặt câu (80 bài · {dueReviewCount} đến hạn)
                </button>
              </div>
            )}

            {activeTab === 'home' && (
              <HomeStudioView
                userProfile={userProfile}
                authUser={
                  user
                    ? {
                        uid: user.uid,
                        email: user.email,
                        displayName: user.displayName,
                        photoURL: user.photoURL,
                      }
                    : null
                }
                dailyChunk={dailyChunk}
                loadingChunk={loadingChunk}
                dailyChunkError={dailyChunkError}
                dueReviewCount={dueReviewCount}
                lessonProgressCount={lessonProgress.filter((p) => isLessonCompleted(p)).length}
                savedWordsCount={savedWords.length}
                pendingMistakesCount={pendingMistakesCount}
                selectedTopic={dailyTopic}
                selectedLevel={dailyLevel}
                languageMode={languageMode}
                themeMode={themeMode}
                onToggleTheme={handleToggleTheme}
                onChangeLanguageMode={handleChangeLanguageMode}
                onChangeTopic={(t) => setDailyTopic(t)}
                onChangeLevel={(l) => setDailyLevel(l)}
                onRegenerateChunk={() => loadDailyChunk(dailyTopic, dailyLevel, true)}
                onRetryDailyChunk={() => loadDailyChunk(dailyTopic, dailyLevel, true)}
                onMarkMemorized={handleMarkDailyMemorized}
                onNavigate={(tab) => navigateTo(tab)}
                onNavigateMedia={(mode) => navigateTo('media', mode)}
                onOpenDictionary={(word) => openDictionaryForWord(word || '', '')}
                onOpenPlacementTest={() => setPlacementOpen(true)}
                onSignIn={handleGoogleSignIn}
                onSignOut={handleSignOut}
                onUpdateProfile={handleUpdateUserProfile}
                onLookupWord={openDictionaryForWord}
                onSaveChunkPhrase={(phrase, meaningVi, exampleEn, exampleVi) =>
                  handleSaveWord({
                    word: phrase,
                    ipa: '',
                    partOfSpeech: 'chunk',
                    meaningVi,
                    exampleEn,
                    exampleVi,
                  })
                }
              />
            )}

            {activeTab === 'learning' && (
              <LearningJourneyView
                recommendedLevel={userProfile?.estimatedLevel || dailyLevel}
                preferredCategories={userProfile?.preferredCategories || []}
                lessonProgress={lessonProgress}
                progressScopeKey={user?.uid || 'guest'}
                savedWords={savedWords}
                languageMode={languageMode}
                onChangeLanguageMode={handleChangeLanguageMode}
                onSaveWord={handleSaveWord}
                onSaveMistake={handleSaveMistake}
                onSaveLessonProgress={handleSaveLessonProgress}
                onSaveRoleplaySession={handleSaveCompletedSession}
                onLookupWord={openDictionaryForWord}
              />
            )}

            {activeTab === 'vocab' && (
              <VocabularyStudioView
                savedWords={savedWords}
                vocabSrsMap={vocabProgressMap}
                recommendedLevel={userProfile?.estimatedLevel || dailyLevel}
                languageMode={languageMode}
                onSaveWord={handleSaveWord}
                onRecordVocabSrs={handleRecordVocabSrsReview}
                onLookupWord={openDictionaryForWord}
                onOpenDictionaryDrawer={() => {
                  setDictQuery('');
                  setDictContext('');
                  setDictOpen(true);
                }}
              />
            )}

            {activeTab === 'scenarios' && (
              <ScenariosView
                scenarios={allScenarios}
                initialScenarioId={selectedScenarioId}
                savedWords={savedWords}
                sessions={sessions}
                activityProgressMap={activityProgressMap}
                progressScopeKey={user?.uid || 'guest'}
                languageMode={languageMode}
                onChangeLanguageMode={handleChangeLanguageMode}
                onCreateCustomScenario={handleCreateCustomScenario}
                onSaveCompletedSession={handleSaveCompletedSession}
                onSaveActivityProgress={handleSaveActivityProgress}
                onSaveMistake={handleSaveMistake}
                onSaveWord={handleSaveWord}
                onLookupWord={openDictionaryForWord}
              />
            )}

            {activeTab === 'translation' && (
              <TranslationPracticeView
                progressRecords={translationProgress}
                recommendedLevel={userProfile?.estimatedLevel || dailyLevel}
                onSaveProgress={handleSaveTranslationProgress}
                onSaveMistake={handleSaveMistake}
                onSaveWord={handleSaveWord}
                onLookupWord={openDictionaryForWord}
              />
            )}

            {activeTab === 'media' && (
              <MediaShadowingView
                lessons={shadowingLessons}
                initialPracticeTab={mediaSubTab}
                activityProgressMap={activityProgressMap}
                progressScopeKey={user?.uid || 'guest'}
                languageMode={languageMode}
                onChangeLanguageMode={handleChangeLanguageMode}
                onSaveLesson={handleSaveShadowingLesson}
                onSaveActivityProgress={handleSaveActivityProgress}
                onLookupWord={openDictionaryForWord}
              />
            )}

            {activeTab === 'reflex' && (
              <ReflexHubView
                topics={reflexTopics}
                languageMode={languageMode}
                onChangeLanguageMode={handleChangeLanguageMode}
                onCreateAiTopic={handleCreateReflexTopic}
                onCompleteTopicSession={handleCompleteReflexSession}
              />
            )}

            {activeTab === 'community' && (
              <ProgressHistoryLeaderboardView
                isAuthenticated={!!user}
                userProfile={userProfile}
                leaderboard={leaderboard}
                sessions={sessions}
                mistakes={mistakeReviews}
                dueReviewCount={dueReviewCount}
                onSignIn={handleGoogleSignIn}
                onSignOut={handleSignOut}
                onUpdateReminder={handleUpdateReminder}
                onTestNotification={handleTestNotification}
                onToggleMistakeReviewed={handleToggleMistakeReviewed}
                onDeleteMistake={handleDeleteMistake}
                onRetryScenario={(id) => {
                  setSelectedScenarioId(id);
                  navigateTo('scenarios');
                }}
              />
            )}
          </main>
        </div>

        <OnboardingPlacementModal
          open={placementOpen}
          initialDisplayName={userProfile?.displayName || user?.displayName || 'Người học SuaSpeak'}
          initialGoal={userProfile?.learningGoal}
          initialCategories={userProfile?.preferredCategories}
          initialDailyGoalMinutes={userProfile?.dailyGoalMinutes}
          onClose={() => setPlacementOpen(false)}
          onComplete={handleCompleteOnboarding}
        />

        <DictionaryDrawer
          open={dictOpen}
          initialQuery={dictQuery}
          initialContext={dictContext}
          savedWords={savedWords}
          onClose={() => setDictOpen(false)}
          onSaveWord={handleSaveWord}
          onDeleteWord={handleDeleteWord}
        />
      </div>
    </ErrorBoundary>
  );
}
