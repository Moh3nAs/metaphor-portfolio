"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AppId } from "@/types/app";

export interface AppRuntime {
  /** Desktop apps run inside resizable windows; mobile apps run full-screen. */
  mode: "desktop" | "mobile";
  windowId: string | null;
  /** Full route including query/hash, e.g. `/resume#education`. */
  currentPath: string;
  navigate: (path: string, options?: { replace?: boolean }) => void;
  openApp: (appId: AppId, path?: string) => void;
  goBack: () => void;
  goForward: () => void;
  refresh: () => void;
  reset: () => void;
}

const AppRuntimeContext = createContext<AppRuntime | null>(null);

export function AppRuntimeProvider({
  runtime,
  children,
}: {
  runtime: AppRuntime;
  children: ReactNode;
}) {
  return <AppRuntimeContext.Provider value={runtime}>{children}</AppRuntimeContext.Provider>;
}

export function useAppRuntime(): AppRuntime {
  const runtime = useContext(AppRuntimeContext);
  if (!runtime) {
    throw new Error("useAppRuntime must be used inside an application rendered by Mohsen OS.");
  }
  return runtime;
}
