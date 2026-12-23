import { PixelIcon } from "@/components/ui/PixelIcon";

export function AppLoading() {
  return (
    <div
      className="flex h-full min-h-32 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-win-muted"
      role="status"
    >
      <PixelIcon name="clippy" size={44} className="animate-pulse" />
      <span>Loading application…</span>
    </div>
  );
}
