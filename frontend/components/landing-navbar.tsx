"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function LandingNavbar({ children }: { children: ReactNode }) {
  const headerRef = useRef<HTMLElement>(null);
  const [hasBackground, setHasBackground] = useState(false);

  useEffect(() => {
    function updateBackground() {
      const marquee = document.getElementById("landing-marquee");
      const headerHeight = headerRef.current?.offsetHeight ?? 72;
      setHasBackground(Boolean(marquee && marquee.getBoundingClientRect().top <= headerHeight));
    }

    updateBackground();
    window.addEventListener("scroll", updateBackground, { passive: true });
    window.addEventListener("resize", updateBackground);
    return () => {
      window.removeEventListener("scroll", updateBackground);
      window.removeEventListener("resize", updateBackground);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-50 flex h-[72px] items-center justify-between border-b-2 px-[clamp(22px,5vw,74px)] transition-[background-color,border-color,box-shadow] duration-200 max-sm:h-[64px] ${
        hasBackground
          ? "border-ink bg-[#eee6d8] shadow-[0_4px_0_rgba(17,17,17,.14)] [background-image:linear-gradient(rgba(112,78,196,.42)_2px,transparent_2px),linear-gradient(90deg,rgba(112,78,196,.42)_2px,transparent_2px)] [background-size:23px_23px]"
          : "border-transparent bg-transparent shadow-none [background-image:none]"
      }`}
    >
      {children}
    </header>
  );
}
