import { useEffect, useState } from "react";

type OpeningSequenceProps = {
  active: boolean;
  onExited?: () => void;
};

export function OpeningSequence({ active, onExited }: OpeningSequenceProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!active) setExiting(true);
    const timer = window.setTimeout(() => setExiting(true), 6500);
    return () => window.clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    if (!exiting || !onExited) return;
    const timer = window.setTimeout(onExited, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320);
    return () => window.clearTimeout(timer);
  }, [exiting, onExited]);

  return (
    <div className={`opening-sequence${exiting ? " is-exiting" : ""}`} role="status"
      aria-label="Loading The Good Films" aria-hidden={exiting || undefined}>
      <span className="brand-mark" aria-hidden="true" />
    </div>
  );
}
