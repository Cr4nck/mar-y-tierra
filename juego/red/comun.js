/* Lo que comparten la sala y el juego en cada aparato: qué datos viajan y cómo se empacan. */
(function (raiz) {
const D = raiz.DATOS, { CAMPEONES } = D, r2 = v => Math.round(v * 100) / 100;
/* no cambiar el orden: viaja el número de cada campo */
const CAMPOS_U = ['x', 'z', 'dx', 'dz', 'vida', 'vidaMax', 'vivo', 'escudo', 'nivel', 'sigilo', 'aturde', 'furia', 'volver', 'revive', 'lento', 'lentoF', 'rapido', 'rapidoF', 'vel', 'mirando', 'mx', 'mz', 'enojo', 'carga', 'bajas', 'caidas', 'ayudas', 'sub', 'alcance', 'azul', 'roja', 'dano', 'mata', 'golpeT', 'fuerza', 'armadura', 'resis', 'cadencia'];
const CAMPOS_YO = ['cds', 'hz', 'xp', 'oferta', 'cartas', 'nCartas', 'porElegir', 'fijado', 'enBase', 'recarga', 'regen', 'suma'];
/* cuentas que bajan solas: viajan solo cuando no coinciden con lo que el aparato ya calcula */
const BAJAN = new Set(['sigilo', 'aturde', 'furia', 'volver', 'revive', 'lento', 'rapido', 'cds', 'hz']);
const ENTEROS = new Set(['vida', 'vidaMax', 'escudo', 'dano', 'xp', 'fuerza', 'armadura', 'resis']), SIYNO = new Set(['vivo', 'enojo', 'carga', 'enBase']);
const leer = (u, c) => { const v = u[c]; if (SIYNO.has(c)) return v ? 1 : 0; if (c === 'fijado') return v ? v.id : 0; if (v === undefined || v === null) return v ?? null; if (typeof v !== 'number') return v; if (c === 'vida') return Math.ceil(v); if (c === 'dano') return Math.round(v / 50) * 50; if (c === 'mirando' || c === 'golpeT') return Math.round(v * 10) / 10; return ENTEROS.has(c) ? Math.round(v) : r2(v); };
const igual = (a, v, d) => { const e = Math.max(0, a - d); return Math.abs(e - v) < 0.15 && e > 0 === v > 0; };
/* q guarda lo último enviado; devuelve [campo, valor, campo, valor…] */
function campos(u, L, q, t) { const l = []; for (let i = 0; i < L.length; i++) { const c = L[i], v = u[c], a = q[c];
  if (BAJAN.has(c)) { const d = t - q['t' + c]; if (a !== undefined && (Array.isArray(v) ? v.every((n, k) => igual(a[k], n, d)) : igual(a, v || 0, d))) continue; q[c] = Array.isArray(v) ? v.slice() : v || 0; q['t' + c] = t; l.push(i, Array.isArray(v) ? v.map(r2) : r2(v || 0)); continue; }
  const w = leer(u, c), s = w && typeof w === 'object' ? JSON.stringify(w) : w; if (s === a) continue; q[c] = s; l.push(i, w); } return l; }
/* datos que no cambian en toda la vida de una unidad */
const FIJOS = ['tipo', 'eq', 'clave', 'clase', 'r', 'k', 'senda', 'tira', 'mag', 'menor', 'jefe', 'tam', 'fuerte', 'puesto', 'hzs'];
const nace = u => { const o = {}; for (const c of FIJOS) if (u[c] !== undefined) o[c] = u[c]; return o; };
const nHab = (de, h) => h && de.clave ? CAMPEONES[de.clave].hab.indexOf(h) : -1, habDe = (de, i) => i >= 0 && de?.clave ? CAMPEONES[de.clave].hab[i] : undefined;
const GLOBAL = new Set(['aparece', 'bono', 'fin']);
/* ve(u): si esta persona puede saber de esa unidad */
function empacar(e, ve, yo) { if (e.tipo === 'carta' && e.de !== yo) return null; const o = { ...e }; if (!GLOBAL.has(e.tipo)) { if (e.a && !ve(e.a)) return null; if (e.tipo !== 'dano' && e.tipo !== 'cae' && e.de && !ve(e.de)) return null; }
  if (e.tipo === 'dano' && e.de !== yo && e.a !== yo && !e.a.clave && !(e.de && e.de.clave)) return null;
  for (const q of ['a', 'de', 'autor']) if (e[q]) o[q] = e[q].id; if (e.h) o.h = nHab(e.de, e.h); for (const q in o) if (typeof o[q] === 'number') o[q] = r2(o[q]); else if (o[q] === undefined || o[q] === null) delete o[q]; return o; }
raiz.RED = { CAMPOS_U, CAMPOS_YO, BAJAN, SIYNO, campos, nace, nHab, habDe, empacar };
})(typeof window !== 'undefined' ? window : globalThis);
