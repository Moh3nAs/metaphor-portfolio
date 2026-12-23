import { beforeEach, describe, expect, it, vi } from "vitest";
import { unlockEasterEgg } from "@/features/easter-eggs/unlock";
import { useDesktopStore } from "@/stores/desktopStore";
import { useNotificationStore } from "@/stores/notificationStore";

describe("unlockEasterEgg", () => {
  beforeEach(() => {
    useDesktopStore.setState({ unlockedEggs: [] });
    useNotificationStore.getState().clear();
  });

  it("unlocks once, announces the reward and reports new unlocks", () => {
    expect(unlockEasterEgg("konami")).toBe(true);
    expect(useDesktopStore.getState().unlockedEggs).toEqual(["konami"]);
    const notifications = useNotificationStore.getState().notifications;
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({ tone: "success" });
    expect(notifications[0]?.title).toContain("Secret unlocked");
  });

  it("does not announce an egg that was already unlocked", () => {
    unlockEasterEgg("konami");
    useNotificationStore.getState().clear();
    expect(unlockEasterEgg("konami")).toBe(false);
    expect(useNotificationStore.getState().notifications).toHaveLength(0);
  });
});
