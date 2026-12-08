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
