import { useEffect, useState } from "react";

export function useLongPressHints(): string | null {
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    let pressTimer: number | null = null;
    let hideTimer: number | null = null;

    const show = (text: string) => {
      setHint(text);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setHint(null), 2600);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const el = (e.target as HTMLElement | null)?.closest("[data-hint]") as HTMLElement | null;
      const text = el?.dataset.hint;
      if (!text) return;
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => show(text), 460);
    };

    const clearPress = () => {
      if (pressTimer !== null) {
        window.clearTimeout(pressTimer);
        pressTimer = null;
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", clearPress, { passive: true });
    window.addEventListener("pointercancel", clearPress, { passive: true });
    window.addEventListener("pointermove", clearPress, { passive: true });

    return () => {
      clearPress();
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", clearPress);
      window.removeEventListener("pointercancel", clearPress);
      window.removeEventListener("pointermove", clearPress);
    };
  }, []);

  return hint;
}
