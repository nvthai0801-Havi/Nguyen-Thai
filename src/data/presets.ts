import { DailyChunkData, ReflexTopicData, ScenarioItem, ShadowingLessonData } from '../types';
import { getLocalDateKey } from '../utils/audio';
import { getCategoryImage, HERO_STUDIO_IMAGE } from './mediaImages';
import { CURATED_REFLEX_80 } from './reflexBank';
import { SCENARIOS_A1 } from './scenarios/a1';
import { SCENARIOS_A2 } from './scenarios/a2';
import { SCENARIOS_B1 } from './scenarios/b1';
import { SCENARIOS_B2 } from './scenarios/b2';
import { SCENARIOS_C1 } from './scenarios/c1';
import { SCENARIOS_YOUTUBE_SERIES } from './scenarios/youtubeSeries';
import { SCENARIO_STUDY_GUIDES } from './scenarios/studyGuides';
import { ALL_PRESET_SHADOWING_LESSONS } from './shadowingBank';

import { getCuratedDailyChunk, PRESET_DAILY_TOPICS } from './dailyChunkBank';

export { getCuratedDailyChunk, HERO_STUDIO_IMAGE, PRESET_DAILY_TOPICS };

export const INITIAL_DAILY_CHUNK: DailyChunkData =
  getCuratedDailyChunk('Đi làm (Workplace)', 'B1', getLocalDateKey()) || {
    dateKey: getLocalDateKey(),
    topic: 'Đi làm (Workplace)',
    level: 'B1',
    sentenceEn: "Let's touch base tomorrow morning so we're all on the same page before the client call.",
    sentenceVi: 'Chúng ta hãy trao đổi nhanh vào sáng mai để mọi người nắm chung một thông tin trước cuộc gọi với khách hàng nhé.',
    ipa: '/lɛts tʌtʃ beɪs təˈmɒroʊ ˈmɔːrnɪŋ soʊ wɪr ɔːl ɑːn ðə seɪm peɪdʒ bɪˈfɔːr ðə ˈklaɪənt kɔːl/',
    contextNoteVi: 'Câu cực kỳ phổ biến trong môi trường công sở Mỹ/quốc tế khi bạn muốn hẹn cập nhật nhanh tiến độ với đồng đội.',
    pronunciationTipVi: 'Chú ý âm cuối /tʃ/ trong "touch" và nối âm nhẹ giữa "same page" — tránh nuốt âm /dʒ/ cuối từ "page".',
    chunks: [
      {
        phrase: 'touch base',
        meaningVi: 'liên lạc nhanh, cập nhật tình hình ngắn gọn',
        usageNoteVi: 'Dùng thay cho "talk briefly" trong công việc, nghe tự nhiên và chuyên nghiệp hơn.',
        exampleEn: "I'll touch base with Sarah after lunch.",
        exampleVi: 'Tôi sẽ trao đổi nhanh với Sarah sau bữa trưa.',
      },
      {
        phrase: 'on the same page',
        meaningVi: 'cùng chung hiểu biết, đồng thuận một thông tin',
        usageNoteVi: 'Thường đi với động từ "be" hoặc "get" (get everyone on the same page).',
        exampleEn: 'Let me summarize to make sure we are on the same page.',
        exampleVi: 'Để tôi tóm tắt lại để chắc chắn chúng ta hiểu giống nhau nhé.',
      },
    ],
    memorized: false,
    bestScore: 0,
  };

export const PRESET_SCENARIOS: ScenarioItem[] = [
  ...SCENARIOS_YOUTUBE_SERIES,
  ...SCENARIOS_A1,
  ...SCENARIOS_A2,
  ...SCENARIOS_B1,
  ...SCENARIOS_B2,
  ...SCENARIOS_C1,
].map((sc) => ({
  ...sc,
  imageUrl: sc.imageUrl || getCategoryImage(sc.category),
  studyVocabulary: sc.studyVocabulary || SCENARIO_STUDY_GUIDES[sc.id]?.studyVocabulary,
  studyPhrases: sc.studyPhrases || SCENARIO_STUDY_GUIDES[sc.id]?.studyPhrases,
}));

export const PRESET_REFLEX_TOPICS: ReflexTopicData[] = CURATED_REFLEX_80;

export const PRESET_SHADOWING_LESSONS: ShadowingLessonData[] = ALL_PRESET_SHADOWING_LESSONS;
