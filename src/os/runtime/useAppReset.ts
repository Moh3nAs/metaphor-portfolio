"use client";

import { useEffect, useRef } from "react";
import type { AppId } from "@/types/app";

export const APP_RESET_EVENT = "mohsen-os:reset-app";

interface AppResetDetail {
  appId: AppId;
}

/**
 * Apps that support "reset" subscribe here. The desktop window chrome emits
 * the event when the central Ctrl+Shift+Backspace shortcut is used; apps without a
 * listener simply keep their state, which is the documented behaviour.
 */
export function useAppReset(appId: AppId, handler: () => void): void {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const listener = (event: Event) => {
      const customEvent = event as CustomEvent<AppResetDetail>;
      if (customEvent.detail?.appId === appId) {
        handlerRef.current();
      }
    };
    window.addEventListener(APP_RESET_EVENT, listener);
    return () => window.removeEventListener(APP_RESET_EVENT, listener);
  }, [appId]);
}

export function dispatchAppReset(appId: AppId): void {
  window.dispatchEvent(new CustomEvent<AppResetDetail>(APP_RESET_EVENT, { detail: { appId } }));
}
