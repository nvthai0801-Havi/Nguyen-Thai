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
import { Bell, LogIn } from 'lucide-react';
import { DictionaryDrawer } from './components/DictionaryDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeStudioView } from './components/HomeStudioView';
import { LearningJourneyView } from './components/LearningJourneyView';
import { MediaShadowingView } from './components/MediaShadowingView';
import { OnboardingPlacementModal } from './components/OnboardingPlacementModal';
import { ProgressHistoryLeaderboardView } from './components/ProgressHistoryLeaderboardView';
import { ReflexHubView } from './components/ReflexHubView';
import { ScenariosView } from './components/ScenariosView';
import { TranslationPracticeView } from './components/TranslationPracticeView';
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
  CefrLevel,
  DailyChunkData,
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
} from './types';
import { addDaysToDateKey, apiPost, getLocalDateKey } from './utils/audio';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'SS';
}

function makeDocKey(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `doc_${Date.now()}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Onboarding / Placement Test Modal (triggered cleanly by user CTA)
  const [placementOpen, setPlacementOpen] = useState(false);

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
  const [shadowingLessons, setShadowingLessons] = useState<ShadowingLessonData[]>(PRESET_SHADOWING_LESSONS);
  const [sessions, setSessions] = useState<PracticeSessionRecord[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgressRecord[]>([]);
  const [translationProgress, setTranslationProgress] = useState<TranslationProgressRecord[]>([]);
  const [mistakeReviews, setMistakeReviews] = useState<MistakeReviewRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryData[]>([]);
  const [savedWords, setSavedWords] = useState<SavedWordRecord[]>([]);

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
        setSavedWords([]);
        setReflexTopics(PRESET_REFLEX_TOPICS);
        setShadowingLessons(PRESET_SHADOWING_LESSONS);
        return;
      }

      const userRef = doc(db, 'users', fbUser.uid);
      try {
        const snap = await getDoc(userRef);
        const displayName = fbUser.displayName || 'Người học SuaSpeak';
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
            avatarInitials: getInitials(displayName),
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
      query(collection(db, `users/${uid}/customScenarios`), where('uid', '==', uid)),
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
      query(collection(db, `users/${uid}/reflexTopics`), where('uid', '==', uid)),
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
      query(collection(db, `users/${uid}/shadowingLessons`), where('uid', '==', uid)),
      (snap) => {
        const remote = snap.docs
          .map((d) => {
            const data = d.data() as Omit<ShadowingLessonData, 'id'>;
            return {
              ...data,
              id: d.id,
              categoryTitleVi: data.categoryTitleVi || 'Bài tự tạo từ Link',
              imageUrl: data.imageUrl || SHADOWING_STUDIO_IMAGE,
              _ts: d.data().createdAt?.toMillis?.() || 0,
            };
          })
          .sort((a, b) => b._ts - a._ts)
          .map(({ _ts: _unused, ...rest }) => rest);
        setShadowingLessons([...remote, ...PRESET_SHADOWING_LESSONS]);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/shadowingLessons`),
    );

    const unsubWords = onSnapshot(
      query(collection(db, `users/${uid}/savedWords`), where('uid', '==', uid)),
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
      query(collection(db, `users/${uid}/mistakeReviews`), where('uid', '==', uid)),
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
      query(collection(db, `users/${uid}/lessonProgress`), where('uid', '==', uid)),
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
          };
        });
        setLessonProgress(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/lessonProgress`),
    );

    const unsubTranslationProgress = onSnapshot(
      query(collection(db, `users/${uid}/translationProgress`), where('uid', '==', uid)),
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

    return () => {
      unsubProfile();
      unsubCustomScenarios();
      unsubSessions();
      unsubReflex();
      unsubLessons();
      unsubWords();
      unsubMistakes();
      unsubLessonProgress();
      unsubTranslationProgress();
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

      const safeChunks = Array.isArray(generated?.chunks) ? generated.chunks : [];
      const nextChunk: DailyChunkData = {
        id: key,
        dateKey: todayKey,
        topic,
        level,
        sentenceEn: generated?.sentenceEn || '',
        sentenceVi: generated?.sentenceVi || '',
        ipa: generated?.ipa || '',
        contextNoteVi: generated?.contextNoteVi || '',
        pronunciationTipVi: generated?.pronunciationTipVi || '',
        chunks: safeChunks,
        memorized: false,
        bestScore: 0,
      };
      setDailyChunk(nextChunk);

      if (user && nextChunk.sentenceEn) {
        await setDoc(doc(db, `users/${user.uid}/dailyChunks`, key), {
          uid: user.uid,
          dateKey: todayKey,
          topic,
          level,
          sentenceEn: nextChunk.sentenceEn,
          sentenceVi: nextChunk.sentenceVi,
          ipa: nextChunk.ipa,
          contextNoteVi: nextChunk.contextNoteVi,
          pronunciationTipVi: nextChunk.pronunciationTipVi,
          chunks: safeChunks,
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
    let nextStreak = userProfile.streak;
    if (userProfile.lastPracticeDate !== todayKey) {
      nextStreak = userProfile.lastPracticeDate === yesterday ? userProfile.streak + 1 : 1;
    }
    const nextXp = userProfile.xp + xpDelta;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        xp: nextXp,
        streak: nextStreak,
        lastPracticeDate: todayKey,
        updatedAt: serverTimestamp(),
      });

      const lbRef = doc(db, 'leaderboard', user.uid);
      const lbSnap = await getDoc(lbRef);
      const prevLb = lbSnap.exists() ? lbSnap.data() : null;
      const prevCount = prevLb?.scenariosCompleted || 0;
      const prevAvg = prevLb?.avgScore || 0;
      const nextCount = incrementScenarios ? prevCount + 1 : prevCount;
      const nextAvg =
        latestScore !== undefined
          ? Math.round((prevAvg * Math.max(1, prevCount) + latestScore) / Math.max(1, prevCount + 1))
          : prevAvg;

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
    setDailyLevel(result.estimatedLevel);
    if (!user) {
      setUserProfile((prev) => ({
        uid: prev?.uid || 'guest',
        displayName: result.displayName,
        xp: prev?.xp || 0,
        streak: prev?.streak || 0,
        lastPracticeDate: prev?.lastPracticeDate || '',
        dailyGoalMinutes: result.dailyGoalMinutes,
        reminderEnabled: prev?.reminderEnabled || false,
        reminderTime: prev?.reminderTime || '20:00',
        learningGoal: result.learningGoal,
        estimatedLevel: result.estimatedLevel,
        onboardingCompleted: true,
        preferredCategories: result.preferredCategories,
      }));
      return;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: result.displayName.slice(0, 80),
        learningGoal: result.learningGoal.slice(0, 120),
        estimatedLevel: result.estimatedLevel,
        onboardingCompleted: true,
        preferredCategories: result.preferredCategories.slice(0, 8),
        dailyGoalMinutes: Math.max(5, Math.min(240, result.dailyGoalMinutes)),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'leaderboard', user.uid), {
        displayName: result.displayName.slice(0, 80),
        avatarInitials: getInitials(result.displayName),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleMarkDailyMemorized = async (bestScore?: number) => {
    const scoreVal = bestScore !== undefined ? Math.max(dailyChunk.bestScore, bestScore) : dailyChunk.bestScore;
    setDailyChunk((prev) => ({ ...prev, memorized: true, bestScore: scoreVal }));
    if (!user || !dailyChunk.id) return;
    try {
      await updateDoc(doc(db, `users/${user.uid}/dailyChunks`, dailyChunk.id), {
        memorized: true,
        bestScore: scoreVal,
        updatedAt: serverTimestamp(),
      });
      await awardXpAndStreak(25, bestScore);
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
    const localRecord: PracticeSessionRecord = {
      ...session,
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
        scenarioId: session.scenarioId,
        scenarioTitle: session.scenarioTitle,
        level: session.level,
        mode: session.mode,
        turns: session.turns.slice(0, 40),
        overallScore: Math.round(session.overallScore),
        pronunciationScore: Math.round(session.pronunciationScore),
        fluencyScore: Math.round(session.fluencyScore),
        vocabularyScore: Math.round(session.vocabularyScore),
        grammarScore: Math.round(session.grammarScore),
        summaryVi: session.summaryVi,
        createdAt: serverTimestamp(),
      });
      if (xpEarned > 0) {
        await awardXpAndStreak(xpEarned, session.overallScore, true);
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
    setLessonProgress((prev) => [
      progress,
      ...prev.filter((p) => p.lessonKey !== progress.lessonKey),
    ]);
    if (!user) return;
    const key = makeDocKey(progress.lessonKey);
    const ref = doc(db, `users/${user.uid}/lessonProgress`, key);
    try {
      const snap = await getDoc(ref);
      const qScore = Math.max(0, Math.min(100, Math.round(progress.quizScore)));
      const sScore = Math.max(0, Math.min(100, Math.round(progress.speakingScore)));
      const rScore = Math.max(0, Math.min(100, Math.round(progress.roleplayScore)));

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
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          quizScore: qScore,
          speakingScore: sScore,
          roleplayScore: rScore,
          updatedAt: serverTimestamp(),
        });
      }
      await awardXpAndStreak(xpEarned, rScore, true);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/lessonProgress/${key}`);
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
      await setDoc(ref, {
        uid: user.uid,
        itemId: record.itemId.slice(0, 80),
        level: record.level,
        categoryId: record.categoryId.slice(0, 64),
        mode: record.mode,
        bestScore: cleanScore,
        attempts: cleanAttempts,
        lastAnswer: cleanAnswer,
        updatedAt: serverTimestamp(),
      });
      await awardXpAndStreak(xpEarned, cleanScore);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/translationProgress/${docId}`);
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
    setReflexTopics((prev) =>
      prev.map((t) =>
        t.id === topicId
          ? {
              ...t,
              sessionsCompleted: nextSessionsCompleted,
              nextReviewDate,
              lastStudiedDate: todayKey,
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
          topicKey: target.topicKey,
          title: target.title,
          titleVi: target.titleVi,
          contextVi: target.contextVi,
          level: target.level,
          isAiGenerated: target.isAiGenerated,
          sessionsCompleted: nextSessionsCompleted,
          nextReviewDate,
          lastStudiedDate: todayKey,
          listeningItems: target.listeningItems,
          qaPrompts: target.qaPrompts,
          sentenceTasks: target.sentenceTasks,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          sessionsCompleted: nextSessionsCompleted,
          nextReviewDate,
          lastStudiedDate: todayKey,
          updatedAt: serverTimestamp(),
        });
      }
      await awardXpAndStreak(40);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/reflexTopics/${docId}`);
    }
  };

  const handleSaveShadowingLesson = async (lesson: ShadowingLessonData) => {
    setShadowingLessons((prev) => [lesson, ...prev.filter((l) => l.id !== lesson.id)]);
    if (!user) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/shadowingLessons`, makeDocKey(lesson.id)), {
        uid: user.uid,
        title: (lesson.title || 'Shadowing Lesson').slice(0, 155),
        sourceType: lesson.sourceType,
        sourceUrl: (lesson.sourceUrl || '').slice(0, 490),
        embedId: (lesson.embedId || '').slice(0, 195),
        level: lesson.level,
        lines: (lesson.lines || []).slice(0, 40),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/shadowingLessons`);
    }
  };

  const handleSaveWord = async (entry: Omit<SavedWordRecord, 'id'>) => {
    const docId = makeDocKey(entry.word.toLowerCase());
    if (!user) {
      setSavedWords((prev) => [{ ...entry, id: docId }, ...prev.filter((w) => w.id !== docId)]);
      return;
    }
    try {
      await setDoc(doc(db, `users/${user.uid}/savedWords`, docId), {
        uid: user.uid,
        word: entry.word,
        ipa: entry.ipa,
        partOfSpeech: entry.partOfSpeech,
        meaningVi: entry.meaningVi,
        exampleEn: entry.exampleEn,
        exampleVi: entry.exampleVi,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/savedWords/${docId}`);
    }
  };

  const handleDeleteWord = async (id: string) => {
    setSavedWords((prev) => prev.filter((w) => w.id !== id));
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/savedWords`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/savedWords/${id}`);
    }
  };

  const handleUpdateReminder = async (enabled: boolean, time: string, dailyGoalMinutes: number) => {
    if (!user || !userProfile) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: userProfile.displayName,
        reminderEnabled: enabled,
        reminderTime: time,
        dailyGoalMinutes,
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
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'default') {
        await Notification.requestPermission();
      }
      if (Notification.permission === 'granted') {
        new Notification('SuaSpeak', { body: msg });
      }
    }
  };

  const openDictionaryForWord = (word: string, context: string) => {
    setDictQuery(word);
    setDictContext(context);
    setDictOpen(true);
  };

  const isMediaOrReflex = activeTab === 'media' || activeTab === 'reflex';

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#0B1120] text-[#F1F5F9] flex flex-col">
        {/* Strict 3-Zone Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-[#0B1120]/90 backdrop-blur-md border-b border-slate-800">
          <div className="max-w-[1360px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              SuaSpeak
            </button>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-400">
              {[
                { id: 'home', label: 'Hôm nay', active: activeTab === 'home' },
                { id: 'learning', label: 'Bài học 8 chủ đề', active: activeTab === 'learning' },
                { id: 'scenarios', label: 'AI Roleplay', active: activeTab === 'scenarios' },
                { id: 'translation', label: 'Dịch & Đặt câu', active: activeTab === 'translation' },
                { id: 'media', label: 'Shadowing & Phản xạ', active: isMediaOrReflex },
                { id: 'community', label: 'Xếp hạng & Ôn tập', active: activeTab === 'community' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as NavTab)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    item.active ? 'text-slate-50 border-sky-400' : 'border-transparent hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDictQuery('');
                  setDictContext('');
                  setDictOpen(true);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Từ điển nhanh
              </button>
            </div>
          </div>

          {/* Mobile Compact Nav */}
          <div className="md:hidden flex items-center gap-4 px-4 py-2 border-t border-slate-800/80 overflow-x-auto text-xs font-medium text-slate-400">
            {[
              { id: 'home', label: 'Hôm nay' },
              { id: 'learning', label: 'Bài học' },
              { id: 'scenarios', label: 'Roleplay' },
              { id: 'translation', label: 'Dịch & Câu' },
              { id: 'media', label: 'Shadowing' },
              { id: 'reflex', label: 'Phản xạ' },
              { id: 'community', label: 'Xếp hạng' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as NavTab)}
                className={`whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id ? 'text-sky-300 font-semibold' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 md:px-8 py-6 md:py-8 space-y-6">
          {/* Cloud Sync / Daily Reminder Strip */}
          {(!user || reminderBanner || authError) && (
            <div className="space-y-3">
              {!user && authReady && (
                <div className="bg-[#1E293B] border border-slate-700/80 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-300">
                    Đăng nhập Google để lưu lộ trình Learning Path, lịch sử hội thoại, lỗi sai Review và tham gia bảng xếp hạng trực tuyến.
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    className="px-3.5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Đăng nhập Google
                  </button>
                </div>
              )}

              {authError && (
                <div className="bg-rose-950/40 border border-rose-800/60 rounded-xl px-4 py-2.5 text-xs text-rose-300">
                  {authError}
                </div>
              )}

              {reminderBanner && (
                <div className="bg-[#1E293B] border border-amber-500/50 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs text-amber-200">
                    <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{reminderBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReminderBanner(null)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Shadowing & Reflex Sub-switcher */}
          {isMediaOrReflex && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setActiveTab('media')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'media' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Shadowing & Dictation (80+ bài & Link)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reflex')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'reflex' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Phản xạ Nghe · Hỏi đáp · Đặt câu (80 bài · {dueReviewCount} đến hạn)
              </button>
            </div>
          )}

          {activeTab === 'home' && (
            <HomeStudioView
              userProfile={userProfile}
              dailyChunk={dailyChunk}
              loadingChunk={loadingChunk}
              dailyChunkError={dailyChunkError}
              dueReviewCount={dueReviewCount}
              lessonProgressCount={lessonProgress.length}
              pendingMistakesCount={pendingMistakesCount}
              selectedTopic={dailyTopic}
              selectedLevel={dailyLevel}
              onChangeTopic={(t) => setDailyTopic(t)}
              onChangeLevel={(l) => setDailyLevel(l)}
              onRegenerateChunk={() => loadDailyChunk(dailyTopic, dailyLevel, true)}
              onRetryDailyChunk={() => loadDailyChunk(dailyTopic, dailyLevel, true)}
              onMarkMemorized={handleMarkDailyMemorized}
              onNavigate={(tab) => setActiveTab(tab)}
              onOpenPlacementTest={() => setPlacementOpen(true)}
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
              onSaveWord={handleSaveWord}
              onSaveMistake={handleSaveMistake}
              onSaveLessonProgress={handleSaveLessonProgress}
              onSaveRoleplaySession={handleSaveCompletedSession}
              onLookupWord={openDictionaryForWord}
            />
          )}

          {activeTab === 'scenarios' && (
            <ScenariosView
              scenarios={allScenarios}
              initialScenarioId={selectedScenarioId}
              onCreateCustomScenario={handleCreateCustomScenario}
              onSaveCompletedSession={handleSaveCompletedSession}
              onSaveMistake={handleSaveMistake}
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
              onSaveLesson={handleSaveShadowingLesson}
              onLookupWord={openDictionaryForWord}
            />
          )}

          {activeTab === 'reflex' && (
            <ReflexHubView
              topics={reflexTopics}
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
                setActiveTab('scenarios');
              }}
            />
          )}
        </main>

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
