/**
 * Inverse homography for a CSS 3D surface projected into the viewport.
 * Converts browser client coordinates into normalized plane coordinates.
 * All four corners must be passed in the source order TL, TR, BR, BL.
 */
export type SurfacePoint = { x: number; y: number };
export type SurfaceQuad = readonly [SurfacePoint, SurfacePoint, SurfacePoint, SurfacePoint];
export type SurfaceSize = { width: number; height: number };

/** Solve 8 independent linear equations with pivoting. No DOM or side effects. */
function solve(matrix: number[][], values: number[]): number[] | null {
  const n = 8;
  const rows = matrix.map((row, i) => [...row, values[i]]);
  for (let col = 0; col < n; col++) {
    let best = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(rows[row][col]) > Math.abs(rows[best][col])) best = row;
    }
    if (Math.abs(rows[best][col]) < 1e-10) return null;
    [rows[col], rows[best]] = [rows[best], rows[col]];
    const divisor = rows[col][col];
    for (let j = col; j <= n; j++) rows[col][j] /= divisor;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const ratio = rows[row][col];
      for (let j = col; j <= n; j++) rows[row][j] -= ratio * rows[col][j];
    }
  }
  return rows.map((row) => row[n]);
}

/**
 * Map a point on the 3D rendered plane back to its untransformed canvas.
 * Uses homogeneous coordinates (not bounding-box ratios), so rotation,
 * skew, camera orbit and perspective foreshortening are handled correctly.
 */
export function clientPointOnSurface(
  corners: SurfaceQuad,
  client: SurfacePoint,
  size: SurfaceSize
): SurfacePoint | null {
  if (!Number.isFinite(client.x) || !Number.isFinite(client.y) ||
      !Number.isFinite(size.width) || !Number.isFinite(size.height) ||
      size.width <= 0 || size.height <= 0 ||
      corners.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;

  // Shifting the origin reduces numerical error for pages with large scroll offsets.
  const origin = corners[0];
  const input = corners.map((p) => ({ x: p.x - origin.x, y: p.y - origin.y }));
  const target = [
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }
  ];
  const matrix: number[][] = [];
  const rhs: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = input[i];
    const { x: u, y: v } = target[i];
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    rhs.push(u);
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    rhs.push(v);
  }
  const h = solve(matrix, rhs);
  if (!h) return null;
  const x = client.x - origin.x, y = client.y - origin.y;
  const denominator = h[6] * x + h[7] * y + 1;
  if (!Number.isFinite(denominator) || Math.abs(denominator) < 1e-8) return null;
  const u = (h[0] * x + h[1] * y + h[2]) / denominator;
  const v = (h[3] * x + h[4] * y + h[5]) / denominator;
  if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
  return { x: u * size.width, y: v * size.height };
}
