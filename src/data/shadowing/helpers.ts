import { CefrLevel, MediaSubtitleLine, ShadowingLessonData } from '../../types';
import { CATEGORY_IMAGES, CategoryIdKey } from '../mediaImages';

export type RawShadowTuple = [en: string, vi: string, ipa: string];

export function makeShadowLesson(
  id: string,
  categoryId: CategoryIdKey,
  categoryTitleVi: string,
  level: CefrLevel,
  title: string,
  descriptionVi: string,
  rawLines: RawShadowTuple[],
): ShadowingLessonData {
  let cursor = 0;
  const lines: MediaSubtitleLine[] = rawLines.map(([en, vi, ipa]) => {
    const words = en.trim().split(/\s+/).length;
    const duration = Math.max(4, Math.min(9, Math.round(words * 0.45) + 2));
    const startSec = cursor;
    const endSec = cursor + duration;
    cursor = endSec;
    return { startSec, endSec, en, vi, ipa };
  });

  return {
    id,
    title,
    categoryId,
    categoryTitleVi,
    descriptionVi,
    imageUrl: CATEGORY_IMAGES[categoryId],
    sourceType: 'custom',
    sourceUrl: '',
    embedId: '',
    level,
    lines,
  };
}
