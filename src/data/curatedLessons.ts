import {
  CefrLevel,
  CurriculumTopic,
  LessonExpressionItem,
  LessonQuizQuestion,
  LessonVocabularyItem,
  ScenarioItem,
  StructuredLessonData,
} from '../types';
import { CURATED_STRUCTURED_LESSONS } from './curriculum';
import { ALL_STANDARD_TOPIC_LESSONS, materializeStructuredLesson } from './lessons';
import { PRESET_SCENARIOS } from './presets';

const TOPIC_TO_SCENARIO_ID: Record<string, string> = {
  // 1. Daily Life
  'dl-greetings': 'a1-self-intro',
  'dl-family': 'a1-family-hobbies',
  'dl-routines': 'a1-daily-routine',
  'dl-time-weather': 'a1-weather-time',
  'dl-weekend': 'a2-weekend-plans',
  'dl-hangout': 'yt-bbc-tea-talk',

  // 2. Food & Shopping
  'fs-order-food': 'yt-des-restaurant',
  'fs-book-table': 'a2-book-table',
  'fs-pay-bill': 'a1-restaurant-bill',
  'fs-clothes': 'a2-shopping-exchange',
  'fs-bargain': 'b1-bargaining-returns',
  'fs-returns': 'yt-des-clothing-store',

  // 3. Travel
  'tr-airport': 'b1-airport-checkin',
  'tr-hotel': 'a2-hotel-checkin',
  'tr-directions': 'a1-directions',
  'tr-rent-car': 'b1-renting-car',
  'tr-lost-luggage': 'b1-lost-luggage',
  'tr-trouble': 'b2-travel-rebooking',

  // 4. Workplace
  'wp-colleagues': 'a2-colleague-chat',
  'wp-report': 'b1-workplace-standup',
  'wp-progress': 'b2-project-risk-delay',
  'wp-help-explain': 'b1-asking-help-work',
  'wp-meetings': 'b2-presentation-qa',
  'wp-email': 'b2-email-follow-up-call',
  'wp-opinion': 'b2-polite-disagreement',

  // 5. Technical English
  'te-machines': 'b2-technical-breakdown',
  'te-production': 'b1-safety-maintenance',
  'te-defects': 'b2-supplier-claim',
  'te-breakdown': 'b2-technical-breakdown',
  'te-specs': 'b2-technical-specs',
  'te-safety': 'b1-safety-maintenance',
  'te-suppliers': 'c1-supplier-contract',

  // 6. Career
  'ca-interview': 'b1-job-interview',
  'ca-experience': 'yt-des-job-interview',
  'ca-salary': 'b2-salary-negotiation',
  'ca-presentation': 'b2-presentation-qa',
  'ca-conflict': 'c1-conflict-resolution',
  'ca-boss': 'c1-executive-feedback',

  // 7. Health & Services
  'hs-appointment': 'a2-doctor-appointment',
  'hs-symptoms': 'b1-describing-symptoms',
  'hs-pharmacy': 'a1-pharmacy-basic',
  'hs-service-info': 'a2-gym-membership',
  'hs-phone-support': 'b1-phone-support',
  'hs-emergency': 'b2-medical-consultation',

  // 8. Social Communication
  'sc-small-talk': 'yt-vanessa-work-smalltalk',
  'sc-storytelling': 'yt-eep-comfort-zone-dialogue',
  'sc-agree-disagree': 'b2-polite-disagreement',
  'sc-compliments': 'a2-compliment-thanks',
  'sc-apology': 'yt-lucy-polite-softeners',
  'sc-emotions': 'yt-brian-package-neighbor',
};

function buildQuizFromStudyData(
  topic: CurriculumTopic,
  vocab: LessonVocabularyItem[],
  expressions: LessonExpressionItem[],
): LessonQuizQuestion[] {
  const questions: LessonQuizQuestion[] = [];

  for (let i = 0; i < Math.min(3, vocab.length); i += 1) {
    const target = vocab[i];
    const distractors = vocab
      .filter((_, idx) => idx !== i)
      .map((v) => v.meaningVi)
      .filter((m) => m && m !== target.meaningVi);
    const fallbackDistractors = ['lịch trình nội bộ', 'hợp đồng dài hạn', 'thiết bị văn phòng'];
    const wrongs = [...distractors, ...fallbackDistractors].slice(0, 2);
    const correctIndex = i % 3;
    const choices = [...wrongs];
    choices.splice(correctIndex, 0, target.meaningVi);

    questions.push({
      questionVi: `Từ/cụm "${target.word}" (${target.ipa || target.partOfSpeech}) trong chủ đề "${topic.titleVi}" có nghĩa là gì?`,
      questionEn: `Choose the accurate meaning of "${target.word}":`,
      choices,
      correctIndex,
      explanationVi: `"${target.word}" nghĩa là "${target.meaningVi}". Ví dụ: ${target.exampleEn}`,
    });
  }

  for (let i = 0; i < Math.min(2, expressions.length); i += 1) {
    const target = expressions[i];
    const distractors = expressions
      .filter((_, idx) => idx !== i)
      .map((e) => e.phrase)
      .filter((p) => p && p !== target.phrase);
    const fallbackPhrases = ['Hold on a second', 'Take it easy', 'Let me know later'];
    const wrongs = [...distractors, ...fallbackPhrases].slice(0, 2);
    const correctIndex = (i + 1) % 3;
    const choices = [...wrongs];
    choices.splice(correctIndex, 0, target.phrase);

    questions.push({
      questionVi: `Cụm diễn đạt nào diễn tả đúng ý: "${target.meaningVi}"?`,
      questionEn: `Select the natural phrase for "${target.meaningVi}":`,
      choices,
      correctIndex,
      explanationVi: `"${target.phrase}" (${target.meaningVi}): ${target.usageNoteVi}`,
    });
  }

  return questions;
}

function scenarioToStructuredLesson(
  topic: CurriculumTopic,
  scenario: ScenarioItem,
  level: CefrLevel,
): StructuredLessonData {
  const studyVocab = scenario.studyVocabulary || [];
  const studyPhrases = scenario.studyPhrases || [];

  const vocabulary: LessonVocabularyItem[] = studyVocab.map((v) => ({
    word: v.word,
    ipa: v.ipa || '',
    partOfSpeech: v.partOfSpeech || 'phrase',
    meaningVi: v.meaningVi,
    exampleEn: v.exampleEn || v.word,
    exampleVi: `Nghĩa chính: ${v.meaningVi}`,
  }));

  const expressions: LessonExpressionItem[] = studyPhrases.map((p) => ({
    phrase: p.phrase,
    meaningVi: p.meaningVi,
    usageNoteVi: p.usageNoteVi || p.meaningVi,
    exampleEn: p.exampleEn || p.phrase,
  }));

  return {
    lessonKey: `${topic.id}_${level}`,
    categoryId: topic.categoryId,
    topicId: topic.id,
    titleEn: topic.titleEn,
    titleVi: topic.titleVi,
    level,
    introVi: `${topic.summaryVi} ${scenario.descriptionVi}`,
    objectivesVi: [
      `Nắm vững ${vocabulary.length} từ vựng cốt lõi cho chủ đề "${topic.titleVi}"`,
      `Áp dụng ${expressions.length} cụm giao tiếp tự nhiên của người bản ngữ`,
      `Luyện nghe – nói hội thoại ${scenario.shadowingLines.length} câu và nhập vai cùng AI`,
    ],
    vocabulary,
    expressions,
    dialogue: scenario.shadowingLines,
    userRole: scenario.userRole,
    aiRole: scenario.aiRole,
    openingAiLine: scenario.openingAiLine,
    openingAiLineVi: scenario.openingAiLineVi,
    quiz: buildQuizFromStudyData(topic, vocabulary, expressions),
  };
}

export function getCuratedStructuredLesson(
  topic: CurriculumTopic,
  requestedLevel: CefrLevel,
): StructuredLessonData | null {
  const handCrafted = CURATED_STRUCTURED_LESSONS[topic.id];
  if (handCrafted && handCrafted.level === requestedLevel) {
    return {
      ...handCrafted,
      lessonKey: `${topic.id}_${requestedLevel}`,
    };
  }

  const levelSeed = ALL_STANDARD_TOPIC_LESSONS[topic.id]?.[requestedLevel];
  if (levelSeed) {
    return materializeStructuredLesson(topic, requestedLevel, levelSeed);
  }

  if (requestedLevel !== topic.defaultLevel) {
    return null;
  }

  const scenarioId = TOPIC_TO_SCENARIO_ID[topic.id];
  const scenario = scenarioId ? PRESET_SCENARIOS.find((s) => s.id === scenarioId) : undefined;
  if (!scenario) return null;

  return scenarioToStructuredLesson(topic, scenario, requestedLevel);
}
