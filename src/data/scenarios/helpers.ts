import { ShadowingLine } from '../../types';

export function l(
  speaker: string,
  en: string,
  vi: string,
  ipa: string,
  focusPhoneme: string,
): ShadowingLine {
  return { speaker, en, vi, ipa, focusPhoneme };
}
