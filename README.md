# YHQ PLATFORMA

O‘zbekiston Respublikasi Yo‘l harakati qoidalari (YHQ) asosida nazariy haydovchilik imtihoniga tayyorlanish, yo‘l belgilarini o‘rganish va bilimlarni sinash uchun yaratilgan to‘liq Full-Stack web-platforma.

> **Muhim eslatma:** YHQ PLATFORMA rasmiy davlat imtihon markazi (YHXX) emas. Platforma mustaqil tayyorgarlik ko‘rish uchun ta’lim vositasi sifatida ishlab chiqilgan.

---

## 1. Texnologiyalar

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide React, Framer Motion, Axios, React Hook Form, Zod
- **Backend:** Node.js, Express.js, TypeScript, Prisma ORM, SQLite (PostgreSQL ga o‘tishga tayyor), Zod, Helmet, Express Rate Limit, Google Auth Library, JWT (HTTP-only cookies)
- **Ma’lumotlar bazasi:** `Baza/` papkasidagi 100 ta original savol, javob va 11 ta kategoriya

## 2. Papkalar tuzilishi

```text
YHQ PLATFORMA/
├── Baza/
│   ├── categories.json
│   ├── questions.json
│   └── answers.json
├── backend/
│   ├── prisma/schema.prisma
│   └── src/
├── frontend/
│   └── src/
├── .env.example
├── .gitignore
└── README.md
```

## 3. Talablar

- **Node.js:** v20+ (v26+ bilan tekshirilgan)
- **npm:** v10+

## 4. O‘rnatish (Windows 11 / CMD)

```cmd
cd "YHQ PLATFORMA\backend"
npm install
copy ..\ .env.example .env

cd ..\frontend
npm install
```

*(Eslatma: `backend\.env` faylini ochib, `JWT_SECRET` va kerak bo‘lsa `GOOGLE_CLIENT_ID` qiymatlarini kiriting.)*

## 5. Database yaratish va JSON import qilish

```cmd
cd "YHQ PLATFORMA\backend"
npx prisma generate
npx prisma db push
npm run seed
```

`npm run seed` komandasi `Baza/categories.json`, `Baza/questions.json`, `Baza/answers.json` fayllarini tekshirib SQLite bazasiga import qiladi (to‘g‘ri javoblar faqat backend bazasida saqlanadi).

## 6. Backend va Frontendni ishga tushirish

**1-terminal (Backend — http://localhost:5000):**
```cmd
cd "YHQ PLATFORMA\backend"
npm run dev
```

**2-terminal (Frontend — http://localhost:5173):**
```cmd
cd "YHQ PLATFORMA\frontend"
npm run dev
```

## 7. Google OAuth sozlash

1. [Google Cloud Console](https://console.cloud.google.com/) ga kiring va yangi loyiha yarating.
2. **APIs & Services → Credentials → Create Credentials → OAuth client ID** ni tanlang (Web application).
3. **Authorized JavaScript origins** ga `http://localhost:5173` qo‘shing.
4. Olingan `Client ID` va `Client Secret` ni `backend\.env` faylidagi `GOOGLE_CLIENT_ID` va `GOOGLE_CLIENT_SECRET` ga yozing.
5. Admin huquqini berish uchun `ADMIN_EMAILS` ga o‘z emailingizni kiriting.

## 8. Environment Variables

Barcha kerakli o‘zgaruvchilar `.env.example` faylida keltirilgan:
- `PORT`, `NODE_ENV`, `BACKEND_URL`, `FRONTEND_URL`
- `DATABASE_URL`
- `JWT_SECRET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `ADMIN_EMAILS`
- `EXAM_QUESTION_COUNT` (20), `EXAM_DURATION_MINUTES` (25), `EXAM_PASS_SCORE` (18), `A1_PASS_SCORE` (16)

## 9. Asosiy API Endpointlar (`/api/v1`)

- `GET /health` — Server holati
- `GET /stats` — Umumiy statistika
- `GET /categories` — Kategoriyalar va savollar soni
- `GET /questions`, `GET /questions/random`, `GET /questions/:id` — Ochiq savollar (javobsiz)
- `GET /road-signs`, `GET /road-signs/groups` — Yo‘l belgilari
- `POST /auth/google`, `GET /auth/me`, `POST /auth/logout` — Autentifikatsiya
- `POST /tests/start`, `POST /tests/practice/start` — Imtihon va mashq boshlash
- `GET /tests/:testId`, `POST /tests/:testId/answer`, `POST /tests/:testId/finish`, `GET /tests/:testId/result`
- `GET /user/profile`, `PATCH /user/profile`, `GET /user/statistics`
- `GET /admin/dashboard`, `GET /admin/users`, `GET /admin/questions` (Admin)

## 10. Production Build va Testlar

```cmd
cd "YHQ PLATFORMA\backend"
npm run build
npm test

cd "YHQ PLATFORMA\frontend"
npm run build
```

## 11. Xatolarni tuzatish

- **Port band bo‘lsa:** `backend\.env` da `PORT` ni o‘zgartiring.
- **Prisma xatosi:** `npx prisma generate` va `npx prisma db push` ni qayta bajaring.
- **PostgreSQL ga o‘tish:** `backend/prisma/schema.prisma` da `provider = "postgresql"` qilib, `DATABASE_URL` ni yangilang.
