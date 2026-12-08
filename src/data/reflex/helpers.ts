import { CefrLevel, ListeningItem, QaPrompt, ReflexTopicData, SentenceTask } from '../../types';
import { getLocalDateKey } from '../../utils/audio';
import { CATEGORY_IMAGES, CategoryIdKey } from '../mediaImages';

export interface ReflexPackInput {
  id: string;
  categoryId: CategoryIdKey;
  level: CefrLevel;
  title: string;
  titleVi: string;
  contextVi: string;
  listeningItems: ListeningItem[];
  qaPrompts: QaPrompt[];
  sentenceTasks: SentenceTask[];
}

export function makeReflexTopic(input: ReflexPackInput): ReflexTopicData {
  return {
    id: input.id,
    topicKey: input.id,
    categoryId: input.categoryId,
    imageUrl: CATEGORY_IMAGES[input.categoryId],
    title: input.title,
    titleVi: input.titleVi,
    contextVi: input.contextVi,
    level: input.level,
    isAiGenerated: false,
    sessionsCompleted: 0,
    nextReviewDate: getLocalDateKey(),
    lastStudiedDate: '',
    listeningItems: input.listeningItems,
    qaPrompts: input.qaPrompts,
    sentenceTasks: input.sentenceTasks,
  };
}
