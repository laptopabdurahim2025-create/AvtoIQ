import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Layers, Loader2, RefreshCw, RotateCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CategorySelect } from "../components/CategorySelect";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { api } from "../lib/api";
import type { Category } from "../types/api";

interface FlashcardQuestion {
  id: number;
  question: string;
  options: Array<{ id: string; text: string }>;
  category?: { id: number; name: string };
}

export function FlashcardsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<number>(0);
  const [cards, setCards] = useState<FlashcardQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadCards = useCallback(async (catId: number) => {
    setLoading(true);
    setFlipped(false);
    setIndex(0);
    try {
      const res = catId > 0
        ? await api.get<{ questions: FlashcardQuestion[] }>(`/questions/category/${catId}`)
        : await api.get<{ questions: FlashcardQuestion[] }>("/questions/random?count=25");
      setCards(res.data.questions);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Flashcard (Tezkor yodlash) — AvtoIQ";
    api.get<{ categories: Category[] }>("/categories").then((r) => setCategories(r.data.categories)).catch(() => {});
    void loadCards(0);
  }, [loadCards]);

  const current = cards[index];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
            <Layers className="h-3.5 w-3.5" />
            Tezkor takrorlash
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            Flashcard Yodlash Rejimi
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Kartochkani bosib variantlarni ko‘ring va bilimingizni tezkor sinang.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="w-full sm:w-72">
            <CategorySelect
              categories={categories}
              value={selectedCat}
              onChange={(val) => {
                setSelectedCat(val);
                void loadCards(val);
              }}
              includeAllOption
              allLabel="Tasodifiy 25 ta savol"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadCards(selectedCat)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            title="Yangilash"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex h-72 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
        </div>
      ) : !current ? null : (
        <div className="space-y-6">
          <ExamContentGuard label="Flashcard savollari himoyalangan">
            <motion.div
              key={`${current.id}-${flipped}`}
              initial={{ rotateY: 90, opacity: 0.6 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ duration: 0.25 }}
              onClick={() => setFlipped((f) => !f)}
              className="cursor-pointer rounded-3xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span className="text-brand-600 dark:text-brand-400">
                  {current.category?.name || "YHQ"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <RotateCw className="h-3.5 w-3.5" />
                  {flipped ? "Savolga qaytish" : "Variantlarni ko‘rish"}
                </span>
              </div>

              {!flipped ? (
                <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
                  <span className="mb-3 font-mono text-xs text-slate-400">
                    #{current.id}
                  </span>
                  <h2 className="text-xl font-bold leading-snug text-slate-900 sm:text-2xl dark:text-white">
                    {current.question}
                  </h2>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  <p className="mb-3 text-sm font-bold text-slate-500 dark:text-slate-400">
                    Variantlar:
                  </p>
                  {current.options.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm font-medium text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <span className="mr-2 font-mono font-bold text-brand-600 dark:text-brand-400">
                        {o.id}.
                      </span>
                      {o.text}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </ExamContentGuard>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => {
                setIndex((i) => Math.max(0, i - 1));
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
              Oldingi
            </button>
            <span className="font-mono text-sm font-bold text-slate-600 dark:text-slate-300">
              {index + 1} / {cards.length}
            </span>
            <button
              type="button"
              disabled={index >= cards.length - 1}
              onClick={() => {
                setIndex((i) => Math.min(cards.length - 1, i + 1));
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
            >
              Keyingi
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
