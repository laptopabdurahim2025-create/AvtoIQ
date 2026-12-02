import fs from "fs";
import path from "path";
import { prisma } from "./client";

interface RawCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
}

interface RawOption {
  id: string;
  text: string;
}

interface RawQuestion {
  id: number;
  category_id: number;
  question: string;
  options: RawOption[];
}

interface RawAnswer {
  question_id: number;
  correct_option: string;
  explanation: string;
}

const VERIFIED_ROAD_SIGNS = [
  {
    code: "1.1",
    name: "Shlagbaumli temir yo‘l kesishmasi",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Oldinda shlagbaum bilan jihozlangan temir yo‘l kesishmasi borligidan ogohlantiradi.",
    usage: "Aholi punktlarida kesishmadan 50–100 m, aholi punktidan tashqarida 150–300 m oldin o‘rnatiladi.",
  },
  {
    code: "1.22",
    name: "Piyodalar o‘tish joyi",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Oldinda piyodalar o‘tish joyi mavjudligi haqida haydovchini oldindan ogohlantiradi.",
    usage: "Tartibga solinmaydigan piyodalar o‘tish joylariga yaqinlashishda tezlikni kamaytirishga tayyorlanish uchun xizmat qiladi.",
  },
  {
    code: "2.1",
    name: "Asosiy yo‘l",
    groupKey: "priority",
    groupName: "Imtiyoz belgilari",
    description: "Tartibga solinmaydigan chorrahalardan birinchi bo‘lib o‘tish huquqini beradi.",
    usage: "Asosiy yo‘l boshlanishida va chorrahalar oldida o‘rnatiladi.",
  },
  {
    code: "2.4",
    name: "Yo‘l bering",
    groupKey: "priority",
    groupName: "Imtiyoz belgilari",
    description: "Haydovchi kesib o‘tilayotgan yo‘ldan harakatlanayotgan transport vositalariga yo‘l berishi shart.",
    usage: "Ikkinchi darajali yo‘lning asosiy yo‘lga tutashgan joylarida qo‘llaniladi.",
  },
  {
    code: "2.5",
    name: "To‘xtamasdan harakatlanish taqiqlangan",
    groupKey: "priority",
    groupName: "Imtiyoz belgilari",
    description: "To‘xtash chizig‘i oldida, u bo‘lmasa kesib o‘tiladigan qatnov qismi chetida to‘liq to‘xtashni talab qiladi.",
    usage: "Ko‘rinish cheklangan xavfli chorrahalar va temir yo‘l kesishmalari oldida o‘rnatiladi.",
  },
  {
    code: "3.1",
    name: "Kirish taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Barcha transport vositalarining ushbu yo‘nalishda kirishini taqiqlaydi.",
    usage: "Bir tomonlama harakatli yo‘llarning qarama-qarshi tomoniga va yopiq hududlarga kirishda qo‘llaniladi (yo‘nalishli transport bundan mustasno).",
  },
  {
    code: "3.20",
    name: "Quvib o‘tish taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Barcha transport vositalarini quvib o‘tishni taqiqlaydi (sekin yuruvchi transport, moped, kajavasiz mototsikl va ot-arava bundan mustasno).",
    usage: "Xavfli burilishlar, tepaliklar va ko‘rinish cheklangan yo‘l qismlarida o‘rnatiladi.",
  },
  {
    code: "3.24",
    name: "Yuqori tezlik cheklangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Belgida ko‘rsatilgan ko‘rsatkichdan (km/soat) yuqori tezlikda harakatlanishni taqiqlaydi.",
    usage: "Maktablar atrofi, ta’mirlash ishlari ketayotgan joylar va xavfli uchastkalarda qo‘llaniladi.",
  },
  {
    code: "3.27",
    name: "To‘xtash taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Transport vositalarining to‘xtashi va to‘xtab turishini taqiqlaydi.",
    usage: "Tor ko‘chalar, tirbandlik xavfi yuqori bo‘lgan yo‘l qismlarida o‘rnatiladi.",
  },
  {
    code: "4.1.1",
    name: "Harakatlanish to‘g‘riga",
    groupKey: "mandatory",
    groupName: "Buyuruvchi belgilar",
    description: "Faqat belgidagi strelka ko‘rsatgan to‘g‘ri yo‘nalishda harakatlanishga ruxsat beradi.",
    usage: "Chorraha oldida yoki qatnov qismlari kesishmasidan keyin o‘rnatiladi.",
  },
  {
    code: "4.3",
    name: "Aylanma harakat",
    groupKey: "mandatory",
    groupName: "Buyuruvchi belgilar",
    description: "Aylana bo‘ylab ko‘rsatilgan strelkalar yo‘nalishida harakatlanishni buyuradi.",
    usage: "Aylanma harakat tashkil etilgan chorrahalarga kirishda o‘rnatiladi.",
  },
  {
    code: "5.1",
    name: "Avtomagistral",
    groupKey: "information",
    groupName: "Axborot-ko‘rsatkich belgilari",
    description: "Avtomagistral yo‘lning boshlanishini va uning maxsus harakatlanish tartibi amal qilishini bildiradi.",
    usage: "Tezyurar va kesishmalarsiz yo‘llarning boshlanish qismida o‘rnatiladi.",
  },
  {
    code: "5.15",
    name: "To‘xtab turish joyi",
    groupKey: "information",
    groupName: "Axborot-ko‘rsatkich belgilari",
    description: "Transport vositalari uchun maxsus ajratilgan to‘xtab turish (parking) hududini bildiradi.",
    usage: "Ko‘pincha 7.6.1–7.6.9 qo‘shimcha axborot belgilari bilan birga qo‘llaniladi.",
  },
  {
    code: "5.31",
    name: "Turar joy dahasi",
    groupKey: "information",
    groupName: "Axborot-ko‘rsatkich belgilari",
    description: "Piyodalarga ustunlik berilgan va tezlik 20 km/soat bilan cheklangan turar joy hududini bildiradi.",
    usage: "Turar joy mavzelari va hovli hududlariga kirish joylarida o‘rnatiladi.",
  },
  {
    code: "6.1",
    name: "Birinchi tibbiy yordam ko‘rsatish punkti",
    groupKey: "service",
    groupName: "Servis belgilari",
    description: "Yaqin atrofda shoshilinch tibbiy yordam ko‘rsatish punkti yoki shifoxona joylashganini bildiradi.",
    usage: "Yo‘l bo‘yidagi tibbiyot muassasalari yaqinida o‘rnatiladi.",
  },
  {
    code: "6.3",
    name: "Avtomobillarga yonilg‘i quyish shoxobchasi",
    groupKey: "service",
    groupName: "Servis belgilari",
    description: "Yaqin atrofda yonilg‘i quyish shoxobchasi (AYoQSh) mavjudligini ko‘rsatadi.",
    usage: "Shaharlararo va shahar ichidagi asosiy yo‘llar bo‘ylab o‘rnatiladi.",
  },
  {
    code: "7.13",
    name: "Asosiy yo‘lning yo‘nalishi",
    groupKey: "additional",
    groupName: "Qo‘shimcha axborot belgilari",
    description: "Chorrahada asosiy yo‘l qaysi tomonga burilishini ko‘rsatadi.",
    usage: "2.1, 2.4 va 2.5 imtiyoz belgilari ostida o‘rnatiladi.",
  },
  {
    code: "1.2",
    name: "Shlagbaumsiz temir yo‘l kesishmasi",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Oldinda shlagbaum bilan jihozlanmagan temir yo‘l kesishmasi borligidan ogohlantiradi.",
    usage: "Kesishmadan oldin ehtiyotkorlikni oshirish va poyezd kelmayotganini tekshirish uchun.",
  },
  {
    code: "1.6",
    name: "Teng ahamiyatli yo‘llar kesishuvi",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Oldinda teng ahamiyatli yo‘llar kesishgan tartibga solinmaydigan chorraha borligini bildiradi.",
    usage: "O‘ngdan kelayotgan transport vositalariga yo‘l berishga tayyorlanish uchun.",
  },
  {
    code: "1.7",
    name: "Aylanma harakat bilan kesishuv",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Oldinda aylanma harakat tashkil etilgan chorraha borligidan ogohlantiradi.",
    usage: "Aylanma chorrahalarga yaqinlashishda o‘rnatiladi.",
  },
  {
    code: "1.8",
    name: "Svetofor bilan tartibga solish",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Oldinda harakat svetofor orqali tartibga solinadigan uchastka borligini bildiradi.",
    usage: "Aholi punktidan tashqaridagi yo‘llarda va ko‘rinish cheklangan joylarda.",
  },
  {
    code: "1.11.1",
    name: "Xavfli burilish (o‘ngga)",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Kichik radiusli yoki ko‘rinishi cheklangan o‘ngga burilishdan ogohlantiradi.",
    usage: "Burilishdan oldin tezlikni pasaytirish uchun o‘rnatiladi.",
  },
  {
    code: "1.15",
    name: "Sirpanchiq yo‘l",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Qatnov qismining sirpanchiq bo‘lish ehtimoli yuqori uchastkasidan ogohlantiradi.",
    usage: "Yomg‘irli va muzlamali hududlarda tezlikni pasaytirish uchun.",
  },
  {
    code: "1.23",
    name: "Bolalar",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Maktab yoki bog‘cha yaqinida bolalar qatnov qismiga chiqib qolishi mumkinligidan ogohlantiradi.",
    usage: "Ta’lim muassasalari yaqinida 30 km/soat tezlik zonasidan oldin o‘rnatiladi.",
  },
  {
    code: "1.25",
    name: "Yo‘l ishlari",
    groupKey: "warning",
    groupName: "Ogohlantiruvchi belgilar",
    description: "Oldinda yo‘l ta’mirlash yoki qurilish ishlari olib borilayotganini bildiradi.",
    usage: "Vaqtinchalik sariq fonda o‘rnatiladi.",
  },
  {
    code: "2.2",
    name: "Asosiy yo‘lning oxiri",
    groupKey: "priority",
    groupName: "Imtiyoz belgilari",
    description: "2.1 belgisi bilan berilgan asosiy yo‘l imtiyozi tugaganini bildiradi.",
    usage: "Asosiy yo‘l tugaydigan chorraha oldida o‘rnatiladi.",
  },
  {
    code: "2.6",
    name: "Qarama-qarshi harakatning ustunligi",
    groupKey: "priority",
    groupName: "Imtiyoz belgilari",
    description: "Yo‘lning tor qismiga qarama-qarshidan kelayotgan transportga xalaqit bersa, kirishni taqiqlaydi.",
    usage: "Tor ko‘priklar va ta’mirlanayotgan yo‘l qismlarida o‘rnatiladi.",
  },
  {
    code: "2.7",
    name: "Qarama-qarshi harakatga nisbatan ustunlik",
    groupKey: "priority",
    groupName: "Imtiyoz belgilari",
    description: "Yo‘lning tor qismida qarama-qarshi transportga nisbatan birinchi o‘tish huquqini beradi.",
    usage: "2.6 belgisining qarama-qarshi tomonida o‘rnatiladi.",
  },
  {
    code: "3.2",
    name: "Harakatlanish taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Barcha transport vositalarining harakatlanishini taqiqlaydi (belgilangan istisnolardan tashqari).",
    usage: "Piyodalar hududlari va yopiq ko‘chalarga kirishda o‘rnatiladi.",
  },
  {
    code: "3.18.1",
    name: "O‘ngga burilish taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Faqat o‘ngga burilishni taqiqlaydi; to‘g‘riga, chapga va qayrilib olishga ruxsat beradi.",
    usage: "Chorrahalar oldida o‘rnatiladi.",
  },
  {
    code: "3.18.2",
    name: "Chapga burilish taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Faqat chapga burilishni taqiqlaydi, qayrilib olishni taqiqlamaydi.",
    usage: "Tirbandlik va xavfli kesishmalarni kamaytirish uchun o‘rnatiladi.",
  },
  {
    code: "3.19",
    name: "Qayrilib olish taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Qayrilib olishni taqiqlaydi, chapga burilishga ruxsat beradi.",
    usage: "Qayrilib olish xavfli bo‘lgan chorraha va yo‘l qismlarida.",
  },
  {
    code: "3.28",
    name: "To‘xtab turish taqiqlangan",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Transport vositalarining to‘xtab turishini taqiqlaydi (5 daqiqagacha to‘xtash mumkin).",
    usage: "Yo‘l chetida uzoq vaqt mashina qoldirishni cheklash uchun.",
  },
  {
    code: "3.31",
    name: "Barcha cheklovlarning oxiri",
    groupKey: "prohibitory",
    groupName: "Taqiqlovchi belgilar",
    description: "Oldin o‘rnatilgan taqiqlovchi belgilarning ta’sir doirasini bekor qiladi.",
    usage: "Cheklov hududi tugagan joyda o‘rnatiladi.",
  },
  {
    code: "4.1.2",
    name: "Harakatlanish o‘ngga",
    groupKey: "mandatory",
    groupName: "Buyuruvchi belgilar",
    description: "Faqat o‘ng tomonga harakatlanishga ruxsat beradi.",
    usage: "Chorraha yoki tutashuv oldida o‘rnatiladi.",
  },
  {
    code: "4.5",
    name: "Velosiped yo‘lkasi",
    groupKey: "mandatory",
    groupName: "Buyuruvchi belgilar",
    description: "Faqat velosipedlar va mopedlar harakatlanishiga ruxsat etiladi.",
    usage: "Maxsus ajratilgan velosiped yo‘laklari boshlanishida.",
  },
  {
    code: "5.5",
    name: "Bir tomonlama harakatli yo‘l",
    groupKey: "information",
    groupName: "Axborot-ko‘rsatkich belgilari",
    description: "Butun kengligi bo‘ylab transport vositalari faqat bir yo‘nalishda yuradigan yo‘l.",
    usage: "Bir tomonlama ko‘chalar boshlanishida o‘rnatiladi.",
  },
  {
    code: "5.16.1",
    name: "Piyodalar o‘tish joyi",
    groupKey: "information",
    groupName: "Axborot-ko‘rsatkich belgilari",
    description: "Piyodalar yo‘lni kesib o‘tishi uchun ajratilgan joy chegarasini bildiradi.",
    usage: "Piyodalar o‘tish joylarining o‘ng va chap tomonida o‘rnatiladi.",
  },
  {
    code: "5.22",
    name: "Aholi punktining boshlanishi",
    groupKey: "information",
    groupName: "Axborot-ko‘rsatkich belgilari",
    description: "Aholi punktlaridagi harakatlanish tartibi va tezlik me’yorlari kuchga kirishini bildiradi.",
    usage: "Shahar va qishloqlarga kirish chegarasida o‘rnatiladi.",
  },
  {
    code: "6.4",
    name: "Texnik xizmat ko‘rsatish joyi",
    groupKey: "service",
    groupName: "Servis belgilari",
    description: "Yaqin atrofda avtomobillarga texnik xizmat ko‘rsatish shoxobchasi borligini bildiradi.",
    usage: "Trassalar va shahar yo‘llari bo‘ylab o‘rnatiladi.",
  },
  {
    code: "7.1.1",
    name: "Obyektgacha bo‘lgan masofa",
    groupKey: "additional",
    groupName: "Qo‘shimcha axborot belgilari",
    description: "Belgidan xavfli uchastka yoki cheklov boshlanadigan joygacha masofani ko‘rsatadi.",
    usage: "Asosiy yo‘l belgilari ostida o‘rnatiladi.",
  },
];

export async function seedDatabase(): Promise<{
  categories: number;
  questions: number;
  roadSigns: number;
}> {
  const cwdBaza = path.resolve(process.cwd(), "..", "Baza");
  const relBaza = path.resolve(__dirname, "..", "..", "..", "Baza");
  const bazaDir = fs.existsSync(path.join(cwdBaza, "questions.json")) ? cwdBaza : relBaza;
  const categoriesPath = path.join(bazaDir, "categories.json");
  const questionsPath = path.join(bazaDir, "questions.json");
  const answersPath = path.join(bazaDir, "answers.json");

  if (
    !fs.existsSync(categoriesPath) ||
    !fs.existsSync(questionsPath) ||
    !fs.existsSync(answersPath)
  ) {
    throw new Error(`Baza JSON fayllari topilmadi: ${bazaDir}`);
  }

  const rawCategories: RawCategory[] = JSON.parse(
    fs.readFileSync(categoriesPath, "utf-8")
  ).categories;
  const rawQuestions: RawQuestion[] = JSON.parse(
    fs.readFileSync(questionsPath, "utf-8")
  ).questions;
  const rawAnswers: RawAnswer[] = JSON.parse(
    fs.readFileSync(answersPath, "utf-8")
  ).answers;

  const answerMap = new Map<number, RawAnswer>();
  for (const ans of rawAnswers) {
    answerMap.set(ans.question_id, ans);
  }

  const categoryIds = new Set(rawCategories.map((c) => c.id));

  for (const q of rawQuestions) {
    if (!categoryIds.has(q.category_id)) {
      throw new Error(`Savol #${q.id} uchun kategoriya #${q.category_id} topilmadi.`);
    }
    if (!answerMap.has(q.id)) {
      throw new Error(`Savol #${q.id} uchun answers.json da javob topilmadi.`);
    }
  }

  for (const cat of rawCategories) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
      },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
      },
    });
  }

  for (const q of rawQuestions) {
    const ans = answerMap.get(q.id)!;
    await prisma.question.upsert({
      where: { id: q.id },
      update: {
        categoryId: q.category_id,
        question: q.question,
        optionsJson: JSON.stringify(q.options),
        correctOption: ans.correct_option,
        explanation: ans.explanation,
      },
      create: {
        id: q.id,
        categoryId: q.category_id,
        question: q.question,
        optionsJson: JSON.stringify(q.options),
        correctOption: ans.correct_option,
        explanation: ans.explanation,
        sourceReference: "O‘zbekiston YHQ (VM 172-son qarori)",
      },
    });
  }

  for (const sign of VERIFIED_ROAD_SIGNS) {
    await prisma.roadSign.upsert({
      where: { code: sign.code },
      update: sign,
      create: sign,
    });
  }

  await prisma.paymentSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      cardNumber: "8600 0000 0000 0000",
      cardHolder: "AvtoIQ",
      weeklyPrice: 9900,
      monthlyPrice: 24900,
      quarterlyPrice: 59900,
      paymeEnabled: false,
      clickEnabled: false,
    },
  });

  console.log(
    `[SEED] Import yakunlandi: ${rawCategories.length} ta kategoriya, ${rawQuestions.length} ta savol, ${VERIFIED_ROAD_SIGNS.length} ta yo‘l belgisi.`
  );

  return {
    categories: rawCategories.length,
    questions: rawQuestions.length,
    roadSigns: VERIFIED_ROAD_SIGNS.length,
  };
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await prisma.$disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("[SEED ERROR]", err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
