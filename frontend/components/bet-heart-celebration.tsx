"use client";

import { useEffect, useState } from "react";
import { PiixSprite } from "@/components/piixpal";

export function BetHeartCelebration() {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    function showHeart(event: Event) {
      const detail = (event as CustomEvent<{ x: number; y: number } | null>).detail;
      if (detail) setPosition(detail);
      setVisible(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setVisible(false), 1500);
    }

    window.addEventListener("papercall:bet-placed", showHeart);
    return () => {
      window.removeEventListener("papercall:bet-placed", showHeart);
      clearTimeout(timeout);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed z-[100]"
      style={{
        left: position?.x ?? "50%",
        top: position?.y ?? "50%",
        transform: "translate(-50%, -100%)",
      }}
      aria-hidden="true"
    >
      <PiixSprite name="heart" size={80} />
    </div>
  );
}
