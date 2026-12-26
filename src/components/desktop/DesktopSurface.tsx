"use client";

import { Image as ImageIcon, Info, LayoutGrid, Monitor, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import { DesktopIcons } from "@/components/desktop/DesktopIcons";
import { ContextMenu, type ContextMenuItem } from "@/components/menus/ContextMenu";
import { getVisibleDesktopIcons } from "@/config/desktop-icons";
import { useElementSize } from "@/hooks/useElementSize";
import { useDesktopLauncher } from "@/os/desktop/DesktopLauncherContext";
import { useWindowStore } from "@/os/window-manager/windowStore";
import { useDesktopStore } from "@/stores/desktopStore";
import { getNotepadIconId, useNotepadStore } from "@/stores/notepadStore";

/**
 * The desktop working area (everything above the taskbar): wallpaper hit area,
 * icon layer, desktop selection and the right-click context menu.
 */
export function DesktopSurface() {
  const [surfaceRef, size] = useElementSize<HTMLDivElement>();
  const launcher = useDesktopLauncher();
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const unlockedEggs = useDesktopStore((state) => state.unlockedEggs);
  const arrangeIcons = useDesktopStore((state) => state.arrangeIcons);
  const refreshDesktop = useDesktopStore((state) => state.refreshDesktop);
  const notes = useNotepadStore((state) => state.notes);

  const viewport = useMemo(
    () => ({
      width: Math.max(320, Math.round(size.width)),
      height: Math.max(240, Math.round(size.height)),
    }),
    [size.height, size.width],
  );

  useEffect(() => {
    if (size.width > 0 && size.height > 0) {
      useWindowStore.getState().setViewport(viewport.width, viewport.height);
    }
  }, [viewport.height, viewport.width, size.height, size.width]);

  const handleSurfacePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      setSelectedIconId(null);
    }
  }, []);

  const handleContextMenu = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    setSelectedIconId(null);
    setMenu({ x: event.clientX, y: event.clientY });
  }, []);

  const openControlPanelDisplay = useCallback(() => {
    launcher.openApp("control-panel", "/control-panel#display");
  }, [launcher]);

  const menuItems: ContextMenuItem[] = [
    {
      id: "refresh",
      label: "Refresh",
      icon: RefreshCw,
      onSelect: () => {
        refreshDesktop(viewport);
        setSelectedIconId(null);
      },
    },
    {
      id: "arrange",
      label: "Arrange Icons",
      icon: LayoutGrid,
      onSelect: () => {
        const visibleIds = [
          ...getVisibleDesktopIcons(unlockedEggs).map((icon) => icon.id),
          ...notes.map((note) => getNotepadIconId(note.id)),
        ];
        arrangeIcons(viewport, visibleIds);
        setSelectedIconId(null);
      },
    },
    {
      id: "wallpaper",
      label: "Change Wallpaper…",
      icon: ImageIcon,
      separatorBefore: true,
      onSelect: openControlPanelDisplay,
    },
    {
      id: "display",
      label: "Display Settings…",
      icon: Monitor,
      onSelect: openControlPanelDisplay,
    },
    {
      id: "about-computer",
      label: "About This Computer",
      icon: Info,
      separatorBefore: true,
      onSelect: () => launcher.openApp("about", "/about"),
    },
  ];

  return (
    <div
      ref={surfaceRef}
      className="absolute inset-x-0 top-0 bottom-[var(--taskbar-height)]"
      data-desktop-surface
      role="region"
      aria-label="Desktop"
      tabIndex={-1}
      onPointerDown={handleSurfacePointerDown}
      onContextMenu={handleContextMenu}
    >
      <DesktopIcons selectedId={selectedIconId} onSelectedChange={setSelectedIconId} />
      {menu ? (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menuItems}
          ariaLabel="Desktop context menu"
          onClose={() => setMenu(null)}
        />
      ) : null}
    </div>
  );
}
