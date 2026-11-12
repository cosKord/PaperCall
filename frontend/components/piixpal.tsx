"use client";

import { createElement } from "react";
import type { ReactNode } from "react";

type PiixProps = Record<string, unknown>;

function attributes(props: PiixProps) {
  return Object.fromEntries(
    Object.entries(props)
      .filter(([, value]) => value !== false && value != null)
      .map(([key, value]) => [
        key === "className" ? "class" : key,
        value === true ? "" : String(value),
      ]),
  );
}

export function PiixPal(props: PiixProps) {
  return createElement("piix-pal", { ...attributes(props), suppressHydrationWarning: true });
}

export function PiixSprite(props: PiixProps) {
  return createElement("piix-sprite", { ...attributes(props), suppressHydrationWarning: true });
}

export function PiixButton({ children, ...props }: PiixProps & { children: ReactNode }) {
  return createElement("piix-button", { role: "button", suppressHydrationWarning: true, ...props }, children);
}

export function PiixGlowButton({ children, ...props }: PiixProps & { children: ReactNode }) {
  return createElement("piix-glow-button", { suppressHydrationWarning: true, ...props }, children);
}

export function PiixReveal({ children, ...props }: PiixProps & { children: ReactNode }) {
  return createElement("piix-reveal", { ...attributes(props), suppressHydrationWarning: true }, children);
}

export function PiixFlap(props: PiixProps) {
  return createElement("piix-flap", { ...attributes(props), suppressHydrationWarning: true });
}
