const palette = ["#4285ff", "#16b989", "#f05a50", "#9254df", "#3977a8", "#f2a323"] as const;

const branchPalette: Record<string, number> = {
  AIDS: 0,
  COMP: 1,
  CCE: 2,
  IT: 3,
  EXTC: 4,
  MECH: 5,
};

export function branchHighlight(branch: string, index = 0) {
  return palette[branchPalette[branch] ?? index % palette.length];
}

export function branchBorderClass(branch: string, index = 0) {
  return {
    "#4285ff": "border-t-[#4285ff]",
    "#16b989": "border-t-[#16b989]",
    "#f05a50": "border-t-[#f05a50]",
    "#9254df": "border-t-[#9254df]",
    "#3977a8": "border-t-[#3977a8]",
    "#f2a323": "border-t-[#f2a323]",
  }[branchHighlight(branch, index)];
}
