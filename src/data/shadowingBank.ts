import { ShadowingLessonData } from '../types';
import { getYoutubeThumbnail } from './mediaImages';
import { SHADOWING_PART_1 } from './shadowing/part1';
import { SHADOWING_PART_2 } from './shadowing/part2';
import { PRESET_YOUTUBE_SHADOWING_LESSONS, YOUTUBE_ENGLISH_CHANNELS } from './shadowing/youtubeChannels';

export { YOUTUBE_ENGLISH_CHANNELS };

export const PRESET_LINK_SHADOWING_LESSONS: ShadowingLessonData[] = [
  ...PRESET_YOUTUBE_SHADOWING_LESSONS,
  {
    id: 'preset-ted-habit',
    title: "Atomic Habits: How to Get 1% Better Every Day - James Clear (YouTube)",
    categoryId: 'daily_life',
    categoryTitleVi: 'Cuộc sống hằng ngày',
    descriptionVi: 'Bài mẫu tạo từ link YouTube với phụ đề song ngữ, IPA và mốc thời gian đồng bộ.',
    imageUrl: getYoutubeThumbnail('U_nzqnXWvSo'),
    channelName: 'Productivity & Habits',
    channelHandle: '@YouTubeFeatured',
    sourceType: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=U_nzqnXWvSo',
    embedId: 'U_nzqnXWvSo',
    level: 'B1',
    lines: [
      {
        startSec: 7.3,
        endSec: 8.7,
        en: "One way to think about it is just kind of basic math.",
        vi: "Một cách để nghĩ về nó là chỉ là toán học cơ bản.",
        ipa: "wʌn weɪ tu θɪŋk əˈbaʊt ɪt ɪz dʒʌst kaɪnd ʌv ˈbeɪsɪk mæθ.",
      },
      {
        startSec: 8.7,
        endSec: 13.9,
        en: "Like if you just look at the numbers, if you were able to improve by 1% each day for an entire year,",
        vi: "Giống như nếu bạn chỉ nhìn vào các con số, nếu bạn có thể cải thiện 1% mỗi ngày trong cả một năm,",
        ipa: "laɪk ɪf ju dʒʌst lʊk æt ðə ˈnʌmbərz, ɪf ju wɜːr ˈeɪbl tu ɪmˈpruːv baɪ wʌn pɜːrsɛnt iːtʃ deɪ fɔːr ən ɪnˈtaɪər jɪər,",
      },
      {
        startSec: 14.1,
        endSec: 18,
        en: "and those gains compound, you would end up 37 times better at the end of the year.",
        vi: "và những mức tăng đó cộng dồn, bạn sẽ kết thúc với kết quả tốt hơn 37 lần vào cuối năm.",
        ipa: "ænd ðoʊz ɡeɪnz ˈkɒmpaʊnd, ju wʊd ɛnd ʌp ˈθɜːrti-ˈsɛvən taɪmz ˈbɛtər æt ði ɛnd ʌv ðə jɪər.",
      },
      {
        startSec: 18.8,
        endSec: 22.1,
        en: "And if you were to get 1% worse, you would wittle yourself almost all the way down to zero.",
        vi: "Và nếu bạn tệ hơn 1%, bạn sẽ tự làm mình suy giảm gần như về con số 0.",
        ipa: "ænd ɪf ju wɜːr tu ɡɛt wʌn pɜːrsɛnt wɜːrs, ju wʊd ˈwɪtl jʊərˈsɛlf ˈɔːlmoʊst ˈɔːl ðə weɪ daʊn tu ˈzɪəroʊ.",
      },
      {
        startSec: 22.3,
        endSec: 25.5,
        en: "What's interesting here is that everybody wants a transformation, right?",
        vi: "Điều thú vị ở đây là ai cũng muốn có sự chuyển đổi, phải không?",
        ipa: "wʌts ˈɪntrəstɪŋ hɪər ɪz ðæt ˈɛvribɒdi wɒnts ə ˌtrænsfərˈmeɪʃən, raɪt?",
      },
      {
        startSec: 25.6,
        endSec: 28.7,
        en: "Everybody wants a radical improvement, want rapid success.",
        vi: "Ai cũng muốn sự cải thiện triệt để, muốn thành công nhanh chóng.",
        ipa: "ˈɛvribɒdi wɒnts ə ˈrædɪkəl ɪmˈpruːvmənt, wɒnt ˈræpɪd səkˈsɛs.",
      },
      {
        startSec: 28.9,
        endSec: 34,
        en: "But we fail to realize that small habits and little choices are transforming us every day already.",
        vi: "Nhưng chúng ta không nhận ra rằng những thói quen nhỏ và những lựa chọn nhỏ đã và đang chuyển đổi chúng ta mỗi ngày.",
        ipa: "bʌt wi feɪl tu ˈriːəlaɪz ðæt smɔːl ˈhæbɪts ænd ˈlɪtəl ˈtʃɔɪsɪz ɑːr trænsˈfɔːrmɪŋ ʌs ˈɛvrideɪ ɔːlˈrɛdi.",
      },
      {
        startSec: 34.6,
        endSec: 38,
        en: "For the rest of this talk, there are four stages of habit formation; I'm going to take you through each of those four.",
        vi: "Trong phần còn lại của bài nói chuyện này, có bốn giai đoạn hình thành thói quen; tôi sẽ đưa các bạn đi qua từng giai đoạn một.",
        ipa: "fɔːr ðə rɛst ʌv ðɪs tɔːk, ðɛr ɑːr fɔːr ˈsteɪdʒɪz ʌv ˈhæbɪt fɔːrˈmeɪʃən; aɪm ˈɡoʊɪŋ tu teɪk ju θruː iːtʃ ʌv ðoʊz fɔːr.",
      },
      {
        startSec: 38.3,
        endSec: 45.4,
        en: "So the four stages are noticing, wanting, doing, and liking. Noticing, wanting, doing, and liking.",
        vi: "Vì vậy, bốn giai đoạn là nhận biết, muốn, làm và thích. Nhận biết, muốn, làm và thích.",
        ipa: "soʊ ðə fɔːr ˈsteɪdʒɪz ɑːr ˈnoʊtɪsɪŋ, ˈwɒntɪŋ, ˈduːɪŋ, ænd ˈlaɪkɪŋ. ˈnoʊtɪsɪŋ, ˈwɒntɪŋ, ˈduːɪŋ, ænd ˈlaɪkɪŋ.",
      },
      {
        startSec: 45.6,
        endSec: 51.5,
        en: "One of my favorite things about noticing, one of my favorite strategies for discussing it, is called implementation intentions.",
        vi: "Một trong những điều tôi thích nhất về nhận biết, một trong những chiến lược tôi yêu thích để thảo luận về nó, được gọi là ý định thực hiện.",
        ipa: "wʌn ʌv maɪ ˈfeɪvərɪt θɪŋz əˈbaʊt ˈnoʊtɪsɪŋ, wʌn ʌv maɪ ˈfeɪvərɪt ˈstrætədʒiz fɔːr dɪˈskʌsɪŋ ɪt, ɪz kɔːld ˌɪmplɪmɛnˈteɪʃən ɪnˈtɛnʃənz.",
      },
    ],
  },
];

export const CURATED_SHADOWING_80: ShadowingLessonData[] = [
  ...SHADOWING_PART_1,
  ...SHADOWING_PART_2,
];

export const ALL_PRESET_SHADOWING_LESSONS: ShadowingLessonData[] = [
  ...PRESET_LINK_SHADOWING_LESSONS,
  ...CURATED_SHADOWING_80,
];
