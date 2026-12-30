/* ==========================================================================
   Time Tale Learning × Agragami Classes
   Algebra Foundation Course (Class 5–8) — Data & Interactive UI
   4 Chapters · 17 Topics · 4 Parts Each (a, b, c, d) = 68 Animated Parts
   ========================================================================== */
(function () {
  "use strict";

  const PART_META = {
    a: {
      code: "PART A",
      bn: "গল্প ও মূল ধারণা",
      en: "Story & Concept",
      descBn: "বাস্তব জীবনের উদাহরণ ও অ্যানিমেশন দিয়ে ভয় কাটানো।",
      descEn: "Build fearless intuition through real-life visual stories."
    },
    b: {
      code: "PART B",
      bn: "গভীর লজিক ও নিয়ম",
      en: "Deep Logic & Rules",
      descBn: "কোনো শর্টকাট নয় — প্রতিটি নিয়মের আসল কারণ বোঝা।",
      descEn: "Pure step-by-step logic — why every rule really works."
    },
    c: {
      code: "PART C",
      bn: "হাতে-কলমে অনুশীলন",
      en: "Hands-On Lab",
      descBn: "নিজে ক্লিক করে, বসিয়ে ও সমাধান করে প্র্যাকটিস।",
      descEn: "Guided interactive exercises you solve step by step."
    },
    d: {
      code: "PART D",
      bn: "গেম কুইজ ও চ্যালেঞ্জ",
      en: "Game Quiz Arena",
      descBn: "মজার গেম, মিথ-বাস্টার ও ফাইনাল চ্যালেঞ্জে যাচাই।",
      descEn: "Fun game-style quiz, myth-buster & final challenge."
    }
  };

  const SYLLABUS = [
    {
      num: 1,
      bnTitle: "ধাপ ১: বেসিক ও চিহ্নের খেলা (পাটিগণিত থেকে বীজগণিত)",
      enTitle: "Chapter 1: Basics & Sign Mastery (Arithmetic → Algebra)",
      subBn: "মাইনাস সংখ্যা, প্লাস-মাইনাসের নিয়ম, BODMAS ও চলরাশির প্রথম পরিচয়",
      subEn: "Negative numbers, sign rules, BODMAS brackets & intro to variables",
      levelBn: "ক্লাস ৫–৮",
      levelEn: "Class 5–8",
      topics: [
        {
          id: "ch1-t1",
          tNum: "1.1",
          bnTitle: "সংখ্যারেখা ও ঋণাত্মক সংখ্যা",
          enTitle: "Number Line & Negative Numbers",
          bnDesc: "মাইনাস (-) সংখ্যা কী এবং সংখ্যারেখায় এর অবস্থান।",
          enDesc: "What minus (-) numbers mean and exactly where they sit on the number line.",
          liveParts: {
            a: { url: "./lessons/ch1-t1-part-a", slides: 8, titleBn: "মাইনাস (-) সংখ্যার গল্প", titleEn: "Story of Minus (−) Numbers", subBn: "লিফট, সমুদ্রতল ও তাপমাত্রার বাস্তব উদাহরণ", subEn: "Lift floors, sea level & temperature stories" },
            b: { url: "./lessons/ch1-t1-part-b", slides: 10, titleBn: "গভীর লজিক ও নিয়মের খেলা", titleEn: "Deep Logic & Rules", subBn: "−8 বড় নাকি −2? শূন্য (0)-এর আসল ক্ষমতা", subEn: "Is −8 or −2 bigger? The true power of zero" },
            c: { url: "./lessons/ch1-t1-part-c", slides: 10, titleBn: "হাতে-কলমে সমাধান ল্যাব", titleEn: "Hands-On Practice Lab", subBn: "সংখ্যারেখায় বসানো, তুলনা (<, >, =) ও ব্যাঙের লাফ", subEn: "Plot numbers, compare (<, >, =) & frog jump" },
            d: { url: "./lessons/ch1-t1-part-d", slides: 10, titleBn: "ম্যাথ গেম এরিনা ও কুইজ", titleEn: "Math Game Arena & Quiz", subBn: "দাঁড়িপাল্লা, মিথ-বাস্টার ও ফাইনাল চ্যালেঞ্জ", subEn: "Balance scale, myth-buster & final challenge" }
          }
        },
        {
          id: "ch1-t2",
          tNum: "1.2",
          priority: true,
          bnTitle: "প্লাস-মাইনাসের নিয়ম (Sign Rules)",
          enTitle: "Plus-Minus Sign Rules",
          bnDesc: "যোগ-বিয়োগের সময় চিহ্ন কখন বদলায় আর গুণ-ভাগের সময় চিহ্ন কী হয় (এটা সবচেয়ে জরুরি)।",
          enDesc: "When signs change during addition/subtraction vs multiplication/division (most essential!).",
          liveParts: {
            a: { url: "./lessons/ch1-t2-part-a", slides: 10, titleBn: "প্লাস-মাইনাসের মজার গল্প", titleEn: "Story of Plus & Minus Rules", subBn: "মজার গল্প ও ভিজ্যুয়াল উদাহরণে চিহ্নের আসল রহস্য", subEn: "Intuitive visual stories behind sign rules" },
            b: { url: "./lessons/ch1-t2-part-b", slides: 10, titleBn: "গভীর লজিক ও নিয়মের খেলা", titleEn: "Deep Logic of Sign Rules", subBn: "যোগ-বিয়োগ বনাম গুণ-ভাগের চিহ্নের আসল কারণ", subEn: "Why +/− and ×/÷ sign rules work differently" },
            c: { url: "./lessons/ch1-t2-part-c", slides: 10, titleBn: "হাতে-কলমে সমাধান ল্যাব", titleEn: "Hands-On Sign Practice Lab", subBn: "ধাপে ধাপে চিহ্ন মিলিয়ে প্র্যাকটিস ও সমাধান", subEn: "Step-by-step interactive sign-rule exercises" },
            d: { url: "./lessons/ch1-t2-part-d", slides: 10, titleBn: "ফাইনাল গেম এরিনা ও কুইজ", titleEn: "Final Game Arena & Quiz", subBn: "মজার গেম, স্পিড রাউন্ড ও চূড়ান্ত চ্যালেঞ্জ", subEn: "Game-style quiz arena & final challenge" }
          }
        },
        {
          id: "ch1-t3",
          tNum: "1.3",
          bnTitle: "BODMAS ও বন্ধনীর ব্যবহার",
          enTitle: "BODMAS & Using Brackets",
          bnDesc: "প্রথম, দ্বিতীয় ও তৃতীয় বন্ধনী (Bracket) কীভাবে ধাপে ধাপে তুলতে হয়।",
          enDesc: "How to remove round, curly, and square brackets cleanly step by step.",
          liveParts: {
            a: { url: "./lessons/ch1-t3-part-a", slides: 10, titleBn: "BODMAS ও বন্ধনীর জাদু", titleEn: "Story of BODMAS & Brackets", subBn: "মজার গল্প ও ভিজ্যুয়াল উদাহরণে সঠিক ক্রমের ধারণা", subEn: "Intuitive stories for order of operations" },
            b: { url: "./lessons/ch1-t3-part-b", slides: 10, titleBn: "গভীর লজিক ও নিয়মের খেলা", titleEn: "Deep Logic of Brackets", subBn: "প্রথম, দ্বিতীয় ও তৃতীয় বন্ধনী তোলার আসল নিয়ম", subEn: "Step-by-step logic for ( ), { } & [ ]" },
            c: { url: "./lessons/ch1-t3-part-c", slides: 10, titleBn: "হাতে-কলমে সমাধান ল্যাব", titleEn: "Hands-On BODMAS Lab", subBn: "ধাপে ধাপে সরলীকরণ ও ইন্টার‍্যাক্টিভ অনুশীলন", subEn: "Guided interactive simplification practice" },
            d: { url: "./lessons/ch1-t3-part-d", slides: 10, titleBn: "BODMAS ও বন্ধনীর মহাযুদ্ধ!", titleEn: "BODMAS Quiz Battle Arena!", subBn: "মজার কুইজ গেম ও ফাইনাল চ্যালেঞ্জে যাচাই", subEn: "Final game arena & speed challenge" }
          }
        },
        {
          id: "ch1-t4",
          tNum: "1.4",
          bnTitle: "বীজগণিতের পরিচয়",
          enTitle: "Introduction to Algebra",
          bnDesc: "চলরাশি (Variable বা x, y) এবং ধ্রুবক (Constant বা 1, 2, 3) কী এবং অঙ্কে কেন x ধরা হয়।",
          enDesc: "What variables (x, y) and constants (1, 2, 3) are — and why math uses x.",
          liveParts: {
            a: { url: "./lessons/ch1-t4-part-a", slides: 10, titleBn: "অজানা বাক্সের রহস্য!", titleEn: "Mystery of the Unknown Box", subBn: "চলরাশি (x, y) ও ধ্রুবকের (1, 2, 3) মজার গল্প", subEn: "Intuitive story of variables (x, y) & constants" },
            b: { url: "./lessons/ch1-t4-part-b", slides: 10, titleBn: "গভীর লজিক ও নিয়মের খেলা", titleEn: "Deep Logic of Variables", subBn: "অঙ্কে কেন x ধরা হয় ও বীজগণিতের আসল নিয়ম", subEn: "Why algebra uses x & core variable rules" },
            c: { url: "./lessons/ch1-t4-part-c", slides: 10, titleBn: "হাতে-কলমে সমাধান ল্যাব", titleEn: "Hands-On Algebra Lab", subBn: "চলরাশি ও ধ্রুবক আলাদা করা ও মজার অনুশীলন", subEn: "Interactive practice identifying terms & values" },
            d: { url: "./lessons/ch1-t4-part-d", slides: 10, titleBn: "চলরাশি ও ধ্রুবকের মহাযুদ্ধ!", titleEn: "Chapter 1 Finale Quiz Arena!", subBn: "অধ্যায় ১-এর ফাইনাল চ্যালেঞ্জ ও কুইজ গেম", subEn: "Chapter 1 finale battle & mastery challenge" }
          }
        }
      ]
    },
    {
      num: 2,
      bnTitle: "ধাপ ২: বীজগাণিতিক রাশি ও সাধারণ হিসাব",
      enTitle: "Chapter 2: Algebraic Expressions & Operations",
      subBn: "পদ, সহগ, পাওয়ার চেনা এবং রাশির যোগ, বিয়োগ, গুণ ও ভাগ",
      subEn: "Terms, coefficients, powers & algebraic +, −, ×, ÷",
      levelBn: "ক্লাস ৫–৮",
      levelEn: "Class 5–8",
      topics: [
        {
          id: "ch2-t1",
          tNum: "2.1",
          bnTitle: "রাশিমালা চেনা",
          enTitle: "Reading Expressions",
          bnDesc: "পদ (Term), সহগ (Coefficient) এবং ঘাত বা পাওয়ার (Power) কাকে বলে।",
          enDesc: "Clearly identify Term, Coefficient, and Power in any expression.",
          liveParts: {
            a: { url: "./lessons/ch2-t1-part-a", slides: 10, titleBn: "বীজগাণিতিক রাশিমালার ট্রেন!", titleEn: "The Algebraic Expression Train!", subBn: "মজার ট্রেনের উদাহরণে পদ, সহগ ও ঘাতের পরিচয়", subEn: "Intuitive train story for terms, coefficients & powers" },
            b: { url: "./lessons/ch2-t1-part-b", slides: 10, titleBn: "গভীর লজিক, মাত্রা ও ৫টি ভুল", titleEn: "Deep Logic, Degree & 5 Mistakes", subBn: "রাশির মাত্রা (Degree) ও সাধারণ ভুল এড়ানোর নিয়ম", subEn: "Master degree rules & avoid 5 common errors" },
            c: { url: "./lessons/ch2-t1-part-c", slides: 10, titleBn: "হাতে-কলমে সমাধান ল্যাব", titleEn: "Hands-On Expression Lab", subBn: "পদ, সহগ ও পাওয়ার আলাদা করার মজার অনুশীলন", subEn: "Interactive lab dissecting terms, coeff & powers" },
            d: { url: "./lessons/ch2-t1-part-d", slides: 10, titleBn: "রাশিমালা চেনার মহাযুদ্ধ!", titleEn: "Expression Mastery Quiz Arena!", subBn: "মজার কুইজ গেম ও ফাইনাল চ্যালেঞ্জে যাচাই", subEn: "Game-style quiz battle & final mastery check" }
          }
        },
        {
          id: "ch2-t2",
          tNum: "2.2",
          bnTitle: "সদৃশ ও অসদৃশ পদ",
          enTitle: "Like & Unlike Terms",
          bnDesc: "কোন পদগুলোকে একসাথে যোগ-বিয়োগ করা যায় (যেমন 2x + 3x) আর কোনগুলোকে যায় না (2x + 3y)।",
          enDesc: "Which terms combine (2x + 3x) and which cannot (2x + 3y).",
          liveParts: {}
        },
        {
          id: "ch2-t3",
          tNum: "2.3",
          bnTitle: "বীজগাণিতিক যোগ ও বিয়োগ",
          enTitle: "Adding & Subtracting Expressions",
          bnDesc: "সহজ একপদী ও দ্বিপদী রাশির যোগ-বিয়োগ।",
          enDesc: "Simple monomial and binomial addition and subtraction.",
          liveParts: {}
        },
        {
          id: "ch2-t4",
          tNum: "2.4",
          bnTitle: "বীজগাণিতিক গুণ ও ভাগ",
          enTitle: "Multiplying & Dividing Expressions",
          bnDesc: "গুণের সময় পাওয়ার কীভাবে যোগ হয় এবং ভাগের সময় কীভাবে বিয়োগ হয়।",
          enDesc: "How powers add in multiplication and subtract in division.",
          liveParts: {}
        }
      ]
    },
    {
      num: 3,
      bnTitle: "ধাপ ৩: সমীকরণ ও সমাধান (Equations)",
      enTitle: "Chapter 3: Linear Equations & Solutions",
      subBn: "দাঁড়িপাল্লার যুক্তি, সাইড চেঞ্জ, ভগ্নাংশের সমীকরণ ও কথার অঙ্ক",
      subEn: "Balance-scale intuition, transposition, fractions & word problems",
      levelBn: "ক্লাস ৬–৮",
      levelEn: "Class 6–8",
      topics: [
        {
          id: "ch3-t1",
          tNum: "3.1",
          bnTitle: "সমীকরণ কী",
          enTitle: "What Is an Equation?",
          bnDesc: "দাঁড়িপাল্লার উদাহরণ দিয়ে বামপক্ষ (LHS) ও ডানপক্ষ (RHS) সমান রাখার ধারণা।",
          enDesc: "Balance-scale intuition for keeping LHS and RHS equal.",
          liveParts: {}
        },
        {
          id: "ch3-t2",
          tNum: "3.2",
          priority: true,
          bnTitle: "সাইড চেঞ্জের নিয়ম (Transposition)",
          enTitle: "Rules of Transposition (Side Change)",
          bnDesc: "সমান চিহ্নের এপার থেকে ওপারে গেলে যোগ-বিয়োগ আর গুণ-ভাগ কীভাবে বদলায়।",
          enDesc: "How +/− and ×/÷ transform when moving across the equals sign.",
          liveParts: {}
        },
        {
          id: "ch3-t3",
          tNum: "3.3",
          bnTitle: "সহজ সমীকরণ সমাধান",
          enTitle: "Solving Simple Equations",
          bnDesc: "এক ধাপের (x + 5 = 12) এবং দুই ধাপের (2x − 3 = 7) অঙ্ক।",
          enDesc: "One-step (x + 5 = 12) and two-step (2x − 3 = 7) equations.",
          liveParts: {}
        },
        {
          id: "ch3-t4",
          tNum: "3.4",
          bnTitle: "ভগ্নাংশের সমীকরণ",
          enTitle: "Fractional Equations",
          bnDesc: "সাধারণ লসাগু (LCM) এবং কোণাকুণি গুণ (Cross Multiplication) করে x-এর মান বের করা।",
          enDesc: "Find x using LCM and cross multiplication step by step.",
          liveParts: {}
        },
        {
          id: "ch3-t5",
          tNum: "3.5",
          bnTitle: "কথার অঙ্ক (Word Problems)",
          enTitle: "Algebra Word Problems",
          bnDesc: "বাংলা বাক্য পড়ে সেটাকে সহজ সমীকরণে সাজানো (যেমন—বয়স বা সংখ্যার ছোট অঙ্ক)।",
          enDesc: "Turn real-life sentences (age & number puzzles) into equations.",
          liveParts: {}
        }
      ]
    },
    {
      num: 4,
      bnTitle: "ধাপ ৪: সূত্র ও উৎপাদকে বিশ্লেষণ (ক্লাস ৭ ও ৮-এর জন্য)",
      enTitle: "Chapter 4: Identities & Factorization (Class 7–8)",
      subBn: "সূচকের নিয়ম, বর্গের সূত্র, কমন নেওয়া ও মিডল টার্ম ফ্যাক্টর",
      subEn: "Laws of exponents, square identities, common factor & middle-term split",
      levelBn: "ক্লাস ৭–৮",
      levelEn: "Class 7–8",
      topics: [
        {
          id: "ch4-t1",
          tNum: "4.1",
          bnTitle: "সূচকের প্রাথমিক নিয়ম",
          enTitle: "Basic Laws of Exponents",
          bnDesc: "পাওয়ারের সহজ হিসাব (যেমন x⁰ = 1, xᵃ × xᵇ = xᵃ⁺ᵇ)।",
          enDesc: "Simple power laws such as x⁰ = 1 and xᵃ × xᵇ = xᵃ⁺ᵇ.",
          liveParts: {}
        },
        {
          id: "ch4-t2",
          tNum: "4.2",
          bnTitle: "জরুরি বীজগাণিতিক সূত্র",
          enTitle: "Essential Algebraic Identities",
          bnDesc: "(a + b)², (a − b)² এবং a² − b² সূত্রের ব্যবহার ও মান নির্ণয়।",
          enDesc: "Visual proofs and value finding for (a + b)², (a − b)², and a² − b².",
          liveParts: {}
        },
        {
          id: "ch4-t3",
          tNum: "4.3",
          bnTitle: "কমন নেওয়া (Common Factor)",
          enTitle: "Taking Out Common Factors",
          bnDesc: "একটি রাশি থেকে সাধারণ সংখ্যা বা চলরাশি কমন নেওয়ার নিয়ম।",
          enDesc: "How to pull out shared numbers or variables cleanly.",
          liveParts: {}
        },
        {
          id: "ch4-t4",
          tNum: "4.4",
          bnTitle: "মিডল টার্ম ফ্যাক্টর (বেসিক)",
          enTitle: "Middle-Term Factorization (Basics)",
          bnDesc: "সহজ দ্বিঘাত রাশিকে উৎপাদকে বিশ্লেষণ করার প্রাথমিক ধারণা।",
          enDesc: "First-principles guide to splitting simple quadratic expressions.",
          liveParts: {}
        }
      ]
    }
  ];

  const UI_COPY = {
    en: {
      crumb: "Algebra Foundation",
      pill1: "SPECIAL FOUNDATION COURSE · CLASS 5–8",
      pill2: "Zero-to-Hero · EN + বাংলা",
      titleMain: "Build an unbreakable",
      titleAccent: "Algebra Foundation.",
      heroSub: "Designed for Class 5–8 students (WBBSE · CBSE · ICSE) who want to conquer minus signs, brackets, expressions, and equations from pure scratch. Every single topic is split into 4 bite-sized animated parts (A · B · C · D) so nothing ever feels rushed.",
      ctaStart: "Start Ch 1 · Topic 1 (Free)",
      ctaSyllabus: "Explore Full Syllabus",
      ctaDemo: "Book Free Demo",
      m1l: "Structured Chapters",
      m2l: "Core Topics",
      m3l: "Animated Parts (a–d)",
      m4l: "Interactive Slides Live",
      labTitle: "Interactive Number Line Preview",
      labChip: "Try It Live",
      labLeft: "← Smaller (Negative)",
      labRight: "Bigger (Positive) →",
      labNote: "Tap any number to compare with 0 ·",
      featBadge: "CH 1 COMPLETE · CH 2 NOW LIVE · 20 PARTS",
      featTitle: "সংখ্যারেখা ও ঋণাত্মক সংখ্যা (Number Line & Negatives)",
      featSub: "All 4 interactive HTML lessons (38 animated slides total) are live and free to practice right now on phone, tablet, laptop, or classroom TV.",
      progLabel: "Course Progress",
      progUnit: "Parts Live",
      openBtn: "Open Lesson",
      sylKicker: "Complete Course Roadmap",
      sylTitle: "4 Chapters · 17 Topics · 68 Bite-Sized Parts",
      sylLead: "No topic is compressed or skipped. Every single topic unfolds across Part A (Story), Part B (Deep Logic), Part C (Hands-On Lab), and Part D (Game Quiz).",
      fAll: "All Chapters",
      fLive: "Live Now (20)",
      searchPh: "Search topic (e.g. BODMAS, x, সূত্র)...",
      expandAll: "Expand All",
      collapseAll: "Collapse All",
      liveTag: "LIVE",
      completeTag: "✓ Complete",
      freeTag: "Free Preview",
      priorityTag: "Most Important",
      soonTag: "Coming Soon",
      slidesWord: "slides",
      openArrow: "Open",
      emptyText: "No topics matched your search. Try another keyword or click All Chapters.",
      methKicker: "The A → B → C → D Method",
      methTitle: "Why every topic has 4 separate interactive parts",
      methLead: "Long formulas overwhelm beginners when crammed into one sheet. Breaking each topic into 4 focused animated parts lets even a Class 5 student master algebra with confidence.",
      tipKicker: "Teacher's Focus Note",
      tipTitle: "Where students make 80% of algebra mistakes",
      tipBody: "For students with a weak foundation, extra time and hands-on practice are dedicated to Chapter 1 Topic 2 (Plus-Minus Sign Rules) and Chapter 3 Topic 2 (Side Change / Transposition) — because most algebra errors happen right at those two steps.",
      tip1: "Chapter 1 · Topic 2: Sign Rules (+ / − / × / ÷)",
      tip2: "Chapter 3 · Topic 2: Side Change (Transposition)",
      tip3: "Zero step-jumping — every single line explained clearly",
      ctaTitle: "Want guided practice with your child?",
      ctaBody: "Join our small Naihati offline batches (max 10 students) or study online across West Bengal. Chapter 1 is free to explore — fee-paid offline students unlock all online chapters free.",
      fee1: "Class 1–7 (All Boards)",
      fee2: "Class 8–10 WBBSE",
      fee3: "Class 8–10 ICSE/CBSE",
      fee4: "Online Ch 2+ Plan",
      ctaNotes: "Open Notes & PYQ Portal",
      ctaWa: "WhatsApp Us"
    },
    bn: {
      crumb: "বীজগণিত ফাউন্ডেশন",
      pill1: "স্পেশাল ফাউন্ডেশন কোর্স · ক্লাস ৫–৮",
      pill2: "শূন্য থেকে শক্ত ভিত · বাংলা + EN",
      titleMain: "শূন্য থেকে তৈরি হোক",
      titleAccent: "বীজগণিতের শক্ত ভিত।",
      heroSub: "ক্লাস ৫ থেকে ৮-এর ছাত্রছাত্রীদের (WBBSE · CBSE · ICSE) জন্য বিশেষভাবে সাজানো কোর্স। আগে পাটিগণিতের চিহ্নের ভয় কাটিয়ে তারপর ধাপে ধাপে বীজগণিতে ঢোকা — প্রতিটি টপিক ৪টি আলাদা অ্যানিমেটেড পার্টে (A · B · C · D) ভাগ করা, যাতে কোনো কিছুই সংক্ষিপ্ত বা কঠিন না লাগে।",
      ctaStart: "ধাপ ১ · টপিক ১ শুরু করুন (ফ্রি)",
      ctaSyllabus: "সম্পূর্ণ সিলেবাস দেখুন",
      ctaDemo: "ফ্রি ডেমো বুক করুন",
      m1l: "সাজানো ধাপ (Chapters)",
      m2l: "মূল টপিক (Topics)",
      m3l: "অ্যানিমেটেড পার্ট (a–d)",
      m4l: "লাইভ ইন্টার‍্যাক্টিভ স্লাইড",
      labTitle: "সংখ্যারেখা লাইভ প্রিভিউ",
      labChip: "ক্লিক করে দেখো",
      labLeft: "← ছোট (ঋণাত্মক)",
      labRight: "বড় (ধনাত্মক) →",
      labNote: "০-এর সাথে তুলনা করতে যেকোনো সংখ্যায় ট্যাপ করো ·",
      featBadge: "ধাপ ১ সম্পূর্ণ · ধাপ ২ শুরু · ২০টি পার্ট লাইভ",
      featTitle: "সংখ্যারেখা ও ঋণাত্মক সংখ্যা (Number Line & Negatives)",
      featSub: "৪টি সম্পূর্ণ ইন্টার‍্যাক্টিভ HTML লেসন (মোট ৩৮টি অ্যানিমেটেড স্লাইড) এখনই ফোন, ট্যাব, ল্যাপটপ বা টিভিতে ফ্রি প্র্যাকটিস করা যাচ্ছে।",
      progLabel: "কোর্স অগ্রগতি",
      progUnit: "টি পার্ট লাইভ",
      openBtn: "লেসন খোলো",
      sylKicker: "সম্পূর্ণ কোর্স রোডম্যাপ",
      sylTitle: "৪টি ধাপ · ১৭টি টপিক · ৬৮টি সহজ পার্ট",
      sylLead: "কোনো টপিক তাড়াহুড়ো করে ছোট করা হয়নি — প্রতিটি টপিককে Part A (গল্প), Part B (লজিক), Part C (অনুশীলন) এবং Part D (গেম কুইজ) এই ৪টি ভাগে সাজানো হয়েছে।",
      fAll: "সব ধাপ",
      fLive: "লাইভ (২০)",
      searchPh: "টপিক খুঁজুন (BODMAS, x, সূত্র)...",
      expandAll: "সব খুলুন",
      collapseAll: "সব বন্ধ করুন",
      liveTag: "লাইভ",
      completeTag: "✓ সম্পূর্ণ",
      freeTag: "ফ্রি প্রিভিউ",
      priorityTag: "সবচেয়ে জরুরি",
      soonTag: "শীঘ্রই আসছে",
      slidesWord: "স্লাইড",
      openArrow: "খোলো",
      emptyText: "এই নামে কোনো টপিক পাওয়া যায়নি। অন্য শব্দ লিখে খুঁজুন বা 'সব ধাপ' নির্বাচন করুন।",
      methKicker: "A → B → C → D শেখার পদ্ধতি",
      methTitle: "কেন প্রতিটি টপিক ৪টি আলাদা পার্টে ভাগ করা হয়েছে",
      methLead: "বড় টপিক একসাথে দিলে ছোটদের বুঝতে অসুবিধা হয়। তাই ৪টি মজার ও সহজ ধাপে ভাগ করে শেখানো হয় যাতে প্রতিটি নিয়ম একদম গভীরভাবে মাথায় বসে যায়।",
      tipKicker: "বিশেষ ফোকাস নোট",
      tipTitle: "বীজগণিতের বেশিরভাগ ভুল যে দুটি জায়গায় হয়",
      tipBody: "দুর্বল ছাত্রছাত্রীদের ক্ষেত্রে ধাপ ১ (প্লাস-মাইনাসের নিয়ম) এবং ধাপ ৩ (সাইড চেঞ্জ)-এ সবচেয়ে বেশি সময় ও প্র্যাকটিস দেওয়া হয়, কারণ বীজগণিতের বেশিরভাগ ভুল এই দুটি জায়গাতেই হয়।",
      tip1: "ধাপ ১ · টপিক ২: প্লাস-মাইনাসের নিয়ম (+ / − / × / ÷)",
      tip2: "ধাপ ৩ · টপিক ২: সাইড চেঞ্জের নিয়ম (Transposition)",
      tip3: "কোনো স্টেপ জাম্প নয় — প্রতিটি লাইন পরিষ্কারভাবে বোঝানো",
      ctaTitle: "নিয়মিত গাইডেন্স ও অফলাইন/অনলাইন ব্যাচে যোগ দিতে চান?",
      ctaBody: "নৈহাটির ছোট ব্যাচে (সর্বোচ্চ ১০ জন ছাত্র) বা ঘরে বসে অনলাইনে শিখুন। সব ক্লাসের অধ্যায় ১ ফ্রি — অফলাইনের ফি-দেওয়া ছাত্ররা সব অনলাইন অধ্যায় একদম ফ্রি পান।",
      fee1: "ক্লাস ১–৭ (সব বোর্ড)",
      fee2: "ক্লাস ৮–১০ WBBSE",
      fee3: "ক্লাস ৮–১০ ICSE/CBSE",
      fee4: "অনলাইন অধ্যায় ২+ প্ল্যান",
      ctaNotes: "নোটস ও PYQ পোর্টাল",
      ctaWa: "হোয়াটসঅ্যাপ করুন"
    }
  };

  let state = {
    filter: "all",
    query: "",
    openChapters: { 1: true, 2: true, 3: false, 4: false },
    activeNum: -2,
    featuredTopicId: "ch2-t1"
  };

  function getLang() {
    if (window.TTL_I18N && typeof window.TTL_I18N.getLang === "function") {
      return window.TTL_I18N.getLang() === "bn" ? "bn" : "en";
    }
    return "en";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function countStats() {
    let topics = 0;
    let totalParts = 0;
    let liveParts = 0;
    let liveSlides = 0;
    SYLLABUS.forEach(function (ch) {
      topics += ch.topics.length;
      ch.topics.forEach(function (tp) {
        totalParts += 4;
        ["a", "b", "c", "d"].forEach(function (k) {
          if (tp.liveParts && tp.liveParts[k]) {
            liveParts += 1;
            liveSlides += tp.liveParts[k].slides || 0;
          }
        });
      });
    });
    return { chapters: SYLLABUS.length, topics, totalParts, liveParts, liveSlides };
  }

  function updateStaticCopy(lang) {
    const c = UI_COPY[lang] || UI_COPY.en;
    document.querySelectorAll("[data-alg-i18n]").forEach(function (el) {
      const k = el.getAttribute("data-alg-i18n");
      if (c[k]) el.textContent = c[k];
    });
    const searchEl = document.getElementById("alg-search");
    if (searchEl) searchEl.setAttribute("placeholder", c.searchPh);
  }

  function renderNumberLine(lang) {
    const track = document.getElementById("alg-nl-track");
    const valEl = document.getElementById("alg-lab-val");
    const meaningEl = document.getElementById("alg-lab-meaning");
    if (!track || !valEl || !meaningEl) return;

    const nums = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
    track.innerHTML = nums.map(function (n) {
      const isAct = n === state.activeNum;
      const cls = [
        "alg-nl-btn",
        n === 0 ? "is-zero" : n < 0 ? "is-neg" : "is-pos",
        isAct ? "is-active" : ""
      ].join(" ");
      const label = n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0";
      return '<button type="button" class="' + cls + '" data-nl-val="' + n + '" aria-pressed="' + isAct + '">' + label + "</button>";
    }).join("");

    const v = state.activeNum;
    valEl.className = "alg-lab-val " + (v < 0 ? "is-neg" : v === 0 ? "is-zero" : "");
    valEl.textContent = v > 0 ? "+" + v : v < 0 ? "−" + Math.abs(v) : "0";

    if (lang === "bn") {
      if (v < 0) {
        meaningEl.innerHTML = "<strong>ঋণাত্মক সংখ্যা (Negative)</strong>০ থেকে " + Math.abs(v) + " ঘর বামে · নিচে বা ধার";
      } else if (v === 0) {
        meaningEl.innerHTML = "<strong>শূন্য (সীমারেখা / Origin)</strong>ধনাত্মক ও ঋণাত্মক সংখ্যার ঠিক মাঝখানে";
      } else {
        meaningEl.innerHTML = "<strong>ধনাত্মক সংখ্যা (Positive)</strong>০ থেকে " + v + " ঘর ডানে · উপরে বা জমা";
      }
    } else {
      if (v < 0) {
        meaningEl.innerHTML = "<strong>Negative Number</strong>" + Math.abs(v) + " step" + (Math.abs(v) > 1 ? "s" : "") + " left of 0 · below / minus";
      } else if (v === 0) {
        meaningEl.innerHTML = "<strong>Zero (The Origin)</strong>Exact balance between − and +";
      } else {
        meaningEl.innerHTML = "<strong>Positive Number</strong>" + v + " step" + (v > 1 ? "s" : "") + " right of 0 · above / plus";
      }
    }

    const cmpEl = document.getElementById("alg-lab-cmp");
    if (cmpEl) {
      const fmt = function (n) { return n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0"; };
      if (v < 0) cmpEl.textContent = fmt(v) + " < 0";
      else if (v === 0) cmpEl.textContent = "−1 < 0 < +1";
      else cmpEl.textContent = fmt(v) + " > 0";
    }
  }

  function getLiveTopics() {
    const list = [];
    SYLLABUS.forEach(function (ch) {
      ch.topics.forEach(function (tp) {
        if (tp.liveParts && Object.keys(tp.liveParts).length > 0) list.push(tp);
      });
    });
    return list;
  }

  function renderFeaturedTopic(lang) {
    const mount = document.getElementById("alg-featured-parts");
    const tabsEl = document.getElementById("alg-feat-tabs");
    const titleEl = document.getElementById("alg-feat-title");
    const subEl = document.getElementById("alg-feat-sub");
    if (!mount) return;
    const c = UI_COPY[lang] || UI_COPY.en;
    const liveTopics = getLiveTopics();
    if (!liveTopics.length) return;

    let active = liveTopics.find(function (tp) { return tp.id === state.featuredTopicId; }) || liveTopics[liveTopics.length - 1];
    state.featuredTopicId = active.id;

    if (tabsEl) {
      tabsEl.innerHTML = liveTopics.map(function (tp) {
        const isAct = tp.id === active.id;
        const star = tp.priority ? " ★" : "";
        const shortEn = { "ch1-t1": "Number Line", "ch1-t2": "Sign Rules", "ch1-t3": "BODMAS", "ch1-t4": "Variables", "ch2-t1": "Expressions" }[tp.id] || tp.enTitle;
        const shortBn = { "ch1-t1": "সংখ্যারেখা", "ch1-t2": "প্লাস-মাইনাস", "ch1-t3": "BODMAS", "ch1-t4": "চলরাশি", "ch2-t1": "রাশিমালা" }[tp.id] || tp.bnTitle;
        const lbl = lang === "bn" ? tp.tNum + " " + shortBn + star : tp.tNum + " " + shortEn + star;
        return '<button type="button" class="alg-feat-tab' + (isAct ? " is-active" : "") + '" data-feat-topic="' + esc(tp.id) + '" aria-pressed="' + isAct + '">' + esc(lbl) + "</button>";
      }).join("");
    }

    const slideSum = ["a", "b", "c", "d"].reduce(function (s, k) {
      return s + ((active.liveParts[k] && active.liveParts[k].slides) || 0);
    }, 0);

    if (titleEl) {
      titleEl.textContent = lang === "bn"
        ? active.tNum + " · " + active.bnTitle + (active.priority ? " (সবচেয়ে জরুরি)" : "")
        : active.bnTitle + " (" + active.enTitle + ")";
    }
    if (subEl) {
      subEl.textContent = lang === "bn"
        ? "এই টপিকের ৪টি সম্পূর্ণ ইন্টার‍্যাক্টিভ HTML লেসন (মোট " + slideSum + "টি অ্যানিমেটেড স্লাইড) এখনই ফোন, ট্যাব, ল্যাপটপ বা টিভিতে ফ্রি প্র্যাকটিস করা যাচ্ছে।"
        : "All 4 interactive HTML lessons (" + slideSum + " animated slides in this topic) are live and free to practice right now on phone, tablet, laptop, or TV.";
    }

    mount.innerHTML = ["a", "b", "c", "d"].map(function (k) {
      const p = active.liveParts[k];
      if (!p) return "";
      return (
        '<a class="alg-launch-tile is-' + k + '" href="' + esc(p.url) + '">' +
          '<div>' +
            '<div class="alg-launch-top">' +
              '<span class="alg-part-badge">' + PART_META[k].code + "</span>" +
              '<span class="alg-launch-slides">' + p.slides + " " + esc(c.slidesWord) + "</span>" +
            "</div>" +
            '<h3 style="margin-top:10px;">' + esc(lang === "bn" ? p.titleBn : p.titleEn) + "</h3>" +
            '<p style="margin-top:5px;">' + esc(lang === "bn" ? p.subBn : p.subEn) + "</p>" +
          "</div>" +
          '<span class="alg-launch-meta">' + esc(c.openBtn) + ' <i class="fa-solid fa-arrow-right"></i></span>' +
        "</a>"
      );
    }).join("");
  }

  function renderMethodCards(lang) {
    const mount = document.getElementById("alg-method-grid");
    if (!mount) return;
    mount.innerHTML = ["a", "b", "c", "d"].map(function (k) {
      const m = PART_META[k];
      return (
        '<article class="alg-method-card">' +
          '<span class="alg-method-letter">' + k.toUpperCase() + "</span>" +
          "<h3>" + esc(lang === "bn" ? m.bn : m.en) + "</h3>" +
          "<p>" + esc(lang === "bn" ? m.descBn : m.descEn) + "</p>" +
        "</article>"
      );
    }).join("");
  }

  function topicMatchesQuery(tp, q) {
    if (!q) return true;
    const hay = [tp.tNum, tp.bnTitle, tp.enTitle, tp.bnDesc, tp.enDesc].join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderSyllabus(lang) {
    const mount = document.getElementById("alg-chapters");
    if (!mount) return;
    const c = UI_COPY[lang] || UI_COPY.en;
    const q = state.query.trim().toLowerCase();
    const stats = countStats();

    const progCount = document.getElementById("alg-prog-count");
    const progFill = document.getElementById("alg-prog-fill");
    if (progCount) progCount.textContent = stats.liveParts + " / " + stats.totalParts + " " + c.progUnit;
    if (progFill) progFill.style.width = ((stats.liveParts / stats.totalParts) * 100).toFixed(2) + "%";
    const slidesMetric = document.getElementById("alg-live-slides-count");
    if (slidesMetric) slidesMetric.textContent = String(stats.liveSlides);

    const html = SYLLABUS.map(function (ch) {
      if (state.filter.startsWith("ch") && state.filter !== "ch" + ch.num) return "";

      const filteredTopics = ch.topics.filter(function (tp) {
        const hasLive = Object.keys(tp.liveParts || {}).length > 0;
        if (state.filter === "live" && !hasLive) return false;
        return topicMatchesQuery(tp, q);
      });

      if (!filteredTopics.length) return "";

      const chLive = ch.topics.reduce(function (acc, tp) {
        return acc + Object.keys(tp.liveParts || {}).length;
      }, 0);
      const chTotal = ch.topics.length * 4;
      const isOpen = q || state.filter === "live" || state.filter === "ch" + ch.num || Boolean(state.openChapters[ch.num]);

      const topicsHtml = filteredTopics.map(function (tp) {
        const hasLive = Object.keys(tp.liveParts || {}).length > 0;
        const badges = [];
        if (hasLive) badges.push('<span class="alg-tag alg-tag-live"><i class="fa-solid fa-circle-play"></i> ' + esc(c.freeTag) + "</span>");
        if (tp.priority) badges.push('<span class="alg-tag alg-tag-priority"><i class="fa-solid fa-star"></i> ' + esc(c.priorityTag) + "</span>");

        const partsHtml = ["a", "b", "c", "d"].map(function (k) {
          const live = tp.liveParts && tp.liveParts[k];
          const meta = PART_META[k];
          if (live) {
            return (
              '<a class="alg-part is-live" href="' + esc(live.url) + '">' +
                '<div class="alg-part-top">' +
                  '<span class="alg-part-code">' + meta.code + "</span>" +
                  '<span class="alg-part-status">● ' + esc(c.liveTag) + "</span>" +
                "</div>" +
                '<span class="alg-part-name">' + esc(lang === "bn" ? meta.bn : meta.en) + "</span>" +
                '<span class="alg-part-foot"><span>' + live.slides + " " + esc(c.slidesWord) + "</span><span>" + esc(c.openArrow) + " →</span></span>" +
              "</a>"
            );
          }
          return (
            '<div class="alg-part" aria-disabled="true">' +
              '<div class="alg-part-top">' +
                '<span class="alg-part-code">' + meta.code + "</span>" +
                '<span class="alg-part-status">' + esc(c.soonTag) + "</span>" +
              "</div>" +
              '<span class="alg-part-name">' + esc(lang === "bn" ? meta.bn : meta.en) + "</span>" +
            "</div>"
          );
        }).join("");

        return (
          '<article class="alg-topic' + (hasLive ? " is-live" : "") + '">' +
            '<div class="alg-topic-head">' +
              '<div class="alg-topic-title-wrap">' +
                '<span class="alg-topic-num">' + esc(tp.tNum) + "</span>" +
                "<div>" +
                  '<h4 class="alg-topic-title">' + esc(lang === "bn" ? tp.bnTitle : tp.bnTitle + " · " + tp.enTitle) + "</h4>" +
                  '<p class="alg-topic-desc">' + esc(lang === "bn" ? tp.bnDesc : tp.enDesc + " — " + tp.bnDesc) + "</p>" +
                "</div>" +
              "</div>" +
              (badges.length ? '<div class="alg-topic-badges">' + badges.join("") + "</div>" : "") +
            "</div>" +
            '<div class="alg-parts-grid">' + partsHtml + "</div>" +
          "</article>"
        );
      }).join("");

      return (
        '<section class="alg-chapter' + (isOpen ? " is-open" : "") + '" data-ch="' + ch.num + '">' +
          '<button type="button" class="alg-ch-head" data-toggle-ch="' + ch.num + '" aria-expanded="' + isOpen + '">' +
            '<div class="alg-ch-left">' +
              '<span class="alg-ch-num"><small>CH</small><b>0' + ch.num + "</b></span>" +
              '<div class="alg-ch-info">' +
                '<div class="alg-ch-title-row">' +
                  '<h3 class="alg-ch-title">' + esc(lang === "bn" ? ch.bnTitle : ch.bnTitle) + "</h3>" +
                  (chLive === chTotal && chTotal > 0 ? '<span class="alg-tag alg-tag-complete">' + esc(c.completeTag) + " (" + chLive + "/" + chTotal + ")</span>" : chLive > 0 ? '<span class="alg-tag alg-tag-live">' + chLive + " " + esc(c.liveTag) + "</span>" : "") +
                  '<span class="alg-tag alg-tag-level">' + esc(lang === "bn" ? ch.levelBn : ch.levelEn) + "</span>" +
                "</div>" +
                '<p class="alg-ch-sub">' + esc(lang === "bn" ? ch.subBn : ch.enTitle + " · " + ch.subEn) + "</p>" +
              "</div>" +
            "</div>" +
            '<div class="alg-ch-right">' +
              '<div class="alg-ch-stat"><strong>' + ch.topics.length + " Topics</strong>" + chLive + " / " + chTotal + " Parts Live</div>" +
              '<span class="alg-chevron"><i class="fa-solid fa-chevron-down"></i></span>' +
            "</div>" +
          "</button>" +
          '<div class="alg-ch-body">' + topicsHtml + "</div>" +
        "</section>"
      );
    }).filter(Boolean).join("");

    mount.innerHTML = html || '<div class="alg-empty"><i class="fa-solid fa-magnifying-glass" style="font-size:20px;margin-bottom:8px;color:#0e6f4f;"></i><p style="margin:0;">' + esc(c.emptyText) + "</p></div>";
  }

  function renderAll() {
    const lang = getLang();
    updateStaticCopy(lang);
    renderNumberLine(lang);
    renderFeaturedTopic(lang);
    renderMethodCards(lang);
    renderSyllabus(lang);
  }

  function wireEvents() {
    document.addEventListener("click", function (ev) {
      const ftBtn = ev.target.closest("[data-feat-topic]");
      if (ftBtn) {
        state.featuredTopicId = ftBtn.getAttribute("data-feat-topic");
        renderFeaturedTopic(getLang());
        return;
      }

      const nlBtn = ev.target.closest("[data-nl-val]");
      if (nlBtn) {
        state.activeNum = Number(nlBtn.getAttribute("data-nl-val"));
        renderNumberLine(getLang());
        return;
      }

      const chBtn = ev.target.closest("[data-toggle-ch]");
      if (chBtn) {
        const num = Number(chBtn.getAttribute("data-toggle-ch"));
        state.openChapters[num] = !state.openChapters[num];
        renderSyllabus(getLang());
        return;
      }

      const fBtn = ev.target.closest("[data-alg-filter]");
      if (fBtn) {
        state.filter = fBtn.getAttribute("data-alg-filter") || "all";
        document.querySelectorAll("[data-alg-filter]").forEach(function (b) {
          b.classList.toggle("is-active", b === fBtn);
        });
        renderSyllabus(getLang());
        return;
      }

      if (ev.target.closest("#alg-expand-all")) {
        [1, 2, 3, 4].forEach(function (n) { state.openChapters[n] = true; });
        renderSyllabus(getLang());
        return;
      }

      if (ev.target.closest("#alg-collapse-all")) {
        [1, 2, 3, 4].forEach(function (n) { state.openChapters[n] = false; });
        renderSyllabus(getLang());
      }
    });

    const searchEl = document.getElementById("alg-search");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        state.query = searchEl.value || "";
        renderSyllabus(getLang());
      });
    }

    window.addEventListener("ttl:langchange", renderAll);
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderAll();
    wireEvents();
  });
})();
