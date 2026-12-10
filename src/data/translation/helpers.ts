import { CefrLevel, TranslationExerciseItem, TranslationKeywordHint } from '../../types';

export type KwPair = [string, string];

export type CompactTranslationRow = [
  id: string,
  categoryId: string,
  topicTitleVi: string,
  vi: string,
  en: string,
  ipa: string,
  pattern: string,
  patternVi: string,
  keywords: KwPair[],
  alternativeEn: string,
  sourceLabel: string,
  sampleQuestionEn: string,
  sampleQuestionVi: string,
  questionPattern: string,
  questionPatternVi: string,
  questionCues: KwPair[],
];

const toKeywords = (pairs: KwPair[]): TranslationKeywordHint[] =>
  pairs.map(([word, meaningVi]) => ({ word, meaningVi }));

export function buildLevelExercises(
  level: CefrLevel,
  rows: CompactTranslationRow[],
): TranslationExerciseItem[] {
  return rows.map(
    ([
      id,
      categoryId,
      topicTitleVi,
      vi,
      en,
      ipa,
      pattern,
      patternVi,
      keywords,
      alternativeEn,
      sourceLabel,
      sampleQuestionEn,
      sampleQuestionVi,
      questionPattern,
      questionPatternVi,
      questionCues,
    ]) => ({
      id,
      level,
      categoryId,
      topicTitleVi,
      vi,
      en,
      ipa,
      pattern,
      patternVi,
      keywords: toKeywords(keywords),
      alternativeEn,
      sourceLabel,
      sampleQuestionEn,
      sampleQuestionVi,
      questionPattern,
      questionPatternVi,
      questionCues: toKeywords(questionCues),
    }),
  );
}
