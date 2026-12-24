/* Juega partidas solas (bots contra bots) para revisar que terminen y que los personajes estén parejos. node pruebas/simular.js 60 */
const cp = require('child_process'), hilos = require('os').cpus().length;
if (process.argv[3] === undefined) { /* reparte las partidas entre los núcleos y suma */
  const N = +process.argv[2] || 40, T = { st: {}, g: [0, 0], sin: 0, malos: 0, tot: [0, 0], dur: [], quieto: {} }; let falta = hilos;
  for (let h = 0; h < hilos; h++) cp.execFile(process.execPath, [__filename, N, h], { maxBuffer: 1e8 }, (e, out) => { if (e) { console.error(e); process.exit(1); } const r = JSON.parse(out);
    for (const k of ['g', 'tot']) r[k].forEach((v, i) => T[k][i] += v); T.sin += r.sin; T.malos += r.malos; T.dur.push(...r.dur);
    for (const k in r.st) for (const q in r.st[k]) (T.st[k] ??= {})[q] = (T.st[k][q] || 0) + r.st[k][q]; for (const k in r.quieto) T.quieto[k] = (T.quieto[k] || 0) + r.quieto[k]; if (!--falta) informe(N, T); });
} else jugar(+process.argv[2], +process.argv[3]);
function jugar(N, h) {
require('../datos.js'); require('../partida.js');
const K = Object.keys(DATOS.CAMPEONES), st = {}, dur = []; let g = [0, 0], sin = 0, malos = 0, tot = [0, 0]; const quieto = {};
K.forEach(k => st[k] = { j: 0, v: 0, b: 0, c: 0, d: 0 });
for (let n = h; n < N; n += hilos) {
  const r = DATOS.azar(n * 77 + 5), p = new Partida({ heroes: DATOS.equipos(null, r), jugador: -1, semilla: n + 1, equipo: process.env.AZAR ? k => [0, 1, 2].map(l => { const q = DATOS.piezas(k, l); return q[Math.floor(r() * q.length)].id; }) : null });
  let ult = 0; while (!p.fin && p.t < 1800) { p.paso(1 / 30); p.eventos.length = 0;
    for (const u of p.u) if (!isFinite(u.x + u.z + u.vida)) malos++;
    if (p.t - ult > 10) { ult = p.t; for (const c of p.campeones) { if (c.vivo && !c.enBase && c.px !== undefined && Math.hypot(c.x - c.px, c.z - c.pz) < 0.4 && p.t - c.golpeT > 10 && c.cd < -3) quieto[c.clave] = (quieto[c.clave] || 0) + 1; c.px = c.x; c.pz = c.z; } } }
  if (p.fin) { g[p.fin.gana]++; dur.push(p.t); } else sin++;
  tot[0] += p.bajas[0] + p.bajas[1]; tot[1] += p.torresCaidas[0] + p.torresCaidas[1];
  for (const c of p.campeones) { const s = st[c.clave]; s.j++; s.v += p.fin && p.fin.gana === c.eq; s.b += c.bajas; s.c += c.caidas; s.d += c.dano / 1000; s.nv = (s.nv || 0) + c.nivel; for (const id of c.equipo) { const q = st['#' + id] ??= { j: 0, v: 0, b: 0, c: 0, d: 0 }; q.j++; q.v += p.fin && p.fin.gana === c.eq; } for (const id in c.cartas) { const q = st['#' + id] ??= { j: 0, v: 0, b: 0, c: 0, d: 0 }; q.j += c.cartas[id]; q.v += c.cartas[id] * (p.fin && p.fin.gana === c.eq); } }
}
console.log(JSON.stringify({ st, g, sin, malos, tot, dur, quieto }));
}
function informe(N, { st, g, sin, malos, tot, dur, quieto }) {
dur.sort((a, b) => a - b);
console.log('gana Tierra/Mar', g, 'sin terminar', sin, 'min', dur.length && [dur[0], dur[dur.length >> 1], dur[dur.length - 1]].map(x => (x / 60).toFixed(1)), 'bajas/partida', tot[0] / N, 'torres', tot[1] / N, 'malos', malos, 'quietos', quieto);
for (const k in st) { const s = st[k]; if (k[0] === '#') { console.log(k.padEnd(10), 'gana', (100 * s.v / s.j).toFixed(0) + '%', 'elegida', s.j); continue; } console.log(k.padEnd(10), 'gana', (100 * s.v / s.j).toFixed(0) + '%', 'baja/cae', (s.b / s.j).toFixed(1), (s.c / s.j).toFixed(1), 'daño(k)', (s.d / s.j).toFixed(1), 'nv', (s.nv / s.j).toFixed(1)); }
}
