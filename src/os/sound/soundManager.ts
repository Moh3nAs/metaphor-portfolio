"use client";

import { useSettingsStore } from "@/stores/settingsStore";

/**
 * Tiny synthesized system sound player. Sounds are generated with the Web
 * Audio API instead of shipping audio files. Every failure (blocked audio
 * context, unsupported browser) is logged once and otherwise ignored so sound
 * can never break an interaction.
 */
export type SystemSoundId =
  | "open"
  | "close"
  | "error"
  | "click"
  | "notify"
  | "startup"
  | "shutdown"
  | "egg";

interface ToneStep {
  frequency: number;
  /** Start offset in seconds. */
  at: number;
  duration: number;
  type: OscillatorType;
  gain: number;
}

const SOUND_PATTERNS: Record<SystemSoundId, ToneStep[]> = {
  click: [{ frequency: 880, at: 0, duration: 0.03, type: "square", gain: 0.025 }],
  open: [
    { frequency: 523.25, at: 0, duration: 0.07, type: "square", gain: 0.035 },
    { frequency: 783.99, at: 0.07, duration: 0.1, type: "square", gain: 0.035 },
  ],
  close: [
    { frequency: 659.25, at: 0, duration: 0.07, type: "square", gain: 0.03 },
    { frequency: 392, at: 0.07, duration: 0.1, type: "square", gain: 0.03 },
  ],
  error: [
    { frequency: 196, at: 0, duration: 0.14, type: "square", gain: 0.035 },
    { frequency: 164.81, at: 0.14, duration: 0.16, type: "square", gain: 0.035 },
  ],
  notify: [
    { frequency: 987.77, at: 0, duration: 0.08, type: "triangle", gain: 0.04 },
    { frequency: 1318.51, at: 0.09, duration: 0.12, type: "triangle", gain: 0.04 },
  ],
  startup: [
    { frequency: 523.25, at: 0, duration: 0.18, type: "triangle", gain: 0.045 },
    { frequency: 659.25, at: 0.16, duration: 0.18, type: "triangle", gain: 0.045 },
    { frequency: 783.99, at: 0.32, duration: 0.18, type: "triangle", gain: 0.045 },
    { frequency: 1046.5, at: 0.48, duration: 0.34, type: "triangle", gain: 0.05 },
  ],
  shutdown: [
    { frequency: 784, at: 0, duration: 0.2, type: "triangle", gain: 0.04 },
    { frequency: 587.33, at: 0.18, duration: 0.2, type: "triangle", gain: 0.04 },
    { frequency: 392, at: 0.36, duration: 0.36, type: "triangle", gain: 0.045 },
  ],
  egg: [
    { frequency: 659.25, at: 0, duration: 0.09, type: "square", gain: 0.04 },
    { frequency: 830.61, at: 0.09, duration: 0.09, type: "square", gain: 0.04 },
    { frequency: 987.77, at: 0.18, duration: 0.09, type: "square", gain: 0.04 },
    { frequency: 1318.51, at: 0.27, duration: 0.22, type: "square", gain: 0.04 },
  ],
};

let audioContext: AudioContext | null = null;
let warned = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (audioContext) return audioContext;
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioContext = new Ctor();
    return audioContext;
  } catch (error) {
    if (!warned) {
      warned = true;
      console.warn("[sound] Web Audio is unavailable; system sounds are disabled.", error);
    }
    return null;
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

/**
 * Plays a short synthesized system sound when sound is enabled in settings.
 * Safe to call from any event handler, including before the user has ever
 * interacted with audio (the browser may simply keep the context suspended).
 */
export function playSystemSound(sound: SystemSoundId): void {
  if (typeof window === "undefined") return;
  if (!useSettingsStore.getState().soundEnabled) return;
  const context = getAudioContext();
  if (!context) return;
  if (context.state === "suspended") {
    void context.resume().catch((error: unknown) => {
      console.warn("[sound] Audio context could not resume.", error);
    });
  }
  const start = context.currentTime + 0.01;
  for (const step of SOUND_PATTERNS[sound]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = step.type;
    oscillator.frequency.setValueAtTime(step.frequency, start + step.at);
    gain.gain.setValueAtTime(0.0001, start + step.at);
    gain.gain.exponentialRampToValueAtTime(step.gain, start + step.at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + step.at + step.duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start + step.at);
    oscillator.stop(start + step.at + step.duration + 0.02);
  }
}
