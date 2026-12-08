import { ScenarioStudyPhrase, ScenarioStudyVocab } from '../../types';

export const SCENARIO_STUDY_GUIDES: Record<
  string,
  { studyVocabulary: ScenarioStudyVocab[]; studyPhrases: ScenarioStudyPhrase[] }
> = {
  "yt-des-restaurant": {
    "studyVocabulary": [
      {
        "word": "Menu",
        "ipa": "/ˈmen.juː/",
        "partOfSpeech": "noun",
        "meaningVi": "thực đơn",
        "exampleEn": "Could we see the menu, please?"
      },
      {
        "word": "Order",
        "ipa": "/ˈɔː.dər/",
        "partOfSpeech": "verb",
        "meaningVi": "gọi món",
        "exampleEn": "Are you ready to order?"
      },
      {
        "word": "Grilled",
        "ipa": "/ɡrɪld/",
        "partOfSpeech": "adjective",
        "meaningVi": "nướng (trên vỉ)",
        "exampleEn": "I would like the grilled chicken."
      },
      {
        "word": "Creamy",
        "ipa": "/ˈkriː.mi/",
        "partOfSpeech": "adjective",
        "meaningVi": "béo ngậy/nhiều kem",
        "exampleEn": "The soup is very creamy and delicious."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "A table for two?",
        "meaningVi": "Một bàn cho hai người?",
        "usageNoteVi": "Dùng khi bước vào nhà hàng để hỏi về chỗ ngồi.",
        "exampleEn": "Good evening! A table for two, please."
      },
      {
        "phrase": "Could we sit near...",
        "meaningVi": "Chúng tôi có thể ngồi gần...",
        "usageNoteVi": "Cách yêu cầu lịch sự vị trí bàn mong muốn.",
        "exampleEn": "Could we sit near the window?"
      },
      {
        "phrase": "What is the soup of the day?",
        "meaningVi": "Món súp hôm nay là gì?",
        "usageNoteVi": "Hỏi về món đặc biệt có trong ngày.",
        "exampleEn": "What is the soup of the day?"
      }
    ]
  },
  "yt-des-fast-food": {
    "studyVocabulary": [
      {
        "word": "Combo",
        "ipa": "/ˈkɒm.bəʊ/",
        "partOfSpeech": "noun",
        "meaningVi": "suất ăn kết hợp",
        "exampleEn": "I want a cheeseburger combo."
      },
      {
        "word": "Size",
        "ipa": "/saɪz/",
        "partOfSpeech": "noun",
        "meaningVi": "kích cỡ",
        "exampleEn": "What size drink do you want?"
      },
      {
        "word": "Takeaway",
        "ipa": "/ˈteɪk.ə.weɪ/",
        "partOfSpeech": "noun",
        "meaningVi": "đồ ăn mang đi",
        "exampleEn": "Is that for here or takeaway?"
      },
      {
        "word": "Cheeseburger",
        "ipa": "/ˈtʃiːzˌbɜː.ɡər/",
        "partOfSpeech": "noun",
        "meaningVi": "bánh mì kẹp phô mai",
        "exampleEn": "One cheeseburger, please."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "For here or to go?",
        "meaningVi": "Ăn tại chỗ hay mang đi?",
        "usageNoteVi": "Câu hỏi phổ biến tại các quán ăn nhanh.",
        "exampleEn": "Is that for here or to go?"
      },
      {
        "phrase": "Need a minute?",
        "meaningVi": "Cần thêm thời gian không?",
        "usageNoteVi": "Hỏi khách hàng nếu họ chưa chọn được món.",
        "exampleEn": "Do you need a minute to decide?"
      },
      {
        "phrase": "No ice",
        "meaningVi": "Không đá",
        "usageNoteVi": "Yêu cầu cho đồ uống lạnh.",
        "exampleEn": "I would like an orange juice with no ice."
      }
    ]
  },
  "yt-des-supermarket": {
    "studyVocabulary": [
      {
        "word": "Aisle",
        "ipa": "/aɪl/",
        "partOfSpeech": "noun",
        "meaningVi": "lối đi giữa các quầy hàng",
        "exampleEn": "Which aisle is the pasta in?"
      },
      {
        "word": "Shelf",
        "ipa": "/ʃelf/",
        "partOfSpeech": "noun",
        "meaningVi": "kệ hàng",
        "exampleEn": "It is on the middle shelf."
      },
      {
        "word": "On sale",
        "ipa": "/ɒn seɪl/",
        "partOfSpeech": "phrase",
        "meaningVi": "đang giảm giá",
        "exampleEn": "Are these apples on sale?"
      },
      {
        "word": "Percentage",
        "ipa": "/pəˈsen.tɪdʒ/",
        "partOfSpeech": "noun",
        "meaningVi": "phần trăm",
        "exampleEn": "It is twenty percent off."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Can I help you?",
        "meaningVi": "Tôi có thể giúp gì cho bạn?",
        "usageNoteVi": "Cách tiếp cận khách hàng lịch sự.",
        "exampleEn": "You look lost. Can I help you?"
      },
      {
        "phrase": "Where can I find...?",
        "meaningVi": "Tôi có thể tìm ... ở đâu?",
        "usageNoteVi": "Câu hỏi để tìm kiếm hàng hóa.",
        "exampleEn": "Where can I find the olive oil?"
      },
      {
        "phrase": "Looking for something",
        "meaningVi": "Đang tìm kiếm gì đó",
        "usageNoteVi": "Dùng để xác nhận người đối diện đang cần giúp đỡ.",
        "exampleEn": "You look like you are searching for something."
      }
    ]
  },
  "yt-des-train-station": {
    "studyVocabulary": [
      {
        "word": "Express",
        "ipa": "/ɪkˈspres/",
        "partOfSpeech": "adjective",
        "meaningVi": "tốc hành",
        "exampleEn": "I need the morning express train."
      },
      {
        "word": "Round-trip",
        "ipa": "/ˈraʊnd.trɪp/",
        "partOfSpeech": "adjective",
        "meaningVi": "khứ hồi",
        "exampleEn": "A round-trip ticket, please."
      },
      {
        "word": "One-way",
        "ipa": "/ˈwʌn.weɪ/",
        "partOfSpeech": "adjective",
        "meaningVi": "một chiều",
        "exampleEn": "Is it a one-way ticket?"
      },
      {
        "word": "Seat",
        "ipa": "/siːt/",
        "partOfSpeech": "noun",
        "meaningVi": "chỗ ngồi",
        "exampleEn": "Do you prefer a window seat?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "I would like to...",
        "meaningVi": "Tôi muốn...",
        "usageNoteVi": "Cách thể hiện nhu cầu lịch sự.",
        "exampleEn": "I would like to buy a ticket."
      },
      {
        "phrase": "How can I help you?",
        "meaningVi": "Tôi có thể giúp gì cho bạn?",
        "usageNoteVi": "Lời chào của nhân viên phục vụ.",
        "exampleEn": "How can I help you today?"
      },
      {
        "phrase": "No problem",
        "meaningVi": "Không vấn đề gì",
        "usageNoteVi": "Câu đáp lại vui vẻ sau khi hỗ trợ.",
        "exampleEn": "I will book that for you. No problem."
      }
    ]
  },
  "yt-des-clothing-store": {
    "studyVocabulary": [
      {
        "word": "Jacket",
        "ipa": "/ˈdʒæk.ɪt/",
        "partOfSpeech": "noun",
        "meaningVi": "áo khoác",
        "exampleEn": "I like this navy jacket."
      },
      {
        "word": "Fitting room",
        "ipa": "/ˈfɪt.ɪŋ ruːm/",
        "partOfSpeech": "noun",
        "meaningVi": "phòng thử đồ",
        "exampleEn": "Where are the fitting rooms?"
      },
      {
        "word": "Medium",
        "ipa": "/ˈmiː.di.əm/",
        "partOfSpeech": "adjective",
        "meaningVi": "cỡ trung bình",
        "exampleEn": "Do you have this in medium?"
      },
      {
        "word": "Rack",
        "ipa": "/ræk/",
        "partOfSpeech": "noun",
        "meaningVi": "giá treo quần áo",
        "exampleEn": "I will check the rack for you."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Let me check",
        "meaningVi": "Để tôi kiểm tra",
        "usageNoteVi": "Dùng khi cần tìm kiếm thông tin hoặc hàng hóa.",
        "exampleEn": "Let me check the rack for you."
      },
      {
        "phrase": "Take your time",
        "meaningVi": "Cứ từ từ thôi",
        "usageNoteVi": "Dùng để trấn an khách hàng không cần vội vã.",
        "exampleEn": "Take your time trying it on."
      },
      {
        "phrase": "Let me know",
        "meaningVi": "Cho tôi biết nhé",
        "usageNoteVi": "Cách mời khách hàng yêu cầu giúp đỡ.",
        "exampleEn": "Let me know if you need help."
      }
    ]
  },
  "yt-des-doctor-office": {
    "studyVocabulary": [
      {
        "word": "Sore throat",
        "ipa": "/sɔːr θroʊt/",
        "partOfSpeech": "noun",
        "meaningVi": "viêm họng",
        "exampleEn": "I have a sore throat."
      },
      {
        "word": "Fever",
        "ipa": "/ˈfiː.vər/",
        "partOfSpeech": "noun",
        "meaningVi": "sốt",
        "exampleEn": "I have a mild fever."
      },
      {
        "word": "Cough",
        "ipa": "/kɒf/",
        "partOfSpeech": "noun",
        "meaningVi": "ho",
        "exampleEn": "I have a dry cough."
      },
      {
        "word": "Symptom",
        "ipa": "/ˈsɪmp.təm/",
        "partOfSpeech": "noun",
        "meaningVi": "triệu chứng",
        "exampleEn": "What are your symptoms?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "What seems to be the problem?",
        "meaningVi": "Có vấn đề gì vậy?",
        "usageNoteVi": "Câu bác sĩ thường dùng để hỏi tình trạng bệnh.",
        "exampleEn": "What seems to be the problem today?"
      },
      {
        "phrase": "Take a deep breath",
        "meaningVi": "Hít thở sâu",
        "usageNoteVi": "Chỉ dẫn trong lúc khám bệnh.",
        "exampleEn": "Please take a deep breath."
      },
      {
        "phrase": "Have a seat",
        "meaningVi": "Mời ngồi",
        "usageNoteVi": "Lời mời lịch sự để bắt đầu buổi khám.",
        "exampleEn": "Come in and have a seat."
      }
    ]
  },
  "yt-bbc-tea-talk": {
    "studyVocabulary": [
      {
        "word": "Cuppa",
        "ipa": "/ˈkʌp.ə/",
        "partOfSpeech": "noun",
        "meaningVi": "một tách trà (thân mật)",
        "exampleEn": "Fancy a cuppa?"
      },
      {
        "word": "Kettle",
        "ipa": "/ˈket.əl/",
        "partOfSpeech": "noun",
        "meaningVi": "ấm đun nước",
        "exampleEn": "I've put the kettle on."
      },
      {
        "word": "Splash",
        "ipa": "/splæʃ/",
        "partOfSpeech": "noun",
        "meaningVi": "một chút (chất lỏng)",
        "exampleEn": "Just a splash of milk."
      },
      {
        "word": "Proper",
        "ipa": "/ˈprɒp.ər/",
        "partOfSpeech": "adjective",
        "meaningVi": "đích thực/đúng điệu",
        "exampleEn": "A proper cup of tea."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Fancy a...?",
        "meaningVi": "Bạn có muốn...?",
        "usageNoteVi": "Cách mời mọc thân thiện, phổ biến ở Anh.",
        "exampleEn": "Fancy a tea?"
      },
      {
        "phrase": "Put the kettle on",
        "meaningVi": "Đun ấm nước",
        "usageNoteVi": "Cụm từ quen thuộc để bắt đầu pha trà.",
        "exampleEn": "I've just put the kettle on."
      },
      {
        "phrase": "How do you take yours?",
        "meaningVi": "Bạn uống như thế nào?",
        "usageNoteVi": "Hỏi về cách pha trà (thêm sữa, đường).",
        "exampleEn": "How do you take your tea?"
      }
    ]
  },
  "yt-des-good-bad-manners": {
    "studyVocabulary": [
      {
        "word": "Manners",
        "ipa": "/ˈmæn.əz/",
        "partOfSpeech": "noun",
        "meaningVi": "cách cư xử/phép lịch sự",
        "exampleEn": "Good table manners are important."
      },
      {
        "word": "Respect",
        "ipa": "/rɪˈspekt/",
        "partOfSpeech": "noun",
        "meaningVi": "sự tôn trọng",
        "exampleEn": "It is a sign of respect."
      },
      {
        "word": "Rude",
        "ipa": "/ruːd/",
        "partOfSpeech": "adjective",
        "meaningVi": "thô lỗ",
        "exampleEn": "It is rude to talk loudly."
      },
      {
        "word": "Politely",
        "ipa": "/pəˈlaɪt.li/",
        "partOfSpeech": "adverb",
        "meaningVi": "một cách lịch sự",
        "exampleEn": "Please speak politely."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Good call",
        "meaningVi": "Ý kiến hay đấy",
        "usageNoteVi": "Đồng tình với một quyết định tốt.",
        "exampleEn": "We wait for the host? Good call."
      },
      {
        "phrase": "Eye contact",
        "meaningVi": "Giao tiếp bằng mắt",
        "usageNoteVi": "Biểu hiện của sự chú ý và tôn trọng.",
        "exampleEn": "Maintain eye contact when talking."
      },
      {
        "phrase": "Wait until",
        "meaningVi": "Chờ đến khi",
        "usageNoteVi": "Dùng để chỉ hành động kiên nhẫn.",
        "exampleEn": "Let's wait until everyone is ready."
      }
    ]
  },
  "yt-des-job-interview": {
    "studyVocabulary": [
      {
        "word": "Background",
        "ipa": "/ˈbæk.ɡraʊnd/",
        "partOfSpeech": "noun",
        "meaningVi": "nền tảng/kinh nghiệm",
        "exampleEn": "Tell me about your background."
      },
      {
        "word": "Coordinate",
        "ipa": "/kəʊˈɔː.dɪ.neɪt/",
        "partOfSpeech": "verb",
        "meaningVi": "điều phối",
        "exampleEn": "I coordinate customer projects."
      },
      {
        "word": "Deadline",
        "ipa": "/ˈded.laɪn/",
        "partOfSpeech": "noun",
        "meaningVi": "hạn chót",
        "exampleEn": "I work well under deadlines."
      },
      {
        "word": "Milestone",
        "ipa": "/ˈmaɪl.stəʊn/",
        "partOfSpeech": "noun",
        "meaningVi": "cột mốc quan trọng",
        "exampleEn": "Break tasks into milestones."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Thanks for having me",
        "meaningVi": "Cảm ơn vì đã cho tôi cơ hội",
        "usageNoteVi": "Lời mở đầu lịch sự trong phỏng vấn.",
        "exampleEn": "Thank you for having me, James."
      },
      {
        "phrase": "Stay calm",
        "meaningVi": "Giữ bình tĩnh",
        "usageNoteVi": "Thể hiện khả năng chịu áp lực.",
        "exampleEn": "I stay calm under tight deadlines."
      },
      {
        "phrase": "Tell me about...",
        "meaningVi": "Hãy kể tôi nghe về...",
        "usageNoteVi": "Câu hỏi mở để ứng viên trình bày.",
        "exampleEn": "Tell me about your experience."
      }
    ]
  },
  "yt-vanessa-work-smalltalk": {
    "studyVocabulary": [
      {
        "word": "Hectic",
        "ipa": "/ˈhek.tɪk/",
        "partOfSpeech": "adjective",
        "meaningVi": "bận rộn/náo nhiệt",
        "exampleEn": "It has been a hectic week."
      },
      {
        "word": "Quarterly",
        "ipa": "/ˈkwɔː.tə.li/",
        "partOfSpeech": "adjective",
        "meaningVi": "theo quý",
        "exampleEn": "I am finishing the quarterly slides."
      },
      {
        "word": "Lifesaver",
        "ipa": "/ˈlaɪf.seɪ.vər/",
        "partOfSpeech": "noun",
        "meaningVi": "vật cứu cánh",
        "exampleEn": "This coffee is a lifesaver."
      },
      {
        "word": "Glued",
        "ipa": "/ɡluːd/",
        "partOfSpeech": "adjective",
        "meaningVi": "dán chặt vào",
        "exampleEn": "I have been glued to my screen."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "How's your week shaping up?",
        "meaningVi": "Tuần này của bạn thế nào?",
        "usageNoteVi": "Cách hỏi thăm công việc thân mật.",
        "exampleEn": "How's your week shaping up?"
      },
      {
        "phrase": "I hear you",
        "meaningVi": "Tôi hiểu ý bạn",
        "usageNoteVi": "Cách bày tỏ sự đồng cảm.",
        "exampleEn": "I'm tired too; I hear you."
      },
      {
        "phrase": "Hanging in there",
        "meaningVi": "Vẫn đang cố gắng",
        "usageNoteVi": "Trả lời khi công việc quá tải nhưng vẫn nỗ lực.",
        "exampleEn": "I'm hanging in there!"
      }
    ]
  },
  "yt-bep-investigating": {
    "studyVocabulary": [
      {
        "word": "Anomalies",
        "ipa": "/əˈnɒm.ə.liz/",
        "partOfSpeech": "noun",
        "meaningVi": "những điểm bất thường",
        "exampleEn": "A few anomalies stood out."
      },
      {
        "word": "Diagnostics",
        "ipa": "/ˌdaɪ.əɡˈnɒs.tɪks/",
        "partOfSpeech": "noun",
        "meaningVi": "chẩn đoán (kỹ thuật)",
        "exampleEn": "IT ran diagnostics."
      },
      {
        "word": "Bottleneck",
        "ipa": "/ˈbɒt.əl.nek/",
        "partOfSpeech": "noun",
        "meaningVi": "điểm nghẽn",
        "exampleEn": "Where is the bottleneck?"
      },
      {
        "word": "Hardware",
        "ipa": "/ˈhɑːd.weər/",
        "partOfSpeech": "noun",
        "meaningVi": "phần cứng",
        "exampleEn": "It was not a hardware glitch."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Get to the bottom of",
        "meaningVi": "Tìm ra nguyên nhân gốc rễ",
        "usageNoteVi": "Cụm từ dùng trong công việc để giải quyết vấn đề.",
        "exampleEn": "We need to get to the bottom of this."
      },
      {
        "phrase": "Walk me through",
        "meaningVi": "Giải thích chi tiết cho tôi",
        "usageNoteVi": "Yêu cầu người khác kể lại trình tự sự việc.",
        "exampleEn": "Walk me through what you found."
      },
      {
        "phrase": "Rule out",
        "meaningVi": "Loại trừ",
        "usageNoteVi": "Dùng trong logic hoặc điều tra.",
        "exampleEn": "We managed to rule out errors."
      }
    ]
  },
  "yt-lucy-polite-softeners": {
    "studyVocabulary": [
      {
        "word": "Blunt",
        "ipa": "/blʌnt/",
        "partOfSpeech": "adjective",
        "meaningVi": "thẳng thừng/cộc lốc",
        "exampleEn": "My reply was too blunt."
      },
      {
        "word": "Cushion",
        "ipa": "/ˈkʊʃ.ən/",
        "partOfSpeech": "verb",
        "meaningVi": "làm giảm bớt (sự gay gắt)",
        "exampleEn": "Cushion the bad news."
      },
      {
        "word": "Tactfully",
        "ipa": "/ˈtækt.fəl.i/",
        "partOfSpeech": "adverb",
        "meaningVi": "một cách khéo léo",
        "exampleEn": "Speak tactfully to clients."
      },
      {
        "word": "Figures",
        "ipa": "/ˈfɪɡ.əz/",
        "partOfSpeech": "noun",
        "meaningVi": "số liệu",
        "exampleEn": "The figures don't add up."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "I'm afraid",
        "meaningVi": "Tôi e là",
        "usageNoteVi": "Cách nói giảm nói tránh trước tin xấu.",
        "exampleEn": "I'm afraid we can't do that."
      },
      {
        "phrase": "To be completely honest",
        "meaningVi": "Thành thật mà nói",
        "usageNoteVi": "Dùng để bày tỏ ý kiến một cách chân thành.",
        "exampleEn": "To be honest, it is difficult."
      },
      {
        "phrase": "Would you mind...",
        "meaningVi": "Bạn có phiền nếu...",
        "usageNoteVi": "Cách yêu cầu cực kỳ lịch sự.",
        "exampleEn": "Would you mind helping me?"
      }
    ]
  },
  "yt-els24h-cooking-pasta": {
    "studyVocabulary": [
      {
        "word": "Chop",
        "ipa": "/tʃɒp/",
        "partOfSpeech": "verb",
        "meaningVi": "thái nhỏ",
        "exampleEn": "Chop an onion."
      },
      {
        "word": "Boiling",
        "ipa": "/ˈbɔɪ.lɪŋ/",
        "partOfSpeech": "adjective",
        "meaningVi": "đang sôi",
        "exampleEn": "I am boiling water."
      },
      {
        "word": "Pinch",
        "ipa": "/pɪntʃ/",
        "partOfSpeech": "noun",
        "meaningVi": "một nhúm",
        "exampleEn": "Add a pinch of salt."
      },
      {
        "word": "Basil",
        "ipa": "/ˈbæz.əl/",
        "partOfSpeech": "noun",
        "meaningVi": "húng quế",
        "exampleEn": "Add fresh basil leaves."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Let us cook",
        "meaningVi": "Hãy cùng nấu ăn nào",
        "usageNoteVi": "Lời đề nghị làm việc cùng nhau.",
        "exampleEn": "Let us cook dinner together."
      },
      {
        "phrase": "Smells so good",
        "meaningVi": "Thơm quá",
        "usageNoteVi": "Diễn tả mùi hương dễ chịu của món ăn.",
        "exampleEn": "The garlic smells so good!"
      },
      {
        "phrase": "Should we add...?",
        "meaningVi": "Chúng ta có nên thêm...?",
        "usageNoteVi": "Hỏi ý kiến trong khi nấu ăn.",
        "exampleEn": "Should we add salt now?"
      }
    ]
  },
  "yt-brian-package-neighbor": {
    "studyVocabulary": [
      {
        "word": "Package",
        "ipa": "/ˈpæk.ɪdʒ/",
        "partOfSpeech": "noun",
        "meaningVi": "bưu kiện",
        "exampleEn": "I am looking for a package."
      },
      {
        "word": "Delivered",
        "ipa": "/dɪˈlɪv.əd/",
        "partOfSpeech": "adjective",
        "meaningVi": "đã được giao",
        "exampleEn": "It was marked delivered."
      },
      {
        "word": "Courier",
        "ipa": "/ˈkʊr.i.ər/",
        "partOfSpeech": "noun",
        "meaningVi": "người giao hàng",
        "exampleEn": "Couriers mix up addresses."
      },
      {
        "word": "Planter",
        "ipa": "/ˈplɑːn.tər/",
        "partOfSpeech": "noun",
        "meaningVi": "chậu cây",
        "exampleEn": "Check behind the planter."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Sorry to bother you",
        "meaningVi": "Xin lỗi vì đã làm phiền bạn",
        "usageNoteVi": "Lời chào xã giao trước khi nhờ vả.",
        "exampleEn": "Sorry to bother you, Brian!"
      },
      {
        "phrase": "By any chance",
        "meaningVi": "Liệu có thể/có tình cờ không",
        "usageNoteVi": "Dùng để hỏi một câu hỏi nghi vấn lịch sự.",
        "exampleEn": "Did you see it by any chance?"
      },
      {
        "phrase": "Hang on one second",
        "meaningVi": "Chờ một chút nhé",
        "usageNoteVi": "Cách yêu cầu người khác đợi trong giây lát.",
        "exampleEn": "Hang on one second, please."
      }
    ]
  },
  "yt-eep-comfort-zone-dialogue": {
    "studyVocabulary": [
      {
        "word": "Workshop",
        "ipa": "/ˈwɜːk.ʃɒp/",
        "partOfSpeech": "noun",
        "meaningVi": "hội thảo",
        "exampleEn": "I attended an English workshop."
      },
      {
        "word": "Freeze up",
        "ipa": "/friːz ʌp/",
        "partOfSpeech": "phrasal verb",
        "meaningVi": "đứng hình/không nói được gì",
        "exampleEn": "I used to freeze up."
      },
      {
        "word": "Overwhelmed",
        "ipa": "/ˌəʊ.vəˈwelmd/",
        "partOfSpeech": "adjective",
        "meaningVi": "choáng ngợp",
        "exampleEn": "I felt overwhelmed."
      },
      {
        "word": "Confidence",
        "ipa": "/ˈkɒn.fɪ.dəns/",
        "partOfSpeech": "noun",
        "meaningVi": "sự tự tin",
        "exampleEn": "Speak with confidence."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Comfort zone",
        "meaningVi": "Vùng an toàn",
        "usageNoteVi": "Nói về việc thử thách bản thân.",
        "exampleEn": "Step out of your comfort zone."
      },
      {
        "phrase": "Speaking up",
        "meaningVi": "Lên tiếng/phát biểu",
        "usageNoteVi": "Dùng khi bạn bày tỏ ý kiến trước đám đông.",
        "exampleEn": "Were you nervous about speaking up?"
      },
      {
        "phrase": "Hit a wall",
        "meaningVi": "Gặp bế tắc",
        "usageNoteVi": "Dùng khi tiến trình bị đình trệ.",
        "exampleEn": "I feel like I hit a wall."
      }
    ]
  },
  "yt-fluent94-b1-c1-plateau": {
    "studyVocabulary": [
      {
        "word": "Plateau",
        "ipa": "/ˈplæt.əʊ/",
        "partOfSpeech": "noun",
        "meaningVi": "giai đoạn chững lại",
        "exampleEn": "I am at a learning plateau."
      },
      {
        "word": "Collocations",
        "ipa": "/ˌkɒl.əˈkeɪ.ʃənz/",
        "partOfSpeech": "noun",
        "meaningVi": "các cụm từ cố định",
        "exampleEn": "Learn more collocations."
      },
      {
        "word": "Stagnation",
        "ipa": "/stæɡˈneɪ.ʃən/",
        "partOfSpeech": "noun",
        "meaningVi": "sự đình trệ",
        "exampleEn": "The study stagnation is real."
      },
      {
        "word": "Retrieval",
        "ipa": "/rɪˈtriː.vəl/",
        "partOfSpeech": "noun",
        "meaningVi": "sự truy xuất/nhớ lại",
        "exampleEn": "Improve your active retrieval."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Hitting a wall",
        "meaningVi": "Gặp ngưỡng giới hạn",
        "usageNoteVi": "Diễn tả cảm giác học mãi không tiến bộ.",
        "exampleEn": "You mentioned hitting a wall at B1."
      },
      {
        "phrase": "Passive recognition",
        "meaningVi": "Nhận biết thụ động",
        "usageNoteVi": "Biết từ ngữ nhưng không dùng được trong giao tiếp.",
        "exampleEn": "My passive recognition is high."
      },
      {
        "phrase": "Ready-to-use",
        "meaningVi": "Sẵn sàng sử dụng",
        "usageNoteVi": "Cụm từ để chỉ kiến thức thực tế.",
        "exampleEn": "Focus on ready-to-use phrases."
      }
    ]
  },
  "a1-coffee-shop": {
    "studyVocabulary": [
      {
        "word": "Latte",
        "ipa": "/ˈlæt.eɪ/",
        "partOfSpeech": "noun",
        "meaningVi": "cà phê sữa",
        "exampleEn": "I want an iced latte."
      },
      {
        "word": "Oat",
        "ipa": "/əʊt/",
        "partOfSpeech": "noun",
        "meaningVi": "yến mạch",
        "exampleEn": "Do you have oat milk?"
      },
      {
        "word": "Regular",
        "ipa": "/ˈreɡ.jə.lər/",
        "partOfSpeech": "adjective",
        "meaningVi": "bình thường",
        "exampleEn": "Regular milk is fine."
      },
      {
        "word": "Cents",
        "ipa": "/sents/",
        "partOfSpeech": "noun",
        "meaningVi": "xu (đơn vị tiền)",
        "exampleEn": "It is fifty cents."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "What can I get for you?",
        "meaningVi": "Tôi có thể giúp gì cho bạn?",
        "usageNoteVi": "Câu hỏi tiêu chuẩn của nhân viên quán cafe.",
        "exampleEn": "Hi, what can I get for you?"
      },
      {
        "phrase": "Can I have...?",
        "meaningVi": "Cho tôi một... nhé?",
        "usageNoteVi": "Cách gọi món ăn/đồ uống phổ biến.",
        "exampleEn": "Can I have a latte, please?"
      },
      {
        "phrase": "Not too much",
        "meaningVi": "Đừng cho nhiều quá",
        "usageNoteVi": "Dùng để kiểm soát lượng thành phần trong món ăn.",
        "exampleEn": "Not too much ice, please."
      }
    ]
  },
  "a1-self-intro": {
    "studyVocabulary": [
      {
        "word": "meet",
        "ipa": "/miːt/",
        "partOfSpeech": "verb",
        "meaningVi": "gặp gỡ",
        "exampleEn": "It is nice to meet you."
      },
      {
        "word": "name",
        "ipa": "/neɪm/",
        "partOfSpeech": "noun",
        "meaningVi": "tên",
        "exampleEn": "What is your name?"
      },
      {
        "word": "wonderful",
        "ipa": "/ˈwʌndəfl/",
        "partOfSpeech": "adjective",
        "meaningVi": "tuyệt vời",
        "exampleEn": "Oh, that is wonderful!"
      },
      {
        "word": "do",
        "ipa": "/duː/",
        "partOfSpeech": "verb",
        "meaningVi": "làm",
        "exampleEn": "What do you do for a living?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Nice to meet you",
        "meaningVi": "Rất vui được gặp bạn",
        "usageNoteVi": "Dùng khi lần đầu làm quen với ai đó.",
        "exampleEn": "Hi, I'm Minh. Nice to meet you."
      },
      {
        "phrase": "Where are you from?",
        "meaningVi": "Bạn đến từ đâu?",
        "usageNoteVi": "Dùng để hỏi về quê quán hoặc quốc tịch.",
        "exampleEn": "Where are you from, Emma?"
      },
      {
        "phrase": "What do you do?",
        "meaningVi": "Bạn làm nghề gì?",
        "usageNoteVi": "Câu hỏi tiêu chuẩn về nghề nghiệp.",
        "exampleEn": "What do you do here in this city?"
      }
    ]
  },
  "a1-directions": {
    "studyVocabulary": [
      {
        "word": "straight",
        "ipa": "/streɪt/",
        "partOfSpeech": "adverb",
        "meaningVi": "thẳng",
        "exampleEn": "Go straight down this street."
      },
      {
        "word": "block",
        "ipa": "/blɒk/",
        "partOfSpeech": "noun",
        "meaningVi": "khu nhà/dãy nhà",
        "exampleEn": "It is two blocks away."
      },
      {
        "word": "turn",
        "ipa": "/tɜːn/",
        "partOfSpeech": "verb",
        "meaningVi": "rẽ",
        "exampleEn": "Turn left at the next corner."
      },
      {
        "word": "far",
        "ipa": "/fɑːr/",
        "partOfSpeech": "adjective",
        "meaningVi": "xa",
        "exampleEn": "Is it far from here?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Go straight",
        "meaningVi": "Đi thẳng",
        "usageNoteVi": "Dùng để chỉ hướng đi.",
        "exampleEn": "Go straight until you see the station."
      },
      {
        "phrase": "Turn left",
        "meaningVi": "Rẽ trái",
        "usageNoteVi": "Hướng dẫn rẽ.",
        "exampleEn": "Turn left at the traffic light."
      },
      {
        "phrase": "On foot",
        "meaningVi": "Đi bộ",
        "usageNoteVi": "Dùng để chỉ phương tiện di chuyển bằng chân.",
        "exampleEn": "It takes five minutes on foot."
      }
    ]
  },
  "a1-supermarket": {
    "studyVocabulary": [
      {
        "word": "pay",
        "ipa": "/peɪ/",
        "partOfSpeech": "verb",
        "meaningVi": "thanh toán",
        "exampleEn": "Where can I pay for these?"
      },
      {
        "word": "total",
        "ipa": "/ˈtəʊtl/",
        "partOfSpeech": "noun",
        "meaningVi": "tổng số tiền",
        "exampleEn": "Your total is twelve dollars."
      },
      {
        "word": "cash",
        "ipa": "/kæʃ/",
        "partOfSpeech": "noun",
        "meaningVi": "tiền mặt",
        "exampleEn": "Do you pay with cash or card?"
      },
      {
        "word": "tote bag",
        "ipa": "/təʊt bæɡ/",
        "partOfSpeech": "noun",
        "meaningVi": "túi vải",
        "exampleEn": "I brought my own tote bag."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Did you find everything?",
        "meaningVi": "Bạn có tìm thấy mọi thứ không?",
        "usageNoteVi": "Nhân viên siêu thị dùng để hỏi khách hàng.",
        "exampleEn": "Hi, did you find everything today?"
      },
      {
        "phrase": "Cash or card?",
        "meaningVi": "Tiền mặt hay thẻ?",
        "usageNoteVi": "Câu hỏi ngắn gọn về phương thức thanh toán.",
        "exampleEn": "That will be ten dollars. Cash or card?"
      },
      {
        "phrase": "Would you like...?",
        "meaningVi": "Bạn có muốn... không?",
        "usageNoteVi": "Cách mời lịch sự.",
        "exampleEn": "Would you like a paper bag?"
      }
    ]
  },
  "a1-restaurant-bill": {
    "studyVocabulary": [
      {
        "word": "sparkling",
        "ipa": "/ˈspɑːklɪŋ/",
        "partOfSpeech": "adjective",
        "meaningVi": "có ga",
        "exampleEn": "Would you like still or sparkling water?"
      },
      {
        "word": "dessert",
        "ipa": "/dɪˈzɜːt/",
        "partOfSpeech": "noun",
        "meaningVi": "món tráng miệng",
        "exampleEn": "Anything else for dessert?"
      },
      {
        "word": "check",
        "ipa": "/tʃek/",
        "partOfSpeech": "noun",
        "meaningVi": "hóa đơn",
        "exampleEn": "Can we have the check, please?"
      },
      {
        "word": "glass",
        "ipa": "/ɡlɑːs/",
        "partOfSpeech": "noun",
        "meaningVi": "ly/cốc",
        "exampleEn": "Two glasses of water, please."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Can we have...?",
        "meaningVi": "Cho chúng tôi xin...",
        "usageNoteVi": "Cách gọi món hoặc yêu cầu lịch sự.",
        "exampleEn": "Can we have the menu, please?"
      },
      {
        "phrase": "Anything else?",
        "meaningVi": "Còn gì nữa không?",
        "usageNoteVi": "Dùng để hỏi khách có cần thêm gì không.",
        "exampleEn": "Would you like anything else?"
      },
      {
        "phrase": "Still water",
        "meaningVi": "Nước lọc",
        "usageNoteVi": "Nước không có ga.",
        "exampleEn": "I would like some still water."
      }
    ]
  },
  "a1-weather-time": {
    "studyVocabulary": [
      {
        "word": "weather",
        "ipa": "/ˈweðə(r)/",
        "partOfSpeech": "noun",
        "meaningVi": "thời tiết",
        "exampleEn": "What is the weather like?"
      },
      {
        "word": "sunny",
        "ipa": "/ˈsʌni/",
        "partOfSpeech": "adjective",
        "meaningVi": "có nắng",
        "exampleEn": "It is warm and sunny."
      },
      {
        "word": "evening",
        "ipa": "/ˈiːvnɪŋ/",
        "partOfSpeech": "noun",
        "meaningVi": "buổi tối",
        "exampleEn": "It starts in the evening."
      },
      {
        "word": "hot",
        "ipa": "/hɒt/",
        "partOfSpeech": "adjective",
        "meaningVi": "nóng",
        "exampleEn": "It is not too hot today."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "What time is...?",
        "meaningVi": "... mấy giờ?",
        "usageNoteVi": "Hỏi về thời gian cụ thể.",
        "exampleEn": "What time is our class?"
      },
      {
        "phrase": "What is the weather like?",
        "meaningVi": "Thời tiết như thế nào?",
        "usageNoteVi": "Câu hỏi thông dụng về thời tiết.",
        "exampleEn": "What's the weather like outside?"
      },
      {
        "phrase": "Starts at",
        "meaningVi": "Bắt đầu lúc",
        "usageNoteVi": "Chỉ thời gian bắt đầu sự kiện.",
        "exampleEn": "The class starts at six."
      }
    ]
  },
  "a1-family-hobbies": {
    "studyVocabulary": [
      {
        "word": "sister",
        "ipa": "/ˈsɪstə(r)/",
        "partOfSpeech": "noun",
        "meaningVi": "chị/em gái",
        "exampleEn": "I have an older sister."
      },
      {
        "word": "brother",
        "ipa": "/ˈbrʌðə(r)/",
        "partOfSpeech": "noun",
        "meaningVi": "anh/em trai",
        "exampleEn": "I have one brother."
      },
      {
        "word": "hobby",
        "ipa": "/ˈhɒbi/",
        "partOfSpeech": "noun",
        "meaningVi": "sở thích",
        "exampleEn": "What is your hobby?"
      },
      {
        "word": "badminton",
        "ipa": "/ˈbædmɪntən/",
        "partOfSpeech": "noun",
        "meaningVi": "cầu lông",
        "exampleEn": "I love playing badminton."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "In your free time",
        "meaningVi": "Trong thời gian rảnh",
        "usageNoteVi": "Hỏi về hoạt động giải trí.",
        "exampleEn": "What do you do in your free time?"
      },
      {
        "phrase": "Sounds nice",
        "meaningVi": "Nghe có vẻ hay/tốt",
        "usageNoteVi": "Dùng để bày tỏ sự đồng tình.",
        "exampleEn": "That sounds like a great idea."
      },
      {
        "phrase": "Do you have...?",
        "meaningVi": "Bạn có... không?",
        "usageNoteVi": "Hỏi về sự sở hữu.",
        "exampleEn": "Do you have any brothers or sisters?"
      }
    ]
  },
  "a1-hotel-wifi": {
    "studyVocabulary": [
      {
        "word": "password",
        "ipa": "/ˈpɑːswɜːd/",
        "partOfSpeech": "noun",
        "meaningVi": "mật khẩu",
        "exampleEn": "What is the Wi-Fi password?"
      },
      {
        "word": "key",
        "ipa": "/kiː/",
        "partOfSpeech": "noun",
        "meaningVi": "chìa khóa",
        "exampleEn": "Here is your key card."
      },
      {
        "word": "breakfast",
        "ipa": "/ˈbrekfəst/",
        "partOfSpeech": "noun",
        "meaningVi": "bữa sáng",
        "exampleEn": "Breakfast is from six to ten."
      },
      {
        "word": "dining",
        "ipa": "/ˈdaɪnɪŋ/",
        "partOfSpeech": "noun",
        "meaningVi": "ăn uống",
        "exampleEn": "Where is the dining room?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "What time is...?",
        "meaningVi": "... mấy giờ?",
        "usageNoteVi": "Hỏi về lịch trình.",
        "exampleEn": "What time is breakfast tomorrow?"
      },
      {
        "phrase": "On the back of",
        "meaningVi": "Ở mặt sau của",
        "usageNoteVi": "Chỉ vị trí.",
        "exampleEn": "It is on the back of the card."
      },
      {
        "phrase": "Where is...?",
        "meaningVi": "... ở đâu?",
        "usageNoteVi": "Hỏi về địa điểm.",
        "exampleEn": "Where is the dining room?"
      }
    ]
  },
  "a1-pharmacy-basic": {
    "studyVocabulary": [
      {
        "word": "headache",
        "ipa": "/ˈhedeɪk/",
        "partOfSpeech": "noun",
        "meaningVi": "đau đầu",
        "exampleEn": "I have a bad headache."
      },
      {
        "word": "fever",
        "ipa": "/ˈfiːvə(r)/",
        "partOfSpeech": "noun",
        "meaningVi": "sốt",
        "exampleEn": "Do you have a fever?"
      },
      {
        "word": "medicine",
        "ipa": "/ˈmedɪsn/",
        "partOfSpeech": "noun",
        "meaningVi": "thuốc",
        "exampleEn": "Take your medicine after meals."
      },
      {
        "word": "tablet",
        "ipa": "/ˈtæblət/",
        "partOfSpeech": "noun",
        "meaningVi": "viên thuốc",
        "exampleEn": "Take these cold tablets."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "After meals",
        "meaningVi": "Sau bữa ăn",
        "usageNoteVi": "Chỉ thời điểm uống thuốc.",
        "exampleEn": "Take one tablet after meals."
      },
      {
        "phrase": "How many times...?",
        "meaningVi": "Mấy lần...?",
        "usageNoteVi": "Hỏi về tần suất.",
        "exampleEn": "How many times a day?"
      },
      {
        "phrase": "I have a...",
        "meaningVi": "Tôi bị...",
        "usageNoteVi": "Diễn tả triệu chứng bệnh.",
        "exampleEn": "I have a runny nose."
      }
    ]
  },
  "a1-daily-routine": {
    "studyVocabulary": [
      {
        "word": "usually",
        "ipa": "/ˈjuːʒuəli/",
        "partOfSpeech": "adverb",
        "meaningVi": "thường xuyên",
        "exampleEn": "I usually wake up at six."
      },
      {
        "word": "brush",
        "ipa": "/brʌʃ/",
        "partOfSpeech": "verb",
        "meaningVi": "chải/đánh",
        "exampleEn": "I brush my teeth every day."
      },
      {
        "word": "weekday",
        "ipa": "/ˈwiːkdeɪ/",
        "partOfSpeech": "noun",
        "meaningVi": "ngày trong tuần",
        "exampleEn": "What do you do on weekdays?"
      },
      {
        "word": "minute",
        "ipa": "/ˈmɪnɪt/",
        "partOfSpeech": "noun",
        "meaningVi": "phút",
        "exampleEn": "It takes thirty minutes."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Wake up",
        "meaningVi": "Thức dậy",
        "usageNoteVi": "Hoạt động buổi sáng.",
        "exampleEn": "I wake up at six thirty."
      },
      {
        "phrase": "Takes [time]",
        "meaningVi": "Mất [thời gian]",
        "usageNoteVi": "Chỉ thời gian cần thiết để làm gì.",
        "exampleEn": "It takes thirty minutes."
      },
      {
        "phrase": "Go to work",
        "meaningVi": "Đi làm",
        "usageNoteVi": "Hoạt động hàng ngày.",
        "exampleEn": "I take the bus to go to work."
      }
    ]
  },
  "a2-shopping-exchange": {
    "studyVocabulary": [
      {
        "word": "size",
        "ipa": "/saɪz/",
        "partOfSpeech": "noun",
        "meaningVi": "kích cỡ",
        "exampleEn": "What is your size?"
      },
      {
        "word": "jacket",
        "ipa": "/ˈdʒækɪt/",
        "partOfSpeech": "noun",
        "meaningVi": "áo khoác",
        "exampleEn": "I like this jacket."
      },
      {
        "word": "tight",
        "ipa": "/taɪt/",
        "partOfSpeech": "adjective",
        "meaningVi": "chật",
        "exampleEn": "This shirt feels a bit tight."
      },
      {
        "word": "stock",
        "ipa": "/stɒk/",
        "partOfSpeech": "noun",
        "meaningVi": "hàng có sẵn",
        "exampleEn": "Let me check if we have it in stock."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Try it on",
        "meaningVi": "Thử (đồ)",
        "usageNoteVi": "Dùng khi thử quần áo.",
        "exampleEn": "Would you like to try it on?"
      },
      {
        "phrase": "In stock",
        "meaningVi": "Còn hàng",
        "usageNoteVi": "Chỉ tình trạng hàng hóa.",
        "exampleEn": "We have it in stock."
      },
      {
        "phrase": "Need help?",
        "meaningVi": "Bạn cần giúp gì không?",
        "usageNoteVi": "Lời đề nghị hỗ trợ khách hàng.",
        "exampleEn": "Do you need any help today?"
      }
    ]
  },
  "a2-book-table": {
    "studyVocabulary": [
      {
        "word": "book",
        "ipa": "/bʊk/",
        "partOfSpeech": "verb",
        "meaningVi": "đặt chỗ",
        "exampleEn": "I would like to book a table."
      },
      {
        "word": "vegetarian",
        "ipa": "/ˌvedʒəˈteəriən/",
        "partOfSpeech": "adjective",
        "meaningVi": "ăn chay",
        "exampleEn": "Do you have vegetarian dishes?"
      },
      {
        "word": "window",
        "ipa": "/ˈwɪndəʊ/",
        "partOfSpeech": "noun",
        "meaningVi": "cửa sổ",
        "exampleEn": "I want a table near the window."
      },
      {
        "word": "seating",
        "ipa": "/ˈsiːtɪŋ/",
        "partOfSpeech": "noun",
        "meaningVi": "chỗ ngồi",
        "exampleEn": "Let me check the seating chart."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Book a table",
        "meaningVi": "Đặt bàn",
        "usageNoteVi": "Thủ tục đặt trước tại nhà hàng.",
        "exampleEn": "I'd like to book a table for four."
      },
      {
        "phrase": "For [number] people",
        "meaningVi": "Cho [số lượng] người",
        "usageNoteVi": "Chỉ số lượng khách.",
        "exampleEn": "A table for four people."
      },
      {
        "phrase": "Near the window",
        "meaningVi": "Gần cửa sổ",
        "usageNoteVi": "Yêu cầu vị trí ngồi.",
        "exampleEn": "Could we have a table near the window?"
      }
    ]
  },
  "a2-hotel-checkin": {
    "studyVocabulary": [
      {
        "word": "reservation",
        "ipa": "/ˌrezəˈveɪʃn/",
        "partOfSpeech": "noun",
        "meaningVi": "sự đặt trước",
        "exampleEn": "I have a reservation under Tran."
      },
      {
        "word": "deposit",
        "ipa": "/dɪˈpɒzɪt/",
        "partOfSpeech": "noun",
        "meaningVi": "tiền cọc",
        "exampleEn": "I need a credit card for the deposit."
      },
      {
        "word": "included",
        "ipa": "/ɪnˈkluːdɪd/",
        "partOfSpeech": "adjective",
        "meaningVi": "bao gồm",
        "exampleEn": "Is breakfast included?"
      },
      {
        "word": "buffet",
        "ipa": "/ˈbʊfeɪ/",
        "partOfSpeech": "noun",
        "meaningVi": "bữa ăn tự chọn",
        "exampleEn": "Breakfast buffet is free."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Check in",
        "meaningVi": "Đăng ký nhận phòng",
        "usageNoteVi": "Thủ tục khi đến khách sạn.",
        "exampleEn": "I am here to check in."
      },
      {
        "phrase": "Under the name",
        "meaningVi": "Dưới tên",
        "usageNoteVi": "Chỉ tên đặt phòng.",
        "exampleEn": "It is under the name Tran."
      },
      {
        "phrase": "Higher floor",
        "meaningVi": "Tầng cao hơn",
        "usageNoteVi": "Yêu cầu về phòng ở.",
        "exampleEn": "Can I get a room on a higher floor?"
      }
    ]
  },
  "a2-weekend-plans": {
    "studyVocabulary": [
      {
        "word": "hike",
        "ipa": "/haɪk/",
        "partOfSpeech": "noun",
        "meaningVi": "đi bộ đường dài",
        "exampleEn": "We are going for a hike."
      },
      {
        "word": "forecast",
        "ipa": "/ˈfɔːkɑːst/",
        "partOfSpeech": "noun",
        "meaningVi": "dự báo",
        "exampleEn": "The weather forecast is good."
      },
      {
        "word": "fixed",
        "ipa": "/fɪkst/",
        "partOfSpeech": "adjective",
        "meaningVi": "cố định/chắc chắn",
        "exampleEn": "Nothing is fixed yet."
      },
      {
        "word": "awesome",
        "ipa": "/ˈɔːsəm/",
        "partOfSpeech": "adjective",
        "meaningVi": "tuyệt vời",
        "exampleEn": "That sounds awesome!"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Feel like doing...?",
        "meaningVi": "Bạn có muốn làm... không?",
        "usageNoteVi": "Cách mời rủ rê nhẹ nhàng.",
        "exampleEn": "Do you feel like going out?"
      },
      {
        "phrase": "As long as",
        "meaningVi": "Miễn là",
        "usageNoteVi": "Điều kiện để thực hiện kế hoạch.",
        "exampleEn": "It is fine as long as it does not rain."
      },
      {
        "phrase": "Nothing fixed yet",
        "meaningVi": "Chưa có kế hoạch cụ thể",
        "usageNoteVi": "Trả lời khi chưa quyết định gì.",
        "exampleEn": "I have nothing fixed yet for the weekend."
      }
    ]
  },
  "a2-doctor-appointment": {
    "studyVocabulary": [
      {
        "word": "appointment",
        "ipa": "/əˈpɔɪntmənt/",
        "partOfSpeech": "noun",
        "meaningVi": "cuộc hẹn",
        "exampleEn": "I would like to make an appointment."
      },
      {
        "word": "patient",
        "ipa": "/ˈpeɪʃnt/",
        "partOfSpeech": "noun",
        "meaningVi": "bệnh nhân",
        "exampleEn": "Are you a new patient?"
      },
      {
        "word": "throat",
        "ipa": "/θrəʊt/",
        "partOfSpeech": "noun",
        "meaningVi": "cổ họng",
        "exampleEn": "I have a sore throat."
      },
      {
        "word": "slot",
        "ipa": "/slɒt/",
        "partOfSpeech": "noun",
        "meaningVi": "khung giờ",
        "exampleEn": "Do you prefer a morning slot?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Make an appointment",
        "meaningVi": "Đặt lịch hẹn",
        "usageNoteVi": "Dùng để đặt lịch khám.",
        "exampleEn": "I need to make an appointment."
      },
      {
        "phrase": "Works better",
        "meaningVi": "Phù hợp hơn",
        "usageNoteVi": "Dùng để chọn lựa thời gian.",
        "exampleEn": "Afternoon works better for me."
      },
      {
        "phrase": "Sore throat",
        "meaningVi": "Đau họng",
        "usageNoteVi": "Triệu chứng bệnh.",
        "exampleEn": "I have a sore throat since Tuesday."
      }
    ]
  },
  "a2-colleague-chat": {
    "studyVocabulary": [
      {
        "word": "commute",
        "ipa": "/kəˈmjuːt/",
        "partOfSpeech": "noun",
        "meaningVi": "việc đi lại (đến nơi làm)",
        "exampleEn": "How was your commute today?"
      },
      {
        "word": "traffic",
        "ipa": "/ˈtræfɪk/",
        "partOfSpeech": "noun",
        "meaningVi": "giao thông",
        "exampleEn": "The traffic was crazy."
      },
      {
        "word": "laptop",
        "ipa": "/ˈlæptɒp/",
        "partOfSpeech": "noun",
        "meaningVi": "máy tính xách tay",
        "exampleEn": "I am opening my laptop."
      },
      {
        "word": "rush",
        "ipa": "/rʌʃ/",
        "partOfSpeech": "noun",
        "meaningVi": "vội vã/gấp gáp",
        "exampleEn": "No rush."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Give me a hand",
        "meaningVi": "Giúp tôi một tay",
        "usageNoteVi": "Cách nhờ vả thân thiện.",
        "exampleEn": "Could you give me a hand with this?"
      },
      {
        "phrase": "No rush",
        "meaningVi": "Không vội",
        "usageNoteVi": "Dùng để trấn an người khác.",
        "exampleEn": "Finish it when you can, no rush."
      },
      {
        "phrase": "Just in case",
        "meaningVi": "Phòng khi cần/Để đề phòng",
        "usageNoteVi": "Dùng để giải thích cho một hành động chuẩn bị trước.",
        "exampleEn": "I left early just in case."
      }
    ]
  },
  "a2-taxi-ride": {
    "studyVocabulary": [
      {
        "word": "heading",
        "ipa": "/ˈhedɪŋ/",
        "partOfSpeech": "verb",
        "meaningVi": "hướng đến/đi đến",
        "exampleEn": "Where are we heading?"
      },
      {
        "word": "hurry",
        "ipa": "/ˈhʌri/",
        "partOfSpeech": "noun",
        "meaningVi": "vội vã",
        "exampleEn": "Are you in a hurry?"
      },
      {
        "word": "route",
        "ipa": "/ruːt/",
        "partOfSpeech": "noun",
        "meaningVi": "tuyến đường",
        "exampleEn": "Let's take a faster route."
      },
      {
        "word": "bridge",
        "ipa": "/brɪdʒ/",
        "partOfSpeech": "noun",
        "meaningVi": "cây cầu",
        "exampleEn": "We will take the river bridge."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Where are we heading?",
        "meaningVi": "Chúng ta đang đến đâu thế?",
        "usageNoteVi": "Tài xế hỏi điểm đến.",
        "exampleEn": "Hop in! Where are we heading?"
      },
      {
        "phrase": "Take me to...",
        "meaningVi": "Chở tôi đến...",
        "usageNoteVi": "Chỉ định điểm đến.",
        "exampleEn": "Could you take me to the museum?"
      },
      {
        "phrase": "Faster route",
        "meaningVi": "Tuyến đường nhanh hơn",
        "usageNoteVi": "Yêu cầu về lối đi.",
        "exampleEn": "We need to take a faster route."
      }
    ]
  },
  "a2-gym-membership": {
    "studyVocabulary": [
      {
        "word": "membership",
        "ipa": "/ˈmembəʃɪp/",
        "partOfSpeech": "noun",
        "meaningVi": "tư cách thành viên",
        "exampleEn": "I want to ask about your membership."
      },
      {
        "word": "basic",
        "ipa": "/ˈbeɪsɪk/",
        "partOfSpeech": "adjective",
        "meaningVi": "cơ bản",
        "exampleEn": "We offer a basic plan."
      },
      {
        "word": "reasonable",
        "ipa": "/ˈriːznəbl/",
        "partOfSpeech": "adjective",
        "meaningVi": "hợp lý",
        "exampleEn": "The price sounds reasonable."
      },
      {
        "word": "access",
        "ipa": "/ˈækses/",
        "partOfSpeech": "noun",
        "meaningVi": "quyền truy cập/sử dụng",
        "exampleEn": "Full access to the gym."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Ask about",
        "meaningVi": "Hỏi về",
        "usageNoteVi": "Tìm kiếm thông tin.",
        "exampleEn": "I would like to ask about the plans."
      },
      {
        "phrase": "Per month",
        "meaningVi": "Mỗi tháng",
        "usageNoteVi": "Chỉ đơn vị thời gian chi phí.",
        "exampleEn": "It is thirty dollars per month."
      },
      {
        "phrase": "Opening hours",
        "meaningVi": "Giờ mở cửa",
        "usageNoteVi": "Hỏi về lịch hoạt động.",
        "exampleEn": "What are your opening hours?"
      }
    ]
  },
  "a2-lunch-order": {
    "studyVocabulary": [
      {
        "word": "starving",
        "ipa": "/ˈstɑːrvɪŋ/",
        "partOfSpeech": "adj",
        "meaningVi": "đói cồn cào",
        "exampleEn": "I haven't eaten since breakfast, I'm starving!"
      },
      {
        "word": "mood",
        "ipa": "/muːd/",
        "partOfSpeech": "n",
        "meaningVi": "tâm trạng/ý muốn",
        "exampleEn": "I'm in the mood for something spicy."
      },
      {
        "word": "delivery",
        "ipa": "/dɪˈlɪvəri/",
        "partOfSpeech": "n",
        "meaningVi": "sự giao hàng",
        "exampleEn": "They offer free delivery for orders over $20."
      },
      {
        "word": "mild",
        "ipa": "/maɪld/",
        "partOfSpeech": "adj",
        "meaningVi": "nhẹ, không cay gắt",
        "exampleEn": "I prefer mild sauce rather than hot chili."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "What kind of food are you in the mood for?",
        "meaningVi": "Bạn đang muốn ăn món gì?",
        "usageNoteVi": "Dùng để hỏi ý kiến đồng nghiệp về món ăn.",
        "exampleEn": "What kind of food are you in the mood for tonight?"
      },
      {
        "phrase": "How about you?",
        "meaningVi": "Còn bạn thì sao?",
        "usageNoteVi": "Câu hỏi ngắn gọn dùng để chuyển lượt hội thoại cho người khác.",
        "exampleEn": "I'm having pizza. How about you?"
      },
      {
        "phrase": "Can I get...",
        "meaningVi": "Cho tôi gọi món...",
        "usageNoteVi": "Cách gọi món lịch sự trong quán ăn hoặc nhà hàng.",
        "exampleEn": "Can I get a burger with fries, please?"
      }
    ]
  },
  "a2-compliment-thanks": {
    "studyVocabulary": [
      {
        "word": "presentation",
        "ipa": "/ˌprezənˈteɪʃən/",
        "partOfSpeech": "n",
        "meaningVi": "bài thuyết trình",
        "exampleEn": "Her presentation on marketing was very impressive."
      },
      {
        "word": "smoothly",
        "ipa": "/ˈsmuːðli/",
        "partOfSpeech": "adv",
        "meaningVi": "một cách suôn sẻ",
        "exampleEn": "Everything went smoothly during the event."
      },
      {
        "word": "nervous",
        "ipa": "/ˈnɜːrvəs/",
        "partOfSpeech": "adj",
        "meaningVi": "lo lắng, hồi hộp",
        "exampleEn": "Don't be nervous about the interview."
      },
      {
        "word": "compliment",
        "ipa": "/ˈkɒmplɪmənt/",
        "partOfSpeech": "n",
        "meaningVi": "lời khen",
        "exampleEn": "He gave me a nice compliment on my work."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "That really means a lot to me.",
        "meaningVi": "Điều đó thực sự rất có ý nghĩa với tôi.",
        "usageNoteVi": "Dùng để đáp lại lời khen một cách chân thành.",
        "exampleEn": "Thank you for your support; that really means a lot to me."
      },
      {
        "phrase": "I was pretty nervous at first.",
        "meaningVi": "Lúc đầu tôi khá lo lắng.",
        "usageNoteVi": "Dùng để chia sẻ cảm xúc cá nhân trước một sự kiện.",
        "exampleEn": "I was pretty nervous at first, but it got easier."
      },
      {
        "phrase": "By the way",
        "meaningVi": "Nhân tiện thì...",
        "usageNoteVi": "Dùng để chuyển chủ đề hoặc thêm thông tin phụ.",
        "exampleEn": "By the way, do you have the report?"
      }
    ]
  },
  "b1-workplace-standup": {
    "studyVocabulary": [
      {
        "word": "standup",
        "ipa": "/ˈstændʌp/",
        "partOfSpeech": "n",
        "meaningVi": "họp nhanh (đứng)",
        "exampleEn": "Let's keep our standup brief."
      },
      {
        "word": "priorities",
        "ipa": "/praɪˈɒrətiz/",
        "partOfSpeech": "n",
        "meaningVi": "các ưu tiên",
        "exampleEn": "What are your top priorities for today?"
      },
      {
        "word": "wrapped up",
        "ipa": "/ræpt ʌp/",
        "partOfSpeech": "phrasal verb",
        "meaningVi": "hoàn tất, kết thúc",
        "exampleEn": "I wrapped up the project yesterday."
      },
      {
        "word": "feedback",
        "ipa": "/ˈfiːdbæk/",
        "partOfSpeech": "n",
        "meaningVi": "ý kiến phản hồi",
        "exampleEn": "I'm waiting for client feedback."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Let's kick off our standup.",
        "meaningVi": "Bắt đầu cuộc họp nhanh thôi nào.",
        "usageNoteVi": "Cụm từ chuyên nghiệp dùng để bắt đầu buổi họp.",
        "exampleEn": "Let's kick off our meeting with a quick status update."
      },
      {
        "phrase": "Go over today's priorities.",
        "meaningVi": "Xem xét các mục tiêu ưu tiên trong ngày.",
        "usageNoteVi": "Dùng khi cần xác định công việc quan trọng nhất.",
        "exampleEn": "We need to go over today's priorities before 9 AM."
      },
      {
        "phrase": "Focusing on",
        "meaningVi": "Tập trung vào",
        "usageNoteVi": "Dùng để nói về việc bạn đang dồn sức vào đầu mục nào.",
        "exampleEn": "I'm focusing on the final presentation."
      }
    ]
  },
  "b1-airport-checkin": {
    "studyVocabulary": [
      {
        "word": "suitcase",
        "ipa": "/ˈsuːtkeɪs/",
        "partOfSpeech": "n",
        "meaningVi": "vali",
        "exampleEn": "My suitcase is quite heavy."
      },
      {
        "word": "carry-on",
        "ipa": "/ˈkæri ɒn/",
        "partOfSpeech": "n",
        "meaningVi": "hành lý xách tay",
        "exampleEn": "I only have one carry-on bag."
      },
      {
        "word": "scale",
        "ipa": "/skeɪl/",
        "partOfSpeech": "n",
        "meaningVi": "cái cân",
        "exampleEn": "Please put your bag on the scale."
      },
      {
        "word": "limit",
        "ipa": "/ˈlɪmɪt/",
        "partOfSpeech": "n",
        "meaningVi": "giới hạn",
        "exampleEn": "The weight limit for luggage is 23kg."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Here you go.",
        "meaningVi": "Đây ạ/Của bạn đây.",
        "usageNoteVi": "Dùng khi trao giấy tờ hoặc vật dụng cho người khác.",
        "exampleEn": "Here you go, here is my passport."
      },
      {
        "phrase": "I'd like to check in...",
        "meaningVi": "Tôi muốn ký gửi...",
        "usageNoteVi": "Dùng khi làm thủ tục gửi hành lý tại sân bay.",
        "exampleEn": "I'd like to check in two suitcases."
      },
      {
        "phrase": "Let me move...",
        "meaningVi": "Để tôi chuyển...",
        "usageNoteVi": "Dùng khi cần điều chỉnh đồ đạc để đúng quy định.",
        "exampleEn": "Let me move some books to my bag."
      }
    ]
  },
  "b1-job-interview": {
    "studyVocabulary": [
      {
        "word": "background",
        "ipa": "/ˈbækɡraʊnd/",
        "partOfSpeech": "n",
        "meaningVi": "nền tảng, kinh nghiệm",
        "exampleEn": "Tell me about your professional background."
      },
      {
        "word": "coordinator",
        "ipa": "/koʊˈɔːrdɪneɪtər/",
        "partOfSpeech": "n",
        "meaningVi": "điều phối viên",
        "exampleEn": "She is a logistics coordinator."
      },
      {
        "word": "scales",
        "ipa": "/skeɪlz/",
        "partOfSpeech": "v",
        "meaningVi": "mở rộng quy mô",
        "exampleEn": "Our company scales very quickly."
      },
      {
        "word": "strength",
        "ipa": "/streŋθ/",
        "partOfSpeech": "n",
        "meaningVi": "thế mạnh",
        "exampleEn": "What is your greatest strength at work?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Could you start by telling me...",
        "meaningVi": "Bạn có thể bắt đầu bằng cách cho tôi biết...",
        "usageNoteVi": "Câu mở đầu lịch sự trong phỏng vấn.",
        "exampleEn": "Could you start by telling me about your career goals?"
      },
      {
        "phrase": "What drew you to apply?",
        "meaningVi": "Điều gì thu hút bạn ứng tuyển?",
        "usageNoteVi": "Câu hỏi tiêu chuẩn về động lực làm việc.",
        "exampleEn": "What drew you to apply for this specific team?"
      },
      {
        "phrase": "Matches my skills",
        "meaningVi": "Phù hợp với kỹ năng của tôi",
        "usageNoteVi": "Dùng để khẳng định sự tương thích với công việc.",
        "exampleEn": "This role perfectly matches my communication skills."
      }
    ]
  },
  "b1-bargaining-returns": {
    "studyVocabulary": [
      {
        "word": "return",
        "ipa": "/rɪˈtɜːrn/",
        "partOfSpeech": "v",
        "meaningVi": "trả lại (hàng hóa)",
        "exampleEn": "I need to return this faulty headset."
      },
      {
        "word": "crackles",
        "ipa": "/ˈkrækəlz/",
        "partOfSpeech": "v",
        "meaningVi": "phát ra tiếng lạo xạo/nhiễu",
        "exampleEn": "The microphone crackles during calls."
      },
      {
        "word": "receipt",
        "ipa": "/rɪˈsiːt/",
        "partOfSpeech": "n",
        "meaningVi": "hóa đơn",
        "exampleEn": "Keep your receipt for returns."
      },
      {
        "word": "charging cable",
        "ipa": "/ˈtʃɑːrdʒɪŋ ˈkeɪbəl/",
        "partOfSpeech": "n",
        "meaningVi": "cáp sạc",
        "exampleEn": "Does the box include the charging cable?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "I'd like to return this...",
        "meaningVi": "Tôi muốn trả lại món đồ này...",
        "usageNoteVi": "Câu cơ bản để bắt đầu quy trình đổi trả hàng.",
        "exampleEn": "I'd like to return this shirt, it's too small."
      },
      {
        "phrase": "Do you happen to have...?",
        "meaningVi": "Bạn có tiện mang theo/có... không?",
        "usageNoteVi": "Cách hỏi lịch sự về giấy tờ hoặc vật dụng cần thiết.",
        "exampleEn": "Do you happen to have the original receipt?"
      },
      {
        "phrase": "Everything is right here",
        "meaningVi": "Mọi thứ đều ở ngay đây",
        "usageNoteVi": "Dùng khi khẳng định bạn có đầy đủ phụ kiện/giấy tờ.",
        "exampleEn": "Everything is right here in the bag."
      }
    ]
  },
  "b1-asking-help-work": {
    "studyVocabulary": [
      {
        "word": "export",
        "ipa": "/ˈekspɔːrt/",
        "partOfSpeech": "v",
        "meaningVi": "xuất dữ liệu",
        "exampleEn": "The system failed to export the file."
      },
      {
        "word": "failing",
        "ipa": "/ˈfeɪlɪŋ/",
        "partOfSpeech": "v",
        "meaningVi": "thất bại, không chạy được",
        "exampleEn": "My code is failing again."
      },
      {
        "word": "walk me through",
        "ipa": "/wɔːk miː θruː/",
        "partOfSpeech": "phrasal verb",
        "meaningVi": "hướng dẫn chi tiết",
        "exampleEn": "Can you walk me through the installation?"
      },
      {
        "word": "error code",
        "ipa": "/ˈerər koʊd/",
        "partOfSpeech": "n",
        "meaningVi": "mã lỗi",
        "exampleEn": "Did you see an error code?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Thanks for hopping on!",
        "meaningVi": "Cảm ơn vì đã tham gia cuộc gọi!",
        "usageNoteVi": "Dùng trong giao tiếp công sở khi đồng nghiệp hỗ trợ gọi nhanh.",
        "exampleEn": "Thanks for hopping on to help me fix this."
      },
      {
        "phrase": "What is going on?",
        "meaningVi": "Chuyện gì đang xảy ra vậy?",
        "usageNoteVi": "Cách hỏi về vấn đề/trạng thái của công việc.",
        "exampleEn": "I see you're struggling, what is going on?"
      },
      {
        "phrase": "Did it throw a...",
        "meaningVi": "Nó có hiện ra mã/lỗi...",
        "usageNoteVi": "Dùng trong kỹ thuật khi hỏi về thông báo lỗi máy tính.",
        "exampleEn": "Did it throw a system error?"
      }
    ]
  },
  "b1-lost-luggage": {
    "studyVocabulary": [
      {
        "word": "carousel",
        "ipa": "/ˌkærəˈsel/",
        "partOfSpeech": "n",
        "meaningVi": "băng chuyền hành lý",
        "exampleEn": "The bag didn't appear on the carousel."
      },
      {
        "word": "boarding pass",
        "ipa": "/ˈbɔːrdɪŋ pæs/",
        "partOfSpeech": "n",
        "meaningVi": "thẻ lên máy bay",
        "exampleEn": "Please show me your boarding pass."
      },
      {
        "word": "baggage claim",
        "ipa": "/ˈbæɡɪdʒ kleɪm/",
        "partOfSpeech": "n",
        "meaningVi": "nơi nhận hành lý",
        "exampleEn": "I am at the baggage claim area."
      },
      {
        "word": "describe",
        "ipa": "/dɪˈskraɪb/",
        "partOfSpeech": "v",
        "meaningVi": "mô tả",
        "exampleEn": "Can you describe your suitcase?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Let's file a report.",
        "meaningVi": "Hãy làm một bản báo cáo.",
        "usageNoteVi": "Dùng khi cần thông báo chính thức về sự cố.",
        "exampleEn": "We need to file a report for your missing bag."
      },
      {
        "phrase": "My flight just landed",
        "meaningVi": "Chuyến bay của tôi vừa hạ cánh",
        "usageNoteVi": "Dùng để giải thích tình huống của bạn.",
        "exampleEn": "My flight just landed, but my bag is nowhere to be found."
      },
      {
        "phrase": "What does the suitcase look like?",
        "meaningVi": "Cái vali trông như thế nào?",
        "usageNoteVi": "Dùng để hỏi đặc điểm nhận dạng.",
        "exampleEn": "What does your luggage look like?"
      }
    ]
  },
  "b1-describing-symptoms": {
    "studyVocabulary": [
      {
        "word": "symptoms",
        "ipa": "/ˈsɪmptəmz/",
        "partOfSpeech": "n",
        "meaningVi": "triệu chứng",
        "exampleEn": "Describe your symptoms to the doctor."
      },
      {
        "word": "cramps",
        "ipa": "/kræmps/",
        "partOfSpeech": "n",
        "meaningVi": "cơn đau thắt",
        "exampleEn": "I have stomach cramps."
      },
      {
        "word": "nausea",
        "ipa": "/ˈnɔːziə/",
        "partOfSpeech": "n",
        "meaningVi": "cảm giác buồn nôn",
        "exampleEn": "Do you have any nausea?"
      },
      {
        "word": "dizziness",
        "ipa": "/ˈdɪzinəs/",
        "partOfSpeech": "n",
        "meaningVi": "chóng mặt",
        "exampleEn": "I feel some dizziness."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "What brings you in today?",
        "meaningVi": "Hôm nay bạn đến đây vì lý do gì?",
        "usageNoteVi": "Câu hỏi thăm khám thông dụng của bác sĩ.",
        "exampleEn": "Good morning. What brings you in today?"
      },
      {
        "phrase": "Come and go",
        "meaningVi": "Lúc đau lúc không/đau ngắt quãng",
        "usageNoteVi": "Dùng để mô tả tính chất của cơn đau.",
        "exampleEn": "The headache comes and goes."
      },
      {
        "phrase": "Along with it",
        "meaningVi": "Kèm theo đó là",
        "usageNoteVi": "Dùng để liệt kê thêm các triệu chứng khác.",
        "exampleEn": "I have a fever, along with it, I feel tired."
      }
    ]
  },
  "b1-phone-support": {
    "studyVocabulary": [
      {
        "word": "support",
        "ipa": "/səˈpɔːrt/",
        "partOfSpeech": "n",
        "meaningVi": "bộ phận hỗ trợ",
        "exampleEn": "I called technical support."
      },
      {
        "word": "verify",
        "ipa": "/ˈverɪfaɪ/",
        "partOfSpeech": "v",
        "meaningVi": "xác minh",
        "exampleEn": "I need to verify your account details."
      },
      {
        "word": "unplugging",
        "ipa": "/ʌnˈplʌɡɪŋ/",
        "partOfSpeech": "v",
        "meaningVi": "rút phích cắm",
        "exampleEn": "Try unplugging the router."
      },
      {
        "word": "router",
        "ipa": "/ˈraʊtər/",
        "partOfSpeech": "n",
        "meaningVi": "bộ phát wifi",
        "exampleEn": "My router is blinking red."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "My internet has been down",
        "meaningVi": "Internet nhà tôi bị mất",
        "usageNoteVi": "Dùng khi thông báo sự cố dịch vụ.",
        "exampleEn": "My internet has been down since last night."
      },
      {
        "phrase": "May I verify your...?",
        "meaningVi": "Tôi có thể xác minh... của bạn được không?",
        "usageNoteVi": "Câu hỏi lịch sự từ nhân viên hỗ trợ.",
        "exampleEn": "May I verify your registered email address?"
      },
      {
        "phrase": "Have you tried... yet?",
        "meaningVi": "Bạn đã thử... chưa?",
        "usageNoteVi": "Câu hỏi kiểm tra các bước xử lý cơ bản.",
        "exampleEn": "Have you tried restarting your computer yet?"
      }
    ]
  },
  "b1-renting-car": {
    "studyVocabulary": [
      {
        "word": "reserve",
        "ipa": "/rɪˈzɜːrv/",
        "partOfSpeech": "v",
        "meaningVi": "đặt trước",
        "exampleEn": "I reserved a car online."
      },
      {
        "word": "sedan",
        "ipa": "/sɪˈdæn/",
        "partOfSpeech": "n",
        "meaningVi": "xe ô tô con",
        "exampleEn": "We rented a white sedan."
      },
      {
        "word": "license",
        "ipa": "/ˈlaɪsəns/",
        "partOfSpeech": "n",
        "meaningVi": "giấy phép lái xe",
        "exampleEn": "Please show your driver's license."
      },
      {
        "word": "mileage",
        "ipa": "/ˈmaɪlɪdʒ/",
        "partOfSpeech": "n",
        "meaningVi": "số dặm (quãng đường)",
        "exampleEn": "Does it have unlimited mileage?"
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Booked a... for...",
        "meaningVi": "Đã đặt một chiếc... trong vòng...",
        "usageNoteVi": "Cấu trúc thông dụng khi xác nhận đơn đặt thuê xe.",
        "exampleEn": "I booked a compact car for two days."
      },
      {
        "phrase": "Does the daily rate include...?",
        "meaningVi": "Giá thuê theo ngày đã bao gồm... chưa?",
        "usageNoteVi": "Dùng khi muốn làm rõ quyền lợi trong hợp đồng.",
        "exampleEn": "Does the daily rate include insurance?"
      },
      {
        "phrase": "Major credit card",
        "meaningVi": "Thẻ tín dụng chính",
        "usageNoteVi": "Loại thẻ chấp nhận trong giao dịch thuê xe.",
        "exampleEn": "Please provide a major credit card for the deposit."
      }
    ]
  },
  "b1-safety-maintenance": {
    "studyVocabulary": [
      {
        "word": "maintenance",
        "ipa": "/ˈmeɪntənəns/",
        "partOfSpeech": "n",
        "meaningVi": "bảo trì",
        "exampleEn": "We are doing maintenance on the machines."
      },
      {
        "word": "checklist",
        "ipa": "/ˈtʃeklɪst/",
        "partOfSpeech": "n",
        "meaningVi": "danh sách kiểm tra",
        "exampleEn": "Follow the safety checklist carefully."
      },
      {
        "word": "resistant",
        "ipa": "/rɪˈzɪstənt/",
        "partOfSpeech": "adj",
        "meaningVi": "chịu được, chống lại",
        "exampleEn": "Use heat-resistant gloves."
      },
      {
        "word": "breaker",
        "ipa": "/ˈbreɪkər/",
        "partOfSpeech": "n",
        "meaningVi": "cầu dao",
        "exampleEn": "Turn off the main breaker."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Let us review the...",
        "meaningVi": "Hãy cùng xem xét lại...",
        "usageNoteVi": "Dùng trong môi trường công nghiệp để đảm bảo an toàn.",
        "exampleEn": "Let us review the safety procedures."
      },
      {
        "phrase": "Locked out and tagged out",
        "meaningVi": "Đã khóa và gắn thẻ cảnh báo",
        "usageNoteVi": "Quy tắc an toàn điện trong nhà máy.",
        "exampleEn": "Make sure the equipment is locked out and tagged out."
      },
      {
        "phrase": "Before we start",
        "meaningVi": "Trước khi chúng ta bắt đầu",
        "usageNoteVi": "Dùng để nhắc nhở công việc quan trọng.",
        "exampleEn": "Before we start, wear your goggles."
      }
    ]
  },
  "b2-salary-negotiation": {
    "studyVocabulary": [
      {
        "word": "compensation",
        "ipa": "/ˌkɒmpenˈseɪʃən/",
        "partOfSpeech": "n",
        "meaningVi": "lương thưởng/phúc lợi",
        "exampleEn": "The base compensation is fair."
      },
      {
        "word": "transparency",
        "ipa": "/trænsˈpærənsi/",
        "partOfSpeech": "n",
        "meaningVi": "sự minh bạch",
        "exampleEn": "We value transparency in our team."
      },
      {
        "word": "revisit",
        "ipa": "/ˌriːˈvɪzɪt/",
        "partOfSpeech": "v",
        "meaningVi": "xem xét lại",
        "exampleEn": "Can we revisit the contract terms?"
      },
      {
        "word": "market range",
        "ipa": "/ˈmɑːrkɪt reɪndʒ/",
        "partOfSpeech": "n",
        "meaningVi": "mức lương thị trường",
        "exampleEn": "The salary is below the market range."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Bring you on board",
        "meaningVi": "Chào đón bạn vào nhóm/công ty",
        "usageNoteVi": "Cụm từ chuyên nghiệp thay thế cho việc tuyển dụng.",
        "exampleEn": "We really want to bring you on board."
      },
      {
        "phrase": "Feels off",
        "meaningVi": "Cảm thấy không ổn/chưa phù hợp",
        "usageNoteVi": "Cách nói khéo léo để phản đối một đề nghị.",
        "exampleEn": "Something feels off about these numbers."
      },
      {
        "phrase": "Given the...",
        "meaningVi": "Xét đến/Với tình hình...",
        "usageNoteVi": "Dùng để đưa ra lý do cho yêu cầu của bạn.",
        "exampleEn": "Given the workload, I need more time."
      }
    ]
  },
  "b2-project-risk-delay": {
    "studyVocabulary": [
      {
        "word": "rollout",
        "ipa": "/ˈroʊlaʊt/",
        "partOfSpeech": "n",
        "meaningVi": "sự ra mắt dự án",
        "exampleEn": "The rollout is scheduled for Friday."
      },
      {
        "word": "mitigation",
        "ipa": "/ˌmɪtɪˈɡeɪʃən/",
        "partOfSpeech": "n",
        "meaningVi": "sự giảm thiểu (rủi ro)",
        "exampleEn": "What is your mitigation plan?"
      },
      {
        "word": "bottleneck",
        "ipa": "/ˈbɒtlnek/",
        "partOfSpeech": "n",
        "meaningVi": "nút thắt cổ chai/điểm nghẽn",
        "exampleEn": "The bottleneck is in the approval process."
      },
      {
        "word": "sign-off",
        "ipa": "/ˈsaɪn ɒf/",
        "partOfSpeech": "n",
        "meaningVi": "sự phê duyệt/ký xác nhận",
        "exampleEn": "We missed the sign-off deadline."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Flag a potential...",
        "meaningVi": "Cảnh báo một... tiềm ẩn",
        "usageNoteVi": "Cách dùng chuyên nghiệp để thông báo sớm về vấn đề.",
        "exampleEn": "I need to flag a potential delay."
      },
      {
        "phrase": "Early heads-up",
        "meaningVi": "Thông báo sớm",
        "usageNoteVi": "Cách cảm ơn vì ai đó đã nhắc nhở mình trước.",
        "exampleEn": "Thanks for the early heads-up."
      },
      {
        "phrase": "Workstream",
        "meaningVi": "Luồng công việc",
        "usageNoteVi": "Dùng trong quản lý dự án để chỉ các phần công việc.",
        "exampleEn": "Which workstream is behind schedule?"
      }
    ]
  },
  "b2-technical-breakdown": {
    "studyVocabulary": [
      {
        "word": "downtime",
        "ipa": "/ˈdaʊntaɪm/",
        "partOfSpeech": "n",
        "meaningVi": "thời gian chết (máy hỏng)",
        "exampleEn": "The machine downtime is costly."
      },
      {
        "word": "hydraulic",
        "ipa": "/haɪˈdrɔːlɪk/",
        "partOfSpeech": "adj",
        "meaningVi": "thủy lực",
        "exampleEn": "Check the hydraulic pressure."
      },
      {
        "word": "vibration",
        "ipa": "/vaɪˈbreɪʃən/",
        "partOfSpeech": "n",
        "meaningVi": "độ rung",
        "exampleEn": "The machine has unusual vibration."
      },
      {
        "word": "control panel",
        "ipa": "/kənˈtroʊl ˈpænl/",
        "partOfSpeech": "n",
        "meaningVi": "bảng điều khiển",
        "exampleEn": "Look at the main control panel."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Experiencing downtime",
        "meaningVi": "Đang gặp sự cố dừng máy",
        "usageNoteVi": "Cách nói chuyên nghiệp khi báo lỗi máy móc.",
        "exampleEn": "Line 3 is experiencing downtime."
      },
      {
        "phrase": "Tripped an emergency stop",
        "meaningVi": "Đã tự động ngắt dừng khẩn cấp",
        "usageNoteVi": "Dùng khi máy tự dừng vì lỗi an toàn.",
        "exampleEn": "The motor tripped an emergency stop."
      },
      {
        "phrase": "Beforehand",
        "meaningVi": "Trước đó",
        "usageNoteVi": "Dùng để hỏi về tình trạng máy trước khi sự cố xảy ra.",
        "exampleEn": "Did you hear any noise beforehand?"
      }
    ]
  },
  "b2-technical-specs": {
    "studyVocabulary": [
      {
        "word": "tolerance",
        "ipa": "/ˈtɒlərəns/",
        "partOfSpeech": "n",
        "meaningVi": "dung sai (kỹ thuật)",
        "exampleEn": "The bore tolerance is very tight."
      },
      {
        "word": "consistently",
        "ipa": "/kənˈsɪstəntli/",
        "partOfSpeech": "adv",
        "meaningVi": "một cách ổn định/nhất quán",
        "exampleEn": "Can it hold the tolerance consistently?"
      },
      {
        "word": "alignment",
        "ipa": "/əˈlaɪnmənt/",
        "partOfSpeech": "n",
        "meaningVi": "sự căn chỉnh",
        "exampleEn": "There is a slight alignment drift."
      },
      {
        "word": "roughness",
        "ipa": "/ˈrʌfnəs/",
        "partOfSpeech": "n",
        "meaningVi": "độ nhám",
        "exampleEn": "Check the surface roughness."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Hold that consistently",
        "meaningVi": "Giữ được độ chính xác đó một cách ổn định",
        "usageNoteVi": "Dùng khi nghi ngờ khả năng của máy móc.",
        "exampleEn": "Can the CNC line hold that tolerance consistently?"
      },
      {
        "phrase": "Good call",
        "meaningVi": "Quyết định hay/lựa chọn tốt",
        "usageNoteVi": "Lời khen ngợi trong môi trường làm việc khi đồng nghiệp đưa ra quyết định đúng.",
        "exampleEn": "Changing the material was a good call."
      },
      {
        "phrase": "What about the...?",
        "meaningVi": "Còn về... thì sao?",
        "usageNoteVi": "Dùng khi muốn chuyển sang một thông số kỹ thuật khác.",
        "exampleEn": "What about the thickness requirement?"
      }
    ]
  },
  "b2-supplier-claim": {
    "studyVocabulary": [
      {
        "word": "defective",
        "ipa": "/dɪˈfektɪv/",
        "partOfSpeech": "adj",
        "meaningVi": "bị lỗi",
        "exampleEn": "We received a defective batch."
      },
      {
        "word": "threshold",
        "ipa": "/ˈθreʃhoʊld/",
        "partOfSpeech": "n",
        "meaningVi": "ngưỡng cho phép",
        "exampleEn": "This exceeds our defect threshold."
      },
      {
        "word": "continuity",
        "ipa": "/ˌkɒntɪˈnjuːəti/",
        "partOfSpeech": "n",
        "meaningVi": "sự thông mạch (điện)",
        "exampleEn": "The connectors failed the continuity test."
      },
      {
        "word": "fractures",
        "ipa": "/ˈfræktʃərz/",
        "partOfSpeech": "n",
        "meaningVi": "vết nứt",
        "exampleEn": "I see stress fractures on the part."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Quality alert",
        "meaningVi": "Cảnh báo chất lượng",
        "usageNoteVi": "Dùng khi thông báo hàng hóa không đạt chuẩn.",
        "exampleEn": "We issued a quality alert for this batch."
      },
      {
        "phrase": "Halted assembly",
        "meaningVi": "Đã dừng dây chuyền lắp ráp",
        "usageNoteVi": "Dùng khi lỗi nặng đến mức phải dừng sản xuất.",
        "exampleEn": "We halted assembly to inspect the parts."
      },
      {
        "phrase": "Pull up the images",
        "meaningVi": "Mở/xem ảnh",
        "usageNoteVi": "Dùng trong cuộc gọi khi muốn chia sẻ bằng chứng hình ảnh.",
        "exampleEn": "Let me pull up those images for you."
      }
    ]
  },
  "b2-presentation-qa": {
    "studyVocabulary": [
      {
        "word": "projections",
        "ipa": "/prəˈdʒek.ʃənz/",
        "partOfSpeech": "noun",
        "meaningVi": "sự dự báo, dự đoán",
        "exampleEn": "The cost projections for next year are based on current market trends."
      },
      {
        "word": "upfront",
        "ipa": "/ˌʌpˈfrʌnt/",
        "partOfSpeech": "adjective",
        "meaningVi": "trả trước, trả ngay từ đầu",
        "exampleEn": "There is an upfront fee for the software subscription."
      },
      {
        "word": "license",
        "ipa": "/ˈlaɪ.səns/",
        "partOfSpeech": "noun",
        "meaningVi": "giấy phép, quyền sử dụng",
        "exampleEn": "We need to renew our software license before it expires."
      },
      {
        "word": "automating",
        "ipa": "/ˈɔː.tə.meɪ.tɪŋ/",
        "partOfSpeech": "verb",
        "meaningVi": "tự động hóa",
        "exampleEn": "Automating manual data entry saves us hours of work."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "fire away",
        "meaningVi": "cứ tự nhiên hỏi/bắt đầu đi",
        "usageNoteVi": "Dùng để khuyến khích ai đó đặt câu hỏi hoặc bắt đầu một việc gì đó.",
        "exampleEn": "I am ready for your questions, so please fire away."
      },
      {
        "phrase": "fair observation",
        "meaningVi": "một nhận xét hợp lý",
        "usageNoteVi": "Dùng để đồng ý với quan điểm của người khác trước khi đưa ra lập luận của mình.",
        "exampleEn": "That is a fair observation regarding our recent expenses."
      },
      {
        "phrase": "break down",
        "meaningVi": "phân tích chi tiết",
        "usageNoteVi": "Dùng khi bạn cần giải thích điều gì đó theo từng phần nhỏ để dễ hiểu.",
        "exampleEn": "Let me break down the costs for you by category."
      }
    ]
  },
  "b2-polite-disagreement": {
    "studyVocabulary": [
      {
        "word": "slash",
        "ipa": "/slæʃ/",
        "partOfSpeech": "verb",
        "meaningVi": "cắt giảm mạnh",
        "exampleEn": "They decided to slash prices to clear out old stock."
      },
      {
        "word": "promo",
        "ipa": "/ˈprəʊ.məʊ/",
        "partOfSpeech": "noun",
        "meaningVi": "chương trình khuyến mãi",
        "exampleEn": "The launch promo will run for two weeks only."
      },
      {
        "word": "reservations",
        "ipa": "/ˌrez.əˈveɪ.ʃənz/",
        "partOfSpeech": "noun",
        "meaningVi": "sự e ngại, nghi ngại",
        "exampleEn": "I have some reservations about the new marketing plan."
      },
      {
        "word": "anchor",
        "ipa": "/ˈæŋ.kər/",
        "partOfSpeech": "verb",
        "meaningVi": "định vị, neo giữ",
        "exampleEn": "High prices help anchor the brand as a premium product."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "What's your take?",
        "meaningVi": "Bạn nghĩ sao về điều đó?",
        "usageNoteVi": "Cách hỏi ý kiến của người khác trong tình huống giao tiếp thân mật hoặc công việc.",
        "exampleEn": "That's an interesting idea. What's your take on it?"
      },
      {
        "phrase": "That said",
        "meaningVi": "Mặc dù vậy",
        "usageNoteVi": "Dùng để đưa ra một ý kiến trái ngược sau khi đã thừa nhận ý kiến trước đó.",
        "exampleEn": "I agree it's fast. That said, it might be risky."
      },
      {
        "phrase": "short-term profit margins",
        "meaningVi": "biên lợi nhuận ngắn hạn",
        "usageNoteVi": "Thuật ngữ kinh tế dùng để nói về lợi nhuận tính trong một thời gian ngắn.",
        "exampleEn": "We shouldn't focus only on short-term profit margins."
      }
    ]
  },
  "b2-travel-rebooking": {
    "studyVocabulary": [
      {
        "word": "cancellation",
        "ipa": "/ˌkæn.səlˈeɪ.ʃən/",
        "partOfSpeech": "noun",
        "meaningVi": "sự hủy bỏ",
        "exampleEn": "I am sorry for the flight cancellation."
      },
      {
        "word": "urgency",
        "ipa": "/ˈɜː.dʒən.si/",
        "partOfSpeech": "noun",
        "meaningVi": "sự khẩn cấp",
        "exampleEn": "We need to deal with this matter with great urgency."
      },
      {
        "word": "booking reference",
        "ipa": "/ˈbʊk.ɪŋ ˈref.ər.əns/",
        "partOfSpeech": "noun",
        "meaningVi": "mã đặt chỗ",
        "exampleEn": "Please provide your booking reference for confirmation."
      },
      {
        "word": "availability",
        "ipa": "/əˌveɪ.ləˈbɪl.ə.ti/",
        "partOfSpeech": "noun",
        "meaningVi": "sự có sẵn",
        "exampleEn": "Let me check the availability of seats on that flight."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "how can I assist you?",
        "meaningVi": "Tôi có thể giúp gì cho bạn?",
        "usageNoteVi": "Câu hỏi tiêu chuẩn trong dịch vụ khách hàng.",
        "exampleEn": "Thank you for waiting, how can I assist you today?"
      },
      {
        "phrase": "put me on",
        "meaningVi": "xếp tôi vào (chuyến bay/danh sách)",
        "usageNoteVi": "Dùng khi yêu cầu nhân viên sắp xếp chỗ cho mình.",
        "exampleEn": "Could you put me on the waiting list?"
      },
      {
        "phrase": "via",
        "meaningVi": "thông qua, quá cảnh qua",
        "usageNoteVi": "Dùng để chỉ lộ trình chuyến bay đi qua một điểm trung chuyển.",
        "exampleEn": "The flight to London goes via Paris."
      }
    ]
  },
  "b2-medical-consultation": {
    "studyVocabulary": [
      {
        "word": "persistent",
        "ipa": "/pəˈsɪs.tənt/",
        "partOfSpeech": "adjective",
        "meaningVi": "dai dẳng",
        "exampleEn": "He has a persistent cough that won't go away."
      },
      {
        "word": "dull",
        "ipa": "/dʌl/",
        "partOfSpeech": "adjective",
        "meaningVi": "âm ỉ",
        "exampleEn": "I have a dull ache in my back."
      },
      {
        "word": "radiate",
        "ipa": "/ˈreɪ.di.eɪt/",
        "partOfSpeech": "verb",
        "meaningVi": "lan tỏa ra",
        "exampleEn": "The pain seems to radiate down to my shoulder."
      },
      {
        "word": "stiff",
        "ipa": "/stɪf/",
        "partOfSpeech": "adjective",
        "meaningVi": "cứng, khó cử động",
        "exampleEn": "My neck is very stiff this morning."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "Tell me more",
        "meaningVi": "Hãy kể chi tiết hơn cho tôi biết",
        "usageNoteVi": "Cách khích lệ bệnh nhân hoặc khách hàng cung cấp thêm thông tin.",
        "exampleEn": "Tell me more about when the pain started."
      },
      {
        "phrase": "flares up",
        "meaningVi": "tái phát, đau lên bất ngờ",
        "usageNoteVi": "Dùng để nói về triệu chứng bệnh bỗng trở nên nặng hơn.",
        "exampleEn": "My allergy flares up every spring."
      },
      {
        "phrase": "treatment plan",
        "meaningVi": "phác đồ điều trị",
        "usageNoteVi": "Thuật ngữ y khoa chỉ lộ trình điều trị bệnh.",
        "exampleEn": "The doctor will discuss the treatment plan with you."
      }
    ]
  },
  "b2-email-follow-up-call": {
    "studyVocabulary": [
      {
        "word": "clauses",
        "ipa": "/klɔː.zɪz/",
        "partOfSpeech": "noun",
        "meaningVi": "các điều khoản",
        "exampleEn": "There are some confusing clauses in the contract."
      },
      {
        "word": "decode",
        "ipa": "/ˌdiːˈkəʊd/",
        "partOfSpeech": "verb",
        "meaningVi": "hiểu, giải mã",
        "exampleEn": "It's hard to decode the legal language."
      },
      {
        "word": "guarantee",
        "ipa": "/ˌɡær.ənˈtiː/",
        "partOfSpeech": "verb",
        "meaningVi": "đảm bảo",
        "exampleEn": "We guarantee a fast response to all queries."
      },
      {
        "word": "retroactively",
        "ipa": "/ˌret.rəʊˈæk.tɪv.li/",
        "partOfSpeech": "adverb",
        "meaningVi": "có hiệu lực hồi tố",
        "exampleEn": "The new policy will apply retroactively to last month."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "following up",
        "meaningVi": "tiếp nối, theo dõi thêm",
        "usageNoteVi": "Dùng khi bạn chủ động liên hệ lại về một chủ đề trước đó.",
        "exampleEn": "I am following up on the email I sent yesterday."
      },
      {
        "phrase": "priority turnaround",
        "meaningVi": "xử lý ưu tiên",
        "usageNoteVi": "Dùng trong kinh doanh để chỉ việc xử lý công việc nhanh hơn bình thường.",
        "exampleEn": "We offer a priority turnaround for our premium clients."
      },
      {
        "phrase": "business hours",
        "meaningVi": "giờ làm việc",
        "usageNoteVi": "Chỉ thời gian hoạt động chính thức của công ty.",
        "exampleEn": "Our support team is available during business hours."
      }
    ]
  },
  "c1-client-escalation": {
    "studyVocabulary": [
      {
        "word": "outage",
        "ipa": "/ˈaʊ.tɪdʒ/",
        "partOfSpeech": "noun",
        "meaningVi": "sự cố mất điện/mất kết nối",
        "exampleEn": "The system outage lasted for three hours."
      },
      {
        "word": "untenable",
        "ipa": "/ʌnˈten.ə.bəl/",
        "partOfSpeech": "adjective",
        "meaningVi": "không thể bào chữa được",
        "exampleEn": "His position in the company became untenable."
      },
      {
        "word": "ownership",
        "ipa": "/ˈəʊ.nə.ʃɪp/",
        "partOfSpeech": "noun",
        "meaningVi": "quyền sở hữu/trách nhiệm",
        "exampleEn": "I take full ownership of the project's success."
      },
      {
        "word": "stabilized",
        "ipa": "/ˈsteɪ.bəl.aɪzd/",
        "partOfSpeech": "verb",
        "meaningVi": "đã ổn định",
        "exampleEn": "The situation has finally stabilized."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "demanding answers",
        "meaningVi": "đòi hỏi câu trả lời",
        "usageNoteVi": "Cách nói nhấn mạnh sự áp lực từ cấp trên hoặc khách hàng.",
        "exampleEn": "The shareholders are demanding answers regarding the loss."
      },
      {
        "phrase": "First and foremost",
        "meaningVi": "Đầu tiên và quan trọng nhất",
        "usageNoteVi": "Cụm từ nhấn mạnh thứ tự ưu tiên trong một bài phát biểu.",
        "exampleEn": "First and foremost, I want to thank you for coming."
      },
      {
        "phrase": "walk you through",
        "meaningVi": "giải thích từng bước",
        "usageNoteVi": "Cấu trúc phổ biến khi hướng dẫn hoặc trình bày quy trình.",
        "exampleEn": "Let me walk you through the new security protocol."
      }
    ]
  },
  "c1-conflict-resolution": {
    "studyVocabulary": [
      {
        "word": "demoralizing",
        "ipa": "/dɪˈmɒr.əl.aɪ.zɪŋ/",
        "partOfSpeech": "adjective",
        "meaningVi": "làm nản lòng",
        "exampleEn": "It is demoralizing when our efforts are ignored."
      },
      {
        "word": "nurture",
        "ipa": "/ˈnɜː.tʃər/",
        "partOfSpeech": "verb",
        "meaningVi": "nuôi dưỡng, phát triển",
        "exampleEn": "We spent months nurturing this business relationship."
      },
      {
        "word": "vetoed",
        "ipa": "/ˈviː.təʊd/",
        "partOfSpeech": "verb",
        "meaningVi": "phủ quyết",
        "exampleEn": "The board vetoed the new budget proposal."
      },
      {
        "word": "bespoke",
        "ipa": "/bɪˈspəʊk/",
        "partOfSpeech": "adjective",
        "meaningVi": "được làm theo yêu cầu riêng",
        "exampleEn": "We provide bespoke software solutions for clients."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "hit a roadblock",
        "meaningVi": "gặp trở ngại",
        "usageNoteVi": "Cách ví von về việc gặp khó khăn khiến công việc bị đình trệ.",
        "exampleEn": "We hit a roadblock in the negotiations."
      },
      {
        "phrase": "at the same time",
        "meaningVi": "đồng thời",
        "usageNoteVi": "Dùng để đưa ra góc nhìn cân bằng trong một cuộc tranh luận.",
        "exampleEn": "It's expensive, but at the same time, it's very effective."
      },
      {
        "phrase": "data residency",
        "meaningVi": "lưu trú dữ liệu",
        "usageNoteVi": "Thuật ngữ CNTT chỉ việc lưu trữ dữ liệu tại một quốc gia cụ thể.",
        "exampleEn": "We must comply with the new data residency laws."
      }
    ]
  },
  "c1-strategic-pivot": {
    "studyVocabulary": [
      {
        "word": "sunsetting",
        "ipa": "/ˈsʌn.set.ɪŋ/",
        "partOfSpeech": "verb",
        "meaningVi": "loại bỏ dần",
        "exampleEn": "The company is sunsetting the old product line."
      },
      {
        "word": "conviction",
        "ipa": "/kənˈvɪk.ʃən/",
        "partOfSpeech": "noun",
        "meaningVi": "sự tin tưởng mạnh mẽ",
        "exampleEn": "She spoke with conviction about the project's future."
      },
      {
        "word": "stark",
        "ipa": "/stɑːk/",
        "partOfSpeech": "adjective",
        "meaningVi": "rõ ràng, khắt khe",
        "exampleEn": "The figures show a stark difference between our goals and reality."
      },
      {
        "word": "churn",
        "ipa": "/tʃɜːn/",
        "partOfSpeech": "noun",
        "meaningVi": "tỷ lệ khách hàng rời bỏ",
        "exampleEn": "Our subscription churn increased this month."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "thanks for the floor",
        "meaningVi": "cảm ơn vì đã cho tôi phát biểu",
        "usageNoteVi": "Cụm từ dùng trong các cuộc họp khi được mời trình bày.",
        "exampleEn": "Thanks for the floor; I would like to address this point."
      },
      {
        "phrase": "unit economics",
        "meaningVi": "kinh tế đơn vị",
        "usageNoteVi": "Thuật ngữ kinh doanh chỉ lợi nhuận/chi phí trên một đơn vị sản phẩm/khách hàng.",
        "exampleEn": "We need to fix our unit economics before scaling."
      },
      {
        "phrase": "fuel our engine",
        "meaningVi": "tiếp nhiên liệu, hỗ trợ thúc đẩy",
        "usageNoteVi": "Cách ví von về việc một thứ gì đó giúp duy trì đà tăng trưởng.",
        "exampleEn": "These early successes really fuel our growth engine."
      }
    ]
  },
  "c1-supplier-contract": {
    "studyVocabulary": [
      {
        "word": "indexes",
        "ipa": "/ˈɪn.deks.ɪz/",
        "partOfSpeech": "noun",
        "meaningVi": "chỉ số",
        "exampleEn": "We monitor the freight indexes every quarter."
      },
      {
        "word": "tenable",
        "ipa": "/ˈten.ə.bəl/",
        "partOfSpeech": "adjective",
        "meaningVi": "có thể giữ vững, hợp lý",
        "exampleEn": "Your proposal is no longer tenable given the budget."
      },
      {
        "word": "compressed",
        "ipa": "/kəmˈprest/",
        "partOfSpeech": "verb",
        "meaningVi": "bị nén/bị thu hẹp",
        "exampleEn": "Our profit margins have compressed due to high costs."
      },
      {
        "word": "cyclical",
        "ipa": "/ˈsaɪ.klɪ.kəl/",
        "partOfSpeech": "adjective",
        "meaningVi": "có tính chu kỳ",
        "exampleEn": "Some price changes are just cyclical."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "across-the-board",
        "meaningVi": "áp dụng toàn diện/tất cả",
        "usageNoteVi": "Dùng để chỉ việc thực hiện một thay đổi trên mọi đối tượng.",
        "exampleEn": "We need an across-the-board cut in spending."
      },
      {
        "phrase": "price freeze",
        "meaningVi": "đóng băng giá",
        "usageNoteVi": "Chính sách không thay đổi giá bán trong một khoảng thời gian.",
        "exampleEn": "We have a price freeze on all retail products."
      },
      {
        "phrase": "unpack",
        "meaningVi": "phân tích, làm rõ",
        "usageNoteVi": "Dùng khi bạn muốn chia nhỏ vấn đề để hiểu sâu hơn.",
        "exampleEn": "Let's unpack the core issues of this disagreement."
      }
    ]
  },
  "c1-root-cause-analysis": {
    "studyVocabulary": [
      {
        "word": "symptom",
        "ipa": "/ˈsɪmp.təm/",
        "partOfSpeech": "noun",
        "meaningVi": "triệu chứng",
        "exampleEn": "High turnover is just a symptom of bad management."
      },
      {
        "word": "systemic",
        "ipa": "/sɪˈstem.ɪk/",
        "partOfSpeech": "adjective",
        "meaningVi": "mang tính hệ thống",
        "exampleEn": "We have a systemic problem with our supply chain."
      },
      {
        "word": "analog",
        "ipa": "/ˈæn.əl.ɒɡ/",
        "partOfSpeech": "adjective",
        "meaningVi": "tương tự (không phải kỹ thuật số)",
        "exampleEn": "The analog dial is hard to read in the dark."
      },
      {
        "word": "cutoff",
        "ipa": "/ˈkʌt.ɒf/",
        "partOfSpeech": "noun",
        "meaningVi": "điểm giới hạn",
        "exampleEn": "The cutoff for the application is Friday."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "five whys",
        "meaningVi": "phương pháp 5 câu hỏi tại sao",
        "usageNoteVi": "Kỹ thuật đặt câu hỏi liên tục để tìm nguyên nhân gốc rễ.",
        "exampleEn": "We should use the five whys to identify the root cause."
      },
      {
        "phrase": "human error",
        "meaningVi": "lỗi con người",
        "usageNoteVi": "Thuật ngữ chỉ sai sót do người vận hành gây ra.",
        "exampleEn": "Is this truly a human error or a design flaw?"
      },
      {
        "phrase": "close the ticket",
        "meaningVi": "đóng yêu cầu/phiếu hỗ trợ",
        "usageNoteVi": "Dùng trong quản lý kỹ thuật/hỗ trợ khách hàng.",
        "exampleEn": "We cannot close the ticket until we fix the bug."
      }
    ]
  },
  "c1-architecture-tradeoff": {
    "studyVocabulary": [
      {
        "word": "monolith",
        "ipa": "/ˈmɒn.ə.lɪθ/",
        "partOfSpeech": "noun",
        "meaningVi": "hệ thống nguyên khối",
        "exampleEn": "Migrating away from a monolith is a huge task."
      },
      {
        "word": "overhead",
        "ipa": "/ˈəʊ.və.hed/",
        "partOfSpeech": "noun",
        "meaningVi": "chi phí/công việc phát sinh",
        "exampleEn": "The new system adds too much administrative overhead."
      },
      {
        "word": "boilerplate",
        "ipa": "/ˈbɔɪ.lə.pleɪt/",
        "partOfSpeech": "noun",
        "meaningVi": "mã nguồn lặp lại/thủ tục rườm rà",
        "exampleEn": "We need to reduce the boilerplate code."
      },
      {
        "word": "bottlenecks",
        "ipa": "/ˈbɒt.əl.neks/",
        "partOfSpeech": "noun",
        "meaningVi": "điểm nghẽn",
        "exampleEn": "Poor communication is a major bottleneck."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "step on each other's toes",
        "meaningVi": "gây cản trở/xâm phạm công việc của nhau",
        "usageNoteVi": "Dùng khi nhiều người làm việc đè lên phần việc của nhau.",
        "exampleEn": "With two squads, we often step on each other's toes."
      },
      {
        "phrase": "dissect",
        "meaningVi": "mổ xẻ, phân tích",
        "usageNoteVi": "Cách nói hình ảnh về việc phân tích kỹ lưỡng.",
        "exampleEn": "Let's dissect the problem step by step."
      },
      {
        "phrase": "CI test isolation",
        "meaningVi": "cô lập kiểm thử CI",
        "usageNoteVi": "Thuật ngữ kỹ thuật trong quy trình phát triển phần mềm.",
        "exampleEn": "We need better CI test isolation to speed up builds."
      }
    ]
  },
  "c1-executive-feedback": {
    "studyVocabulary": [
      {
        "word": "deliverables",
        "ipa": "/dɪˈlɪv.ər.ə.bəlz/",
        "partOfSpeech": "noun",
        "meaningVi": "các sản phẩm bàn giao",
        "exampleEn": "The deadline for the Q3 deliverables is next week."
      },
      {
        "word": "latency",
        "ipa": "/ˈleɪ.tən.si/",
        "partOfSpeech": "noun",
        "meaningVi": "độ trễ",
        "exampleEn": "Reducing system latency improved user experience."
      },
      {
        "word": "friction",
        "ipa": "/ˈfrɪk.ʃən/",
        "partOfSpeech": "noun",
        "meaningVi": "sự bất đồng/ma sát",
        "exampleEn": "There is a bit of friction between the two teams."
      },
      {
        "word": "candidly",
        "ipa": "/ˈkæn.dɪd.li/",
        "partOfSpeech": "adverb",
        "meaningVi": "một cách thẳng thắn",
        "exampleEn": "He spoke candidly about the challenges ahead."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "unhurried chat",
        "meaningVi": "cuộc trò chuyện không vội vã",
        "usageNoteVi": "Cách gợi ý một cuộc họp thoải mái, không áp lực thời gian.",
        "exampleEn": "Let's have an unhurried chat after you finish your work."
      },
      {
        "phrase": "put in late nights",
        "meaningVi": "làm việc muộn/tăng ca",
        "usageNoteVi": "Cách nói tự nhiên để chỉ việc làm việc ngoài giờ.",
        "exampleEn": "He put in late nights to meet the deadline."
      },
      {
        "phrase": "make time",
        "meaningVi": "dành thời gian",
        "usageNoteVi": "Cách bày tỏ sự trân trọng khi đối phương sắp xếp gặp mặt.",
        "exampleEn": "Thanks for making time to see me."
      }
    ]
  },
  "c1-crisis-recovery": {
    "studyVocabulary": [
      {
        "word": "strike",
        "ipa": "/straɪk/",
        "partOfSpeech": "noun",
        "meaningVi": "cuộc đình công",
        "exampleEn": "The port strike caused significant delays."
      },
      {
        "word": "flagship",
        "ipa": "/ˈflæɡ.ʃɪp/",
        "partOfSpeech": "noun",
        "meaningVi": "sản phẩm chủ lực",
        "exampleEn": "The flagship store is having a big sale."
      },
      {
        "word": "penalties",
        "ipa": "/ˈpen.əl.tiz/",
        "partOfSpeech": "noun",
        "meaningVi": "các khoản phạt",
        "exampleEn": "Late delivery incurs heavy financial penalties."
      },
      {
        "word": "forwarder",
        "ipa": "/ˈfɔː.wə.dər/",
        "partOfSpeech": "noun",
        "meaningVi": "đại lý giao nhận vận tải",
        "exampleEn": "Our freight forwarder handles all shipping documents."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "keep voices calm and data crisp",
        "meaningVi": "giữ bình tĩnh và dữ liệu súc tích",
        "usageNoteVi": "Cụm từ hay dùng trong quản trị khủng hoảng.",
        "exampleEn": "In the war room, keep voices calm and data crisp."
      },
      {
        "phrase": "SKU mix",
        "meaningVi": "cơ cấu mã hàng",
        "usageNoteVi": "Thuật ngữ hậu cần chỉ sự đa dạng của các loại hàng hóa.",
        "exampleEn": "Check the SKU mix to see what is missing."
      },
      {
        "phrase": "zero signs of resolving",
        "meaningVi": "không có dấu hiệu được giải quyết",
        "usageNoteVi": "Cách nói nhấn mạnh tình trạng bế tắc.",
        "exampleEn": "There are zero signs of resolving this conflict today."
      }
    ]
  },
  "c1-automation-roi": {
    "studyVocabulary": [
      {
        "word": "hefty",
        "ipa": "/ˈhef.ti/",
        "partOfSpeech": "adjective",
        "meaningVi": "lớn, nặng (chi phí)",
        "exampleEn": "The project requires a hefty investment."
      },
      {
        "word": "CapEx",
        "ipa": "/ˈkæp.eks/",
        "partOfSpeech": "noun",
        "meaningVi": "chi phí vốn",
        "exampleEn": "We are reviewing our CapEx budget for the year."
      },
      {
        "word": "scrutiny",
        "ipa": "/ˈskruː.tɪ.ni/",
        "partOfSpeech": "noun",
        "meaningVi": "sự xem xét kỹ lưỡng",
        "exampleEn": "The proposal will be under intense scrutiny."
      },
      {
        "word": "throughput",
        "ipa": "/ˈθruː.pʊt/",
        "partOfSpeech": "noun",
        "meaningVi": "tốc độ xử lý công việc",
        "exampleEn": "The new machine increased our daily throughput."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "macro environment",
        "meaningVi": "môi trường kinh tế vĩ mô",
        "usageNoteVi": "Chỉ các yếu tố kinh tế lớn ảnh hưởng đến công ty.",
        "exampleEn": "We are cautious given the current macro environment."
      },
      {
        "phrase": "overpromise and understate",
        "meaningVi": "hứa hẹn quá nhiều và xem nhẹ",
        "usageNoteVi": "Cấu trúc so sánh thường dùng để phản biện một dự án.",
        "exampleEn": "Most proposals overpromise savings and understate risks."
      },
      {
        "phrase": "payback rests on",
        "meaningVi": "sự hoàn vốn dựa vào",
        "usageNoteVi": "Dùng trong tài chính khi giải thích lợi ích đầu tư.",
        "exampleEn": "Our payback rests on reducing the error rate."
      }
    ]
  },
  "c1-diplomatic-networking": {
    "studyVocabulary": [
      {
        "word": "keynote",
        "ipa": "/ˈkiː.nəʊt/",
        "partOfSpeech": "noun",
        "meaningVi": "bài phát biểu chủ đạo",
        "exampleEn": "Her keynote speech was very inspiring."
      },
      {
        "word": "dynamic",
        "ipa": "/daɪˈnæm.ɪk/",
        "partOfSpeech": "adjective",
        "meaningVi": "năng động",
        "exampleEn": "It is a dynamic market with lots of potential."
      },
      {
        "word": "traceability",
        "ipa": "/ˌtreɪ.səˈbɪl.ə.ti/",
        "partOfSpeech": "noun",
        "meaningVi": "khả năng truy xuất nguồn gốc",
        "exampleEn": "We need full traceability for our ingredients."
      },
      {
        "word": "scrambling",
        "ipa": "/ˈskræm.blɪŋ/",
        "partOfSpeech": "verb",
        "meaningVi": "tranh giành, vội vã tìm cách",
        "exampleEn": "The team is scrambling to meet the new regulations."
      }
    ],
    "studyPhrases": [
      {
        "phrase": "that means a lot",
        "meaningVi": "điều đó thực sự có ý nghĩa với tôi",
        "usageNoteVi": "Cách bày tỏ lòng biết ơn trước lời khen.",
        "exampleEn": "Thank you for the kind words, that means a lot."
      },
      {
        "phrase": "receptive to",
        "meaningVi": "cởi mở/tiếp nhận với",
        "usageNoteVi": "Dùng để đánh giá thái độ của đối tác.",
        "exampleEn": "Are they receptive to our new proposal?"
      },
      {
        "phrase": "tying compliance to",
        "meaningVi": "gắn việc tuân thủ với",
        "usageNoteVi": "Cách nói về việc đặt ra điều kiện bắt buộc.",
        "exampleEn": "European buyers are tying compliance to every order."
      }
    ]
  }
};
