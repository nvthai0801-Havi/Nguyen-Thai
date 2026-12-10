import { CefrLevel, VocabSourceType, VocabTopicMeta, VocabWordItem } from '../../types';

export type VocabTuple = [
  word: string,
  ipa: string,
  partOfSpeech: string,
  meaningVi: string,
  collocationsCsv: string,
  exampleEn: string,
  exampleVi: string,
  level: CefrLevel,
  subtopicVi: string,
];

interface ParentTopicBlueprint {
  parentTopicId: string;
  parentTitleVi: string;
  part1TitleVi: string;
  part2TitleVi: string;
  titleEn: string;
  part1DescriptionVi: string;
  part2DescriptionVi: string;
  source: VocabSourceType;
  categoryStyleId: string;
  defaultLevel: CefrLevel;
}

const PARENT_TOPIC_BLUEPRINTS: ParentTopicBlueprint[] = [
  // Bộ 600 Từ Vựng Cần Thiết TOEIC (10 nhóm chủ đề × 2 phần × 30 từ = 600 từ)
  {
    parentTopicId: 'toeic-business-contracts',
    parentTitleVi: 'TOEIC 1 · Hợp đồng, Marketing & Hội nghị',
    part1TitleVi: 'TOEIC 1 · Hợp đồng, Marketing 1',
    part2TitleVi: 'TOEIC 1 · Hợp đồng, Marketing 2',
    titleEn: 'Contracts, Marketing & Conferences',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 1 Hợp đồng, Bài 2 Marketing & nửa đầu Bài 3 Bảo hành.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 3 Bảo hành, Bài 4 Kế hoạch kinh doanh & Bài 5 Hội nghị.',
    source: 'TOEIC 600',
    categoryStyleId: 'workplace',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'toeic-computers-office',
    parentTitleVi: 'TOEIC 2 · Máy tính, Văn phòng & Thư tín',
    part1TitleVi: 'TOEIC 2 · Máy tính, Văn phòng 1',
    part2TitleVi: 'TOEIC 2 · Máy tính, Văn phòng 2',
    titleEn: 'Computers, Office Tech & Correspondence',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 6 Máy tính & Internet, Bài 7 Công nghệ văn phòng & Bài 8 phần 1.',
    part2DescriptionVi: 'Phần 2 (30 từ): Bài 8 Quy trình văn phòng phần 2, Bài 9 Điện tử & Bài 10 Thư tín.',
    source: 'TOEIC 600',
    categoryStyleId: 'technical',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'toeic-hr-careers',
    parentTitleVi: 'TOEIC 3 · Tuyển dụng, Phỏng vấn & Lương thưởng',
    part1TitleVi: 'TOEIC 3 · Tuyển dụng, Phỏng vấn 1',
    part2TitleVi: 'TOEIC 3 · Tuyển dụng, Phỏng vấn 2',
    titleEn: 'Recruiting, Hiring, Salaries & Promotions',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 11 Tuyển dụng, Bài 12 Phỏng vấn & nửa đầu Bài 13 Đào tạo.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 13 Đào tạo, Bài 14 Lương phúc lợi & Bài 15 Thăng tiến.',
    source: 'TOEIC 600',
    categoryStyleId: 'career',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'toeic-shopping-supply',
    parentTitleVi: 'TOEIC 4 · Mua sắm, Đặt hàng & Vận chuyển',
    part1TitleVi: 'TOEIC 4 · Mua sắm, Đặt hàng 1',
    part2TitleVi: 'TOEIC 4 · Mua sắm, Đặt hàng 2',
    titleEn: 'Shopping, Supplies, Shipping & Inventory',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 16 Mua sắm, Bài 17 Đặt vật tư & nửa đầu Bài 18 Vận chuyển.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 18 Vận chuyển, Bài 19 Hóa đơn & Bài 20 Kiểm kê kho.',
    source: 'TOEIC 600',
    categoryStyleId: 'food_shopping',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'toeic-finance-banking',
    parentTitleVi: 'TOEIC 5 · Ngân hàng, Kế toán & Đầu tư',
    part1TitleVi: 'TOEIC 5 · Ngân hàng, Kế toán 1',
    part2TitleVi: 'TOEIC 5 · Ngân hàng, Kế toán 2',
    titleEn: 'Banking, Accounting, Investments & Taxes',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 21 Ngân hàng, Bài 22 Kế toán & nửa đầu Bài 23 Đầu tư.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 23 Đầu tư, Bài 24 Thuế & Bài 25 Báo cáo tài chính.',
    source: 'TOEIC 600',
    categoryStyleId: 'career',
    defaultLevel: 'B2',
  },
  {
    parentTopicId: 'toeic-corporate-quality',
    parentTitleVi: 'TOEIC 6 · Quản trị, Chất lượng & Thuê mặt bằng',
    part1TitleVi: 'TOEIC 6 · Quản trị, Chất lượng 1',
    part2TitleVi: 'TOEIC 6 · Quản trị, Chất lượng 2',
    titleEn: 'Departments, Board Meetings, QA & Leasing',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 26 Cơ sở phòng ban, Bài 27 Họp hội đồng & Bài 28 QA phần 1.',
    part2DescriptionVi: 'Phần 2 (30 từ): Bài 28 QA phần 2, Bài 29 Phát triển sản phẩm & Bài 30 Thuê mặt bằng.',
    source: 'TOEIC 600',
    categoryStyleId: 'technical',
    defaultLevel: 'B2',
  },
  {
    parentTopicId: 'toeic-dining-events',
    parentTitleVi: 'TOEIC 7 · Nhà hàng, Ẩm thực & Sự kiện',
    part1TitleVi: 'TOEIC 7 · Nhà hàng, Ẩm thực 1',
    part2TitleVi: 'TOEIC 7 · Nhà hàng, Ẩm thực 2',
    titleEn: 'Restaurants, Ordering Lunch & Events',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 31 Chọn nhà hàng, Bài 32 Ăn ngoài & nửa đầu Bài 33 Đặt bữa trưa.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 33 Đặt bữa trưa, Bài 34 Nghề bếp & Bài 35 Tổ chức sự kiện.',
    source: 'TOEIC 600',
    categoryStyleId: 'food_shopping',
    defaultLevel: 'A2',
  },
  {
    parentTopicId: 'toeic-travel-transport',
    parentTitleVi: 'TOEIC 8 · Du lịch, Hàng không & Khách sạn',
    part1TitleVi: 'TOEIC 8 · Du lịch, Hàng không 1',
    part2TitleVi: 'TOEIC 8 · Du lịch, Hàng không 2',
    titleEn: 'Travel, Airlines, Trains, Hotels & Rentals',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 36 Du lịch, Bài 37 Hàng không & nửa đầu Bài 38 Tàu hỏa.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 38 Tàu hỏa, Bài 39 Khách sạn & Bài 40 Thuê xe.',
    source: 'TOEIC 600',
    categoryStyleId: 'travel',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'toeic-entertainment-media',
    parentTitleVi: 'TOEIC 9 · Điện ảnh, Âm nhạc & Truyền thông',
    part1TitleVi: 'TOEIC 9 · Điện ảnh, Âm nhạc 1',
    part2TitleVi: 'TOEIC 9 · Điện ảnh, Âm nhạc 2',
    titleEn: 'Movies, Theater, Music, Museums & Media',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 41 Điện ảnh, Bài 42 Sân khấu & nửa đầu Bài 43 Âm nhạc.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 43 Âm nhạc, Bài 44 Bảo tàng & Bài 45 Báo chí truyền thông.',
    source: 'TOEIC 600',
    categoryStyleId: 'social',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'toeic-health-medical',
    parentTitleVi: 'TOEIC 10 · Y tế, Bảo hiểm & Nhà thuốc',
    part1TitleVi: 'TOEIC 10 · Y tế, Bảo hiểm 1',
    part2TitleVi: 'TOEIC 10 · Y tế, Bảo hiểm 2',
    titleEn: 'Doctors, Dentists, Insurance & Pharmacy',
    part1DescriptionVi: 'Phần 1 (30 từ): Bài 46 Phòng khám, Bài 47 Nha khoa & nửa đầu Bài 48 Bảo hiểm y tế.',
    part2DescriptionVi: 'Phần 2 (30 từ): Nửa sau Bài 48 Bảo hiểm, Bài 49 Bệnh viện & Bài 50 Nhà thuốc.',
    source: 'TOEIC 600',
    categoryStyleId: 'health_services',
    defaultLevel: 'B1',
  },

  // Từ vựng theo chủ đề thực tế (8 chủ đề × 2 phần × 30 từ = 480 từ)
  {
    parentTopicId: 'real-daily-communication',
    parentTitleVi: 'Thực tế 1 · Giao tiếp Hằng ngày & Cảm xúc',
    part1TitleVi: 'Thực tế 1 · Giao tiếp, Cảm xúc 1',
    part2TitleVi: 'Thực tế 1 · Giao tiếp, Cảm xúc 2',
    titleEn: 'Everyday Communication & Emotions',
    part1DescriptionVi: 'Phần 1 (30 từ): Động từ kép tán gẫu, cảm xúc hằng ngày và thói quen giao tiếp tự nhiên.',
    part2DescriptionVi: 'Phần 2 (30 từ): Diễn đạt tâm trạng tinh tế, lịch sự nhờ vả, xin lỗi và sinh hoạt thường nhật.',
    source: 'Thực tế',
    categoryStyleId: 'daily_life',
    defaultLevel: 'A2',
  },
  {
    parentTopicId: 'real-workplace-meetings',
    parentTitleVi: 'Thực tế 2 · Công sở, Họp nhóm & Email',
    part1TitleVi: 'Thực tế 2 · Công sở, Email 1',
    part2TitleVi: 'Thực tế 2 · Công sở, Email 2',
    titleEn: 'Modern Workplace, Standups & Emails',
    part1DescriptionVi: 'Phần 1 (30 từ): Thuật ngữ họp online, cập nhật tiến độ, phản hồi và điều phối nhóm.',
    part2DescriptionVi: 'Phần 2 (30 từ): Ngôn ngữ email chuyên nghiệp, quản lý khối lượng việc và chốt quyết định.',
    source: 'Thực tế',
    categoryStyleId: 'workplace',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'real-travel-airport',
    parentTitleVi: 'Thực tế 3 · Sân bay, Khách sạn & Di chuyển',
    part1TitleVi: 'Thực tế 3 · Sân bay, Khách sạn 1',
    part2TitleVi: 'Thực tế 3 · Sân bay, Khách sạn 2',
    titleEn: 'Airport, Hotel & Independent Travel',
    part1DescriptionVi: 'Phần 1 (30 từ): Làm thủ tục bay, nhập cảnh, nhận phòng khách sạn và đặt xe.',
    part2DescriptionVi: 'Phần 2 (30 từ): Trải nghiệm bản địa, hỏi đường, xử lý thất lạc hành lý và chuyến bay nối.',
    source: 'Thực tế',
    categoryStyleId: 'travel',
    defaultLevel: 'A2',
  },
  {
    parentTopicId: 'real-food-cafe',
    parentTitleVi: 'Thực tế 4 · Quán Cà phê & Ẩm thực',
    part1TitleVi: 'Thực tế 4 · Cà phê, Ẩm thực 1',
    part2TitleVi: 'Thực tế 4 · Cà phê, Ẩm thực 2',
    titleEn: 'Cafes, Restaurants & Dietary Preferences',
    part1DescriptionVi: 'Phần 1 (30 từ): Gọi cà phê, mô tả hương vị, dị ứng thực phẩm và thanh toán tách hóa đơn.',
    part2DescriptionVi: 'Phần 2 (30 từ): Chế độ ăn uống, đặt bàn nhà hàng, khen chê món ăn và đóng gói mang về.',
    source: 'Thực tế',
    categoryStyleId: 'food_shopping',
    defaultLevel: 'A2',
  },
  {
    parentTopicId: 'real-tech-digital',
    parentTitleVi: 'Thực tế 5 · Công nghệ, Phần mềm & AI',
    part1TitleVi: 'Thực tế 5 · Công nghệ, AI 1',
    part2TitleVi: 'Thực tế 5 · Công nghệ, AI 2',
    titleEn: 'Tech, Software, Productivity & AI',
    part1DescriptionVi: 'Phần 1 (30 từ): Đồng bộ dữ liệu, bảo mật hai lớp, xử lý sự cố và giao diện người dùng.',
    part2DescriptionVi: 'Phần 2 (30 từ): Câu lệnh AI, quy trình số, phân tích dữ liệu và tối ưu hiệu suất làm việc.',
    source: 'Thực tế',
    categoryStyleId: 'technical',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'real-health-habits',
    parentTitleVi: 'Thực tế 6 · Sức khỏe, Gym & Lối sống',
    part1TitleVi: 'Thực tế 6 · Sức khỏe, Gym 1',
    part2TitleVi: 'Thực tế 6 · Sức khỏe, Gym 2',
    titleEn: 'Health, Fitness & Wellbeing',
    part1DescriptionVi: 'Phần 1 (30 từ): Mô tả triệu chứng bệnh, mua thuốc kê đơn, khởi động và giãn cơ.',
    part2DescriptionVi: 'Phần 2 (30 từ): Tập gym, dinh dưỡng lành mạnh, giấc ngủ và cân bằng tinh thần.',
    source: 'Thực tế',
    categoryStyleId: 'health_services',
    defaultLevel: 'B1',
  },
  {
    parentTopicId: 'real-money-shopping',
    parentTitleVi: 'Thực tế 7 · Mua sắm, Tiền bạc & Đổi trả',
    part1TitleVi: 'Thực tế 7 · Mua sắm, Đổi trả 1',
    part2TitleVi: 'Thực tế 7 · Mua sắm, Đổi trả 2',
    titleEn: 'Shopping, Budgeting & Returns',
    part1DescriptionVi: 'Phần 1 (30 từ): Mặc cả săn ưu đãi, thử đồ, đổi trả hàng lỗi và thanh toán không tiền mặt.',
    part2DescriptionVi: 'Phần 2 (30 từ): Quản lý chi tiêu cá nhân, thẻ ngân hàng, hoàn tiền và tiết kiệm thông minh.',
    source: 'Thực tế',
    categoryStyleId: 'social',
    defaultLevel: 'A2',
  },
  {
    parentTopicId: 'real-interview-career',
    parentTitleVi: 'Thực tế 8 · Phỏng vấn & Thuyết trình',
    part1TitleVi: 'Thực tế 8 · Phỏng vấn, Thuyết trình 1',
    part2TitleVi: 'Thực tế 8 · Phỏng vấn, Thuyết trình 2',
    titleEn: 'Job Interviews & Public Speaking',
    part1DescriptionVi: 'Phần 1 (30 từ): Nêu thế mạnh, kinh nghiệm thực chiến, thương lượng đãi ngộ và slide thuyết trình.',
    part2DescriptionVi: 'Phần 2 (30 từ): Kỹ năng phỏng vấn hành vi, giải quyết vấn đề, giao tiếp ánh mắt và thư cảm ơn.',
    source: 'Thực tế',
    categoryStyleId: 'career',
    defaultLevel: 'B2',
  },
];

export const VOCAB_TOPICS: VocabTopicMeta[] = PARENT_TOPIC_BLUEPRINTS.flatMap((bp) => [
  {
    id: `${bp.parentTopicId}-p1`,
    parentTopicId: bp.parentTopicId,
    parentTitleVi: bp.parentTitleVi,
    partNumber: 1,
    titleVi: bp.part1TitleVi,
    titleEn: `${bp.titleEn} (Part 1)`,
    descriptionVi: bp.part1DescriptionVi,
    source: bp.source,
    categoryStyleId: bp.categoryStyleId,
    defaultLevel: bp.defaultLevel,
  },
  {
    id: `${bp.parentTopicId}-p2`,
    parentTopicId: bp.parentTopicId,
    parentTitleVi: bp.parentTitleVi,
    partNumber: 2,
    titleVi: bp.part2TitleVi,
    titleEn: `${bp.titleEn} (Part 2)`,
    descriptionVi: bp.part2DescriptionVi,
    source: bp.source,
    categoryStyleId: bp.categoryStyleId,
    defaultLevel: bp.defaultLevel,
  },
]);

export function buildVocabDeck(
  topicId: string,
  topicTitleVi: string,
  source: VocabSourceType,
  rows: VocabTuple[],
): VocabWordItem[] {
  return rows.map((row, idx) => {
    const [word, ipa, partOfSpeech, meaningVi, collocationsCsv, exampleEn, exampleVi, level, subtopicVi] = row;
    const slug = word
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return {
      id: `${topicId}-${idx + 1}-${slug}`,
      word,
      ipa,
      partOfSpeech,
      meaningVi,
      collocations: collocationsCsv
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean),
      exampleEn,
      exampleVi,
      topicId,
      topicTitleVi,
      subtopicVi,
      source,
      level,
    };
  });
}

export function splitDeckIntoTwoParts(
  parentTopicId: string,
  source: VocabSourceType,
  rows60: VocabTuple[],
): VocabWordItem[] {
  const part1Meta = VOCAB_TOPICS.find((t) => t.id === `${parentTopicId}-p1`);
  const part2Meta = VOCAB_TOPICS.find((t) => t.id === `${parentTopicId}-p2`);
  const p1Title = part1Meta?.titleVi || `${parentTopicId} 1`;
  const p2Title = part2Meta?.titleVi || `${parentTopicId} 2`;
  const part1Rows = rows60.slice(0, 30);
  const part2Rows = rows60.slice(30, 60);
  return [
    ...buildVocabDeck(`${parentTopicId}-p1`, p1Title, source, part1Rows),
    ...buildVocabDeck(`${parentTopicId}-p2`, p2Title, source, part2Rows),
  ];
}
