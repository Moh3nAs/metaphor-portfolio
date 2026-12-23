import { getEasterEgg, type EasterEggId } from "@/content/easter-eggs/registry";
import { playSystemSound } from "@/os/sound/soundManager";
import { useDesktopStore } from "@/stores/desktopStore";
import { notify } from "@/stores/notificationStore";

/**
 * Unlocks an easter egg once, announces it and returns whether it was new.
 * Progress is persisted by the desktop store so unlocked surprises survive a
 * refresh without ever being shown twice.
 */
export function unlockEasterEgg(eggId: EasterEggId): boolean {
  const isNew = useDesktopStore.getState().unlockEgg(eggId);
  if (!isNew) return false;
  const egg = getEasterEgg(eggId);
  playSystemSound("egg");
  notify({
    title: `Secret unlocked: ${egg.name}`,
    message: egg.reward,
    tone: "success",
    durationMs: 8000,
  });
  return true;
}
