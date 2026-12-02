import React, { createContext, useContext, useState } from "react";

export type Lang = "uz" | "ru" | "en";

const DICTIONARY = {
  uz: {
    // Navbar
    navHome: "Bosh sahifa",
    navLearn: "Ta’lim",
    navMore: "Platforma",
    navTests: "Test ishlash",
    navSigns: "Yo‘l belgilari",
    navRules: "Qoidalar",
    navFaq: "FAQ",
    navArena: "Arena",
    navDuels: "Duellar",
    navStudyPlan: "SRS Reja",
    navMissions: "Missiyalar",
    navGroups: "Guruhlar",
    navSettings: "Sozlamalar",
    navSupport: "Support",
    navLogin: "Kirish",
    navCabinet: "Shaxsiy kabinet",
    // Hero
    heroBadge: "O‘zbekiston YHQ • Raqamli Ta’lim Tizimi",
    heroTitle1: "Yo‘l harakati qoidalarini",
    heroTitleItalic: "aql va ishonch",
    heroTitle2: "bilan o‘rganing.",
    learnHeroBtn: "Interaktiv ta’lim",
    heroDesc:
      "O‘zbekiston YHQ qoidalari asosidagi testlar orqali bilimingizni sinang, xatolaringizni tahlil qiling va nazariy imtihonga tayyorlaning.",
    startExam: "Testni boshlash",
    learnSigns: "Yo‘l belgilarini o‘rganish",
    heroTimer: "25 daqiqalik real taymer",
    heroPass: "18/20 o‘tish mezoni",
    heroExplanations: "Batafsil izohlar",
    heroCardQuestions: "Noyob savol",
    heroCardTimer: "Imtihon taymeri",
    heroCardPass: "O‘tish chegarasi",
    // Live Mini Quiz & Bento
    miniQuizBadge: "Jonli Mini-Test",
    miniQuizSample: "Namuna savol",
    miniQuizQuestion:
      "Maktab va maktabgacha ta’lim tashkilotlari atrofidagi yo‘llarda 300 metrgacha masofada ruxsat etilgan maksimal tezlik qancha?",
    miniQuizExplain:
      "Amaldagi O‘zbekiston YHQ ga ko‘ra, maktab va bog‘chalar atrofida 300 metrgacha masofada tezlik soatiga 30 km dan oshmasligi shart.",
    bentoRulesTag: "YHQ Qo‘llanma",
    bentoRulesTitle: "Nazariya va Qoidalar",
    bentoRulesDesc: "Tezlik, to‘xtash masofalari va chorraha qoidalarini o‘rganing.",
    bentoNewTag: "Yangi Rejimlar",
    bentoNewTitle: "Blitz & Marafon Testlari",
    bentoNewDesc: "3 daqiqalik tezkor Blitz yoki 1200 savollik Marafon rejimi.",
    // Roadmap
    road1Title: "Nazariyani o‘qing",
    road1Desc: "7 ta asosiy YHQ bobini ko‘rib chiqing",
    road2Title: "Belgilarni yodlang",
    road2Desc: "SVG belgilar va viktorina bilan mashq",
    road3Title: "Xatolarni tuzating",
    road3Desc: "Xato savollar va xatcho‘plar ustida ishlang",
    road4Title: "Imtihondan o‘ting",
    road4Desc: "20 savol / 25 daqiqada 18+ natija oling",
    // Stats
    statQuestions: "Jami savollar",
    statCategories: "Kategoriyalar",
    statUsers: "Ro‘yxatdan o‘tganlar",
    statTests: "Ishlangan testlar",
    // Test Modes
    modesTitle: "Test va mashq rejimlari",
    modesDesc:
      "Maqsadingizga mos tayyorgarlik turini tanlang — haqiqiy imtihon simulyatsiyasidan tortib mavzuli mashqlargacha.",
    mode1Title: "Imtihon rejimi",
    mode1Desc: "20 ta tasodifiy savol, 25 daqiqa vaqt va 18/20 o‘tish chegarasi bilan real imtihon simulyatsiyasi.",
    mode2Title: "Kategoriya bo‘yicha test",
    mode2Desc: "Kerakli mavzuni tanlang va 10, 20 yoki barcha savollar bo‘yicha bilimingizni mustahkamlang.",
    mode3Title: "Tasodifiy test",
    mode3Desc: "10, 20 yoki 30 ta aralash savollar orqali tezkor mashq qiling va darhol izoh oling.",
    mode4Title: "Barcha savollar",
    mode4Desc: "Bazadagi barcha 1200 ta savolni ketma-ket yoki aralashtirilgan tartibda ko‘rib chiqing.",
    mode5Title: "Xato savollar",
    mode5Desc: "Oldingi testlarda xato qilgan savollaringizni qayta ishlab, xatolarni bartaraf eting.",
    mode6Title: "Yo‘l belgilarini o‘rganish",
    mode6Desc: "Guruhlarga ajratilgan yo‘l belgilari, ularning ma’nosi va qo‘llanish holatlari.",
    modeBadgeMain: "Asosiy",
    // Categories & FAQ
    catsTitle: "Savollar kategoriyalari",
    catsDesc:
      "Mavjud ma’lumotlar bazasidagi barcha yo‘nalishlar bo‘yicha alohida tayyorlaning.",
    allCatsLink: "Barcha kategoriyalar",
    questionUnit: "savol",
    faqTitle: "Ko‘p beriladigan savollar",
    faqDesc:
      "Platformadan foydalanish va imtihon tartibi haqida eng muhim ma’lumotlar.",
    // Footer
    footerDesc:
      "O‘zbekiston Respublikasi Yo‘l harakati qoidalari asosida nazariy imtihonga tayyorlanish uchun zamonaviy ta’lim platformasi.",
    footerNav: "Navigatsiya",
    footerModes: "Test bo‘limlari",
    footerLegal: "Huquqiy ma’lumot va aloqa",
    footerLex: "Rasmiy YHQ hujjati (Lex.uz)",
    footerTerms: "Foydalanish shartlari",
    footerPrivacy: "Maxfiylik siyosati",
    footerDisclaimer:
      "AvtoIQ rasmiy davlat imtihon markazi (YHXX) emas. Ushbu platforma faqat haydovchilik nazariy imtihoniga mustaqil tayyorgarlik ko‘rish va bilimlarni mustahkamlash uchun mo‘ljallangan o‘quv vositasidir.",
    footerNoteLabel: "Muhim eslatma:",
    footerRights: "Barcha huquqlar himoyalangan.",
    // Pages
    testsHubTitle: "Test va imtihon markazi",
    testsHubDesc:
      "O‘zingizga mos rejimni tanlang. Imtihon rejimida javoblar faqat test yakunida ochiladi; mashq rejimlarida esa darhol izoh ko‘rsatiladi.",
    signsBadge: "Yo‘l belgilari ma’lumotnomasi va Viktorina",
    signsTitle: "O‘zbekiston Yo‘l belgilari",
    signsDesc:
      "O‘zbekiston YHQ da qo‘llaniladigan yo‘l belgilari, ularning shakli, raqamlari, guruhlari, ma’nosi va qo‘llanish holatlari.",
    signsQuizBtn: "Belgi Viktorinasi",
    signsListBtn: "Ro‘yxatga qaytish",
    rulesBadge: "Rasmiy YHQ Qo‘llanma",
    rulesTitle: "Yo‘l harakati qoidalari nazariyasi",
    rulesDesc:
      "Imtihonga tayyorlanishdan oldin asosiy qoidalar va raqamli me’yorlarni takrorlab oling.",
    loginTitle: "AvtoIQ ga kirish",
    loginDesc:
      "Test natijalaringizni saqlash, xato savollar ustida ishlash va shaxsiy statistikani kuzatish uchun tizimga kiring.",
    flashcards: "Flashcard (Yodlash)",
  },
  ru: {
    navHome: "Главная",
    navLearn: "Обучение",
    navMore: "Платформа",
    navTests: "Тесты",
    navSigns: "Дорожные знаки",
    navRules: "Правила ПДД",
    navFaq: "FAQ",
    navArena: "Арена",
    navDuels: "Дуэли",
    navStudyPlan: "План SRS",
    navMissions: "Миссии",
    navGroups: "Группы",
    navSettings: "Настройки",
    navSupport: "Поддержка",
    navLogin: "Войти",
    navCabinet: "Личный кабинет",
    heroBadge: "ПДД Узбекистана • Цифровая образовательная система",
    heroTitle1: "Изучайте правила движения",
    heroTitleItalic: "уверенно и осознанно",
    heroTitle2: "каждый день.",
    learnHeroBtn: "Начать обучение",
    heroDesc:
      "Проверяйте свои знания с помощью тестов по ПДД Узбекистана, анализируйте ошибки и готовьтесь к теоретическому экзамену.",
    startExam: "Начать тест",
    learnSigns: "Изучить дорожные знаки",
    heroTimer: "Реальный таймер 25 минут",
    heroPass: "Порог сдачи 18/20",
    heroExplanations: "Подробные пояснения",
    heroCardQuestions: "Уникальных вопросов",
    heroCardTimer: "Таймер экзамена",
    heroCardPass: "Порог сдачи",
    miniQuizBadge: "Живой Мини-Тест",
    miniQuizSample: "Пример вопроса",
    miniQuizQuestion:
      "Какова максимально допустимая скорость на дорогах в радиусе 300 метров вокруг школ и детских садов?",
    miniQuizExplain:
      "Согласно действующим ПДД Узбекистана, в радиусе до 300 метров от школ и дошкольных учреждений скорость не должна превышать 30 км/ч.",
    bentoRulesTag: "Справочник ПДД",
    bentoRulesTitle: "Теория и Правила",
    bentoRulesDesc: "Изучайте скоростные режимы, дистанции остановки и проезд перекрестков.",
    bentoNewTag: "Новые Режимы",
    bentoNewTitle: "Блиц и Марафон",
    bentoNewDesc: "Быстрый 3-минутный Блиц или полный Марафон на 1200 вопросов.",
    road1Title: "Изучите теорию",
    road1Desc: "Пройдите 7 основных глав ПДД",
    road2Title: "Запомните знаки",
    road2Desc: "SVG-знаки и визуальная викторина",
    road3Title: "Исправьте ошибки",
    road3Desc: "Работайте над ошибками и закладками",
    road4Title: "Сдайте экзамен",
    road4Desc: "Наберите 18+ из 20 за 25 минут",
    statQuestions: "Всего вопросов",
    statCategories: "Категории",
    statUsers: "Пользователи",
    statTests: "Пройдено тестов",
    modesTitle: "Режимы тестирования",
    modesDesc:
      "Выберите подходящий режим подготовки — от симуляции реального экзамена до тематических тренировок.",
    mode1Title: "Режим экзамена",
    mode1Desc: "20 случайных вопросов, 25 минут и порог 18/20 для полной симуляции экзамена.",
    mode2Title: "Тест по категориям",
    mode2Desc: "Выберите нужную тему и закрепите знания по 10, 20 или всем вопросам.",
    mode3Title: "Случайный тест",
    mode3Desc: "Быстрая тренировка из 10, 20 или 30 смешанных вопросов с мгновенным разбором.",
    mode4Title: "Все вопросы",
    mode4Desc: "Пройдите все 1200 вопросов базы подряд или в случайном порядке.",
    mode5Title: "Работа над ошибками",
    mode5Desc: "Повторно решайте вопросы, в которых ранее допустили ошибки.",
    mode6Title: "Дорожные знаки",
    mode6Desc: "Справочник дорожных знаков по группам с описанием и применением.",
    modeBadgeMain: "Основной",
    catsTitle: "Категории вопросов",
    catsDesc:
      "Изучайте и закрепляйте каждую тему дорожного движения отдельно.",
    allCatsLink: "Все категории",
    questionUnit: "вопр.",
    faqTitle: "Часто задаваемые вопросы",
    faqDesc:
      "Основная информация о работе платформы и порядке сдачи экзамена.",
    footerDesc:
      "Современная образовательная платформа для подготовки к теоретическому экзамену по ПДД Республики Узбекистан.",
    footerNav: "Навигация",
    footerModes: "Разделы тестов",
    footerLegal: "Правовая информация",
    footerLex: "Официальный документ (Lex.uz)",
    footerTerms: "Условия использования",
    footerPrivacy: "Политика конфиденциальности",
    footerDisclaimer:
      "AvtoIQ не является официальным государственным экзаменационным центром (УБДД). Платформа предназначена исключительно для самостоятельной подготовки и проверки знаний.",
    footerNoteLabel: "Важное примечание:",
    footerRights: "Все права защищены.",
    testsHubTitle: "Центр тестов и экзаменов",
    testsHubDesc:
      "Выберите удобный режим. В режиме экзамена ответы открываются после завершения; в тренировках пояснение показывается сразу.",
    signsBadge: "Справочник и Викторина",
    signsTitle: "Дорожные знаки Узбекистана",
    signsDesc:
      "Основные дорожные знаки ПДД Узбекистана, их форма, коды, группы, значения и условия применения.",
    signsQuizBtn: "Викторина по знакам",
    signsListBtn: "Вернуться к списку",
    rulesBadge: "Официальный справочник ПДД",
    rulesTitle: "Теория правил дорожного движения",
    rulesDesc:
      "Повторите основные правила и числовые нормативы перед началом экзамена.",
    loginTitle: "Вход в AvtoIQ",
    loginDesc:
      "Войдите, чтобы сохранять результаты тестов, работать над ошибками и отслеживать личную статистику.",
    flashcards: "Флеш-карточки",
  },
  en: {
    navHome: "Home",
    navLearn: "Learn",
    navMore: "Platform",
    navTests: "Practice",
    navSigns: "Road Signs",
    navRules: "Traffic Rules",
    navFaq: "FAQ",
    navArena: "Arena",
    navDuels: "Duels",
    navStudyPlan: "SRS Plan",
    navMissions: "Missions",
    navGroups: "Groups",
    navSettings: "Settings",
    navSupport: "Support",
    navLogin: "Sign In",
    navCabinet: "Dashboard",
    heroBadge: "Uzbekistan Traffic Rules • Interactive EdTech",
    heroTitle1: "Master traffic rules with",
    heroTitleItalic: "clarity & confidence",
    heroTitle2: "every mile.",
    learnHeroBtn: "Start Learning",
    heroDesc:
      "Test your knowledge with realistic theory exams, review detailed explanations, and track your progress toward passing.",
    startExam: "Start Exam",
    learnSigns: "Learn Road Signs",
    heroTimer: "25-minute real timer",
    heroPass: "18/20 passing score",
    heroExplanations: "Detailed explanations",
    heroCardQuestions: "Unique questions",
    heroCardTimer: "Exam timer",
    heroCardPass: "Passing threshold",
    miniQuizBadge: "Live Mini-Quiz",
    miniQuizSample: "Sample question",
    miniQuizQuestion:
      "What is the maximum permitted speed on roads within 300 meters of schools and preschools?",
    miniQuizExplain:
      "Under current Uzbekistan traffic regulations, speed must not exceed 30 km/h within 300 meters of schools and kindergartens.",
    bentoRulesTag: "Traffic Handbook",
    bentoRulesTitle: "Theory & Regulations",
    bentoRulesDesc: "Study speed limits, stopping distances, and intersection priority rules.",
    bentoNewTag: "New Modes",
    bentoNewTitle: "Blitz & Marathon Tests",
    bentoNewDesc: "Try a 3-minute Blitz sprint or the full 1200-question Marathon.",
    road1Title: "Study theory",
    road1Desc: "Review all 7 core traffic rule chapters",
    road2Title: "Master road signs",
    road2Desc: "Practice with SVG signs and visual quiz",
    road3Title: "Fix mistakes",
    road3Desc: "Review wrong answers and bookmarks",
    road4Title: "Pass the exam",
    road4Desc: "Score 18+ out of 20 within 25 minutes",
    statQuestions: "Total Questions",
    statCategories: "Categories",
    statUsers: "Registered Users",
    statTests: "Completed Tests",
    modesTitle: "Test & Practice Modes",
    modesDesc:
      "Choose your study mode — from a 20-question timed exam simulation to topic-by-topic practice.",
    mode1Title: "Exam Simulation",
    mode1Desc: "20 random questions, 25-minute server timer, and 18/20 passing threshold.",
    mode2Title: "Category Practice",
    mode2Desc: "Pick a specific topic and practice with 10, 20, or all available questions.",
    mode3Title: "Random Practice",
    mode3Desc: "Quick practice with 10, 20, or 30 mixed questions and instant feedback.",
    mode4Title: "All Questions",
    mode4Desc: "Work through all 1,200 questions sequentially or shuffled.",
    mode5Title: "Wrong Answers",
    mode5Desc: "Re-practice questions you previously missed until mastered.",
    mode6Title: "Road Signs Guide",
    mode6Desc: "Categorized road signs, meanings, and real-world usage.",
    modeBadgeMain: "Core",
    catsTitle: "Question Categories",
    catsDesc:
      "Practice each official traffic rule topic individually from our 1200-question bank.",
    allCatsLink: "All categories",
    questionUnit: "qs",
    faqTitle: "Frequently Asked Questions",
    faqDesc:
      "Key details about how the platform and theoretical exam work.",
    footerDesc:
      "Modern EdTech platform for preparing for the Republic of Uzbekistan driving theory exam.",
    footerNav: "Navigation",
    footerModes: "Test Modes",
    footerLegal: "Legal & Contact",
    footerLex: "Official Traffic Rules (Lex.uz)",
    footerTerms: "Terms of Use",
    footerPrivacy: "Privacy Policy",
    footerDisclaimer:
      "AvtoIQ is not an official state examination center. It is an independent educational tool designed for self-study and exam preparation.",
    footerNoteLabel: "Important notice:",
    footerRights: "All rights reserved.",
    testsHubTitle: "Test & Exam Hub",
    testsHubDesc:
      "Choose your preferred mode. In Exam mode, answers are revealed only after finishing; in Practice mode, explanations appear immediately.",
    signsBadge: "Reference & Visual Quiz",
    signsTitle: "Uzbekistan Road Signs",
    signsDesc:
      "Official road signs used in Uzbekistan traffic rules, including shapes, codes, groups, and usage.",
    signsQuizBtn: "Sign Quiz",
    signsListBtn: "Back to list",
    rulesBadge: "Official Traffic Handbook",
    rulesTitle: "Traffic Rules Theory",
    rulesDesc:
      "Review key rules, speed limits, and safety regulations before taking the exam.",
    loginTitle: "Sign in to AvtoIQ",
    loginDesc:
      "Sign in to save your test history, practice missed questions, and track personal analytics.",
    flashcards: "Flashcards",
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARY.uz;

export const FAQ_TRANSLATIONS: Record<Lang, Array<{ q: string; a: string }>> = {
  uz: [
    { q: "AvtoIQ nima?", a: "AvtoIQ — O‘zbekiston Respublikasining amaldagi Yo‘l harakati qoidalari asosida haydovchilik nazariy imtihoniga tayyorlanish uchun mo‘ljallangan zamonaviy ta’lim platformasi." },
    { q: "Platformada test qanday ishlaydi?", a: "Siz imtihon simulyatsiyasi, kategoriya bo‘yicha test, tasodifiy test, Blitz, Marafon yoki xato savollar rejimlaridan birini tanlab, real vaqtda javob berasiz. Barcha javoblar serverda tekshiriladi." },
    { q: "Imtihon rejimi qanday ishlaydi?", a: "Imtihon rejimida bazadan tasodifiy 20 ta savol tanlanadi, 25 daqiqa vaqt beriladi va natija faqat test yakunlangandan so‘ng ochiladi." },
    { q: "Bitta imtihonda nechta savol bo‘ladi?", a: "Standart nazariy imtihon simulyatsiyasida jami 20 ta takrorlanmaydigan test savoli beriladi." },
    { q: "Test uchun qancha vaqt beriladi?", a: "Imtihon rejimida 25 daqiqa (25:00) vaqt ajratiladi. Taymer server vaqti bilan sinxronlashtirilgan." },
    { q: "Nechta to‘g‘ri javob bilan imtihondan o‘tiladi?", a: "Standart imtihonda kamida 18 ta to‘g‘ri javob (18–20 — O‘TDI, 0–17 — O‘TMADI) talab etiladi. A1 toifasi uchun 16/20 rejimi ham mavjud." },
    { q: "Savollar qaysi manbaga asoslangan?", a: "Barcha savollar Vazirlar Mahkamasining 2022-yil 12-apreldagi 172-son qarori bilan tasdiqlangan amaldagi YHQ ga (lex.uz/docs/-5953883) asoslangan." },
    { q: "Test natijalarini ko‘rish mumkinmi?", a: "Ha. Test yakunlangach, foiz ko‘rsatkichi, sarflangan vaqt va har bir savol bo‘yicha batafsil izohlarni ko‘rishingiz mumkin." },
    { q: "Google orqali kirish mumkinmi?", a: "Ha, Google OAuth orqali kirish qo‘llab-quvvatlanadi. Kirganingizdan so‘ng test tarixingiz va xato savollaringiz saqlanadi." },
    { q: "Xato javoblarni qayta ishlash mumkinmi?", a: "Albatta. «Xato savollar» rejimi orqali oldin xato qilgan savollaringizni qayta ishlab o‘zlashtirishingiz mumkin." },
  ],
  ru: [
    { q: "Что такое AvtoIQ?", a: "AvtoIQ — современная образовательная платформа для подготовки к теоретическому экзамену по действующим ПДД Республики Узбекистан." },
    { q: "Как работают тесты на платформе?", a: "Вы выбираете экзамен, тренировку по категориям, случайный тест, Блиц, Марафон или работу над ошибками. Все ответы проверяются на сервере." },
    { q: "Как устроен режим экзамена?", a: "Выбираются 20 случайных неповторяющихся вопросов, дается 25 минут, а результаты и пояснения открываются только после завершения." },
    { q: "Сколько вопросов в одном экзамене?", a: "В стандартной симуляции теоретического экзамена ровно 20 вопросов." },
    { q: "Сколько времени дается на экзамен?", a: "На экзамен отводится 25 минут (25:00). Таймер синхронизирован с сервером." },
    { q: "Сколько правильных ответов нужно для сдачи?", a: "Для стандартного экзамена требуется минимум 18 правильных ответов из 20 (18–20 — СДАН, 0–17 — НЕ СДАН). Для категории A1 доступен порог 16/20." },
    { q: "На каком источнике основаны вопросы?", a: "Все вопросы основаны на действующих ПДД (Постановление КМ № 172 от 12.04.2022, lex.uz/docs/-5953883)." },
    { q: "Можно ли посмотреть разбор результатов?", a: "Да, после завершения вы получаете процент, затраченное время и подробное пояснение к каждому вопросу." },
    { q: "Можно ли войти через Google?", a: "Да, поддерживается вход через Google OAuth с сохранением истории тестов и статистики." },
    { q: "Можно ли заново решать ошибочные вопросы?", a: "Да, в режиме «Работа над ошибками» вы можете повторно пройти все вопросы, где ошиблись." },
  ],
  en: [
    { q: "What is AvtoIQ?", a: "AvtoIQ is a modern educational platform designed to help you prepare for the official Uzbekistan driving theory exam." },
    { q: "How do tests work on the platform?", a: "You can choose between Exam Simulation, Category Practice, Random Tests, Blitz, Marathon, or Wrong Answers. All answers are validated server-side." },
    { q: "How does Exam Mode work?", a: "20 unique random questions are selected with a 25-minute timer, and answers/explanations are revealed only after finishing." },
    { q: "How many questions are in one exam?", a: "A standard theoretical exam simulation has 20 unique questions." },
    { q: "How much time is given for the exam?", a: "You get 25 minutes (25:00), synchronized with the server clock." },
    { q: "What is the passing score?", a: "You need at least 18 correct answers out of 20 to pass (16/20 is also available for A1 mode)." },
    { q: "What official source are the questions based on?", a: "All questions are based on Uzbekistan's active Traffic Rules (Cabinet of Ministers Resolution No. 172, lex.uz/docs/-5953883)." },
    { q: "Can I review my test results?", a: "Yes. After finishing, you see your score, percentage, time spent, and detailed explanations for every question." },
    { q: "Can I sign in with Google?", a: "Yes, Google OAuth is supported so your test history, bookmarks, and statistics are saved." },
    { q: "Can I retry questions I got wrong?", a: "Yes, the Wrong Answers mode lets you practice previously missed questions until you get them right." },
  ],
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem("yhq_lang");
    if (saved === "uz" || saved === "ru" || saved === "en") return saved;
    return "uz";
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("yhq_lang", l);
  };

  const t = (key: TranslationKey): string => DICTIONARY[lang][key];

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
