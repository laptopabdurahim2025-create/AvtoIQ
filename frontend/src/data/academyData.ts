export interface AcademyChapter {
  id: string;
  title: string;
  readMinutes: number;
  summary: string;
  points: string[];
  checkQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface RoadMarkingItem {
  code: string;
  name: string;
  kind: "white" | "yellow" | "dashed" | "double" | "zebra" | "stop";
  meaning: string;
  rule: string;
}

export interface MjtkFineItem {
  article: string;
  title: string;
  bhmMin: number;
  bhmMax: number;
  notes: string;
}

export interface RegionPlateItem {
  codes: string;
  region: string;
}

export const ACADEMY_CHAPTERS: AcademyChapter[] = [
  {
    id: "general",
    title: "1. Haydovchining umumiy majburiyatlari va hujjatlar",
    readMinutes: 4,
    summary: "Hujjatlar ro‘yxati, xavfsizlik kamari, telefon va kunduzgi chiroqlar qoidalari.",
    points: [
      "Haydovchi yonida haydovchilik guvohnomasi, texpasport va majburiy sug‘urta polisini olib yurishi shart.",
      "Yengil avtomobilda haydovchi ham, old va orqa o‘rindiqlardagi barcha yo‘lovchilar ham xavfsizlik kamarini taqishlari shart.",
      "7 yoshgacha bolalar maxsus avtokresloda, 7–12 yoshdagilar ushlab turuvchi moslamada tashiladi.",
      "Sutkaning yorug‘ vaqtida ham barcha mexanik transportlarda kunduzgi yurish chiroqlari (DRL) yoki yaqinni yorituvchi chiroqlar yoqilgan bo‘lishi kerak.",
      "Harakatlanish vaqtida telefondan qo‘lda ushlab foydalanish taqiqlanadi (hands-free garnitura bundan mustasno).",
    ],
    checkQuestion: {
      question: "Sutkaning yorug‘ vaqtida aholi punktida harakatlanayotgan yengil avtomobilda qaysi chiroqlar yoqilgan bo‘lishi shart?",
      options: [
        "Hech qanday chiroq shart emas",
        "Yaqinni yorituvchi chiroqlar yoki kunduzgi yurish chiroqlari (DRL)",
        "Faqat uzoqni yorituvchi chiroqlar",
      ],
      correctIndex: 1,
      explanation: "O‘zbekiston YHQ ga ko‘ra kunduzi ham yaqinni yorituvchi yoki kunduzgi chiroqlar yoqilishi shart.",
    },
  },
  {
    id: "speeds",
    title: "2. Tezlik me’yorlari (20 dan 110 km/s gacha)",
    readMinutes: 4,
    summary: "Shahar, maktab atrofi, shahar tashqarisi va shatakka olish tezlik chegaralari.",
    points: [
      "Turar joy dahalari va yondosh hududlarda: maksimal 20 km/soat.",
      "Maktab va maktabgacha ta’lim muassasalari atrofida 300 metrgacha: maksimal 30 km/soat.",
      "Toshkent, Nukus va viloyat markazlarida (umumiy): maksimal 60 km/soat.",
      "Boshqa aholi punktlarida: maksimal 70 km/soat (maxsus belgilar bo‘lmasa).",
      "Aholi punktlaridan tashqarida yengil avtomobillar va 3,5 t gacha yuk mashinalari: 100 km/soat.",
      "Shaharlararo avtobuslar — 90 km/s; tirkamali yengil mashinalar va mototsikllar — 80 km/s.",
      "Mexanik transportni shatakka olishda: maksimal 50 km/soat.",
    ],
    checkQuestion: {
      question: "Maktab yoki bog‘chadan 250 metr masofada ruxsat etilgan maksimal tezlik qancha?",
      options: ["20 km/soat", "30 km/soat", "50 km/soat"],
      correctIndex: 1,
      explanation: "Ta’lim muassasalari atrofida 300 metrgacha masofada tezlik 30 km/soat dan oshmasligi shart.",
    },
  },
  {
    id: "parking",
    title: "3. To‘xtash va to‘xtab turish masofalari",
    readMinutes: 3,
    summary: "Chorraha, piyoda yo‘lagi, bekat va temir yo‘l kesishmalari masofalari.",
    points: [
      "Chorrahalarning qatnov qismi kesishmasidan kamida 5 metr narida to‘xtash ruxsat etiladi.",
      "Piyodalar o‘tish joylarida va ulardan oldin kamida 10 metr masofada to‘xtash taqiqlanadi.",
      "Yo‘nalishli transport bekatlaridan 15 metr doirasida to‘xtab turish taqiqlanadi.",
      "Temir yo‘l kesishmalariga 50 metrdan yaqin masofada to‘xtab turish taqiqlanadi.",
      "Avtomobil bilan qarama-qarshi sidirg‘a o‘q chizig‘i o‘rtasida kamida 3 metr kenglik qolishi shart.",
    ],
    checkQuestion: {
      question: "Piyodalar o‘tish joyidan oldin kamida necha metr masofada to‘xtash taqiqlanadi?",
      options: ["3 metr", "5 metr", "10 metr"],
      correctIndex: 2,
      explanation: "Yangi YHQ ga binoan piyodalar ko‘rinishini to‘smaslik uchun 10 metr masofa saqlanadi.",
    },
  },
  {
    id: "intersections",
    title: "4. Chorrahalardan o‘tish ustuvorligi",
    readMinutes: 5,
    summary: "Tartibga soluvchi, svetofor, asosiy yo‘l va o‘ng qo‘l qoidasi.",
    points: [
      "Ierarxiya: Tartibga soluvchi > Svetofor > Imtiyoz belgilari > Teng ahamiyatli qoida (o‘ng qo‘l).",
      "Miltillovchi sariq svetofor chorraha tartibga solinmaganini bildiradi — imtiyoz belgilari ishlaydi.",
      "Yashil chiroqda chapga buriluvchi haydovchi qarama-qarshidan to‘g‘riga va o‘ngga kelayotganlarga yo‘l beradi.",
      "Asosiy qizil bilan yongan qo‘shimcha yashil strelkada boshqa yo‘nalishdagilarga yo‘l berish shart.",
      "Tirbandlik tufayli chorrahada to‘xtab ko‘ndalang harakatga xalaqit beradigan bo‘lsa, chorrahaga kirish taqiqlanadi.",
    ],
    checkQuestion: {
      question: "Qizil svetofor va qo‘shimcha yashil o‘ng strelka birga yonganda haydovchi nima qilishi kerak?",
      options: [
        "Ustunlikka ega bo‘lib to‘xtamasdan buriladi",
        "Boshqa yo‘nalishlardan kelayotgan transportlarga yo‘l berib keyin buriladi",
        "Harakatlanishi taqiqlanadi",
      ],
      correctIndex: 1,
      explanation: "Qo‘shimcha strelka asosiy qizil bilan yonsa, ruxsat bor, lekin ustunlik yo‘q — yo‘l berish shart.",
    },
  },
  {
    id: "overtaking",
    title: "5. Quvib o‘tish va qarama-qarshi bo‘lakka chiqish",
    readMinutes: 4,
    summary: "Quvib o‘tish taqiqlangan joylar va 100 metrlik xavfsizlik chegarasi.",
    points: [
      "Quvib o‘tishdan oldin qarama-qarshi bo‘lak bo‘shligiga va orqadagi mashina quvib o‘tishni boshlamaganiga ishonch hosil qiling.",
      "Piyodalar o‘tish joylarida (piyoda bor-yo‘qligidan qat’i nazar) quvib o‘tish taqiqlanadi.",
      "Temir yo‘l kesishmalarida va ulargacha 100 metrdan kam masofada quvib o‘tish taqiqlanadi.",
      "Ko‘priklar, estakadalar, tunnellarda va tepalik oxirida quvib o‘tish mumkin emas.",
    ],
    checkQuestion: {
      question: "Temir yo‘l kesishmasiga necha metrdan kam masofa qolganda quvib o‘tish taqiqlanadi?",
      options: ["50 metr", "100 metr", "150 metr"],
      correctIndex: 1,
      explanation: "Temir yo‘l kesishmasigacha 100 metr masofada va kesishmaning o‘zida quvib o‘tish taqiqlanadi.",
    },
  },
  {
    id: "lights_signals",
    title: "6. Tashqi yoritish chiroqlari va tovush signallari",
    readMinutes: 3,
    summary: "Uzoq chiroqni 150 metrda o‘chirish, tuman va avariya signalizatsiyasi.",
    points: [
      "Qarama-qarshi transport vositasigacha 150 metrdan kam masofa qolganda uzoq chiroq (dalniy) yaqiniga o‘tkaziladi.",
      "Oldindagi haydovchining ko‘zini ko‘zgu orqali qamashtiradigan bo‘lsa, uzoqroqdan ham yaqin chiroqqa o‘tiladi.",
      "Aholi punktlarida tovush signali faqat YTH ning oldini olish uchun beriladi.",
      "Yo‘l yoqasida majburiy to‘xtaganda avariya chirog‘i yoqiladi va avariya to‘xtash belgisi (aholi punktida 15 m, tashqarida 30 m) qo‘yiladi.",
    ],
    checkQuestion: {
      question: "Aholi punktidan tashqarida majburiy to‘xtaganda avariya belgisi kamida necha metr masofaga qo‘yiladi?",
      options: ["15 metr", "30 metr", "50 metr"],
      correctIndex: 1,
      explanation: "Aholi punktida kamida 15 m, aholi punktidan tashqarida esa tezlik yuqori bo‘lgani uchun kamida 30 m masofaga qo‘yiladi.",
    },
  },
  {
    id: "towing",
    title: "7. Shatakka olish va yuk/odam tashish",
    readMinutes: 3,
    summary: "Egiluvchan va qattiq ulagich uzunliklari, qishki sharoit cheklovlari.",
    points: [
      "Egiluvchan ulagich (tros) uzunligi 4 metrdan 6 metrgacha bo‘lib, har bir metriga qizil-oq bayroqcha taqiladi.",
      "Qattiq ulagich (scepka) uzunligi 4 metrdan oshmasligi shart.",
      "Sirpanchiq (yaxmalak) yo‘lda egiluvchan ulagichda shatakka olish TAQIQLANADI.",
      "Tormoz va rul tizimi nosoz mashinani egiluvchan ulagichda tortish mumkin emas.",
    ],
    checkQuestion: {
      question: "Egiluvchan ulagich (tros) yordamida shatakka olishda ulagich uzunligi qancha bo‘lishi kerak?",
      options: ["2–3 metr", "4–6 metr", "8–10 metr"],
      correctIndex: 1,
      explanation: "Egiluvchan ulagich uzunligi aniq 4 dan 6 metrgacha bo‘lishi va bayroqchalar bilan belgilanishi shart.",
    },
  },
  {
    id: "tires_tech",
    title: "8. Texnik holat, shinalar va taqiqlovchi nosozliklar",
    readMinutes: 3,
    summary: "Protektor qoldig‘i (1.6 mm), tormoz va rul lyufti.",
    points: [
      "Yengil avtomobil shinalari protektorining minimal chuqurligi: kamida 1,6 mm.",
      "Avtobuslar uchun — 2,0 mm; yuk mashinalari — 1,0 mm; mototsikllar — 0,8 mm.",
      "Yengil avtomobil rul boshqaruvi yig‘indi lyufti 10° dan oshmasligi kerak.",
      "Tormoz tizimi ishlamayotgan yoki yomg‘ir paytida haydovchi tomonidagi oyna tozalagichi buzilgan mashinada yurish taqiqlanadi.",
    ],
    checkQuestion: {
      question: "Yengil avtomobil shinalari protektor naqshining qoldiq balandligi kamida necha mm bo‘lishi shart?",
      options: ["0.8 mm", "1.6 mm", "3.0 mm"],
      correctIndex: 1,
      explanation: "Yengil avtomobillar (M1 toifa) uchun minimal protektor qoldig‘i 1,6 mm ni tashkil qiladi.",
    },
  },
  {
    id: "pedestrians_rail",
    title: "9. Piyodalar, velosipedchilar va temir yo‘l kesishmalari",
    readMinutes: 4,
    summary: "Zebrada to‘xtash, ko‘zi ojiz piyodalar va shlagbaum qoidalari.",
    points: [
      "Oq hassa ko‘targan ko‘zi ojiz piyodaga har qanday joyda yo‘l berish shart.",
      "Agar qo‘shni qatordagi mashina piyoda yo‘lagi oldida sekinlasa yoki to‘xtasa, siz ham to‘xtashingiz shart.",
      "Temir yo‘l kesishmasida to‘xtab qolganda: yo‘lovchilarni tushirib, 2 kishini 1000 metr masofaga poyezdni ogohlantirishga yuboring.",
      "Shlagbaum yopila boshlaganda kesishmaga kirish qat’iy taqiqlanadi.",
    ],
    checkQuestion: {
      question: "Oq hassa ushlagan piyoda yo‘ldan o‘tmoqchi bo‘lsa haydovchi nima qilishi shart?",
      options: [
        "Faqat piyodalar o‘tish joyida yo‘l beradi",
        "Yo‘lning istalgan joyida to‘xtab yo‘l beradi",
        "Tovush signali berib o‘tib ketadi",
      ],
      correctIndex: 1,
      explanation: "Ko‘zi ojiz piyodalarga yo‘lning barcha qismlarida, belgidan qat’i nazar yo‘l beriladi.",
    },
  },
  {
    id: "highway",
    title: "10. Avtomagistrallarda harakatlanish (5.1 belgisi)",
    readMinutes: 3,
    summary: "Taqiqlangan texnika, orqaga yurish va texnologik uzilishlar.",
    points: [
      "Avtomagistralda piyodalar, velosipedlar, mopedlar va tezligi 40 km/s dan past mashinalarga kirish TAQIQLANADI.",
      "3,5 tonnadan og‘ir yuk mashinalari ikkinchi bo‘lakdan nariga (chapga) chiqishi taqiqlanadi.",
      "Ajratuvchi bo‘lakdagi texnologik uzilishlardan qayrilib olish va orqaga yurish TAQIQLANADI.",
      "To‘xtash faqat 5.15 / 6.11 maxsus dam olish maydonlaridagina ruxsat etiladi.",
    ],
    checkQuestion: {
      question: "Avtomagistralda orqaga yurish (zadniy xod) ruxsat etiladimi?",
      options: [
        "Yo‘l chetida sekin yurish mumkin",
        "Butun avtomagistral bo‘ylab qat’iy taqiqlanadi",
        "Faqat tunda ruxsat etiladi",
      ],
      correctIndex: 1,
      explanation: "Avtomagistral bo‘ylab orqaga yurish va texnologik uzilishlardan burilish qat’iy taqiqlanadi.",
    },
  },
  {
    id: "first_aid",
    title: "11. Birinchi tibbiy yordam asoslari",
    readMinutes: 4,
    summary: "Qon ketishini to‘xtatish, jgut va yurak-o‘pka reanimatsiyasi.",
    points: [
      "Arterial qon ketganda (yorqin qizil, otilib chiqsa) jgut jarohatdan YUQORIGA (yurakka yaqin) qo‘yiladi.",
      "Jgut qo‘yilgan vaqt qog‘ozga aniq yozilib, ko‘rinadigan joyga qistiriladi: yozda 1 soat, qishda 30 daqiqadan oshmasin.",
      "Vena qon ketganda (to‘q qizil, oqib chiqsa) bosuvchi bog‘lam qo‘yiladi.",
      "Yurak massaji nisbati: 30 marta ko‘krak bosish va 2 marta sun’iy nafas (100–120 zarba/daq).",
    ],
    checkQuestion: {
      question: "Arterial qon ketishda jgut qish vaqtida maksimal necha daqiqaga qo‘yiladi?",
      options: ["15 daqiqa", "30 daqiqa", "2 soat"],
      correctIndex: 1,
      explanation: "Sovuq havoda to‘qimalar tez muzlashi sababli jgut maksimal 30 daqiqagacha qo‘yiladi (yozda 60 daqiqa).",
    },
  },
  {
    id: "documents_eco",
    title: "12. Yo‘l-transport hodisasi (YTH) va Evroprotokol",
    readMinutes: 3,
    summary: "YTH sodir bo‘lganda harakatlar ketma-ketligi va Evroprotokol shartlari.",
    points: [
      "YTH sodir bo‘lganda darhol to‘xtang, avariya chirog‘ini yoqing va belgini qo‘ying.",
      "Jabrlanganlar bo‘lmasa, 2 tomon rozi bo‘lsa va sug‘urta amal qilsa — YPX xodimisiz Evroprotokol rasmiylashtirish mumkin.",
      "Jabrlanuvchi bo‘lsa — tez yordam va YPX chaqiring, izlar va buyumlarni joyidan qo‘zg‘atmang.",
    ],
    checkQuestion: {
      question: "Qaysi holatda Evroprotokol orqali YPX chaqirmasdan YTH ni rasmiylashtirish mumkin emas?",
      options: [
        "Ikkala avtomobilga faqat moddiy zarar yetganda",
        "Jabrlangan (tan jarohati olgan) inson bo‘lganda",
        "Har ikki haydovchi aybdorlik bo‘yicha kelishganda",
      ],
      correctIndex: 1,
      explanation: "Tan jarohati yoki jabrlangan shaxs bo‘lganda YPX va tez yordam chaqirish majburiy!",
    },
  },
];

export const ROAD_MARKINGS: RoadMarkingItem[] = [
  {
    code: "1.1",
    name: "Qalin sidirg‘a chiziq",
    kind: "white",
    meaning: "Qarama-qarshi oqimlarni ajratadi yoki xavfli joyda bo‘lak chegarasini belgilaydi.",
    rule: "Kesib o‘tish va ustida yurish QAT’IY TAQIQLANADI.",
  },
  {
    code: "1.2",
    name: "Yo‘l chetini belgilovchi sidirg‘a",
    kind: "white",
    meaning: "Qatnov qismining chetini ko‘rsatadi.",
    rule: "O‘ng tomondan kesib yo‘l yoqasida to‘xtashga ruxsat beriladi (avtomagistraldan tashqari).",
  },
  {
    code: "1.3",
    name: "Ikki parallel sidirg‘a chiziq",
    kind: "double",
    meaning: "4 va undan ortiq bo‘lakli yo‘llarda qarama-qarshi yo‘nalishlarni ajratadi.",
    rule: "Hech qanday holatda kesib o‘tish mumkin emas.",
  },
  {
    code: "1.4",
    name: "Sariq sidirg‘a chiziq",
    kind: "yellow",
    meaning: "Yo‘l chetiga yoki bordyurga chiziladi — to‘xtash taqiqlangan hudud.",
    rule: "3.27 belgisi bilan birga yoki yakka holda to‘xtashni taqiqlaydi.",
  },
  {
    code: "1.5",
    name: "Uzuq-uzuq oq chiziq",
    kind: "dashed",
    meaning: "Bo‘laklarni yoki qarama-qarshi oqimlarni ajratadi.",
    rule: "Har ikki tomondan kesib o‘tish va quvib o‘tishga RUXSAT BERILADI.",
  },
  {
    code: "1.10",
    name: "Sariq uzuq-uzuq chiziq",
    kind: "yellow",
    meaning: "To‘xtab turish taqiqlangan joyni bildiradi (3.28 belgisi kabi).",
    rule: "Qisqa vaqtga yo‘lovchi tushirish/chiqarish uchun to‘xtash mumkin, lekin to‘xtab turish TAQIQLANADI.",
  },
  {
    code: "1.11",
    name: "Sidirg‘a + uzuq chiziq yonma-yon",
    kind: "double",
    meaning: "Bir tomondan kesishga ruxsat, ikkinchi tomondan taqiqlaydi.",
    rule: "Faqat uzuq-uzuq chiziq tomondan kesib o‘tish mumkin.",
  },
  {
    code: "1.12",
    name: "To‘xtash chizig‘i (Stop-liniya)",
    kind: "stop",
    meaning: "2.5 STOP belgisi yoki qizil svetofor oldida to‘xtash joyini ko‘rsatadi.",
    rule: "Old g‘ildiraklar yoki bamper ushbu chiziqni bosib o‘tmasligi shart.",
  },
  {
    code: "1.14.1",
    name: "Piyodalar o‘tish joyi («Zebra»)",
    kind: "zebra",
    meaning: "Tartibga solinmagan piyodalar o‘tish joyi.",
    rule: "Piyodalarga yo‘l berish shart; bu hududda quvib o‘tish va orqaga yurish taqiqlanadi.",
  },
];

export const MJTK_FINES: MjtkFineItem[] = [
  {
    article: "125-modda (1-qism)",
    title: "Xavfsizlik kamarini taqmaslik",
    bhmMin: 0.5,
    bhmMax: 0.5,
    notes: "Haydovchi va yo‘lovchilar kamar taqishi shart.",
  },
  {
    article: "125-modda (2-qism)",
    title: "Hujjatsiz (guvohnoma/texpasport/sug‘urtasiz) boshqarish",
    bhmMin: 1,
    bhmMax: 1,
    notes: "ID-karta mavjud bo‘lganda jismoniy hujjat talab qilinmasligi holatlari alohida ko‘riladi.",
  },
  {
    article: "128³-modda (1-qism)",
    title: "Tezlikni 20 km/soatgacha oshirish",
    bhmMin: 1,
    bhmMax: 1,
    notes: "Radar qayd etishida 5 km/s xatolik chegarasi chegirib tashlanadi.",
  },
  {
    article: "128³-modda (2-qism)",
    title: "Tezlikni 20 dan 40 km/soatgacha oshirish",
    bhmMin: 5,
    bhmMax: 5,
    notes: "Jiddiy tezlik oshirish.",
  },
  {
    article: "128³-modda (3-qism)",
    title: "Tezlikni 40 km/soatdan ortiq oshirish",
    bhmMin: 9,
    bhmMax: 9,
    notes: "O‘ta xavfli qoidabuzarlik.",
  },
  {
    article: "128⁴-modda",
    title: "Svetoforning taqiqlovchi chirog‘idan o‘tish",
    bhmMin: 2,
    bhmMax: 2,
    notes: "Stop-chiziqni bosish ham shu tarkibda ko‘rilishi mumkin.",
  },
  {
    article: "128¹-modda",
    title: "Harakatlanish vaqtida qo‘lda telefondan foydalanish",
    bhmMin: 3,
    bhmMax: 3,
    notes: "Hands-free garnituralar bundan mustasno.",
  },
  {
    article: "128⁵-modda (2-qism)",
    title: "Qarama-qarshi bo‘lakka chiqish (avariya holati)",
    bhmMin: 10,
    bhmMax: 10,
    notes: "YTH xavfi tug‘dirganda yuqori jarima.",
  },
  {
    article: "128⁶-modda",
    title: "To‘xtash va to‘xtab turish qoidasini buzish",
    bhmMin: 2,
    bhmMax: 2,
    notes: "3.27 belgisi ostida qoldirish.",
  },
  {
    article: "131-modda",
    title: "Mast holatda transport boshqarish",
    bhmMin: 25,
    bhmMax: 40,
    notes: "1,5 yildan 3 yilgacha haydovchilik huquqidan mahrum qilish bilan.",
  },
];

export const UZ_PLATE_REGIONS: RegionPlateItem[] = [
  { codes: "01 – 09", region: "Toshkent shahri" },
  { codes: "10 – 19", region: "Toshkent viloyati" },
  { codes: "20 – 24", region: "Sirdaryo viloyati" },
  { codes: "25 – 29", region: "Jizzax viloyati" },
  { codes: "30 – 39", region: "Samarqand viloyati" },
  { codes: "40 – 49", region: "Farg‘ona viloyati" },
  { codes: "50 – 59", region: "Namangan viloyati" },
  { codes: "60 – 69", region: "Andijon viloyati" },
  { codes: "70 – 74", region: "Qashqadaryo viloyati" },
  { codes: "75 – 79", region: "Surxondaryo viloyati" },
  { codes: "80 – 84", region: "Buxoro viloyati" },
  { codes: "85 – 89", region: "Navoiy viloyati" },
  { codes: "90 – 94", region: "Xorazm viloyati" },
  { codes: "95 – 99", region: "Qoraqalpog‘iston Respublikasi" },
];
