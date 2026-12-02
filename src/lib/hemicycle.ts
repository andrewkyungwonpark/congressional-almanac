/**
 * Parliament-style hemicycle layout.
 * Seats are spread over concentric half-rings with seat counts proportional to
 * each ring's circumference, then ordered by angle (left → right) so that a
 * party's seats form a contiguous wedge.
 */
export interface SeatPoint {
  x: number;
  y: number;
  angle: number; // π (far left) → 0 (far right)
  row: number;
}

export interface Layout {
  points: SeatPoint[];
  dotRadius: number;
  width: number;
  height: number;
}

export function hemicycle(n: number, outerRadius = 400): Layout {
  const width = outerRadius * 2;
  if (n === 0) return { points: [], dotRadius: 0, width, height: outerRadius };

  const rows = Math.max(2, Math.min(14, Math.round(Math.sqrt(n) * 0.58)));
  const innerRadius = outerRadius * (n > 200 ? 0.36 : 0.4);
  const gap = (outerRadius - innerRadius) / rows;
  const radii = Array.from({ length: rows }, (_, i) => innerRadius + gap * (i + 0.5));
  const total = radii.reduce((a, r) => a + r, 0);

  // Seats per row ∝ radius; put rounding leftovers on the outer rows.
  const perRow = radii.map((r) => Math.max(1, Math.floor((n * r) / total)));
  let diff = n - perRow.reduce((a, b) => a + b, 0);
  for (let i = rows - 1; diff !== 0; i = (i - 1 + rows) % rows) {
    if (diff > 0) { perRow[i]++; diff--; }
    else if (perRow[i] > 1) { perRow[i]--; diff++; }
  }

  const points: SeatPoint[] = [];
  radii.forEach((r, row) => {
    const k = perRow[row];
    for (let j = 0; j < k; j++) {
      const angle = k === 1 ? Math.PI / 2 : Math.PI - (Math.PI * j) / (k - 1);
      points.push({
        x: outerRadius + r * Math.cos(angle),
        y: outerRadius - r * Math.sin(angle),
        angle,
        row,
      });
    }
  });
  // Left-to-right sweep; ties broken from the inner row outwards.
  points.sort((a, b) => b.angle - a.angle || a.row - b.row);

  const arcGap = Math.min(...radii.map((r, i) => (Math.PI * r) / Math.max(1, perRow[i] - 1)));
  const dotRadius = Math.min(gap, arcGap) * 0.42;
  // Leave room below the baseline for the bottom row of dots.
  return { points, dotRadius, width, height: outerRadius + dotRadius + 2 };
}
