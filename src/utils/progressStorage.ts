import { ActivityProgressRecord, LessonProgressRecord, ProgressStatus } from '../types';

const LESSON_PROGRESS_PREFIX = 'suaspeak_lesson_progress_v1_';
const ACTIVITY_PROGRESS_PREFIX = 'suaspeak_activity_progress_v1_';
const DRAFT_PREFIX = 'suaspeak_draft_v1_';

function safeStorageGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeStorageSet(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function safeStorageRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function normalizeProgressScope(uid?: string | null): string {
  const clean = (uid || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return clean || 'guest';
}

export function getLessonProgressStatus(record?: LessonProgressRecord | null): ProgressStatus {
  if (!record) return 'in_progress';
  return record.status === 'in_progress' ? 'in_progress' : 'completed';
}

export function isLessonCompleted(record?: LessonProgressRecord | null): boolean {
  return Boolean(record && getLessonProgressStatus(record) === 'completed');
}

export function getLessonStepOrder(step?: string): number {
  switch (step) {
    case 'intro':
      return 1;
    case 'vocab':
      return 2;
    case 'expressions':
      return 3;
    case 'dialogue':
      return 4;
    case 'quiz':
      return 5;
    case 'review_mistakes':
      return 5;
    case 'speaking':
      return 6;
    case 'roleplay':
      return 7;
    case 'summary':
      return 8;
    default:
      return 1;
  }
}

export function getLessonStepLabelVi(step?: string): string {
  switch (step) {
    case 'intro':
      return 'Giới thiệu';
    case 'vocab':
      return 'Từ vựng';
    case 'expressions':
      return 'Cụm câu';
    case 'dialogue':
      return 'Hội thoại';
    case 'quiz':
      return 'Quiz';
    case 'review_mistakes':
      return 'Sửa lỗi Quiz';
    case 'speaking':
      return 'Luyện nói';
    case 'roleplay':
      return 'AI Roleplay';
    case 'summary':
      return 'Tổng kết';
    default:
      return 'Đang học';
  }
}

export function makeActivityItemId(itemType: 'scenario' | 'media' | 'reflex' | 'lesson', rawId: string): string {
  const base = `${itemType}_${rawId}`
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
  return base || `${itemType}_item`;
}

export function loadLocalLessonProgress(scope: string): LessonProgressRecord[] {
  const key = `${LESSON_PROGRESS_PREFIX}${normalizeProgressScope(scope)}`;
  const parsed = safeStorageGet<LessonProgressRecord[]>(key, []);
  return Array.isArray(parsed) ? parsed : [];
}

export function saveLocalLessonProgress(scope: string, list: LessonProgressRecord[]): void {
  const key = `${LESSON_PROGRESS_PREFIX}${normalizeProgressScope(scope)}`;
  safeStorageSet(key, list.slice(0, 300));
}

export function mergeLessonProgressLists(
  primary: LessonProgressRecord[],
  secondary: LessonProgressRecord[],
): LessonProgressRecord[] {
  const map = new Map<string, LessonProgressRecord>();
  const upsert = (item: LessonProgressRecord) => {
    const existing = map.get(item.lessonKey);
    if (!existing) {
      map.set(item.lessonKey, item);
      return;
    }
    const existingDone = isLessonCompleted(existing);
    const nextDone = isLessonCompleted(item);
    const existingTime = existing.updatedAtMs || 0;
    const nextTime = item.updatedAtMs || 0;
    if (nextDone && !existingDone) {
      map.set(item.lessonKey, {
        ...item,
        quizScore: Math.max(existing.quizScore || 0, item.quizScore || 0),
        speakingScore: Math.max(existing.speakingScore || 0, item.speakingScore || 0),
        roleplayScore: Math.max(existing.roleplayScore || 0, item.roleplayScore || 0),
        status: 'completed',
      });
      return;
    }
    if (existingDone && !nextDone) {
      map.set(item.lessonKey, {
        ...existing,
        quizScore: Math.max(existing.quizScore || 0, item.quizScore || 0),
        speakingScore: Math.max(existing.speakingScore || 0, item.speakingScore || 0),
        roleplayScore: Math.max(existing.roleplayScore || 0, item.roleplayScore || 0),
        status: 'completed',
      });
      return;
    }
    map.set(item.lessonKey, nextTime >= existingTime ? item : existing);
  };
  secondary.forEach(upsert);
  primary.forEach(upsert);
  return Array.from(map.values()).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
}

export function loadLocalActivityProgress(scope: string): Record<string, ActivityProgressRecord> {
  const key = `${ACTIVITY_PROGRESS_PREFIX}${normalizeProgressScope(scope)}`;
  const parsed = safeStorageGet<Record<string, ActivityProgressRecord>>(key, {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function saveLocalActivityProgress(
  scope: string,
  map: Record<string, ActivityProgressRecord>,
): void {
  const key = `${ACTIVITY_PROGRESS_PREFIX}${normalizeProgressScope(scope)}`;
  safeStorageSet(key, map);
}

export function mergeActivityProgressRecord(
  existing: ActivityProgressRecord | undefined,
  incoming: ActivityProgressRecord,
): ActivityProgressRecord {
  if (!existing) {
    return {
      ...incoming,
      completedCount: Math.max(0, Math.round(incoming.completedCount || 0)),
      totalCount: Math.max(0, Math.round(incoming.totalCount || 0)),
      bestScore: Math.max(0, Math.min(100, Math.round(incoming.bestScore || 0))),
      lastIndex: Math.max(0, Math.round(incoming.lastIndex || 0)),
      updatedAtMs: incoming.updatedAtMs || Date.now(),
    };
  }
  const status: ProgressStatus =
    existing.status === 'completed' || incoming.status === 'completed'
      ? 'completed'
      : 'in_progress';
  return {
    itemId: existing.itemId,
    itemType: existing.itemType,
    status,
    completedCount: Math.max(existing.completedCount || 0, Math.max(0, Math.round(incoming.completedCount || 0))),
    totalCount: Math.max(existing.totalCount || 0, Math.max(0, Math.round(incoming.totalCount || 0))),
    bestScore: Math.max(
      existing.bestScore || 0,
      Math.max(0, Math.min(100, Math.round(incoming.bestScore || 0))),
    ),
    lastStage: (incoming.lastStage || existing.lastStage || '').slice(0, 40),
    lastIndex: Math.max(0, Math.round(incoming.lastIndex ?? existing.lastIndex ?? 0)),
    updatedAtMs: Math.max(incoming.updatedAtMs || 0, Date.now()),
  };
}

export function mergeActivityProgressMaps(
  primary: Record<string, ActivityProgressRecord>,
  secondary: Record<string, ActivityProgressRecord>,
): Record<string, ActivityProgressRecord> {
  const next: Record<string, ActivityProgressRecord> = { ...secondary };
  Object.entries(primary).forEach(([key, val]) => {
    next[key] = mergeActivityProgressRecord(next[key], val);
  });
  return next;
}

export function loadPracticeDraft<T>(scope: string, itemKey: string): T | null {
  const storageKey = `${DRAFT_PREFIX}${normalizeProgressScope(scope)}_${itemKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120)}`;
  return safeStorageGet<T | null>(storageKey, null);
}

export function savePracticeDraft<T>(scope: string, itemKey: string, draft: T): void {
  const storageKey = `${DRAFT_PREFIX}${normalizeProgressScope(scope)}_${itemKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120)}`;
  safeStorageSet(storageKey, draft);
}

export function clearPracticeDraft(scope: string, itemKey: string): void {
  const storageKey = `${DRAFT_PREFIX}${normalizeProgressScope(scope)}_${itemKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120)}`;
  safeStorageRemove(storageKey);
}
