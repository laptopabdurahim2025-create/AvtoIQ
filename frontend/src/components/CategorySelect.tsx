import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Layers, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Category } from "../types/api";

interface CategorySelectProps {
  categories: Category[];
  value: number;
  onChange: (categoryId: number) => void;
  includeAllOption?: boolean;
  allLabel?: string;
}

export function CategorySelect({
  categories,
  value,
  onChange,
  includeAllOption = false,
  allLabel = "Barcha kategoriyalar",
}: CategorySelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const selectedCat = categories.find((c) => c.id === value);
  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/90 px-4 py-3 text-left text-sm font-semibold text-slate-900 shadow-sm transition hover:border-brand-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800/90 dark:text-white"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
            <Layers className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">
            {value === 0 && includeAllOption
              ? allLabel
              : selectedCat
              ? selectedCat.name
              : "Kategoriyani tanlang"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {selectedCat && (
            <span className="rounded-lg bg-brand-600/10 px-2 py-0.5 font-mono text-xs font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
              {selectedCat.questionCount}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              open ? "rotate-180 text-brand-600" : ""
            }`}
          />
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/95"
          >
            <div className="border-b border-slate-100 p-2.5 dark:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Kategoriya qidirish..."
                  className="w-full rounded-xl bg-slate-100 py-2 pl-8 pr-3 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-brand-500/30 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto p-1.5">
              {includeAllOption && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(0);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                    value === 0
                      ? "bg-brand-600 text-white"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{allLabel}</span>
                  {value === 0 && <Check className="h-3.5 w-3.5" />}
                </button>
              )}

              {filtered.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  Kategoriya topilmadi
                </p>
              ) : (
                filtered.map((c) => {
                  const isSelected = c.id === value;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onChange(c.id);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                        isSelected
                          ? "bg-brand-600 font-bold text-white shadow-sm"
                          : "font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="truncate">{c.name}</span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {c.questionCount} savol
                        </span>
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
