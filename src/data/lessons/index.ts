import { CAREER_LESSONS_A } from './careerA';
import { CAREER_LESSONS_B } from './careerB';
import { DAILY_LIFE_LESSONS } from './dailyLife';
import { FOOD_SHOPPING_LESSONS } from './foodShopping';
import { HEALTH_LESSONS_A } from './healthA';
import { HEALTH_LESSONS_B } from './healthB';
import { TopicLevelsMap } from './helpers';
import { SOCIAL_LESSONS_A } from './socialA';
import { SOCIAL_LESSONS_B } from './socialB';
import { TECHNICAL_LESSONS_A } from './technicalA';
import { TECHNICAL_LESSONS_B } from './technicalB';
import { TRAVEL_LESSONS_A } from './travelA';
import { TRAVEL_LESSONS_B } from './travelB';
import { WORKPLACE_LESSONS_A } from './workplaceA';
import { WORKPLACE_LESSONS_B } from './workplaceB';

export const ALL_STANDARD_TOPIC_LESSONS: Record<string, TopicLevelsMap> = {
  ...DAILY_LIFE_LESSONS,
  ...FOOD_SHOPPING_LESSONS,
  ...TRAVEL_LESSONS_A,
  ...TRAVEL_LESSONS_B,
  ...WORKPLACE_LESSONS_A,
  ...WORKPLACE_LESSONS_B,
  ...TECHNICAL_LESSONS_A,
  ...TECHNICAL_LESSONS_B,
  ...CAREER_LESSONS_A,
  ...CAREER_LESSONS_B,
  ...HEALTH_LESSONS_A,
  ...HEALTH_LESSONS_B,
  ...SOCIAL_LESSONS_A,
  ...SOCIAL_LESSONS_B,
};

export * from './helpers';
