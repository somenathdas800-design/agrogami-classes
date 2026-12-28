/* ==========================================================================
   Time Tale Learning × Agragami Classes — Bilingual EN / বাংলা Engine
   Lightweight, persistent (localStorage) translation helper for all pages.
   Uses exact preserved fees, address, links, and brand names.
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "ttl_lang_v1";

  const DICT = {
    en: {
      // Navigation & Chrome
      "nav.home": "Home",
      "nav.batches": "Batches",
      "nav.notes": "Notes & PYQ",
      "nav.fees": "Fees",
      "nav.location": "Location",
      "nav.app": "App",
      "nav.login": "Login",
      "nav.signup": "Sign Up",
      "nav.downloadApp": "Download App",
      "nav.bookDemo": "Book Free Demo",
      "auth.title": "Student & Teacher Portal",
      "auth.sub": "Sign in or create a free account to access your notes & chapters.",
      "auth.emailLabel": "Email *",
      "auth.passLabel": "Password *",
      "auth.passMinLabel": "Password (min 6 chars) *",
      "auth.nameLabel": "Full Name *",
      "auth.loginBtn": "Sign In",
      "auth.signupBtn": "Create Free Account",
      "auth.logoutBtn": "Log Out",
      "auth.signedInNote": "Signed in — unlocked notes refresh automatically.",
      "hero.haveAccount": "Explore before you enroll:",
      "hero.createAcc": "Create Student Account",

      // Hero
      "hero.pill": "Time Tale Learning × Agragami Classes",
      "hero.titleMain": "Where clarity replaces",
      "hero.titleAccent": "exam anxiety.",
      "hero.sub": "A complete learning ecosystem for Class 1–10 (WBBSE · CBSE · ICSE). Join our focused Naihati classroom or structured online program — with every visual lesson, chapter note, PYQ, and test report inside one Student Portal.",
      "hero.ctaOffline": "Begin Admission",
      "hero.ctaPortal": "Student Portal",
      "hero.ctaFree": "Preview Chapter 1 Free",
      "hero.trust1": "10–15 students per batch",
      "hero.trust2": "Weekly assessment & feedback",
      "hero.trust3": "Unified online portal",
      "door.off.t": "Offline Classroom · Naihati",
      "door.off.s": "Focused in-person mentoring · ₹800–₹1,500/mo",
      "door.off.cta": "Enroll",
      "door.on.t": "Online Program · All WB",
      "door.on.s": "Ch 1 complimentary · Ch 2+ at ₹49/mo",
      "door.on.cta": "Explore",
      "door.pt.t": "Student & Faculty Portal",
      "door.pt.s": "Access notes, PYQs, assessments & dashboard",
      "door.pt.cta": "Sign In",

      // Band 2: How It Works
      "steps.kicker": "How It Works",
      "steps.title": "Start learning in 3 simple steps",
      "steps.sub": "Try a real lesson first. Join a batch only when you and your parents feel confident.",
      "steps.getApp": "Get the App",
      "steps.s1.title": "Read Chapter 1 Free",
      "steps.s1.desc": "Open Class 10 notes, previous year questions, and visual lessons for your board right away — no payment needed.",
      "steps.s1.cta": "Open Free Notes",
      "steps.s2.title": "Attend a Free Demo Class",
      "steps.s2.desc": "Sit inside our Naihati projector batch or join an online preview session to see how tough topics become easy.",
      "steps.s2.cta": "Book Demo Seat",
      "steps.s3.title": "Join & Improve Every Month",
      "steps.s3.desc": "Weekly tests, personal doubt solving, and clear monthly progress updates for parents keep every student ahead.",
      "steps.s3.cta": "Read Parent Reviews",

      // Band 3: Our Courses
      "courses.kicker": "Our Courses",
      "courses.title": "Courses for Class 1 to 10",
      "courses.sub": "Structured coaching for WBBSE, CBSE & ICSE — clear concepts, regular practice, and fixed monthly fees.",
      "courses.viewAll": "View Batch Timings",
      "courses.c1.badge": "Foundation",
      "courses.c1.title": "Class 1–7",
      "courses.c1.meta": "WBBSE · CBSE · ICSE",
      "courses.c1.price": "₹800/mo",
      "courses.c1.desc": "Strong basics in Math & Science with activity-based visuals, neat copy checking, and caring guidance.",
      "courses.c2.badge": "Popular",
      "courses.c2.title": "Class 8–10 (WBBSE)",
      "courses.c2.meta": "Math · Physical Sci · Life Sci",
      "courses.c2.price": "₹1,000/mo",
      "courses.c2.desc": "Madhyamik-focused visual classes, chapter-wise Important Notes, PYQs (2015–2026), and mock tests.",
      "courses.c3.badge": "ICSE · CBSE",
      "courses.c3.title": "Class 8–10 (ICSE/CBSE)",
      "courses.c3.meta": "Math · Physics · Chem · Bio",
      "courses.c3.price": "₹1,500/mo",
      "courses.c3.desc": "Concept-deep numericals, diagram clarity, NCERT & ICSE pattern practice, and personal doubt solving.",
      "courses.c4.badge": "Study From Home",
      "courses.c4.title": "Online Visual Plan",
      "courses.c4.meta": "All Classes · Mobile Friendly",
      "courses.c4.price": "₹49/mo",
      "courses.c4.desc": "Chapter 1 free for every class. Unlock Chapters 2+ notes & slides at ₹49/mo — free for fee-paid offline students.",
      "courses.cta": "Join Course",
      "courses.ctaFree": "Try Ch 1 Free",
      "courses.perMo": "/mo",
      "courses.statBatch": "students/batch",
      "courses.statTest": "chapter tests",
      "courses.statNotes": "online notes if paid",
      "rib.1t": "Class 1–10",
      "rib.1s": "WBBSE · CBSE · ICSE",
      "rib.2t": "10–15 / Batch",
      "rib.2s": "Small Naihati classroom",
      "rib.3t": "Weekly Tests",
      "rib.3s": "Monthly parent reports",
      "rib.4t": "Ch 1 Free",
      "rib.4s": "Offline paid = all free",

      // Band 4: Class Exams & Monthly Reports
      "exams.kicker": "Tests & Progress Tracking",
      "exams.title": "Regular exams that build real confidence",
      "exams.sub": "We don’t wait until finals. Students practice under real exam timing every single week and parents receive clear monthly reports.",
      "exams.cta": "Book Free Demo",
      "exams.ctaReviews": "See Parent Reviews",
      "exams.p1.title": "Weekly Class Tests",
      "exams.p1.desc": "Short chapter tests right after every topic is completed.",
      "exams.p2.title": "Monthly Full Exams",
      "exams.p2.desc": "Board-pattern question papers with step-by-step marking.",
      "exams.p3.title": "PYQ Practice (2015–2026)",
      "exams.p3.desc": "10+ years of Madhyamik & board questions solved clearly.",
      "exams.p4.title": "Parent Progress Report",
      "exams.p4.desc": "Honest monthly scores, weak-area tips & attendance updates.",

      // Band 5: Choose Batch Funnel
      "funnel.kicker": "Admissions Open · 2026",
      "funnel.title": "Choose the right batch for you",
      "funnel.sub": "Transparent monthly fees with zero hidden charges. Fee-paid offline students receive all online chapters free.",
      "funnel.compare": "Compare All Fees",
      "funnel.off.badge": "Naihati Classroom",
      "funnel.off.title": "Offline Batches",
      "funnel.off.sub": "Small projector-based classroom at City Plaza, B Block T3, Naihati.",
      "funnel.off.f1": "Class 1–7",
      "funnel.off.f2": "WBBSE 8–10",
      "funnel.off.f3": "ICSE / CBSE",
      "funnel.off.b1": "Only 10–15 students per batch for personal attention",
      "funnel.off.b2": "3D visual projector teaching for Math & Science",
      "funnel.off.b3": "Weekly tests, homework checks & monthly parent updates",
      "funnel.off.b4": "Every online chapter & note is FREE while fee is paid",
      "funnel.off.cta1": "Book Free Offline Seat",
      "funnel.off.cta2": "See Timings",
      "funnel.on.badge": "Anywhere in West Bengal",
      "funnel.on.title": "Online Learning",
      "funnel.on.sub": "Study visual lessons, notes & board PYQs right from your phone.",
      "funnel.on.f1": "Chapter 1 (All Classes)",
      "funnel.on.f1v": "₹0 Free",
      "funnel.on.f2": "Chapters 2+ Access",
      "funnel.on.b1": "Start immediately with Chapter 1 free — no login required",
      "funnel.on.b2": "Important Notes & Previous Year Questions (2015–2026)",
      "funnel.on.b3": "Interactive visual lessons built for fast exam revision",
      "funnel.on.b4": "Install as a lightweight app on Android & iPhone",
      "funnel.on.cta1": "Open Free Chapter 1",
      "funnel.on.cta2": "Join Online (₹49/mo)",
      "funnel.chip.notes": "Important Notes & PYQ",
      "funnel.chip.fees": "Fixed Fee Chart",
      "funnel.chip.reviews": "Parent Reviews",
      "funnel.chip.contact": "Contact & Help",
      "funnel.chip.app": "Official App",

      // Band 6: Mobile App Showcase
      "app.kicker": "Official Mobile App",
      "app.title": "Carry your classroom in your pocket",
      "app.sub": "Install the Time Tale Learning app on Android or iPhone for instant access to notes, exam updates, batch notices & visual lessons — super light and fast.",
      "app.b1": "Free Chapter 1 Notes",
      "app.b2": "Board PYQ PDFs",
      "app.b3": "Exam & Class Notices",
      "app.b4": "Android & iPhone Ready",
      "app.ctaInstall": "Download App Now",
      "app.ctaOpen": "Open Web Portal",

      // Band 7: Classroom Reel
      "reel.kicker": "Inside Our Classroom",
      "reel.title": "Real batches. Real students. Naihati.",
      "reel.cta": "View Full Gallery",

      // Band 8: Location
      "loc.kicker": "Visit Our Center",
      "loc.title": "Find Us in Naihati",
      "loc.openMap": "Open Google Map",
      "loc.share": "Share Location",
      "loc.copy": "Copy Address",
      "loc.directions": "Directions",

      // Band 9: Final CTA
      "cta.kicker": "Limited Seats per Batch",
      "cta.title": "Build a foundation that lasts beyond one exam.",
      "cta.sub": "Speak with our academic team about batch schedules, curriculum, or fees — or reserve a complimentary demo class.",
      "cta.btn": "Reserve Demo Class",
      "cta.wa": "WhatsApp +91 86200 83601",

      // Modal & Footer
      "modal.leadTitle": "Book a Free Demo Class",
      "modal.leadSub": "Fill this quick form — we’ll confirm your Offline or Online demo slot on WhatsApp.",
      "modal.appTitle": "Download Time Tale Learning App",
      "modal.appSub": "Install on Android or iPhone for instant access to notes, PYQs & notices.",
      "modal.modeLabel": "Choose Learning Mode",
      "modal.modeOff": "Offline (Naihati)",
      "modal.modeOn": "Online Class",
      "modal.nameLabel": "Student Name *",
      "modal.phoneLabel": "Phone / WhatsApp *",
      "modal.classLabel": "Class *",
      "modal.boardLabel": "Board *",
      "modal.guardianLabel": "Parent Name (optional)",
      "modal.submit": "Submit Free Demo Request",
      "footer.desc": "Time Tale Learning × Agragami Classes — concept-first Math & Science academy and unified Student Portal for Class 1–10 (WBBSE · CBSE · ICSE), Naihati.",
      "footer.pages": "Pages",
      "footer.connect": "Connect",
      "footer.policies": "Policies & Portal"
    },
    bn: {
      // Navigation & Chrome
      "nav.home": "হোম",
      "nav.batches": "ব্যাচ",
      "nav.notes": "নোটস ও PYQ",
      "nav.fees": "ফি",
      "nav.location": "লোকেশন",
      "nav.app": "অ্যাপ",
      "nav.login": "লগইন",
      "nav.signup": "সাইন আপ",
      "nav.downloadApp": "অ্যাপ ডাউনলোড",
      "nav.bookDemo": "ফ্রি ডেমো বুক",
      "auth.title": "ছাত্র ও শিক্ষক পোর্টাল",
      "auth.sub": "নোটস ও অধ্যায় আনলক করতে লগইন করুন বা নতুন অ্যাকাউন্ট খুলুন।",
      "auth.emailLabel": "ইমেইল *",
      "auth.passLabel": "পাসওয়ার্ড *",
      "auth.passMinLabel": "পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *",
      "auth.nameLabel": "পুরো নাম *",
      "auth.loginBtn": "লগইন করুন",
      "auth.signupBtn": "ফ্রি অ্যাকাউন্ট খুলুন",
      "auth.logoutBtn": "লগ আউট",
      "auth.signedInNote": "লগইন সফল — আনলক করা নোটস এখনই দেখতে পারবেন।",
      "hero.haveAccount": "সিদ্ধান্ত নেওয়ার আগেই দেখুন:",
      "hero.createAcc": "অ্যাকাউন্ট খুলুন",

      // Hero
      "hero.pill": "টাইম টেল লার্নিং × অগ্রগামী ক্লাসেস",
      "hero.titleMain": "মুখস্থের ভয় নয়,",
      "hero.titleAccent": "বোঝার আত্মবিশ্বাস।",
      "hero.sub": "ক্লাস ১–১০ (WBBSE · CBSE · ICSE)-এর জন্য একটি পূর্ণাঙ্গ শিক্ষা প্ল্যাটফর্ম। নৈহাটির সীমিত আসনের অফলাইন ক্লাসরুম অথবা ঘরে বসে অনলাইন প্রোগ্রামে যুক্ত হোন — ভিজ্যুয়াল পাঠ, নোটস, PYQ এবং পরীক্ষার অগ্রগতি এক পোর্টালেই।",
      "hero.ctaOffline": "ভর্তি শুরু করুন",
      "hero.ctaPortal": "স্টুডেন্ট পোর্টাল",
      "hero.ctaFree": "অধ্যায় ১ ফ্রি দেখুন",
      "hero.trust1": "প্রতি ব্যাচে মাত্র ১০–১৫ জন",
      "hero.trust2": "সাপ্তাহিক মূল্যায়ন ও রিপোর্ট",
      "hero.trust3": "একীভূত অনলাইন পোর্টাল",
      "door.off.t": "অফলাইন ক্লাসরুম · নৈহাটি",
      "door.off.s": "ব্যক্তিগত মেন্টরিং ও গাইডেন্স · ₹৮০০–₹১,৫০০/মাস",
      "door.off.cta": "ভর্তি",
      "door.on.t": "অনলাইন প্রোগ্রাম · সমগ্র পশ্চিমবঙ্গ",
      "door.on.s": "অধ্যায় ১ ফ্রি · অধ্যায় ২+ মাত্র ₹৪৯/মাস",
      "door.on.cta": "দেখুন",
      "door.pt.t": "ছাত্র ও শিক্ষক পোর্টাল",
      "door.pt.s": "নোটস, PYQ, মূল্যায়ন ও ড্যাশবোর্ড",
      "door.pt.cta": "লগইন",

      // Band 2: How It Works
      "steps.kicker": "কীভাবে শুরু করবেন",
      "steps.title": "মাত্র ৩টি সহজ ধাপে শুরু করুন",
      "steps.sub": "আগে আমাদের আসল ক্লাস ও নোটস দেখুন — ভালো লাগলেই তবেই ব্যাচে ভর্তি হোন।",
      "steps.getApp": "অ্যাপ নিন",
      "steps.s1.title": "অধ্যায় ১ ফ্রি পড়ুন",
      "steps.s1.desc": "কোনো টাকা ছাড়াই এখনই গুরুত্বপূর্ণ নোটস, আগের বছরের প্রশ্ন (PYQ) এবং ভিজ্যুয়াল ক্লাস খুলে দেখুন।",
      "steps.s1.cta": "ফ্রি নোটস খুলুন",
      "steps.s2.title": "ফ্রি ডেমো ক্লাস করুন",
      "steps.s2.desc": "নৈহাটির প্রজেক্টর ক্লাসরুমে বসে বা অনলাইনে একটি ডেমো ক্লাস করে বুঝুন কঠিন বিষয় কীভাবে সহজ হয়।",
      "steps.s2.cta": "ডেমো সিট বুক করুন",
      "steps.s3.title": "ভর্তি হয়ে প্রতি মাসে উন্নতি করুন",
      "steps.s3.desc": "সাপ্তাহিক টেস্ট, ব্যক্তিগত ডাউট সলভিং এবং অভিভাবকদের জন্য মাসিক প্রগ্রেস রিপোর্ট।",
      "steps.s3.cta": "অভিভাবকদের মতামত",

      // Band 3: Our Courses
      "courses.kicker": "আমাদের কোর্সসমূহ",
      "courses.title": "ক্লাস ১ থেকে ১০-এর কোর্স",
      "courses.sub": "WBBSE, CBSE ও ICSE বোর্ডের জন্য সাজানো কোচিং — সহজ ব্যাখ্যা, নিয়মিত অনুশীলন এবং নির্দিষ্ট মাসিক ফি।",
      "courses.viewAll": "ব্যাচ টাইমিং দেখুন",
      "courses.c1.badge": "ফাউন্ডেশন",
      "courses.c1.title": "ক্লাস ১–৭",
      "courses.c1.meta": "WBBSE · CBSE · ICSE",
      "courses.c1.price": "₹৮০০/মাস",
      "courses.c1.desc": "ছবি ও ভিজ্যুয়ালের সাহায্যে গণিত ও বিজ্ঞানের মজবুত ভিত, খাতা চেকিং এবং যত্নশীল গাইডেন্স।",
      "courses.c2.badge": "জনপ্রিয়",
      "courses.c2.title": "ক্লাস ৮–১০ (WBBSE)",
      "courses.c2.meta": "গণিত · ভৌতবিজ্ঞান · জীবনবিজ্ঞান",
      "courses.c2.price": "₹১,০০০/মাস",
      "courses.c2.desc": "মাধ্যমিক-কেন্দ্রিক ভিজ্যুয়াল ক্লাস, অধ্যায়ভিত্তিক নোটস, PYQ (২০১৫–২০২৬) এবং নিয়মিত মক টেস্ট।",
      "courses.c3.badge": "ICSE · CBSE",
      "courses.c3.title": "ক্লাস ৮–১০ (ICSE/CBSE)",
      "courses.c3.meta": "Math · Physics · Chem · Bio",
      "courses.c3.price": "₹১,৫০০/মাস",
      "courses.c3.desc": "গভীর কনসেপ্ট, নিউমেরিক্যাল, ডায়াগ্রাম অনুশীলন, NCERT ও ICSE প্যাটার্ন প্র্যাকটিস।",
      "courses.c4.badge": "ঘরে বসেই পড়াশোনা",
      "courses.c4.title": "অনলাইন ভিজ্যুয়াল প্ল্যান",
      "courses.c4.meta": "সব ক্লাস · মোবাইল ফ্রেন্ডলি",
      "courses.c4.price": "₹৪৯/মাস",
      "courses.c4.desc": "সব ক্লাসের অধ্যায় ১ ফ্রি। অধ্যায় ২+ নোটস ₹৪৯/মাস — অফলাইন ছাত্রদের জন্য ফি পেইড থাকলে ফ্রি।",
      "courses.cta": "কোর্সে ভর্তি হোন",
      "courses.ctaFree": "অধ্যায় ১ ফ্রি",
      "courses.perMo": "/মাস",
      "courses.statBatch": "ছাত্র/ব্যাচ",
      "courses.statTest": "অধ্যায় টেস্ট",
      "courses.statNotes": "অনলাইন নোটস ফ্রি",
      "rib.1t": "ক্লাস ১–১০",
      "rib.1s": "WBBSE · CBSE · ICSE",
      "rib.2t": "১০–১৫ / ব্যাচ",
      "rib.2s": "নৈহাটির ছোট ক্লাসরুম",
      "rib.3t": "সাপ্তাহিক টেস্ট",
      "rib.3s": "মাসিক অভিভাবক রিপোর্ট",
      "rib.4t": "অধ্যায় ১ ফ্রি",
      "rib.4s": "অফলাইন পেইড = সব ফ্রি",

      // Band 4: Class Exams & Monthly Reports
      "exams.kicker": "ক্লাস টেস্ট ও মাসিক পরীক্ষা",
      "exams.title": "নিয়মিত পরীক্ষায় আসল আত্মবিশ্বাস",
      "exams.sub": "ফাইনাল পরীক্ষার জন্য অপেক্ষা নয় — প্রতি সপ্তাহে ক্লাসে ছোট টেস্ট ও প্রতি মাসে পূর্ণাঙ্গ পরীক্ষা নিয়ে অভিভাবকদের রিপোর্ট জানানো হয়।",
      "exams.cta": "ফ্রি ডেমো বুক করুন",
      "exams.ctaReviews": "অভিভাবকদের রিভিউ",
      "exams.p1.title": "সাপ্তাহিক ক্লাস টেস্ট",
      "exams.p1.desc": "প্রতিটি অধ্যায় শেষ হওয়ার পরপরই ছোট পরীক্ষা।",
      "exams.p2.title": "মাসিক পূর্ণাঙ্গ পরীক্ষা",
      "exams.p2.desc": "বোর্ড প্যাটার্ন প্রশ্ন ও ধাপে ধাপে নম্বর মূল্যায়ন।",
      "exams.p3.title": "PYQ অনুশীলন (২০১৫–২০২৬)",
      "exams.p3.desc": "মাধ্যমিক ও বোর্ডের ১০+ বছরের প্রশ্ন সহজ সমাধানে।",
      "exams.p4.title": "অভিভাবক প্রগ্রেস রিপোর্ট",
      "exams.p4.desc": "প্রতি মাসে নম্বর, দুর্বল জায়গা ও উপস্থিতির রিপোর্ট।",

      // Band 5: Choose Batch Funnel
      "funnel.kicker": "ভর্তি চলছে · ২০২৬",
      "funnel.title": "আপনার জন্য সঠিক ব্যাচ বেছে নিন",
      "funnel.sub": "স্বচ্ছ মাসিক ফি — কোনো অতিরিক্ত চার্জ নেই। অফলাইন ফি পেইড থাকলে সব অনলাইন অধ্যায় সম্পূর্ণ ফ্রি।",
      "funnel.compare": "সব ফি তুলনা করুন",
      "funnel.off.badge": "নৈহাটি ক্লাসরুম",
      "funnel.off.title": "অফলাইন ব্যাচ",
      "funnel.off.sub": "সিটি প্লাজা, B Block T3, নৈহাটিতে ছোট প্রজেক্টর ক্লাসরুম।",
      "funnel.off.f1": "ক্লাস ১–৭",
      "funnel.off.f2": "WBBSE ৮–১০",
      "funnel.off.f3": "ICSE / CBSE",
      "funnel.off.b1": "ব্যক্তিগত যত্নের জন্য প্রতি ব্যাচে মাত্র ১০–১৫ জন ছাত্র",
      "funnel.off.b2": "গণিত ও বিজ্ঞানের জন্য 3D ভিজ্যুয়াল প্রজেক্টর ক্লাস",
      "funnel.off.b3": "সাপ্তাহিক টেস্ট, হোমওয়ার্ক চেক ও মাসিক অভিভাবক রিপোর্ট",
      "funnel.off.b4": "ফি পেইড থাকলে সব অনলাইন অধ্যায় ও নোটস সম্পূর্ণ ফ্রি",
      "funnel.off.cta1": "ফ্রি অফলাইন সিট বুক করুন",
      "funnel.off.cta2": "সময়সূচি দেখুন",
      "funnel.on.badge": "সমগ্র পশ্চিমবঙ্গ",
      "funnel.on.title": "অনলাইন লার্নিং",
      "funnel.on.sub": "নিজের ফোন থেকেই ভিজ্যুয়াল ক্লাস, নোটস ও PYQ পড়ুন।",
      "funnel.on.f1": "অধ্যায় ১ (সব ক্লাস)",
      "funnel.on.f1v": "₹০ ফ্রি",
      "funnel.on.f2": "অধ্যায় ২+ অ্যাক্সেস",
      "funnel.on.b1": "লগইন ছাড়াই এখনই অধ্যায় ১ ফ্রি শুরু করুন",
      "funnel.on.b2": "গুরুত্বপূর্ণ নোটস ও বিগত বছরের প্রশ্ন (২০১৫–২০২৬)",
      "funnel.on.b3": "দ্রুত রিভিশনের জন্য সহজ ভিজ্যুয়াল পাঠ",
      "funnel.on.b4": "Android ও iPhone-এ হালকা অ্যাপ হিসেবে ইনস্টল করুন",
      "funnel.on.cta1": "অধ্যায় ১ ফ্রি খুলুন",
      "funnel.on.cta2": "অনলাইনে যোগ দিন (₹৪৯/মাস)",
      "funnel.chip.notes": "গুরুত্বপূর্ণ নোটস ও PYQ",
      "funnel.chip.fees": "ফিক্সড ফি চার্ট",
      "funnel.chip.reviews": "অভিভাবকদের রিভিউ",
      "funnel.chip.contact": "যোগাযোগ ও সাহায্য",
      "funnel.chip.app": "অফিশিয়াল অ্যাপ",

      // Band 6: Mobile App Showcase
      "app.kicker": "অফিশিয়াল মোবাইল অ্যাপ",
      "app.title": "ক্লাসরুম এখন আপনার ফোনেই",
      "app.sub": "Android বা iPhone-এ Time Tale Learning অ্যাপ ইনস্টল করে নোটস, পরীক্ষার আপডেট, ব্যাচ নোটিশ ও ভিজ্যুয়াল ক্লাস এক ট্যাপেই পান।",
      "app.b1": "ফ্রি অধ্যায় ১ নোটস",
      "app.b2": "বোর্ড PYQ PDF",
      "app.b3": "পরীক্ষা ও ক্লাস নোটিশ",
      "app.b4": "Android ও iPhone রেডি",
      "app.ctaInstall": "এখনই অ্যাপ ডাউনলোড করুন",
      "app.ctaOpen": "ওয়েব পোর্টাল খুলুন",

      // Band 7: Classroom Reel
      "reel.kicker": "আমাদের ক্লাসরুমের ঝলক",
      "reel.title": "আসল ব্যাচ। আসল ছাত্র। নৈহাটি।",
      "reel.cta": "সম্পূর্ণ গ্যালারি দেখুন",

      // Band 8: Location
      "loc.kicker": "আমাদের সেন্টারে আসুন",
      "loc.title": "নৈহাটিতে আমাদের ঠিকানা",
      "loc.openMap": "গুগল ম্যাপ খুলুন",
      "loc.share": "লোকেশন শেয়ার",
      "loc.copy": "ঠিকানা কপি",
      "loc.directions": "রুট দেখুন",

      // Band 9: Final CTA
      "cta.kicker": "প্রতি ব্যাচে সীমিত আসন",
      "cta.title": "এমন ভিত গড়ুন, যা একটি পরীক্ষার পরেও থাকে।",
      "cta.sub": "ব্যাচ সময়সূচি, পাঠ্যক্রম বা ফি জানতে আমাদের একাডেমিক টিমের সাথে কথা বলুন — অথবা ফ্রি ডেমো ক্লাস বুক করুন।",
      "cta.btn": "ডেমো ক্লাস বুক করুন",
      "cta.wa": "WhatsApp +91 86200 83601",

      // Modal & Footer
      "modal.leadTitle": "ফ্রি ডেমো ক্লাস বুক করুন",
      "modal.leadSub": "ছোট ফর্মটি পূরণ করুন — আমরা WhatsApp-এ আপনার অফলাইন বা অনলাইন ডেমো সময় জানিয়ে দেব।",
      "modal.appTitle": "Time Tale Learning অ্যাপ ডাউনলোড",
      "modal.appSub": "নোটস, PYQ ও নোটিশ তাৎক্ষণিকভাবে পেতে Android বা iPhone-এ ইনস্টল করুন।",
      "modal.modeLabel": "পড়াশোনার মাধ্যম বাছুন",
      "modal.modeOff": "অফলাইন (নৈহাটি)",
      "modal.modeOn": "অনলাইন ক্লাস",
      "modal.nameLabel": "ছাত্র/ছাত্রীর নাম *",
      "modal.phoneLabel": "ফোন / WhatsApp *",
      "modal.classLabel": "শ্রেণি (Class) *",
      "modal.boardLabel": "বোর্ড *",
      "modal.guardianLabel": "অভিভাবকের নাম (ঐচ্ছিক)",
      "modal.submit": "ফ্রি ডেমো রিকোয়েস্ট পাঠান",
      "footer.desc": "টাইম টেল লার্নিং × অগ্রগামী ক্লাসেস — ক্লাস ১–১০ (WBBSE · CBSE · ICSE)-এর জন্য কনসেপ্ট-ভিত্তিক গণিত ও বিজ্ঞান একাডেমি এবং একীভূত স্টুডেন্ট পোর্টাল, নৈহাটি।",
      "footer.pages": "পেজসমূহ",
      "footer.connect": "যোগাযোগ",
      "footer.policies": "পলিসি ও পোর্টাল"
    }
  };

  function getLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "bn" ? "bn" : "en";
    } catch {
      return "en";
    }
  }

  function t(key, lang) {
    const code = lang || getLang();
    return (DICT[code] && DICT[code][key]) || (DICT.en && DICT.en[key]) || "";
  }

  function applyLang(lang) {
    const code = lang === "bn" ? "bn" : "en";
    document.documentElement.lang = code;
    document.body.classList.toggle("lang-bn", code === "bn");

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const val = t(el.getAttribute("data-i18n"), code);
      if (val) el.textContent = val;
    });

    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      const val = t(el.getAttribute("data-i18n-html"), code);
      if (val) el.innerHTML = val;
    });

    document.querySelectorAll(".ttl-lang-btn").forEach(function (btn) {
      const isMatch = btn.getAttribute("data-lang") === code;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
    });

    try {
      window.dispatchEvent(new CustomEvent("ttl:langchange", { detail: { lang: code } }));
    } catch {}
  }

  function setLang(lang) {
    const code = lang === "bn" ? "bn" : "en";
    try { localStorage.setItem(STORAGE_KEY, code); } catch {}
    applyLang(code);
  }

  window.TTL_I18N = { getLang: getLang, setLang: setLang, applyLang: applyLang, t: t };

  document.addEventListener("click", function (ev) {
    const btn = ev.target.closest("[data-lang]");
    if (btn) {
      ev.preventDefault();
      setLang(btn.getAttribute("data-lang"));
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    applyLang(getLang());
  });
})();
