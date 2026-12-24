// Run in the dev page's console: checks that the boat can get within reach of every collectible still out there,
// using the game's own collision shapes and a flood fill from the start.
(() => {
  const L = __lw, R = L.w.RAPIER, W = L.world, S = 1.5, N = 184, off = -138, idx = (i, j) => j * N + i, ok = new Uint8Array(N * N), ht = new Float32Array(N * N), ball = new R.Ball(1.25), I = { x: 0, y: 0, z: 0, w: 1 }; W.step()
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = off + i * S, z = off + j * S, y = Math.max(L.H(x, z), 0); ht[idx(i, j)] = y; let hit = false; W.intersectionsWithShape({ x, y: y + 1.75, z }, I, ball, c => { const b = c.parent(); if (b && !b.isFixed() || c.shape.type === R.ShapeType.HeightField) return true; hit = true; return false }); ok[idx(i, j)] = hit ? 0 : 1 }
  const seen = new Uint8Array(N * N), q = [[92, 102]]; seen[idx(92, 102)] = 1
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + a, n = j + b, k = idx(m, n); if (m < 0 || n < 0 || m >= N || n >= N || seen[k] || !ok[k] || ht[k] - ht[idx(i, j)] > 1.75) continue; seen[k] = 1; q.push([m, n]) } }
  const bad = []
  for (const e of L.finds.live.values()) { const { x, z, id } = e.item; let best = 99, inside = null; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (seen[idx(i, j)]) best = Math.min(best, Math.hypot(off + i * S - x, off + j * S - z)); W.intersectionsWithShape({ x, y: e.y, z }, I, new R.Ball(.5), c => { const b = c.parent(); if (b && !b.isFixed()) return true; inside = [c.translation().x.toFixed(0), c.translation().z.toFixed(0)]; return false }); if (best > 3.4 || inside) bad.push([id, +best.toFixed(1), inside, +L.H(x, z).toFixed(1)]) }
  return { checked: L.finds.live.size, bad, reachable: +(seen.reduce((a, b) => a + b, 0) / N / N).toFixed(2) }
})()
