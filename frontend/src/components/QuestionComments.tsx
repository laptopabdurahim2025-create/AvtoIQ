import { CheckCircle2, Loader2, MessageSquare, Send, ThumbsUp, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api, getApiErrorMessage } from "../lib/api";

interface CommentRow {
  id: string;
  questionId: number;
  content: string;
  isPinned: boolean;
  isVerified: boolean;
  likesCount: number;
  likedByMe: boolean;
  createdAt: string;
  user: {
    id: string;
    name: string;
    role: string;
    equippedTitle?: string | null;
  };
}

export function QuestionComments({ questionId }: { questionId: number }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);

  const loadComments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ comments: CommentRow[] }>(`/comments/question/${questionId}`);
      setComments(res.data.comments);
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [questionId]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await api.post<{ comment: CommentRow }>(`/comments/question/${questionId}`, {
        content: content.trim(),
      });
      setComments((prev) => [res.data.comment, ...prev]);
      setContent("");
      showToast("Izohingiz qo‘shildi (+3 XP)!", "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Izoh qoldirish uchun tizimga kiring."), "error");
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (commentId: string) => {
    try {
      const res = await api.post<{ liked: boolean; likesCount: number }>(
        `/comments/${commentId}/like`
      );
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, likedByMe: res.data.liked, likesCount: res.data.likesCount }
            : c
        )
      );
    } catch {
      showToast("Layk bosish uchun tizimga kiring.", "info");
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch {
      showToast("O‘chirib bo‘lmadi.", "error");
    }
  };

  return (
    <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mb-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <MessageSquare className="h-3.5 w-3.5 text-brand-600" />
          Savol muhokamasi & Eslab qolish sirlari ({comments.length})
        </span>
      </div>

      {user && (
        <form onSubmit={handlePost} className="mb-3 flex gap-2">
          <input
            type="text"
            minLength={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Eslab qolish usuli yoki savol yozing..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="submit"
            disabled={posting}
            className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3.5 py-2 font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      )}

      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
      ) : comments.length === 0 ? (
        <p className="text-slate-400">Hali izohlar yo‘q. Birinchi bo‘lib fikr qoldiring!</p>
      ) : (
        <div className="space-y-2">
          {comments.map((c) => (
            <div
              key={c.id}
              className={`rounded-xl border p-3 ${
                c.isVerified
                  ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30"
                  : "border-slate-200/70 bg-white dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {c.user.name}
                  </span>
                  {c.user.equippedTitle && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      {c.user.equippedTitle}
                    </span>
                  )}
                  {c.isVerified && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Tasdiqlangan
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleLike(c.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-bold ${
                      c.likedByMe
                        ? "bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                        : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {c.likesCount}
                  </button>
                  {(user?.id === c.user.id || user?.role === "ADMIN") && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(c.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-slate-700 dark:text-slate-300">{c.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
