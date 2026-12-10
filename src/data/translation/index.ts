import { CefrLevel, TranslationExerciseItem } from '../../types';
import { TRANSLATION_A1 } from './a1';
import { TRANSLATION_A2 } from './a2';
import { TRANSLATION_B1 } from './b1';
import { TRANSLATION_B2 } from './b2';
import { TRANSLATION_C1 } from './c1';
import { TRANSLATION_QUESTION_PROMPTS } from './questionPrompts';

export { TRANSLATION_A1, TRANSLATION_A2, TRANSLATION_B1, TRANSLATION_B2, TRANSLATION_C1 };

export const ALL_TRANSLATION_EXERCISES: TranslationExerciseItem[] = [
  ...TRANSLATION_A1,
  ...TRANSLATION_A2,
  ...TRANSLATION_B1,
  ...TRANSLATION_B2,
  ...TRANSLATION_C1,
].map((item) => ({
  ...item,
  ...(TRANSLATION_QUESTION_PROMPTS[item.id] ?? {}),
}));

export const TRANSLATION_LEVEL_TARGET_COUNTS: Record<CefrLevel, number> = {
  A1: 160,
  A2: 160,
  B1: 160,
  B2: 160,
  C1: 160,
};
