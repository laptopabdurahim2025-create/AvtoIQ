import { FileText, ShieldCheck } from "lucide-react";
import { useEffect } from "react";

export function LegalPage({ type }: { type: "terms" | "privacy" }) {
  useEffect(() => {
    document.title =
      type === "terms"
        ? "Foydalanish shartlari — AvtoIQ"
        : "Maxfiylik siyosati — AvtoIQ";
  }, [type]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 text-brand-600 dark:text-brand-400">
          {type === "terms" ? (
            <FileText className="h-6 w-6" />
          ) : (
            <ShieldCheck className="h-6 w-6" />
          )}
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {type === "terms" ? "Foydalanish shartlari" : "Maxfiylik siyosati"}
          </h1>
        </div>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {type === "terms" ? (
            <>
              <p>
                AvtoIQ — O‘zbekiston Respublikasining amaldagi Yo‘l
                harakati qoidalari asosida haydovchilik nazariy imtihoniga
                tayyorgarlik ko‘rish uchun mo‘ljallangan mustaqil ta’lim
                platformasi.
              </p>
              <p>
                Platforma rasmiy davlat imtihon markazi hisoblanmaydi va
                berilgan natijalar rasmiy guvohnoma o‘rnini bosmaydi.
              </p>
              <p className="rounded-2xl border border-blue-200/70 bg-blue-50/70 p-4 text-slate-700 dark:border-blue-900/40 dark:bg-[#101B35] dark:text-slate-200">
                <strong>Mualliflik huquqi (© {new Date().getFullYear()} AvtoIQ):</strong>{" "}
                Platformadagi barcha interaktiv ta’lim modullari, dars ssenariylari,
                vektor illustratsiyalar, dizayn tizimi, AvtoIQ brendi va dasturiy
                ta’minot O‘zbekiston Respublikasi &laquo;Mualliflik huquqi va turdosh
                huquqlar to‘g‘risida&raquo;gi Qonuni hamda xalqaro intellektual mulk
                normalari bilan himoyalangan. Ma’lumotlardan ruxsatsiz nusxa ko‘chirish
                yoki tijoriy qayta tarqatish taqiqlanadi.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                3D Simulyator resurslari: «Low-Poly Sedan car» modeli muallifi scailman (Sketchfab, CC BY 4.0); qo‘shimcha 3D avtomobil modellari foydalanuvchi tomonidan yuklangan (Sketchfab), harakatlanuvchi qahramonlar Three.js examples (MIT), hamda yo‘l infratuzilmasi va shahar binolari Kenney City Roads / KayKit-Cidade va Quaternius Buildings & Nature (CC0 Public Domain) to‘plamlaridan foydalanilgan.
              </p>
            </>
          ) : (
            <>
              <p>
                Google orqali tizimga kirishda faqat asosiy profil ma’lumotlari
                (ism, elektron pochta va avatar) hamda platformadagi test
                natijalaringiz saqlanadi.
              </p>
              <p>
                Sessiya xavfsizligi HTTP-only cookie va server tomonida
                tekshiriladigan tokenlar orqali ta’minlanadi.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
