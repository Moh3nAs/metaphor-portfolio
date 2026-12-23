"use client";

import { ArchiveRestore, Lightbulb, RotateCcw, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { RetroDialog } from "@/components/dialogs/RetroDialog";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { RetroButton } from "@/components/ui/RetroControls";
import {
  getDefaultBinState,
  loadBinState,
  relics,
  saveBinState,
  type BinState,
} from "@/features/recycle-bin/relics";
import { useAppReset } from "@/os/runtime/useAppReset";
import { playSystemSound } from "@/os/sound/soundManager";

/**
 * Recycle Bin: a playful bin of discarded web-development relics. Items can be
 * restored to a "nostalgia shelf", the bin can be emptied (with confirmation)
 * and everything can be put back. State is validated and persisted locally.
 */
export default function RecycleBinApp() {
  const [bin, setBin] = useState<BinState>(() => loadBinState());
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [status, setStatus] = useState("Select a relic to restore it, or empty the bin.");

  const relicById = useMemo(() => new Map(relics.map((relic) => [relic.id, relic])), []);
  const binRelics = bin.inBin.map((id) => relicById.get(id)).filter((relic) => relic !== undefined);
  const shelfRelics = bin.restored
    .map((id) => relicById.get(id))
    .filter((relic) => relic !== undefined);
  const goneCount = relics.length - bin.inBin.length - bin.restored.length;

  const updateBin = useCallback((next: BinState, message: string, sound: "click" | "close" | "notify") => {
    setBin(next);
    const saved = saveBinState(next);
    playSystemSound(sound);
    setStatus(saved ? message : `${message} (This browser blocked saving the change.)`);
  }, []);

  const restoreRelic = useCallback(
    (id: string) => {
      const relic = relicById.get(id);
      if (!relic || bin.restored.includes(id)) return;
      updateBin(
        { inBin: bin.inBin.filter((entry) => entry !== id), restored: [...bin.restored, id] },
        `Restored "${relic.name}" to the nostalgia shelf. You keep the lesson, not the code.`,
        "click",
      );
    },
    [bin, relicById, updateBin],
  );

  const returnRelic = useCallback(
    (id: string) => {
      const relic = relicById.get(id);
      if (!relic || bin.inBin.includes(id)) return;
      updateBin(
        { inBin: [...bin.inBin, id], restored: bin.restored.filter((entry) => entry !== id) },
        `Moved "${relic.name}" back into the Recycle Bin.`,
        "close",
      );
    },
    [bin, relicById, updateBin],
  );

  const emptyBin = useCallback(() => {
    setConfirmEmpty(false);
    const discarded = bin.inBin.length;
    updateBin(
      { inBin: [], restored: bin.restored },
      discarded === 0
        ? "The Recycle Bin was already empty."
        : `Recycle Bin emptied. ${discarded} relic${discarded === 1 ? " was" : "s were"} permanently discarded from the bin.`,
      "close",
    );
  }, [bin, updateBin]);

  const putEverythingBack = useCallback(() => {
    updateBin(getDefaultBinState(), "All relics are back in the Recycle Bin, exactly as before.", "click");
  }, [updateBin]);

  useAppReset(
    "recycle-bin",
    useCallback(() => {
      setConfirmEmpty(false);
      putEverythingBack();
    }, [putEverythingBack]),
  );

  return (
    <div className="app-page flex h-full min-h-0 flex-col">
      <header className="app-header flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div>
          <p className="app-header__eyebrow">Recycle Bin</p>
          <h1 className="app-header__title">Discarded relics</h1>
          <p className="app-header__description">
            Old web-development habits that are better off deleted. Restore one to the nostalgia
            shelf, or empty the bin for good.
          </p>
        </div>
        <RetroButton
          tone="danger"
          compact
          disabled={bin.inBin.length === 0}
          onClick={() => setConfirmEmpty(true)}
        >
          <Trash2 size={13} aria-hidden="true" />
          Empty Recycle Bin
        </RetroButton>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <div className="space-y-4">
            {binRelics.length === 0 ? (
              <div className="app-card flex flex-col items-center gap-3 p-6 text-center">
                <PixelIcon name="recycle-bin" size={54} />
                <h2 className="font-pixel text-sm">
                  {shelfRelics.length === relics.length ? "EVERYTHING IS ON THE SHELF" : "THE BIN IS EMPTY"}
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-win-muted">
                  {shelfRelics.length === relics.length
                    ? "All eight relics are saved for nostalgia. The production codebase thanks you."
                    : "Nothing left to discard. The web is a little cleaner for it."}
                </p>
                <RetroButton onClick={putEverythingBack}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Put the relics back
                </RetroButton>
              </div>
            ) : (
              <section aria-labelledby="bin-items-heading">
                <h2 id="bin-items-heading" className="sr-only">
                  Items in the Recycle Bin
                </h2>
                <ul className="space-y-2">
                  {binRelics.map((relic) => (
                    <li key={relic.id} className="app-card flex flex-wrap items-start gap-3 p-3">
                      <PixelIcon name="recycle-bin" size={34} className="mt-0.5" />
                      <div className="min-w-0 flex-1 basis-56">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <h3 className="break-all font-mono text-sm font-bold">{relic.name}</h3>
                          <span className="text-[11px] text-win-muted">
                            {relic.kind} · {relic.size}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-win-muted">{relic.epitaph}</p>
                        <p className="mt-1.5 flex gap-1.5 text-xs leading-relaxed">
                          <Lightbulb size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                          <span>
                            <strong>Lesson:</strong> {relic.lesson}
                          </span>
                        </p>
                      </div>
                      <RetroButton
                        compact
                        onClick={() => restoreRelic(relic.id)}
                        aria-label={`Restore ${relic.name}`}
                      >
                        <ArchiveRestore size={13} aria-hidden="true" />
                        Restore
                      </RetroButton>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {shelfRelics.length > 0 ? (
              <section aria-labelledby="shelf-heading" className="app-card">
                <h2 id="shelf-heading" className="font-pixel text-sm">
                  NOSTALGIA SHELF ({shelfRelics.length})
                </h2>
                <p className="mt-1 text-xs text-win-muted">
                  Restored relics stay here so the lesson is not forgotten. They are not part of
                  Mohsen&apos;s current toolkit.
                </p>
                <ul className="mt-3 space-y-2">
                  {shelfRelics.map((relic) => (
                    <li
                      key={relic.id}
                      className="flex flex-wrap items-center gap-2 border-t border-win-shadow pt-2 text-xs first:border-t-0 first:pt-0"
                    >
                      <span className="min-w-0 flex-1 break-all font-mono font-bold">{relic.name}</span>
                      <span className="text-win-muted">{relic.lesson}</span>
                      <RetroButton
                        compact
                        onClick={() => returnRelic(relic.id)}
                        aria-label={`Move ${relic.name} back to the Recycle Bin`}
                      >
                        Return to bin
                      </RetroButton>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {goneCount > 0 ? (
              <p className="text-xs text-win-muted">
                {goneCount} relic{goneCount === 1 ? "" : "s"} permanently discarded since the bin was
                last filled.
              </p>
            ) : null}
          </div>
      </div>

      <div className="file-explorer__status shrink-0">
        <span role="status" aria-live="polite" className="min-w-0 truncate">
          {status}
        </span>
        <span className="shrink-0 text-win-muted">
          {bin.inBin.length} in bin · {bin.restored.length} on shelf
        </span>
      </div>

      <RetroDialog
        open={confirmEmpty}
        title="Empty Recycle Bin"
        onClose={() => setConfirmEmpty(false)}
        width={420}
        icon={<Trash2 size={14} aria-hidden="true" />}
        footer={
          <>
            <RetroButton onClick={() => setConfirmEmpty(false)} data-autofocus>
              Cancel
            </RetroButton>
            <RetroButton tone="danger" onClick={emptyBin}>
              Empty the bin
            </RetroButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed">
          This permanently discards the {bin.inBin.length} relic
          {bin.inBin.length === 1 ? "" : "s"} currently in the bin. Items on the nostalgia shelf are
          kept, and you can always put the relics back later from the empty bin.
        </p>
      </RetroDialog>
    </div>
  );
}
