"use client";

import { PiixFlap } from "@/components/piixpal";

export function Countdown({ target }: { target: string }) {
  return <PiixFlap countdown={target} theme="amber" />;
}
