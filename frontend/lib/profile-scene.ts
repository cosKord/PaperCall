function topThreePalette(rank: number) {
  if (rank === 1) return "fire";
  if (rank === 2) return "#1d252d,#687582,#b7c1ca,#f4e8d2";
  return "#28150f,#81442c,#d8955b,#f4c98b";
}

export function profileSceneMarkup(rank: number) {
  if (rank >= 1 && rank <= 3) {
    return `<piix-scene kind="lake" height="100%" fade="top" pixel="3" palette="${topThreePalette(rank)}"></piix-scene>`;
  }

  return '<piix-scene kind="poppies" height="100%" fade="top" pixel="3"></piix-scene>';
}
