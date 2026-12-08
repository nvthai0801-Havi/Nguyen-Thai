import { TranslationKeywordHint } from '../../types';

export interface TranslationQuestionPrompt {
  sampleQuestionEn: string;
  sampleQuestionVi: string;
  questionPattern: string;
  questionPatternVi: string;
  questionCues: TranslationKeywordHint[];
}

export const TRANSLATION_QUESTION_PROMPTS: Record<string, TranslationQuestionPrompt> = {
  "tr-a2-01": {
    "sampleQuestionEn": "What time do you usually get up?",
    "sampleQuestionVi": "Bạn thường thức dậy lúc mấy giờ?",
    "questionPattern": "What time do you usually + [verb]?",
    "questionPatternVi": "Dùng để hỏi về thời gian của một thói quen.",
    "questionCues": [
      {
        "word": "start school",
        "meaningVi": "bắt đầu đi học"
      },
      {
        "word": "leave home",
        "meaningVi": "rời khỏi nhà"
      },
      {
        "word": "have lunch",
        "meaningVi": "ăn trưa"
      },
      {
        "word": "go to bed",
        "meaningVi": "đi ngủ"
      }
    ]
  },
  "tr-a2-02": {
    "sampleQuestionEn": "Do you like reading books before bed?",
    "sampleQuestionVi": "Bạn có thích đọc sách trước khi đi ngủ không?",
    "questionPattern": "Do you like + [verb-ing]?",
    "questionPatternVi": "Dùng để hỏi sở thích cá nhân.",
    "questionCues": [
      {
        "word": "listening to music",
        "meaningVi": "nghe nhạc"
      },
      {
        "word": "watching movies",
        "meaningVi": "xem phim"
      },
      {
        "word": "playing sports",
        "meaningVi": "chơi thể thao"
      },
      {
        "word": "cooking dinner",
        "meaningVi": "nấu bữa tối"
      }
    ]
  },
  "tr-a2-03": {
    "sampleQuestionEn": "Where is your house?",
    "sampleQuestionVi": "Nhà bạn ở đâu?",
    "questionPattern": "Where is your + [noun]?",
    "questionPatternVi": "Dùng để hỏi về vị trí của vật hoặc người.",
    "questionCues": [
      {
        "word": "office",
        "meaningVi": "văn phòng"
      },
      {
        "word": "school",
        "meaningVi": "trường học"
      },
      {
        "word": "car",
        "meaningVi": "xe hơi"
      },
      {
        "word": "laptop",
        "meaningVi": "máy tính xách tay"
      }
    ]
  },
  "tr-a2-04": {
    "sampleQuestionEn": "Would you like to go to the cinema?",
    "sampleQuestionVi": "Bạn có muốn đi xem phim không?",
    "questionPattern": "Would you like to + [verb]?",
    "questionPatternVi": "Dùng để mời hoặc đề nghị ai đó làm gì.",
    "questionCues": [
      {
        "word": "have coffee",
        "meaningVi": "uống cà phê"
      },
      {
        "word": "eat out",
        "meaningVi": "đi ăn ngoài"
      },
      {
        "word": "visit a park",
        "meaningVi": "thăm công viên"
      },
      {
        "word": "play tennis",
        "meaningVi": "chơi quần vợt"
      }
    ]
  },
  "tr-a2-05": {
    "sampleQuestionEn": "How is the weather today?",
    "sampleQuestionVi": "Thời tiết hôm nay như thế nào?",
    "questionPattern": "How is the weather + [time]?",
    "questionPatternVi": "Dùng để hỏi về tình hình thời tiết.",
    "questionCues": [
      {
        "word": "in the summer",
        "meaningVi": "vào mùa hè"
      },
      {
        "word": "in Hanoi",
        "meaningVi": "ở Hà Nội"
      },
      {
        "word": "in winter",
        "meaningVi": "vào mùa đông"
      },
      {
        "word": "in the morning",
        "meaningVi": "vào buổi sáng"
      }
    ]
  },
  "tr-a2-06": {
    "sampleQuestionEn": "When do you have an English class?",
    "sampleQuestionVi": "Khi nào bạn có lớp tiếng Anh?",
    "questionPattern": "When do you have + [activity]?",
    "questionPatternVi": "Dùng để hỏi về thời điểm diễn ra hoạt động.",
    "questionCues": [
      {
        "word": "a meeting",
        "meaningVi": "một cuộc họp"
      },
      {
        "word": "an exam",
        "meaningVi": "một bài kiểm tra"
      },
      {
        "word": "a party",
        "meaningVi": "một bữa tiệc"
      },
      {
        "word": "a break",
        "meaningVi": "giờ nghỉ"
      }
    ]
  },
  "tr-a2-07": {
    "sampleQuestionEn": "Who helps you cook dinner?",
    "sampleQuestionVi": "Ai giúp bạn nấu bữa tối?",
    "questionPattern": "Who helps you + [verb]?",
    "questionPatternVi": "Dùng để hỏi về người hỗ trợ trong công việc.",
    "questionCues": [
      {
        "word": "do homework",
        "meaningVi": "làm bài tập"
      },
      {
        "word": "clean the room",
        "meaningVi": "dọn phòng"
      },
      {
        "word": "fix the car",
        "meaningVi": "sửa xe"
      },
      {
        "word": "learn English",
        "meaningVi": "học tiếng Anh"
      }
    ]
  },
  "tr-a2-08": {
    "sampleQuestionEn": "What do you need to buy?",
    "sampleQuestionVi": "Bạn cần mua cái gì?",
    "questionPattern": "What do you need to + [verb]?",
    "questionPatternVi": "Dùng để hỏi về nhu cầu của ai đó.",
    "questionCues": [
      {
        "word": "prepare",
        "meaningVi": "chuẩn bị"
      },
      {
        "word": "bring",
        "meaningVi": "mang theo"
      },
      {
        "word": "finish",
        "meaningVi": "hoàn thành"
      },
      {
        "word": "change",
        "meaningVi": "thay đổi"
      }
    ]
  },
  "tr-a2-09": {
    "sampleQuestionEn": "How much is this shirt?",
    "sampleQuestionVi": "Chiếc áo sơ mi này giá bao nhiêu?",
    "questionPattern": "How much is + [noun]?",
    "questionPatternVi": "Dùng để hỏi giá của một vật cụ thể.",
    "questionCues": [
      {
        "word": "this ticket",
        "meaningVi": "vé này"
      },
      {
        "word": "that pen",
        "meaningVi": "chiếc bút kia"
      },
      {
        "word": "the coffee",
        "meaningVi": "cốc cà phê"
      },
      {
        "word": "a burger",
        "meaningVi": "một cái bánh kẹp"
      }
    ]
  },
  "tr-a2-10": {
    "sampleQuestionEn": "Would you like some more sugar?",
    "sampleQuestionVi": "Bạn có muốn dùng thêm đường không?",
    "questionPattern": "Would you like some more + [noun]?",
    "questionPatternVi": "Dùng để mời thêm đồ ăn hoặc thức uống.",
    "questionCues": [
      {
        "word": "milk",
        "meaningVi": "sữa"
      },
      {
        "word": "ice",
        "meaningVi": "đá"
      },
      {
        "word": "water",
        "meaningVi": "nước"
      },
      {
        "word": "bread",
        "meaningVi": "bánh mì"
      }
    ]
  },
  "tr-a2-11": {
    "sampleQuestionEn": "Is this apple delicious?",
    "sampleQuestionVi": "Quả táo này có ngon không?",
    "questionPattern": "Is this + [noun] + [adjective]?",
    "questionPatternVi": "Dùng để hỏi ý kiến về chất lượng vật thể.",
    "questionCues": [
      {
        "word": "dish - spicy",
        "meaningVi": "món ăn - cay"
      },
      {
        "word": "drink - cold",
        "meaningVi": "đồ uống - lạnh"
      },
      {
        "word": "cake - sweet",
        "meaningVi": "bánh - ngọt"
      },
      {
        "word": "meal - fresh",
        "meaningVi": "bữa ăn - tươi"
      }
    ]
  },
  "tr-a2-12": {
    "sampleQuestionEn": "Do you eat meat?",
    "sampleQuestionVi": "Bạn có ăn thịt không?",
    "questionPattern": "Do you eat + [food]?",
    "questionPatternVi": "Dùng để hỏi về thói quen ăn uống.",
    "questionCues": [
      {
        "word": "seafood",
        "meaningVi": "hải sản"
      },
      {
        "word": "vegetables",
        "meaningVi": "rau củ"
      },
      {
        "word": "spicy food",
        "meaningVi": "đồ cay"
      },
      {
        "word": "fast food",
        "meaningVi": "đồ ăn nhanh"
      }
    ]
  },
  "tr-a2-13": {
    "sampleQuestionEn": "What time does the shop close?",
    "sampleQuestionVi": "Cửa hàng đóng cửa lúc mấy giờ?",
    "questionPattern": "What time does + [subject] + [verb]?",
    "questionPatternVi": "Dùng để hỏi thời gian của một sự kiện.",
    "questionCues": [
      {
        "word": "the movie start",
        "meaningVi": "phim bắt đầu"
      },
      {
        "word": "the train leave",
        "meaningVi": "tàu rời bến"
      },
      {
        "word": "the bank open",
        "meaningVi": "ngân hàng mở cửa"
      },
      {
        "word": "the game finish",
        "meaningVi": "trò chơi kết thúc"
      }
    ]
  },
  "tr-a2-14": {
    "sampleQuestionEn": "Can I try this dress on?",
    "sampleQuestionVi": "Tôi có thể mặc thử chiếc váy này không?",
    "questionPattern": "Can I try + [clothing] + on?",
    "questionPatternVi": "Dùng để xin phép thử đồ.",
    "questionCues": [
      {
        "word": "this shirt",
        "meaningVi": "chiếc áo sơ mi này"
      },
      {
        "word": "these shoes",
        "meaningVi": "đôi giày này"
      },
      {
        "word": "the jacket",
        "meaningVi": "chiếc áo khoác"
      },
      {
        "word": "the hat",
        "meaningVi": "chiếc mũ"
      }
    ]
  },
  "tr-a2-15": {
    "sampleQuestionEn": "Where do you plan to travel?",
    "sampleQuestionVi": "Bạn dự định đi du lịch ở đâu?",
    "questionPattern": "Where do you plan to + [verb]?",
    "questionPatternVi": "Dùng để hỏi về dự định.",
    "questionCues": [
      {
        "word": "study",
        "meaningVi": "học tập"
      },
      {
        "word": "work",
        "meaningVi": "làm việc"
      },
      {
        "word": "visit",
        "meaningVi": "thăm hỏi"
      },
      {
        "word": "live",
        "meaningVi": "sinh sống"
      }
    ]
  },
  "tr-a2-16": {
    "sampleQuestionEn": "Where is the train station?",
    "sampleQuestionVi": "Nhà ga ở đâu vậy?",
    "questionPattern": "Where is the + [place]?",
    "questionPatternVi": "Dùng để hỏi vị trí của một địa điểm.",
    "questionCues": [
      {
        "word": "airport",
        "meaningVi": "sân bay"
      },
      {
        "word": "bus stop",
        "meaningVi": "trạm xe buýt"
      },
      {
        "word": "hotel",
        "meaningVi": "khách sạn"
      },
      {
        "word": "hospital",
        "meaningVi": "bệnh viện"
      }
    ]
  },
  "tr-a2-17": {
    "sampleQuestionEn": "How much does this ticket cost?",
    "sampleQuestionVi": "Vé này giá bao nhiêu?",
    "questionPattern": "How much does + [thing] + cost?",
    "questionPatternVi": "Dùng để hỏi về chi phí.",
    "questionCues": [
      {
        "word": "this room",
        "meaningVi": "căn phòng này"
      },
      {
        "word": "the book",
        "meaningVi": "cuốn sách"
      },
      {
        "word": "the meal",
        "meaningVi": "bữa ăn"
      },
      {
        "word": "this tour",
        "meaningVi": "chuyến đi này"
      }
    ]
  },
  "tr-a2-18": {
    "sampleQuestionEn": "Should I take my passport?",
    "sampleQuestionVi": "Tôi có nên mang theo hộ chiếu không?",
    "questionPattern": "Should I take + [item]?",
    "questionPatternVi": "Dùng để hỏi lời khuyên mang theo đồ vật.",
    "questionCues": [
      {
        "word": "a map",
        "meaningVi": "bản đồ"
      },
      {
        "word": "an umbrella",
        "meaningVi": "chiếc ô"
      },
      {
        "word": "some money",
        "meaningVi": "tiền"
      },
      {
        "word": "the phone",
        "meaningVi": "điện thoại"
      }
    ]
  },
  "tr-a2-19": {
    "sampleQuestionEn": "Does the flight leave at 9 a.m.?",
    "sampleQuestionVi": "Chuyến bay cất cánh lúc 9 giờ sáng phải không?",
    "questionPattern": "Does the + [event] + leave at [time]?",
    "questionPatternVi": "Dùng để xác nhận thời gian khởi hành.",
    "questionCues": [
      {
        "word": "bus - 10 p.m.",
        "meaningVi": "xe buýt - 10 giờ tối"
      },
      {
        "word": "train - 8 a.m.",
        "meaningVi": "tàu - 8 giờ sáng"
      },
      {
        "word": "meeting - 2 p.m.",
        "meaningVi": "cuộc họp - 2 giờ chiều"
      },
      {
        "word": "class - 7 a.m.",
        "meaningVi": "lớp học - 7 giờ sáng"
      }
    ]
  },
  "tr-a2-20": {
    "sampleQuestionEn": "Is the hotel close to the beach?",
    "sampleQuestionVi": "Khách sạn có gần biển không?",
    "questionPattern": "Is the + [place] + close to + [landmark]?",
    "questionPatternVi": "Dùng để hỏi về khoảng cách địa lý.",
    "questionCues": [
      {
        "word": "house - park",
        "meaningVi": "nhà - công viên"
      },
      {
        "word": "office - station",
        "meaningVi": "văn phòng - nhà ga"
      },
      {
        "word": "school - mall",
        "meaningVi": "trường - trung tâm mua sắm"
      },
      {
        "word": "bank - market",
        "meaningVi": "ngân hàng - chợ"
      }
    ]
  },
  "tr-a2-21": {
    "sampleQuestionEn": "Would you like to book a single room?",
    "sampleQuestionVi": "Bạn có muốn đặt một phòng đơn không?",
    "questionPattern": "Would you like to book a + [room type]?",
    "questionPatternVi": "Dùng để hỏi về loại phòng cần đặt.",
    "questionCues": [
      {
        "word": "double room",
        "meaningVi": "phòng đôi"
      },
      {
        "word": "large room",
        "meaningVi": "phòng lớn"
      },
      {
        "word": "quiet room",
        "meaningVi": "phòng yên tĩnh"
      },
      {
        "word": "cheap room",
        "meaningVi": "phòng giá rẻ"
      }
    ]
  },
  "tr-a2-22": {
    "sampleQuestionEn": "What time do you start work?",
    "sampleQuestionVi": "Bạn bắt đầu làm việc lúc mấy giờ?",
    "questionPattern": "What time do you start + [activity]?",
    "questionPatternVi": "Dùng để hỏi thời gian bắt đầu công việc/hoạt động.",
    "questionCues": [
      {
        "word": "your meeting",
        "meaningVi": "cuộc họp của bạn"
      },
      {
        "word": "your class",
        "meaningVi": "lớp học của bạn"
      },
      {
        "word": "the project",
        "meaningVi": "dự án"
      },
      {
        "word": "the show",
        "meaningVi": "chương trình"
      }
    ]
  },
  "tr-a2-23": {
    "sampleQuestionEn": "Is he checking his emails?",
    "sampleQuestionVi": "Anh ấy đang kiểm tra email phải không?",
    "questionPattern": "Is [subject] + [verb-ing]?",
    "questionPatternVi": "Dùng để hỏi về hành động đang diễn ra.",
    "questionCues": [
      {
        "word": "she - working",
        "meaningVi": "cô ấy - đang làm việc"
      },
      {
        "word": "you - reading",
        "meaningVi": "bạn - đang đọc"
      },
      {
        "word": "they - sleeping",
        "meaningVi": "họ - đang ngủ"
      },
      {
        "word": "he - eating",
        "meaningVi": "anh ấy - đang ăn"
      }
    ]
  },
  "tr-a2-24": {
    "sampleQuestionEn": "Is this your new project?",
    "sampleQuestionVi": "Đây có phải là dự án mới của bạn không?",
    "questionPattern": "Is this your + [noun]?",
    "questionPatternVi": "Dùng để hỏi về sự sở hữu.",
    "questionCues": [
      {
        "word": "car",
        "meaningVi": "xe hơi"
      },
      {
        "word": "idea",
        "meaningVi": "ý tưởng"
      },
      {
        "word": "phone",
        "meaningVi": "điện thoại"
      },
      {
        "word": "house",
        "meaningVi": "ngôi nhà"
      }
    ]
  },
  "tr-a2-25": {
    "sampleQuestionEn": "Can you give me a hand?",
    "sampleQuestionVi": "Bạn có thể giúp tôi một tay không?",
    "questionPattern": "Can you + [verb] + me?",
    "questionPatternVi": "Dùng để nhờ vả.",
    "questionCues": [
      {
        "word": "help",
        "meaningVi": "giúp"
      },
      {
        "word": "call",
        "meaningVi": "gọi"
      },
      {
        "word": "show",
        "meaningVi": "chỉ cho"
      },
      {
        "word": "join",
        "meaningVi": "tham gia cùng"
      }
    ]
  },
  "tr-a2-26": {
    "sampleQuestionEn": "When is your meeting?",
    "sampleQuestionVi": "Cuộc họp của bạn khi nào?",
    "questionPattern": "When is your + [event]?",
    "questionPatternVi": "Dùng để hỏi thời gian sự kiện.",
    "questionCues": [
      {
        "word": "presentation",
        "meaningVi": "bài thuyết trình"
      },
      {
        "word": "interview",
        "meaningVi": "buổi phỏng vấn"
      },
      {
        "word": "party",
        "meaningVi": "bữa tiệc"
      },
      {
        "word": "flight",
        "meaningVi": "chuyến bay"
      }
    ]
  },
  "tr-a2-27": {
    "sampleQuestionEn": "Does she work for a big company?",
    "sampleQuestionVi": "Cô ấy có làm việc cho một công ty lớn không?",
    "questionPattern": "Does [subject] work for + [type]?",
    "questionPatternVi": "Dùng để hỏi về nơi làm việc.",
    "questionCues": [
      {
        "word": "a new shop",
        "meaningVi": "một cửa hàng mới"
      },
      {
        "word": "a school",
        "meaningVi": "một ngôi trường"
      },
      {
        "word": "a local bank",
        "meaningVi": "một ngân hàng địa phương"
      },
      {
        "word": "the company",
        "meaningVi": "công ty đó"
      }
    ]
  },
  "tr-a2-28": {
    "sampleQuestionEn": "Do you need to submit the report?",
    "sampleQuestionVi": "Bạn có cần nộp bản báo cáo không?",
    "questionPattern": "Do you need to + [verb] + [noun]?",
    "questionPatternVi": "Dùng để hỏi về nhiệm vụ công việc.",
    "questionCues": [
      {
        "word": "finish the task",
        "meaningVi": "hoàn thành nhiệm vụ"
      },
      {
        "word": "check the data",
        "meaningVi": "kiểm tra dữ liệu"
      },
      {
        "word": "send the email",
        "meaningVi": "gửi email"
      },
      {
        "word": "print the form",
        "meaningVi": "in mẫu đơn"
      }
    ]
  },
  "tr-a2-29": {
    "sampleQuestionEn": "Can your computer connect to the internet?",
    "sampleQuestionVi": "Máy tính của bạn có kết nối được internet không?",
    "questionPattern": "Can your [device] + [verb]?",
    "questionPatternVi": "Dùng để hỏi về khả năng của thiết bị.",
    "questionCues": [
      {
        "word": "phone - start",
        "meaningVi": "điện thoại - khởi động"
      },
      {
        "word": "printer - print",
        "meaningVi": "máy in - in"
      },
      {
        "word": "camera - record",
        "meaningVi": "máy ảnh - ghi hình"
      },
      {
        "word": "app - open",
        "meaningVi": "ứng dụng - mở"
      }
    ]
  },
  "tr-a2-30": {
    "sampleQuestionEn": "Can you help me install this app?",
    "sampleQuestionVi": "Bạn có thể giúp tôi cài ứng dụng này không?",
    "questionPattern": "Can you help me + [verb]?",
    "questionPatternVi": "Dùng để nhờ giúp đỡ kỹ thuật.",
    "questionCues": [
      {
        "word": "update the software",
        "meaningVi": "cập nhật phần mềm"
      },
      {
        "word": "fix the mouse",
        "meaningVi": "sửa con chuột"
      },
      {
        "word": "save the file",
        "meaningVi": "lưu tệp"
      },
      {
        "word": "find the password",
        "meaningVi": "tìm mật khẩu"
      }
    ]
  },
  "tr-a2-31": {
    "sampleQuestionEn": "Is your phone battery running low?",
    "sampleQuestionVi": "Pin điện thoại của bạn sắp hết phải không?",
    "questionPattern": "Is your [device] + [state]?",
    "questionPatternVi": "Dùng để hỏi trạng thái của thiết bị.",
    "questionCues": [
      {
        "word": "laptop - hot",
        "meaningVi": "máy tính - nóng"
      },
      {
        "word": "internet - slow",
        "meaningVi": "internet - chậm"
      },
      {
        "word": "camera - broken",
        "meaningVi": "máy ảnh - hỏng"
      },
      {
        "word": "screen - bright",
        "meaningVi": "màn hình - sáng"
      }
    ]
  },
  "tr-a2-32": {
    "sampleQuestionEn": "Should I charge my phone using this cable?",
    "sampleQuestionVi": "Tôi có nên sạc điện thoại bằng cáp này không?",
    "questionPattern": "Should I + [verb] + [noun]?",
    "questionPatternVi": "Dùng để hỏi về cách sử dụng công cụ.",
    "questionCues": [
      {
        "word": "open - folder",
        "meaningVi": "mở - thư mục"
      },
      {
        "word": "clean - screen",
        "meaningVi": "làm sạch - màn hình"
      },
      {
        "word": "restart - computer",
        "meaningVi": "khởi động lại - máy tính"
      },
      {
        "word": "download - file",
        "meaningVi": "tải xuống - tệp"
      }
    ]
  },
  "tr-a2-33": {
    "sampleQuestionEn": "Where do you usually save your files?",
    "sampleQuestionVi": "Bạn thường lưu tệp ở đâu?",
    "questionPattern": "Where do you usually + [verb] + [noun]?",
    "questionPatternVi": "Dùng để hỏi thói quen lưu trữ dữ liệu.",
    "questionCues": [
      {
        "word": "keep - photos",
        "meaningVi": "giữ - ảnh"
      },
      {
        "word": "store - data",
        "meaningVi": "lưu trữ - dữ liệu"
      },
      {
        "word": "hide - password",
        "meaningVi": "giấu - mật khẩu"
      },
      {
        "word": "find - info",
        "meaningVi": "tìm - thông tin"
      }
    ]
  },
  "tr-a2-34": {
    "sampleQuestionEn": "Is your password too short?",
    "sampleQuestionVi": "Mật khẩu của bạn có quá ngắn không?",
    "questionPattern": "Is your + [noun] + too + [adjective]?",
    "questionPatternVi": "Dùng để hỏi về tính chất của thông tin/thiết bị.",
    "questionCues": [
      {
        "word": "screen - small",
        "meaningVi": "màn hình - nhỏ"
      },
      {
        "word": "phone - old",
        "meaningVi": "điện thoại - cũ"
      },
      {
        "word": "file - large",
        "meaningVi": "tệp - lớn"
      },
      {
        "word": "cable - long",
        "meaningVi": "cáp - dài"
      }
    ]
  },
  "tr-a2-35": {
    "sampleQuestionEn": "Have you updated the software yet?",
    "sampleQuestionVi": "Bạn đã cập nhật phần mềm chưa?",
    "questionPattern": "Have you + [verb-past participle] + yet?",
    "questionPatternVi": "Dùng để hỏi xem việc gì đã xong chưa.",
    "questionCues": [
      {
        "word": "finished - report",
        "meaningVi": "xong - báo cáo"
      },
      {
        "word": "sent - email",
        "meaningVi": "gửi - email"
      },
      {
        "word": "bought - ticket",
        "meaningVi": "mua - vé"
      },
      {
        "word": "called - manager",
        "meaningVi": "gọi - quản lý"
      }
    ]
  },
  "tr-a2-36": {
    "sampleQuestionEn": "Is the internet speed slow here?",
    "sampleQuestionVi": "Tốc độ internet ở đây có chậm không?",
    "questionPattern": "Is the + [thing] + [adjective] + here?",
    "questionPatternVi": "Dùng để hỏi về chất lượng dịch vụ tại nơi ở.",
    "questionCues": [
      {
        "word": "room - cold",
        "meaningVi": "phòng - lạnh"
      },
      {
        "word": "food - spicy",
        "meaningVi": "đồ ăn - cay"
      },
      {
        "word": "place - noisy",
        "meaningVi": "nơi - ồn ào"
      },
      {
        "word": "service - bad",
        "meaningVi": "dịch vụ - tệ"
      }
    ]
  },
  "tr-a2-37": {
    "sampleQuestionEn": "Do you want to apply for this position?",
    "sampleQuestionVi": "Bạn có muốn ứng tuyển vào vị trí này không?",
    "questionPattern": "Do you want to apply for + [noun]?",
    "questionPatternVi": "Dùng để hỏi về nguyện vọng công việc.",
    "questionCues": [
      {
        "word": "a new job",
        "meaningVi": "công việc mới"
      },
      {
        "word": "that course",
        "meaningVi": "khóa học đó"
      },
      {
        "word": "the promotion",
        "meaningVi": "sự thăng chức"
      },
      {
        "word": "the vacancy",
        "meaningVi": "vị trí tuyển dụng"
      }
    ]
  },
  "tr-a2-38": {
    "sampleQuestionEn": "Do you have any work experience?",
    "sampleQuestionVi": "Bạn có kinh nghiệm làm việc nào không?",
    "questionPattern": "Do you have any + [noun]?",
    "questionPatternVi": "Dùng để hỏi về thông tin kinh nghiệm.",
    "questionCues": [
      {
        "word": "new ideas",
        "meaningVi": "ý tưởng mới"
      },
      {
        "word": "free time",
        "meaningVi": "thời gian rảnh"
      },
      {
        "word": "more questions",
        "meaningVi": "thêm câu hỏi"
      },
      {
        "word": "the documents",
        "meaningVi": "tài liệu"
      }
    ]
  },
  "tr-a2-39": {
    "sampleQuestionEn": "Do you have to work overtime today?",
    "sampleQuestionVi": "Hôm nay bạn có phải làm thêm giờ không?",
    "questionPattern": "Do you have to + [verb] + today?",
    "questionPatternVi": "Dùng để hỏi về nghĩa vụ phải làm.",
    "questionCues": [
      {
        "word": "finish - project",
        "meaningVi": "hoàn thành - dự án"
      },
      {
        "word": "attend - meeting",
        "meaningVi": "tham dự - cuộc họp"
      },
      {
        "word": "send - report",
        "meaningVi": "gửi - báo cáo"
      },
      {
        "word": "call - boss",
        "meaningVi": "gọi - sếp"
      }
    ]
  },
  "tr-a2-40": {
    "sampleQuestionEn": "Will the meeting start at 9 a.m.?",
    "sampleQuestionVi": "Cuộc họp sẽ bắt đầu lúc 9 giờ sáng phải không?",
    "questionPattern": "Will the + [event] + start at [time]?",
    "questionPatternVi": "Dùng để xác nhận thời gian tương lai.",
    "questionCues": [
      {
        "word": "class - 8 a.m.",
        "meaningVi": "lớp học - 8 giờ sáng"
      },
      {
        "word": "show - 7 p.m.",
        "meaningVi": "chương trình - 7 giờ tối"
      },
      {
        "word": "train - 10 a.m.",
        "meaningVi": "tàu - 10 giờ sáng"
      },
      {
        "word": "lunch - 12 p.m.",
        "meaningVi": "bữa trưa - 12 giờ trưa"
      }
    ]
  },
  "tr-a2-41": {
    "sampleQuestionEn": "Can you send me an email?",
    "sampleQuestionVi": "Bạn có thể gửi email cho tôi không?",
    "questionPattern": "Can you send me + [noun]?",
    "questionPatternVi": "Dùng để yêu cầu gửi thông tin.",
    "questionCues": [
      {
        "word": "the address",
        "meaningVi": "địa chỉ"
      },
      {
        "word": "your number",
        "meaningVi": "số điện thoại"
      },
      {
        "word": "the report",
        "meaningVi": "bản báo cáo"
      },
      {
        "word": "the details",
        "meaningVi": "chi tiết"
      }
    ]
  },
  "tr-a2-42": {
    "sampleQuestionEn": "Is your boss a kind person?",
    "sampleQuestionVi": "Sếp của bạn là người tốt bụng phải không?",
    "questionPattern": "Is your [person] + [adjective]?",
    "questionPatternVi": "Dùng để hỏi tính cách của người khác.",
    "questionCues": [
      {
        "word": "teacher - smart",
        "meaningVi": "giáo viên - thông minh"
      },
      {
        "word": "friend - funny",
        "meaningVi": "bạn - vui tính"
      },
      {
        "word": "manager - busy",
        "meaningVi": "quản lý - bận rộn"
      },
      {
        "word": "colleague - helpful",
        "meaningVi": "đồng nghiệp - hay giúp đỡ"
      }
    ]
  },
  "tr-a2-43": {
    "sampleQuestionEn": "Are you looking for a new job?",
    "sampleQuestionVi": "Bạn đang tìm kiếm một công việc mới phải không?",
    "questionPattern": "Are you looking for + [noun]?",
    "questionPatternVi": "Dùng để hỏi về dự định tìm kiếm.",
    "questionCues": [
      {
        "word": "the office",
        "meaningVi": "văn phòng"
      },
      {
        "word": "a cheaper car",
        "meaningVi": "xe hơi rẻ hơn"
      },
      {
        "word": "new software",
        "meaningVi": "phần mềm mới"
      },
      {
        "word": "a hotel",
        "meaningVi": "một khách sạn"
      }
    ]
  },
  "tr-a2-44": {
    "sampleQuestionEn": "Do you have a new project?",
    "sampleQuestionVi": "Bạn có dự án mới không?",
    "questionPattern": "Do you have a + [noun]?",
    "questionPatternVi": "Dùng để hỏi về sự sở hữu vật mới.",
    "questionCues": [
      {
        "word": "new goal",
        "meaningVi": "mục tiêu mới"
      },
      {
        "word": "big plan",
        "meaningVi": "kế hoạch lớn"
      },
      {
        "word": "good idea",
        "meaningVi": "ý tưởng hay"
      },
      {
        "word": "free day",
        "meaningVi": "ngày rảnh"
      }
    ]
  },
  "tr-a2-45": {
    "sampleQuestionEn": "Can I book an appointment with a doctor?",
    "sampleQuestionVi": "Tôi có thể đặt lịch hẹn với bác sĩ được không?",
    "questionPattern": "Can I book an appointment with [person/specialist]?",
    "questionPatternVi": "Dùng để yêu cầu đặt lịch hẹn với ai đó.",
    "questionCues": [
      {
        "word": "a dentist",
        "meaningVi": "nha sĩ"
      },
      {
        "word": "a specialist",
        "meaningVi": "bác sĩ chuyên khoa"
      },
      {
        "word": "a nurse",
        "meaningVi": "y tá"
      },
      {
        "word": "a doctor",
        "meaningVi": "bác sĩ"
      }
    ]
  },
  "tr-a2-46": {
    "sampleQuestionEn": "Could you get me some medicine for my cold?",
    "sampleQuestionVi": "Bạn có thể lấy giúp tôi thuốc trị cảm lạnh được không?",
    "questionPattern": "Could you get me some [item] for [ailment]?",
    "questionPatternVi": "Dùng để nhờ ai đó lấy giúp đồ dùng/thuốc cho bệnh trạng.",
    "questionCues": [
      {
        "word": "painkillers",
        "meaningVi": "thuốc giảm đau"
      },
      {
        "word": "cough syrup",
        "meaningVi": "siro ho"
      },
      {
        "word": "vitamins",
        "meaningVi": "vitamin"
      },
      {
        "word": "bandages",
        "meaningVi": "băng cá nhân"
      }
    ]
  },
  "tr-a2-47": {
    "sampleQuestionEn": "How long have you had that headache?",
    "sampleQuestionVi": "Bạn bị đau đầu bao lâu rồi?",
    "questionPattern": "How long have you had [symptom]?",
    "questionPatternVi": "Dùng để hỏi về thời gian kéo dài của một triệu chứng.",
    "questionCues": [
      {
        "word": "a fever",
        "meaningVi": "sốt"
      },
      {
        "word": "a sore throat",
        "meaningVi": "đau họng"
      },
      {
        "word": "an allergy",
        "meaningVi": "dị ứng"
      },
      {
        "word": "a stomachache",
        "meaningVi": "đau bụng"
      }
    ]
  },
  "tr-a2-48": {
    "sampleQuestionEn": "How often should I take this medicine?",
    "sampleQuestionVi": "Tôi nên uống thuốc này bao lâu một lần?",
    "questionPattern": "How often should I take [medicine]?",
    "questionPatternVi": "Dùng để hỏi về tần suất sử dụng thuốc.",
    "questionCues": [
      {
        "word": "this pill",
        "meaningVi": "viên thuốc này"
      },
      {
        "word": "this syrup",
        "meaningVi": "loại siro này"
      },
      {
        "word": "this supplement",
        "meaningVi": "thực phẩm bổ sung này"
      },
      {
        "word": "this ointment",
        "meaningVi": "thuốc bôi này"
      }
    ]
  },
  "tr-a2-49": {
    "sampleQuestionEn": "Where is the nearest hospital?",
    "sampleQuestionVi": "Bệnh viện gần nhất ở đâu?",
    "questionPattern": "Where is the nearest [facility]?",
    "questionPatternVi": "Dùng để hỏi vị trí của các cơ sở công cộng gần nhất.",
    "questionCues": [
      {
        "word": "clinic",
        "meaningVi": "phòng khám"
      },
      {
        "word": "pharmacy",
        "meaningVi": "hiệu thuốc"
      },
      {
        "word": "dentist office",
        "meaningVi": "phòng nha"
      },
      {
        "word": "emergency room",
        "meaningVi": "phòng cấp cứu"
      }
    ]
  },
  "tr-a2-50": {
    "sampleQuestionEn": "Are you allergic to anything?",
    "sampleQuestionVi": "Bạn có bị dị ứng với thứ gì không?",
    "questionPattern": "Are you allergic to [substance]?",
    "questionPatternVi": "Dùng để hỏi về các tác nhân gây dị ứng.",
    "questionCues": [
      {
        "word": "seafood",
        "meaningVi": "hải sản"
      },
      {
        "word": "pollen",
        "meaningVi": "phấn hoa"
      },
      {
        "word": "dairy",
        "meaningVi": "sữa"
      },
      {
        "word": "dust",
        "meaningVi": "bụi"
      }
    ]
  },
  "tr-a2-51": {
    "sampleQuestionEn": "Should I get some rest?",
    "sampleQuestionVi": "Tôi có nên nghỉ ngơi không?",
    "questionPattern": "Should I [action]?",
    "questionPatternVi": "Dùng để xin lời khuyên.",
    "questionCues": [
      {
        "word": "see a doctor",
        "meaningVi": "đi khám bác sĩ"
      },
      {
        "word": "take a break",
        "meaningVi": "nghỉ giải lao"
      },
      {
        "word": "sleep more",
        "meaningVi": "ngủ nhiều hơn"
      },
      {
        "word": "exercise less",
        "meaningVi": "tập ít hơn"
      }
    ]
  },
  "tr-a2-52": {
    "sampleQuestionEn": "Is there a pharmacy nearby?",
    "sampleQuestionVi": "Có hiệu thuốc nào gần đây không?",
    "questionPattern": "Is there a [facility] nearby?",
    "questionPatternVi": "Dùng để hỏi về sự hiện diện của một địa điểm ở gần đó.",
    "questionCues": [
      {
        "word": "hospital",
        "meaningVi": "bệnh viện"
      },
      {
        "word": "dentist",
        "meaningVi": "nha sĩ"
      },
      {
        "word": "health center",
        "meaningVi": "trung tâm y tế"
      },
      {
        "word": "optician",
        "meaningVi": "cửa hàng kính mắt"
      }
    ]
  },
  "tr-a2-53": {
    "sampleQuestionEn": "How are you doing today?",
    "sampleQuestionVi": "Hôm nay bạn thế nào?",
    "questionPattern": "How are you [time phrase]?",
    "questionPatternVi": "Dùng để hỏi thăm sức khỏe/tâm trạng.",
    "questionCues": [
      {
        "word": "doing lately",
        "meaningVi": "dạo này thế nào"
      },
      {
        "word": "feeling today",
        "meaningVi": "hôm nay cảm thấy sao"
      },
      {
        "word": "doing this week",
        "meaningVi": "tuần này thế nào"
      },
      {
        "word": "doing since we met",
        "meaningVi": "từ khi gặp nhau thế nào"
      }
    ]
  },
  "tr-a2-54": {
    "sampleQuestionEn": "Would you like to go to the cinema with me?",
    "sampleQuestionVi": "Bạn có muốn đi xem phim với tôi không?",
    "questionPattern": "Would you like to [verb] with me?",
    "questionPatternVi": "Dùng để rủ rê ai đó cùng làm gì.",
    "questionCues": [
      {
        "word": "grab dinner",
        "meaningVi": "đi ăn tối"
      },
      {
        "word": "study",
        "meaningVi": "học bài"
      },
      {
        "word": "play tennis",
        "meaningVi": "chơi quần vợt"
      },
      {
        "word": "go shopping",
        "meaningVi": "đi mua sắm"
      }
    ]
  },
  "tr-a2-55": {
    "sampleQuestionEn": "Are you busy this weekend?",
    "sampleQuestionVi": "Cuối tuần này bạn có bận không?",
    "questionPattern": "Are you busy [time period]?",
    "questionPatternVi": "Dùng để hỏi về thời gian biểu.",
    "questionCues": [
      {
        "word": "tomorrow evening",
        "meaningVi": "tối mai"
      },
      {
        "word": "on Sunday",
        "meaningVi": "vào chủ nhật"
      },
      {
        "word": "this afternoon",
        "meaningVi": "chiều nay"
      },
      {
        "word": "at the moment",
        "meaningVi": "ngay lúc này"
      }
    ]
  },
  "tr-a2-56": {
    "sampleQuestionEn": "Could you have a great day?",
    "sampleQuestionVi": "Chúc bạn một ngày tốt lành nhé?",
    "questionPattern": "Can you have a [adjective] day?",
    "questionPatternVi": "Dùng để hỏi/chúc ai đó có một ngày như thế nào.",
    "questionCues": [
      {
        "word": "wonderful",
        "meaningVi": "tuyệt vời"
      },
      {
        "word": "relaxing",
        "meaningVi": "thư giãn"
      },
      {
        "word": "productive",
        "meaningVi": "hiệu quả"
      },
      {
        "word": "lovely",
        "meaningVi": "đáng yêu"
      }
    ]
  },
  "tr-a2-57": {
    "sampleQuestionEn": "Excuse me, can I get past?",
    "sampleQuestionVi": "Xin lỗi, tôi đi qua được không?",
    "questionPattern": "Excuse me, may I [action]?",
    "questionPatternVi": "Dùng để xin phép làm gì đó lịch sự.",
    "questionCues": [
      {
        "word": "sit here",
        "meaningVi": "ngồi đây"
      },
      {
        "word": "open the window",
        "meaningVi": "mở cửa sổ"
      },
      {
        "word": "use the pen",
        "meaningVi": "dùng cái bút"
      },
      {
        "word": "ask a question",
        "meaningVi": "hỏi một câu"
      }
    ]
  },
  "tr-a2-58": {
    "sampleQuestionEn": "Would you like a drink?",
    "sampleQuestionVi": "Bạn có muốn dùng đồ uống không?",
    "questionPattern": "Would you like some [item]?",
    "questionPatternVi": "Dùng để mời ai đó cái gì.",
    "questionCues": [
      {
        "word": "coffee",
        "meaningVi": "cà phê"
      },
      {
        "word": "water",
        "meaningVi": "nước lọc"
      },
      {
        "word": "tea",
        "meaningVi": "trà"
      },
      {
        "word": "juice",
        "meaningVi": "nước ép"
      }
    ]
  },
  "tr-a2-59": {
    "sampleQuestionEn": "Do you really like this party?",
    "sampleQuestionVi": "Bạn thực sự thích bữa tiệc này sao?",
    "questionPattern": "Do you really like [event/object]?",
    "questionPatternVi": "Dùng để xác nhận sở thích.",
    "questionCues": [
      {
        "word": "this music",
        "meaningVi": "nhạc này"
      },
      {
        "word": "the food",
        "meaningVi": "đồ ăn"
      },
      {
        "word": "this weather",
        "meaningVi": "thời tiết này"
      },
      {
        "word": "your new job",
        "meaningVi": "công việc mới"
      }
    ]
  },
  "tr-a2-60": {
    "sampleQuestionEn": "Can I thank you for your help?",
    "sampleQuestionVi": "Tôi có thể cảm ơn bạn vì sự giúp đỡ này không?",
    "questionPattern": "Can I thank you for [action]?",
    "questionPatternVi": "Dùng để bày tỏ lòng biết ơn.",
    "questionCues": [
      {
        "word": "the advice",
        "meaningVi": "lời khuyên"
      },
      {
        "word": "your time",
        "meaningVi": "thời gian của bạn"
      },
      {
        "word": "the gift",
        "meaningVi": "món quà"
      },
      {
        "word": "your support",
        "meaningVi": "sự ủng hộ"
      }
    ]
  },
  "tr-b1-01": {
    "sampleQuestionEn": "Have you seen him since he moved?",
    "sampleQuestionVi": "Bạn đã gặp anh ấy kể từ khi anh ấy chuyển đi chưa?",
    "questionPattern": "Have you [past participle] since [event]?",
    "questionPatternVi": "Dùng để hỏi về sự việc từ một thời điểm trong quá khứ.",
    "questionCues": [
      {
        "word": "called her",
        "meaningVi": "gọi cô ấy"
      },
      {
        "word": "visited them",
        "meaningVi": "thăm họ"
      },
      {
        "word": "written to him",
        "meaningVi": "viết thư cho anh ấy"
      },
      {
        "word": "spoken to them",
        "meaningVi": "nói chuyện với họ"
      }
    ]
  },
  "tr-b1-02": {
    "sampleQuestionEn": "If you had more time, what would you learn?",
    "sampleQuestionVi": "Nếu có nhiều thời gian hơn, bạn sẽ học gì?",
    "questionPattern": "If you had [resource], what would you [verb]?",
    "questionPatternVi": "Dùng để hỏi về dự định giả định.",
    "questionCues": [
      {
        "word": "more money",
        "meaningVi": "nhiều tiền hơn"
      },
      {
        "word": "the chance",
        "meaningVi": "cơ hội"
      },
      {
        "word": "the ability",
        "meaningVi": "khả năng"
      },
      {
        "word": "more space",
        "meaningVi": "không gian rộng hơn"
      }
    ]
  },
  "tr-b1-03": {
    "sampleQuestionEn": "Did you have to cancel the meeting?",
    "sampleQuestionVi": "Bạn đã phải hủy cuộc họp phải không?",
    "questionPattern": "Did you have to [verb] because of [reason]?",
    "questionPatternVi": "Dùng để hỏi về lý do của một hành động bắt buộc.",
    "questionCues": [
      {
        "word": "leave early",
        "meaningVi": "về sớm"
      },
      {
        "word": "change plans",
        "meaningVi": "đổi kế hoạch"
      },
      {
        "word": "skip class",
        "meaningVi": "nghỉ học"
      },
      {
        "word": "postpone the trip",
        "meaningVi": "hoãn chuyến đi"
      }
    ]
  },
  "tr-b1-04": {
    "sampleQuestionEn": "Have you ever thought about changing your diet?",
    "sampleQuestionVi": "Bạn đã bao giờ nghĩ đến việc thay đổi chế độ ăn chưa?",
    "questionPattern": "Have you ever thought about [gerund]?",
    "questionPatternVi": "Dùng để hỏi về suy nghĩ/dự định lâu dài.",
    "questionCues": [
      {
        "word": "learning a language",
        "meaningVi": "học ngoại ngữ"
      },
      {
        "word": "quitting smoking",
        "meaningVi": "bỏ hút thuốc"
      },
      {
        "word": "traveling alone",
        "meaningVi": "đi du lịch một mình"
      },
      {
        "word": "buying a house",
        "meaningVi": "mua nhà"
      }
    ]
  },
  "tr-b1-05": {
    "sampleQuestionEn": "Is that the friend you haven't seen for years?",
    "sampleQuestionVi": "Đó có phải người bạn mà bạn đã không gặp nhiều năm không?",
    "questionPattern": "Is that the [person] you haven't [verb] for [time]?",
    "questionPatternVi": "Dùng để xác nhận danh tính người quen.",
    "questionCues": [
      {
        "word": "colleague",
        "meaningVi": "đồng nghiệp"
      },
      {
        "word": "teacher",
        "meaningVi": "giáo viên"
      },
      {
        "word": "neighbor",
        "meaningVi": "hàng xóm"
      },
      {
        "word": "relative",
        "meaningVi": "người thân"
      }
    ]
  },
  "tr-b1-06": {
    "sampleQuestionEn": "Could you help me clean up?",
    "sampleQuestionVi": "Bạn có thể giúp tôi dọn dẹp không?",
    "questionPattern": "Could you help me [verb] before [event]?",
    "questionPatternVi": "Dùng để nhờ giúp đỡ trước sự kiện nào đó.",
    "questionCues": [
      {
        "word": "cook",
        "meaningVi": "nấu ăn"
      },
      {
        "word": "prepare the room",
        "meaningVi": "chuẩn bị phòng"
      },
      {
        "word": "finish the task",
        "meaningVi": "hoàn thành nhiệm vụ"
      },
      {
        "word": "decorate",
        "meaningVi": "trang trí"
      }
    ]
  },
  "tr-b1-07": {
    "sampleQuestionEn": "How long have you studied here?",
    "sampleQuestionVi": "Bạn đã học ở đây bao lâu rồi?",
    "questionPattern": "How long have you [verb-ed] since [event]?",
    "questionPatternVi": "Dùng để hỏi về thời lượng một việc đã xảy ra.",
    "questionCues": [
      {
        "word": "worked",
        "meaningVi": "làm việc"
      },
      {
        "word": "lived",
        "meaningVi": "sống"
      },
      {
        "word": "practiced",
        "meaningVi": "luyện tập"
      },
      {
        "word": "trained",
        "meaningVi": "đào tạo"
      }
    ]
  },
  "tr-b1-08": {
    "sampleQuestionEn": "Would you like to order the fish?",
    "sampleQuestionVi": "Bạn có muốn gọi món cá không?",
    "questionPattern": "Would you like to order [dish] with [side dish]?",
    "questionPatternVi": "Dùng để gọi món ăn tại nhà hàng.",
    "questionCues": [
      {
        "word": "steak",
        "meaningVi": "bít tết"
      },
      {
        "word": "salad",
        "meaningVi": "sa lát"
      },
      {
        "word": "pasta",
        "meaningVi": "mỳ ý"
      },
      {
        "word": "soup",
        "meaningVi": "súp"
      }
    ]
  },
  "tr-b1-09": {
    "sampleQuestionEn": "Does this dish contain any nuts?",
    "sampleQuestionVi": "Món này có chứa các loại hạt không?",
    "questionPattern": "Does this dish contain any [ingredient]?",
    "questionPatternVi": "Dùng để hỏi về thành phần món ăn.",
    "questionCues": [
      {
        "word": "seafood",
        "meaningVi": "hải sản"
      },
      {
        "word": "dairy",
        "meaningVi": "sữa"
      },
      {
        "word": "gluten",
        "meaningVi": "chất bột mì"
      },
      {
        "word": "meat",
        "meaningVi": "thịt"
      }
    ]
  },
  "tr-b1-10": {
    "sampleQuestionEn": "Are you looking for a shirt?",
    "sampleQuestionVi": "Bạn đang tìm áo sơ mi à?",
    "questionPattern": "Are you looking for a [item] that fits?",
    "questionPatternVi": "Dùng để hỏi về nhu cầu mua sắm.",
    "questionCues": [
      {
        "word": "dress",
        "meaningVi": "váy"
      },
      {
        "word": "pair of shoes",
        "meaningVi": "đôi giày"
      },
      {
        "word": "jacket",
        "meaningVi": "áo khoác"
      },
      {
        "word": "pair of pants",
        "meaningVi": "chiếc quần"
      }
    ]
  },
  "tr-b1-11": {
    "sampleQuestionEn": "If it doesn't work, can I return it?",
    "sampleQuestionVi": "Nếu nó không hoạt động, tôi có thể trả lại không?",
    "questionPattern": "If it doesn't [verb], can I [action]?",
    "questionPatternVi": "Dùng để hỏi về chính sách đổi trả.",
    "questionCues": [
      {
        "word": "fit",
        "meaningVi": "vừa vặn"
      },
      {
        "word": "look right",
        "meaningVi": "trông ổn"
      },
      {
        "word": "suit me",
        "meaningVi": "hợp với tôi"
      },
      {
        "word": "start",
        "meaningVi": "khởi động"
      }
    ]
  },
  "tr-b1-12": {
    "sampleQuestionEn": "Is this dress on sale?",
    "sampleQuestionVi": "Chiếc váy này có đang giảm giá không?",
    "questionPattern": "Is this [item] included in the sale?",
    "questionPatternVi": "Dùng để hỏi về chương trình khuyến mãi.",
    "questionCues": [
      {
        "word": "shirt",
        "meaningVi": "áo sơ mi"
      },
      {
        "word": "hat",
        "meaningVi": "mũ"
      },
      {
        "word": "belt",
        "meaningVi": "thắt lưng"
      },
      {
        "word": "coat",
        "meaningVi": "áo khoác"
      }
    ]
  },
  "tr-b1-13": {
    "sampleQuestionEn": "Can I pay by card?",
    "sampleQuestionVi": "Tôi có thể thanh toán bằng thẻ được không?",
    "questionPattern": "Can I pay by [method]?",
    "questionPatternVi": "Dùng để hỏi về hình thức thanh toán.",
    "questionCues": [
      {
        "word": "cash",
        "meaningVi": "tiền mặt"
      },
      {
        "word": "check",
        "meaningVi": "séc"
      },
      {
        "word": "digital wallet",
        "meaningVi": "ví điện tử"
      },
      {
        "word": "bank transfer",
        "meaningVi": "chuyển khoản"
      }
    ]
  },
  "tr-b1-14": {
    "sampleQuestionEn": "Does the dish taste good?",
    "sampleQuestionVi": "Món ăn này có ngon không?",
    "questionPattern": "Does [subject] taste better than expected?",
    "questionPatternVi": "Dùng để nhận xét về hương vị.",
    "questionCues": [
      {
        "word": "the soup",
        "meaningVi": "món súp"
      },
      {
        "word": "the main course",
        "meaningVi": "món chính"
      },
      {
        "word": "the dessert",
        "meaningVi": "món tráng miệng"
      },
      {
        "word": "the sauce",
        "meaningVi": "nước sốt"
      }
    ]
  },
  "tr-b1-15": {
    "sampleQuestionEn": "Could you show me the way?",
    "sampleQuestionVi": "Bạn có thể chỉ đường cho tôi không?",
    "questionPattern": "Could you show me the way to [location]?",
    "questionPatternVi": "Dùng để hỏi đường.",
    "questionCues": [
      {
        "word": "bus stop",
        "meaningVi": "bến xe buýt"
      },
      {
        "word": "city hall",
        "meaningVi": "tòa thị chính"
      },
      {
        "word": "library",
        "meaningVi": "thư viện"
      },
      {
        "word": "park",
        "meaningVi": "công viên"
      }
    ]
  },
  "tr-b1-16": {
    "sampleQuestionEn": "Have you booked a room yet?",
    "sampleQuestionVi": "Bạn đã đặt phòng chưa?",
    "questionPattern": "Have you booked a [room type] under your name?",
    "questionPatternVi": "Dùng để xác nhận việc đặt phòng khách sạn.",
    "questionCues": [
      {
        "word": "double room",
        "meaningVi": "phòng đôi"
      },
      {
        "word": "suite",
        "meaningVi": "phòng hạng sang"
      },
      {
        "word": "king room",
        "meaningVi": "phòng giường lớn"
      },
      {
        "word": "twin room",
        "meaningVi": "phòng hai giường"
      }
    ]
  },
  "tr-b1-17": {
    "sampleQuestionEn": "Was your flight delayed?",
    "sampleQuestionVi": "Chuyến bay của bạn có bị hoãn không?",
    "questionPattern": "Was your [transport] delayed because of [reason]?",
    "questionPatternVi": "Dùng để hỏi về sự cố chậm trễ.",
    "questionCues": [
      {
        "word": "train",
        "meaningVi": "tàu hỏa"
      },
      {
        "word": "bus",
        "meaningVi": "xe buýt"
      },
      {
        "word": "ferry",
        "meaningVi": "phà"
      },
      {
        "word": "taxi",
        "meaningVi": "xe taxi"
      }
    ]
  },
  "tr-b1-18": {
    "sampleQuestionEn": "Can you find your luggage?",
    "sampleQuestionVi": "Bạn có tìm thấy hành lý của mình không?",
    "questionPattern": "Can you find your [item] on the carousel?",
    "questionPatternVi": "Dùng để hỏi về việc nhận hành lý.",
    "questionCues": [
      {
        "word": "suitcase",
        "meaningVi": "vali"
      },
      {
        "word": "backpack",
        "meaningVi": "ba lô"
      },
      {
        "word": "bag",
        "meaningVi": "túi xách"
      },
      {
        "word": "package",
        "meaningVi": "kiện hàng"
      }
    ]
  },
  "tr-b1-19": {
    "sampleQuestionEn": "Should I take the bus?",
    "sampleQuestionVi": "Tôi nên đi xe buýt không?",
    "questionPattern": "Should I take the [transport] or the [transport]?",
    "questionPatternVi": "Dùng để xin lời khuyên về phương tiện.",
    "questionCues": [
      {
        "word": "train",
        "meaningVi": "tàu hỏa"
      },
      {
        "word": "subway",
        "meaningVi": "tàu điện ngầm"
      },
      {
        "word": "taxi",
        "meaningVi": "xe taxi"
      },
      {
        "word": "ferry",
        "meaningVi": "phà"
      }
    ]
  },
  "tr-b1-20": {
    "sampleQuestionEn": "Is it the most beautiful place you've visited?",
    "sampleQuestionVi": "Đó có phải nơi đẹp nhất bạn từng đến không?",
    "questionPattern": "Is it the most [adjective] place you've visited?",
    "questionPatternVi": "Dùng để hỏi về trải nghiệm du lịch.",
    "questionCues": [
      {
        "word": "exciting",
        "meaningVi": "thú vị"
      },
      {
        "word": "peaceful",
        "meaningVi": "yên bình"
      },
      {
        "word": "expensive",
        "meaningVi": "đắt đỏ"
      },
      {
        "word": "interesting",
        "meaningVi": "thú vị"
      }
    ]
  },
  "tr-b1-21": {
    "sampleQuestionEn": "If I don't have a visa, can I enter?",
    "sampleQuestionVi": "Nếu tôi không có visa, tôi có được vào không?",
    "questionPattern": "If I don't have [document], can I enter?",
    "questionPatternVi": "Dùng để hỏi về thủ tục nhập cảnh.",
    "questionCues": [
      {
        "word": "passport",
        "meaningVi": "hộ chiếu"
      },
      {
        "word": "permit",
        "meaningVi": "giấy phép"
      },
      {
        "word": "ID card",
        "meaningVi": "chứng minh thư"
      },
      {
        "word": "invitation",
        "meaningVi": "thư mời"
      }
    ]
  },
  "tr-b1-22": {
    "sampleQuestionEn": "Are there errors in this report?",
    "sampleQuestionVi": "Có lỗi trong bản báo cáo này không?",
    "questionPattern": "Are there any [noun] in this [document]?",
    "questionPatternVi": "Dùng để hỏi về sai sót trong công việc.",
    "questionCues": [
      {
        "word": "typos",
        "meaningVi": "lỗi đánh máy"
      },
      {
        "word": "mistakes",
        "meaningVi": "lỗi sai"
      },
      {
        "word": "problems",
        "meaningVi": "vấn đề"
      },
      {
        "word": "inconsistencies",
        "meaningVi": "điểm không nhất quán"
      }
    ]
  },
  "tr-b1-23": {
    "sampleQuestionEn": "Should we reschedule the meeting?",
    "sampleQuestionVi": "Chúng ta có nên dời lịch họp không?",
    "questionPattern": "Should we reschedule the [event] to [time]?",
    "questionPatternVi": "Dùng để đề xuất thay đổi lịch hẹn.",
    "questionCues": [
      {
        "word": "appointment",
        "meaningVi": "cuộc hẹn"
      },
      {
        "word": "session",
        "meaningVi": "phiên làm việc"
      },
      {
        "word": "call",
        "meaningVi": "cuộc gọi"
      },
      {
        "word": "presentation",
        "meaningVi": "bài thuyết trình"
      }
    ]
  },
  "tr-b1-24": {
    "sampleQuestionEn": "Could you send me the manual?",
    "sampleQuestionVi": "Bạn có thể gửi tôi tài liệu hướng dẫn không?",
    "questionPattern": "Could you please send me the [item] via email?",
    "questionPatternVi": "Dùng để yêu cầu gửi tài liệu.",
    "questionCues": [
      {
        "word": "report",
        "meaningVi": "bản báo cáo"
      },
      {
        "word": "contract",
        "meaningVi": "hợp đồng"
      },
      {
        "word": "schedule",
        "meaningVi": "lịch trình"
      },
      {
        "word": "file",
        "meaningVi": "tệp tin"
      }
    ]
  },
  "tr-b1-25": {
    "sampleQuestionEn": "Is she in charge of this project?",
    "sampleQuestionVi": "Cô ấy là người phụ trách dự án này à?",
    "questionPattern": "Is [person] in charge of this [task]?",
    "questionPatternVi": "Dùng để xác nhận người phụ trách.",
    "questionCues": [
      {
        "word": "job",
        "meaningVi": "công việc"
      },
      {
        "word": "event",
        "meaningVi": "sự kiện"
      },
      {
        "word": "team",
        "meaningVi": "đội"
      },
      {
        "word": "department",
        "meaningVi": "phòng ban"
      }
    ]
  },
  "tr-b1-26": {
    "sampleQuestionEn": "Can you apologize for the inconvenience?",
    "sampleQuestionVi": "Bạn có thể xin lỗi về sự bất tiện này không?",
    "questionPattern": "Do you apologize for the [noun] caused?",
    "questionPatternVi": "Dùng để hỏi về phản hồi khách hàng.",
    "questionCues": [
      {
        "word": "delay",
        "meaningVi": "sự chậm trễ"
      },
      {
        "word": "error",
        "meaningVi": "lỗi sai"
      },
      {
        "word": "problem",
        "meaningVi": "vấn đề"
      },
      {
        "word": "misunderstanding",
        "meaningVi": "sự hiểu lầm"
      }
    ]
  },
  "tr-b1-27": {
    "sampleQuestionEn": "If we increase the budget, will results improve?",
    "sampleQuestionVi": "Nếu tăng ngân sách, kết quả có tốt hơn không?",
    "questionPattern": "If we [action], will [noun] improve?",
    "questionPatternVi": "Dùng để thảo luận về kế hoạch.",
    "questionCues": [
      {
        "word": "hire more staff",
        "meaningVi": "thuê thêm nhân viên"
      },
      {
        "word": "change the plan",
        "meaningVi": "thay đổi kế hoạch"
      },
      {
        "word": "work overtime",
        "meaningVi": "làm thêm giờ"
      },
      {
        "word": "use better tools",
        "meaningVi": "dùng công cụ tốt hơn"
      }
    ]
  },
  "tr-b1-28": {
    "sampleQuestionEn": "Can we finish the meeting?",
    "sampleQuestionVi": "Chúng ta có thể kết thúc cuộc họp được chưa?",
    "questionPattern": "Can we finish the [event] now?",
    "questionPatternVi": "Dùng để xin kết thúc thảo luận.",
    "questionCues": [
      {
        "word": "discussion",
        "meaningVi": "buổi thảo luận"
      },
      {
        "word": "training",
        "meaningVi": "buổi đào tạo"
      },
      {
        "word": "workshop",
        "meaningVi": "hội thảo"
      },
      {
        "word": "call",
        "meaningVi": "cuộc gọi"
      }
    ]
  },
  "tr-b1-29": {
    "sampleQuestionEn": "What is wrong with this printer?",
    "sampleQuestionVi": "Máy in này bị sao vậy?",
    "questionPattern": "What is wrong with + [noun]?",
    "questionPatternVi": "Hỏi về tình trạng lỗi của vật gì đó.",
    "questionCues": [
      {
        "word": "laptop",
        "meaningVi": "máy tính xách tay"
      },
      {
        "word": "projector",
        "meaningVi": "máy chiếu"
      },
      {
        "word": "internet connection",
        "meaningVi": "kết nối mạng"
      },
      {
        "word": "coffee machine",
        "meaningVi": "máy pha cà phê"
      }
    ]
  },
  "tr-b1-30": {
    "sampleQuestionEn": "How do I operate this system?",
    "sampleQuestionVi": "Làm thế nào để tôi vận hành hệ thống này?",
    "questionPattern": "How do I + [verb]?",
    "questionPatternVi": "Hỏi về cách thực hiện một hành động.",
    "questionCues": [
      {
        "word": "start",
        "meaningVi": "khởi động"
      },
      {
        "word": "log in to",
        "meaningVi": "đăng nhập vào"
      },
      {
        "word": "adjust",
        "meaningVi": "điều chỉnh"
      },
      {
        "word": "save the file",
        "meaningVi": "lưu tệp tin"
      }
    ]
  },
  "tr-b1-31": {
    "sampleQuestionEn": "What happens if I press the blue button?",
    "sampleQuestionVi": "Điều gì xảy ra nếu tôi nhấn nút màu xanh?",
    "questionPattern": "What happens if I + [verb]?",
    "questionPatternVi": "Hỏi về kết quả của một hành động.",
    "questionCues": [
      {
        "word": "delete this",
        "meaningVi": "xóa cái này"
      },
      {
        "word": "click here",
        "meaningVi": "nhấp vào đây"
      },
      {
        "word": "switch it off",
        "meaningVi": "tắt nó đi"
      },
      {
        "word": "update the app",
        "meaningVi": "cập nhật ứng dụng"
      }
    ]
  },
  "tr-b1-32": {
    "sampleQuestionEn": "Why should staff members wear safety gear?",
    "sampleQuestionVi": "Tại sao nhân viên nên mặc đồ bảo hộ?",
    "questionPattern": "Why should + [subject] + [verb]?",
    "questionPatternVi": "Hỏi về lý do cần thực hiện một việc gì đó.",
    "questionCues": [
      {
        "word": "follow rules",
        "meaningVi": "tuân thủ quy định"
      },
      {
        "word": "attend training",
        "meaningVi": "tham gia đào tạo"
      },
      {
        "word": "wear uniforms",
        "meaningVi": "mặc đồng phục"
      },
      {
        "word": "report issues",
        "meaningVi": "báo cáo sự cố"
      }
    ]
  },
  "tr-b1-33": {
    "sampleQuestionEn": "Is the software having connection issues?",
    "sampleQuestionVi": "Phần mềm có đang gặp sự cố kết nối không?",
    "questionPattern": "Is + [subject] + having + [problem]?",
    "questionPatternVi": "Hỏi về tình trạng trục trặc của cái gì.",
    "questionCues": [
      {
        "word": "system",
        "meaningVi": "hệ thống"
      },
      {
        "word": "network",
        "meaningVi": "mạng"
      },
      {
        "word": "database",
        "meaningVi": "cơ sở dữ liệu"
      },
      {
        "word": "server",
        "meaningVi": "máy chủ"
      }
    ]
  },
  "tr-b1-34": {
    "sampleQuestionEn": "How many spare parts do we need to order?",
    "sampleQuestionVi": "Chúng ta cần đặt bao nhiêu linh kiện thay thế?",
    "questionPattern": "How many + [noun] + do we need to + [verb]?",
    "questionPatternVi": "Hỏi về số lượng cần đặt hàng.",
    "questionCues": [
      {
        "word": "ink cartridges",
        "meaningVi": "hộp mực"
      },
      {
        "word": "cables",
        "meaningVi": "dây cáp"
      },
      {
        "word": "tools",
        "meaningVi": "công cụ"
      },
      {
        "word": "batteries",
        "meaningVi": "pin"
      }
    ]
  },
  "tr-b1-35": {
    "sampleQuestionEn": "What would we do if we had more budget?",
    "sampleQuestionVi": "Chúng ta sẽ làm gì nếu có thêm ngân sách?",
    "questionPattern": "What would we do if we had + [noun]?",
    "questionPatternVi": "Hỏi về kế hoạch dự định trong tương lai.",
    "questionCues": [
      {
        "word": "more time",
        "meaningVi": "nhiều thời gian hơn"
      },
      {
        "word": "more staff",
        "meaningVi": "nhiều nhân viên hơn"
      },
      {
        "word": "modern equipment",
        "meaningVi": "thiết bị hiện đại"
      },
      {
        "word": "more support",
        "meaningVi": "nhiều sự hỗ trợ hơn"
      }
    ]
  },
  "tr-b1-36": {
    "sampleQuestionEn": "Has productivity increased since the new line started?",
    "sampleQuestionVi": "Năng suất có tăng lên kể từ khi dây chuyền mới bắt đầu không?",
    "questionPattern": "Has + [noun] + increased since + [event]?",
    "questionPatternVi": "Hỏi về sự cải thiện sau một sự kiện.",
    "questionCues": [
      {
        "word": "sales volume",
        "meaningVi": "doanh số bán hàng"
      },
      {
        "word": "customer satisfaction",
        "meaningVi": "sự hài lòng của khách hàng"
      },
      {
        "word": "efficiency",
        "meaningVi": "hiệu quả công việc"
      },
      {
        "word": "output",
        "meaningVi": "sản lượng"
      }
    ]
  },
  "tr-b1-37": {
    "sampleQuestionEn": "How many years of experience do you have?",
    "sampleQuestionVi": "Bạn có bao nhiêu năm kinh nghiệm?",
    "questionPattern": "How many years of experience do you have in + [field]?",
    "questionPatternVi": "Hỏi về thâm niên trong công việc.",
    "questionCues": [
      {
        "word": "marketing",
        "meaningVi": "tiếp thị"
      },
      {
        "word": "accounting",
        "meaningVi": "kế toán"
      },
      {
        "word": "customer service",
        "meaningVi": "chăm sóc khách hàng"
      },
      {
        "word": "design",
        "meaningVi": "thiết kế"
      }
    ]
  },
  "tr-b1-38": {
    "sampleQuestionEn": "What is your greatest strength?",
    "sampleQuestionVi": "Thế mạnh lớn nhất của bạn là gì?",
    "questionPattern": "What is your greatest + [noun]?",
    "questionPatternVi": "Hỏi về điểm mạnh hoặc điểm yếu cá nhân.",
    "questionCues": [
      {
        "word": "weakness",
        "meaningVi": "điểm yếu"
      },
      {
        "word": "achievement",
        "meaningVi": "thành tựu"
      },
      {
        "word": "skill",
        "meaningVi": "kỹ năng"
      },
      {
        "word": "goal",
        "meaningVi": "mục tiêu"
      }
    ]
  },
  "tr-b1-39": {
    "sampleQuestionEn": "Could you explain the career progression path?",
    "sampleQuestionVi": "Bạn có thể giải thích lộ trình phát triển sự nghiệp không?",
    "questionPattern": "Could you explain the + [process/path]?",
    "questionPatternVi": "Yêu cầu giải thích về một lộ trình/quy trình.",
    "questionCues": [
      {
        "word": "hiring process",
        "meaningVi": "quy trình tuyển dụng"
      },
      {
        "word": "training schedule",
        "meaningVi": "lịch đào tạo"
      },
      {
        "word": "promotion criteria",
        "meaningVi": "tiêu chí thăng tiến"
      },
      {
        "word": "feedback mechanism",
        "meaningVi": "cơ chế phản hồi"
      }
    ]
  },
  "tr-b1-40": {
    "sampleQuestionEn": "How do you improve your communication skills?",
    "sampleQuestionVi": "Bạn cải thiện kỹ năng giao tiếp như thế nào?",
    "questionPattern": "How do you improve your + [skill]?",
    "questionPatternVi": "Hỏi về cách nâng cao kỹ năng bản thân.",
    "questionCues": [
      {
        "word": "time management",
        "meaningVi": "quản lý thời gian"
      },
      {
        "word": "leadership",
        "meaningVi": "kỹ năng lãnh đạo"
      },
      {
        "word": "technical skills",
        "meaningVi": "kỹ năng chuyên môn"
      },
      {
        "word": "problem-solving",
        "meaningVi": "giải quyết vấn đề"
      }
    ]
  },
  "tr-b1-41": {
    "sampleQuestionEn": "What will you do if you get this job?",
    "sampleQuestionVi": "Bạn sẽ làm gì nếu nhận được công việc này?",
    "questionPattern": "What will you do if you + [verb]?",
    "questionPatternVi": "Hỏi về dự định cá nhân trong tình huống giả định.",
    "questionCues": [
      {
        "word": "finish early",
        "meaningVi": "hoàn thành sớm"
      },
      {
        "word": "get the project",
        "meaningVi": "nhận được dự án"
      },
      {
        "word": "join the team",
        "meaningVi": "gia nhập nhóm"
      },
      {
        "word": "have an idea",
        "meaningVi": "có ý tưởng"
      }
    ]
  },
  "tr-b1-42": {
    "sampleQuestionEn": "Is this salary suitable for the responsibilities?",
    "sampleQuestionVi": "Mức lương này có phù hợp với trách nhiệm không?",
    "questionPattern": "Is this + [noun] + suitable for + [noun]?",
    "questionPatternVi": "Hỏi về sự phù hợp của một thứ gì đó.",
    "questionCues": [
      {
        "word": "office",
        "meaningVi": "văn phòng"
      },
      {
        "word": "schedule",
        "meaningVi": "lịch trình"
      },
      {
        "word": "offer",
        "meaningVi": "lời đề nghị"
      },
      {
        "word": "position",
        "meaningVi": "vị trí"
      }
    ]
  },
  "tr-b1-43": {
    "sampleQuestionEn": "What do you think about the working environment?",
    "sampleQuestionVi": "Bạn nghĩ gì về môi trường làm việc?",
    "questionPattern": "What do you think about + [noun]?",
    "questionPatternVi": "Hỏi ý kiến của ai đó về một vấn đề.",
    "questionCues": [
      {
        "word": "company culture",
        "meaningVi": "văn hóa công ty"
      },
      {
        "word": "new policy",
        "meaningVi": "chính sách mới"
      },
      {
        "word": "team members",
        "meaningVi": "các thành viên nhóm"
      },
      {
        "word": "management style",
        "meaningVi": "phong cách quản lý"
      }
    ]
  },
  "tr-b1-44": {
    "sampleQuestionEn": "Have you researched the company?",
    "sampleQuestionVi": "Bạn đã tìm hiểu về công ty chưa?",
    "questionPattern": "Have you + [past participle]?",
    "questionPatternVi": "Hỏi về những gì người đó đã làm (thì hiện tại hoàn thành).",
    "questionCues": [
      {
        "word": "read the report",
        "meaningVi": "đọc báo cáo"
      },
      {
        "word": "visited the office",
        "meaningVi": "thăm văn phòng"
      },
      {
        "word": "checked the website",
        "meaningVi": "kiểm tra trang web"
      },
      {
        "word": "prepared the questions",
        "meaningVi": "chuẩn bị câu hỏi"
      }
    ]
  },
  "tr-b1-45": {
    "sampleQuestionEn": "Can I book an appointment for next Tuesday?",
    "sampleQuestionVi": "Tôi có thể đặt lịch hẹn vào thứ Ba tuần tới được không?",
    "questionPattern": "Can I + [verb] + [time]?",
    "questionPatternVi": "Hỏi về việc đặt lịch vào thời gian cụ thể.",
    "questionCues": [
      {
        "word": "reserve a table",
        "meaningVi": "đặt bàn"
      },
      {
        "word": "schedule a meeting",
        "meaningVi": "lên lịch họp"
      },
      {
        "word": "register for the course",
        "meaningVi": "đăng ký khóa học"
      },
      {
        "word": "check in",
        "meaningVi": "làm thủ tục nhận phòng"
      }
    ]
  },
  "tr-b1-46": {
    "sampleQuestionEn": "How long have you had a sore throat?",
    "sampleQuestionVi": "Bạn bị đau họng từ bao giờ?",
    "questionPattern": "How long have you had + [symptom]?",
    "questionPatternVi": "Hỏi về thời gian kéo dài của một tình trạng sức khỏe.",
    "questionCues": [
      {
        "word": "a headache",
        "meaningVi": "đau đầu"
      },
      {
        "word": "a fever",
        "meaningVi": "sốt"
      },
      {
        "word": "a cough",
        "meaningVi": "ho"
      },
      {
        "word": "back pain",
        "meaningVi": "đau lưng"
      }
    ]
  },
  "tr-b1-47": {
    "sampleQuestionEn": "If I send the invoice, can you pay it?",
    "sampleQuestionVi": "Nếu tôi gửi hóa đơn, bạn có thể thanh toán không?",
    "questionPattern": "If I + [verb], can you + [verb]?",
    "questionPatternVi": "Hỏi về sự sẵn lòng làm điều gì đó nếu điều kiện được đáp ứng.",
    "questionCues": [
      {
        "word": "finish the report",
        "meaningVi": "hoàn thành báo cáo"
      },
      {
        "word": "arrive",
        "meaningVi": "đến nơi"
      },
      {
        "word": "send the email",
        "meaningVi": "gửi email"
      },
      {
        "word": "confirm",
        "meaningVi": "xác nhận"
      }
    ]
  },
  "tr-b1-48": {
    "sampleQuestionEn": "Does the fee include tax?",
    "sampleQuestionVi": "Phí này có bao gồm thuế không?",
    "questionPattern": "Does the + [noun] + include + [noun]?",
    "questionPatternVi": "Hỏi về các thành phần có trong một khoản phí/gói dịch vụ.",
    "questionCues": [
      {
        "word": "price",
        "meaningVi": "giá"
      },
      {
        "word": "service package",
        "meaningVi": "gói dịch vụ"
      },
      {
        "word": "membership",
        "meaningVi": "tư cách thành viên"
      },
      {
        "word": "order",
        "meaningVi": "đơn hàng"
      }
    ]
  },
  "tr-b1-49": {
    "sampleQuestionEn": "Why are you not satisfied with the service?",
    "sampleQuestionVi": "Tại sao bạn không hài lòng với dịch vụ?",
    "questionPattern": "Why are you not satisfied with + [noun]?",
    "questionPatternVi": "Hỏi về nguyên nhân gây bất mãn.",
    "questionCues": [
      {
        "word": "the room",
        "meaningVi": "căn phòng"
      },
      {
        "word": "the quality",
        "meaningVi": "chất lượng"
      },
      {
        "word": "the staff's attitude",
        "meaningVi": "thái độ nhân viên"
      },
      {
        "word": "the meal",
        "meaningVi": "bữa ăn"
      }
    ]
  },
  "tr-b1-50": {
    "sampleQuestionEn": "If I am late, can you wait?",
    "sampleQuestionVi": "Nếu tôi đến muộn, bạn có thể chờ không?",
    "questionPattern": "If I am + [adjective], can you + [verb]?",
    "questionPatternVi": "Hỏi về việc chờ đợi trong tình huống dự phòng.",
    "questionCues": [
      {
        "word": "busy",
        "meaningVi": "bận"
      },
      {
        "word": "unavailable",
        "meaningVi": "không rảnh"
      },
      {
        "word": "ready",
        "meaningVi": "sẵn sàng"
      },
      {
        "word": "interested",
        "meaningVi": "quan tâm"
      }
    ]
  },
  "tr-b1-51": {
    "sampleQuestionEn": "What did the doctor advise you?",
    "sampleQuestionVi": "Bác sĩ đã khuyên bạn điều gì?",
    "questionPattern": "What did the + [noun] + advise you?",
    "questionPatternVi": "Hỏi về lời khuyên từ người có chuyên môn.",
    "questionCues": [
      {
        "word": "manager",
        "meaningVi": "quản lý"
      },
      {
        "word": "teacher",
        "meaningVi": "giáo viên"
      },
      {
        "word": "expert",
        "meaningVi": "chuyên gia"
      },
      {
        "word": "advisor",
        "meaningVi": "cố vấn"
      }
    ]
  },
  "tr-b1-52": {
    "sampleQuestionEn": "If the order is not delivered, can I cancel it?",
    "sampleQuestionVi": "Nếu đơn hàng chưa được giao, tôi có thể hủy không?",
    "questionPattern": "If the + [noun] + is not + [verb], can I + [verb]?",
    "questionPatternVi": "Hỏi về khả năng hủy bỏ nếu dịch vụ chưa thực hiện.",
    "questionCues": [
      {
        "word": "package",
        "meaningVi": "gói hàng"
      },
      {
        "word": "payment",
        "meaningVi": "thanh toán"
      },
      {
        "word": "reservation",
        "meaningVi": "đặt chỗ"
      },
      {
        "word": "document",
        "meaningVi": "tài liệu"
      }
    ]
  },
  "tr-b1-53": {
    "sampleQuestionEn": "How long have you been in this city?",
    "sampleQuestionVi": "Bạn đã ở thành phố này bao lâu rồi?",
    "questionPattern": "How long have you been in + [location]?",
    "questionPatternVi": "Hỏi về khoảng thời gian ở một nơi nào đó.",
    "questionCues": [
      {
        "word": "this company",
        "meaningVi": "công ty này"
      },
      {
        "word": "this country",
        "meaningVi": "đất nước này"
      },
      {
        "word": "the office",
        "meaningVi": "văn phòng"
      },
      {
        "word": "this team",
        "meaningVi": "nhóm này"
      }
    ]
  },
  "tr-b1-54": {
    "sampleQuestionEn": "Shall we go to the park this weekend?",
    "sampleQuestionVi": "Cuối tuần này chúng ta đi công viên nhé?",
    "questionPattern": "Shall we + [verb] + [place]?",
    "questionPatternVi": "Đưa ra lời mời đi đâu đó.",
    "questionCues": [
      {
        "word": "dinner",
        "meaningVi": "ăn tối"
      },
      {
        "word": "a coffee shop",
        "meaningVi": "quán cà phê"
      },
      {
        "word": "the gym",
        "meaningVi": "phòng tập gym"
      },
      {
        "word": "the cinema",
        "meaningVi": "rạp chiếu phim"
      }
    ]
  },
  "tr-b1-55": {
    "sampleQuestionEn": "Why are you learning English?",
    "sampleQuestionVi": "Tại sao bạn học tiếng Anh?",
    "questionPattern": "Why are you + [verb-ing] + [language]?",
    "questionPatternVi": "Hỏi về mục đích học một ngôn ngữ.",
    "questionCues": [
      {
        "word": "studying",
        "meaningVi": "nghiên cứu"
      },
      {
        "word": "practicing",
        "meaningVi": "luyện tập"
      },
      {
        "word": "teaching",
        "meaningVi": "dạy"
      },
      {
        "word": "using",
        "meaningVi": "sử dụng"
      }
    ]
  },
  "tr-b1-56": {
    "sampleQuestionEn": "Could you show me the way to the hotel?",
    "sampleQuestionVi": "Bạn có thể chỉ đường cho tôi đến khách sạn được không?",
    "questionPattern": "Could you show me the way to + [location]?",
    "questionPatternVi": "Nhờ vả ai đó chỉ đường.",
    "questionCues": [
      {
        "word": "the bank",
        "meaningVi": "ngân hàng"
      },
      {
        "word": "the station",
        "meaningVi": "nhà ga"
      },
      {
        "word": "the hospital",
        "meaningVi": "bệnh viện"
      },
      {
        "word": "the supermarket",
        "meaningVi": "siêu thị"
      }
    ]
  },
  "tr-b1-57": {
    "sampleQuestionEn": "Could you help me translate this?",
    "sampleQuestionVi": "Bạn có thể giúp tôi dịch cái này không?",
    "questionPattern": "Could you help me + [verb] + [noun]?",
    "questionPatternVi": "Nhờ vả ai đó làm việc gì đó.",
    "questionCues": [
      {
        "word": "check",
        "meaningVi": "kiểm tra"
      },
      {
        "word": "print",
        "meaningVi": "in"
      },
      {
        "word": "find",
        "meaningVi": "tìm"
      },
      {
        "word": "move",
        "meaningVi": "di chuyển"
      }
    ]
  },
  "tr-b1-58": {
    "sampleQuestionEn": "Have you visited the museum?",
    "sampleQuestionVi": "Bạn đã đi thăm bảo tàng đó chưa?",
    "questionPattern": "Have you visited + [location]?",
    "questionPatternVi": "Hỏi về trải nghiệm du lịch/thăm quan.",
    "questionCues": [
      {
        "word": "the park",
        "meaningVi": "công viên"
      },
      {
        "word": "the gallery",
        "meaningVi": "phòng tranh"
      },
      {
        "word": "the beach",
        "meaningVi": "bãi biển"
      },
      {
        "word": "the cathedral",
        "meaningVi": "nhà thờ"
      }
    ]
  },
  "tr-b1-59": {
    "sampleQuestionEn": "When did we see each other last?",
    "sampleQuestionVi": "Lần cuối chúng ta gặp nhau là khi nào?",
    "questionPattern": "When did we + [verb] + each other?",
    "questionPatternVi": "Hỏi về lần tương tác cuối cùng.",
    "questionCues": [
      {
        "word": "talk to",
        "meaningVi": "nói chuyện với"
      },
      {
        "word": "write to",
        "meaningVi": "viết thư cho"
      },
      {
        "word": "work with",
        "meaningVi": "làm việc với"
      },
      {
        "word": "meet",
        "meaningVi": "gặp"
      }
    ]
  },
  "tr-b1-60": {
    "sampleQuestionEn": "Which dish should I choose?",
    "sampleQuestionVi": "Tôi nên chọn món nào?",
    "questionPattern": "Which + [noun] + should I + [verb]?",
    "questionPatternVi": "Hỏi ý kiến về sự lựa chọn.",
    "questionCues": [
      {
        "word": "plan",
        "meaningVi": "kế hoạch"
      },
      {
        "word": "seat",
        "meaningVi": "chỗ ngồi"
      },
      {
        "word": "option",
        "meaningVi": "lựa chọn"
      },
      {
        "word": "color",
        "meaningVi": "màu sắc"
      }
    ]
  },
  "tr-b2-01": {
    "sampleQuestionEn": "Could we discuss the noise issue calmly?",
    "sampleQuestionVi": "Chúng ta có thể thảo luận vấn đề tiếng ồn một cách bình tĩnh không?",
    "questionPattern": "Could we discuss + [noun] + [adverb]?",
    "questionPatternVi": "Đề nghị thảo luận một vấn đề một cách thái độ cụ thể.",
    "questionCues": [
      {
        "word": "the delay",
        "meaningVi": "sự chậm trễ"
      },
      {
        "word": "the project",
        "meaningVi": "dự án"
      },
      {
        "word": "the error",
        "meaningVi": "lỗi"
      },
      {
        "word": "the plan",
        "meaningVi": "kế hoạch"
      }
    ]
  },
  "tr-b2-02": {
    "sampleQuestionEn": "Would we have finished if everyone cooperated?",
    "sampleQuestionVi": "Liệu chúng ta đã hoàn thành nếu mọi người cùng hợp tác?",
    "questionPattern": "Would we have + [verb-ed] + if + [subject] + [verb-ed]?",
    "questionPatternVi": "Hỏi về giả định trái ngược với quá khứ.",
    "questionCues": [
      {
        "word": "won",
        "meaningVi": "thắng"
      },
      {
        "word": "solved it",
        "meaningVi": "giải quyết được"
      },
      {
        "word": "succeeded",
        "meaningVi": "thành công"
      },
      {
        "word": "arrived on time",
        "meaningVi": "đến đúng giờ"
      }
    ]
  },
  "tr-b2-03": {
    "sampleQuestionEn": "Would you mind if I helped you?",
    "sampleQuestionVi": "Bạn có phiền nếu tôi giúp bạn không?",
    "questionPattern": "Would you mind if I + [verb-ed]?",
    "questionPatternVi": "Xin phép một cách lịch sự.",
    "questionCues": [
      {
        "word": "sat here",
        "meaningVi": "ngồi đây"
      },
      {
        "word": "opened the window",
        "meaningVi": "mở cửa sổ"
      },
      {
        "word": "asked a question",
        "meaningVi": "hỏi một câu"
      },
      {
        "word": "took a photo",
        "meaningVi": "chụp ảnh"
      }
    ]
  },
  "tr-b2-04": {
    "sampleQuestionEn": "Do you wish you had more time for hobbies?",
    "sampleQuestionVi": "Bạn có ước mình có nhiều thời gian hơn cho sở thích không?",
    "questionPattern": "Do you wish you had + [noun] + for + [noun]?",
    "questionPatternVi": "Hỏi về điều ước/mong muốn của ai đó.",
    "questionCues": [
      {
        "word": "more energy",
        "meaningVi": "nhiều năng lượng hơn"
      },
      {
        "word": "less work",
        "meaningVi": "ít công việc hơn"
      },
      {
        "word": "more resources",
        "meaningVi": "nhiều tài nguyên hơn"
      },
      {
        "word": "better equipment",
        "meaningVi": "thiết bị tốt hơn"
      }
    ]
  },
  "tr-b2-05": {
    "sampleQuestionEn": "Could you consider lowering the volume?",
    "sampleQuestionVi": "Bạn có thể cân nhắc giảm âm lượng không?",
    "questionPattern": "Could you consider + [verb-ing] + [noun]?",
    "questionPatternVi": "Đề nghị ai đó xem xét một thay đổi.",
    "questionCues": [
      {
        "word": "adjusting",
        "meaningVi": "điều chỉnh"
      },
      {
        "word": "changing",
        "meaningVi": "thay đổi"
      },
      {
        "word": "rescheduling",
        "meaningVi": "dời lịch"
      },
      {
        "word": "improving",
        "meaningVi": "cải thiện"
      }
    ]
  },
  "tr-b2-06": {
    "sampleQuestionEn": "Was the party called off due to the weather?",
    "sampleQuestionVi": "Bữa tiệc có bị hủy do thời tiết không?",
    "questionPattern": "Was + [event] + called off due to + [noun]?",
    "questionPatternVi": "Hỏi về nguyên nhân một sự kiện bị hủy.",
    "questionCues": [
      {
        "word": "meeting",
        "meaningVi": "cuộc họp"
      },
      {
        "word": "training",
        "meaningVi": "buổi đào tạo"
      },
      {
        "word": "presentation",
        "meaningVi": "bài thuyết trình"
      },
      {
        "word": "event",
        "meaningVi": "sự kiện"
      }
    ]
  },
  "tr-b2-07": {
    "sampleQuestionEn": "Can I request a refund for this item?",
    "sampleQuestionVi": "Tôi có thể yêu cầu hoàn tiền cho món hàng này không?",
    "questionPattern": "Can I request a + [noun] + for + [noun]?",
    "questionPatternVi": "Hỏi về thủ tục yêu cầu bồi thường/hoàn tiền.",
    "questionCues": [
      {
        "word": "replacement",
        "meaningVi": "thay thế"
      },
      {
        "word": "discount",
        "meaningVi": "giảm giá"
      },
      {
        "word": "change",
        "meaningVi": "đổi"
      },
      {
        "word": "repair",
        "meaningVi": "sửa chữa"
      }
    ]
  },
  "tr-b2-08": {
    "sampleQuestionEn": "Could I look over the menu?",
    "sampleQuestionVi": "Tôi có thể xem qua thực đơn không?",
    "questionPattern": "Could I look over + [noun]?",
    "questionPatternVi": "Xin phép được xem qua tài liệu hoặc danh mục.",
    "questionCues": [
      {
        "word": "the contract",
        "meaningVi": "hợp đồng"
      },
      {
        "word": "the report",
        "meaningVi": "báo cáo"
      },
      {
        "word": "the schedule",
        "meaningVi": "lịch trình"
      },
      {
        "word": "the invoice",
        "meaningVi": "hóa đơn"
      }
    ]
  },
  "tr-b2-09": {
    "sampleQuestionEn": "Does this dish contain any allergens?",
    "sampleQuestionVi": "Món này có chứa chất gây dị ứng nào không?",
    "questionPattern": "Does this + [noun] + contain any + [noun]?",
    "questionPatternVi": "Hỏi về thành phần có hại tiềm ẩn.",
    "questionCues": [
      {
        "word": "product",
        "meaningVi": "sản phẩm"
      },
      {
        "word": "drink",
        "meaningVi": "đồ uống"
      },
      {
        "word": "medicine",
        "meaningVi": "thuốc"
      },
      {
        "word": "supplement",
        "meaningVi": "thực phẩm bổ sung"
      }
    ]
  },
  "tr-b2-10": {
    "sampleQuestionEn": "Would it look better if it were a better fit?",
    "sampleQuestionVi": "Nó có trông đẹp hơn nếu vừa vặn hơn không?",
    "questionPattern": "Would it look + [adjective] + if it were + [adjective]?",
    "questionPatternVi": "Hỏi về sự cải thiện khi thay đổi kích thước/hình thức.",
    "questionCues": [
      {
        "word": "cleaner",
        "meaningVi": "sạch hơn"
      },
      {
        "word": "brighter",
        "meaningVi": "sáng hơn"
      },
      {
        "word": "faster",
        "meaningVi": "nhanh hơn"
      },
      {
        "word": "simpler",
        "meaningVi": "đơn giản hơn"
      }
    ]
  },
  "tr-b2-11": {
    "sampleQuestionEn": "Was the service slow despite the good food?",
    "sampleQuestionVi": "Dịch vụ có chậm dù thức ăn ngon không?",
    "questionPattern": "Was + [noun] + [adjective] + despite + [noun]?",
    "questionPatternVi": "Hỏi về sự tương phản giữa chất lượng và dịch vụ.",
    "questionCues": [
      {
        "word": "the wait",
        "meaningVi": "sự chờ đợi"
      },
      {
        "word": "the price",
        "meaningVi": "giá cả"
      },
      {
        "word": "the location",
        "meaningVi": "địa điểm"
      },
      {
        "word": "the atmosphere",
        "meaningVi": "không khí"
      }
    ]
  },
  "tr-b2-12": {
    "sampleQuestionEn": "Is this product more expensive than the last one?",
    "sampleQuestionVi": "Sản phẩm này đắt hơn cái trước không?",
    "questionPattern": "Is this + [noun] + more + [adjective] + than the last one?",
    "questionPatternVi": "So sánh với phiên bản trước.",
    "questionCues": [
      {
        "word": "modern",
        "meaningVi": "hiện đại"
      },
      {
        "word": "complex",
        "meaningVi": "phức tạp"
      },
      {
        "word": "useful",
        "meaningVi": "hữu ích"
      },
      {
        "word": "reliable",
        "meaningVi": "đáng tin cậy"
      }
    ]
  },
  "tr-b2-13": {
    "sampleQuestionEn": "Could you guide me to the nearest train station?",
    "sampleQuestionVi": "Bạn có thể chỉ đường cho tôi đến nhà ga gần nhất được không?",
    "questionPattern": "Could you guide me to + [location]?",
    "questionPatternVi": "Cấu trúc dùng để hỏi đường lịch sự.",
    "questionCues": [
      {
        "word": "nearest bank",
        "meaningVi": "ngân hàng gần nhất"
      },
      {
        "word": "bus stop",
        "meaningVi": "trạm xe buýt"
      },
      {
        "word": "city center",
        "meaningVi": "trung tâm thành phố"
      },
      {
        "word": "local library",
        "meaningVi": "thư viện địa phương"
      }
    ]
  },
  "tr-b2-14": {
    "sampleQuestionEn": "Is it possible to book a single room for three nights?",
    "sampleQuestionVi": "Tôi có thể đặt một phòng đơn trong ba đêm được không?",
    "questionPattern": "Is it possible to book + [room type] + [duration]?",
    "questionPatternVi": "Cấu trúc lịch sự khi đặt phòng.",
    "questionCues": [
      {
        "word": "double room",
        "meaningVi": "phòng đôi"
      },
      {
        "word": "a week",
        "meaningVi": "một tuần"
      },
      {
        "word": "deluxe suite",
        "meaningVi": "phòng hạng sang"
      },
      {
        "word": "the weekend",
        "meaningVi": "cuối tuần"
      }
    ]
  },
  "tr-b2-15": {
    "sampleQuestionEn": "What is the expected delay for this flight?",
    "sampleQuestionVi": "Thời gian dự kiến chậm trễ cho chuyến bay này là bao lâu?",
    "questionPattern": "What is the expected delay for + [event]?",
    "questionPatternVi": "Hỏi về khoảng thời gian trì hoãn.",
    "questionCues": [
      {
        "word": "the departure",
        "meaningVi": "việc khởi hành"
      },
      {
        "word": "the repair",
        "meaningVi": "việc sửa chữa"
      },
      {
        "word": "your shipment",
        "meaningVi": "lô hàng của bạn"
      },
      {
        "word": "the meeting",
        "meaningVi": "cuộc họp"
      }
    ]
  },
  "tr-b2-16": {
    "sampleQuestionEn": "Does the tourist pass cover local bus fares?",
    "sampleQuestionVi": "Thẻ du lịch có bao gồm giá vé xe buýt địa phương không?",
    "questionPattern": "Does + [service] + cover + [cost]?",
    "questionPatternVi": "Hỏi xem chi phí có nằm trong gói dịch vụ không.",
    "questionCues": [
      {
        "word": "membership fee",
        "meaningVi": "phí thành viên"
      },
      {
        "word": "entry tickets",
        "meaningVi": "vé vào cửa"
      },
      {
        "word": "insurance policy",
        "meaningVi": "hợp đồng bảo hiểm"
      },
      {
        "word": "registration",
        "meaningVi": "việc đăng ký"
      }
    ]
  },
  "tr-b2-17": {
    "sampleQuestionEn": "Which local attractions would you recommend visiting?",
    "sampleQuestionVi": "Bạn gợi ý nên tham quan những địa điểm du lịch nào?",
    "questionPattern": "Which + [noun] + would you recommend + [verb-ing]?",
    "questionPatternVi": "Hỏi xin lời khuyên/đề xuất.",
    "questionCues": [
      {
        "word": "restaurants",
        "meaningVi": "nhà hàng"
      },
      {
        "word": "museums",
        "meaningVi": "bảo tàng"
      },
      {
        "word": "hotels",
        "meaningVi": "khách sạn"
      },
      {
        "word": "shopping malls",
        "meaningVi": "trung tâm thương mại"
      }
    ]
  },
  "tr-b2-18": {
    "sampleQuestionEn": "Who should I contact regarding my missing luggage?",
    "sampleQuestionVi": "Tôi nên liên hệ với ai về việc hành lý bị thất lạc?",
    "questionPattern": "Who should I contact regarding + [issue]?",
    "questionPatternVi": "Hỏi người phụ trách xử lý vấn đề.",
    "questionCues": [
      {
        "word": "the delay",
        "meaningVi": "sự chậm trễ"
      },
      {
        "word": "the broken order",
        "meaningVi": "đơn hàng bị hỏng"
      },
      {
        "word": "the billing error",
        "meaningVi": "lỗi thanh toán"
      },
      {
        "word": "the reservation",
        "meaningVi": "việc đặt chỗ"
      }
    ]
  },
  "tr-b2-19": {
    "sampleQuestionEn": "How long will the production line be halted?",
    "sampleQuestionVi": "Dây chuyền sản xuất sẽ bị tạm dừng trong bao lâu?",
    "questionPattern": "How long will + [process] + be halted?",
    "questionPatternVi": "Hỏi về thời gian dừng của một quy trình.",
    "questionCues": [
      {
        "word": "the system update",
        "meaningVi": "việc cập nhật hệ thống"
      },
      {
        "word": "the road work",
        "meaningVi": "công trình làm đường"
      },
      {
        "word": "the website maintenance",
        "meaningVi": "bảo trì website"
      },
      {
        "word": "the shipment",
        "meaningVi": "việc vận chuyển"
      }
    ]
  },
  "tr-b2-20": {
    "sampleQuestionEn": "Could you provide an update on the project progress?",
    "sampleQuestionVi": "Bạn có thể cập nhật tiến độ dự án không?",
    "questionPattern": "Could you provide an update on + [task]?",
    "questionPatternVi": "Yêu cầu thông tin cập nhật.",
    "questionCues": [
      {
        "word": "the marketing plan",
        "meaningVi": "kế hoạch tiếp thị"
      },
      {
        "word": "the budget report",
        "meaningVi": "báo cáo ngân sách"
      },
      {
        "word": "the new schedule",
        "meaningVi": "lịch trình mới"
      },
      {
        "word": "the client contract",
        "meaningVi": "hợp đồng khách hàng"
      }
    ]
  },
  "tr-b2-21": {
    "sampleQuestionEn": "Have you considered investing in online marketing?",
    "sampleQuestionVi": "Bạn đã cân nhắc việc đầu tư vào tiếp thị trực tuyến chưa?",
    "questionPattern": "Have you considered + [verb-ing] + [object]?",
    "questionPatternVi": "Gợi ý hoặc hỏi về một kế hoạch.",
    "questionCues": [
      {
        "word": "hiring interns",
        "meaningVi": "thuê thực tập sinh"
      },
      {
        "word": "changing vendors",
        "meaningVi": "đổi nhà cung cấp"
      },
      {
        "word": "expanding markets",
        "meaningVi": "mở rộng thị trường"
      },
      {
        "word": "automating tasks",
        "meaningVi": "tự động hóa công việc"
      }
    ]
  },
  "tr-b2-22": {
    "sampleQuestionEn": "Is it possible to postpone this task until next week?",
    "sampleQuestionVi": "Có thể hoãn nhiệm vụ này đến tuần tới được không?",
    "questionPattern": "Is it possible to postpone + [task] + [time]?",
    "questionPatternVi": "Hỏi về việc dời lịch công việc.",
    "questionCues": [
      {
        "word": "the meeting",
        "meaningVi": "cuộc họp"
      },
      {
        "word": "the delivery",
        "meaningVi": "việc giao hàng"
      },
      {
        "word": "the interview",
        "meaningVi": "cuộc phỏng vấn"
      },
      {
        "word": "the payment",
        "meaningVi": "việc thanh toán"
      }
    ]
  },
  "tr-b2-23": {
    "sampleQuestionEn": "When would be a good time to discuss the plans?",
    "sampleQuestionVi": "Khi nào là thời điểm thích hợp để thảo luận về các kế hoạch?",
    "questionPattern": "When would be a good time to + [verb]?",
    "questionPatternVi": "Hỏi về thời gian rảnh của người khác.",
    "questionCues": [
      {
        "word": "review the results",
        "meaningVi": "xem xét kết quả"
      },
      {
        "word": "sign the contract",
        "meaningVi": "ký hợp đồng"
      },
      {
        "word": "start the project",
        "meaningVi": "bắt đầu dự án"
      },
      {
        "word": "solve the issue",
        "meaningVi": "giải quyết vấn đề"
      }
    ]
  },
  "tr-b2-24": {
    "sampleQuestionEn": "Why is this information inconsistent with the data?",
    "sampleQuestionVi": "Tại sao thông tin này không nhất quán với dữ liệu?",
    "questionPattern": "Why is + [subject] + inconsistent with + [data/fact]?",
    "questionPatternVi": "Hỏi về sự mâu thuẫn thông tin.",
    "questionCues": [
      {
        "word": "the report",
        "meaningVi": "báo cáo"
      },
      {
        "word": "your claim",
        "meaningVi": "tuyên bố của bạn"
      },
      {
        "word": "the result",
        "meaningVi": "kết quả"
      },
      {
        "word": "the statement",
        "meaningVi": "lời khẳng định"
      }
    ]
  },
  "tr-b2-25": {
    "sampleQuestionEn": "Shall I send a confirmation email for the meeting?",
    "sampleQuestionVi": "Tôi có nên gửi thư xác nhận cho cuộc họp không?",
    "questionPattern": "Shall I + [verb] + [action]?",
    "questionPatternVi": "Đề xuất hành động giúp đỡ.",
    "questionCues": [
      {
        "word": "book a room",
        "meaningVi": "đặt phòng"
      },
      {
        "word": "check the invoice",
        "meaningVi": "kiểm tra hóa đơn"
      },
      {
        "word": "print the agenda",
        "meaningVi": "in chương trình nghị sự"
      },
      {
        "word": "call the client",
        "meaningVi": "gọi khách hàng"
      }
    ]
  },
  "tr-b2-26": {
    "sampleQuestionEn": "Could you check if the cooling system is overloaded?",
    "sampleQuestionVi": "Bạn có thể kiểm tra xem hệ thống làm mát có bị quá tải không?",
    "questionPattern": "Could you check if + [subject] + is + [state]?",
    "questionPatternVi": "Yêu cầu kiểm tra trạng thái kỹ thuật.",
    "questionCues": [
      {
        "word": "the network",
        "meaningVi": "mạng"
      },
      {
        "word": "the machine",
        "meaningVi": "máy móc"
      },
      {
        "word": "the battery",
        "meaningVi": "pin"
      },
      {
        "word": "the software",
        "meaningVi": "phần mềm"
      }
    ]
  },
  "tr-b2-27": {
    "sampleQuestionEn": "How could this breakdown have been avoided?",
    "sampleQuestionVi": "Sự cố này đã có thể tránh được bằng cách nào?",
    "questionPattern": "How could + [problem] + have been avoided?",
    "questionPatternVi": "Hỏi về biện pháp phòng ngừa đã bỏ lỡ.",
    "questionCues": [
      {
        "word": "the confusion",
        "meaningVi": "sự nhầm lẫn"
      },
      {
        "word": "the mistake",
        "meaningVi": "sai lầm"
      },
      {
        "word": "the delays",
        "meaningVi": "những sự chậm trễ"
      },
      {
        "word": "the conflict",
        "meaningVi": "mâu thuẫn"
      }
    ]
  },
  "tr-b2-28": {
    "sampleQuestionEn": "Is automating the production line a priority?",
    "sampleQuestionVi": "Tự động hóa dây chuyền sản xuất có phải là ưu tiên không?",
    "questionPattern": "Is + [action] + a priority?",
    "questionPatternVi": "Hỏi về mức độ ưu tiên của công việc.",
    "questionCues": [
      {
        "word": "hiring staff",
        "meaningVi": "tuyển dụng nhân viên"
      },
      {
        "word": "cutting costs",
        "meaningVi": "cắt giảm chi phí"
      },
      {
        "word": "revising the design",
        "meaningVi": "sửa thiết kế"
      },
      {
        "word": "improving quality",
        "meaningVi": "cải thiện chất lượng"
      }
    ]
  },
  "tr-b2-29": {
    "sampleQuestionEn": "Could you explain how to operate the control panel?",
    "sampleQuestionVi": "Bạn có thể giải thích cách vận hành bảng điều khiển không?",
    "questionPattern": "Could you explain how to + [verb] + [device]?",
    "questionPatternVi": "Yêu cầu hướng dẫn sử dụng.",
    "questionCues": [
      {
        "word": "reset",
        "meaningVi": "thiết lập lại"
      },
      {
        "word": "configure",
        "meaningVi": "cấu hình"
      },
      {
        "word": "navigate",
        "meaningVi": "điều hướng"
      },
      {
        "word": "shutdown",
        "meaningVi": "tắt"
      }
    ]
  },
  "tr-b2-30": {
    "sampleQuestionEn": "Why does this component need to be replaced?",
    "sampleQuestionVi": "Tại sao linh kiện này cần được thay thế?",
    "questionPattern": "Why does + [object] + need to be + [verb-ed]?",
    "questionPatternVi": "Hỏi về lý do thay thế/sửa chữa.",
    "questionCues": [
      {
        "word": "software",
        "meaningVi": "phần mềm"
      },
      {
        "word": "hard drive",
        "meaningVi": "ổ cứng"
      },
      {
        "word": "firmware",
        "meaningVi": "phần sụn"
      },
      {
        "word": "cabling",
        "meaningVi": "hệ thống dây cáp"
      }
    ]
  },
  "tr-b2-31": {
    "sampleQuestionEn": "Are you monitoring the software performance?",
    "sampleQuestionVi": "Bạn có đang theo dõi hiệu suất phần mềm không?",
    "questionPattern": "Are you monitoring + [subject]?",
    "questionPatternVi": "Hỏi về việc giám sát hiệu quả công việc.",
    "questionCues": [
      {
        "word": "the traffic",
        "meaningVi": "lưu lượng truy cập"
      },
      {
        "word": "the budget",
        "meaningVi": "ngân sách"
      },
      {
        "word": "staff output",
        "meaningVi": "năng suất nhân viên"
      },
      {
        "word": "project timeline",
        "meaningVi": "tiến độ dự án"
      }
    ]
  },
  "tr-b2-32": {
    "sampleQuestionEn": "What caused the error in the system?",
    "sampleQuestionVi": "Điều gì đã gây ra lỗi trong hệ thống?",
    "questionPattern": "What caused + [problem]?",
    "questionPatternVi": "Hỏi về nguyên nhân gốc rễ.",
    "questionCues": [
      {
        "word": "the delay",
        "meaningVi": "sự chậm trễ"
      },
      {
        "word": "the failure",
        "meaningVi": "sự thất bại"
      },
      {
        "word": "the crash",
        "meaningVi": "việc treo máy"
      },
      {
        "word": "the misunderstanding",
        "meaningVi": "sự hiểu lầm"
      }
    ]
  },
  "tr-b2-33": {
    "sampleQuestionEn": "What skills should I develop to advance my career?",
    "sampleQuestionVi": "Tôi nên phát triển kỹ năng gì để tiến xa trong sự nghiệp?",
    "questionPattern": "What skills should I develop to + [verb]?",
    "questionPatternVi": "Hỏi về định hướng phát triển.",
    "questionCues": [
      {
        "word": "get a promotion",
        "meaningVi": "được thăng chức"
      },
      {
        "word": "lead a team",
        "meaningVi": "lãnh đạo nhóm"
      },
      {
        "word": "increase sales",
        "meaningVi": "tăng doanh số"
      },
      {
        "word": "improve communication",
        "meaningVi": "cải thiện giao tiếp"
      }
    ]
  },
  "tr-b2-34": {
    "sampleQuestionEn": "If I meet my targets, can my salary be reviewed?",
    "sampleQuestionVi": "Nếu tôi đạt mục tiêu, liệu lương của tôi có thể được xem xét không?",
    "questionPattern": "If I + [condition], can [result] be reviewed?",
    "questionPatternVi": "Hỏi về điều kiện nhận đãi ngộ.",
    "questionCues": [
      {
        "word": "improve metrics",
        "meaningVi": "cải thiện số liệu"
      },
      {
        "word": "complete projects",
        "meaningVi": "hoàn thành dự án"
      },
      {
        "word": "earn certification",
        "meaningVi": "đạt chứng chỉ"
      },
      {
        "word": "stay longer",
        "meaningVi": "ở lại lâu hơn"
      }
    ]
  },
  "tr-b2-35": {
    "sampleQuestionEn": "Do you have experience with managing international projects?",
    "sampleQuestionVi": "Bạn có kinh nghiệm quản lý các dự án quốc tế không?",
    "questionPattern": "Do you have experience with + [verb-ing]?",
    "questionPatternVi": "Hỏi về kinh nghiệm chuyên môn.",
    "questionCues": [
      {
        "word": "handling complaints",
        "meaningVi": "giải quyết khiếu nại"
      },
      {
        "word": "leading meetings",
        "meaningVi": "điều hành cuộc họp"
      },
      {
        "word": "designing layouts",
        "meaningVi": "thiết kế bố cục"
      },
      {
        "word": "coding applications",
        "meaningVi": "lập trình ứng dụng"
      }
    ]
  },
  "tr-b2-36": {
    "sampleQuestionEn": "Could you provide feedback on this report?",
    "sampleQuestionVi": "Bạn có thể góp ý cho bản báo cáo này không?",
    "questionPattern": "Could you provide feedback on + [document]?",
    "questionPatternVi": "Yêu cầu nhận xét công việc.",
    "questionCues": [
      {
        "word": "the draft proposal",
        "meaningVi": "bản đề xuất nháp"
      },
      {
        "word": "the presentation",
        "meaningVi": "bài thuyết trình"
      },
      {
        "word": "the project plan",
        "meaningVi": "kế hoạch dự án"
      },
      {
        "word": "my performance",
        "meaningVi": "hiệu suất làm việc của tôi"
      }
    ]
  },
  "tr-b2-37": {
    "sampleQuestionEn": "What are your main reasons for leaving?",
    "sampleQuestionVi": "Lý do chính khiến bạn muốn rời đi là gì?",
    "questionPattern": "What are your reasons for + [verb-ing]?",
    "questionPatternVi": "Hỏi về lý do của quyết định.",
    "questionCues": [
      {
        "word": "changing jobs",
        "meaningVi": "đổi công việc"
      },
      {
        "word": "rejecting the offer",
        "meaningVi": "từ chối lời mời"
      },
      {
        "word": "revising the plan",
        "meaningVi": "sửa lại kế hoạch"
      },
      {
        "word": "closing the account",
        "meaningVi": "đóng tài khoản"
      }
    ]
  },
  "tr-b2-38": {
    "sampleQuestionEn": "How can we reach a compromise on this?",
    "sampleQuestionVi": "Làm thế nào chúng ta có thể đạt được sự thỏa hiệp về vấn đề này?",
    "questionPattern": "How can we reach a compromise on + [issue]?",
    "questionPatternVi": "Hỏi cách giải quyết mâu thuẫn.",
    "questionCues": [
      {
        "word": "the deadline",
        "meaningVi": "hạn chót"
      },
      {
        "word": "the budget",
        "meaningVi": "ngân sách"
      },
      {
        "word": "the strategy",
        "meaningVi": "chiến lược"
      },
      {
        "word": "the schedule",
        "meaningVi": "lịch trình"
      }
    ]
  },
  "tr-b2-39": {
    "sampleQuestionEn": "Can I schedule an appointment for Tuesday?",
    "sampleQuestionVi": "Tôi có thể đặt lịch hẹn vào thứ Ba được không?",
    "questionPattern": "Can I schedule an appointment for + [day]?",
    "questionPatternVi": "Đặt lịch hẹn.",
    "questionCues": [
      {
        "word": "next morning",
        "meaningVi": "sáng mai"
      },
      {
        "word": "the weekend",
        "meaningVi": "cuối tuần"
      },
      {
        "word": "your earliest convenience",
        "meaningVi": "lúc bạn rảnh sớm nhất"
      },
      {
        "word": "later this week",
        "meaningVi": "cuối tuần này"
      }
    ]
  },
  "tr-b2-40": {
    "sampleQuestionEn": "How long have you had these symptoms?",
    "sampleQuestionVi": "Bạn đã bị những triệu chứng này bao lâu rồi?",
    "questionPattern": "How long have you had + [symptoms]?",
    "questionPatternVi": "Hỏi về thời gian xuất hiện triệu chứng.",
    "questionCues": [
      {
        "word": "this headache",
        "meaningVi": "cơn đau đầu này"
      },
      {
        "word": "this fever",
        "meaningVi": "cơn sốt này"
      },
      {
        "word": "these allergies",
        "meaningVi": "những dị ứng này"
      },
      {
        "word": "this pain",
        "meaningVi": "cơn đau này"
      }
    ]
  },
  "tr-b2-41": {
    "sampleQuestionEn": "Are there side effects for this medicine?",
    "sampleQuestionVi": "Loại thuốc này có tác dụng phụ không?",
    "questionPattern": "Are there side effects for + [medication]?",
    "questionPatternVi": "Hỏi về tác dụng phụ.",
    "questionCues": [
      {
        "word": "this treatment",
        "meaningVi": "phương pháp điều trị này"
      },
      {
        "word": "these supplements",
        "meaningVi": "những loại thực phẩm chức năng này"
      },
      {
        "word": "this vaccine",
        "meaningVi": "loại vắc-xin này"
      },
      {
        "word": "the therapy",
        "meaningVi": "liệu pháp này"
      }
    ]
  },
  "tr-b2-42": {
    "sampleQuestionEn": "Can I get assistance with my missing luggage?",
    "sampleQuestionVi": "Tôi có thể nhận được sự hỗ trợ cho hành lý bị mất không?",
    "questionPattern": "Can I get assistance with + [issue]?",
    "questionPatternVi": "Yêu cầu giúp đỡ.",
    "questionCues": [
      {
        "word": "the booking error",
        "meaningVi": "lỗi đặt chỗ"
      },
      {
        "word": "the technical trouble",
        "meaningVi": "sự cố kỹ thuật"
      },
      {
        "word": "my flight change",
        "meaningVi": "việc đổi chuyến bay"
      },
      {
        "word": "the refund",
        "meaningVi": "việc hoàn tiền"
      }
    ]
  },
  "tr-b2-43": {
    "sampleQuestionEn": "Does this dish contain any peanuts?",
    "sampleQuestionVi": "Món này có chứa đậu phộng không?",
    "questionPattern": "Does this + [item] + contain any + [allergen]?",
    "questionPatternVi": "Hỏi về thành phần gây dị ứng.",
    "questionCues": [
      {
        "word": "dessert",
        "meaningVi": "món tráng miệng"
      },
      {
        "word": "sauce",
        "meaningVi": "nước sốt"
      },
      {
        "word": "meal",
        "meaningVi": "bữa ăn"
      },
      {
        "word": "drink",
        "meaningVi": "đồ uống"
      }
    ]
  },
  "tr-b2-44": {
    "sampleQuestionEn": "Who can I report these service issues to?",
    "sampleQuestionVi": "Tôi có thể báo cáo những vấn đề dịch vụ này cho ai?",
    "questionPattern": "Who can I report + [issue] + to?",
    "questionPatternVi": "Hỏi người tiếp nhận phản ánh.",
    "questionCues": [
      {
        "word": "the poor quality",
        "meaningVi": "chất lượng kém"
      },
      {
        "word": "the delays",
        "meaningVi": "sự chậm trễ"
      },
      {
        "word": "the rude staff",
        "meaningVi": "nhân viên thô lỗ"
      },
      {
        "word": "the technical bug",
        "meaningVi": "lỗi kỹ thuật"
      }
    ]
  },
  "tr-b2-45": {
    "sampleQuestionEn": "The weather is lovely, isn't it?",
    "sampleQuestionVi": "Thời tiết đẹp quá nhỉ?",
    "questionPattern": "[Statement] + , isn't it?",
    "questionPatternVi": "Câu hỏi đuôi gợi mở xã giao.",
    "questionCues": [
      {
        "word": "The food",
        "meaningVi": "Thức ăn"
      },
      {
        "word": "The office",
        "meaningVi": "Văn phòng"
      },
      {
        "word": "The view",
        "meaningVi": "Tầm nhìn"
      },
      {
        "word": "The project",
        "meaningVi": "Dự án"
      }
    ]
  },
  "tr-b2-46": {
    "sampleQuestionEn": "Could I possibly reschedule our meeting?",
    "sampleQuestionVi": "Tôi có thể dời lịch cuộc họp của chúng ta không?",
    "questionPattern": "Could I possibly + [verb] + [event]?",
    "questionPatternVi": "Yêu cầu thay đổi lịch trình.",
    "questionCues": [
      {
        "word": "cancel",
        "meaningVi": "hủy"
      },
      {
        "word": "postpone",
        "meaningVi": "hoãn"
      },
      {
        "word": "bring forward",
        "meaningVi": "đẩy sớm lên"
      },
      {
        "word": "adjust",
        "meaningVi": "điều chỉnh"
      }
    ]
  },
  "tr-b2-47": {
    "sampleQuestionEn": "What is your perspective on this solution?",
    "sampleQuestionVi": "Quan điểm của bạn về giải pháp này là gì?",
    "questionPattern": "What is your perspective on + [topic]?",
    "questionPatternVi": "Hỏi ý kiến cá nhân.",
    "questionCues": [
      {
        "word": "the new policy",
        "meaningVi": "chính sách mới"
      },
      {
        "word": "the current strategy",
        "meaningVi": "chiến lược hiện tại"
      },
      {
        "word": "the feedback",
        "meaningVi": "ý kiến phản hồi"
      },
      {
        "word": "the market trend",
        "meaningVi": "xu hướng thị trường"
      }
    ]
  },
  "tr-b2-48": {
    "sampleQuestionEn": "How do you usually unwind after work?",
    "sampleQuestionVi": "Bạn thường làm gì để giải trí sau giờ làm?",
    "questionPattern": "How do you usually + [verb] + after work?",
    "questionPatternVi": "Hỏi về sở thích cá nhân.",
    "questionCues": [
      {
        "word": "relax",
        "meaningVi": "thư giãn"
      },
      {
        "word": "spend your time",
        "meaningVi": "dành thời gian"
      },
      {
        "word": "stay healthy",
        "meaningVi": "giữ sức khỏe"
      },
      {
        "word": "keep busy",
        "meaningVi": "giữ bận rộn"
      }
    ]
  },
  "tr-b2-49": {
    "sampleQuestionEn": "Should we meet this weekend to discuss details?",
    "sampleQuestionVi": "Chúng ta nên gặp nhau cuối tuần này để thảo luận chi tiết không?",
    "questionPattern": "Should we + [verb] + [time] + to discuss?",
    "questionPatternVi": "Đề xuất gặp mặt.",
    "questionCues": [
      {
        "word": "the plans",
        "meaningVi": "kế hoạch"
      },
      {
        "word": "the budget",
        "meaningVi": "ngân sách"
      },
      {
        "word": "the strategy",
        "meaningVi": "chiến lược"
      },
      {
        "word": "the contract",
        "meaningVi": "hợp đồng"
      }
    ]
  },
  "tr-b2-50": {
    "sampleQuestionEn": "Is there anything I can do to help?",
    "sampleQuestionVi": "Có điều gì tôi có thể làm để giúp đỡ không?",
    "questionPattern": "Is there anything I can do to + [verb]?",
    "questionPatternVi": "Hỏi xem có thể giúp gì được không.",
    "questionCues": [
      {
        "word": "solve this",
        "meaningVi": "giải quyết việc này"
      },
      {
        "word": "speed up",
        "meaningVi": "đẩy nhanh tiến độ"
      },
      {
        "word": "support you",
        "meaningVi": "hỗ trợ bạn"
      },
      {
        "word": "fix the error",
        "meaningVi": "sửa lỗi"
      }
    ]
  },
  "tr-c1-01": {
    "sampleQuestionEn": "How might we amicably resolve this noise issue?",
    "sampleQuestionVi": "Chúng ta có thể giải quyết vấn đề tiếng ồn này một cách êm thấm như thế nào?",
    "questionPattern": "How might we + [adverb] + resolve + [problem]?",
    "questionPatternVi": "Hỏi cách giải quyết vấn đề tinh tế.",
    "questionCues": [
      {
        "word": "diplomatically",
        "meaningVi": "một cách ngoại giao"
      },
      {
        "word": "constructively",
        "meaningVi": "một cách xây dựng"
      },
      {
        "word": "mutually",
        "meaningVi": "hỗ tương"
      },
      {
        "word": "effectively",
        "meaningVi": "một cách hiệu quả"
      }
    ]
  },
  "tr-c1-02": {
    "sampleQuestionEn": "How do you reconcile personal goals with accountability?",
    "sampleQuestionVi": "Bạn cân bằng các mục tiêu cá nhân và trách nhiệm giải trình như thế nào?",
    "questionPattern": "How do you reconcile + [noun] + with + [noun]?",
    "questionPatternVi": "Hỏi về cách cân bằng hai khía cạnh.",
    "questionCues": [
      {
        "word": "creativity",
        "meaningVi": "sự sáng tạo"
      },
      {
        "word": "deadlines",
        "meaningVi": "hạn chót"
      },
      {
        "word": "work-life balance",
        "meaningVi": "cân bằng cuộc sống"
      },
      {
        "word": "company standards",
        "meaningVi": "tiêu chuẩn công ty"
      }
    ]
  },
  "tr-c1-03": {
    "sampleQuestionEn": "Why should we enlist professionals for this project?",
    "sampleQuestionVi": "Tại sao chúng ta nên thuê chuyên gia cho dự án này?",
    "questionPattern": "Why should we + [verb] + professionals for + [task]?",
    "questionPatternVi": "Hỏi lý do thuê ngoài/chuyên gia.",
    "questionCues": [
      {
        "word": "consult",
        "meaningVi": "tham vấn"
      },
      {
        "word": "outsource",
        "meaningVi": "thuê ngoài"
      },
      {
        "word": "hire",
        "meaningVi": "thuê"
      },
      {
        "word": "involve",
        "meaningVi": "liên quan"
      }
    ]
  },
  "tr-c1-04": {
    "sampleQuestionEn": "How can we start revolutionizing our interactions?",
    "sampleQuestionVi": "Làm thế nào chúng ta bắt đầu cách mạng hóa các tương tác của mình?",
    "questionPattern": "How can we start + [verb-ing] + [noun]?",
    "questionPatternVi": "Hỏi về cách bắt đầu đổi mới.",
    "questionCues": [
      {
        "word": "optimizing",
        "meaningVi": "tối ưu hóa"
      },
      {
        "word": "transforming",
        "meaningVi": "chuyển đổi"
      },
      {
        "word": "advancing",
        "meaningVi": "nâng cao"
      },
      {
        "word": "restructuring",
        "meaningVi": "tái cấu trúc"
      }
    ]
  },
  "tr-c1-05": {
    "sampleQuestionEn": "In what ways does minimalism mitigate mental clutter?",
    "sampleQuestionVi": "Chủ nghĩa tối giản làm giảm xao nhãng tâm trí bằng những cách nào?",
    "questionPattern": "In what ways does + [subject] + mitigate + [issue]?",
    "questionPatternVi": "Hỏi về tác động của một giải pháp.",
    "questionCues": [
      {
        "word": "automation",
        "meaningVi": "tự động hóa"
      },
      {
        "word": "delegation",
        "meaningVi": "việc ủy quyền"
      },
      {
        "word": "prioritization",
        "meaningVi": "việc ưu tiên"
      },
      {
        "word": "simplification",
        "meaningVi": "việc đơn giản hóa"
      }
    ]
  },
  "tr-c1-06": {
    "sampleQuestionEn": "Is fostering critical thinking vital to education?",
    "sampleQuestionVi": "Việc nuôi dưỡng tư duy phản biện có quan trọng đối với giáo dục không?",
    "questionPattern": "Is + [verb-ing] + [concept] + vital to + [field]?",
    "questionPatternVi": "Hỏi về sự quan trọng của phương pháp.",
    "questionCues": [
      {
        "word": "promoting creativity",
        "meaningVi": "thúc đẩy sáng tạo"
      },
      {
        "word": "ensuring transparency",
        "meaningVi": "đảm bảo minh bạch"
      },
      {
        "word": "enhancing collaboration",
        "meaningVi": "tăng cường cộng tác"
      },
      {
        "word": "implementing changes",
        "meaningVi": "thực hiện thay đổi"
      }
    ]
  },
  "tr-c1-07": {
    "sampleQuestionEn": "Could you clarify why the ingredients in this dish fail to meet the standard of freshness?",
    "sampleQuestionVi": "Bạn có thể làm rõ tại sao nguyên liệu trong món này không đạt tiêu chuẩn tươi sống không?",
    "questionPattern": "Could you clarify why the [noun] fails to meet the [noun]?",
    "questionPatternVi": "Dùng để hỏi làm rõ lý do tại sao thứ gì đó không đạt tiêu chuẩn.",
    "questionCues": [
      {
        "word": "service quality",
        "meaningVi": "chất lượng dịch vụ"
      },
      {
        "word": "product durability",
        "meaningVi": "độ bền sản phẩm"
      },
      {
        "word": "safety standards",
        "meaningVi": "tiêu chuẩn an toàn"
      },
      {
        "word": "expected performance",
        "meaningVi": "hiệu suất mong đợi"
      }
    ]
  },
  "tr-c1-08": {
    "sampleQuestionEn": "Given your dietary restrictions, would you like me to ensure this is prepared free from allergens?",
    "sampleQuestionVi": "Dựa trên chế độ ăn uống của bạn, bạn có muốn tôi đảm bảo món này không chứa chất gây dị ứng không?",
    "questionPattern": "Would you like me to ensure this is prepared [adverb/adjective]?",
    "questionPatternVi": "Dùng để đề nghị hỗ trợ chuẩn bị món ăn theo yêu cầu đặc biệt.",
    "questionCues": [
      {
        "word": "gluten-free",
        "meaningVi": "không chứa gluten"
      },
      {
        "word": "vegan-friendly",
        "meaningVi": "phù hợp cho người ăn chay"
      },
      {
        "word": "low-sodium",
        "meaningVi": "ít muối"
      },
      {
        "word": "nut-free",
        "meaningVi": "không chứa các loại hạt"
      }
    ]
  },
  "tr-c1-09": {
    "sampleQuestionEn": "Do you feel that your dining experience was marred by the pace of service?",
    "sampleQuestionVi": "Bạn có cảm thấy trải nghiệm ăn uống bị ảnh hưởng bởi tốc độ phục vụ không?",
    "questionPattern": "Do you feel that your [experience] was marred by [noun]?",
    "questionPatternVi": "Dùng để hỏi về trải nghiệm tiêu cực do một yếu tố nào đó.",
    "questionCues": [
      {
        "word": "hotel stay",
        "meaningVi": "kỳ nghỉ tại khách sạn"
      },
      {
        "word": "tour experience",
        "meaningVi": "trải nghiệm chuyến đi"
      },
      {
        "word": "project outcome",
        "meaningVi": "kết quả dự án"
      },
      {
        "word": "meeting flow",
        "meaningVi": "luồng cuộc họp"
      }
    ]
  },
  "tr-c1-10": {
    "sampleQuestionEn": "Do you believe that organic produce is more nutrient-dense than conventional options?",
    "sampleQuestionVi": "Bạn có tin rằng nông sản hữu cơ giàu dinh dưỡng hơn các lựa chọn thông thường không?",
    "questionPattern": "Do you believe that [subject] is more [adjective] than [subject]?",
    "questionPatternVi": "Dùng để so sánh đặc điểm giữa hai nhóm thực phẩm hoặc lựa chọn.",
    "questionCues": [
      {
        "word": "high-end appliances",
        "meaningVi": "thiết bị cao cấp"
      },
      {
        "word": "electric cars",
        "meaningVi": "xe điện"
      },
      {
        "word": "online courses",
        "meaningVi": "khóa học trực tuyến"
      },
      {
        "word": "local goods",
        "meaningVi": "hàng hóa nội địa"
      }
    ]
  },
  "tr-c1-11": {
    "sampleQuestionEn": "Is investing in high-end appliances a judicious long-term decision in your opinion?",
    "sampleQuestionVi": "Theo bạn, đầu tư vào thiết bị cao cấp có phải là quyết định khôn ngoan lâu dài không?",
    "questionPattern": "Is [action] a [adjective] decision in your opinion?",
    "questionPatternVi": "Dùng để hỏi quan điểm về tính hợp lý của một quyết định.",
    "questionCues": [
      {
        "word": "outsourcing tasks",
        "meaningVi": "thuê ngoài các công việc"
      },
      {
        "word": "remote working",
        "meaningVi": "làm việc từ xa"
      },
      {
        "word": "upgrading software",
        "meaningVi": "nâng cấp phần mềm"
      },
      {
        "word": "adopting green energy",
        "meaningVi": "chuyển sang năng lượng xanh"
      }
    ]
  },
  "tr-c1-12": {
    "sampleQuestionEn": "Are meat alternatives gaining traction among your peer group?",
    "sampleQuestionVi": "Các lựa chọn thay thế thịt có đang được ưa chuộng trong nhóm bạn của bạn không?",
    "questionPattern": "Are [trend] gaining traction among [group]?",
    "questionPatternVi": "Dùng để hỏi về độ phổ biến của một xu hướng trong một nhóm đối tượng.",
    "questionCues": [
      {
        "word": "digital payment",
        "meaningVi": "thanh toán kỹ thuật số"
      },
      {
        "word": "fitness apps",
        "meaningVi": "ứng dụng thể dục"
      },
      {
        "word": "co-working spaces",
        "meaningVi": "không gian làm việc chung"
      },
      {
        "word": "sustainable brands",
        "meaningVi": "các thương hiệu bền vững"
      }
    ]
  },
  "tr-c1-13": {
    "sampleQuestionEn": "Has the flight delay caused significant inconvenience to your travel schedule?",
    "sampleQuestionVi": "Việc hoãn chuyến bay có gây ra sự bất tiện đáng kể cho lịch trình của bạn không?",
    "questionPattern": "Has [event] caused significant inconvenience to [noun]?",
    "questionPatternVi": "Dùng để hỏi về ảnh hưởng của một sự cố ngoài ý muốn.",
    "questionCues": [
      {
        "word": "system outage",
        "meaningVi": "gián đoạn hệ thống"
      },
      {
        "word": "meeting cancellation",
        "meaningVi": "hủy cuộc họp"
      },
      {
        "word": "traffic congestion",
        "meaningVi": "tắc nghẽn giao thông"
      },
      {
        "word": "software bug",
        "meaningVi": "lỗi phần mềm"
      }
    ]
  },
  "tr-c1-14": {
    "sampleQuestionEn": "Would you say the hotel infrastructure is incongruous with its service quality?",
    "sampleQuestionVi": "Bạn có cho rằng cơ sở hạ tầng khách sạn không tương xứng với chất lượng dịch vụ không?",
    "questionPattern": "Would you say [noun] is incongruous with [noun]?",
    "questionPatternVi": "Dùng để hỏi sự thiếu đồng bộ giữa hai yếu tố.",
    "questionCues": [
      {
        "word": "marketing effort",
        "meaningVi": "nỗ lực marketing"
      },
      {
        "word": "price point",
        "meaningVi": "mức giá"
      },
      {
        "word": "employee salary",
        "meaningVi": "lương nhân viên"
      },
      {
        "word": "design aesthetics",
        "meaningVi": "tính thẩm mỹ thiết kế"
      }
    ]
  },
  "tr-c1-15": {
    "sampleQuestionEn": "Could you guide me through the optimal route to the center during peak hours?",
    "sampleQuestionVi": "Bạn có thể hướng dẫn tôi lộ trình tối ưu đến trung tâm vào giờ cao điểm không?",
    "questionPattern": "Could you guide me through [noun] to [place]?",
    "questionPatternVi": "Dùng để hỏi nhờ hướng dẫn lộ trình hoặc cách làm.",
    "questionCues": [
      {
        "word": "registration process",
        "meaningVi": "quy trình đăng ký"
      },
      {
        "word": "installation steps",
        "meaningVi": "các bước cài đặt"
      },
      {
        "word": "emergency protocol",
        "meaningVi": "quy trình khẩn cấp"
      },
      {
        "word": "application filing",
        "meaningVi": "nộp đơn đăng ký"
      }
    ]
  },
  "tr-c1-16": {
    "sampleQuestionEn": "Based on your preferences, are you open to exploring lesser-known historical landmarks?",
    "sampleQuestionVi": "Dựa trên sở thích của bạn, bạn có sẵn sàng khám phá các địa danh lịch sử ít nổi tiếng không?",
    "questionPattern": "Based on your preferences, are you open to [verb-ing]?",
    "questionPatternVi": "Dùng để đề xuất lựa chọn dựa trên ý muốn của người đối diện.",
    "questionCues": [
      {
        "word": "trying new cuisines",
        "meaningVi": "thử các món ăn mới"
      },
      {
        "word": "visiting museums",
        "meaningVi": "thăm bảo tàng"
      },
      {
        "word": "taking alternative routes",
        "meaningVi": "đi lộ trình thay thế"
      },
      {
        "word": "joining group tours",
        "meaningVi": "tham gia tour nhóm"
      }
    ]
  },
  "tr-c1-17": {
    "sampleQuestionEn": "Is familiarizing yourself with entry requirements a prerequisite for this trip?",
    "sampleQuestionVi": "Việc tìm hiểu các quy định nhập cảnh có phải là yếu tố tiên quyết cho chuyến đi này không?",
    "questionPattern": "Is [verb-ing] a prerequisite for [noun]?",
    "questionPatternVi": "Dùng để hỏi về yếu tố bắt buộc trước khi bắt đầu việc gì.",
    "questionCues": [
      {
        "word": "getting insurance",
        "meaningVi": "mua bảo hiểm"
      },
      {
        "word": "checking the budget",
        "meaningVi": "kiểm tra ngân sách"
      },
      {
        "word": "reviewing contracts",
        "meaningVi": "xem xét hợp đồng"
      },
      {
        "word": "securing permits",
        "meaningVi": "xin giấy phép"
      }
    ]
  },
  "tr-c1-18": {
    "sampleQuestionEn": "Do you agree that the industry must prioritize sustainable practices?",
    "sampleQuestionVi": "Bạn có đồng ý rằng ngành này phải ưu tiên các thực hành bền vững không?",
    "questionPattern": "Do you agree that [subject] must prioritize [noun]?",
    "questionPatternVi": "Dùng để hỏi quan điểm về sự ưu tiên trong một lĩnh vực.",
    "questionCues": [
      {
        "word": "renewable energy",
        "meaningVi": "năng lượng tái tạo"
      },
      {
        "word": "digital literacy",
        "meaningVi": "trình độ kỹ thuật số"
      },
      {
        "word": "customer privacy",
        "meaningVi": "quyền riêng tư khách hàng"
      },
      {
        "word": "staff training",
        "meaningVi": "đào tạo nhân viên"
      }
    ]
  },
  "tr-c1-19": {
    "sampleQuestionEn": "Has the project surpassed expectations because of the seamless collaboration?",
    "sampleQuestionVi": "Dự án đã vượt mong đợi nhờ sự phối hợp trôi chảy phải không?",
    "questionPattern": "Has [project] surpassed expectations because of [noun]?",
    "questionPatternVi": "Dùng để hỏi nguyên nhân dẫn đến thành công vượt mong đợi.",
    "questionCues": [
      {
        "word": "innovative tools",
        "meaningVi": "các công cụ sáng tạo"
      },
      {
        "word": "expert guidance",
        "meaningVi": "sự hướng dẫn chuyên môn"
      },
      {
        "word": "clear communication",
        "meaningVi": "giao tiếp rõ ràng"
      },
      {
        "word": "resource allocation",
        "meaningVi": "phân bổ nguồn lực"
      }
    ]
  },
  "tr-c1-20": {
    "sampleQuestionEn": "Should we identify the root cause before proposing any remedial measures?",
    "sampleQuestionVi": "Chúng ta có nên xác định căn nguyên trước khi đề xuất các biện pháp khắc phục không?",
    "questionPattern": "Should we [verb] before [verb-ing]?",
    "questionPatternVi": "Dùng để hỏi về thứ tự ưu tiên của hành động.",
    "questionCues": [
      {
        "word": "consult stakeholders",
        "meaningVi": "tham khảo các bên liên quan"
      },
      {
        "word": "analyze data",
        "meaningVi": "phân tích dữ liệu"
      },
      {
        "word": "review the budget",
        "meaningVi": "xem xét ngân sách"
      },
      {
        "word": "test the prototype",
        "meaningVi": "thử nghiệm bản mẫu"
      }
    ]
  },
  "tr-c1-21": {
    "sampleQuestionEn": "Will this strategy bolster our competitive positioning in the market?",
    "sampleQuestionVi": "Chiến lược này có tăng cường vị thế cạnh tranh của chúng ta trên thị trường không?",
    "questionPattern": "Will this [action] bolster our [goal]?",
    "questionPatternVi": "Dùng để hỏi về tác động của một chiến lược hoặc hành động.",
    "questionCues": [
      {
        "word": "marketing campaign",
        "meaningVi": "chiến dịch marketing"
      },
      {
        "word": "product upgrade",
        "meaningVi": "nâng cấp sản phẩm"
      },
      {
        "word": "expansion plan",
        "meaningVi": "kế hoạch mở rộng"
      },
      {
        "word": "hiring initiative",
        "meaningVi": "sáng kiến tuyển dụng"
      }
    ]
  },
  "tr-c1-22": {
    "sampleQuestionEn": "Do you appreciate the feedback and plan to consider necessary adjustments?",
    "sampleQuestionVi": "Bạn có tiếp nhận phản hồi và dự định xem xét các điều chỉnh cần thiết không?",
    "questionPattern": "Do you appreciate [noun] and plan to [verb]?",
    "questionPatternVi": "Dùng để hỏi thái độ tiếp nhận góp ý và hành động tiếp theo.",
    "questionCues": [
      {
        "word": "constructive critique",
        "meaningVi": "lời phê bình mang tính xây dựng"
      },
      {
        "word": "client suggestions",
        "meaningVi": "gợi ý của khách hàng"
      },
      {
        "word": "mentor advice",
        "meaningVi": "lời khuyên của người hướng dẫn"
      },
      {
        "word": "performance review",
        "meaningVi": "đánh giá hiệu suất"
      }
    ]
  },
  "tr-c1-23": {
    "sampleQuestionEn": "Must budget allocation be executed judiciously to maximize investment returns?",
    "sampleQuestionVi": "Việc phân bổ ngân sách có phải được thực hiện thận trọng để tối đa hóa hiệu quả đầu tư không?",
    "questionPattern": "Must [noun] be executed [adverb] to [verb]?",
    "questionPatternVi": "Dùng để hỏi về cách thức thực hiện một công việc để đạt hiệu quả.",
    "questionCues": [
      {
        "word": "resource distribution",
        "meaningVi": "phân phối nguồn lực"
      },
      {
        "word": "risk assessment",
        "meaningVi": "đánh giá rủi ro"
      },
      {
        "word": "time management",
        "meaningVi": "quản lý thời gian"
      },
      {
        "word": "strategic planning",
        "meaningVi": "hoạch định chiến lược"
      }
    ]
  },
  "tr-c1-24": {
    "sampleQuestionEn": "Is a robust corporate culture a pivotal factor in maintaining engagement?",
    "sampleQuestionVi": "Văn hóa doanh nghiệp vững mạnh có phải là nhân tố then chốt để duy trì sự gắn kết không?",
    "questionPattern": "Is [noun] a pivotal factor in [verb-ing]?",
    "questionPatternVi": "Dùng để hỏi về mức độ quan trọng của một yếu tố trong công việc.",
    "questionCues": [
      {
        "word": "clear leadership",
        "meaningVi": "sự lãnh đạo rõ ràng"
      },
      {
        "word": "team collaboration",
        "meaningVi": "sự hợp tác nhóm"
      },
      {
        "word": "employee training",
        "meaningVi": "đào tạo nhân viên"
      },
      {
        "word": "effective communication",
        "meaningVi": "giao tiếp hiệu quả"
      }
    ]
  },
  "tr-c1-25": {
    "sampleQuestionEn": "Can we pinpoint the root cause of this degradation immediately?",
    "sampleQuestionVi": "Chúng ta có thể xác định tận gốc nguyên nhân của sự sụt giảm này ngay lập tức không?",
    "questionPattern": "Can we pinpoint [noun] immediately?",
    "questionPatternVi": "Dùng để hỏi khả năng xác định vấn đề nhanh chóng.",
    "questionCues": [
      {
        "word": "performance issues",
        "meaningVi": "vấn đề hiệu suất"
      },
      {
        "word": "technical glitches",
        "meaningVi": "lỗi kỹ thuật"
      },
      {
        "word": "customer complaints",
        "meaningVi": "khiếu nại của khách hàng"
      },
      {
        "word": "production delays",
        "meaningVi": "chậm trễ trong sản xuất"
      }
    ]
  },
  "tr-c1-26": {
    "sampleQuestionEn": "Will streamlining this process enable us to optimize our output?",
    "sampleQuestionVi": "Việc tinh giản quy trình này có giúp chúng ta tối ưu hóa sản lượng không?",
    "questionPattern": "Will [action] enable us to [verb]?",
    "questionPatternVi": "Dùng để hỏi về kết quả của một giải pháp cải tiến.",
    "questionCues": [
      {
        "word": "automating tasks",
        "meaningVi": "tự động hóa các tác vụ"
      },
      {
        "word": "hiring experts",
        "meaningVi": "thuê chuyên gia"
      },
      {
        "word": "using new software",
        "meaningVi": "sử dụng phần mềm mới"
      },
      {
        "word": "reducing meetings",
        "meaningVi": "giảm bớt các cuộc họp"
      }
    ]
  },
  "tr-c1-27": {
    "sampleQuestionEn": "Does this project necessitate a comprehensive feasibility study before implementation?",
    "sampleQuestionVi": "Dự án này có đòi hỏi một nghiên cứu tính khả thi toàn diện trước khi triển khai không?",
    "questionPattern": "Does [noun] necessitate [noun] before [noun]?",
    "questionPatternVi": "Dùng để hỏi về yêu cầu bắt buộc trước khi bắt đầu dự án.",
    "questionCues": [
      {
        "word": "new software launch",
        "meaningVi": "ra mắt phần mềm mới"
      },
      {
        "word": "market entry",
        "meaningVi": "gia nhập thị trường"
      },
      {
        "word": "system migration",
        "meaningVi": "chuyển đổi hệ thống"
      },
      {
        "word": "facility expansion",
        "meaningVi": "mở rộng cơ sở"
      }
    ]
  },
  "tr-c1-28": {
    "sampleQuestionEn": "Lacking contingency measures, is the system vulnerable to exploits?",
    "sampleQuestionVi": "Nếu thiếu các biện pháp dự phòng, hệ thống có dễ bị tổn thương trước các cuộc tấn công không?",
    "questionPattern": "Lacking [noun], is [noun] vulnerable to [noun]?",
    "questionPatternVi": "Dùng để hỏi về rủi ro của hệ thống nếu thiếu giải pháp dự phòng.",
    "questionCues": [
      {
        "word": "safety training",
        "meaningVi": "đào tạo an toàn"
      },
      {
        "word": "backup protocols",
        "meaningVi": "quy trình sao lưu"
      },
      {
        "word": "clear guidance",
        "meaningVi": "hướng dẫn rõ ràng"
      },
      {
        "word": "quality control",
        "meaningVi": "kiểm soát chất lượng"
      }
    ]
  },
  "tr-c1-29": {
    "sampleQuestionEn": "Is strict adherence to safety protocols your utmost priority?",
    "sampleQuestionVi": "Việc tuân thủ nghiêm ngặt các quy định an toàn có phải là ưu tiên cao nhất của bạn không?",
    "questionPattern": "Is [noun] your utmost priority?",
    "questionPatternVi": "Dùng để hỏi về mức độ quan trọng của một quy tắc.",
    "questionCues": [
      {
        "word": "customer satisfaction",
        "meaningVi": "sự hài lòng của khách hàng"
      },
      {
        "word": "data integrity",
        "meaningVi": "tính toàn vẹn dữ liệu"
      },
      {
        "word": "meeting deadlines",
        "meaningVi": "đảm bảo thời hạn"
      },
      {
        "word": "team morale",
        "meaningVi": "tinh thần đội ngũ"
      }
    ]
  },
  "tr-c1-30": {
    "sampleQuestionEn": "Does the incompatibility between modules exacerbate the latency issues?",
    "sampleQuestionVi": "Sự không tương thích giữa các mô-đun có làm trầm trọng thêm vấn đề về độ trễ không?",
    "questionPattern": "Does [noun] exacerbate [noun]?",
    "questionPatternVi": "Dùng để hỏi nguyên nhân gây tồi tệ thêm cho tình trạng hiện tại.",
    "questionCues": [
      {
        "word": "outdated equipment",
        "meaningVi": "thiết bị lỗi thời"
      },
      {
        "word": "poor planning",
        "meaningVi": "kế hoạch kém"
      },
      {
        "word": "lack of resources",
        "meaningVi": "thiếu hụt nguồn lực"
      },
      {
        "word": "miscommunication",
        "meaningVi": "giao tiếp sai lệch"
      }
    ]
  },
  "tr-c1-31": {
    "sampleQuestionEn": "Will modernizing the infrastructure mitigate unplanned downtime?",
    "sampleQuestionVi": "Việc hiện đại hóa hạ tầng có giúp giảm thiểu thời gian ngừng hoạt động ngoài ý muốn không?",
    "questionPattern": "Will [action] mitigate [noun]?",
    "questionPatternVi": "Dùng để hỏi về tác động của giải pháp đối với một rủi ro.",
    "questionCues": [
      {
        "word": "staff training",
        "meaningVi": "đào tạo nhân viên"
      },
      {
        "word": "new policies",
        "meaningVi": "các chính sách mới"
      },
      {
        "word": "regular maintenance",
        "meaningVi": "bảo trì định kỳ"
      },
      {
        "word": "automated testing",
        "meaningVi": "kiểm thử tự động"
      }
    ]
  },
  "tr-c1-32": {
    "sampleQuestionEn": "Given your background, do you expect the compensation to reflect your expertise?",
    "sampleQuestionVi": "Dựa trên kinh nghiệm của bạn, bạn có kỳ vọng mức đãi ngộ phản ánh đúng năng lực chuyên môn không?",
    "questionPattern": "Given [noun], do you expect [noun] to reflect [noun]?",
    "questionPatternVi": "Dùng để hỏi về kỳ vọng quyền lợi dựa trên năng lực.",
    "questionCues": [
      {
        "word": "years of experience",
        "meaningVi": "số năm kinh nghiệm"
      },
      {
        "word": "academic qualifications",
        "meaningVi": "bằng cấp học vấn"
      },
      {
        "word": "current market rates",
        "meaningVi": "mức giá thị trường hiện tại"
      },
      {
        "word": "proven track record",
        "meaningVi": "thành tích đã được chứng minh"
      }
    ]
  },
  "tr-c1-33": {
    "sampleQuestionEn": "Does your primary strength lie in your ability to coordinate cross-functional teams?",
    "sampleQuestionVi": "Điểm mạnh cốt lõi của bạn có nằm ở khả năng điều phối các đội ngũ đa chức năng không?",
    "questionPattern": "Does your strength lie in your ability to [verb]?",
    "questionPatternVi": "Dùng để hỏi về thế mạnh cá nhân.",
    "questionCues": [
      {
        "word": "solve complex problems",
        "meaningVi": "giải quyết vấn đề phức tạp"
      },
      {
        "word": "negotiate business deals",
        "meaningVi": "đàm phán các thỏa thuận"
      },
      {
        "word": "mentor junior staff",
        "meaningVi": "hướng dẫn nhân viên mới"
      },
      {
        "word": "optimize production flows",
        "meaningVi": "tối ưu quy trình sản xuất"
      }
    ]
  },
  "tr-c1-34": {
    "sampleQuestionEn": "Do you resolve conflicts by fostering open dialogue among team members?",
    "sampleQuestionVi": "Bạn có giải quyết xung đột bằng cách thúc đẩy đối thoại cởi mở giữa các thành viên không?",
    "questionPattern": "Do you [verb] by [verb-ing]?",
    "questionPatternVi": "Dùng để hỏi về phương pháp xử lý công việc.",
    "questionCues": [
      {
        "word": "manage stress",
        "meaningVi": "quản lý căng thẳng"
      },
      {
        "word": "improve performance",
        "meaningVi": "cải thiện hiệu suất"
      },
      {
        "word": "build trust",
        "meaningVi": "xây dựng niềm tin"
      },
      {
        "word": "delegate tasks",
        "meaningVi": "phân công nhiệm vụ"
      }
    ]
  },
  "tr-c1-35": {
    "sampleQuestionEn": "Is effective leadership about inspiring others rather than just delegating?",
    "sampleQuestionVi": "Lãnh đạo hiệu quả là truyền cảm hứng cho người khác thay vì chỉ phân công nhiệm vụ phải không?",
    "questionPattern": "Is [noun] about [verb-ing] rather than [verb-ing]?",
    "questionPatternVi": "Dùng để hỏi về định nghĩa hoặc bản chất của một khái niệm.",
    "questionCues": [
      {
        "word": "management",
        "meaningVi": "quản lý"
      },
      {
        "word": "mentorship",
        "meaningVi": "công tác cố vấn"
      },
      {
        "word": "entrepreneurship",
        "meaningVi": "khởi nghiệp"
      },
      {
        "word": "professionalism",
        "meaningVi": "tính chuyên nghiệp"
      }
    ]
  },
  "tr-c1-36": {
    "sampleQuestionEn": "Given market trends, do you anticipate an irreversible shift toward digitalization?",
    "sampleQuestionVi": "Dựa trên xu hướng thị trường, bạn có dự đoán sự chuyển dịch không thể đảo ngược sang số hóa không?",
    "questionPattern": "Given [noun], do you anticipate [noun]?",
    "questionPatternVi": "Dùng để hỏi về dự đoán dựa trên dữ liệu hiện tại.",
    "questionCues": [
      {
        "word": "global demand",
        "meaningVi": "nhu cầu toàn cầu"
      },
      {
        "word": "economic growth",
        "meaningVi": "tăng trưởng kinh tế"
      },
      {
        "word": "consumer behavior",
        "meaningVi": "hành vi người tiêu dùng"
      },
      {
        "word": "technological advances",
        "meaningVi": "tiến bộ công nghệ"
      }
    ]
  },
  "tr-c1-37": {
    "sampleQuestionEn": "Are you fully committed to contributing to the achievement of our objectives?",
    "sampleQuestionVi": "Bạn có cam kết hoàn toàn đóng góp vào việc đạt được các mục tiêu của chúng ta không?",
    "questionPattern": "Are you committed to [verb-ing]?",
    "questionPatternVi": "Dùng để hỏi về cam kết đối với công việc.",
    "questionCues": [
      {
        "word": "the new project",
        "meaningVi": "dự án mới"
      },
      {
        "word": "long-term goals",
        "meaningVi": "các mục tiêu dài hạn"
      },
      {
        "word": "team success",
        "meaningVi": "thành công của nhóm"
      },
      {
        "word": "company values",
        "meaningVi": "giá trị công ty"
      }
    ]
  },
  "tr-c1-38": {
    "sampleQuestionEn": "Should we consider adopting modern methodologies instead of legacy practices?",
    "sampleQuestionVi": "Chúng ta có nên cân nhắc áp dụng các phương pháp hiện đại thay vì cách làm cũ không?",
    "questionPattern": "Should we consider [verb-ing] instead of [noun]?",
    "questionPatternVi": "Dùng để hỏi về việc thay đổi phương pháp làm việc.",
    "questionCues": [
      {
        "word": "digital solutions",
        "meaningVi": "giải pháp kỹ thuật số"
      },
      {
        "word": "agile workflows",
        "meaningVi": "quy trình làm việc linh hoạt"
      },
      {
        "word": "automated reporting",
        "meaningVi": "báo cáo tự động"
      },
      {
        "word": "remote meetings",
        "meaningVi": "cuộc họp từ xa"
      }
    ]
  },
  "tr-c1-39": {
    "sampleQuestionEn": "Does this condition warrant close monitoring to prevent complications?",
    "sampleQuestionVi": "Tình trạng này có đòi hỏi phải theo dõi sát sao để ngăn ngừa biến chứng không?",
    "questionPattern": "Does [noun] warrant [noun]?",
    "questionPatternVi": "Dùng để hỏi về sự cần thiết của một hành động bảo vệ.",
    "questionCues": [
      {
        "word": "software installation",
        "meaningVi": "cài đặt phần mềm"
      },
      {
        "word": "server maintenance",
        "meaningVi": "bảo trì máy chủ"
      },
      {
        "word": "project timeline",
        "meaningVi": "tiến độ dự án"
      },
      {
        "word": "market volatility",
        "meaningVi": "biến động thị trường"
      }
    ]
  },
  "tr-c1-40": {
    "sampleQuestionEn": "Is maintaining a balanced diet a critical factor for long-term health?",
    "sampleQuestionVi": "Việc duy trì chế độ ăn cân bằng có phải là yếu tố then chốt cho sức khỏe lâu dài không?",
    "questionPattern": "Is [verb-ing] a critical factor for [noun]?",
    "questionPatternVi": "Dùng để hỏi về tầm quan trọng của một hành động.",
    "questionCues": [
      {
        "word": "daily exercise",
        "meaningVi": "tập thể dục hàng ngày"
      },
      {
        "word": "financial saving",
        "meaningVi": "tiết kiệm tài chính"
      },
      {
        "word": "continuous learning",
        "meaningVi": "học tập liên tục"
      },
      {
        "word": "regular practice",
        "meaningVi": "luyện tập thường xuyên"
      }
    ]
  },
  "tr-c1-41": {
    "sampleQuestionEn": "Are you committed to addressing all customer concerns with diligence?",
    "sampleQuestionVi": "Bạn có cam kết giải quyết mọi mối bận tâm của khách hàng một cách thấu đáo không?",
    "questionPattern": "Are you committed to [verb-ing] with [noun]?",
    "questionPatternVi": "Dùng để hỏi về cam kết giải quyết vấn đề.",
    "questionCues": [
      {
        "word": "technical issues",
        "meaningVi": "vấn đề kỹ thuật"
      },
      {
        "word": "security requests",
        "meaningVi": "yêu cầu bảo mật"
      },
      {
        "word": "service complaints",
        "meaningVi": "khiếu nại dịch vụ"
      },
      {
        "word": "feedback reports",
        "meaningVi": "báo cáo phản hồi"
      }
    ]
  },
  "tr-c1-42": {
    "sampleQuestionEn": "Could you provide all necessary documentation to expedite your application?",
    "sampleQuestionVi": "Bạn có thể cung cấp đầy đủ giấy tờ cần thiết để đẩy nhanh tiến độ làm đơn không?",
    "questionPattern": "Could you provide [noun] to expedite [noun]?",
    "questionPatternVi": "Dùng để yêu cầu giấy tờ để làm nhanh thủ tục.",
    "questionCues": [
      {
        "word": "proof of identity",
        "meaningVi": "bằng chứng định danh"
      },
      {
        "word": "financial records",
        "meaningVi": "hồ sơ tài chính"
      },
      {
        "word": "project reports",
        "meaningVi": "báo cáo dự án"
      },
      {
        "word": "signed contracts",
        "meaningVi": "hợp đồng đã ký"
      }
    ]
  },
  "tr-c1-43": {
    "sampleQuestionEn": "Does this policy offer comprehensive coverage against unforeseen risks?",
    "sampleQuestionVi": "Chính sách này có cung cấp sự bảo vệ toàn diện trước các rủi ro không lường trước không?",
    "questionPattern": "Does [noun] offer comprehensive coverage against [noun]?",
    "questionPatternVi": "Dùng để hỏi về phạm vi bảo hiểm hoặc bảo vệ.",
    "questionCues": [
      {
        "word": "cyber threats",
        "meaningVi": "mối đe dọa mạng"
      },
      {
        "word": "market downturns",
        "meaningVi": "suy thoái thị trường"
      },
      {
        "word": "legal disputes",
        "meaningVi": "tranh chấp pháp lý"
      },
      {
        "word": "data loss",
        "meaningVi": "mất dữ liệu"
      }
    ]
  },
  "tr-c1-44": {
    "sampleQuestionEn": "Will services be temporarily interrupted for the scheduled system upgrades?",
    "sampleQuestionVi": "Dịch vụ có bị gián đoạn tạm thời để nâng cấp hệ thống theo lịch trình không?",
    "questionPattern": "Will [noun] be temporarily interrupted for [noun]?",
    "questionPatternVi": "Dùng để hỏi về lịch gián đoạn dịch vụ.",
    "questionCues": [
      {
        "word": "server maintenance",
        "meaningVi": "bảo trì máy chủ"
      },
      {
        "word": "software patches",
        "meaningVi": "vá lỗi phần mềm"
      },
      {
        "word": "infrastructure work",
        "meaningVi": "công việc hạ tầng"
      },
      {
        "word": "database migration",
        "meaningVi": "di chuyển cơ sở dữ liệu"
      }
    ]
  },
  "tr-c1-45": {
    "sampleQuestionEn": "Is improving communication skills the cornerstone of professional success?",
    "sampleQuestionVi": "Cải thiện kỹ năng giao tiếp có phải là nền tảng của thành công trong sự nghiệp không?",
    "questionPattern": "Is [verb-ing] the cornerstone of [noun]?",
    "questionPatternVi": "Dùng để hỏi về yếu tố nền tảng cho sự thành công.",
    "questionCues": [
      {
        "word": "continuous innovation",
        "meaningVi": "đổi mới liên tục"
      },
      {
        "word": "strategic planning",
        "meaningVi": "hoạch định chiến lược"
      },
      {
        "word": "team collaboration",
        "meaningVi": "sự hợp tác nhóm"
      },
      {
        "word": "effective networking",
        "meaningVi": "mở rộng mối quan hệ"
      }
    ]
  },
  "tr-c1-46": {
    "sampleQuestionEn": "Would you mind walking me through the process of using this software?",
    "sampleQuestionVi": "Nếu không phiền, bạn có thể hướng dẫn tôi quy trình sử dụng phần mềm này không?",
    "questionPattern": "Would you mind walking me through [noun]?",
    "questionPatternVi": "Dùng để nhờ người khác hướng dẫn chi tiết.",
    "questionCues": [
      {
        "word": "new interface",
        "meaningVi": "giao diện mới"
      },
      {
        "word": "registration portal",
        "meaningVi": "cổng đăng ký"
      },
      {
        "word": "troubleshooting guide",
        "meaningVi": "hướng dẫn xử lý lỗi"
      },
      {
        "word": "reporting tool",
        "meaningVi": "công cụ báo cáo"
      }
    ]
  },
  "tr-c1-47": {
    "sampleQuestionEn": "Is it possible to stay in touch and exchange ideas on future projects?",
    "sampleQuestionVi": "Có thể giữ liên lạc và trao đổi ý tưởng về các dự án tương lai không?",
    "questionPattern": "Is it possible to [verb] and [verb]?",
    "questionPatternVi": "Dùng để đề xuất việc kết nối và hợp tác.",
    "questionCues": [
      {
        "word": "share resources",
        "meaningVi": "chia sẻ tài nguyên"
      },
      {
        "word": "compare results",
        "meaningVi": "so sánh kết quả"
      },
      {
        "word": "explore opportunities",
        "meaningVi": "khám phá cơ hội"
      },
      {
        "word": "collaborate further",
        "meaningVi": "hợp tác sâu hơn"
      }
    ]
  },
  "tr-c1-48": {
    "sampleQuestionEn": "Do you prefer quiet evenings with books rather than loud activities?",
    "sampleQuestionVi": "Bạn thích những buổi tối yên tĩnh với sách hơn là các hoạt động ồn ào phải không?",
    "questionPattern": "Do you prefer [noun] rather than [noun]?",
    "questionPatternVi": "Dùng để hỏi về sở thích cá nhân.",
    "questionCues": [
      {
        "word": "remote meetings",
        "meaningVi": "họp từ xa"
      },
      {
        "word": "solo projects",
        "meaningVi": "dự án cá nhân"
      },
      {
        "word": "structured plans",
        "meaningVi": "kế hoạch chi tiết"
      },
      {
        "word": "classic music",
        "meaningVi": "nhạc cổ điển"
      }
    ]
  },
  "tr-c1-49": {
    "sampleQuestionEn": "Is this change the inevitable consequence of technological progress?",
    "sampleQuestionVi": "Sự thay đổi này có phải là kết quả tất yếu của tiến bộ công nghệ không?",
    "questionPattern": "Is [noun] the inevitable consequence of [noun]?",
    "questionPatternVi": "Dùng để hỏi về sự tất yếu của một kết quả.",
    "questionCues": [
      {
        "word": "market globalization",
        "meaningVi": "toàn cầu hóa thị trường"
      },
      {
        "word": "changing laws",
        "meaningVi": "thay đổi luật lệ"
      },
      {
        "word": "economic shift",
        "meaningVi": "chuyển dịch kinh tế"
      },
      {
        "word": "corporate restructuring",
        "meaningVi": "tái cấu trúc doanh nghiệp"
      }
    ]
  },
  "tr-c1-50": {
    "sampleQuestionEn": "Do you agree that diversity plays a pivotal role in creativity?",
    "sampleQuestionVi": "Bạn có đồng ý rằng sự đa dạng đóng vai trò then chốt trong sự sáng tạo không?",
    "questionPattern": "Do you agree that [noun] plays a pivotal role in [noun]?",
    "questionPatternVi": "Dùng để hỏi về quan điểm về vai trò của một yếu tố.",
    "questionCues": [
      {
        "word": "teamwork",
        "meaningVi": "làm việc nhóm"
      },
      {
        "word": "constant practice",
        "meaningVi": "luyện tập liên tục"
      },
      {
        "word": "critical thinking",
        "meaningVi": "tư duy phản biện"
      },
      {
        "word": "clear leadership",
        "meaningVi": "lãnh đạo rõ ràng"
      }
    ]
  }
};
