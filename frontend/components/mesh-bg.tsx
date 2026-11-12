"use client";

export function MeshBg() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{
        //__html: '<piix-shader kind="mesh" fill height="100%" palette="#111111,#5d4bb5,#ed7458,#d9ff68"></piix-shader>',
        //__html: '<piix-shader kind="mesh" fill height="100%" palette="#111111,#5d4bb5,#d9ff68,#fffbe8"></piix-shader>',
        __html: '<piix-shader kind="nebula" fill height="100%" palette="#111111,#5d4bb5,#ed7458,#d9ff68" dither="0.9"></piix-shader>',
        //__html: '<piix-shader kind="mesh" fill height="100%" palette="#111111,#5d4bb5,#ec4899,#ed7458"></piix-shader>',
      }}
    />
  );
}
