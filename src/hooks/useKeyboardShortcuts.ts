import { useEffect } from "react";
import type { PillarId } from "../audio/types";

interface ShortcutHandlers {
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSelectPillar: (pillar: PillarId) => void;
  onToggleSanctuary: () => void;
  onToggleMixer: () => void;
  onToggleBreathing: () => void;
  onToggleSignalLab: () => void;
  onToggleCustomize: () => void;
  onToggleAiStudio: () => void;
  onEscape: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers): void {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          if (e.key === "Escape") handlers.onEscape();
          return;
        }
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (e.code === "Space") {
        e.preventDefault();
        handlers.onTogglePlay();
      } else if (key === "m") {
        handlers.onToggleMute();
      } else if (key === "1") {
        handlers.onSelectPillar("focus");
      } else if (key === "2") {
        handlers.onSelectPillar("relax");
      } else if (key === "3") {
        handlers.onSelectPillar("sleep");
      } else if (key === "4") {
        handlers.onSelectPillar("meditate");
      } else if (key === "f") {
        handlers.onToggleSanctuary();
      } else if (key === "s") {
        handlers.onToggleMixer();
      } else if (key === "b") {
        handlers.onToggleBreathing();
      } else if (key === "l") {
        handlers.onToggleSignalLab();
      } else if (key === "c") {
        handlers.onToggleCustomize();
      } else if (key === "a") {
        handlers.onToggleAiStudio();
      } else if (e.key === "Escape") {
        handlers.onEscape();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlers]);
}
