export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type NavTab = 'home' | 'learning' | 'vocab' | 'scenarios' | 'translation' | 'media' | 'reflex' | 'community';

export type LanguageMode = 'bilingual' | 'english_only';

export type VoiceAccent = 'US' | 'UK';

export type VoiceGender = 'female' | 'male';

export interface ChunkItem {
  phrase: string;
  meaningVi: string;
  usageNoteVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface DailyChunkData {
  id?: string;
  dateKey: string;
  topic: string;
  level: CefrLevel;
  sentenceEn: string;
  sentenceVi: string;
  ipa: string;
  contextNoteVi: string;
  pronunciationTipVi: string;
  chunks: ChunkItem[];
  memorized: boolean;
  bestScore: number;
}

export interface ShadowingLine {
  speaker: string;
  en: string;
  vi: string;
  ipa: string;
  focusPhoneme: string;
}

export interface ScenarioStudyVocab {
  word: string;
  ipa: string;
  partOfSpeech?: string;
  meaningVi: string;
  exampleEn?: string;
}

export interface ScenarioStudyPhrase {
  phrase: string;
  meaningVi: string;
  usageNoteVi?: string;
  exampleEn?: string;
}

export interface ScenarioItem {
  id: string;
  title: string;
  titleVi: string;
  category: string;
  level: CefrLevel;
  descriptionVi: string;
  imageUrl?: string;
  channelSource?: string;
  youtubeVideoId?: string;
  userRole: string;
  aiRole: string;
  openingAiLine: string;
  openingAiLineVi: string;
  shadowingLines: ShadowingLine[];
  studyVocabulary?: ScenarioStudyVocab[];
  studyPhrases?: ScenarioStudyPhrase[];
  isCustom?: boolean;
}

export interface PhonemeEvaluation {
  symbol: string;
  status: 'correct' | 'wrong' | 'missing';
}

export interface PronunciationWord {
  word: string;
  status: 'good' | 'wrong' | 'missing' | 'needs_work' | string;
  ipa: string;
  spokenIpa?: string;
  tipVi: string;
  phonemes?: PhonemeEvaluation[];
}

export interface PronunciationFeedback {
  score: number;
  ipaAccuracyPercent: number;
  fluencyScore: number;
  intonationScore: number;
  heardText: string;
  summaryVi: string;
  phoneticFixesVi: string;
  words: PronunciationWord[];
}

export interface RoleplayTurn {
  speaker: 'user' | 'ai';
  roleName: string;
  text: string;
  translationVi?: string;
  ipa?: string;
  focusPhoneme?: string;
  turnScore?: number;
  coachingVi?: string;
  betterAlternativeEn?: string;
  phase?: 'dialogue_qa' | 'free_roleplay';
  voiceStyle?: string;
}

export interface RoleplayMistake {
  userSentence: string;
  correctionEn: string;
  explanationVi: string;
  category: 'pronunciation' | 'grammar' | 'vocabulary';
}

export interface RoleplayRubric {
  overallScore: number;
  pronunciation: number;
  fluency: number;
  vocabulary: number;
  grammar: number;
  summaryVi: string;
  strengthsVi: string[];
  improvementsVi: string[];
  nextGoalVi: string;
  mistakes?: RoleplayMistake[];
}

export interface PracticeSessionRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  level: CefrLevel;
  mode: 'roleplay' | 'shadowing' | 'topic_qa';
  turns: RoleplayTurn[];
  overallScore: number;
  pronunciationScore: number;
  fluencyScore: number;
  vocabularyScore: number;
  grammarScore: number;
  summaryVi: string;
  createdAtMs: number;
}

export interface ListeningItem {
  spokenEn: string;
  promptEn?: string;
  promptVi: string;
  choicesEn?: string[];
  choices: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface QaPrompt {
  questionEn: string;
  questionVi: string;
  targetChunks: string[];
}

export interface SentenceTask {
  situationVi: string;
  targetChunks: string[];
  grammarFocusVi: string;
  sampleEn: string;
}

export interface ReflexTopicData {
  id: string;
  topicKey: string;
  categoryId?: string;
  categoryTitleVi?: string;
  imageUrl?: string;
  title: string;
  titleVi: string;
  contextVi: string;
  level: CefrLevel;
  isAiGenerated: boolean;
  sessionsCompleted: number; // 0..3
  nextReviewDate: string; // YYYY-MM-DD
  lastStudiedDate: string;
  listeningItems: ListeningItem[];
  qaPrompts: QaPrompt[];
  sentenceTasks: SentenceTask[];
}

export interface MediaSubtitleLine {
  startSec: number;
  endSec: number;
  en: string;
  vi: string;
  ipa: string;
}

export interface ShadowingLessonData {
  id: string;
  title: string;
  categoryId?: string;
  categoryTitleVi?: string;
  descriptionVi?: string;
  imageUrl?: string;
  channelName?: string;
  channelHandle?: string;
  channelUrl?: string;
  sourceType: 'youtube' | 'spotify' | 'custom';
  sourceUrl: string;
  embedId: string;
  level: CefrLevel;
  lines: MediaSubtitleLine[];
  fullSynced?: boolean;
  syncedAtMs?: number;
}

export interface DictionaryResult {
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  nuanceVi: string;
  collocations: string[];
  exampleEn: string;
  exampleVi: string;
}

export interface SavedWordRecord {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface UserProfileData {
  uid: string;
  displayName: string;
  xp: number;
  streak: number;
  lastPracticeDate: string;
  dailyGoalMinutes: number;
  reminderEnabled: boolean;
  reminderTime: string;
  learningGoal?: string;
  estimatedLevel?: CefrLevel;
  onboardingCompleted?: boolean;
  preferredCategories?: string[];
}

export interface LeaderboardEntryData {
  uid: string;
  displayName: string;
  avatarInitials: string;
  xp: number;
  streak: number;
  avgScore: number;
  scenariosCompleted: number;
}

// Flow 1 & Flow 2 Types (8 Categories, 50 Topics, Structured Lesson Journey, Mistake Review)
export interface CurriculumTopic {
  id: string;
  categoryId: string;
  titleEn: string;
  titleVi: string;
  defaultLevel: CefrLevel;
  summaryVi: string;
}

export interface CurriculumCategory {
  id: string;
  number: number;
  titleEn: string;
  titleVi: string;
  descriptionVi: string;
  imageUrl?: string;
  topics: CurriculumTopic[];
}

export interface LessonVocabularyItem {
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface LessonExpressionItem {
  phrase: string;
  meaningVi: string;
  usageNoteVi: string;
  exampleEn: string;
}

export interface LessonQuizQuestion {
  questionVi: string;
  questionEn: string;
  choices: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface StructuredLessonData {
  lessonKey: string;
  categoryId: string;
  topicId: string;
  titleEn: string;
  titleVi: string;
  level: CefrLevel;
  introVi: string;
  objectivesVi: string[];
  vocabulary: LessonVocabularyItem[];
  expressions: LessonExpressionItem[];
  dialogue: ShadowingLine[];
  userRole: string;
  aiRole: string;
  openingAiLine: string;
  openingAiLineVi: string;
  quiz: LessonQuizQuestion[];
}

export interface MistakeReviewRecord {
  id: string;
  sourceTitle: string;
  userSentence: string;
  correctionEn: string;
  explanationVi: string;
  category: 'pronunciation' | 'grammar' | 'vocabulary' | 'quiz';
  reviewed: boolean;
  createdAtMs: number;
}

export type ProgressStatus = 'in_progress' | 'completed';

export interface LessonProgressRecord {
  lessonKey: string;
  categoryId: string;
  topicTitle: string;
  level: CefrLevel;
  quizScore: number;
  speakingScore: number;
  roleplayScore: number;
  status?: ProgressStatus;
  currentStep?: string;
  completedSteps?: number;
  updatedAtMs?: number;
}

export type ActivityItemType = 'scenario' | 'media' | 'reflex' | 'lesson';

export interface ActivityProgressRecord {
  itemId: string;
  itemType: ActivityItemType;
  status: ProgressStatus;
  completedCount: number;
  totalCount: number;
  bestScore: number;
  lastStage: string;
  lastIndex: number;
  updatedAtMs?: number;
}

export interface PlacementQuestion {
  id: string;
  section: 'grammar_vocab' | 'reading_listening';
  listenText?: string;
  readingPassage?: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  levelWeight: CefrLevel;
}

export type TranslationPracticeMode = 'vi_to_en' | 'en_to_vi' | 'sentence_build';

export interface TranslationKeywordHint {
  word: string;
  meaningVi: string;
}

export interface TranslationExerciseItem {
  id: string;
  level: CefrLevel;
  categoryId: string;
  topicTitleVi: string;
  vi: string;
  en: string;
  ipa: string;
  pattern: string;
  patternVi: string;
  keywords: TranslationKeywordHint[];
  alternativeEn: string;
  sourceLabel: string;
  sampleQuestionEn?: string;
  sampleQuestionVi?: string;
  questionPattern?: string;
  questionPatternVi?: string;
  questionCues?: TranslationKeywordHint[];
}

export interface TranslationProgressRecord {
  itemId: string;
  level: CefrLevel;
  categoryId: string;
  mode: TranslationPracticeMode;
  bestScore: number;
  attempts: number;
  lastAnswer: string;
}

export type VocabSourceType = 'TOEIC 600' | 'Thực tế';

export type VocabStudyMode = 'flashcard' | 'quiz_cloze' | 'ai_usage' | 'srs_review';

export type VocabSrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface VocabSrsRecord {
  wordId: string;
  word: string;
  topicId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  correctCount: number;
  wrongCount: number;
  lapseCount: number;
  streak: number;
  lastResult: VocabSrsRating;
  nextReviewDate: string; // YYYY-MM-DD
  lastReviewedDate: string; // YYYY-MM-DD
  updatedAtMs: number;
}

export interface VocabWordItem {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  collocations: string[];
  exampleEn: string;
  exampleVi: string;
  topicId: string;
  topicTitleVi: string;
  subtopicVi: string;
  source: VocabSourceType;
  level: CefrLevel;
}

export interface VocabTopicMeta {
  id: string;
  parentTopicId: string;
  parentTitleVi: string;
  partNumber: 1 | 2;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  source: VocabSourceType;
  categoryStyleId: string;
  defaultLevel: CefrLevel;
}

export interface VocabAiQuestion {
  targetWord: string;
  questionEn: string;
  questionVi: string;
  usageHintVi: string;
  starterPhrases: string[];
}

export interface VocabLevelSample {
  level: CefrLevel;
  answerEn: string;
  answerVi: string;
  focusNoteVi: string;
}

export interface VocabAiEvaluation {
  userAnswerText: string;
  score: number;
  usedTargetWord: boolean;
  feedbackVi: string;
  correctedEn: string;
  levelSamples: VocabLevelSample[];
}

