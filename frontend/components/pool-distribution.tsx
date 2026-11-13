import type { BetSide } from "@/types/api";

export function PoolDistribution({
  pool,
  isLive = false,
  isExample = false,
  showPoints = true,
}: {
  pool?: Record<BetSide, number>;
  isLive?: boolean;
  isExample?: boolean;
  showPoints?: boolean;
}) {
  const hit = pool?.hit ?? 0;
  const miss = pool?.miss ?? 0;
  const total = hit + miss;
  const hitShare = total > 0 ? (hit / total) * 100 : 0;
  const missShare = total > 0 ? 100 - hitShare : 0;
  const hitPercent = Math.round(hitShare);
  const missPercent = total > 0 ? 100 - hitPercent : 0;
  const title = isExample ? "Example pool" : isLive ? "Live pool" : "Pool";
  const useEdgeLabels = hitShare < 18 || missShare < 18;

  return (
    <section aria-label={`${title} distribution`}>
      <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-ink-soft">
        {title}
      </p>
      {total > 0 ? (
        <div
          className="relative h-[52px]"
          role="img"
          aria-label={
            showPoints
              ? `Hit ${hit.toLocaleString()} points, ${hitPercent} percent; Miss ${miss.toLocaleString()} points, ${missPercent} percent`
              : `Hit ${hitPercent} percent; Miss ${missPercent} percent`
          }
        >
          <span
            className="pointer-events-none absolute inset-0 translate-x-[3px] translate-y-[3px] bg-ink"
            style={{
              clipPath:
                "polygon(7px 0, calc(100% - 7px) 0, calc(100% - 7px) 3px, 100% 3px, 100% calc(100% - 7px), calc(100% - 3px) calc(100% - 7px), calc(100% - 3px) 100%, 7px 100%, 7px calc(100% - 3px), 0 calc(100% - 3px), 0 7px, 3px 7px, 3px 3px, 7px 3px)",
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-ink p-[2px]"
            style={{
              clipPath:
                "polygon(7px 0, calc(100% - 7px) 0, calc(100% - 7px) 3px, 100% 3px, 100% calc(100% - 7px), calc(100% - 3px) calc(100% - 7px), calc(100% - 3px) 100%, 7px 100%, 7px calc(100% - 3px), 0 calc(100% - 3px), 0 7px, 3px 7px, 3px 3px, 7px 3px)",
            }}
            aria-hidden="true"
          >
            <div
              className="relative h-full bg-[#fff6df] p-[3px]"
              style={{
                clipPath:
                  "polygon(5px 0, calc(100% - 5px) 0, calc(100% - 5px) 2px, 100% 2px, 100% calc(100% - 5px), calc(100% - 2px) calc(100% - 5px), calc(100% - 2px) 100%, 5px 100%, 5px calc(100% - 2px), 0 calc(100% - 2px), 0 5px, 2px 5px, 2px 2px, 5px 2px)",
              }}
            >
              <div className="relative isolate flex h-full overflow-hidden bg-white text-sm font-black uppercase tracking-wide text-white">
              <div
                className="relative grid place-items-center overflow-hidden bg-[#287fc1] transition-[width] duration-500"
                style={{ width: `${hitShare}%` }}
              >
                <div
                  className="pointer-events-none absolute inset-0 [&>piix-shader]:block [&>piix-shader]:h-full [&>piix-shader]:w-full"
                  suppressHydrationWarning
                  dangerouslySetInnerHTML={{
                    __html:
                      '<piix-shader kind="mesh" fill height="100%" palette="ocean" speed="0.25"></piix-shader>',
                  }}
                />
                {hitShare >= 18 ? (
                  <span className="relative z-10 [text-shadow:1px_1px_0_#111]">
                    Hit
                  </span>
                ) : null}
              </div>
              <div
                className="relative grid place-items-center overflow-hidden bg-[#d9543f] transition-[width] duration-500"
                style={{ width: `${missShare}%` }}
              >
                <div
                  className="pointer-events-none absolute inset-0 [&>piix-shader]:block [&>piix-shader]:h-full [&>piix-shader]:w-full"
                  suppressHydrationWarning
                  dangerouslySetInnerHTML={{
                    __html:
                      '<piix-shader kind="mesh" fill height="100%" palette="sunset" speed="0.25"></piix-shader>',
                  }}
                />
                {missShare >= 18 ? (
                  <span className="relative z-10 [text-shadow:1px_1px_0_#111]">
                    Miss
                  </span>
                ) : null}
              </div>

              <span className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-white/65" />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-px bg-black/40" />
              {hitShare > 0 && missShare > 0 ? (
                <span
                  className="pointer-events-none absolute inset-y-0 z-30 w-2 -translate-x-1/2 bg-ink transition-[left] duration-500"
                  style={{
                    left: `${hitShare}%`,
                  }}
                />
              ) : null}
              <span className="pointer-events-none absolute left-2 top-1/2 z-40 size-[10px] -translate-y-1/2 border border-ink bg-white shadow-[1px_1px_0_#111]" />
              <span className="pointer-events-none absolute right-2 top-1/2 z-40 size-[10px] -translate-y-1/2 border border-ink bg-white shadow-[1px_1px_0_#111]" />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid h-10 place-items-center border-2 border-dashed border-ink bg-paper font-mono text-xs font-bold uppercase text-ink-soft">
          No calls placed yet
        </div>
      )}
      <div
        className="mt-3 grid gap-2 font-mono"
        style={{
          gridTemplateColumns: useEdgeLabels
            ? "minmax(0, 1fr) minmax(0, 1fr)"
            : `${hitShare}fr ${missShare}fr`,
        }}
      >
        <div className={useEdgeLabels ? "text-left" : "text-center"}>
          <strong className="block text-lg leading-none text-[#2469c7]">
            {hitPercent}%
          </strong>
          {showPoints ? (
            <span className="mt-1 block text-[10px] font-bold uppercase text-ink-soft">
              {hit.toLocaleString()} pts
            </span>
          ) : null}
        </div>
        <div className={useEdgeLabels ? "text-right" : "text-center"}>
          <strong className="block text-lg leading-none text-[#bc3e38]">
            {missPercent}%
          </strong>
          {showPoints ? (
            <span className="mt-1 block text-[10px] font-bold uppercase text-ink-soft">
              {miss.toLocaleString()} pts
            </span>
          ) : null}
        </div>
      </div>
      {showPoints ? (
        <p className="mb-0 mt-2 text-center font-mono text-[10px] font-bold uppercase text-ink-soft">
          Total {total.toLocaleString()} pts
        </p>
      ) : null}
    </section>
  );
}
