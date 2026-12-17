import {
  CefrLevel,
  CurriculumTopic,
  LessonExpressionItem,
  LessonQuizQuestion,
  LessonVocabularyItem,
  ShadowingLine,
  StructuredLessonData,
} from '../../types';

export interface LevelLessonSeed {
  introVi: string;
  objectivesVi?: string[];
  userRole: string;
  aiRole: string;
  openingAiLine: string;
  openingAiLineVi: string;
  vocabulary: LessonVocabularyItem[];
  expressions: LessonExpressionItem[];
  dialogue: ShadowingLine[];
  quiz?: LessonQuizQuestion[];
}

export type TopicLevelsMap = Record<CefrLevel, LevelLessonSeed>;

export const CEFR_STANDARDS: Record<
  CefrLevel,
  { vocabCount: number; exprCount: number; dialogueLines: number; quizCount: number; labelVi: string }
> = {
  A1: { vocabCount: 6, exprCount: 5, dialogueLines: 10, quizCount: 5, labelVi: 'CEFR A1 (Cơ bản — Câu ngắn, rõ ý)' },
  A2: { vocabCount: 6, exprCount: 5, dialogueLines: 14, quizCount: 5, labelVi: 'CEFR A2 (Sơ trung cấp — Giao tiếp thiết yếu)' },
  B1: { vocabCount: 7, exprCount: 6, dialogueLines: 16, quizCount: 5, labelVi: 'CEFR B1 (Trung cấp — Xử lý tình huống linh hoạt)' },
  B2: { vocabCount: 8, exprCount: 6, dialogueLines: 18, quizCount: 6, labelVi: 'CEFR B2 (Trung cao cấp — Diễn đạt chi tiết, sắc thái)' },
  C1: { vocabCount: 8, exprCount: 7, dialogueLines: 20, quizCount: 6, labelVi: 'CEFR C1 (Cao cấp — Chuyên nghiệp, tinh tế, thuyết phục)' },
};

export const v = (
  word: string,
  ipa: string,
  partOfSpeech: string,
  meaningVi: string,
  exampleEn: string,
  exampleVi: string,
): LessonVocabularyItem => ({
  word,
  ipa,
  partOfSpeech,
  meaningVi,
  exampleEn,
  exampleVi,
});

export const e = (
  phrase: string,
  meaningVi: string,
  usageNoteVi: string,
  exampleEn: string,
): LessonExpressionItem => ({
  phrase,
  meaningVi,
  usageNoteVi,
  exampleEn,
});

export const d = (
  speaker: string,
  en: string,
  vi: string,
  ipa: string,
  focusPhoneme: string,
): ShadowingLine => ({
  speaker,
  en,
  vi,
  ipa,
  focusPhoneme,
});

export const q = (
  questionVi: string,
  questionEn: string,
  choices: [string, string, string],
  correctIndex: 0 | 1 | 2,
  explanationVi: string,
): LessonQuizQuestion => ({
  questionVi,
  questionEn,
  choices,
  correctIndex,
  explanationVi,
});

export function buildQuizForSeed(
  topic: CurriculumTopic,
  level: CefrLevel,
  seed: LevelLessonSeed,
): LessonQuizQuestion[] {
  const targetQuizCount = CEFR_STANDARDS[level].quizCount;
  if (seed.quiz && seed.quiz.length >= targetQuizCount) {
    return seed.quiz.slice(0, targetQuizCount);
  }

  const questions: LessonQuizQuestion[] = [...(seed.quiz || [])];
  const { vocabulary, expressions, dialogue } = seed;

  const fallbackMeanings = [
    'thông báo khẩn cấp nội bộ',
    'báo cáo tài chính cuối năm',
    'lịch trình bảo trì định kỳ',
    'biên bản họp phòng ban',
  ];

  // Question type 1: Vocab -> Vietnamese meaning
  for (let i = 0; i < vocabulary.length && questions.length < targetQuizCount - 2; i += 2) {
    const target = vocabulary[i];
    const distractors = vocabulary
      .filter((_, idx) => idx !== i)
      .map((item) => item.meaningVi)
      .filter((m) => m && m !== target.meaningVi);
    const wrongs = [...distractors, ...fallbackMeanings].slice(0, 2);
    const correctIndex = (i + questions.length) % 3;
    const choices = [...wrongs];
    choices.splice(correctIndex, 0, target.meaningVi);
    questions.push({
      questionVi: `[${level}] Trong chủ đề "${topic.titleVi}", từ/cụm "${target.word}" (${target.ipa}) có nghĩa là gì?`,
      questionEn: `Choose the accurate meaning of "${target.word}":`,
      choices,
      correctIndex,
      explanationVi: `"${target.word}" (${target.partOfSpeech}) nghĩa là "${target.meaningVi}". Ví dụ: "${target.exampleEn}"`,
    });
  }

  // Question type 2: Expression matching
  const fallbackPhrases = [
    'Let me circle back next quarter',
    'Could you double-check the receipt?',
    'No worries at all, take your time',
  ];
  for (let i = 0; i < expressions.length && questions.length < targetQuizCount - 1; i += 1) {
    const target = expressions[i];
    const distractors = expressions
      .filter((_, idx) => idx !== i)
      .map((item) => item.phrase)
      .filter((p) => p && p !== target.phrase);
    const wrongs = [...distractors, ...fallbackPhrases].slice(0, 2);
    const correctIndex = (i + 1) % 3;
    const choices = [...wrongs];
    choices.splice(correctIndex, 0, target.phrase);
    questions.push({
      questionVi: `[${level}] Cụm câu nào phù hợp nhất để diễn đạt ý: "${target.meaningVi}"?`,
      questionEn: `Which natural expression matches "${target.meaningVi}"?`,
      choices,
      correctIndex,
      explanationVi: `"${target.phrase}" nghĩa là "${target.meaningVi}". ${target.usageNoteVi}`,
    });
  }

  // Question type 3: Dialogue comprehension / natural response
  if (questions.length < targetQuizCount && dialogue.length >= 4) {
    const targetLine = dialogue[Math.min(dialogue.length - 2, Math.floor(dialogue.length / 2))];
    const alt1 = dialogue[0]?.en !== targetLine.en ? dialogue[0].en : 'That sounds completely unrelated to our plan.';
    const alt2 =
      dialogue[dialogue.length - 1]?.en !== targetLine.en
        ? dialogue[dialogue.length - 1].en
        : 'Sorry, I am in the wrong building right now.';
    const correctIndex = 1;
    const choices = [alt1, targetLine.en, alt2];
    questions.push({
      questionVi: `[${level}] Trong hội thoại mẫu, câu tiếng Anh nào diễn đạt đúng ý: "${targetLine.vi}"?`,
      questionEn: 'Select the dialogue sentence matching the Vietnamese meaning:',
      choices,
      correctIndex,
      explanationVi: `Câu chuẩn trong hội thoại (${targetLine.speaker}): "${targetLine.en}"`,
    });
  }

  // Question type 4 (if still < targetQuizCount, e.g. B2/C1 with 6 questions): Vocab example fill / usage
  for (let i = 1; i < vocabulary.length && questions.length < targetQuizCount; i += 2) {
    const target = vocabulary[i];
    const distractors = vocabulary
      .filter((_, idx) => idx !== i)
      .map((item) => item.word)
      .filter((w) => w && w !== target.word);
    const wrongs = [...distractors, 'schedule', 'receipt'].slice(0, 2);
    const correctIndex = (questions.length + 2) % 3;
    const choices = [...wrongs];
    choices.splice(correctIndex, 0, target.word);
    questions.push({
      questionVi: `[${level}] Từ tiếng Anh nào mang nghĩa "${target.meaningVi}" trong ngữ cảnh "${topic.titleVi}"?`,
      questionEn: `Choose the English word meaning "${target.meaningVi}":`,
      choices,
      correctIndex,
      explanationVi: `Đáp án đúng là "${target.word}" ${target.ipa}: ${target.exampleEn} (${target.exampleVi}).`,
    });
  }

  return questions.slice(0, targetQuizCount);
}

export function materializeStructuredLesson(
  topic: CurriculumTopic,
  level: CefrLevel,
  seed: LevelLessonSeed,
): StructuredLessonData {
  const std = CEFR_STANDARDS[level];
  return {
    lessonKey: `${topic.id}_${level}`,
    categoryId: topic.categoryId,
    topicId: topic.id,
    titleEn: topic.titleEn,
    titleVi: topic.titleVi,
    level,
    introVi: seed.introVi,
    objectivesVi: seed.objectivesVi || [
      `Làm chủ ${seed.vocabulary.length} từ vựng chuẩn ${std.labelVi} cho chủ đề "${topic.titleVi}"`,
      `Vận dụng thành thạo ${seed.expressions.length} cụm diễn đạt tự nhiên trong ngữ cảnh thực tế`,
      `Thực hành hội thoại ${seed.dialogue.length} câu, kiểm tra Quiz và nhập vai AI hai chặng`,
    ],
    vocabulary: seed.vocabulary,
    expressions: seed.expressions,
    dialogue: seed.dialogue,
    userRole: seed.userRole,
    aiRole: seed.aiRole,
    openingAiLine: seed.openingAiLine,
    openingAiLineVi: seed.openingAiLineVi,
    quiz: buildQuizForSeed(topic, level, seed),
  };
}
