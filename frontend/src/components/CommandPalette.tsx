import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Calendar,
  Car,
  Compass,
  Gamepad2,
  Gift,
  GraduationCap,
  Search,
  Settings,
  Signpost,
  Sparkles,
  Swords,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";

interface QuickQuestionMatch {
  id: number;
  question: string;
  category?: { name: string };
}

const STATIC_COMMANDS = [
  { title: "AvtoIQ Drive 3D — 3D YHXX Avtodrom Simulyatori", to: "/drive-3d", icon: Car },
  { title: "AvtoIQ Ta’lim — Duolingo uslubidagi YHQ kurslari", to: "/learn", icon: Sparkles },
  { title: "Test va Imtihon markazi (60 bilet)", to: "/tests", icon: BookOpen },
  { title: "1v1 Bilim Duellari (Multiplayer)", to: "/duels", icon: Swords },
  { title: "Aqlli O‘quv Rejasi (SRS Takrorlash)", to: "/study-plan", icon: Calendar },
  { title: "Chorraha & Parkovka Simulyatori (30+)", to: "/simulator", icon: Compass },
  { title: "Bilim Arena (Sign Blitz & Tormoz)", to: "/arena", icon: Gamepad2 },
  { title: "Kunlik Missiyalar & XP Do‘koni", to: "/missions", icon: Gift },
  { title: "Avto-maktab & O‘quv Guruhlari", to: "/groups", icon: GraduationCap },
  { title: "Yo‘l belgilari ma’lumotnomasi", to: "/road-signs", icon: Signpost },
  { title: "YHQ Akademiyasi, Chiziqlar & MJTK Jarimalar", to: "/rules", icon: BookOpen },
  { title: "Interfeys va Dizayn Sozlamalari", to: "/settings", icon: Settings },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<QuickQuestionMatch[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || query.trim().length < 3) {
      setMatches([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get<{ questions: QuickQuestionMatch[] }>("/questions", {
          params: { search: query.trim(), limit: 6 },
        })
        .then((res) => setMatches(res.data.questions || []))
        .catch(() => setMatches([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  const filteredRoutes = STATIC_COMMANDS.filter((c) =>
    c.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  const go = (to: string) => {
    setOpen(false);
    setQuery("");
    navigate(to);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Tezkor qidiruv (Ctrl+K)"
        aria-label="Tezkor qidiruv"
        className="hidden h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-500 hover:border-brand-400 hover:text-slate-900 md:inline-flex 2xl:w-auto 2xl:px-2.5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <Search className="h-4 w-4 shrink-0" />
        <kbd className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold 2xl:inline-block dark:bg-slate-800">
          Ctrl+K
        </kbd>
      </button>

      <AnimatePresence>
        {open && (
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
                <Search className="h-4 w-4 text-brand-600" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Bo‘limlar yoki 1200 ta savol ichidan qidiring..."
                  className="flex-1 bg-transparent text-sm text-slate-900 outline-none dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto p-3">
                {filteredRoutes.length > 0 && (
                  <div className="mb-3">
                    <p className="px-2 pb-1.5 text-[10px] font-bold uppercase text-slate-400">
                      Sahifalar va Simulatorlar
                    </p>
                    <div className="space-y-1">
                      {filteredRoutes.map((r) => {
                        const Icon = r.icon;
                        return (
                          <button
                            key={r.to}
                            type="button"
                            onClick={() => go(r.to)}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950/60 dark:hover:text-brand-300"
                          >
                            <Icon className="h-4 w-4 text-brand-600" />
                            <span>{r.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {matches.length > 0 && (
                  <div>
                    <p className="px-2 pb-1.5 text-[10px] font-bold uppercase text-slate-400">
                      Bazadan topilgan savollar
                    </p>
                    <div className="space-y-1">
                      {matches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => go("/tests?mode=all")}
                          className="block w-full rounded-xl px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <span className="font-mono font-bold text-brand-600">
                            #{m.id}
                          </span>{" "}
                          <span className="line-clamp-1 font-medium">{m.question}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
