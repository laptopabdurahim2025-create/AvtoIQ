import {
  Bot,
  CheckCircle2,
  Copy,
  Crown,
  Flame,
  Loader2,
  Play,
  Shield,
  Swords,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ExamContentGuard } from "../components/ExamContentGuard";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";

interface DuelParticipantState {
  id: string;
  userId: string | null;
  isBot: boolean;
  displayName: string;
  score: number;
  correctCount: number;
  answeredCount: number;
  finishedAt: string | null;
}

interface DuelQuestionItem {
  order: number;
  id: number;
  category: { id: number; name: string };
  question: string;
  options: Array<{ id: string; text: string }>;
  image: string | null;
  correctOption?: string;
  explanation?: string;
}

interface DuelState {
  id: string;
  code: string;
  status: "WAITING" | "ACTIVE" | "FINISHED";
  isBotMatch: boolean;
  winnerId: string | null;
  totalQuestions: number;
  participants: DuelParticipantState[];
  questions: DuelQuestionItem[];
}

interface DuelLeaderRow {
  id: string;
  name: string;
  duelRating: number;
  duelsPlayed: number;
  duelsWon: number;
  equippedTitle: string | null;
}

function getLeagueName(rating: number) {
  if (rating >= 1400) return { label: "Master Liga", color: "text-violet-600 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-300" };
  if (rating >= 1200) return { label: "Oltin Liga", color: "text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300" };
  if (rating >= 1050) return { label: "Kumush Liga", color: "text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300" };
  return { label: "Bronza Liga", color: "text-orange-700 bg-orange-50 dark:bg-orange-950/60 dark:text-orange-300" };
}

export function DuelsPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeDuel, setActiveDuel] = useState<DuelState | null>(null);
  const [joinCode, setJoinCode] = useState(searchParams.get("code") || "");
  const [leaders, setLeaders] = useState<DuelLeaderRow[]>([]);
  const [recentDuels, setRecentDuels] = useState<
    Array<{
      id: string;
      code: string;
      status: string;
      winnerId: string | null;
      participants: Array<{ displayName: string; score: number; userId: string | null }>;
    }>
  >([]);
  const [busy, setBusy] = useState(false);

  // Per-question answer tracking on client
  const [qIndex, setQIndex] = useState(0);
  const [localFeedback, setLocalFeedback] = useState<{
    questionId: number;
    selectedAnswer: string;
    isCorrect: boolean;
    correctOption: string;
    explanation: string;
    points: number;
  } | null>(null);
  const questionStartRef = useRef<number>(Date.now());

  const loadLobbyData = useCallback(async () => {
    try {
      const [rRes, mRes] = await Promise.all([
        api.get<{ leaders: DuelLeaderRow[] }>("/duels/ratings"),
        user ? api.get<{ duels: typeof recentDuels }>("/duels/my") : Promise.resolve({ data: { duels: [] } }),
      ]);
      setLeaders(rRes.data.leaders);
      setRecentDuels(mRes.data.duels);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    document.title = "1v1 Bilim Duellari — AvtoIQ";
    void loadLobbyData();
  }, [loadLobbyData]);

  // Auto-load room if ?room= is present
  useEffect(() => {
    const roomId = searchParams.get("room");
    if (roomId && user && !activeDuel) {
      api
        .get<DuelState>(`/duels/${roomId}`)
        .then((res) => {
          setActiveDuel(res.data);
          const me = res.data.participants.find((p) => p.userId === user.id);
          if (me) setQIndex(Math.min(res.data.totalQuestions - 1, me.answeredCount));
          questionStartRef.current = Date.now();
        })
        .catch(() => {});
    }
  }, [searchParams, user, activeDuel]);

  // Real-time SSE stream for active duel room
  useEffect(() => {
    if (!activeDuel || activeDuel.status === "FINISHED") return;
    const base = import.meta.env.VITE_API_URL || "/api/v1";
    const es = new EventSource(`${base}/duels/${activeDuel.id}/stream`, {
      withCredentials: true,
    });
    es.onmessage = (event) => {
      try {
        const nextState = JSON.parse(event.data) as DuelState;
        setActiveDuel(nextState);
        if (nextState.status === "FINISHED") {
          void refreshUser();
          void loadLobbyData();
        }
      } catch {
        // ignore parse error
      }
    };
    return () => es.close();
  }, [activeDuel?.id, activeDuel?.status, refreshUser, loadLobbyData]);

  const handleCreateRoom = async () => {
    setBusy(true);
    try {
      const res = await api.post<DuelState>("/duels/create");
      setActiveDuel(res.data);
      setQIndex(0);
      setLocalFeedback(null);
      setSearchParams({ room: res.data.id });
      showToast(`Xona yaratildi! Kod: ${res.data.code}`, "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Xona yaratib bo‘lmadi."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setBusy(true);
    try {
      const res = await api.post<DuelState>("/duels/join", { code: joinCode.trim() });
      setActiveDuel(res.data);
      const me = res.data.participants.find((p) => p.userId === user?.id);
      setQIndex(me ? Math.min(res.data.totalQuestions - 1, me.answeredCount) : 0);
      setLocalFeedback(null);
      questionStartRef.current = Date.now();
      setSearchParams({ room: res.data.id });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Xonaga kirib bo‘lmadi."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleBotMatch = async () => {
    setBusy(true);
    try {
      const res = await api.post<DuelState>("/duels/bot-match");
      setActiveDuel(res.data);
      setQIndex(0);
      setLocalFeedback(null);
      questionStartRef.current = Date.now();
      setSearchParams({ room: res.data.id });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Bot duelini boshlab bo‘lmadi."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleAnswer = async (optId: string) => {
    if (!activeDuel || activeDuel.status !== "ACTIVE" || localFeedback) return;
    const currentQ = activeDuel.questions[qIndex];
    if (!currentQ) return;

    const elapsedMs = Math.max(400, Date.now() - questionStartRef.current);
    try {
      const res = await api.post<{
        isCorrect: boolean;
        correctOption: string;
        explanation: string;
        points: number;
        state: DuelState;
      }>(`/duels/${activeDuel.id}/answer`, {
        questionId: currentQ.id,
        selectedAnswer: optId,
        elapsedMs,
      });

      setLocalFeedback({
        questionId: currentQ.id,
        selectedAnswer: optId,
        isCorrect: res.data.isCorrect,
        correctOption: res.data.correctOption,
        explanation: res.data.explanation,
        points: res.data.points,
      });
      setActiveDuel(res.data.state);

      setTimeout(() => {
        if (qIndex + 1 < res.data.state.totalQuestions) {
          setQIndex((i) => i + 1);
          setLocalFeedback(null);
          questionStartRef.current = Date.now();
        } else if (res.data.state.status === "FINISHED") {
          void refreshUser();
          void loadLobbyData();
        }
      }, 1300);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Javob yuborilmadi."), "error");
    }
  };

  const copyInvite = () => {
    if (!activeDuel) return;
    const link = `${window.location.origin}/duels?code=${activeDuel.code}`;
    void navigator.clipboard.writeText(link);
    showToast("Taklif havolasi nusxalandi!", "info");
  };

  const exitRoom = () => {
    setActiveDuel(null);
    setLocalFeedback(null);
    setSearchParams({});
    void loadLobbyData();
  };

  const myParticipant = activeDuel?.participants.find((p) => p.userId === user?.id);
  const opponent = activeDuel?.participants.find((p) => p.userId !== user?.id);
  const iFinishedAll =
    Boolean(myParticipant && activeDuel && myParticipant.answeredCount >= activeDuel.totalQuestions);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-lg shadow-rose-600/25">
            <Swords className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              1v1 Bilim Duellari
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Do‘stlaringiz yoki Robo-Instruktor bilan 10 ta savolda tezkor bellashing!
            </p>
          </div>
        </div>

        {user && (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <Shield className="h-4 w-4 text-brand-600" />
            <span>Duel Reyting: <strong className="font-mono text-brand-600">{user.duelRating ?? 1000}</strong></span>
            <span className={`rounded-lg px-2 py-0.5 ${getLeagueName(user.duelRating ?? 1000).color}`}>
              {getLeagueName(user.duelRating ?? 1000).label}
            </span>
          </div>
        )}
      </div>

      {/* ACTIVE DUEL ROOM VIEW */}
      {activeDuel ? (
        <div className="space-y-6">
          {/* Live Scoreboard */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="rounded-lg bg-slate-100 px-3 py-1 font-mono font-bold dark:bg-slate-800">
                Xona: #{activeDuel.code} • {activeDuel.status}
              </span>
              <button
                type="button"
                onClick={exitRoom}
                className="font-semibold text-slate-500 hover:text-rose-600"
              >
                ← Lobbi sahifasiga qaytish
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[myParticipant, opponent].map((p, idx) =>
                p ? (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-4 ${
                      idx === 0
                        ? "border-brand-300 bg-brand-50/60 dark:border-brand-800 dark:bg-brand-950/30"
                        : "border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-bold">
                        {p.isBot && <Bot className="h-4 w-4 text-sky-500" />}
                        {p.displayName} {idx === 0 ? "(Siz)" : ""}
                      </span>
                      <span className="font-mono text-lg font-black text-brand-600">
                        {p.score} ball
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        style={{
                          width: `${(p.answeredCount / activeDuel.totalQuestions) * 100}%`,
                        }}
                        className={`h-full transition-all ${
                          idx === 0 ? "bg-brand-600" : "bg-rose-500"
                        }`}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Javob: {p.answeredCount}/{activeDuel.totalQuestions} • To‘g‘ri: {p.correctCount}
                    </p>
                  </div>
                ) : (
                  <div
                    key="waiting-slot"
                    className="flex items-center justify-center rounded-2xl border border-dashed border-slate-300 p-4 text-xs text-slate-500 dark:border-slate-700"
                  >
                    2-ishtirokchi kutilmoqda...
                  </div>
                )
              )}
            </div>
          </div>

          {activeDuel.status === "WAITING" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-600" />
              <h2 className="mt-4 text-xl font-bold">Raqib kutilmoqda...</h2>
              <p className="mt-1 text-sm text-slate-500">
                Do‘stingizga quyidagi xona kodini yoki havolani yuboring:
              </p>
              <div className="mx-auto mt-4 inline-flex items-center gap-3 rounded-2xl border-2 border-brand-500/40 bg-brand-50 px-6 py-3 font-mono text-2xl font-black text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                <span>{activeDuel.code}</span>
                <button
                  type="button"
                  onClick={copyInvite}
                  className="rounded-lg bg-white p-2 text-slate-700 shadow-sm hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  title="Havolani nusxalash"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {activeDuel.status === "ACTIVE" && !iFinishedAll && activeDuel.questions[qIndex] && (
            <ExamContentGuard label="Duel savollari himoyalangan">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between text-xs font-bold">
                  <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    {activeDuel.questions[qIndex].category.name}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-amber-600 dark:text-amber-400">
                    <Flame className="h-4 w-4" />
                    Savol {qIndex + 1} / {activeDuel.totalQuestions}
                  </span>
                </div>

                <h2 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl dark:text-white">
                  {activeDuel.questions[qIndex].question}
                </h2>

                <div className="mt-5 space-y-2.5">
                  {activeDuel.questions[qIndex].options.map((opt) => {
                    const isSelected = localFeedback?.selectedAnswer === opt.id;
                    const isRight = localFeedback?.correctOption === opt.id;
                    const isWrong = localFeedback && isSelected && !localFeedback.isCorrect;
                    let cls =
                      "border-slate-200 bg-slate-50 text-slate-900 hover:border-brand-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";
                    if (localFeedback) {
                      if (isRight) cls = "border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/60 dark:text-emerald-200";
                      else if (isWrong) cls = "border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/60 dark:text-rose-200";
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(localFeedback)}
                        onClick={() => void handleAnswer(opt.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left text-sm font-semibold transition ${cls}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white font-mono font-bold text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200">
                            {opt.id}
                          </span>
                          <span>{opt.text}</span>
                        </div>
                        {localFeedback && isRight && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                        {localFeedback && isWrong && <XCircle className="h-5 w-5 text-rose-600" />}
                      </button>
                    );
                  })}
                </div>

                {localFeedback && (
                  <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-xs dark:bg-slate-950">
                    <strong className={localFeedback.isCorrect ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                      {localFeedback.isCorrect ? `To‘g‘ri! +${localFeedback.points} ball` : "Xato javob"}
                    </strong>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">
                      {localFeedback.explanation}
                    </p>
                  </div>
                )}
              </div>
            </ExamContentGuard>
          )}

          {activeDuel.status === "ACTIVE" && iFinishedAll && (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-600" />
              <p className="mt-3 text-sm font-bold">
                Siz barcha savollarni tugatdingiz! Raqib tugatishini kutyapmiz...
              </p>
            </div>
          )}

          {activeDuel.status === "FINISHED" && (
            <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-center">
                <Trophy
                  className={`mx-auto h-14 w-14 ${
                    activeDuel.winnerId === user?.id ? "text-amber-500" : "text-slate-400"
                  }`}
                />
                <h2 className="mt-3 text-2xl font-black">
                  {activeDuel.winnerId === null
                    ? "Durang natija!"
                    : activeDuel.winnerId === user?.id
                    ? "Tabriklaymiz, siz g‘olib bo‘ldingiz!"
                    : "Raqib ustun keldi — qayta urinib ko‘ring!"}
                </h2>
                <button
                  type="button"
                  onClick={exitRoom}
                  className="mt-5 rounded-xl bg-brand-600 px-6 py-2.5 text-xs font-bold text-white"
                >
                  Yangi duel boshlash
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* LOBBY VIEW */
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950">
                    <Bot className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold">Bot bilan tezkor duel</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Kutmasdan hoziroq YHQ Robo-Instruktor bilan 10 savolda kuch sinashing.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleBotMatch()}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-xs font-bold text-white hover:bg-brand-700"
                >
                  <Play className="h-4 w-4" />
                  Bot bilan boshlash
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950">
                    <Users className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold">Do‘stni duelga chaqirish</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Shaxsiy xona ochib 6 belgili kodni do‘stingizga yuboring.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCreateRoom()}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 dark:bg-rose-600"
                >
                  <Swords className="h-4 w-4" />
                  Xona yaratish
                </button>
              </div>
            </div>

            {/* Join Room Form */}
            <form
              onSubmit={handleJoinRoom}
              className="flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Xona kodini kiriting (masalan: A4F2C1)"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-sm uppercase outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                disabled={busy || !joinCode.trim()}
                className="rounded-xl bg-brand-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                Xonaga kirish
              </button>
            </form>

            {recentDuels.length > 0 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-3 text-sm font-bold">Oxirgi duellaringiz</h3>
                <div className="space-y-2">
                  {recentDuels.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs dark:border-slate-800"
                    >
                      <span className="font-mono font-bold">#{d.code}</span>
                      <span>
                        {d.participants.map((p) => `${p.displayName} (${p.score})`).join(" vs ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Duel Leaderboard */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold">
              <Crown className="h-5 w-5 text-amber-500" />
              Duel Ligasi Reytingi
            </h2>
            <div className="space-y-2.5">
              {leaders.map((l, idx) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-100 p-3 text-xs dark:border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-black text-brand-600">#{idx + 1}</span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{l.name}</p>
                      <p className="text-[10px] text-slate-400">
                        G‘alaba: {l.duelsWon}/{l.duelsPlayed}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-brand-50 px-2.5 py-1 font-mono font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    {l.duelRating} ELO
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
