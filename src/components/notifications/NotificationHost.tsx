"use client";

import { AlertTriangle, CheckCircle2, Info, X, XCircle, type LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { useNotificationStore, type NotificationTone, type OsNotification } from "@/stores/notificationStore";

const TONE_ICON: Record<NotificationTone, LucideIcon> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

const TONE_COLOR: Record<NotificationTone, string> = {
  info: "var(--win-navy)",
  success: "var(--success)",
  warning: "var(--warning)",
  error: "var(--danger)",
};

function NotificationToast({
  notification,
  onDismiss,
}: {
  notification: OsNotification;
  onDismiss: (id: number) => void;
}) {
  const Icon = TONE_ICON[notification.tone];

  useEffect(() => {
    if (notification.durationMs <= 0) return;
    const timer = window.setTimeout(() => onDismiss(notification.id), notification.durationMs);
    return () => window.clearTimeout(timer);
  }, [notification.durationMs, notification.id, onDismiss]);

  return (
    <div
      className="retro-notification"
      role={notification.tone === "error" ? "alert" : "status"}
    >
      <Icon
        size={18}
        className="retro-notification__icon"
        style={{ color: TONE_COLOR[notification.tone] }}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="retro-notification__title">{notification.title}</div>
        <div className="retro-notification__message break-words">{notification.message}</div>
      </div>
      <button
        type="button"
        className="retro-icon-btn h-6 min-h-0 w-6 min-w-0 shrink-0 p-0"
        aria-label={`Dismiss notification: ${notification.title}`}
        onClick={() => onDismiss(notification.id)}
      >
        <X size={12} aria-hidden="true" />
      </button>
    </div>
  );
}

export function NotificationHost() {
  const notifications = useNotificationStore((state) => state.notifications);
  const dismiss = useNotificationStore((state) => state.dismiss);

  if (notifications.length === 0) return null;

  return (
    <section className="notification-stack" aria-label="Notifications">
      {notifications.map((notification) => (
        <NotificationToast key={notification.id} notification={notification} onDismiss={dismiss} />
      ))}
    </section>
  );
}
