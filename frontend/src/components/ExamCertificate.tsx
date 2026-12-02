import { Award, Download, ShieldCheck } from "lucide-react";

interface ExamCertificateProps {
  userName: string;
  correctAnswers: number;
  totalQuestions: number;
  percentage: number;
  finishedAt: string | null;
  testId: string;
}

export function ExamCertificate({
  userName,
  correctAnswers,
  totalQuestions,
  percentage,
  finishedAt,
  testId,
}: ExamCertificateProps) {
  const dateText = finishedAt ? new Date(finishedAt).toLocaleDateString("uz-UZ") : "—";

  const downloadPngCertificate = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 820;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1200, 820);
    grad.addColorStop(0, "#064e3b");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 820);

    // Inner Card
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(48, 48, 1104, 724, 32);
    ctx.fill();

    // Decorative Gold/Emerald Border
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(72, 72, 1056, 676, 22);
    ctx.stroke();

    // Header
    ctx.fillStyle = "#059669";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("AvtoIQ • RASMIY TAYYORGARLIK SERTIFIKATI", 600, 150);

    // Name
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 56px sans-serif";
    ctx.fillText(userName, 600, 270);

    // Subtitle
    ctx.fillStyle = "#475569";
    ctx.font = "24px sans-serif";
    ctx.fillText(
      "O‘zbekiston Respublikasi Yo‘l harakati qoidalari bo‘yicha nazariy imtihondan o‘tdi",
      600,
      340
    );

    // Stats Box
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.roundRect(220, 410, 760, 150, 24);
    ctx.fill();

    ctx.fillStyle = "#059669";
    ctx.font = "bold 44px monospace";
    ctx.fillText(`${correctAnswers} / ${totalQuestions}`, 360, 490);
    ctx.fillText(`${percentage}%`, 600, 490);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 30px monospace";
    ctx.fillText(dateText, 840, 486);

    ctx.fillStyle = "#64748b";
    ctx.font = "20px sans-serif";
    ctx.fillText("Natija", 360, 530);
    ctx.fillText("Aniqlik", 600, 530);
    ctx.fillText("Sana", 840, 530);

    // Footer Verification Stamp
    ctx.fillStyle = "#475569";
    ctx.font = "18px monospace";
    ctx.fillText(`Sertifikat ID: ${testId} • avtoiq.uz`, 600, 670);

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `yhq-sertifikat-${testId.slice(0, 8)}.png`;
    a.click();
  };

  return (
    <>
      <div className="no-print mb-6 flex justify-center">
        <button
          type="button"
          onClick={downloadPngCertificate}
          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" />
          Sertifikatni PNG rasm qilib yuklab olish
        </button>
      </div>

      <div className="print-only hidden rounded-3xl border-4 border-double border-brand-600 bg-white p-10 text-center text-slate-900">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-white">
          <Award className="h-9 w-9" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.25em] text-brand-700">
          AvtoIQ • TAYYORGARLIK SERTIFIKATI
        </p>
        <h2 className="mt-3 text-3xl font-extrabold">{userName}</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-slate-600">
          O‘zbekiston Respublikasi Yo‘l harakati qoidalari bo‘yicha nazariy
          imtihon simulyatsiyasini muvaffaqiyatli topshirdi.
        </p>
        <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-4 rounded-2xl bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">Natija</p>
            <p className="text-xl font-bold text-emerald-700">
              {correctAnswers} / {totalQuestions}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Foiz</p>
            <p className="text-xl font-bold text-brand-700">{percentage}%</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sana</p>
            <p className="text-sm font-bold">{dateText}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-brand-600" />
          <span>ID: {testId} • Mustaqil o‘quv natijasi</span>
        </div>
      </div>
    </>
  );
}
