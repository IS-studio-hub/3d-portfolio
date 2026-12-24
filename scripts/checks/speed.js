// Run in the dev page: frame time while driving on each island, by day and by night, about a second and a half each.
window.speed = async () => {
  const L = __lw, wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, info = L.renderer.info
  if (L.mode === 'intro') document.querySelector('#go').click(); await wait(400)
  const S = { home: [0, 20], stone: [-86, 6], fair: [80, 4], village: [-1, 88], forest: [-60, -86], blossom: [3, -104], snow: [72, -94], farm: [-100, 68], volcano: [104, 94], treasure: [-65, 106], desert: [116, -34], mushroom: [-120, -52], regatta: [0, -62] }
  for (const night of [0, 1]) { L.tod = night ? 2.1 : .1; for (const k in S) { L.travel(...S[k], 0); await wait(350); const t = []; let p = performance.now(); while (t.length < 60) { await new Promise(requestAnimationFrame); const n = performance.now(); t.push(n - p); p = n } t.sort((a, b) => a - b); (out[k] ||= []).push(`${(1000 / (t.reduce((a, b) => a + b, 0) / t.length)).toFixed(0)}fps worst ${t[57].toFixed(0)}ms ${info.render.calls} calls ${(info.render.triangles / 1000).toFixed(0)}k`) } }
  out.ratio = L.renderer.getPixelRatio(); return out
}
