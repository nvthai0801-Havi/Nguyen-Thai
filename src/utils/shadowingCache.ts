import { ShadowingLessonData } from '../types';

const SYNCED_SHADOWING_CACHE_KEY = 'suaspeak_synced_shadowing_v1';
const MAX_CACHED_LESSONS = 40;

export function loadSyncedShadowingCache(): ShadowingLessonData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SYNCED_SHADOWING_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ShadowingLessonData =>
        Boolean(item && typeof item === 'object' && typeof item.id === 'string' && Array.isArray(item.lines)),
    );
  } catch {
    return [];
  }
}

function persistSyncedShadowingCache(lessons: ShadowingLessonData[]): void {
  if (typeof window === 'undefined') return;
  let trimmed = lessons.slice(0, MAX_CACHED_LESSONS);
  while (trimmed.length > 0) {
    try {
      localStorage.setItem(SYNCED_SHADOWING_CACHE_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      // Drop oldest entry if localStorage quota is tight
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
  }
}

export function saveSyncedLessonToCache(lesson: ShadowingLessonData): ShadowingLessonData[] {
  const existing = loadSyncedShadowingCache();
  const normalized: ShadowingLessonData = {
    ...lesson,
    fullSynced: lesson.fullSynced ?? true,
    syncedAtMs: lesson.syncedAtMs ?? Date.now(),
  };

  const filtered = existing.filter((item) => {
    if (item.id === normalized.id) return false;
    if (
      normalized.sourceType === 'youtube' &&
      normalized.embedId &&
      item.sourceType === 'youtube' &&
      item.embedId === normalized.embedId
    ) {
      return false;
    }
    return true;
  });

  const next = [normalized, ...filtered]
    .sort((a, b) => (b.syncedAtMs || 0) - (a.syncedAtMs || 0))
    .slice(0, MAX_CACHED_LESSONS);

  persistSyncedShadowingCache(next);
  return next;
}

export function findCachedShadowingLesson(
  lessonId?: string,
  embedId?: string,
): ShadowingLessonData | null {
  const cached = loadSyncedShadowingCache();
  if (cached.length === 0) return null;

  if (lessonId) {
    const byId = cached.find((c) => c.id === lessonId);
    if (byId) return byId;
  }
  if (embedId) {
    const byEmbed = cached.find((c) => c.sourceType === 'youtube' && c.embedId === embedId);
    if (byEmbed) return byEmbed;
  }
  return null;
}

function pickRicherLesson(
  base: ShadowingLessonData,
  override: ShadowingLessonData,
): ShadowingLessonData {
  const overrideHasMoreLines = (override.lines?.length || 0) > (base.lines?.length || 0);
  const overrideIsFull = Boolean(override.fullSynced);
  const baseIsFull = Boolean(base.fullSynced);

  const useOverrideLines =
    overrideIsFull && !baseIsFull
      ? (override.lines?.length || 0) > 0
      : overrideHasMoreLines || (!base.lines?.length && (override.lines?.length || 0) > 0);

  return {
    ...base,
    ...override,
    id: base.id || override.id,
    title: override.title || base.title,
    categoryId: base.categoryId || override.categoryId,
    categoryTitleVi: base.categoryTitleVi || override.categoryTitleVi,
    descriptionVi: base.descriptionVi || override.descriptionVi,
    imageUrl: base.imageUrl || override.imageUrl,
    channelName: base.channelName || override.channelName,
    channelHandle: base.channelHandle || override.channelHandle,
    channelUrl: base.channelUrl || override.channelUrl,
    lines: useOverrideLines ? override.lines : base.lines,
    fullSynced: Boolean(base.fullSynced || override.fullSynced),
    syncedAtMs: Math.max(base.syncedAtMs || 0, override.syncedAtMs || 0) || undefined,
  };
}

export function mergeShadowingLessons(
  presets: ShadowingLessonData[],
  savedList: ShadowingLessonData[],
): ShadowingLessonData[] {
  const usedSavedKeys = new Set<number>();

  const mergedPresets = presets.map((preset) => {
    let bestMatchIdx = -1;
    for (let i = 0; i < savedList.length; i += 1) {
      const candidate = savedList[i];
      const matchesId = candidate.id === preset.id;
      const matchesEmbed =
        Boolean(preset.embedId) &&
        preset.sourceType === 'youtube' &&
        candidate.sourceType === 'youtube' &&
        candidate.embedId === preset.embedId;
      if (matchesId || matchesEmbed) {
        if (bestMatchIdx === -1) {
          bestMatchIdx = i;
        } else {
          const prev = savedList[bestMatchIdx];
          if ((candidate.lines?.length || 0) > (prev.lines?.length || 0)) {
            bestMatchIdx = i;
          }
        }
        usedSavedKeys.add(i);
      }
    }
    if (bestMatchIdx >= 0) {
      return pickRicherLesson(preset, savedList[bestMatchIdx]);
    }
    return preset;
  });

  const customMap = new Map<string, ShadowingLessonData>();
  savedList.forEach((item, idx) => {
    if (usedSavedKeys.has(idx)) return;
    const dedupeKey =
      item.sourceType === 'youtube' && item.embedId ? `yt:${item.embedId}` : `id:${item.id}`;
    const existing = customMap.get(dedupeKey);
    customMap.set(dedupeKey, existing ? pickRicherLesson(existing, item) : item);
  });

  return [...Array.from(customMap.values()), ...mergedPresets];
}
