interface HintToastProps {
  message: string | null;
}

export function HintToast({ message }: HintToastProps) {
  if (!message) return null;
  return (
    <div className="hint-toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}
