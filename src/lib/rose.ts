/** Geometry of the compass rose: degrees clockwise from north, SVG y axis pointing down, centre at 0,0. */
export function pointAt(deg: number, radius: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: round(radius * Math.sin(rad)), y: round(-radius * Math.cos(rad)) };
}

export const sectorSpan = ([from, to]: [number, number]) => (to - from + 360) % 360;

/** Clockwise pie slice from `from` to `to`, also across north. */
export function sectorPath(sector: [number, number], radius: number): string {
  const a = pointAt(sector[0], radius);
  const b = pointAt(sector[1], radius);
  const large = sectorSpan(sector) > 180 ? 1 : 0;
  return `M0 0 L${a.x} ${a.y} A${radius} ${radius} 0 ${large} 1 ${b.x} ${b.y} Z`;
}

const round = (n: number) => Math.round(n * 10) / 10 + 0;
