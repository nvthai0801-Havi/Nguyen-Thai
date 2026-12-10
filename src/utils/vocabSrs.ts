import { VocabSrsRating, VocabSrsRecord, VocabWordItem } from '../types';

export function addDaysToDateKey(dateKey: string, days: number): string {
  const parts = dateKey.split('-').map(Number);
  const base =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface VocabSrsMeta {
  wordId: string;
  word: string;
  topicId: string;
}

export function scheduleVocabSrs(
  prev: VocabSrsRecord | undefined,
  meta: VocabSrsMeta,
  rating: VocabSrsRating,
  todayKey = getTodayDateKey(),
): VocabSrsRecord {
  const prevEase = prev?.easeFactor ?? 2.5;
  const prevReps = prev?.repetitions ?? 0;
  const prevInterval = prev?.intervalDays ?? 0;
  const prevCorrect = prev?.correctCount ?? 0;
  const prevWrong = prev?.wrongCount ?? 0;
  const prevLapse = prev?.lapseCount ?? 0;
  const prevStreak = prev?.streak ?? 0;

  let easeFactor = prevEase;
  let intervalDays = prevInterval;
  let repetitions = prevReps;
  let correctCount = prevCorrect;
  let wrongCount = prevWrong;
  let lapseCount = prevLapse;
  let streak = prevStreak;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    streak = 0;
    wrongCount = prevWrong + 1;
    lapseCount = prevLapse + 1;
    easeFactor = Number(Math.max(1.3, prevEase - 0.2).toFixed(2));
  } else if (rating === 'hard') {
    repetitions = Math.max(1, prevReps);
    intervalDays = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
    correctCount = prevCorrect + 1;
    streak = prevStreak + 1;
    easeFactor = Number(Math.max(1.3, prevEase - 0.15).toFixed(2));
  } else if (rating === 'good') {
    repetitions = prevReps + 1;
    if (prevReps === 0) {
      intervalDays = 1;
    } else if (prevReps === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(4, Math.round(prevInterval * prevEase));
    }
    correctCount = prevCorrect + 1;
    streak = prevStreak + 1;
    easeFactor = Number(Math.min(3.2, Math.max(1.3, prevEase)).toFixed(2));
  } else {
    // easy
    repetitions = prevReps + 1;
    intervalDays = prevReps === 0 ? 4 : Math.max(5, Math.round(prevInterval * prevEase * 1.3));
    correctCount = prevCorrect + 1;
    streak = prevStreak + 1;
    easeFactor = Number(Math.min(3.2, prevEase + 0.15).toFixed(2));
  }

  const nextReviewDate = intervalDays <= 0 ? todayKey : addDaysToDateKey(todayKey, intervalDays);

  return {
    wordId: meta.wordId.slice(0, 128),
    word: meta.word.slice(0, 120),
    topicId: meta.topicId.slice(0, 128),
    easeFactor,
    intervalDays,
    repetitions,
    correctCount,
    wrongCount,
    lapseCount,
    streak,
    lastResult: rating,
    nextReviewDate,
    lastReviewedDate: todayKey,
    updatedAtMs: Date.now(),
  };
}

export function previewNextIntervals(prev: VocabSrsRecord | undefined): Record<VocabSrsRating, string> {
  const prevEase = prev?.easeFactor ?? 2.5;
  const prevReps = prev?.repetitions ?? 0;
  const prevInterval = prev?.intervalDays ?? 0;

  const hardDays = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
  const goodDays =
    prevReps === 0 ? 1 : prevReps === 1 ? 3 : Math.max(4, Math.round(prevInterval * prevEase));
  const easyDays =
    prevReps === 0 ? 4 : Math.max(5, Math.round(prevInterval * prevEase * 1.3));

  return {
    again: 'Hôm nay',
    hard: `${hardDays} ngày`,
    good: `${goodDays} ngày`,
    easy: `${easyDays} ngày`,
  };
}

export type VocabSrsStatus = 'weak' | 'due' | 'mastered' | 'learning' | 'new';

export interface VocabWordAnalytics {
  totalAttempts: number;
  correctCount: number;
  wrongCount: number;
  lapseCount: number;
  streak: number;
  errorRatePct: number;
  accuracyPct: number;
  isDue: boolean;
  isFrequentlyMissed: boolean;
  status: VocabSrsStatus;
  statusLabelVi: string;
  weaknessScore: number;
  nextReviewDate: string;
  intervalDays: number;
}

export function getVocabWordAnalytics(
  record: VocabSrsRecord | undefined,
  todayKey = getTodayDateKey(),
): VocabWordAnalytics {
  if (!record) {
    return {
      totalAttempts: 0,
      correctCount: 0,
      wrongCount: 0,
      lapseCount: 0,
      streak: 0,
      errorRatePct: 0,
      accuracyPct: 0,
      isDue: false,
      isFrequentlyMissed: false,
      status: 'new',
      statusLabelVi: 'Từ mới',
      weaknessScore: 0,
      nextReviewDate: '',
      intervalDays: 0,
    };
  }

  const totalAttempts = record.correctCount + record.wrongCount;
  const errorRatePct = totalAttempts > 0 ? Math.round((record.wrongCount / totalAttempts) * 100) : 0;
  const accuracyPct = totalAttempts > 0 ? 100 - errorRatePct : 0;
  const isFrequentlyMissed =
    record.wrongCount >= 2 || (record.wrongCount >= 1 && record.streak === 0);
  const isDue = record.nextReviewDate <= todayKey;

  let status: VocabSrsStatus = 'learning';
  let statusLabelVi = 'Đang nhớ dần';

  if (isFrequentlyMissed) {
    status = 'weak';
    statusLabelVi = 'Hay sai · Cần ôn gấp';
  } else if (isDue) {
    status = 'due';
    statusLabelVi = 'Đến hạn ôn SRS';
  } else if (record.repetitions >= 2 && record.intervalDays >= 3 && record.streak >= 2) {
    status = 'mastered';
    statusLabelVi = 'Đã thuộc vững';
  }

  const weaknessScore =
    record.wrongCount * 35 +
    (record.lastResult === 'again' ? 30 : 0) +
    errorRatePct -
    record.streak * 12;

  return {
    totalAttempts,
    correctCount: record.correctCount,
    wrongCount: record.wrongCount,
    lapseCount: record.lapseCount,
    streak: record.streak,
    errorRatePct,
    accuracyPct,
    isDue,
    isFrequentlyMissed,
    status,
    statusLabelVi,
    weaknessScore,
    nextReviewDate: record.nextReviewDate,
    intervalDays: record.intervalDays,
  };
}

export function sortFrequentlyMissedWords(
  words: VocabWordItem[],
  srsMap: Record<string, VocabSrsRecord>,
  todayKey = getTodayDateKey(),
): Array<{ word: VocabWordItem; record: VocabSrsRecord; analytics: VocabWordAnalytics }> {
  return words
    .map((word) => {
      const record = srsMap[word.id];
      if (!record || record.wrongCount <= 0) return null;
      return {
        word,
        record,
        analytics: getVocabWordAnalytics(record, todayKey),
      };
    })
    .filter((entry): entry is { word: VocabWordItem; record: VocabSrsRecord; analytics: VocabWordAnalytics } => Boolean(entry))
    .sort((a, b) => {
      if (b.analytics.weaknessScore !== a.analytics.weaknessScore) {
        return b.analytics.weaknessScore - a.analytics.weaknessScore;
      }
      return b.record.wrongCount - a.record.wrongCount;
    });
}
