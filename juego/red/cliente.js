/* La partida vista desde un aparato: se usa igual que Partida, pero las reglas corren en la sala.
   Aquí solo se copia lo que llega, se suaviza el movimiento y se adelanta el paso de quien juega para que responda al tiro. */
(function (raiz) {
const D = raiz.DATOS, R = raiz.RED, { CAMPOS_U, CAMPOS_YO, BAJAN, SIYNO } = R, TRAMO = 0.12;
class PartidaRed extends raiz.Partida {
  constructor(m, enviar) {
    super({ heroes: [[], []], humanos: [[], []] }); this.red = true; this.enviar = enviar; this.mapa = new Map(); this.u = []; this.campeones = []; this.nucleo = []; this.guaridas = [{ clase: 'cherufe', t: 1 }, { clase: 'cuero', t: 1 }];
    this.t = m.t; this.miEq = m.eq; this.yoId = m.yo; this.gente = new Set(m.gente); this.jugador = null; this.equipoYo = m.equipo; this.ult = ''; this.tEnvio = 0; this.seq = 0;
  }
  listo() { return !!this.jugador; }
  visible(u) { return super.visible(u) && !u.oculto; }
  poner(u, L, l, i0) { for (let i = i0; i < l.length; i += 2) { const c = L[l[i]]; let v = l[i + 1]; if (!c) continue; if (SIYNO.has(c)) v = !!v; else if (v === null && c !== 'oferta') v = undefined; if (c === 'fijado') v = v ? this.mapa.get(v) || null : null;
      if (c === 'x') u.sx = v; else if (c === 'z') u.sz = v; else if (u === this.jugador && this.muevo(u) && (c === 'dx' || c === 'dz')) continue; else u[c] = v; } }
  muevo(c) { return c.vivo && !!(c.mov || c.destino) && !c.carga && !(c.aturde > 0) && !c.objetivo; }
  recibir(m) {
    if (m.k !== 'f') return; if (Math.abs(m.t - this.t) > 0.5) this.t = m.t; else this.t += (m.t - this.t) * 0.2; const E = [];
    for (const q of m.u || []) { const id = q[0], k = q[1]; let u = this.mapa.get(id);
      if (k === -2) { u = Object.assign({ id, x: 0, z: 0, dx: 1, dz: 0, vida: 1, vidaMax: 1, vivo: true, visto: true, oculto: false, nuevo: true, equipo: [], cartas: {}, cds: [0, 0, 0, 0], hz: [0, 0], porElegir: 0, oferta: null, sub: 0, cd: 0, escudo: 0, aturde: 0, lento: 0, lentoF: 0, rapido: 0, rapidoF: 0, sigilo: 0, furia: 0, volver: 0, mov: null }, q[2]); this.mapa.set(id, u); this.u.push(u); if (u.tipo === 'campeon') this.campeones.push(u); if (u.tipo === 'nucleo') this.nucleo[u.eq] = u; if (id === this.yoId) { this.jugador = u; u.humano = true; u.equipo = this.equipoYo; } continue; }
      if (!u) continue; if (k === -1) { u.oculto = true; u.visto = false; continue; } if (k === -3) { u.oculto = false; u.visto = true; u.nuevo = true; continue; } this.poner(u, CAMPOS_U, q, 2);
      const salto = u.nuevo || Math.hypot(u.sx - u.x, u.sz - u.z) > (u === this.jugador ? 5 : 3.5); if (salto && u.sx !== undefined) { u.x = u.px = u.sx; u.z = u.pz = u.sz; u.nuevo = false; } u.ix = u.x; u.iz = u.z; u.it = 0; }
    if (m.y && this.jugador) this.poner(this.jugador, CAMPOS_YO, m.y, 0);
    for (const p of m.p || []) { const de = this.mapa.get(p[1]); if (!de) continue; const a = p[5] ? this.mapa.get(p[5]) : null; if (p[5] && !a) continue; this.proy.push({ id: p[0], de, x: p[2], z: p[3], vel: p[4], a: a || undefined, dx: a ? undefined : p[6], dz: a ? undefined : p[7], queda: p[8], r: p[9] ?? 0.3, h: R.habDe(de, p[10] ?? -1) }); }
    for (const z of m.z || []) { const de = this.mapa.get(z[1]); if (de) this.zonas.push({ id: z[0], de, x: z[2], z: z[3], r: z[4], t: z[5], demora: z[6], h: R.habDe(de, z[7]) }); }
    for (const e of m.e || []) { const o = { ...e }; let ok = true; for (const q of ['a', 'de', 'autor']) if (e[q] !== undefined) { o[q] = this.mapa.get(e[q]); if (!o[q] && q !== 'autor' && !(q === 'de' && e.tipo === 'dano')) ok = false; } if (e.h !== undefined) { o.h = R.habDe(o.de, e.h); if (e.tipo === 'hab' && !o.h) ok = false; } if (ok) E.push(o); }
    if (m.pf) this.proy = this.proy.filter(p => !m.pf.includes(p.id)); if (m.zf) this.zonas = this.zonas.filter(z => !m.zf.includes(z.id));
    if (m.x) { for (const id of m.x) this.mapa.delete(id); this.u = this.u.filter(u => this.mapa.has(u.id)); }
    if (m.g) { const [b, t, k, bo, co, gu, ca, fin] = m.g; ca.forEach((v, i) => this.campos[i].t = v); this.bajas = b; this.torresCaidas = t; this.marcas = k; this.bonos = bo.map(c => ({ cherufe: c })); co.forEach((v, i) => this.copihues[i].listo = !!v); gu.forEach((v, i) => this.guaridas[i].t = v); if (fin !== null) this.fin = { gana: fin, t: m.t }; }
    this.eventos.push(...E);
  }
  /* se llama 30 veces por segundo, como Partida.paso */
  paso(dt) {
    if (!this.jugador || this.fin) return; this.t += dt; const yo = this.jugador;
    for (const u of this.u) { for (const c of BAJAN) { const v = u[c]; if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) if (v[i] > 0) v[i] = Math.max(0, v[i] - dt); } else if (v > 0) u[c] = Math.max(0, v - dt); }
      if (u.sx === undefined || u.oculto) continue; if (u === yo && this.muevo(u)) continue; const X = u.x, Z = u.z; u.it = (u.it ?? 0) + dt; const f = Math.min(1, u.it / TRAMO); u.x = u.ix + (u.sx - u.ix) * f; u.z = u.iz + (u.sz - u.iz) * f; if (Math.hypot(u.x - X, u.z - Z) > dt * 0.8 && u.vel) u.anda = this.t; }
    if (yo.vivo && this.muevo(yo)) { if (yo.mov) this.andar(yo, yo.mov.x, yo.mov.z, dt); else { const d = yo.destino; if (Math.hypot(d.x - yo.x, d.z - yo.z) < 0.3) yo.destino = null; else this.ir(yo, d.x, d.z, dt); }
      /* la sala manda: si lo adelantado se aleja de lo que dice, se corrige de a poco */
      const ex = yo.sx - yo.x, ez = yo.sz - yo.z, d = Math.hypot(ex, ez), libre = yo.vel * 0.22 + 0.3; if (d > libre) { const q = Math.min(1, dt * 6) * (d - libre) / d; yo.x += ex * q; yo.z += ez * q; } yo.ix = yo.x; yo.iz = yo.z; yo.it = 0; }
    if (!yo.vivo) yo.mov = yo.destino = yo.objetivo = null; if (yo.objetivo && (!yo.objetivo.vivo || !this.mapa.has(yo.objetivo.id) || !this.visible(yo.objetivo))) yo.objetivo = null;
    for (const p of this.proy) { if (p.a) { const dx = p.a.x - p.x, dz = p.a.z - p.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, p.vel * dt); p.x += dx / d * v; p.z += dz / d * v; p.dx = dx / d; p.dz = dz / d; } else { const v = Math.min(p.vel * dt, p.queda); p.x += p.dx * v; p.z += p.dz * v; p.queda -= v; } }
    this.ordenes(dt);
  }
  ordenes(dt) { const y = this.jugador; this.tEnvio -= dt; const f = v => Math.round(v * 100) / 100, o = { k: 'o', m: y.mov ? [f(y.mov.x), f(y.mov.z)] : 0, d: y.destino ? [f(y.destino.x), f(y.destino.z)] : 0, b: y.objetivo ? y.objetivo.id : 0, at: y.atacando ? 1 : 0, au: y.auto ? 1 : 0 }, s = JSON.stringify(o); if (s === this.ult || this.tEnvio > 0) return; this.ult = s; this.tEnvio = 0.066; this.enviar(s); }
  lanzar(c, i, x, z, d) { if (!this.puede(c, i)) return false; const f = v => Math.round(v * 1000) / 1000; this.enviar(JSON.stringify({ k: 'h', i, x: f(x), z: f(z), d: d === undefined ? undefined : f(d) })); return true; }
  hechizo(c, i, x, z) { if (!c.vivo || c.hz[i] > 0 || c.aturde > 0) return false; this.enviar(JSON.stringify({ k: 'z', i, x: Math.round(x * 1000) / 1000, z: Math.round(z * 1000) / 1000 })); return true; }
  elegirCarta(c, i) { if (!c.oferta || !c.oferta[i]) return false; this.enviar(JSON.stringify({ k: 'c', i })); c.oferta = null; return true; }
  empezarVolver() { this.jugador.mov = this.jugador.destino = this.jugador.objetivo = null; this.ordenes(1); this.enviar('{"k":"v"}'); }
}
raiz.PartidaRed = PartidaRed;
})(typeof window !== 'undefined' ? window : globalThis);
