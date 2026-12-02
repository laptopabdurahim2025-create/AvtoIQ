import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Home,
  LayoutDashboard,
  Loader2,
  Printer,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ExamCertificate } from "../components/ExamCertificate";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { QuestionComments } from "../components/QuestionComments";
import { useAuth } from "../context/AuthContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { TestResult } from "../types/api";

function formatDuration(sec: number | null): string {
  if (!sec) return "00:00";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} daq ${s} son`;
}

export function ResultsPage() {
  const { testId } = useParams<{ testId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [result, setResult] = useState<TestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Test natijasi — AvtoIQ";
    if (!testId) return;
    api
      .get<TestResult>(`/tests/${testId}/result`)
      .then((res) => setResult(res.data))
      .catch((err) =>
        setError(getApiErrorMessage(err, "Natijani yuklab bo‘lmadi."))
      )
      .finally(() => setLoading(false));
  }, [testId]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-base font-semibold text-rose-600">
          {error || "Natija topilmadi."}
        </p>
        <Link
          to="/tests"
          className="mt-5 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Testlar sahifasiga o‘tish
        </Link>
      </div>
    );
  }

  const isExam = result.type === "EXAM" || result.type === "A1_EXAM";
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (result.percentage / 100) * circumference;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {result.passed && (
        <ExamCertificate
          userName={user?.name || "AvtoIQ Foydalanuvchisi"}
          correctAnswers={result.correctAnswers}
          totalQuestions={result.totalQuestions}
          percentage={result.percentage}
          finishedAt={result.finishedAt}
          testId={result.id}
        />
      )}
      {/* Summary Header Card */}
      <div className="no-print rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          <div className="flex items-center gap-6">
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  strokeWidth="10"
                  fill="none"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className={
                    result.passed === false
                      ? "stroke-rose-500"
                      : "stroke-emerald-500"
                  }
                />
              </svg>
              <span className="absolute text-2xl font-extrabold text-slate-900 dark:text-white">
                {result.percentage}%
              </span>
            </div>

            <div>
              {isExam && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                    result.passed
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                      : "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
                  }`}
                >
                  {result.passed ? (
                    <>
                      <Award className="h-3.5 w-3.5" />
                      IMTIHONDAN O‘TDI
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" />
                      IMTIHONDAN O‘TMADI
                    </>
                  )}
                </span>
              )}
              <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
                {result.correctAnswers} / {result.totalQuestions} to‘g‘ri javob
              </h1>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                Sarflangan vaqt: {formatDuration(result.duration)}
                {result.finishedAt &&
                  ` • ${new Date(result.finishedAt).toLocaleString("uz-UZ")}`}
              </p>
            </div>
          </div>

          <div className="grid w-full grid-cols-3 gap-3 md:w-auto">
            <div className="rounded-2xl bg-emerald-50 p-3.5 text-center dark:bg-emerald-950/40">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                To‘g‘ri
              </p>
              <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-300">
                {result.correctAnswers}
              </p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-3.5 text-center dark:bg-rose-950/40">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                Xato
              </p>
              <p className="mt-1 text-xl font-bold text-rose-700 dark:text-rose-300">
                {result.wrongAnswers}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-100 p-3.5 text-center dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Javobsiz
              </p>
              <p className="mt-1 text-xl font-bold text-slate-800 dark:text-white">
                {result.unanswered}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap gap-3 border-t border-slate-100 pt-6 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate("/tests?mode=exam")}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <RotateCcw className="h-4 w-4" />
            Qayta imtihon topshirish
          </button>
          {result.passed && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Printer className="h-4 w-4" />
              Sertifikatni chop etish
            </button>
          )}
          {result.wrongAnswers > 0 && (
            <Link
              to="/tests?mode=wrong"
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
            >
              <AlertTriangle className="h-4 w-4" />
              Xato savollarni mashq qilish
            </Link>
          )}
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <LayoutDashboard className="h-4 w-4" />
            Profilga o‘tish
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Home className="h-4 w-4" />
            Bosh sahifa
          </Link>
        </div>
      </div>

      {/* Detailed Breakdown */}
      <h2 className="mb-4 mt-10 text-xl font-bold text-slate-900 dark:text-white no-print">
        Savollar tahlili
      </h2>
      <ExamContentGuard label="Savollar tahlili himoyalangan" className="no-print">
        <div className="space-y-4">
        {result.breakdown.map((item) => (
          <div
            key={item.questionId}
            className={`rounded-2xl border bg-white p-6 shadow-sm dark:bg-slate-900 ${
              item.isCorrect
                ? "border-emerald-200 dark:border-emerald-900/50"
                : "border-rose-200 dark:border-rose-900/50"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                  {item.category.name}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {item.order}. {item.question}
                </h3>
              </div>
              {item.isCorrect ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  To‘g‘ri
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  <XCircle className="h-3.5 w-3.5" />
                  {item.selectedAnswer ? "Xato" : "Javobsiz"}
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {item.options.map((opt) => {
                const isUser = item.selectedAnswer === opt.id;
                const isRight = item.correctOption === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${
                      isRight
                        ? "border-emerald-400 bg-emerald-50 font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : isUser
                        ? "border-rose-400 bg-rose-50 font-semibold text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200"
                        : "border-slate-200 bg-slate-50/50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400"
                    }`}
                  >
                    <span className="mr-2 font-bold">{opt.id}.</span>
                    {opt.text}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
              <p>
                <strong>Izoh:</strong> {item.explanation}
              </p>
              {item.sourceReference && (
                <p className="mt-1 text-slate-500 dark:text-slate-400">
                  Manba: {item.sourceReference}
                </p>
              )}
            </div>

            <QuestionComments questionId={item.questionId} />
          </div>
        ))}
        </div>
      </ExamContentGuard>
    </div>
  );
}
