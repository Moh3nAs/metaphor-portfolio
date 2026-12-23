import { create } from "zustand";

export type NotificationTone = "info" | "success" | "warning" | "error";

export interface NotifyInput {
  title: string;
  message: string;
  tone?: NotificationTone;
  durationMs?: number;
}

export interface OsNotification {
  id: number;
  title: string;
  message: string;
  tone: NotificationTone;
  durationMs: number;
}

interface NotificationState {
  notifications: OsNotification[];
  nextId: number;
  notify: (input: NotifyInput) => number;
  dismiss: (id: number) => void;
  clear: () => void;
}

const DEFAULT_DURATION_MS = 6000;
const MAX_VISIBLE_NOTIFICATIONS = 4;

export const useNotificationStore = create<NotificationState>()((set, get): NotificationState => ({
  notifications: [],
  nextId: 1,
  notify: (input: NotifyInput): number => {
    const id = get().nextId;
    const notification: OsNotification = {
      id,
      title: input.title,
      message: input.message,
      tone: input.tone ?? "info",
      durationMs: input.durationMs ?? DEFAULT_DURATION_MS,
    };
    set((state) => ({
      nextId: state.nextId + 1,
      notifications: [...state.notifications, notification].slice(-MAX_VISIBLE_NOTIFICATIONS),
    }));
    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((notification) => notification.id !== id),
    })),
  clear: () => set({ notifications: [] }),
}));

/** Convenience helper for non-React modules such as API clients. */
export function notify(input: NotifyInput): number {
  return useNotificationStore.getState().notify(input);
}
