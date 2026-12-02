export type IntersectionCategory =
  | "all"
  | "equal"
  | "priority"
  | "lights"
  | "tram"
  | "roundabout"
  | "special";

export interface SimVehicle {
  id: string;
  label: string;
  kind: "car" | "tram" | "bus" | "ambulance" | "truck";
  color: string;
  startX: number;
  startY: number;
  rot: number;
  endX: number;
  endY: number;
  endRot: number;
  signal?: "left" | "right" | "none";
  passOrder: number; // 1 = goes first, 2 = goes second, etc. (same number = simultaneous safe movement)
}

export interface SimScenario {
  id: string;
  category: Exclude<IntersectionCategory, "all">;
  title: string;
  subtitle: string;
  question: string;
  explanation: string;
  ruleRef: string;
  roadType: "cross" | "t_junction" | "roundabout" | "tram_cross";
  signSummary?: string;
  trafficLight?: {
    vertical: "green" | "red" | "amber";
    horizontal: "green" | "red" | "amber";
    note?: string;
  };
  regulatorPose?: "side" | "front_chest" | "right_arm" | "hand_up";
  vehicles: SimVehicle[];
}

export const INTERSECTION_CATEGORIES: Array<{
  key: IntersectionCategory;
  label: string;
}> = [
  { key: "all", label: "Barcha vaziyatlar (30)" },
  { key: "equal", label: "Teng ahamiyatli (5)" },
  { key: "priority", label: "Imtiyoz belgilari (6)" },
  { key: "lights", label: "Svetofor & Seksiya (5)" },
  { key: "tram", label: "Tramvay ustuvorligi (4)" },
  { key: "roundabout", label: "Aylanma harakat (4)" },
  { key: "special", label: "Tartibga soluvchi & Maxsus (6)" },
];

export const INTERSECTION_SCENARIOS: SimScenario[] = [
  // ===== 1. EQUAL INTERSECTIONS (5) =====
  {
    id: "eq_1",
    category: "equal",
    title: "1. Teng ahamiyatli chorrahada ikki avtomobil",
    subtitle: "Belgilar va svetofor yo‘q — o‘ng qo‘l qoidasi",
    question: "Yashil avtomobil to‘g‘riga, ko‘k avtomobil esa chapdan kelib to‘g‘riga yurmoqchi. Qaysi biri 1-o‘tadi?",
    explanation: "Teng ahamiyatli yo‘llar kesishmasida haydovchi o‘ng tomondan yaqinlashib kelayotgan transport vositasiga yo‘l berishi shart. Ko‘k avtomobilga nisbatan yashil avtomobil o‘ng tomonda turibdi.",
    ruleRef: "YHQ 104-band (Teng ahamiyatli chorraha)",
    roadType: "cross",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 205, startY: 135, rot: -90, endX: 55, endY: 135, endRot: -90, signal: "none", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 145, startY: 205, rot: 0, endX: 145, endY: 45, endRot: 0, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "eq_2",
    category: "equal",
    title: "2. Teng ahamiyatli chorrahada chapga burilish",
    subtitle: "Qarama-qarshi yo‘nalishdan kelish",
    question: "Pastdan kelayotgan Sariq avtomobil chapga burilmoqchi, tepadan Ko‘k avtomobil to‘g‘riga kelmoqda. O‘tish tartibini belgilang.",
    explanation: "Teng ahamiyatli chorrahada chapga burilayotgan haydovchi qarama-qarshi yo‘nalishdan to‘g‘riga yoki o‘ngga harakatlanayotgan transportlarga yo‘l berishi shart.",
    ruleRef: "YHQ 105-band",
    roadType: "cross",
    vehicles: [
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 112, startY: 52, rot: 180, endX: 112, endY: 215, endRot: 180, signal: "none", passOrder: 1 },
      { id: "amber", label: "Sariq", kind: "car", color: "#F59E0B", startX: 148, startY: 205, rot: 0, endX: 48, endY: 112, endRot: -90, signal: "left", passOrder: 2 },
    ],
  },
  {
    id: "eq_3",
    category: "equal",
    title: "3. Teng ahamiyatli chorrahada uchta mashina",
    subtitle: "Ketma-ket o‘ng qo‘lni bo‘shatish",
    question: "Uchta avtomobil teng ahamiyatli chorrahaga bir vaqtda keldi (barchasi to‘g‘riga). O‘tish tartibini 1 → 2 → 3 ko‘rinishida belgilang.",
    explanation: "Qizil avtomobilning o‘ng tomoni bo‘sh — shuning uchun 1-bo‘lib Qizil o‘tadi. Keyin Sariqning o‘ng tomoni bo‘shaydi — 2-bo‘lib Sariq o‘tadi, oxirida Ko‘k harakatlanadi.",
    ruleRef: "YHQ 104-band",
    roadType: "cross",
    vehicles: [
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 205, startY: 112, rot: -90, endX: 48, endY: 112, endRot: -90, signal: "none", passOrder: 1 },
      { id: "amber", label: "Sariq", kind: "car", color: "#F59E0B", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 2 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 3 },
    ],
  },
  {
    id: "eq_4",
    category: "equal",
    title: "4. «T» shaklidagi teng ahamiyatli chorraha",
    subtitle: "Asosiy yo‘l belgisi yo‘q",
    question: "T-chorrahada Ko‘k avtomobil chapdan to‘g‘riga, Yashil avtomobil esa pastdan o‘ngga burilmoqchi. Kim birinchi o‘tadi?",
    explanation: "Belgilar bo‘lmagan T-chorrahada ham «o‘ng qo‘l» qoidasi ishlaydi: Ko‘k avtomobilning o‘ng tomonida Yashil turgani uchun Ko‘k yo‘l beradi, 1-Yashil o‘tadi.",
    ruleRef: "YHQ 104-band",
    roadType: "t_junction",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 215, endY: 148, endRot: 90, signal: "right", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "eq_5",
    category: "equal",
    title: "5. Qarama-qarshi o‘ngga vs chapga burilish",
    subtitle: "Trayektoriyalar bir nuqtada kesishadi",
    question: "Yashil o‘ngga, Qizil qarama-qarshidan chapga (bitta yo‘lga) burilmoqda. Qaysi biri birinchi kiradi?",
    explanation: "O‘ngga burilayotgan Yashil avtomobil uchun qarama-qarshidan chapga burilayotgan mashina xalaqit bermasligi kerak — chapga buriluvchi Qizil yo‘l berishi shart.",
    ruleRef: "YHQ 105-band",
    roadType: "cross",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 215, endY: 148, endRot: 90, signal: "right", passOrder: 1 },
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 112, startY: 55, rot: 180, endX: 215, endY: 148, endRot: 90, signal: "left", passOrder: 2 },
    ],
  },

  // ===== 2. PRIORITY SIGNS (6) =====
  {
    id: "pr_1",
    category: "priority",
    title: "6. 2.1 «Asosiy yo‘l» vs 2.4 «Yo‘l bering»",
    subtitle: "To‘g‘ri kesishma",
    question: "Yashil avtomobil 2.1 «Asosiy yo‘l»da, Ko‘k esa 2.4 «Yo‘l bering» belgisi ostida turibdi. O‘tish tartibini belgilang.",
    explanation: "Asosiy yo‘lda harakatlanayotgan Yashil avtomobil ikkinchi darajali yo‘ldagi Ko‘k avtomobilga nisbatan mutlaq ustunlikka ega.",
    ruleRef: "YHQ 101-band (2.1 va 2.4 belgilari)",
    roadType: "cross",
    signSummary: "Vertikal: 2.1 Asosiy yo‘l | Gorizontal: 2.4 Yo‘l bering",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "pr_2",
    category: "priority",
    title: "7. 8.13 «Asosiy yo‘l yo‘nalishi» — o‘ngga burilish",
    subtitle: "Asosiy yo‘l pastdan o‘ngga qayriladi",
    question: "Asosiy yo‘l pastdan (Yashil) o‘ngga (Qizil) ketadi. Ko‘k ikkinchi darajali yo‘ldan kelmoqda. O‘tish tartibi qanday?",
    explanation: "Avval asosiy yo‘ldagi Yashil va Qizil o‘zaro hal qiladi: Qizil Yashilga nisbatan o‘ng tomonda bo‘lgani uchun 1-Qizil, 2-Yashil o‘tadi, 3-bo‘lib ikkinchi darajadagi Ko‘k harakatlanadi.",
    ruleRef: "YHQ 102-band (8.13 qo‘shimcha belgisi)",
    roadType: "cross",
    signSummary: "Asosiy yo‘l: Pastdan ↔ O‘ngga (Yashil & Qizil asosiy yo‘lda)",
    vehicles: [
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 205, startY: 112, rot: -90, endX: 48, endY: 112, endRot: -90, signal: "none", passOrder: 1 },
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 48, endY: 112, endRot: -90, signal: "left", passOrder: 2 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 112, startY: 55, rot: 180, endX: 112, endY: 215, endRot: 180, signal: "none", passOrder: 3 },
    ],
  },
  {
    id: "pr_3",
    category: "priority",
    title: "8. 8.13 bilan ikki ikkinchi darajali mashina",
    subtitle: "Asosiy yo‘l chapdan pastga buriladi",
    question: "Asosiy yo‘lda faqat Ko‘k turibdi. Sariq va Qizil esa ikkinchi darajali yo‘lda. Uchala mashinaning tartibini toping.",
    explanation: "1-bo‘lib asosiy yo‘ldagi Ko‘k o‘tadi. Qolgan ikkinchi darajali yo‘ldagi Qizil (o‘ngda) va Sariq o‘ng qo‘l qoidasiga ko‘ra harakatlanadi: 2-Qizil, 3-Sariq.",
    ruleRef: "YHQ 102-104-bandlar",
    roadType: "cross",
    signSummary: "Asosiy yo‘l: Chap ↔ Past (Ko‘k asosiy yo‘lda)",
    vehicles: [
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 112, endY: 215, endRot: 180, signal: "right", passOrder: 1 },
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 205, startY: 112, rot: -90, endX: 48, endY: 112, endRot: -90, signal: "none", passOrder: 2 },
      { id: "amber", label: "Sariq", kind: "car", color: "#F59E0B", startX: 112, startY: 55, rot: 180, endX: 112, endY: 215, endRot: 180, signal: "none", passOrder: 3 },
    ],
  },
  {
    id: "pr_4",
    category: "priority",
    title: "9. 2.5 «To‘xtamasdan harakatlanish taqiqlangan» (STOP)",
    subtitle: "STOP chizig‘i va imtiyoz",
    question: "Yuk mashinasi 2.5 «STOP» belgisi qarshisida, Yashil avtomobil esa asosiy yo‘lda to‘g‘riga ketmoqda. Kim 1-o‘tadi?",
    explanation: "2.5 belgisi haydovchiga stop-chiziq oldida majburiy to‘xtab, asosiy yo‘ldan kelayotgan Yashil avtomobilga yo‘l berishni buyuradi.",
    ruleRef: "YHQ 2.5 belgisi talablari",
    roadType: "cross",
    signSummary: "Gorizontalda 2.5 STOP | Vertikal 2.1 Asosiy yo‘l",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 1 },
      { id: "truck", label: "Yuk", kind: "truck", color: "#F97316", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "pr_5",
    category: "priority",
    title: "10. Tor ko‘prikda 2.6 va 2.7 belgilari",
    subtitle: "Qarama-qarshi ustunlik",
    question: "Ko‘prikka kirishda Yashilga 2.7 «Qarama-qarshi harakat ustunligi», Ko‘kka 2.6 «Qarama-qarshi harakatning ustunligi» belgisi qo‘yilgan. Kim o‘tadi?",
    explanation: "2.7 belgisi ko‘k fonda oq strelka bo‘lib, sizga ustunlik beradi — 1-Yashil o‘tadi. 2.6 belgisi qizil hoshiyali bo‘lib yo‘l berishni talab qiladi — 2-Ko‘k.",
    ruleRef: "YHQ 2.6 va 2.7 belgilari",
    roadType: "t_junction",
    signSummary: "Yashilda 2.7 (oq strelka ustun) | Ko‘kda 2.6 (qizil strelka yo‘l beradi)",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 205, startY: 112, rot: -90, endX: 48, endY: 112, endRot: -90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "pr_6",
    category: "priority",
    title: "11. Asosiy yo‘lda qayrilib olish (U-turn)",
    subtitle: "Qarama-qarshi kelayotgan ham asosiy yo‘lda",
    question: "Yashil avtomobil asosiy yo‘lda qayrilib olmoqda, Qizil esa asosiy yo‘lda to‘g‘riga kelmoqda. Kim 1-o‘tadi?",
    explanation: "Ikkisi ham asosiy yo‘lda bo‘lganda, qayrilib olayotgan (yoki chapga burilayotgan) Yashil qarama-qarshidan to‘g‘riga kelayotgan Qizilga yo‘l berishi shart.",
    ruleRef: "YHQ 105-band",
    roadType: "cross",
    signSummary: "Ikkalasi ham 2.1 Asosiy yo‘lda",
    vehicles: [
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 112, startY: 55, rot: 180, endX: 112, endY: 215, endRot: 180, signal: "none", passOrder: 1 },
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 112, endY: 215, endRot: 180, signal: "left", passOrder: 2 },
    ],
  },

  // ===== 3. TRAFFIC LIGHTS (5) =====
  {
    id: "lt_1",
    category: "lights",
    title: "12. Svetofor va «Asosiy yo‘l» belgisi birga!",
    subtitle: "Svetofor imtiyoz belgilarini bekor qiladi",
    question: "Yashilga svetoforning yashil chirog‘i yongan, lekin uning ustida 2.4 «Yo‘l bering» belgisi turibdi. Ko‘kda qizil chiroq, ammo 2.1 «Asosiy yo‘l». Kim o‘tadi?",
    explanation: "Ishlab turgan svetofor signallari imtiyoz belgilarining amal qilishini bekor qiladi! Yashil svetofor bo‘lgani uchun 1-Yashil o‘tadi, Ko‘k qizil chiroqda kutadi.",
    ruleRef: "YHQ 99-band (Tartibga solingan chorraha)",
    roadType: "cross",
    signSummary: "Svetofor faol — 2.1 va 2.4 belgilari amal qilmaydi",
    trafficLight: { vertical: "green", horizontal: "red" },
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "lt_2",
    category: "lights",
    title: "13. Yashil chiroqda chapga burilish",
    subtitle: "Qarama-qarshi to‘g‘riga kelayotganga yo‘l berish",
    question: "Svetoforning yashil chirog‘ida Yashil chapga burilmoqda, Ko‘k qarama-qarshidan to‘g‘riga kelmoqda, Qizil esa qizil chiroqda kutmoqda. Tartibni belgilang.",
    explanation: "1-Ko‘k to‘g‘riga o‘tadi; 2-Yashil qarama-qarshini o‘tkazib yuborgach chapga buriladi; 3-Qizil o‘z navbatini (yashil yonishini) kutadi.",
    ruleRef: "YHQ 100-band",
    roadType: "cross",
    trafficLight: { vertical: "green", horizontal: "red" },
    vehicles: [
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 112, startY: 55, rot: 180, endX: 112, endY: 215, endRot: 180, signal: "none", passOrder: 1 },
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 48, endY: 112, endRot: -90, signal: "left", passOrder: 2 },
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 205, startY: 112, rot: -90, endX: 48, endY: 112, endRot: -90, signal: "none", passOrder: 3 },
    ],
  },
  {
    id: "lt_3",
    category: "lights",
    title: "14. Qo‘shimcha seksiya + Asosiy Qizil chiroq",
    subtitle: "O‘ngga qo‘shimcha yashil strelka yongan",
    question: "Avtobus asosiy qizil chiroqda qo‘shimcha o‘ng strelkaga burilmoqda. Ko‘k esa asosiy yashil chiroqda to‘g‘riga kelmoqda. Kim 1-o‘tadi?",
    explanation: "Asosiy qizil chiroq bilan birga yongan qo‘shimcha strelka bo‘yicha harakatlanayotgan haydovchi boshqa yo‘nalishlardan kelayotgan transportlarga (Ko‘kka) yo‘l berishi SHART!",
    ruleRef: "YHQ 100-band (Qo‘shimcha seksiya)",
    roadType: "cross",
    trafficLight: { vertical: "red", horizontal: "green", note: "Pastki Avtobusda qizil + o‘ng strelka" },
    vehicles: [
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 1 },
      { id: "bus", label: "Avtobus", kind: "bus", color: "#F59E0B", startX: 148, startY: 205, rot: 0, endX: 215, endY: 148, endRot: 90, signal: "right", passOrder: 2 },
    ],
  },
  {
    id: "lt_4",
    category: "lights",
    title: "15. Miltillovchi sariq svetofor + Imtiyoz belgilari",
    subtitle: "Chorraha tartibga solinmagan holatga o‘tdi",
    question: "Svetofor miltillovchi sariq rejimda! Yashil 2.4 «Yo‘l bering», Sariq esa 2.1 «Asosiy yo‘l»da turibdi. Kim 1-o‘tadi?",
    explanation: "Miltillovchi sariq chiroq chorraha tartibga solinmaganini bildiradi va endi imtiyoz belgilari kuchga kiradi! Shuning uchun 2.1 Asosiy yo‘ldagi Sariq 1-o‘tadi.",
    ruleRef: "YHQ 32 & 99-bandlar",
    roadType: "cross",
    signSummary: "Svetofor miltillovchi SARIQ • Gorizontal 2.1 Asosiy yo‘l",
    trafficLight: { vertical: "amber", horizontal: "amber" },
    vehicles: [
      { id: "amber", label: "Sariq", kind: "car", color: "#F59E0B", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 1 },
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "lt_5",
    category: "lights",
    title: "16. Chorrahani tugallash qoidasi",
    subtitle: "Yashil chiroqda kirib ulgurgan avtomobil",
    question: "Qizil avtomobil yashil chiroqda chapga burilish uchun chorrahaga chiqib to‘xtadi va chiroq o‘zgardi. Ko‘kga yashil yondi. Tartibni belgilang.",
    explanation: "Chorrahadan o‘tishni boshlagan Qizil avtomobil svetofor ishorasidan qat’i nazar harakatini yakunlashi kerak; Ko‘k unga yo‘l berib chorrahani bo‘shatishini kutadi.",
    ruleRef: "YHQ 100-band (Chorrahani bo‘shatish)",
    roadType: "cross",
    trafficLight: { vertical: "red", horizontal: "green", note: "Qizil chorraha ichida turibdi" },
    vehicles: [
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 142, startY: 140, rot: -45, endX: 48, endY: 112, endRot: -90, signal: "left", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },

  // ===== 4. TRAM PRIORITY (4) =====
  {
    id: "tr_1",
    category: "tram",
    title: "17. Teng ahamiyatli chorrahada Tramvay",
    subtitle: "Belgilar yo‘q — tramvay vs avtomobil",
    question: "Tramvay o‘ngdan kelib to‘g‘riga (yoki burilib) ketmoqda, Qizil esa to‘g‘riga harakatlanmoqda. Kim 1-o‘tadi?",
    explanation: "Teng huquqli sharoitda (teng ahamiyatli chorraha yoki ikkisi ham asosiy yo‘lda bo‘lsa) tramvay yo‘nalishidan qat’i nazar relssiz transportlarga nisbatan ustunlikka ega.",
    ruleRef: "YHQ 104-band",
    roadType: "tram_cross",
    vehicles: [
      { id: "tram", label: "Tramvay", kind: "tram", color: "#F59E0B", startX: 70, startY: 140, rot: 90, endX: 220, endY: 140, endRot: 90, signal: "none", passOrder: 1 },
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "tr_2",
    category: "tram",
    title: "18. Ikkinchi darajali yo‘ldagi Tramvay",
    subtitle: "Avtomobil 2.1 Asosiy yo‘lda!",
    question: "Tramvay 2.4 «Yo‘l bering» belgisi ostida, Ko‘k avtomobil esa 2.1 «Asosiy yo‘l»da kelmoqda. Kim 1-o‘tadi?",
    explanation: "Tramvay ham imtiyoz belgilariga bo‘ysunadi! Asosiy yo‘ldagi Ko‘k avtomobil 1-o‘tadi, ikkinchi darajali yo‘ldagi Tramvay yo‘l beradi.",
    ruleRef: "YHQ 101-band",
    roadType: "tram_cross",
    signSummary: "Ko‘k 2.1 Asosiy yo‘lda | Tramvay 2.4 Yo‘l beringda",
    vehicles: [
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 1 },
      { id: "tram", label: "Tramvay", kind: "tram", color: "#F59E0B", startX: 70, startY: 140, rot: 90, endX: 220, endY: 140, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "tr_3",
    category: "tram",
    title: "19. Depodan chiqayotgan Tramvay",
    subtitle: "Depodan yo‘lga qo‘shilish",
    question: "Tramvay depodan ko‘cha harakatiga chiqmoqda, Yashil esa asosiy ko‘cha bo‘ylab ketmoqda. Kim birinchi?",
    explanation: "Muhim istisno: depodan chiqayotgan tramvay yo‘l bo‘ylab harakatlanayotgan barcha transport vositalariga (Yashilga) yo‘l berishi SHART!",
    ruleRef: "YHQ Depo chiqish qoidasi",
    roadType: "tram_cross",
    signSummary: "Tramvay depodan chiqmoqda",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 1 },
      { id: "tram", label: "Tramvay", kind: "tram", color: "#F59E0B", startX: 70, startY: 140, rot: 90, endX: 220, endY: 140, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "tr_4",
    category: "tram",
    title: "20. Yashil chiroqda Tramvay vs Avtomobil",
    subtitle: "Ikkisi ham yashil chiroqda chapga buriluvchi avto bilan",
    question: "Ikkisiga ham yashil chiroq yongan: Tramvay to‘g‘riga, Yashil chapga burilmoqda. Tartib qanday?",
    explanation: "Bir xil ruxsat beruvchi chiroqda tramvay ustunlikka ega — 1-Tramvay o‘tadi, 2-Yashil buriladi.",
    ruleRef: "YHQ 100-band",
    roadType: "tram_cross",
    trafficLight: { vertical: "green", horizontal: "green" },
    vehicles: [
      { id: "tram", label: "Tramvay", kind: "tram", color: "#F59E0B", startX: 70, startY: 140, rot: 90, endX: 220, endY: 140, endRot: 90, signal: "none", passOrder: 1 },
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 48, endY: 112, endRot: -90, signal: "left", passOrder: 2 },
    ],
  },

  // ===== 5. ROUNDABOUT (4) =====
  {
    id: "rb_1",
    category: "roundabout",
    title: "21. Aylanma harakat + 2.4 «Yo‘l bering»",
    subtitle: "Zamonaviy O‘zbekiston YHQ qoidasi",
    question: "Kirishda 4.3 + 2.4 «Yo‘l bering» belgisi bor. Aylana ichida Ko‘k ketmoqda, Yashil kirmoqchi. Kim ustun?",
    explanation: "Aylana bo‘ylab harakatlanayotgan transport (Ko‘k) asosiy ustunlikka ega; kirayotgan Yashil avtomobil unga yo‘l beradi.",
    ruleRef: "YHQ Aylanma harakat ustuvorligi",
    roadType: "roundabout",
    signSummary: "Kirishda 2.4 Yo‘l bering + 4.3 Aylanma harakat",
    vehicles: [
      { id: "blue", label: "Ko‘k (aylanada)", kind: "car", color: "#3B82F6", startX: 108, startY: 88, rot: 35, endX: 175, endY: 115, endRot: 120, signal: "none", passOrder: 1 },
      { id: "green", label: "Yashil (kiruvchi)", kind: "car", color: "#10B981", startX: 152, startY: 215, rot: 0, endX: 162, endY: 160, endRot: -35, signal: "right", passOrder: 2 },
    ],
  },
  {
    id: "rb_2",
    category: "roundabout",
    title: "22. Aylanaga kirishda burilish chirog‘i",
    subtitle: "Qaysi chiroq yoqiladi?",
    question: "Qizil avtomobil aylanaga kirmoqchi, Sariq esa aylanadan o‘ngga chiqib ketmoqda. O‘tish tartibini belgilang.",
    explanation: "Sariq avtomobil aylanada bo‘lgani uchun 1-bo‘lib chiqib ketadi, 2-bo‘lib Qizil (kirishda o‘ng burilish ko‘rsatkichini yoqib) aylanaga kiradi.",
    ruleRef: "YHQ 53 & Aylanma harakat",
    roadType: "roundabout",
    vehicles: [
      { id: "amber", label: "Sariq (chiquvchi)", kind: "car", color: "#F59E0B", startX: 165, startY: 145, rot: 140, endX: 160, endY: 215, endRot: 180, signal: "right", passOrder: 1 },
      { id: "red", label: "Qizil (kiruvchi)", kind: "car", color: "#EF4444", startX: 60, startY: 150, rot: 90, endX: 108, endY: 168, endRot: 130, signal: "right", passOrder: 2 },
    ],
  },
  {
    id: "rb_3",
    category: "roundabout",
    title: "23. Aylanada belgilar bo‘lmasa (faqat 4.3)",
    subtitle: "O‘zbekiston amaldagi qoidasi",
    question: "Faqat 4.3 «Aylanma harakat» belgisi bor, imtiyoz belgisi o‘rnatilmagan. Aylanadagi Avtobus va kirayotgan Yashil uchrashdi.",
    explanation: "O‘zbekiston YHQ yangi tahririga ko‘ra, aylanma harakat tashkil etilgan chorrahaga kirishda haydovchilar aylanada ketayotgan transportlarga (Avtobusga) yo‘l berishi shart!",
    ruleRef: "YHQ 4.3 belgisi qoidasi",
    roadType: "roundabout",
    signSummary: "4.3 Aylanma harakat (kiruvchilar yo‘l beradi)",
    vehicles: [
      { id: "bus", label: "Avtobus", kind: "bus", color: "#F59E0B", startX: 98, startY: 105, rot: 30, endX: 168, endY: 100, endRot: 100, signal: "none", passOrder: 1 },
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 152, startY: 215, rot: 0, endX: 162, endY: 162, endRot: -35, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "rb_4",
    category: "roundabout",
    title: "24. Aylana ichida bo‘lak almashtirish",
    subtitle: "Tashqi vs ichki bo‘lakdan chiqish",
    question: "Ko‘k tashqi bo‘lakda aylanani davom ettirmoqchi, Qizil esa ichki bo‘lakdan aylanadan chiqmoqchi. Kim ustun?",
    explanation: "Qayta tizilish (bo‘lak almashtirish) qoidasiga ko‘ra, o‘z yo‘nalishini o‘zgartirmay harakatlanayotgan Ko‘k ustunlikka ega; Qizil o‘ng bo‘lakka oldindan o‘tib chiqishi shart edi.",
    ruleRef: "YHQ 55 & 58-bandlar",
    roadType: "roundabout",
    vehicles: [
      { id: "blue", label: "Ko‘k (tashqi)", kind: "car", color: "#3B82F6", startX: 170, startY: 115, rot: 145, endX: 105, endY: 165, endRot: 220, signal: "none", passOrder: 1 },
      { id: "red", label: "Qizil (ichki)", kind: "car", color: "#EF4444", startX: 145, startY: 118, rot: 135, endX: 215, endY: 148, endRot: 90, signal: "right", passOrder: 2 },
    ],
  },

  // ===== 6. REGULATOR & SPECIAL VEHICLES (6) =====
  {
    id: "sp_1",
    category: "special",
    title: "25. Tartibga soluvchi: Qo‘llar yonga / pastda",
    subtitle: "Yelka tomonidan yurish mumkin",
    question: "Tartibga soluvchi qo‘llarini pastga tushirgan holatda Yashilga yon tomoni, Qizilga esa ko‘krak tomoni bilan turibdi. Kim yuradi?",
    explanation: "Qo‘llar tushirilgan yoki yonga cho‘zilganda: o‘ng va chap yon tomondan (Yashil) to‘g‘riga va o‘ngga yurish mumkin; ko‘krak va orqa tomondan (Qizil) yurish QAT’IY TAQIQLANADI!",
    ruleRef: "YHQ 35-band (Tartibga soluvchi ishoralari)",
    roadType: "cross",
    regulatorPose: "side",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 1 },
      { id: "red", label: "Qizil", kind: "car", color: "#EF4444", startX: 148, startY: 205, rot: 0, endX: 148, endY: 205, endRot: 0, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "sp_2",
    category: "special",
    title: "26. Tartibga soluvchi: O‘ng qo‘l oldinga cho‘zilgan",
    subtitle: "«Ko‘kragiga to‘g‘ri» — chap tomondan hamma tomonga!",
    question: "Tartibga soluvchi o‘ng qo‘lini oldinga cho‘zgan. Chap yonidan kelayotgan Ko‘k chapga burilmoqchi, orqasidagi Yashil esa kutmoqda. Kim yuradi?",
    explanation: "«Palka (tayoqcha) chapga qaragan bo‘lsa — o‘zingni qirol hisobla»: chap yonidan (Ko‘k) BARCHA yo‘nalishlarga yurish mumkin. Orqa tomonidan (Yashil) yurish taqiqlanadi!",
    ruleRef: "YHQ 35-band",
    roadType: "cross",
    regulatorPose: "right_arm",
    vehicles: [
      { id: "blue", label: "Ko‘k (chap yondan)", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 148, endY: 45, endRot: 0, signal: "left", passOrder: 1 },
      { id: "green", label: "Yashil (orqadan)", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 205, endRot: 0, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "sp_3",
    category: "special",
    title: "27. Tez yordam mashinasi ko‘k mayoqcha + siren bilan!",
    subtitle: "Barcha qoidalardan ustunlik",
    question: "Ko‘k mashina 2.1 «Asosiy yo‘l»da, Tez yordam esa ko‘k mayoqcha va tovush signali yoqilgan holda 2.4 yo‘ldan kelmoqda. Kim 1-o‘tadi?",
    explanation: "Yalt-yult mayoqchasi va maxsus tovush signali yoqilgan Tez yordam / YPX / Yong‘in xavfsizligi mashinalariga istisnosiz yo‘l berish SHART!",
    ruleRef: "YHQ 25-band (Maxsus transport)",
    roadType: "cross",
    signSummary: "Tez yordamda mayoqcha + tovush signali yoqilgan!",
    vehicles: [
      { id: "amb", label: "Tez yordam", kind: "ambulance", color: "#EF4444", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "sp_4",
    category: "special",
    title: "28. Mayog‘i O‘CHIRILGAN Tez yordam mashinasi!",
    subtitle: "Tuzoq savol — oddiy qoida amal qiladi",
    question: "Tez yordamning mayoqchasi va sireni O‘CHIQ, u 2.4 yo‘ldan kelmoqda. Ko‘k esa 2.1 Asosiy yo‘lda. Kim birinchi?",
    explanation: "Diqqat! Yalt-yult mayoqcha va tovush signali YOQILMAGAN bo‘lsa, maxsus transport oddiy ishtirokchi hisoblanadi va 2.4 belgiga bo‘ysunadi: 1-Ko‘k o‘tadi!",
    ruleRef: "YHQ 25-band",
    roadType: "cross",
    signSummary: "Tez yordam mayog‘i O‘CHIQ • Ko‘k 2.1 Asosiy yo‘lda",
    vehicles: [
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 1 },
      { id: "amb", label: "Tez yordam", kind: "ambulance", color: "#F97316", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "sp_5",
    category: "special",
    title: "29. Tartibga soluvchi qo‘lini yuqoriga ko‘tardi!",
    subtitle: "Hamma to‘xtashi shart",
    question: "Tartibga soluvchi qo‘lini yuqoriga ko‘tardi. Chorraha tashqarisidagi Yashil va Ko‘k avtomobillar nima qilishi kerak?",
    explanation: "Qo‘l yuqoriga ko‘tarilganda barcha transport vositalarining harakati TAQIQLANADI (faqat keskin tormoz bermasdan to‘xtay olmaydiganlar istisno). 1-holatni tiklab keyin yuriladi.",
    ruleRef: "YHQ 35-band",
    roadType: "cross",
    regulatorPose: "hand_up",
    signSummary: "Tartibga soluvchi qo‘lini yuqoriga ko‘targan (Hammaga STOP!)",
    vehicles: [
      { id: "green", label: "Yashil", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 205, endRot: 0, signal: "none", passOrder: 1 },
      { id: "blue", label: "Ko‘k", kind: "car", color: "#3B82F6", startX: 55, startY: 148, rot: 90, endX: 55, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
  {
    id: "sp_6",
    category: "special",
    title: "30. Ikkinchi darajali yo‘l belgisi yo‘q — asfalt vs tuproq",
    subtitle: "Qoplamali yo‘l ustuvorligi",
    question: "Yashil asfalt yo‘ldan, Yuk mashinasi esa tuproq yo‘ldan chorrahaga keldi (belgilar yo‘q). Kim 1-o‘tadi?",
    explanation: "Belgilar bo‘lmasa ham, qattiq qoplamali (asfalt, beton) yo‘l tuproq yo‘lga nisbatan ASOSIY YO‘L hisoblanadi! 1-Yashil o‘tadi.",
    ruleRef: "YHQ Asosiy yo‘l ta’rifi",
    roadType: "t_junction",
    signSummary: "Vertikal asfalt yo‘l vs chapdan tuproq yo‘l",
    vehicles: [
      { id: "green", label: "Yashil (asfalt)", kind: "car", color: "#10B981", startX: 148, startY: 205, rot: 0, endX: 148, endY: 45, endRot: 0, signal: "none", passOrder: 1 },
      { id: "truck", label: "Yuk (tuproq)", kind: "truck", color: "#F97316", startX: 55, startY: 148, rot: 90, endX: 215, endY: 148, endRot: 90, signal: "none", passOrder: 2 },
    ],
  },
];
