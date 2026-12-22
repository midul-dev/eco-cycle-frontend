"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: "REQUEST" | "STATUS" | "PAYMENT" | "RECYCLING";
  requestId: string | null;
  isRead: boolean;
  createdAt: string;
}

interface NotificationsPayload {
  notifications: NotificationItem[];
  unreadCount: number;
}

function formatTimeAgo(dateString: string): string {
  const diffSeconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateString).toLocaleDateString();
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    try {
      const res = await apiFetch<NotificationsPayload>("/notifications", {
        cache: "no-store",
      });
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch {
      // Silently fail background badge refresh so header stays unobstructed
    } finally {
      if (showSkeleton) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchNotifications(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchNotifications]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      void fetchNotifications(notifications.length === 0);
    }
  }

  async function handleMarkRead(item: NotificationItem) {
    if (item.isRead) return;
    try {
      const res = await apiFetch<{ notification: NotificationItem; unreadCount: number }>(
        `/notifications/${item._id}/read`,
        { method: "PATCH" },
      );
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark notification as read");
    }
  }

  async function handleMarkAllRead() {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await apiFetch<{ unreadCount: number }>("/notifications/read-all", {
        method: "PATCH",
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark all as read");
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="relative size-10 rounded-lg border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
          />
        }
      >
        <Bell className="size-4 text-muted-foreground" strokeWidth={1.75} />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none tabular-nums text-primary-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-0 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Notifications</p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </p>
          </div>
          {unreadCount > 0 ? (
            <Button
              variant="ghost"
              className="h-9 shrink-0 rounded-lg px-2.5 text-xs font-medium text-foreground hover:bg-muted"
              disabled={markingAll}
              onClick={() => void handleMarkAllRead()}
            >
              <CheckCheck className="size-3.5" strokeWidth={1.75} />
              Mark all read
            </Button>
          ) : null}
        </div>

        <div className="max-h-[min(24rem,calc(100dvh-10rem))] divide-y divide-slate-100 overflow-y-auto">
          {loading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="space-y-1.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-full" />
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            notifications.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => void handleMarkRead(item)}
                className={cn(
                  "flex min-h-11 w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                  !item.isRead && "bg-muted/40",
                )}
              >
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    item.isRead ? "bg-transparent" : "bg-primary",
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={cn(
                        "text-xs leading-snug",
                        item.isRead
                          ? "font-medium text-foreground/80"
                          : "font-semibold text-foreground",
                      )}
                    >
                      {item.title}
                    </p>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      {formatTimeAgo(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.message}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
