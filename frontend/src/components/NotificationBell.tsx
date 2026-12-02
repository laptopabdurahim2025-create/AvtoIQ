import { Bell, CheckCheck, Megaphone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

interface AnnouncementRow {
  id: string;
  title: string;
  message: string;
  tone: "INFO" | "SUCCESS" | "WARNING";
}

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      if (user) {
        const res = await api.get<{
          notifications: NotificationRow[];
          unreadCount: number;
          announcements: AnnouncementRow[];
        }>("/notifications");
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unreadCount);
        setAnnouncements(res.data.announcements);
      } else {
        const res = await api.get<{ announcements: AnnouncementRow[] }>(
          "/notifications/announcements"
        );
        setAnnouncements(res.data.announcements);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((p) => !p);
          if (!open) void loadNotifications();
        }}
        title="Bildirishnomalar"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
      >
        <Bell className="h-4 w-4" />
        {(unreadCount > 0 || announcements.length > 0) && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
            {unreadCount > 0 ? unreadCount : "!"}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <span className="text-xs font-bold">Bildirishnomalar</span>
              {user && unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Barchasini o‘qish
                </button>
              )}
            </div>

            <div className="max-h-80 space-y-2 overflow-y-auto p-3 text-xs">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  <p className="flex items-center gap-1 font-bold">
                    <Megaphone className="h-3.5 w-3.5" />
                    {a.title}
                  </p>
                  <p className="mt-1 text-[11px]">{a.message}</p>
                </div>
              ))}

              {user && notifications.length === 0 && announcements.length === 0 && (
                <p className="py-6 text-center text-slate-400">
                  Hozircha yangi bildirishnomalar yo‘q.
                </p>
              )}

              {notifications.map((n) => (
                <Link
                  key={n.id}
                  to={n.link || "/dashboard"}
                  onClick={() => setOpen(false)}
                  className={`block rounded-2xl border p-3 transition ${
                    n.isRead
                      ? "border-slate-100 bg-slate-50/50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400"
                      : "border-brand-200 bg-brand-50/60 font-medium text-slate-900 dark:border-brand-900 dark:bg-brand-950/40 dark:text-white"
                  }`}
                >
                  <p className="font-bold">{n.title}</p>
                  <p className="mt-0.5 text-[11px] opacity-85">{n.body}</p>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
