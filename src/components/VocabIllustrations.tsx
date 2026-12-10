import React from 'react';
import { VocabWordItem } from '../types';

export type VocabSceneKind =
  | 'contract'
  | 'marketing'
  | 'warranty'
  | 'strategy'
  | 'conference'
  | 'tech'
  | 'security'
  | 'email'
  | 'career'
  | 'interview'
  | 'salary'
  | 'banking'
  | 'shopping'
  | 'shipping'
  | 'inventory'
  | 'dining'
  | 'coffee'
  | 'flight'
  | 'hotel'
  | 'commute'
  | 'cinema'
  | 'music'
  | 'art'
  | 'medical'
  | 'dental'
  | 'fitness'
  | 'time'
  | 'emotion';

interface SceneStyle {
  labelVi: string;
  surfaceClass: string;
  accentColor: string;
  softFill: string;
}

const SCENE_META: Record<VocabSceneKind, SceneStyle> = {
  contract: {
    labelVi: 'Hợp đồng & Pháp lý',
    surfaceClass: 'bg-sky-50/90 dark:bg-sky-950/35 border-sky-200/80 dark:border-sky-800/60',
    accentColor: '#0284C7',
    softFill: '#BAE6FD',
  },
  marketing: {
    labelVi: 'Tiếp thị & Thương hiệu',
    surfaceClass: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/60',
    accentColor: '#D97706',
    softFill: '#FDE68A',
  },
  warranty: {
    labelVi: 'Bảo vệ & Bảo hành',
    surfaceClass: 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60',
    accentColor: '#059669',
    softFill: '#A7F3D0',
  },
  strategy: {
    labelVi: 'Chiến lược & Mục tiêu',
    surfaceClass: 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200/80 dark:border-indigo-800/60',
    accentColor: '#4F46E5',
    softFill: '#C7D2FE',
  },
  conference: {
    labelVi: 'Hội thảo & Họp nhóm',
    surfaceClass: 'bg-violet-50/90 dark:bg-violet-950/35 border-violet-200/80 dark:border-violet-800/60',
    accentColor: '#7C3AED',
    softFill: '#DDD6FE',
  },
  tech: {
    labelVi: 'Phần mềm & AI',
    surfaceClass: 'bg-cyan-50/90 dark:bg-cyan-950/35 border-cyan-200/80 dark:border-cyan-800/60',
    accentColor: '#0891B2',
    softFill: '#A5F3FC',
  },
  security: {
    labelVi: 'Bảo mật & An toàn',
    surfaceClass: 'bg-slate-100/90 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700',
    accentColor: '#334155',
    softFill: '#CBD5E1',
  },
  email: {
    labelVi: 'Thư tín & Email',
    surfaceClass: 'bg-blue-50/90 dark:bg-blue-950/35 border-blue-200/80 dark:border-blue-800/60',
    accentColor: '#2563EB',
    softFill: '#BFDBFE',
  },
  career: {
    labelVi: 'Tuyển dụng & Sự nghiệp',
    surfaceClass: 'bg-teal-50/90 dark:bg-teal-950/35 border-teal-200/80 dark:border-teal-800/60',
    accentColor: '#0D9488',
    softFill: '#99F6E4',
  },
  interview: {
    labelVi: 'Phỏng vấn & Giao tiếp',
    surfaceClass: 'bg-sky-50/90 dark:bg-sky-950/35 border-sky-200/80 dark:border-sky-800/60',
    accentColor: '#0284C7',
    softFill: '#BAE6FD',
  },
  salary: {
    labelVi: 'Thu nhập & Chi tiêu',
    surfaceClass: 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60',
    accentColor: '#059669',
    softFill: '#A7F3D0',
  },
  banking: {
    labelVi: 'Ngân hàng & Tài chính',
    surfaceClass: 'bg-slate-100/90 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700',
    accentColor: '#1E40AF',
    softFill: '#DBEAFE',
  },
  shopping: {
    labelVi: 'Mua sắm & Ưu đãi',
    surfaceClass: 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-800/60',
    accentColor: '#E11D48',
    softFill: '#FECDD3',
  },
  shipping: {
    labelVi: 'Vận chuyển & Giao hàng',
    surfaceClass: 'bg-orange-50/90 dark:bg-orange-950/35 border-orange-200/80 dark:border-orange-800/60',
    accentColor: '#EA580C',
    softFill: '#FED7AA',
  },
  inventory: {
    labelVi: 'Kiểm kê & Vật tư',
    surfaceClass: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/60',
    accentColor: '#B45309',
    softFill: '#FDE68A',
  },
  dining: {
    labelVi: 'Nhà hàng & Ẩm thực',
    surfaceClass: 'bg-orange-50/90 dark:bg-orange-950/35 border-orange-200/80 dark:border-orange-800/60',
    accentColor: '#EA580C',
    softFill: '#FED7AA',
  },
  coffee: {
    labelVi: 'Quán cà phê & Thức uống',
    surfaceClass: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/60',
    accentColor: '#92400E',
    softFill: '#FDE68A',
  },
  flight: {
    labelVi: 'Sân bay & Bay quốc tế',
    surfaceClass: 'bg-sky-50/90 dark:bg-sky-950/35 border-sky-200/80 dark:border-sky-800/60',
    accentColor: '#0284C7',
    softFill: '#BAE6FD',
  },
  hotel: {
    labelVi: 'Khách sạn & Lưu trú',
    surfaceClass: 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200/80 dark:border-indigo-800/60',
    accentColor: '#4F46E5',
    softFill: '#C7D2FE',
  },
  commute: {
    labelVi: 'Di chuyển & Đường phố',
    surfaceClass: 'bg-teal-50/90 dark:bg-teal-950/35 border-teal-200/80 dark:border-teal-800/60',
    accentColor: '#0D9488',
    softFill: '#99F6E4',
  },
  cinema: {
    labelVi: 'Điện ảnh & Sân khấu',
    surfaceClass: 'bg-violet-50/90 dark:bg-violet-950/35 border-violet-200/80 dark:border-violet-800/60',
    accentColor: '#7C3AED',
    softFill: '#DDD6FE',
  },
  music: {
    labelVi: 'Âm nhạc & Thư giãn',
    surfaceClass: 'bg-pink-50/90 dark:bg-pink-950/35 border-pink-200/80 dark:border-pink-800/60',
    accentColor: '#DB2777',
    softFill: '#FBCFE8',
  },
  art: {
    labelVi: 'Bảo tàng & Nghệ thuật',
    surfaceClass: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/60',
    accentColor: '#B45309',
    softFill: '#FDE68A',
  },
  medical: {
    labelVi: 'Y tế & Sức khỏe',
    surfaceClass: 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-800/60',
    accentColor: '#E11D48',
    softFill: '#FECDD3',
  },
  dental: {
    labelVi: 'Nha khoa & Chăm sóc',
    surfaceClass: 'bg-cyan-50/90 dark:bg-cyan-950/35 border-cyan-200/80 dark:border-cyan-800/60',
    accentColor: '#0891B2',
    softFill: '#A5F3FC',
  },
  fitness: {
    labelVi: 'Thể thao & Vận động',
    surfaceClass: 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60',
    accentColor: '#059669',
    softFill: '#A7F3D0',
  },
  time: {
    labelVi: 'Lịch trình & Thời hạn',
    surfaceClass: 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200/80 dark:border-indigo-800/60',
    accentColor: '#4338CA',
    softFill: '#C7D2FE',
  },
  emotion: {
    labelVi: 'Giao tiếp & Cảm xúc',
    surfaceClass: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/60',
    accentColor: '#D97706',
    softFill: '#FDE68A',
  },
};

export function resolveVocabScene(item: VocabWordItem): VocabSceneKind {
  const hay = `${item.word} ${item.subtopicVi} ${item.meaningVi}`.toLowerCase();

  // Direct semantic rules ordered from most specific to broader categories
  if (/coffee|espresso|latte|barista|decaf|brew|tea|beverage|oat milk|sparkling|tap water|aroma|tip jar/.test(hay)) {
    return 'coffee';
  }
  if (/tooth|dental|dentist|braces|molar|enamel|gums|floss|nha khoa/.test(hay)) {
    return 'dental';
  }
  if (/cardio|stamina|stretch|warm up|cool down|gym|workout|posture|cramp|sore|step count|ergonomic|recovery|swelling|thể thao|chấn thương/.test(hay)) {
    return 'fitness';
  }
  if (/doctor|hospital|pharmacy|symptom|fever|cough|headache|medicine|antibiotic|painkiller|vaccine|clinic|prescription|dosage|allergy|bruise|bandage|nausea|bệnh|thuốc|y tế|khám/.test(hay)) {
    return 'medical';
  }
  if (/boarding|airline|airport|flight|turbulence|departure|arrival|terminal|window seat|aisle seat|jet lag|visa|passport|customs|layover|stopover|sân bay|hàng không/.test(hay)) {
    return 'flight';
  }
  if (/hotel|housekeeper|concierge|check in|check-out|vacant|room key|complimentary|hostel|khách sạn|lưu trú/.test(hay)) {
    return 'hotel';
  }
  if (/train|subway|shuttle|cab|commute|detour|rush hour|toll|headlight|navigation|navigate|scenic|tàu|thuê xe|di chuyển/.test(hay)) {
    return 'commute';
  }
  if (/restaurant|appetizer|brunch|dessert|savory|crispy|crunchy|spicy|tender|vegan|gluten|portion|takeout|leftovers|cutlery|napkin|dining|chef|culinary|ẩm thực|nhà hàng|bữa trưa|bếp/.test(hay)) {
    return 'dining';
  }
  if (/password|two-factor|encryption|phishing|privacy|authenticate|credentials|protect|security|bảo mật/.test(hay)) {
    return 'security';
  }
  if (/contract|agreement|abide|clause|lease|petition|obligate|provision|signature|legal|hợp đồng|thuê mặt bằng/.test(hay)) {
    return 'contract';
  }
  if (/warranty|protect|coverage|insurance|policy|defect|inspect|verify|conform|bảo hành|kiểm soát chất lượng|bảo hiểm/.test(hay)) {
    return 'warranty';
  }
  if (/email|correspondence|courier|envelope|fold|forward|attach|draft|proofread|follow-up note|thư tín|email/.test(hay)) {
    return 'email';
  }
  if (/software|algorithm|cloud|sync|backup|browser|cache|plugin|dashboard|analytics|bug|crash|reboot|chatbot|prompt|dark mode|upload|download|phần mềm|máy tính|công nghệ|ai/.test(hay)) {
    return 'tech';
  }
  if (/ship|carrier|parcel|crate|warehouse|inventory|scan|catalog|stationery|supply|vận chuyển|kiểm kê|đặt hàng/.test(hay)) {
    return 'shipping';
  }
  if (/bank|mortgage|dividend|accounting|audit|reconcile|tax|withhold|debit|credit score|wire transfer|ngân hàng|kế toán|thuế/.test(hay)) {
    return 'banking';
  }
  if (/salary|wage|raise|bonus|budget|income|expense|savings|refund|cashback|owe|lend|currency|tiền|lương|tài chính/.test(hay)) {
    return 'salary';
  }
  if (/shop|bargain|checkout|clearance|voucher|promo code|fitting room|try on|merchandise|store credit|cashier|queue|counterfeit|mua sắm|đổi trả|ưu đãi/.test(hay)) {
    return 'shopping';
  }
  if (/marketing|attract|persuasion|fad|brand|advertise|campaign|tiếp thị/.test(hay)) {
    return 'marketing';
  }
  if (/movie|film|theater|stage|acting|dialogue|audience|rehearse|điện ảnh|sân khấu/.test(hay)) {
    return 'cinema';
  }
  if (/music|chord|concert|playlist|melody|rhythm|piano|acoustic|âm nhạc/.test(hay)) {
    return 'music';
  }
  if (/museum|gallery|sculpture|painting|artifact|collection|bảo tàng/.test(hay)) {
    return 'art';
  }
  if (/interview|resume|cover letter|portfolio|recruit|candidate|hire|mentor|shortlisted|panel interview|elevator pitch|phỏng vấn|tuyển dụng|thuyết trình/.test(hay)) {
    return 'interview';
  }
  if (/promote|promotion|award|merit|accomplishment|career|leadership|ownership|thăng tiến|sự nghiệp|công việc/.test(hay)) {
    return 'career';
  }
  if (/deadline|schedule|agenda|quarterly|annually|delay|promptly|lead time|punctually|nap|sleep|time|giờ|lịch|hạn chót/.test(hay)) {
    return 'time';
  }
  if (/conference|meeting|session|brainstorm|standup|stakeholder|collaborate|consensus|hội nghị|họp/.test(hay)) {
    return 'conference';
  }
  if (/strategy|plan|forecast|goal|target|milestone|priority|research|hoạch định|chiến lược|phát triển sản phẩm/.test(hay)) {
    return 'strategy';
  }
  if (/happy|grateful|anxious|relieved|overwhelmed|empathy|nostalgic|proud|mood|calm|vibe|cảm xúc|giao tiếp/.test(hay)) {
    return 'emotion';
  }

  // Subtopic / Topic fallback
  const t = item.topicId;
  if (t.includes('contracts')) return 'contract';
  if (t.includes('computers') || t.includes('tech-digital')) return 'tech';
  if (t.includes('hr-careers') || t.includes('interview')) return 'career';
  if (t.includes('shopping') || t.includes('money')) return 'shopping';
  if (t.includes('finance-banking')) return 'banking';
  if (t.includes('corporate-quality') || t.includes('workplace')) return 'conference';
  if (t.includes('dining') || t.includes('food')) return 'dining';
  if (t.includes('travel')) return 'flight';
  if (t.includes('entertainment')) return 'cinema';
  if (t.includes('health')) return 'medical';
  return 'emotion';
}

function SceneArtworkSvg({ scene }: { scene: VocabSceneKind }) {
  const { accentColor, softFill } = SCENE_META[scene];
  const ink = '#1E293B';

  switch (scene) {
    case 'contract':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="20" y="10" width="44" height="54" rx="7" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M29 22 H54 M29 31 H52 M29 40 H45" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M29 51 Q35 45 41 51 T52 49" fill="none" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="64" cy="49" r="11" fill={softFill} stroke={ink} strokeWidth="2.5" />
          <path d="M59 49 L63 53 L70 45" fill="none" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'marketing':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M22 36 L54 20 V52 L22 42 Z" fill={softFill} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="16" y="34" width="9" height="11" rx="3" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M31 44 L35 58 H27 L24 44" fill="#FFFFFF" stroke={ink} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M63 26 L75 20 M65 36 H79 M63 46 L75 52" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'warranty':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M48 11 L73 20 V38 C73 53 60 62 48 66 C36 62 23 53 23 38 V20 Z" fill={softFill} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M36 38 L44 46 L61 29" fill="none" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M36 38 L44 46 L61 29" fill="none" stroke={accentColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'strategy':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <circle cx="48" cy="39" r="24" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <circle cx="48" cy="39" r="15" fill={softFill} stroke={ink} strokeWidth="2.2" />
          <circle cx="48" cy="39" r="6" fill={accentColor} stroke={ink} strokeWidth="2" />
          <path d="M68 18 L51 35 M68 18 H59 M68 18 V27" stroke={ink} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'conference':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="18" y="13" width="60" height="36" rx="6" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M29 38 L39 28 L49 34 L63 22" fill="none" stroke={accentColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="59" r="6" fill={softFill} stroke={ink} strokeWidth="2.3" />
          <circle cx="48" cy="59" r="6" fill="#FFFFFF" stroke={ink} strokeWidth="2.3" />
          <circle cx="64" cy="59" r="6" fill={softFill} stroke={ink} strokeWidth="2.3" />
        </svg>
      );

    case 'tech':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="21" y="16" width="54" height="34" rx="5" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <rect x="27" y="22" width="42" height="22" rx="3" fill={softFill} />
          <path d="M14 55 H82 L76 61 H20 Z" fill="#E2E8F0" stroke={ink} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M48 25 L50 31 L56 33 L50 35 L48 41 L46 35 L40 33 L46 31 Z" fill={accentColor} />
        </svg>
      );

    case 'security':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M35 33 V25 C35 17 40 13 48 13 C56 13 61 17 61 25 V33" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
          <rect x="26" y="32" width="44" height="31" rx="8" fill={softFill} stroke={ink} strokeWidth="2.5" />
          <circle cx="48" cy="46" r="4.5" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" />
          <path d="M48 50.5 V56" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'email':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="17" y="21" width="56" height="38" rx="6" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M19 24 L45 43 L71 24" fill="none" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M58 14 L80 21 L67 34 Z" fill={softFill} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );

    case 'career':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M38 22 V17 C38 14 40 13 43 13 H53 C56 13 58 14 58 17 V22" fill="none" stroke={ink} strokeWidth="2.6" />
          <rect x="19" y="22" width="58" height="40" rx="8" fill={softFill} stroke={ink} strokeWidth="2.5" />
          <path d="M19 37 H77" stroke={ink} strokeWidth="2.3" />
          <rect x="43" y="33" width="10" height="9" rx="2.5" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" />
        </svg>
      );

    case 'interview':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="15" y="16" width="38" height="25" rx="8" fill={softFill} stroke={ink} strokeWidth="2.5" />
          <path d="M25 26 H43 M25 33 H37" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="43" y="34" width="38" height="25" rx="8" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <circle cx="55" cy="46" r="2.2" fill={accentColor} />
          <circle cx="62" cy="46" r="2.2" fill={accentColor} />
          <circle cx="69" cy="46" r="2.2" fill={accentColor} />
        </svg>
      );

    case 'salary':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="18" y="24" width="52" height="36" rx="7" fill={softFill} stroke={ink} strokeWidth="2.5" />
          <rect x="49" y="36" width="24" height="13" rx="4" fill="#FFFFFF" stroke={ink} strokeWidth="2.3" />
          <circle cx="56" cy="42.5" r="2.5" fill={accentColor} />
          <circle cx="68" cy="21" r="9.5" fill="#FDE68A" stroke={ink} strokeWidth="2.3" />
          <path d="M68 16 V26 M65 18.5 H71 M65 23.5 H71" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'banking':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M18 28 L48 12 L78 28 Z" fill={softFill} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="22" y="28" width="52" height="28" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M32 33 V51 M43 33 V51 M53 33 V51 M64 33 V51" stroke={accentColor} strokeWidth="3.2" strokeLinecap="round" />
          <rect x="17" y="56" width="62" height="7" rx="3" fill={softFill} stroke={ink} strokeWidth="2.3" />
        </svg>
      );

    case 'shopping':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M36 25 V19 C36 14 41 11 47 11 C53 11 58 14 58 19 V25" fill="none" stroke={ink} strokeWidth="2.6" />
          <path d="M23 25 H71 L66 62 H28 Z" fill={softFill} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M55 34 L73 34 L79 44 L67 56 L55 44 Z" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="71" cy="41" r="2.2" fill={accentColor} />
        </svg>
      );

    case 'shipping':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="20" y="21" width="44" height="39" rx="5" fill={softFill} stroke={ink} strokeWidth="2.5" />
          <path d="M20 33 H64 M42 21 V33" stroke={ink} strokeWidth="2.4" />
          <circle cx="67" cy="48" r="12" fill="#FFFFFF" stroke={ink} strokeWidth="2.4" />
          <path d="M61 48 H72 M68 44 L73 48 L68 52" fill="none" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'inventory':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="19" y="19" width="58" height="38" rx="6" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M28 27 V49 M34 27 V49 M38 27 V49 M46 27 V49 M52 27 V49 M59 27 V49 M66 27 V49" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 38 H80" stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'dining':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M21 51 C21 35 33 25 48 25 C63 25 75 35 75 51 Z" fill={softFill} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="48" cy="21" r="4" fill="#FFFFFF" stroke={ink} strokeWidth="2.3" />
          <rect x="16" y="51" width="64" height="7" rx="3.5" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M36 16 C35 12 38 11 37 8 M59 16 C58 12 61 11 60 8" fill="none" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'coffee':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M27 30 H63 V48 C63 56 56 61 45 61 C34 61 27 56 27 48 Z" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M63 34 H68 C73 34 75 38 75 42 C75 46 72 50 67 50 H63" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="45" cy="63" rx="23" ry="4" fill={softFill} stroke={ink} strokeWidth="2.2" />
          <path d="M39 22 C37 17 41 15 39 11 M49 22 C47 17 51 15 49 11" fill="none" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'flight':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M18 45 L42 37 L53 16 L60 18 L55 34 L74 28 L78 33 L54 43 L48 56 L42 55 L44 45 L24 51 Z" fill={softFill} stroke={ink} strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M18 61 Q38 56 76 61" fill="none" stroke={accentColor} strokeWidth="2.4" strokeDasharray="4 4" strokeLinecap="round" />
        </svg>
      );

    case 'hotel':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="25" y="13" width="46" height="50" rx="5" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <rect x="34" y="21" width="9" height="8" rx="1.5" fill={softFill} stroke={ink} strokeWidth="1.8" />
          <rect x="53" y="21" width="9" height="8" rx="1.5" fill={softFill} stroke={ink} strokeWidth="1.8" />
          <rect x="34" y="34" width="9" height="8" rx="1.5" fill={softFill} stroke={ink} strokeWidth="1.8" />
          <rect x="53" y="34" width="9" height="8" rx="1.5" fill={softFill} stroke={ink} strokeWidth="1.8" />
          <rect x="42" y="48" width="12" height="15" rx="2" fill={accentColor} stroke={ink} strokeWidth="2" />
        </svg>
      );

    case 'commute':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="21" y="16" width="54" height="39" rx="10" fill={softFill} stroke={ink} strokeWidth="2.5" />
          <rect x="28" y="23" width="40" height="17" rx="4" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="48" r="3.5" fill="#FFFFFF" stroke={ink} strokeWidth="2" />
          <circle cx="64" cy="48" r="3.5" fill="#FFFFFF" stroke={ink} strokeWidth="2" />
          <path d="M27 56 L21 65 M69 56 L75 65" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'cinema':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="20" y="28" width="56" height="34" rx="5" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M20 28 L72 16 L75 26 L20 28 Z" fill={softFill} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M43 38 L58 45 L43 52 Z" fill={accentColor} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );

    case 'music':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M23 43 V36 C23 22 34 14 48 14 C62 14 73 22 73 36 V43" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
          <rect x="17" y="38" width="11" height="20" rx="5" fill={softFill} stroke={ink} strokeWidth="2.4" />
          <rect x="68" y="38" width="11" height="20" rx="5" fill={softFill} stroke={ink} strokeWidth="2.4" />
          <circle cx="44" cy="52" r="4" fill={accentColor} />
          <path d="M48 52 V34 L58 31 V47" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'art':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="21" y="14" width="54" height="44" rx="5" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <rect x="28" y="21" width="40" height="30" rx="2.5" fill={softFill} stroke={ink} strokeWidth="2" />
          <circle cx="40" cy="31" r="4.5" fill="#FFFFFF" stroke={ink} strokeWidth="1.8" />
          <path d="M29 48 L43 35 L53 43 L60 37 L67 48 Z" fill={accentColor} opacity="0.85" />
        </svg>
      );

    case 'medical':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="20" y="21" width="56" height="40" rx="8" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M38 21 V15 C38 13 40 12 43 12 H53 C56 12 58 13 58 15 V21" fill="none" stroke={ink} strokeWidth="2.5" />
          <path d="M48 31 V51 M38 41 H58" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
        </svg>
      );

    case 'dental':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M33 17 C25 17 22 25 24 34 L29 58 C30 62 36 62 38 56 L42 45 C44 42 52 42 54 45 L58 56 C60 62 66 62 67 58 L72 34 C74 25 71 17 63 17 C56 17 52 21 48 21 C44 21 40 17 33 17 Z" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M68 13 L70 18 L75 20 L70 22 L68 27 L66 22 L61 20 L66 18 Z" fill={accentColor} />
        </svg>
      );

    case 'fitness':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <path d="M30 38 H66" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
          <rect x="17" y="26" width="8" height="24" rx="3" fill={softFill} stroke={ink} strokeWidth="2.3" />
          <rect x="25" y="22" width="8" height="32" rx="3" fill="#FFFFFF" stroke={ink} strokeWidth="2.3" />
          <rect x="63" y="22" width="8" height="32" rx="3" fill="#FFFFFF" stroke={ink} strokeWidth="2.3" />
          <rect x="71" y="26" width="8" height="24" rx="3" fill={softFill} stroke={ink} strokeWidth="2.3" />
        </svg>
      );

    case 'time':
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <circle cx="48" cy="40" r="23" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <circle cx="48" cy="40" r="17" fill={softFill} />
          <path d="M48 28 V41 L57 46" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="48" cy="40" r="2.8" fill={accentColor} />
        </svg>
      );

    case 'emotion':
    default:
      return (
        <svg viewBox="0 0 96 76" className="w-full h-full" aria-hidden="true">
          <rect x="19" y="16" width="58" height="39" rx="12" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" />
          <path d="M33 55 L28 64 L44 55" fill="#FFFFFF" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="38" cy="32" r="3" fill={ink} />
          <circle cx="58" cy="32" r="3" fill={ink} />
          <path d="M38 41 Q48 49 58 41" fill="none" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}

interface VocabWordIllustrationProps {
  wordItem: VocabWordItem;
  size?: 'sm' | 'md' | 'lg';
  showCaption?: boolean;
}

export const VocabWordIllustration: React.FC<VocabWordIllustrationProps> = ({
  wordItem,
  size = 'md',
  showCaption = true,
}) => {
  const scene = resolveVocabScene(wordItem);
  const meta = SCENE_META[scene];

  const boxSize =
    size === 'sm'
      ? 'w-16 h-13 rounded-xl p-1.5'
      : size === 'lg'
        ? 'w-32 h-24 rounded-2xl p-2.5'
        : 'w-24 h-18 rounded-2xl p-2';

  return (
    <div className="inline-flex flex-col items-center gap-1 select-none shrink-0">
      <div
        className={`${boxSize} ${meta.surfaceClass} border flex items-center justify-center shadow-xs transition-colors`}
      >
        <SceneArtworkSvg scene={scene} />
      </div>
      {showCaption && (
        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 tracking-tight whitespace-nowrap">
          {meta.labelVi}
        </span>
      )}
    </div>
  );
};
