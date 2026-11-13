import { PiixSprite } from "@/components/piixpal";

const ranks = [
  { name: "Newbie", color: "#64748B", background: "#EAE7DF" },
  { name: "Risk-enjoyer", color: "#2878B8", background: "#E5F1FF" },
  { name: "Gamblers spirit", color: "#D97736", background: "#FFF0E3" },
  { name: "Prophet", color: "#8B78E6", background: "#EEE9FF" },
  { name: "Oracle", color: "#D9FF68", background: "#20233D" },
];

export function RankIcon({ level, className = "", boxed = false }: { level: number; className?: string; boxed?: boolean }) {
  const normalizedLevel = Math.max(0, Math.min(4, level));
  const rank = ranks[normalizedLevel];
  const spriteSize = className.includes("size-28") ? 64 : className.includes("size-14") ? 32 : className.includes("size-10") ? 24 : className.includes("size-7") ? 20 : 16;
  return <span className={`inline-grid shrink-0 place-items-center ${boxed ? "rounded-md border-2" : ""} ${className}`} style={boxed ? { color: rank.color, backgroundColor: rank.background, borderColor: rank.color } : undefined} title={rank.name}>{normalizedLevel === 0 ? <PiixSprite name="spud" size={spriteSize} look="wander" still /> : normalizedLevel === 1 ? <PiixSprite name="gloop" size={spriteSize} still /> : normalizedLevel === 2 ? <PiixSprite name="flick" size={spriteSize} look="wander" still className={className.includes("size-28") ? "-translate-y-[10px]" : "-translate-y-2"} /> : normalizedLevel === 3 ? <PiixSprite name="brain" size={spriteSize} look="wander" still /> : <PiixSprite name="unicorn" size={spriteSize} look="wander" still />}<span className="sr-only">{rank.name}</span></span>;
}

export function rankName(level: number) {
  return ranks[Math.max(0, Math.min(4, level))].name;
}
