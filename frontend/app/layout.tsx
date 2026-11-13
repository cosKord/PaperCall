import type { Metadata } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import { BetHeartCelebration } from "@/components/bet-heart-celebration";
import { SmoothScroll } from "@/components/smooth-scroll";
import { minecraftBold } from "@/lib/fonts";
import "lenis/dist/lenis.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaperCall",
  description: "An exam prediction minigame, using virtual points",
  icons: {
    icon: [{ url: "/favicon.ico?v=2", type: "image/x-icon" }],
    shortcut: "/favicon.ico?v=2",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode; }>) {
  return (
    <html lang="en">
      <body className={minecraftBold.variable}>
        <Script
          src="https://piixpal.dvkk.dev/piixpal.js?v=ffd3f2a3"
          strategy="beforeInteractive"
        />
        <SmoothScroll />
        <BetHeartCelebration />
        {children}
      </body>
    </html>
  );
}
