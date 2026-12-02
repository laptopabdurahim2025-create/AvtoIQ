export type LearnExercise =
  | {
      id: string;
      kind: "teach";
      tag: string;
      title: string;
      body: string;
      highlightLabel?: string;
      highlightValue?: string;
      signPreview?: { code: string; groupKey: string };
      tip?: string;
    }
  | {
      id: string;
      kind: "choice";
      prompt: string;
      signPreview?: { code: string; groupKey: string };
      options: string[];
      correctIndex: number;
      explanation: string;
    }
  | {
      id: string;
      kind: "truefalse";
      statement: string;
      isTrue: boolean;
      explanation: string;
    }
  | {
      id: string;
      kind: "fillnumber";
      before: string;
      after: string;
      choices: string[];
      correctChoice: string;
      explanation: string;
    }
  | {
      id: string;
      kind: "match";
      prompt: string;
      pairs: Array<{ id: string; left: string; right: string }>;
      explanation: string;
    };

export interface LearnLesson {
  id: string;
  title: string;
  subtitle: string;
  durationMin: number;
  xpReward: number;
  exercises: LearnExercise[];
}

export interface LearnUnit {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  colorFrom: string;
  colorTo: string;
  badgeBg: string;
  categoryFilterHint?: number;
  guideSummary: string[];
  lessons: LearnLesson[];
}

export const AVTOIQ_COURSE_UNITS: LearnUnit[] = [
  {
    id: "unit-basics",
    order: 1,
    title: "1-bo‘lim: Asoslar, Hujjatlar & Chiroqlar",
    subtitle: "Haydovchi majburiyatlari, kamar, telefon va yoritish qoidalari",
    colorFrom: "#2563EB",
    colorTo: "#0EA5E9",
    badgeBg: "bg-blue-600",
    guideSummary: [
      "Yengil mashinada haydovchi va BARCHA yo‘lovchilar (orqa o‘rindiqdagilar ham) xavfsizlik kamarini taqishi shart.",
      "7 yoshgacha bolalar maxsus avtokresloda tashiladi.",
      "Kunduz kuni ham yaqinni yorituvchi chiroq yoki DRL yoqilgan bo‘lishi shart.",
      "Dalniy (uzoq) chiroq qarama-qarshi mashinaga kamida 150 m qolganda yaqiniga o‘tkaziladi.",
      "Avariya belgisi: aholi punktida 15 m, tashqarida 30 m masofaga qo‘yiladi.",
    ],
    lessons: [
      {
        id: "b1-l1",
        title: "Hujjatlar & Xavfsizlik Kamari",
        subtitle: "Sayohatdan oldingi majburiy qoidalar",
        durationMin: 2,
        xpReward: 20,
        exercises: [
          {
            id: "b1-l1-e1",
            kind: "teach",
            tag: "Yangi qoida",
            title: "Kamar hamma uchun majburiy!",
            body: "O‘zbekiston YHQ ga ko‘ra, konstruksiyasida kamar nazarda tutilgan yengil avtomobilda haydovchi ham, old va orqa o‘rindiqdagi barcha yo‘lovchilar ham kamar taqishi shart.",
            highlightLabel: "Bolalar tashish",
            highlightValue: "7 yoshgacha — maxsus avtokreslo",
            tip: "Yo‘lovchi kamar taqmagan bo‘lsa, harakatni boshlamaslik tavsiya etiladi.",
          },
          {
            id: "b1-l1-e2",
            kind: "choice",
            prompt: "Yengil avtomobilning orqa o‘rindig‘idagi yo‘lovchilar xavfsizlik kamarini taqishi shartmi?",
            options: [
              "Yo‘q, faqat haydovchi va old yo‘lovchi taqadi",
              "Ha, harakatlanish vaqtida barcha o‘rindiqlarda shart",
              "Faqat shahar tashqarisida shart",
            ],
            correctIndex: 1,
            explanation: "Amaldagi YHQ bo‘yicha kamar bilan jihozlangan old va orqa o‘rindiqlardagi barcha yo‘lovchilar kamar taqishi majburiy.",
          },
          {
            id: "b1-l1-e3",
            kind: "fillnumber",
            before: "Yengil avtomobilda",
            after: "yoshgacha bo‘lgan bolalarni maxsus ushlab turuvchi avtokreslosiz tashish taqiqlanadi.",
            choices: ["3", "5", "7", "12"],
            correctChoice: "7",
            explanation: "7 yoshgacha bolalar maxsus avtokresloda, 7–12 yoshdagilar moslama yoki kamar bilan tashiladi.",
          },
          {
            id: "b1-l1-e4",
            kind: "truefalse",
            statement: "Harakatlanish vaqtida telefondan qo‘lda ushlab gaplashish, hatto tirbandlikda ham, YHQ tomonidan taqiqlanadi.",
            isTrue: true,
            explanation: "To‘g‘ri! Faqat qo‘lni band qilmaydigan hands-free garnituralardan foydalanishga ruxsat beriladi.",
          },
        ],
      },
      {
        id: "b1-l2",
        title: "Chiroqlar & 150 Metr Qoidasi",
        subtitle: "Kunduzgi chiroq, dalniy va avariya belgisi",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b1-l2-e1",
            kind: "teach",
            tag: "Yoritish qoidalari",
            title: "Kunduzi ham chiroq, kechasi esa 150 m!",
            body: "Sutkaning yorug‘ vaqtida barcha mexanik transport vositalarida yaqinni yorituvchi chiroqlar yoki kunduzgi yurish chiroqlari (DRL) yoqilishi shart. Kechasi qarama-qarshi mashina ko‘ringanda esa uzoq chiroq o‘chiriladi.",
            highlightLabel: "Dalniy → Blijniy",
            highlightValue: "Kamida 150 m masofada",
          },
          {
            id: "b1-l2-e2",
            kind: "fillnumber",
            before: "Qarama-qarshi yo‘nalishdan kelayotgan transport vositasigacha kamida",
            after: "metr masofa qolganda uzoq chiroq yaqiniga o‘tkaziladi.",
            choices: ["50", "100", "150", "300"],
            correctChoice: "150",
            explanation: "Ko‘zni qamashtirmaslik uchun kamida 150 metr masofadan uzoqni yorituvchi chiroq yaqiniga o‘tkaziladi.",
          },
          {
            id: "b1-l2-e3",
            kind: "match",
            prompt: "Har bir yoritish/avariya me’yorini to‘g‘ri qiymatiga ulang:",
            pairs: [
              { id: "m1", left: "Uzoq chiroqni o‘chirish", right: "150 metr" },
              { id: "m2", left: "Avariya belgisi (shahar)", right: "15 metr" },
              { id: "m3", left: "Avariya belgisi (tashqari)", right: "30 metr" },
              { id: "m4", left: "Tovush signali (shahar)", right: "Faqat YTH oldini olish" },
            ],
            explanation: "Aholi punktida 15 m, tashqarida 30 m; uzoq chiroqni 150 m da o‘chirish shart.",
          },
          {
            id: "b1-l2-e4",
            kind: "choice",
            prompt: "Aholi punktidan tashqarida majburiy to‘xtaganda avariya to‘xtash belgisi kamida qancha masofaga qo‘yiladi?",
            options: ["10 metr", "15 metr", "30 metr", "50 metr"],
            correctIndex: 2,
            explanation: "Shahar tashqarisida tezlik yuqoriligi sabab belgi kamida 30 metr orqaga qo‘yiladi.",
          },
        ],
      },
      {
        id: "b1-l3",
        title: "Hujjatlar & Yo‘l Etikasi Testi",
        subtitle: "1-bo‘lim yakuniy mustahkamlash",
        durationMin: 2,
        xpReward: 30,
        exercises: [
          {
            id: "b1-l3-e1",
            kind: "choice",
            prompt: "Oq hassa ko‘targan ko‘zi ojiz piyoda yo‘ldan o‘tmoqchi bo‘lsa haydovchi qayerda yo‘l berishi kerak?",
            options: [
              "Faqat zebra chizig‘ida",
              "Yo‘lning istalgan joyida",
              "Faqat svetofor yashil bo‘lganda",
            ],
            correctIndex: 1,
            explanation: "Ko‘zi ojiz piyodalarga yo‘lning barcha joyida to‘xtab yo‘l berish majburiy.",
          },
          {
            id: "b1-l3-e2",
            kind: "truefalse",
            statement: "ID-karta mavjud bo‘lganda ham haydovchi doimo haydovchilik guvohnomasi bilan bog‘liq hujjatlarni belgilangan tartibda tasdiqlay olishi lozim.",
            isTrue: true,
            explanation: "O‘zbekistonda ID-karta tizimi bo‘lsa-da, yo‘l harakati ishtirokchilari amaldagi talablarga rioya qilishlari kerak.",
          },
          {
            id: "b1-l3-e3",
            kind: "choice",
            prompt: "Qo‘shni qatordagi mashina piyodalar o‘tish joyi oldida sekinlasa yoki to‘xtasa, siz nima qilishingiz shart?",
            options: [
              "Signal chalib tezda o‘tib ketasiz",
              "Albatta sekinlashib/to‘xtab piyoda yo‘qligiga ishonch hosil qilasiz",
              "O‘ngdan aylanib o‘tasiz",
            ],
            correctIndex: 1,
            explanation: "Qo‘shni mashina piyodani ko‘rib to‘xtagan bo‘lishi mumkin — to‘xtab ishonch hosil qilish shart.",
          },
        ],
      },
    ],
  },
  {
    id: "unit-signs",
    order: 2,
    title: "2-bo‘lim: Yo‘l Belgilari & Chiziqlar",
    subtitle: "Imtiyoz, ogohlantiruvchi belgilar va asosiy yo‘l chiziqlari",
    colorFrom: "#10B981",
    colorTo: "#059669",
    badgeBg: "bg-emerald-600",
    guideSummary: [
      "2.1 Asosiy yo‘l — sariq romb, ustunlik beradi; 2.2 esa asosiy yo‘l tugashini bildiradi.",
      "2.4 Yo‘l bering — teskari qizil hoshiyali uchburchak (to‘xtash shart emas, agar hech kim bo‘lmasa).",
      "2.5 STOP — stop-chiziq oldida to‘liq TO‘XTASH shart!",
      "1.1 va 1.3 sidirg‘a chiziqlarni kesib o‘tish qat’iy taqiqlanadi; 1.5 uzuq chiziqni kesish mumkin.",
    ],
    lessons: [
      {
        id: "b2-l1",
        title: "Imtiyoz Belgilari: 2.1, 2.4, 2.5 STOP",
        subtitle: "Shakli bo‘yicha darhol tanib olish",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b2-l1-e1",
            kind: "teach",
            tag: "Imtiyoz belgilari",
            title: "Teskari uchburchak (2.4) va STOP (2.5)",
            body: "2.4 «Yo‘l bering» belgisi harakat ishtirokchilariga xalaqit bermasdan yo‘l berishni talab qiladi. 2.5 «To‘xtamasdan harakatlanish taqiqlangan» (STOP) esa hatto yo‘l bo‘sh bo‘lsa ham to‘liq to‘xtashni majburiy qiladi!",
            signPreview: { code: "2.5", groupKey: "priority" },
            highlightLabel: "Farqi",
            highlightValue: "2.5 STOP da g‘ildirak to‘liq to‘xtashi shart",
          },
          {
            id: "b2-l1-e2",
            kind: "choice",
            prompt: "Ushbu sariq romb shaklidagi yo‘l belgisi nimani bildiradi?",
            signPreview: { code: "2.1", groupKey: "priority" },
            options: [
              "Xavfli burilish",
              "Asosiy yo‘l (chorrahada birinchi o‘tish imtiyozi)",
              "Turar joy hududi",
            ],
            correctIndex: 1,
            explanation: "2.1 belgisi «Asosiy yo‘l» bo‘lib, tartibga solinmagan chorrahada asosiy yo‘nalishga ustuvorlik beradi.",
          },
          {
            id: "b2-l1-e3",
            kind: "choice",
            prompt: "Qarama-qarshi harakatlanish qiyinlashgan tor joyda ustunlik beruvchi belgini tanlang:",
            signPreview: { code: "2.7", groupKey: "priority" },
            options: [
              "2.7 — Qarama-qarshi harakatga nisbatan ustunlik (ko‘k kvadrat)",
              "2.6 — Qarama-qarshi transportga yo‘l berish (qizil doira)",
              "2.4 — Yo‘l bering",
            ],
            correctIndex: 0,
            explanation: "2.7 ko‘k kvadrat belgi qarama-qarshi tomondan kelayotganlarga nisbatan sizga ustunlik beradi.",
          },
          {
            id: "b2-l1-e4",
            kind: "match",
            prompt: "Imtiyoz belgisi kodini ma’nosiga moslang:",
            pairs: [
              { id: "s1", left: "2.1", right: "Asosiy yo‘l" },
              { id: "s2", left: "2.4", right: "Yo‘l bering" },
              { id: "s3", left: "2.5", right: "To‘liq to‘xtash (STOP)" },
              { id: "s4", left: "2.6", right: "Qarama-qarshiga yo‘l berish" },
            ],
            explanation: "Shakl va rang tizimini bilsangiz (oq/sariq romb, teskari uchburchak, 8-burchak), hech qachon adashmaysiz.",
          },
        ],
      },
      {
        id: "b2-l2",
        title: "Ogohlantiruvchi Uchburchaklar",
        subtitle: "Xavf haqida oldindan xabar",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b2-l2-e1",
            kind: "teach",
            tag: "1-guruh belgilar",
            title: "Qizil hoshiyali oq uchburchak = Ogohlantirish",
            body: "Ogohlantiruvchi belgilar haydovchini oldinda kutilayotgan xavf haqida ogohlantiradi: aholi punktida xavfli joydan 50–100 m oldin, aholi punktidan tashqarida esa 150–300 m oldin o‘rnatiladi.",
            signPreview: { code: "1.8", groupKey: "warning" },
            highlightLabel: "O‘rnatish masofasi",
            highlightValue: "Shahar: 50–100 m • Tashqari: 150–300 m",
          },
          {
            id: "b2-l2-e2",
            kind: "choice",
            prompt: "1.1 va 1.2 belgilari nima haqida ogohlantiradi?",
            signPreview: { code: "1.1", groupKey: "warning" },
            options: [
              "Piyodalar o‘tish joyi",
              "Shlagbaumli va shlagbaumsiz temir yo‘l kesishmasi",
              "Svetofor bilan tartibga solish",
            ],
            correctIndex: 1,
            explanation: "1.1 shlagbaumli temir yo‘l kesishmasini, 1.2 esa shlagbaumsiz temir yo‘l kesishmasini bildiradi.",
          },
          {
            id: "b2-l2-e3",
            kind: "fillnumber",
            before: "Ogohlantiruvchi belgilar aholi punktidan tashqarida xavfli uchastkagacha odatda",
            after: "metrdan 300 metrgacha masofada o‘rnatiladi.",
            choices: ["15", "50", "100", "150"],
            correctChoice: "150",
            explanation: "Tashqarida tezlik baland bo‘lgani uchun ogohlantirish 150–300 metr oldindan qo‘yiladi.",
          },
        ],
      },
      {
        id: "b2-l3",
        title: "Yo‘l Yotiq Chiziqlari (1.1 – 1.14)",
        subtitle: "Oq, sariq va uzuq-uzuq chiziqlar mantiqi",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b2-l3-e1",
            kind: "teach",
            tag: "Yo‘l chiziqlari",
            title: "Sidirg‘a chiziq — devor kabi qat’iy!",
            body: "1.1 (bitta sidirg‘a) va 1.3 (qo‘shaloq sidirg‘a) chiziqlarini kesib o‘tish qat’iy taqiqlanadi. 1.11 chizig‘ini esa faqat uzuq-uzuq chiziq tomondan kesib o‘tish mumkin!",
            highlightLabel: "Sariq chiziqlar",
            highlightValue: "1.4 To‘xtash taqiq • 1.10 To‘xtab turish taqiq",
          },
          {
            id: "b2-l3-e2",
            kind: "match",
            prompt: "Yo‘l chizig‘i kodini qoidasi bilan juftlang:",
            pairs: [
              { id: "c1", left: "1.1 / 1.3", right: "Kesib o‘tish taqiqlangan" },
              { id: "c2", left: "1.5", right: "Har ikki tomondan kesish mumkin" },
              { id: "c3", left: "1.4 (Sariq sidirg‘a)", right: "To‘xtash taqiqlangan" },
              { id: "c4", left: "1.12", right: "Stop-chiziq" },
            ],
            explanation: "1.1/1.3 sidirg‘a oq chiziq kesilmaydi, 1.4 sariq to‘xtashni taqiqlaydi, 1.12 stop chiziqdir.",
          },
          {
            id: "b2-l3-e3",
            kind: "truefalse",
            statement: "1.11 (bir tomoni sidirg‘a, bir tomoni uzuq chiziq) chizig‘ini uzuq chiziq tomondan quvib o‘tishda kesib o‘tishga ruxsat beriladi.",
            isTrue: true,
            explanation: "Ha! 1.11 chizig‘ini aynan uzuq-uzuq chiziq joylashgan tomondan kesib o‘tish mumkin.",
          },
        ],
      },
    ],
  },
  {
    id: "unit-speed",
    order: 3,
    title: "3-bo‘lim: Tezlik & To‘xtash Masofalari",
    subtitle: "20, 30, 60, 70, 100 km/s tezliklar va 5–10–15–50 m qoidalari",
    colorFrom: "#0284C7",
    colorTo: "#22D3EE",
    badgeBg: "bg-sky-600",
    guideSummary: [
      "Turar joy: 20 km/s • Maktab atrofi (300 m): 30 km/s • Shatakka olish: 50 km/s.",
      "Toshkent/Nukus/viloyat markazlari: 60 km/s • Boshqa aholi punktlari: 70 km/s • Tashqarida: 100 km/s.",
      "To‘xtash taqiq masofalari: Sidirg‘a chiziqdan < 3 m, Chorrahadan < 5 m, Zebradan < 10 m, Bekatdan < 15 m, Temir yo‘ldan < 50 m.",
    ],
    lessons: [
      {
        id: "b3-l1",
        title: "Shahar va Maktab Atrofi Tezligi",
        subtitle: "20 / 30 / 60 / 70 km/soat chegaralari",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b3-l1-e1",
            kind: "teach",
            tag: "Tezlik xaritasi",
            title: "Har bir hududning o‘z tezlik chegarasi bor",
            body: "Hovli va turar joy dahalarida tezlik 20 km/s gacha, maktab va bog‘chalardan 300 m gacha radiusda 30 km/s gacha cheklangan. Toshkent, Nukus va viloyat markazlarida umumiy chegara 60 km/s!",
            highlightLabel: "Maktab zonasi",
            highlightValue: "300 m gacha = max 30 km/soat",
          },
          {
            id: "b3-l1-e2",
            kind: "fillnumber",
            before: "Toshkent, Nukus va viloyat markazlarida ruxsat etilgan umumiy maksimal tezlik",
            after: "km/soatni tashkil etadi.",
            choices: ["50", "60", "70", "80"],
            correctChoice: "60",
            explanation: "Toshkent, Nukus va viloyat markazlarida umumiy maksimal tezlik 60 km/soat (boshqa aholi punktlarida 70 km/s).",
          },
          {
            id: "b3-l1-e3",
            kind: "match",
            prompt: "Hududni maksimal tezligiga moslashtiring:",
            pairs: [
              { id: "sp1", left: "Turar joy dahasi", right: "20 km/soat" },
              { id: "sp2", left: "Maktabdan 300 m gacha", right: "30 km/soat" },
              { id: "sp3", left: "Toshkent shahri", right: "60 km/soat" },
              { id: "sp4", left: "Shahar tashqarisi (yengil)", right: "100 km/soat" },
            ],
            explanation: "20 → 30 → 60 → 100 zinasini eslab qoling — imtihonlarda juda ko‘p tushadi.",
          },
        ],
      },
      {
        id: "b3-l2",
        title: "Shatakka Olish & Tashqari Yo‘llar",
        subtitle: "50 / 80 / 90 / 100 km/s va 4–6 m tros",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b3-l2-e1",
            kind: "teach",
            tag: "Shatakka olish",
            title: "Egiluvchan tros 4–6 m, tezlik esa max 50 km/s",
            body: "Nosoz mashinani shatakka olishda maksimal tezlik 50 km/soat. Egiluvchan ulagich uzunligi 4–6 metr bo‘lib, sirpanchiq (yaxmalak) yo‘lda egiluvchan trosda tortish QAT’IY TAQIQLANADI.",
            highlightLabel: "Tros uzunligi",
            highlightValue: "4 dan 6 metrgacha",
          },
          {
            id: "b3-l2-e2",
            kind: "fillnumber",
            before: "Mexanik transport vositasini shatakka olishda ruxsat etilgan maksimal tezlik",
            after: "km/soat dan oshmasligi shart.",
            choices: ["40", "50", "60", "70"],
            correctChoice: "50",
            explanation: "Shatakka olishda har qanday yo‘lda maksimal tezlik 50 km/soat.",
          },
          {
            id: "b3-l2-e3",
            kind: "truefalse",
            statement: "Yaxmalak (sirpanchiq) yo‘lda egiluvchan ulagich (tros) yordamida avtomobilni shatakka olishga ruxsat beriladi.",
            isTrue: false,
            explanation: "Noto‘g‘ri! Yaxmalakda shatakka tortilayotgan mashina trosga urilishi mumkin, shuning uchun QAT’IY TAQIQLANADI.",
          },
        ],
      },
      {
        id: "b3-l3",
        title: "To‘xtash Taqiq Masofalari: 3–5–10–15–50 m",
        subtitle: "Eng ko‘p chalg‘ituvchi metr raqamlari",
        durationMin: 2,
        xpReward: 30,
        exercises: [
          {
            id: "b3-l3-e1",
            kind: "teach",
            tag: "Oltin ketma-ketlik",
            title: "3 • 5 • 10 • 15 • 50 metr qoidasi",
            body: "Barcha masofalarni o‘sish tartibida yodlang: sidirg‘a chiziqgacha 3 m, chorrahagacha 5 m, piyodalar o‘tish joyidan OLDIN 10 m, bekatlardan 15 m va temir yo‘l kesishmasiga 50 m (to‘xtab turish).",
            highlightLabel: "Esda tuting",
            highlightValue: "Zebradan OLDIN 10 m!",
          },
          {
            id: "b3-l3-e2",
            kind: "match",
            prompt: "Har bir obyektgacha saqlanishi kerak bo‘lgan minimal masofani ulang:",
            pairs: [
              { id: "d1", left: "Sidirg‘a chiziqgacha bo‘sh eni", right: "Kamida 3 m" },
              { id: "d2", left: "Chorraha kesishmasidan", right: "Kamida 5 m" },
              { id: "d3", left: "Zebradan OLDIN", right: "Kamida 10 m" },
              { id: "d4", left: "Avtobus bekatidan", right: "Kamida 15 m" },
            ],
            explanation: "3 m (chiziq), 5 m (chorraha), 10 m (piyoda yo‘lagi), 15 m (bekat), 50 m (temir yo‘l).",
          },
          {
            id: "b3-l3-e3",
            kind: "choice",
            prompt: "Temir yo‘l kesishmasiga necha metrdan yaqin masofada TO‘XTAB TURISH (stoyanka) taqiqlanadi?",
            options: ["15 metr", "30 metr", "50 metr", "100 metr"],
            correctIndex: 2,
            explanation: "Temir yo‘l kesishmasiga 50 metrdan yaqin masofada to‘xtab turish taqiqlanadi (quvib o‘tish esa 100 m).",
          },
        ],
      },
    ],
  },
  {
    id: "unit-intersections",
    order: 4,
    title: "4-bo‘lim: Chorrahalar & Quvib O‘tish",
    subtitle: "Ustuvorlik ierarxiyasi, strelka va quvib o‘tish taqiqlari",
    colorFrom: "#7C3AED",
    colorTo: "#6366F1",
    badgeBg: "bg-violet-600",
    guideSummary: [
      "Ierarxiya: Tartibga soluvchi > Svetofor > Imtiyoz belgilari > O‘ng qo‘l qoidasi.",
      "Yashil chiroqda chapga burilganda qarama-qarshidan to‘g‘riga va o‘ngga kelayotganga yo‘l bering.",
      "Qo‘shimcha yashil strelka + asosiy qizil yonsa — harakatlanish mumkin, lekin ustunlik yo‘q!",
      "Temir yo‘l kesishmasida 100 m, zebrada, ko‘prikda, tunnelda va tepalik oxirida quvib o‘tish taqiqlanadi.",
    ],
    lessons: [
      {
        id: "b4-l1",
        title: "Chorraha Ierarxiyasi & O‘ng Qo‘l",
        subtitle: "Kim kimga birinchi yo‘l beradi?",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b4-l1-e1",
            kind: "teach",
            tag: "Chorraha mantiqi",
            title: "Tartibga soluvchi hamma narsadan ustun!",
            body: "Agar chorrahada tartibga soluvchi (regulyator) tursa, uning ishoralari svetofor va yo‘l belgilaridan ustundir. Miltillovchi sariq svetofor esa chorraha tartibga solinmaganini bildiradi — bunda imtiyoz belgilari ishlaydi.",
            highlightLabel: "Teng yo‘lda",
            highlightValue: "O‘ng tomondagiga yo‘l bering",
          },
          {
            id: "b4-l1-e2",
            kind: "choice",
            prompt: "Svetofor miltillovchi SARIQ rejimda ishlayotganda chorrahadan o‘tish tartibi qaysi belgi/qoida bilan belgilanadi?",
            options: [
              "Hammaga to‘xtash majburiy",
              "Tartibga solinmagan chorraha qoidalari (imtiyoz belgilari / o‘ng qo‘l)",
              "Faqat chapdan kelayotganlarga yo‘l beriladi",
            ],
            correctIndex: 1,
            explanation: "Miltillovchi sariq chiroq svetofor ishlamayotganini (tartibga solinmagan chorraha) bildiradi.",
          },
          {
            id: "b4-l1-e3",
            kind: "truefalse",
            statement: "Yashil chiroq yongan bo‘lsa ham, oldindagi tirbandlik tufayli ko‘ndalang harakatga xalaqit beradigan holda chorrahaga kirish taqiqlanadi.",
            isTrue: true,
            explanation: "Ha! Ko‘ndalang harakatni to‘sib qo‘ymaslik uchun chorrahadan o‘tib keta olmasangiz, kirish mumkin emas.",
          },
        ],
      },
      {
        id: "b4-l2",
        title: "Qo‘shimcha Strelka & Chapga Burilish",
        subtitle: "Ko‘p xato qilinadigan 2 vaziyat",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b4-l2-e1",
            kind: "teach",
            tag: "Svetofor nyuansi",
            title: "Asosiy QIZIL + Yashil STRELKA = Yo‘l bering!",
            body: "Qo‘shimcha seksiyaning yashil strelkasi asosiy QIZIL (yoki sariq) chiroq bilan birga yonsa, strelka yo‘nalishida yurish mumkin, biroq boshqa tomondan kelayotgan BARCHA transportlarga yo‘l berish shart.",
            highlightLabel: "Chapga burilish",
            highlightValue: "Qarama-qarshi to‘g‘ri/o‘ngga yo‘l bering",
          },
          {
            id: "b4-l2-e2",
            kind: "choice",
            prompt: "Asosiy QIZIL chiroq va o‘ngga yo‘nalgan yashil qo‘shimcha strelka yonib turibdi. Qanday harakat qilasiz?",
            options: [
              "Ustunlikka ega bo‘lib bemalol o‘ngga burilaman",
              "Boshqa yo‘nalishlardan kelayotgan transportlarga yo‘l berib, keyin o‘ngga burilaman",
              "Asosiy yashil yonguncha kutaman",
            ],
            correctIndex: 1,
            explanation: "Qo‘shimcha strelka asosiy qizil bilan yonsa, ruxsat beradi ammo imtiyoz bermaydi.",
          },
          {
            id: "b4-l2-e3",
            kind: "choice",
            prompt: "Yashil chiroqda chorrahada CHAPGA burilayotganingizda kimga yo‘l berishingiz shart?",
            options: [
              "Qarama-qarshidan to‘g‘riga va o‘ngga harakatlanayotganlarga hamda piyodalarga",
              "Hech kimga, yashil yonib turibdi",
              "Faqat chapdan kelayotganlarga",
            ],
            correctIndex: 0,
            explanation: "Chapga (va qayrilib olishda) burilayotganda qarama-qarshidan to‘g‘ri va o‘ngga yuruvchilarga yo‘l beriladi.",
          },
        ],
      },
      {
        id: "b4-l3",
        title: "Quvib O‘tish & Temir Yo‘l Qoidalari",
        subtitle: "100 metr va taqiqlangan zonalar",
        durationMin: 2,
        xpReward: 30,
        exercises: [
          {
            id: "b4-l3-e1",
            kind: "fillnumber",
            before: "Temir yo‘l kesishmalarida va ulargacha",
            after: "metrdan kam masofada quvib o‘tish qat’iy taqiqlanadi.",
            choices: ["30", "50", "100", "150"],
            correctChoice: "100",
            explanation: "Temir yo‘l kesishmasiga 100 m qolganda va uning ichida quvib o‘tish mumkin emas.",
          },
          {
            id: "b4-l3-e2",
            kind: "truefalse",
            statement: "Piyodalar o‘tish joyida bironta ham piyoda ko‘rinmayotgan bo‘lsa, quvib o‘tishga ruxsat etiladi.",
            isTrue: false,
            explanation: "Noto‘g‘ri! Piyodalar o‘tish joylarida piyoda bor-yo‘qligidan qat’i nazar quvib o‘tish QAT’IY TAQIQLANADI.",
          },
          {
            id: "b4-l3-e3",
            kind: "choice",
            prompt: "Avtomobil temir yo‘l kesishmasida majburiy to‘xtab qolsa va odamlar bo‘lsa, poyezdni ogohlantirish uchun ikki kishi har tomonga qancha masofaga yuboriladi?",
            options: ["300 metr", "500 metr", "1000 metr"],
            correctIndex: 2,
            explanation: "Poyezd tormoz yo‘li juda uzun bo‘lgani uchun ikki tomonga 1000 metr (1 km) masofaga yuboriladi.",
          },
        ],
      },
    ],
  },
  {
    id: "unit-safety",
    order: 5,
    title: "5-bo‘lim: Texnika, Avtomagistral & Tibbiyot",
    subtitle: "Shina protektori, 5.1 Magistral va Birinchi yordam",
    colorFrom: "#D97706",
    colorTo: "#F59E0B",
    badgeBg: "bg-amber-600",
    guideSummary: [
      "Protektor minimal chuqurligi: Yengil avtomobil 1.6 mm • Avtobus 2.0 mm • Yuk 1.0 mm • Moto 0.8 mm.",
      "Yengil avtomobil rul lyufti max 10°.",
      "Avtomagistralda 40 km/s dan sekin texnika, orqaga yurish va texnologik uzilishdan burilish taqiq.",
      "Tibbiyot: Jgut qishda 30 daq, yozda 60 daq; yurak massaji 30 bosish : 2 nafas.",
    ],
    lessons: [
      {
        id: "b5-l1",
        title: "Shinalar 1.6 mm & Rul Lyufti 10°",
        subtitle: "Ekspluatatsiya taqiqlovchi shartlar",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b5-l1-e1",
            kind: "teach",
            tag: "Texnik talab",
            title: "Yengil mashina shinasida 1.6 mm oltin me’yor",
            body: "Yengil avtomobil shinasining protektor naqshi qoldig‘i 1,6 mm dan kam bo‘lsa ekspluatatsiya taqiqlanadi. Rul boshqaruvi yig‘indi lyufti esa yengil avtomobillarda 10° dan oshmasligi shart.",
            highlightLabel: "Rul lyufti",
            highlightValue: "Yengil avtomobil: max 10°",
          },
          {
            id: "b5-l1-e2",
            kind: "match",
            prompt: "Transport turini minimal protektor chuqurligiga ulang:",
            pairs: [
              { id: "t1", left: "Yengil avtomobil", right: "1.6 mm" },
              { id: "t2", left: "Avtobus", right: "2.0 mm" },
              { id: "t3", left: "Yuk avtomobili", right: "1.0 mm" },
              { id: "t4", left: "Mototsikl", right: "0.8 mm" },
            ],
            explanation: "Eng yuqori talab avtobusda (2.0 mm), yengilda 1.6 mm, yukda 1.0 mm, motoda 0.8 mm.",
          },
          {
            id: "b5-l1-e3",
            kind: "fillnumber",
            before: "Yengil avtomobil rul boshqaruvi yig‘indi lyufti",
            after: "gradusdan oshmasligi shart.",
            choices: ["5", "10", "20", "25"],
            correctChoice: "10",
            explanation: "Yengil mashinalar uchun yig‘indi lyuft 10° (avtobuslarda 20°, yuklarda 25°).",
          },
        ],
      },
      {
        id: "b5-l2",
        title: "Avtomagistral (5.1) Qoidalari",
        subtitle: "Tezkor magistral cheklovlari",
        durationMin: 2,
        xpReward: 25,
        exercises: [
          {
            id: "b5-l2-e1",
            kind: "teach",
            tag: "5.1 Avtomagistral",
            title: "Tezligi 40 km/s dan pastlar kirmaydi!",
            body: "Avtomagistralda piyodalar, velosipedlar, mopedlar, traktorlar va tezligi 40 km/s dan kam transport vositalari harakati TAQIQLANADI. Orqaga yurish va texnologik uzilishlardan qayrilib olish ham mumkin emas.",
            signPreview: { code: "5.1", groupKey: "information" },
            highlightLabel: "Yuk mashinalari (3.5 t+)",
            highlightValue: "2-bo‘lakdan chapga chiqish taqiq",
          },
          {
            id: "b5-l2-e2",
            kind: "fillnumber",
            before: "Avtomagistralda konstruktiv tezligi soatiga",
            after: "kilometrdan kam bo‘lgan mashinalar harakatlanishi taqiqlanadi.",
            choices: ["30", "40", "50", "60"],
            correctChoice: "40",
            explanation: "Avtomagistral oqimini sekinlashtirmaslik uchun 40 km/s dan sekin texnikaga kirish taqiqlanadi.",
          },
          {
            id: "b5-l2-e3",
            kind: "truefalse",
            statement: "Avtomagistralda o‘tkazib yuborilgan burilishga qaytish uchun yo‘l yoqasida ehtiyotkorlik bilan orqaga yurishga ruxsat beriladi.",
            isTrue: false,
            explanation: "Qat’iy taqiqlanadi! Butun avtomagistral bo‘ylab orqaga yurish man etilgan.",
          },
        ],
      },
      {
        id: "b5-l3",
        title: "Birinchi Tibbiy Yordam & Evroprotokol",
        subtitle: "Jgut, yurak massaji va YTH da harakat",
        durationMin: 2,
        xpReward: 35,
        exercises: [
          {
            id: "b5-l3-e1",
            kind: "teach",
            tag: "Tibbiy yordam",
            title: "Arterial qon ketish: Jgut jarohatdan YUQORIGA!",
            body: "Yorqin qizil rangli arterial qon otilib chiqsa, jgut yurakka yaqin (jarohatdan yuqoriga) qo‘yiladi va qo‘yilgan vaqt yozib qo‘yiladi. Qishda 30 daqiqa, yozda maksimal 60 daqiqagacha ushlanadi. Yurak massaji nisbati: 30 ta bosish : 2 ta nafas!",
            highlightLabel: "Reanimatsiya",
            highlightValue: "30 bosish : 2 sun’iy nafas",
          },
          {
            id: "b5-l3-e2",
            kind: "match",
            prompt: "Tibbiy yordam va YTH me’yorlarini moslang:",
            pairs: [
              { id: "md1", left: "Jgut vaqti (Qishda)", right: "Max 30 daqiqa" },
              { id: "md2", left: "Jgut vaqti (Yozda)", right: "Max 60 daqiqa" },
              { id: "md3", left: "Yurak massaji nisbati", right: "30 bosish : 2 nafas" },
              { id: "md4", left: "Evroprotokol sharti", right: "Jabrlanuvchi yo‘qligi" },
            ],
            explanation: "Tan jarohati olgan inson bo‘lsa, Evroprotokol MUMKIN EMAS — albatta YPX va tez yordam chaqiriladi!",
          },
          {
            id: "b5-l3-e3",
            kind: "choice",
            prompt: "Qaysi holatda Evroprotokol orqali YPX xodimisiz YTH ni rasmiylashtirish TAQIQLANADI?",
            options: [
              "Faqat mashina bamperiga zarar yetganda",
              "Haydovchilar o‘zaro kelishganda",
              "YTH oqibatida tan jarohati olgan (jabrlangan) inson bo‘lsa",
            ],
            correctIndex: 2,
            explanation: "Jabrlanuvchi bo‘lgan YTH da YPX va tez yordam chaqirish hamda izlar daxlsizligini saqlash majburiy.",
          },
        ],
      },
    ],
  },
];
