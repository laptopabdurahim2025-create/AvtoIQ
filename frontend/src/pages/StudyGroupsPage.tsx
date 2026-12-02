import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Copy,
  Flame,
  GraduationCap,
  Loader2,
  Plus,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";
import type { TestSession } from "../types/api";

interface GroupMemberRow {
  id: string;
  user: {
    id: string;
    name: string;
    xp: number;
    streakDays: number;
    statistics: { testsCompleted: number; averageScore: number } | null;
  };
}

interface AssignmentRow {
  id: string;
  title: string;
  type: "TICKET" | "CATEGORY" | "EXAM";
  ticketNumber: number | null;
  categoryId: number | null;
  dueDate: string | null;
}

interface GroupItem {
  id: string;
  name: string;
  description: string | null;
  inviteCode: string;
  targetCategory: string;
  owner?: { id: string; name: string };
  assignments: AssignmentRow[];
  members: GroupMemberRow[];
}

export function StudyGroupsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [ownedGroups, setOwnedGroups] = useState<GroupItem[]>([]);
  const [joinedGroups, setJoinedGroups] = useState<GroupItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [inviteCode, setInviteCode] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [busy, setBusy] = useState(false);

  // New Assignment State
  const [assignGroupId, setAssignGroupId] = useState<string>("");
  const [assignTitle, setAssignTitle] = useState("");
  const [assignTicket, setAssignTicket] = useState(1);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{
        ownedGroups: GroupItem[];
        joinedGroups: GroupItem[];
      }>("/groups/my");
      setOwnedGroups(res.data.ownedGroups);
      setJoinedGroups(res.data.joinedGroups);
      if (res.data.ownedGroups.length > 0 && !assignGroupId) {
        setAssignGroupId(res.data.ownedGroups[0].id);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, "Guruhlarni yuklab bo‘lmadi."), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast, assignGroupId]);

  useEffect(() => {
    document.title = "Avto-maktab & O‘quv Guruhlari — AvtoIQ";
    if (user) void loadGroups();
  }, [user, loadGroups]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setBusy(true);
    try {
      await api.post("/groups/join", { inviteCode: inviteCode.trim() });
      setInviteCode("");
      showToast("Guruhga muvaffaqiyatli qo‘shildingiz!", "success");
      await loadGroups();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Kod noto‘g‘ri."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/groups", {
        name: groupName,
        description: groupDesc,
      });
      setGroupName("");
      setGroupDesc("");
      showToast("Yangi avto-maktab guruhi ochildi!", "success");
      await loadGroups();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Guruh yaratib bo‘lmadi."), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignGroupId) return;
    setBusy(true);
    try {
      await api.post(`/groups/${assignGroupId}/assignments`, {
        title: assignTitle,
        type: "TICKET",
        ticketNumber: assignTicket,
      });
      setAssignTitle("");
      showToast("Uyga vazifa barcha o‘quvchilarga yuborildi!", "success");
      await loadGroups();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Vazifani qo‘shib bo‘lmadi."), "error");
    } finally {
      setBusy(false);
    }
  };

  const startAssignment = async (a: AssignmentRow) => {
    try {
      if (a.type === "EXAM") {
        const res = await api.post<TestSession>("/tests/start", { mode: "EXAM" });
        navigate(`/test/${res.data.id}`);
      } else {
        const res = await api.post<TestSession>("/tests/practice/start", {
          type: "TICKET",
          ticketNumber: a.ticketNumber || 1,
        });
        navigate(`/test/${res.data.id}`);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, "Topshiriqni boshlab bo‘lmadi."), "error");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  const isInstructor = user?.role === "INSTRUCTOR" || user?.role === "ADMIN";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Avto-maktab & O‘quv Guruhlari
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              O‘qituvchi guruhiga qo‘shiling, uyga vazifalarni bajaring va guruh reytingida bellashing.
            </p>
          </div>
        </div>
      </div>

      {/* Join Group Box */}
      <form
        onSubmit={handleJoin}
        className="mb-8 flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <Users className="h-5 w-5 text-brand-600" />
        <input
          type="text"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          placeholder="Guruh taklif kodini kiriting (masalan: C8B21A)"
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-sm uppercase outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800"
        />
        <button
          type="submit"
          disabled={busy || !inviteCode.trim()}
          className="rounded-xl bg-brand-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          Guruhga qo‘shilish
        </button>
      </form>

      {/* Instructor Controls */}
      {isInstructor && (
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleCreateGroup}
            className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Plus className="h-4 w-4 text-brand-600" />
              Instruktor: Yangi o‘quv guruhi ochish
            </h2>
            <input
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Guruh nomi (masalan: Toshkent B-14 guruhi)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="Qisqacha izoh..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-bold text-white"
            >
              Guruh yaratish
            </button>
          </form>

          {ownedGroups.length > 0 && (
            <form
              onSubmit={handleCreateAssignment}
              className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ClipboardList className="h-4 w-4 text-brand-600" />
                Guruhga uyga vazifa berish
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={assignGroupId}
                  onChange={(e) => setAssignGroupId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {ownedGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={assignTicket}
                  onChange={(e) => setAssignTicket(Number(e.target.value))}
                  placeholder="Bilet #1..60"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <input
                required
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                placeholder="Topshiriq nomi (masalan: Bugun #12-biletni topshiring)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white dark:bg-brand-600"
              >
                Vazifani yuborish
              </button>
            </form>
          )}
        </div>
      )}

      {/* Groups Display */}
      {[...ownedGroups, ...joinedGroups].length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm font-bold">Siz hali birorta guruhga a’zo emassiz</p>
          <p className="mt-1 text-xs text-slate-500">
            Avto-maktab o‘qituvchingizdan 6 xonali taklif kodini oling yoki Admin panelda `INSTRUCTOR` rolini bering.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {[...ownedGroups, ...joinedGroups].map((g) => (
            <div
              key={g.id}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {g.name}
                  </h3>
                  {g.description && (
                    <p className="text-xs text-slate-500">{g.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(g.inviteCode);
                    showToast(`Taklif kodi nusxalandi: ${g.inviteCode}`, "info");
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2 font-mono text-xs font-extrabold text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                >
                  Kod: {g.inviteCode}
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <h4 className="mb-3 text-xs font-bold uppercase text-slate-500">
                    Topshiriqlar ({g.assignments.length})
                  </h4>
                  {g.assignments.length === 0 ? (
                    <p className="text-xs text-slate-400">Hali topshiriq berilmagan.</p>
                  ) : (
                    <div className="space-y-2">
                      {g.assignments.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                        >
                          <div>
                            <p className="font-bold">{a.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {a.type} {a.ticketNumber ? `#${a.ticketNumber}` : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void startAssignment(a)}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 font-bold text-white hover:bg-brand-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Bajarish
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="mb-3 text-xs font-bold uppercase text-slate-500">
                    O‘quvchilar natijalari ({g.members.length})
                  </h4>
                  <div className="space-y-2">
                    {g.members.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <span className="font-bold">{m.user.name}</span>
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1 text-amber-600">
                            <Flame className="h-3.5 w-3.5" />
                            {m.user.streakDays}k
                          </span>
                          <span className="font-mono font-bold text-brand-600">
                            {Math.round(m.user.statistics?.averageScore ?? 0)}% ({m.user.statistics?.testsCompleted ?? 0} test)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
