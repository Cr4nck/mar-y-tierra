/* Una sala en línea: hasta 10 personas, bots en los puestos vacíos. No sabe cómo viajan los mensajes: recibe
   `enviar(texto)` por persona y mensajes ya recibidos. Las reglas corren solo aquí; cada equipo recibe solo lo que puede ver. */
(function (raiz) {
const D = raiz.DATOS, { CAMPEONES } = D, CL = Object.keys(CAMPEONES), R = raiz.RED, { CAMPOS_U, CAMPOS_YO } = R;
const PASO = 1 / 30, CADA = 3 /* una foto cada 3 pasos: 10 por segundo */, ELEGIR = 60, BUSCAR = 45 /* segundos que una partida abierta espera a más gente */, AUSENTE = 90;
const num = v => typeof v === 'number' && isFinite(v), lim = (v, a) => Math.max(-a, Math.min(a, v)), r2 = v => Math.round(v * 100) / 100;
const piezasDe = (k, l) => Array.isArray(l) && l.length === 3 && l.every((id, i) => D.piezas(k, i).some(p => p.id === id)) ? l.slice() : D.equipoDe(k);

class Sala {
  /* abierta: la arma el buscador con quien esté conectado; nadie la dirige y parte sola */
  constructor(semilla = 1, abierta = false) { this.abierta = abierta; this.fase = 'espera'; this.gente = new Map(); this.n = 0; this.P = null; this.reloj = abierta ? BUSCAR : 0; this.dif = abierta ? 'normal' : 'dificil'; this.semilla = semilla; this.azar = D.azar(semilla); this.acum = 0; this.pasos = 0; this.bots = null; }
  conectados() { return [...this.gente.values()].filter(g => g.enviar); }
  /* clave: secreto que guarda el aparato de cada persona para volver a su puesto si se corta internet */
  entrar(clave, enviar, puesto) {
    if (typeof clave !== 'string' || !/^[a-z0-9]{12,40}$/.test(clave)) return null;
    let g = this.gente.get(clave);
    if (g) { g.enviar = enviar; g.fuera = 0; if (this.P && g.u) { g.u.humano = true; g.u.auto = true; } }
    else {
      if (this.fase !== 'espera' && this.fase !== 'eligiendo' || this.gente.size >= 10) { enviar(JSON.stringify({ k: 'no', por: this.gente.size >= 10 ? 'llena' : 'empezada' })); return null; }
      /* al equipo con menos gente y, si se puede, al puesto que pidió */
      const c = [0, 1].map(e => this.ocupados(e).size), l = [0, 1].filter(e => c[e] <= c[1 - e] && c[e] < 5), eq = l.find(e => !this.ocupados(e).has(puesto)) ?? l[0];
      const o = this.ocupados(eq), p = [0, 1, 2, 3, 4].includes(puesto) && !o.has(puesto) ? puesto : [0, 1, 2, 3, 4].find(q => !o.has(q));
      g = { clave, n: ++this.n, eq, p, enviar, listo: false, fuera: 0 }; g.pj = this.libre(eq, p); g.piezas = D.equipoDe(g.pj); this.gente.set(clave, g);
    }
    this.avisarSala(); if (this.P) this.empezarPara(g); return g;
  }
  salir(g, enviar) { if (enviar && g.enviar !== enviar) return; g.enviar = null; g.fuera = 0; if (this.P) { if (g.u) { g.u.humano = false; g.u.mov = null; g.u.atacando = false; } } else { this.gente.delete(g.clave); this.avisarSala(); } }
  /* cada persona elige su puesto y, aparte, su personaje: nadie repite ni uno ni otro en el mismo equipo */
  ocupados(eq, menos) { return new Set([...this.gente.values()].filter(q => q.eq === eq && q !== menos).map(q => q.p)); }
  usados(eq, menos) { return new Set([...this.gente.values()].filter(q => q.eq === eq && q !== menos).map(q => q.pj)); }
  libre(eq, p, menos) { const u = this.usados(eq, menos), l = CL.filter(k => !u.has(k) && !CAMPEONES[k].precio) /* los que se desbloquean no se asignan solos */, b = l.filter(k => CAMPEONES[k].puesto === p), q = b.length ? b : l; return q[Math.floor(this.azar() * q.length)]; }
  /* los cinco de un equipo, por puesto, con los bots que completan */
  cinco(e) { const l = [], u = this.usados(e); for (const g of this.gente.values()) if (g.eq === e) l[g.p] = g.pj; for (let p = 0; p < 5; p++) if (!l[p]) { let k = this.bots[e][p]; if (u.has(k)) k = CL.find(q => CAMPEONES[q].puesto === p && !u.has(q)) || CL.find(q => !u.has(q) && !this.bots[e].includes(q)); u.add(k); l[p] = k; } return l; }
  anfitrion() { return this.abierta ? null : this.conectados().sort((a, b) => a.n - b.n)[0]; }
  avisarSala() { const an = this.anfitrion(), gente = [...this.gente.values()].map(g => ({ n: g.n, eq: g.eq, p: g.p, pj: g.pj, listo: g.listo, jefe: g === an, va: !!g.enviar })); for (const g of this.conectados()) g.enviar(JSON.stringify({ k: 'sala', abierta: this.abierta, fase: this.fase, reloj: Math.ceil(this.reloj), dif: this.dif, equipos: this.fase === 'eligiendo' ? [this.cinco(0), this.cinco(1)] : undefined, yo: g.n, gente })); }
  /* todo lo que llega por la red se revisa antes de usarlo */
  mensaje(g, tx) {
    if (typeof tx !== 'string' || tx.length > 600) return; let m; try { m = JSON.parse(tx); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.k === 'eco') { g.enviar?.(JSON.stringify({ k: 'eco', t: num(m.t) ? m.t : 0 })); return; }
    if (this.P) return this.orden(g, m);
    if (this.fase === 'fin') return;
    if (m.k === 'pj' && CL.includes(m.pj)) { if (this.usados(g.eq, g).has(m.pj)) return this.avisarSala(); g.pj = m.pj; g.piezas = piezasDe(m.pj, m.piezas); g.listo = false; }
    else if (m.k === 'lugar' && this.fase === 'espera' && !this.abierta && [0, 1].includes(m.eq) && [0, 1, 2, 3, 4].includes(m.p)) { if (this.ocupados(m.eq, g).has(m.p)) return this.avisarSala(); g.eq = m.eq; g.p = m.p; g.pj = this.libre(g.eq, g.p, g); g.piezas = D.equipoDe(g.pj); }
    else if (m.k === 'listo') g.listo = !!m.v;
    else if (m.k === 'dif' && g === this.anfitrion() && ['facil', 'normal', 'dificil'].includes(m.dif)) this.dif = m.dif;
    else if (m.k === 'elegir' && g === this.anfitrion() && this.fase === 'espera') this.abrirSeleccion();
    else return;
    if (this.fase === 'eligiendo' && this.conectados().every(q => q.listo)) this.reloj = Math.min(this.reloj, 2);
    this.avisarSala();
  }
  abrirSeleccion() { this.fase = 'eligiendo'; this.reloj = ELEGIR; this.elegirBots(); for (const q of this.gente.values()) q.listo = false; }
  /* los bots de cada puesto se deciden antes, para que se vean al elegir */
  elegirBots() { this.bots = [0, 1].map(e => [0, 1, 2, 3, 4].map(p => { const l = CL.filter(k => CAMPEONES[k].puesto === p); return l[Math.floor(this.azar() * l.length)]; })); for (let p = 0; p < 5; p++) if (this.bots[0][p] === this.bots[1][p]) this.bots[1][p] = CL.find(k => CAMPEONES[k].puesto === p && k !== this.bots[0][p]); }
  empezar() {
    const heroes = [this.cinco(0), this.cinco(1)], humanos = [0, 1].map(e => [0, 1, 2, 3, 4].map(p => [...this.gente.values()].find(q => q.eq === e && q.p === p)?.piezas || null));
    this.P = new raiz.Partida({ heroes, humanos, dificultad: this.dif, semilla: 1 + Math.floor(this.azar() * 1e6) }); this.fase = 'jugando'; this.acum = this.pasos = 0;
    for (const g of this.gente.values()) { g.u = this.P.campeones.find(c => c.eq === g.eq && c.puesto === g.p); g.u.auto = true; if (!g.enviar) g.u.humano = false; }
    for (const g of this.conectados()) this.empezarPara(g);
  }
  empezarPara(g) { g.visto = new Map(); g.pro = new Set(); g.zon = new Set(); g.gen = ''; g.enviar(JSON.stringify({ k: 'empieza', yo: g.u.id, eq: g.eq, heroes: [0, 1].map(e => this.P.campeones.filter(c => c.eq === e).map(c => c.clave)), equipo: g.u.equipo, gente: [...this.gente.values()].map(q => q.u.id), t: r2(this.P.t) })); this.foto(g, []); }
  orden(g, m) {
    const P = this.P, c = g.u; if (!c || P.fin) return;
    if (m.k === 'o') {
      if (num(m.s)) g.seq = m.s; c.auto = !!m.au; c.atacando = !!m.at; if (!c.vivo) return;
      const v = m.m; if (Array.isArray(v) && num(v[0]) && num(v[1]) && Math.hypot(v[0], v[1]) > 0.01) { const q = Math.hypot(v[0], v[1]); c.mov = { x: v[0] / q, z: v[1] / q }; } else c.mov = null;
      const d = m.d; c.destino = Array.isArray(d) && num(d[0]) && num(d[1]) ? { x: lim(d[0], D.LIMITE), z: lim(d[1], D.LIMITE) } : null;
      const o = num(m.b) && P.u.find(u => u.id === m.b); c.objetivo = o && o.eq !== c.eq && this.ve(o, g.eq) && !P.protegida(o) ? o : null;
    } else if (m.k === 'h' && [0, 1, 2, 3].includes(m.i) && num(m.x) && num(m.z)) P.lanzar(c, m.i, m.x, m.z, num(m.d) ? Math.max(0, m.d) : undefined);
    else if (m.k === 'z' && [0, 1].includes(m.i) && num(m.x) && num(m.z)) P.hechizo(c, m.i, m.x, m.z);
    else if (m.k === 'c' && [0, 1, 2].includes(m.i)) P.elegirCarta(c, m.i);
    else if (m.k === 'v') P.empezarVolver(c);
  }
  ve(u, eq) { return u.eq === eq || u.tipo === 'torre' || u.tipo === 'nucleo' || !!u.vivo && !(u.sigilo > 0) && (u.eq === 2 ? eq ? !!u.visto1 : u.visto !== false : u.visto !== false); }
  /* avanza el tiempo real que haya pasado; devuelve false si la sala ya no tiene a nadie */
  avanzar(dt) {
    for (const g of this.gente.values()) if (!g.enviar) g.fuera += dt;
    if (this.abierta && this.fase === 'fin') return false;
    if (this.abierta && this.fase === 'espera' && this.gente.size) { if (this.gente.size >= 10) this.reloj = Math.min(this.reloj, 2); this.reloj -= dt; if (this.reloj <= 0) { this.abrirSeleccion(); this.avisarSala(); } }
    else if (this.fase === 'eligiendo') { const a = Math.ceil(this.reloj); this.reloj -= dt; if (this.reloj <= 0) this.empezar(); else if (Math.ceil(this.reloj) !== a && Math.ceil(this.reloj) % 5 === 0) this.avisarSala(); }
    else if (this.P) { this.acum = Math.min(this.acum + dt, 0.5); while (this.acum >= PASO) { this.acum -= PASO; this.P.paso(PASO); if (++this.pasos % CADA === 0 || this.P.fin) this.fotos(); if (this.P.fin) { this.terminar(); break; } } }
    return this.conectados().length > 0 || [...this.gente.values()].some(g => g.fuera < AUSENTE);
  }
  terminar() { this.P = null; this.fase = this.abierta ? 'fin' : 'espera'; for (const [k, g] of this.gente) { g.listo = false; g.u = null; if (!g.enviar) this.gente.delete(k); } this.avisarSala(); }
  fotos() { const ev = this.P.eventos.splice(0); for (const g of this.conectados()) this.foto(g, ev); }
  /* lo que cambió desde la foto anterior de esta persona */
  foto(g, evs) {
    const P = this.P, t = P.t, U = [], vivos = new Set(), m = { k: 'f', t: r2(t) }; if (g.seq) m.s = g.seq;
    for (const u of P.u) { vivos.add(u.id); let q = g.visto.get(u.id); const ve = this.ve(u, g.eq) || u.tipo === 'campeon' && !u.vivo;
      if (!ve) { if (q && !q.oculto) { q.oculto = true; U.push([u.id, -1]); } if (q || u.tipo !== 'campeon') continue; }
      if (!q) { g.visto.set(u.id, q = {}); U.push([u.id, -2, R.nace(u)]); if (!ve) { q.oculto = true; U.push([u.id, -1]); continue; } } else if (q.oculto) { q.oculto = false; U.push([u.id, -3]); }
      const l = R.campos(u, CAMPOS_U, q, t, g.eq); if (l.length) U.push([u.id, 0, ...l]); if (u === g.u) { const y = R.campos(u, CAMPOS_YO, q.yo ||= {}, t, g.eq); if (y.length) m.y = y; } }
    const F = []; for (const id of g.visto.keys()) if (!vivos.has(id)) { F.push(id); g.visto.delete(id); }
    const ok = u => u && (u.tipo === 'campeon' || g.visto.has(u.id) || F.includes(u.id));
    const pr = [], ph = new Set(); for (const p of P.proy) { ph.add(p.id); if (g.pro.has(p.id) || !ok(p.de) || p.a && !ok(p.a)) continue; g.pro.add(p.id); pr.push(p.a ? [p.id, p.de.id, r2(p.x), r2(p.z), p.vel, p.a.id] : [p.id, p.de.id, r2(p.x), r2(p.z), p.vel, 0, r2(p.dx), r2(p.dz), r2(p.queda), p.r, R.nHab(p.de, p.h)]); }
    const pf = []; for (const id of g.pro) if (!ph.has(id)) { pf.push(id); g.pro.delete(id); }
    const zo = [], zh = new Set(); for (const z of P.zonas) { zh.add(z.id); if (g.zon.has(z.id)) continue; g.zon.add(z.id); zo.push([z.id, z.de.id, r2(z.x), r2(z.z), z.r, r2(z.t), z.demora, R.nHab(z.de, z.h)]); }
    const zf = []; for (const id of g.zon) if (!zh.has(id)) { zf.push(id); g.zon.delete(id); }
    const E = []; for (const e of evs) { const x = R.empacar(e, u => ok(u) && !(g.visto.get(u.id)?.oculto && !['cae', 'carta'].includes(e.tipo) && u !== g.u), g.u); if (x) E.push(x); }
    const gen = JSON.stringify([P.bajas, P.torresCaidas, P.marcas, P.bonos.map(b => r2(b.cherufe || 0)), P.copihues.map(c => +c.listo), P.guaridas.map(q => q.t), P.campos.map(q => Math.ceil(q.t)), P.fin && P.fin.gana]); if (gen !== g.gen) { g.gen = gen; m.g = JSON.parse(gen); }
    if (U.length) m.u = U; if (F.length) m.x = F; if (pr.length) m.p = pr; if (pf.length) m.pf = pf; if (zo.length) m.z = zo; if (zf.length) m.zf = zf; if (E.length) m.e = E;
    g.enviar(JSON.stringify(m));
  }
}
raiz.Sala = Sala;
})(typeof window !== 'undefined' ? window : globalThis);
