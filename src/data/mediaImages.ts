export const CATEGORY_IMAGES = {
  daily_life: '/src/assets/images/cat_daily_life_1796259393673.jpg',
  food_shopping: '/src/assets/images/scenario_shopping_1796181283327.jpg',
  travel: '/src/assets/images/scenario_travel_1796181282306.jpg',
  workplace: '/src/assets/images/scenario_workplace_1796181282587.jpg',
  technical: '/src/assets/images/cat_technical_1796259393615.jpg',
  career: '/src/assets/images/cat_career_1796259394546.jpg',
  health_services: '/src/assets/images/cat_health_1796259394298.jpg',
  social: '/src/assets/images/cat_social_1796259394330.jpg',
} as const;

export const HERO_STUDIO_IMAGE = '/src/assets/images/hero_studio_backdrop_1796181282218.jpg';
export const SHADOWING_STUDIO_IMAGE = '/src/assets/images/studio_shadowing_hero_1796259394201.jpg';

export type CategoryIdKey = keyof typeof CATEGORY_IMAGES;

export function getYoutubeThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getShadowingLessonImage(lesson: {
  sourceType?: string;
  embedId?: string;
  imageUrl?: string;
  categoryId?: string;
}): string {
  if (lesson.sourceType === 'youtube' && lesson.embedId) {
    if (!lesson.imageUrl || lesson.imageUrl.includes('/src/assets/images/')) {
      return getYoutubeThumbnail(lesson.embedId);
    }
    return lesson.imageUrl;
  }
  return lesson.imageUrl || getCategoryImage(lesson.categoryId);
}

export const CATEGORY_BENTO_STYLES: Record<
  CategoryIdKey,
  { pastelBg: string; badgeText: string; accentBorder: string }
> = {
  daily_life: {
    pastelBg: 'bg-[#DCEAFE] dark:bg-sky-950/50',
    badgeText: 'text-[#1D4ED8] dark:text-sky-300',
    accentBorder: 'border-sky-300/80 dark:border-sky-700/60',
  },
  food_shopping: {
    pastelBg: 'bg-[#FEF3C7] dark:bg-amber-950/45',
    badgeText: 'text-[#B45309] dark:text-amber-300',
    accentBorder: 'border-amber-300/80 dark:border-amber-700/60',
  },
  travel: {
    pastelBg: 'bg-[#E0F2FE] dark:bg-cyan-950/45',
    badgeText: 'text-[#0369A1] dark:text-cyan-300',
    accentBorder: 'border-cyan-300/80 dark:border-cyan-700/60',
  },
  workplace: {
    pastelBg: 'bg-[#EDE9FE] dark:bg-violet-950/45',
    badgeText: 'text-[#6D28D9] dark:text-violet-300',
    accentBorder: 'border-violet-300/80 dark:border-violet-700/60',
  },
  technical: {
    pastelBg: 'bg-[#DCFCE7] dark:bg-emerald-950/45',
    badgeText: 'text-[#15803D] dark:text-emerald-300',
    accentBorder: 'border-emerald-300/80 dark:border-emerald-700/60',
  },
  career: {
    pastelBg: 'bg-[#FFEDD5] dark:bg-orange-950/45',
    badgeText: 'text-[#C2410C] dark:text-orange-300',
    accentBorder: 'border-orange-300/80 dark:border-orange-700/60',
  },
  health_services: {
    pastelBg: 'bg-[#FCE7F3] dark:bg-rose-950/45',
    badgeText: 'text-[#BE185D] dark:text-rose-300',
    accentBorder: 'border-rose-300/80 dark:border-rose-700/60',
  },
  social: {
    pastelBg: 'bg-[#FEF9C3] dark:bg-yellow-950/40',
    badgeText: 'text-[#A16207] dark:text-yellow-300',
    accentBorder: 'border-yellow-300/80 dark:border-yellow-700/60',
  },
};

export function getCategoryBentoStyle(categoryId?: string) {
  if (categoryId && categoryId in CATEGORY_BENTO_STYLES) {
    return CATEGORY_BENTO_STYLES[categoryId as CategoryIdKey];
  }
  return CATEGORY_BENTO_STYLES.daily_life;
}

export function getCategoryImage(categoryIdOrLabel?: string): string {
  if (!categoryIdOrLabel) return CATEGORY_IMAGES.daily_life;
  const key = categoryIdOrLabel.trim().toLowerCase();

  if (key in CATEGORY_IMAGES) {
    return CATEGORY_IMAGES[key as CategoryIdKey];
  }
  if (key.includes('daily') || key.includes('hằng ngày') || key.includes('cuộc sống')) {
    return CATEGORY_IMAGES.daily_life;
  }
  if (key.includes('food') || key.includes('shop') || key.includes('ăn uống') || key.includes('mua sắm')) {
    return CATEGORY_IMAGES.food_shopping;
  }
  if (key.includes('travel') || key.includes('du lịch') || key.includes('di chuyển')) {
    return CATEGORY_IMAGES.travel;
  }
  if (key.includes('work') || key.includes('công sở') || key.includes('văn phòng')) {
    return CATEGORY_IMAGES.workplace;
  }
  if (key.includes('tech') || key.includes('kỹ thuật') || key.includes('máy')) {
    return CATEGORY_IMAGES.technical;
  }
  if (key.includes('career') || key.includes('sự nghiệp') || key.includes('phỏng vấn') || key.includes('lương')) {
    return CATEGORY_IMAGES.career;
  }
  if (key.includes('health') || key.includes('sức khỏe') || key.includes('dịch vụ') || key.includes('khám')) {
    return CATEGORY_IMAGES.health_services;
  }
  if (key.includes('social') || key.includes('xã hội') || key.includes('small talk')) {
    return CATEGORY_IMAGES.social;
  }
  return CATEGORY_IMAGES.daily_life;
}
