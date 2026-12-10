import { VocabWordItem } from '../../types';
import { VOCAB_TOPICS } from './helpers';
import { PRACTICAL_VOCAB_WORDS } from './practical';
import { TOEIC_UNIT_1_WORDS, TOEIC_UNIT_2_WORDS } from './toeic1';
import { TOEIC_UNIT_3_WORDS, TOEIC_UNIT_4_WORDS } from './toeic2';
import { TOEIC_UNIT_5_WORDS, TOEIC_UNIT_6_WORDS } from './toeic3';
import { TOEIC_UNIT_7_WORDS, TOEIC_UNIT_8_WORDS } from './toeic4';
import { TOEIC_UNIT_9_WORDS, TOEIC_UNIT_10_WORDS } from './toeic5';

export { VOCAB_TOPICS };

export const TOEIC_VOCAB_WORDS: VocabWordItem[] = [
  ...TOEIC_UNIT_1_WORDS,
  ...TOEIC_UNIT_2_WORDS,
  ...TOEIC_UNIT_3_WORDS,
  ...TOEIC_UNIT_4_WORDS,
  ...TOEIC_UNIT_5_WORDS,
  ...TOEIC_UNIT_6_WORDS,
  ...TOEIC_UNIT_7_WORDS,
  ...TOEIC_UNIT_8_WORDS,
  ...TOEIC_UNIT_9_WORDS,
  ...TOEIC_UNIT_10_WORDS,
];

export { PRACTICAL_VOCAB_WORDS };

export const ALL_VOCAB_WORDS: VocabWordItem[] = [
  ...TOEIC_VOCAB_WORDS,
  ...PRACTICAL_VOCAB_WORDS,
];
