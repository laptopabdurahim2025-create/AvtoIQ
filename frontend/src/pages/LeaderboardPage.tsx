import { Award, Flame, Loader2, Medal, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

interface LeaderRow {
  rank: number;
  userId: string;
  name: string;
  avatar: string | null;
  streakDays: number;
  testsCompleted: number;
  averageScore: number;
  bestScore: number;
}

interface BadgeRow {
  key: string;
  name: string;
  description: string;
  unlocked: boolean;
}

export function LeaderboardPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [badges, setBadges] = useState<BadgeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Reyting va Yutuqlar — AvtoIQ";
    Promise.all([
      api.get<{ leaderboard: LeaderRow[] }>("/tests/leaderboard"),
      user
        ? api.get<{ badges: BadgeRow[] }>("/tests/badges")
        : Promise.resolve({ data: { badges: [] } }),
    ])
      .then(([lRes, bRes]) => {
        setRows(lRes.data.leaderboard);
        setBadges(bRes.data.badges);
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <Trophy className="h-3.5 w-3.5" />
          Faol Foydalanuvchilar
        </span>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
          Umumiy Reyting va Yutuqlar
        </h1>
      </div>

      {user && badges.length > 0 && (
        <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Award className="h-5 w-5 text-brand-600" />
            Sizning yutuq nishonlaringiz
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {badges.map((b) => (
              <div
                key={b.key}
                className={`rounded-2xl border p-4 text-center transition ${
                  b.unlocked
                    ? "border-brand-400 bg-brand-50/70 dark:border-brand-700 dark:bg-brand-950/40"
                    : "border-slate-200 bg-slate-50 opacity-55 dark:border-slate-800 dark:bg-slate-950"
                }`}
              >
                <Medal
                  className={`mx-auto h-7 w-7 ${
                    b.unlocked ? "text-amber-500" : "text-slate-400"
                  }`}
                />
                <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">
                  {b.name}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Hali reyting jadvali shakllanmagan. Birinchi bo‘lib test ishlang!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                  <th className="pb-3">#</th>
                  <th className="pb-3">Foydalanuvchi</th>
                  <th className="pb-3">Testlar</th>
                  <th className="pb-3">O‘rtacha</th>
                  <th className="pb-3">Eng yaxshi</th>
                  <th className="pb-3 text-right">Seriya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((r) => (
                  <tr key={r.userId}>
                    <td className="py-3 font-mono font-bold text-brand-600">
                      #{r.rank}
                    </td>
                    <td className="py-3 font-semibold text-slate-900 dark:text-white">
                      {r.name}
                    </td>
                    <td className="py-3">{r.testsCompleted}</td>
                    <td className="py-3">{r.averageScore}%</td>
                    <td className="py-3 font-bold text-emerald-600">
                      {r.bestScore}%
                    </td>
                    <td className="py-3 text-right">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-600">
                        <Flame className="h-3.5 w-3.5" />
                        {r.streakDays} kun
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
