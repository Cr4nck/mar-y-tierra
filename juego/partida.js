/* Reglas de la partida: sin dibujos ni pantalla, para poder probarlas aparte. */
(function (raiz) {
const D = raiz.DATOS, { CAMPEONES, CARTAS, LIMITE, NUCLEOS, FUENTES, SENDAS, TORRES, GUARIDAS, COPIHUES, CAMPOS, ARBUSTOS, HECHIZOS, OBSTACULOS, CRIATURAS, HECHIZOS_DE, EQUIPO, equipoDe } = D, PIEZA = Object.fromEntries(EQUIPO.map(q => [q.id, q]));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const IMPACTO = 0.17, NIVEL_MAX = 10, CARTA = Object.fromEntries(CARTAS.map(c => [c.id, c])), SENDA_DE = [0, 1, 1, 2, 2] /* por puesto: superior, selva, central, inferior, apoyo */, xpPara = n => 80 + 52 * n;
const DIF = { facil: { dano: 0.76, tino: 0.35, piensa: 0.55, cauto: 1.2 }, normal: { dano: 0.92, tino: 0.7, piensa: 0.35 }, dificil: { dano: 1.12, tino: 1, piensa: 0.2 } };

class Partida {
  constructor({ heroes, jugador = 0, dificultad = 'normal', semilla = 1, equipo = null, humanos = null }) { /* humanos: en línea, [equipo][puesto] => piezas de esa persona o null si juega un bot */ /* equipo: las tres piezas de quien juega, o una función (clave) => piezas para todos */
    this.t = 0; this.id = 1; this.azar = D.azar(semilla); this.dif = DIF[dificultad]; this.eventos = []; this.fin = null;
    this.u = []; this.proy = []; this.zonas = []; this.bajas = [0, 0]; this.torresCaidas = [0, 0];
    this.oleada = 8; this.nOleada = 0; this.bonos = [{}, {}]; this.marcas = [0, 0]; this.luces = [];
    for (const eq of [0, 1]) heroes[eq].forEach((h, i) => { if (humanos) { const q = humanos[eq][i]; this.crearCampeon(h, eq, i, !!q, q || equipoDe(h)); return; } const yo = eq === 0 && i === jugador; this.crearCampeon(h, eq, i, yo, typeof equipo === 'function' ? equipo(h) : yo && equipo || equipoDe(h)); });
    this.jugador = !humanos && this.u.find(c => c.humano) || null; const ls = { facil: 0, normal: 0.6, dificil: 1 }[dificultad]; this.listeza = [this.jugador ? 0.8 : ls, ls]; /* cuánto juegan en equipo los que se mueven solos: esquivar, concentrar golpes, defender y ayudar */
    this.campeones = this.u.filter(c => c.tipo === 'campeon');
    for (const t of TORRES) this.nueva({ tipo: 'torre', eq: t.eq, x: t.p[0], z: t.p[1], r: 1.5, vidaMax: t.k ? 3000 : 2300, fuerza: t.k ? 125 : 104, armadura: 95, alcance: 9, cadencia: 0.8, senda: t.s, k: t.k });
    this.nucleo = NUCLEOS.map((p, eq) => this.nueva({ tipo: 'nucleo', eq, x: p[0], z: p[1], r: 3, vidaMax: 4800, fuerza: 120, armadura: 90, alcance: 9.5, cadencia: 0.7 }));
    this.copihues = COPIHUES.map(p => ({ x: p[0], z: p[1], listo: true, t: 0 }));
    this.tVista = 0; this.campos = CAMPOS.map(c => ({ ...c, t: CRIATURAS[c.clase].parte, us: [] })); this.guaridas = [{ clase: 'cherufe', t: 240 }, { clase: 'cuero', t: 90 }];
  }
  nueva(o) { const u = Object.assign({ id: this.id++, vida: o.vidaMax, cd: 0, dx: o.eq ? -1 : 1, dz: 0, vel: 0, armadura: 0, resis: 0, azul: 0, roja: 0, vivo: true, aturde: 0, lento: 0, lentoF: 0, rapido: 0, rapidoF: 0, escudo: 0, escudoT: 0, furia: 0, furiaF: 0, sigilo: 0, extra: 0, golpeT: -9, regen: 0 }, o); this.u.push(u); return u; }
  crearCampeon(clave, eq, i, humano, equipo) {
    const b = CAMPEONES[clave], f = FUENTES[eq];
    const c = this.nueva({ tipo: 'campeon', clave, eq, x: f[0] + (eq ? -1 : 1) * i * 1.6, z: f[1] + (eq ? 1 : -1) * (4 - i) * 1.6, r: 0.8, vidaMax: b.vida, fuerza: b.fuerza, armadura: b.armadura, resis: b.resis, vel: b.vel, alcance: b.alcance, cadencia: b.cadencia,
      equipo, roba: 0, nivel: 1, xp: 0, cartas: {}, nCartas: 0, porElegir: 0, oferta: null, suma: 0, golpes: 0, tPas: 0, tInv: 0, cds: [0, 0, 0, 0], hz: [0, 0], hzs: HECHIZOS_DE(i), sub: 0, recarga: 0, bajas: 0, caidas: 0, ayudas: 0, humano, puesto: i, danadores: new Map(), volver: 0, revive: 0, pensar: i * 0.1, mov: null, carga: null, dano: 0 });
    this.recalcular(c); c.vida = c.vidaMax; this.darCarta(c); return c;
  }
  recalcular(c) {
    const b = CAMPEONES[c.clave], n = c.nivel - 1, antes = c.vidaMax;
    c.vidaMax = b.vida + b.vidaNv * n; c.fuerza = b.fuerza + b.fuerzaNv * n; c.armadura = b.armadura + 3.2 * n; c.resis = b.resis + 2.6 * n; c.velBase = b.vel * 1.08; c.recarga = 0; c.regen = 2 + n * 0.5; c.cadencia = b.cadencia * 1.15 * (1 + 0.025 * n);
    for (const id in c.cartas) { const o = CARTA[id]; if (o.q) this.sumar(c, o.q, this.carta(c, id)); }
    if (b.pas.k === 'acumula') this.sumar(c, b.pas.q, c.suma);
    c.roba = 0; for (const id of c.equipo) this.vestir(c, PIEZA[id]);
    const mc = this.marcas[c.eq]; c.vidaMax *= 1 + 0.04 * mc; c.fuerza *= 1 + 0.04 * mc;
    if (c.vivo && c.vidaMax > antes) c.vida += c.vidaMax - antes;
  }
  vestir(c, p) { for (const q in p.da) { const v = p.da[q]; if (q === 'vidaP') c.vidaMax *= 1 + v; else if (q === 'fuerzaP') c.fuerza *= 1 + v; else if (q === 'cadenciaP') c.cadencia *= 1 + v; else this.sumar(c, q, v); } }
  sumar(c, q, v) { if (q === 'vida') c.vidaMax += v; else if (q === 'vel') c.velBase += v; else c[q] += v; }
  ev(tipo, o) { this.eventos.push({ tipo, ...o }); }

  /* ---------- Órdenes ---------- */
  /* cuánto suma en total una carta con las subidas que tiene */
  carta(c, id) { const n = c.cartas ? c.cartas[id] || 0 : 0; let v = 0; for (let k = 0; k < n; k++) v += CARTA[id].v[k]; return v; }
  darCarta(c) { c.porElegir++; if (!c.oferta) this.ofrecer(c); }
  ofrecer(c) { const l = CARTAS.filter(o => (c.cartas[o.id] || 0) < 3).map(o => [this.azar() / (c.cartas[o.id] ? 1.6 : 1), o.id]).sort((a, b) => a[0] - b[0]); c.oferta = l.slice(0, 3).map(q => q[1]); }
  elegirCarta(c, i) {
    const id = c.oferta && c.oferta[i]; if (!id) return false;
    c.cartas[id] = (c.cartas[id] || 0) + 1; c.nCartas++; c.porElegir--; c.oferta = null; if (c.porElegir > 0) this.ofrecer(c);
    this.recalcular(c); this.ev('carta', { de: c, id }); return true;
  }
  empezarVolver(c) { if (c.vivo && !c.volver && !c.aturde && !c.carga) { c.volver = 4; c.mov = null; c.destino = null; c.objetivo = null; } }
  valor(c, a) { return a ? a[0] + a[1] * (c.nivel - 1) + a[2] * c.fuerza : 0; }
  puede(c, i) { const h = CAMPEONES[c.clave].hab[i]; return c.vivo && !c.aturde && !c.carga && c.cds[i] <= 0 && c.nivel >= h.nivel; }
  /* dx,dz: hacia dónde; d: a qué distancia (para las zonas) */
  lanzar(c, i, dx, dz, d) {
    if (!this.puede(c, i)) return false;
    const h = CAMPEONES[c.clave].hab[i], m = Math.hypot(dx, dz);
    if (m > 0.01) { dx /= m; dz /= m; } else { dx = c.dx; dz = c.dz; }
    c.cds[i] = h.cd * (1 - c.recarga); c.volver = 0;
    if (h.tipo !== 'apoyo' && h.tipo !== 'sigilo') { c.sigilo = 0; if (h.tipo !== 'giro') { c.dx = dx; c.dz = dz; } }
    const dano = this.valor(c, h.dmg) * (1 + this.carta(c, 'chonchon')), cal = this.carta(c, 'caleuche'), pas = CAMPEONES[c.clave].pas;
    if (cal) { c.rapido = Math.max(c.rapido, 1.6); c.rapidoF = Math.max(c.rapidoF * (c.rapido > 1.6), cal); }
    if (pas.k === 'cantinera') { const q = this.campeones.filter(a => a.vivo && a.eq === c.eq && dist(a, c) <= pas.r).sort((a, b) => a.vida / a.vidaMax - b.vida / b.vidaMax)[0]; if (q) this.curar(q, this.valor(c, pas.v)); }
    this.ev('hab', { de: c, i, h, dx, dz });
    if (h.tipo === 'proyectil') this.proy.push({ id: this.id++, x: c.x, z: c.z, dx, dz, vel: h.vel, queda: h.alc, r: h.r, dano, de: c, h, pasa: h.pasa, dados: new Set() });
    else if (h.tipo === 'area') { const q = Math.min(d === undefined ? h.alc : d, h.alc); this.zonas.push({ id: this.id++, x: c.x + dx * q, z: c.z + dz * q, r: h.r, t: h.demora, demora: h.demora, golpes: h.golpes || 1, cada: h.cada || 0, dano, de: c, h, cura: this.valor(c, h.curaZona) }); }
    else if (h.tipo === 'giro') { for (const e of this.rivales(c, h.r)) this.herir(e, dano, c, h); this.ev('giro', { x: c.x, z: c.z, r: h.r, de: c, h }); }
    else if (h.tipo === 'carga') c.carga = { dx, dz, queda: h.alc, vel: h.vel, r: h.r, dano, h, dados: new Set() };
    else if (h.tipo === 'sigilo') { c.sigilo = h.dura; c.extra = this.valor(c, h.extra); this.efecto(c, h); }
    if (h.tipo === 'apoyo' || h.apoyo) { const a = h.apoyo || h; for (const q of this.campeones) if (q.vivo && q.eq === c.eq && (q === c || dist(q, c) <= a.r)) { if (a.cura) this.curar(q, this.valor(c, a.cura)); this.efecto(q, a, c); } this.ev('giro', { x: c.x, z: c.z, r: Math.max(a.r, 2.5), de: c, h, bueno: true }); }
    return true;
  }
  /* i: botón (0 o 1); cada puesto lleva sus dos hechizos en c.hzs */
  hechizo(c, i, dx, dz) {
    if (!c.vivo || c.hz[i] > 0 || c.aturde > 0 || c.carga) return false; const k = c.hzs[i], h = HECHIZOS[k];
    if (k === 2) { const m = this.presa(c); if (!m) return false; c.hz[i] = h.cd; c.volver = 0; this.ev('trueno', { de: c, a: m }); this.curar(c, h.cura[0] + h.cura[1] * (c.nivel - 1)); this.herir(m, this.trueno(c), c, { puro: true }); return true; }
    c.hz[i] = h.cd; c.volver = 0;
    if (k === 0) { const m = Math.hypot(dx, dz) || 1, x = c.x, z = c.z; c.x += dx / m * h.alc; c.z += dz / m * h.alc; c.dx = dx / m; c.dz = dz / m; this.encajar(c); c.destino = null; this.ev('salto', { de: c, x, z }); }
    else { this.curar(c, h.cura[0] + h.cura[1] * (c.nivel - 1)); c.rapido = 1.8; c.rapidoF = 0.28; this.ev('giro', { x: c.x, z: c.z, r: 2.5, de: c, bueno: true }); }
    return true;
  }
  trueno(c) { const h = HECHIZOS[2]; return h.dmg[0] + h.dmg[1] * (c.nivel - 1); }
  /* la criatura más grande a mano para el Trueno */
  presa(c) { let m = null; for (const e of this.u) if (e.tipo === 'monstruo' && this.visible(e) && dist(c, e) - e.r <= HECHIZOS[2].alc && (!m || e.vidaMax > m.vidaMax)) m = e; return m; }
  /* quién ve a quién: hay que estar cerca, y a los arbustos solo se ve desde adentro */
  mirar() {
    const mata = u => ARBUSTOS.findIndex(a => Math.hypot(a.x - u.x, a.z - u.z) < a.r), ojos = [[], []];
    for (const u of this.u) { if (!u.vivo) continue; if (u.tipo === 'campeon' || u.tipo === 'subdito') u.mata = mata(u); if (u.eq < 2) ojos[u.eq].push(u); }
    this.luces = this.luces.filter(l => l.t > this.t); for (const l of this.luces) ojos[l.eq].push(l);
    for (const u of this.u) { if (u.tipo === 'torre' || u.tipo === 'nucleo') { u.visto = true; continue; } if (!u.vivo) continue;
      const m = u.mata ?? -1, delata = this.t - (u.ataco ?? -9) < 1.2;
      u.visto = ojos[u.eq === 2 ? 0 : 1 - u.eq].some(o => { const d = Math.hypot(o.x - u.x, o.z - u.z); return d < (o.tipo === 'campeon' ? 16 : o.tipo === 'luz' ? 13 : o.tipo === 'subdito' ? 11 : 14) && (m < 0 || delata || o.mata === m || d < 1.6); }); if (u.eq === 2) u.visto1 = ojos[1].some(o => { const d = Math.hypot(o.x - u.x, o.z - u.z); return d < (o.tipo === 'campeon' ? 16 : o.tipo === 'luz' ? 13 : o.tipo === 'subdito' ? 11 : 14); }); }
  }
  efecto(u, h, de) {
    if (h.rapido) { u.rapido = h.rapido[0]; u.rapidoF = h.rapido[1]; }
    if (h.furia) { u.furia = h.furia[0]; u.furiaF = h.furia[1]; }
    if (h.escudo) { u.escudo = Math.max(u.escudo, this.valor(de || u, h.escudo)); u.escudoT = h.escudo[3]; }
  }
  curar(u, v) { if (!u.vivo) return; const a = Math.min(v, u.vidaMax - u.vida); u.vida += a; if (a > 8) this.ev('cura', { a: u, n: a }); }
  protegida(u) {
    if (u.tipo === 'torre' && u.k === 1) return this.u.some(t => t.tipo === 'torre' && t.eq === u.eq && t.senda === u.senda && t.k === 0);
    if (u.tipo === 'nucleo') return this.u.filter(t => t.tipo === 'torre' && t.eq === u.eq && t.k === 1).length === 3;
    return false;
  }
  visible(u) { return u.vivo && !(u.sigilo > 0) && (u.eq === 2 || u.visto !== false); }
  rivales(a, r, x = a.x, z = a.z) { return this.u.filter(e => e.vivo && e.eq !== a.eq && e.tipo !== 'torre' && e.tipo !== 'nucleo' && Math.hypot(e.x - x, e.z - z) <= r + e.r); }

  herir(e, n, de, h) {
    if (!e.vivo || this.fin || this.protegida(e)) return;
    if (de.furia > 0) n *= 1 + de.furiaF;
    const puro = h && h.puro, mag = de.clave ? CAMPEONES[de.clave].dano === 'magico' : !!de.mag; de.ataco = this.t;
    if (de.tipo === 'campeon' && this.bonos[de.eq].cherufe > this.t) n *= 1.2;
    if (de.tipo === 'campeon' && this.jugador && de.eq === 1) n *= this.dif.dano;
    if (e.tipo === 'torre' || e.tipo === 'nucleo') { if (h) n *= 0.4; n *= 1 + this.carta(de, 'condor'); n *= 1 + Math.max(0, this.t - 660) / 150; /* desde el minuto 11 las torres resisten cada vez menos, para que toda partida termine */ }
    const pd = de.clave && CAMPEONES[de.clave].pas, pe = e.clave && CAMPEONES[e.clave].pas;
    if (pd && e.vida < e.vidaMax / 2 && e.vel) n *= 1 + this.carta(de, 'puma');
    if (pe && pe.k === 'firme' && e.vida < e.vidaMax / 2) n *= 1 - pe.v;
    if (pd && !h && e.vel) { let f = this.carta(de, 'basilisco'), t = 1; if (pd.k === 'frena') { f += pd.v[1]; } if (f) { if (e.lento <= 0 || f >= e.lentoF) e.lentoF = f; e.lento = Math.max(e.lento, t); } }
    if (pd && !h && e.vel && de.roja > this.t) { e.quema = { de, t: this.t + 2.5, cada: 0 }; e.lento = Math.max(e.lento, 1); e.lentoF = Math.max(e.lentoF * (e.lento > 1), 0.15); }
    if (!puro) n *= 100 / (100 + (mag ? e.resis : e.armadura));
    if (h && h.aturde && e.vel) { e.aturde = Math.max(e.aturde, h.aturde); e.volver = 0; if (e.tipo === 'campeon') e.carga = null; }
    if (h && h.lento && e.vel) { e.lento = Math.max(e.lento, h.lento[0]); e.lentoF = h.lento[1]; }
    let real = n;
    if (e.escudo > 0) { const q = Math.min(e.escudo, n); e.escudo -= q; real -= q; }
    e.vida -= real; e.golpeT = this.t;
    if (de.tipo === 'campeon') de.dano += n;
    if (e.tipo === 'campeon') { e.volver = 0; if (de.tipo === 'campeon') { e.danadores.set(de, this.t); de.agrede = this.t; de.agredeA = e; }
      const inv = this.carta(e, 'invunche'); if (inv && e.vida > 0 && e.vida < e.vidaMax * 0.35 && this.t >= e.tInv) { e.tInv = this.t + 35; e.escudo = Math.max(e.escudo, inv); e.escudoT = 4; }
      if (pe.k === 'florece' && e.vida > 0 && e.vida < e.vidaMax * 0.35 && this.t >= e.tPas) { e.tPas = this.t + pe.cada; this.curar(e, e.vidaMax * pe.v); this.ev('giro', { x: e.x, z: e.z, r: 2.6, de: e, bueno: true }); } }
    if (pd && !h && de.roba) this.curar(de, n * de.roba);
    if (pd && !h && pd.k === 'roba') this.curar(de, n * pd.v);
    if (pd && !h && pd.k === 'quema' && e.vel && !(e.quema && de.roja > this.t)) e.quema = { de, t: this.t + 1.6 * pd.v, cada: 0.5 };
    if (pe && pe.k === 'ardiente' && !h && de.vel && de.vivo && dist(de, e) < pe.v) de.quema = { de: e, t: this.t + 1.6, cada: 0.5 };
    const vol = this.carta(e, 'volcan'); if (vol && de.vel && de.vivo && !h && !this.enVuelta) { this.enVuelta = true; this.herir(de, vol * (1 + e.nivel * 0.12), e, null); this.enVuelta = false; }
    if (e.tipo === 'monstruo' && de.tipo === 'campeon') { e.enojo = de; if (e.campo) for (const q of e.campo.us) q.enojo ||= de; }
    this.ev('dano', { a: e, n, de, hab: !!h, mag, puro });
    if (e.vida <= 0) this.caer(e, de);
  }
  acumular(c, k) { const p = CAMPEONES[c.clave].pas; if (p.k === 'acumula' && c.suma < p.max) { c.suma = Math.min(p.max, c.suma + p.v * k); this.recalcular(c); } }
  darXp(c, n) { if (c.nivel >= NIVEL_MAX) return; c.xp += n * (1 + this.carta(c, 'carbunclo')); while (c.nivel < NIVEL_MAX && c.xp >= xpPara(c.nivel)) { c.xp -= xpPara(c.nivel); c.nivel++; this.darCarta(c); this.recalcular(c); this.ev('nivel', { de: c }); } if (c.nivel >= NIVEL_MAX) c.xp = 0; }
  caer(e, de) {
    e.vida = 0; e.vivo = false; const eq = de.eq;
    const cerca = this.campeones.filter(c => c.vivo && c.eq === eq && dist(c, e) < 15);
    if (e.tipo === 'subdito') { if (de.tipo === 'campeon') de.sub++; for (const c of cerca) { this.darXp(c, (c === de ? 36 : 28) * (c.hzs[1] === 2 ? 0.6 : 1) / Math.sqrt(cerca.length)); this.acumular(c, 1);
        const v = this.carta(c, 'pehuen'); if (v) this.curar(c, v); } this.ev('cae', { a: e }); }
    else if (e.tipo === 'campeon') {
      let autor = de.tipo === 'campeon' ? de : null;
      if (!autor) for (const [c, t] of e.danadores) if (this.t - t < 10) autor = c;
      e.caidas++; this.bajas[eq < 2 ? eq : 1 - e.eq]++; e.revive = 5 + e.nivel + Math.min(6, this.t / 110); e.mov = e.destino = e.objetivo = e.carga = e.pega = null;
      if (autor) { for (const q of ['azul', 'roja']) if (e[q] > this.t) autor[q] = Math.max(autor[q], e[q]); autor.bajas++; this.darXp(autor, 100 + e.nivel * 15); }
      for (const [c, t] of e.danadores) if (c !== autor && this.t - t < 10) { c.ayudas++; this.darXp(c, 55 + e.nivel * 8); }
      e.azul = e.roja = 0; e.quema = null; e.danadores.clear(); this.ev('cae', { a: e, autor });
    } else if (e.menor) {
      const g = e.campo, C = CRIATURAS[e.clase]; g.us = g.us.filter(q => q !== e); if (!g.us.length) g.t = this.t + C.vuelve;
      if (de.tipo === 'campeon') { de.sub++; this.acumular(de, 2); if (e.jefe) { if (C.mejora) de[C.mejora === 'azul' ? 'azul' : 'roja'] = this.t + 70; else if (C.huye) { this.luces.push({ eq: de.eq, x: g.p[0], z: g.p[1], t: this.t + 60, tipo: 'luz' }); de.rapido = 8; de.rapidoF = 0.25; } else this.curar(de, de.vidaMax * 0.14); this.ev('criatura', { de, clase: e.clase }); } }
      for (const c of cerca) this.darXp(c, C.xp * e.parteXp * (c.hzs[1] === 2 ? 1.36 : 0.8) / Math.sqrt(cerca.length)); this.ev('cae', { a: e, eq });
    } else if (e.tipo === 'monstruo') {
      this.guaridas.find(g => g.clase === e.clase).t = this.t + (e.clase === 'cherufe' ? 150 : 110);
      if (eq < 2) { if (e.clase === 'cherufe') this.bonos[eq].cherufe = this.t + 80; else this.marcas[eq] = Math.min(5, this.marcas[eq] + 1); for (const c of this.campeones) if (c.eq === eq) { this.recalcular(c); this.darXp(c, e.clase === 'cherufe' ? 130 : 80); } }
      this.ev('cae', { a: e, eq }); this.ev('bono', { clase: e.clase, eq });
    } else if (e.tipo === 'torre') { this.torresCaidas[1 - e.eq]++; for (const c of this.campeones) if (c.eq !== e.eq) { this.darXp(c, 90); } this.ev('cae', { a: e }); }
    else { this.fin = { gana: 1 - e.eq, t: this.t }; this.ev('cae', { a: e }); this.ev('fin', { gana: 1 - e.eq }); }
    if (e.tipo !== 'campeon') this.u = this.u.filter(q => q !== e);
  }

  /* ---------- Un paso de tiempo ---------- */
  paso(dt) {
    if (this.fin) return;
    this.t += dt;
    if (this.t >= this.oleada) { this.oleada += 24; this.nOleada++; const k = 1 + Math.min(1.6, this.t / 420);
      for (const eq of [0, 1]) for (let s = 0; s < 3; s++) for (let i = 0; i < 4; i++) { const bv = this.bonos[eq].cherufe > this.t ? 1.4 : 1, tira = i === 3, a = SENDAS[eq][s][0], n = NUCLEOS[eq], f = 0.35 + i * 0.16;
        this.nueva({ tipo: 'subdito', eq, senda: s, tira, x: a[0] + (n[0] - a[0]) * f, z: a[1] + (n[1] - a[1]) * f, r: 0.55, fuerte: bv > 1, mag: tira, vidaMax: (tira ? 170 : 250) * k * bv, fuerza: (tira ? 21 : 14) * k * bv, armadura: 5, resis: 5, vel: 4.6, alcance: tira ? 6 : 1.7, cadencia: 0.8, paso: 0 }); } }
    for (const g of this.guaridas) if (g.t && this.t >= g.t) { g.t = 0; const p = GUARIDAS[g.clase], fz = 1 + Math.min(1.5, this.t / 400);
      this.nueva({ tipo: 'monstruo', clase: g.clase, eq: 2, x: p[0], z: p[1], casa: p, r: 1.7, vidaMax: (g.clase === 'cherufe' ? 2300 : 1250) * fz, fuerza: (g.clase === 'cherufe' ? 92 : 58) * fz, armadura: 25, resis: 25, mag: g.clase === 'cherufe', vel: 5, alcance: 2.6, cadencia: 0.7 }); this.ev('aparece', { clase: g.clase }); }
    for (const g of this.campos) if (g.t && this.t >= g.t) { g.t = 0; const fz = 1 + Math.min(1.8, this.t / 300), C = CRIATURAS[g.clase], n = C.grupo.reduce((a, q) => a + q[0], 0), tv = C.grupo.reduce((a, q) => a + q[0] * q[1], 0); let i = 0;
      for (const [cu, vida, fuerza, tam] of C.grupo) for (let j = 0; j < cu; j++, i++) { const a = i * 2.4 + 0.6, d = i ? 1.7 : 0, p = [g.p[0] + Math.sin(a) * d, g.p[1] + Math.cos(a) * d]; g.us.push(this.nueva({ tipo: 'monstruo', menor: true, jefe: !i, campo: g, clase: g.clase, eq: 2, x: p[0], z: p[1], casa: p, tam, parteXp: vida / tv, huye: C.huye, mag: C.mag, r: 0.95 * tam, vidaMax: vida * fz, fuerza: fuerza * fz, armadura: 12, resis: 12, vel: C.vel || 5, alcance: C.alcance, cadencia: 0.8 })); } }
    if ((this.tVista -= dt) <= 0) { this.tVista = 0.15; this.mirar(); }
    for (const q of this.copihues) { if (!q.listo && this.t >= q.t) q.listo = true; if (q.listo) for (const c of this.campeones) if (c.vivo && c.vida < c.vidaMax * 0.95 && dist(c, q) < 1.7) { q.listo = false; q.t = this.t + 40; this.curar(c, c.vidaMax * 0.25); this.ev('copihue', { de: c }); break; } }
    for (const u of [...this.u]) this.pasoUnidad(u, dt);
    this.separar();
    for (const p of this.proy) this.pasoProyectil(p, dt);
    this.proy = this.proy.filter(p => !p.fin);
    for (const z of this.zonas) { z.t -= dt; if (z.t <= 0) { for (const e of this.rivales(z.de, z.r, z.x, z.z)) this.herir(e, z.dano, z.de, z.h);
      if (z.cura) for (const c of this.campeones) if (c.vivo && c.eq === z.de.eq && dist(c, z) < z.r) this.curar(c, z.cura);
      this.ev('zona', { x: z.x, z: z.z, r: z.r, h: z.h, de: z.de }); z.t = z.cada; if (--z.golpes <= 0) z.fin = true; } }
    this.zonas = this.zonas.filter(z => !z.fin);
  }
  pasoUnidad(u, dt) {
    if (!u.vivo) {
      if (u.tipo === 'campeon' && (u.revive -= dt) <= 0) { const f = FUENTES[u.eq]; u.vivo = true; u.vida = u.vidaMax; u.x = f[0]; u.z = f[1]; u.aturde = u.lento = u.escudo = u.sigilo = u.furia = 0; this.ev('revive', { de: u }); }
      return;
    }
    for (const k of ['aturde', 'lento', 'rapido', 'furia', 'sigilo', 'escudoT']) if (u[k] > 0) u[k] = Math.max(0, u[k] - dt);
    if (u.escudoT <= 0) u.escudo = 0;
    if (u.quema) { const q = u.quema; if (this.t > q.t) u.quema = null; else if ((q.cada -= dt) <= 0) { q.cada = 0.5; this.herir(u, 5 + q.de.nivel * 2.2, q.de, { quema: true }); if (!u.vivo) return; } }
    if (u.cd > 0) u.cd -= dt;
    /* el golpe cae cuando llega el arma, no cuando parte el movimiento */
    if (u.pega && this.t >= u.pega.t) { const { o, n } = u.pega; u.pega = null; if (o.vivo && dist(u, o) - o.r < u.alcance + 2.5) { if (u.alcance > 4) this.tiro(u, o, n); else this.herir(o, n, u); if (!u.vivo) return; } }
    if (u.tipo === 'campeon') return this.pasoCampeon(u, dt);
    if (u.aturde > 0) return;
    if (u.tipo === 'torre' || u.tipo === 'nucleo') return this.pasoTorre(u);
    if (u.tipo === 'monstruo') {
      const lejos = Math.hypot(u.x - u.casa[0], u.z - u.casa[1]);
      /* las criaturas ven a quien les pega aunque el equipo rival no lo vea */ if (u.enojo && (!u.enojo.vivo || u.enojo.sigilo > 0 || dist(u, u.enojo) > (u.huye ? 11 : 10) || lejos > (u.huye ? 22 : 9))) u.enojo = null;
      if (u.huye) { /* el Carbunclo no pelea: corre por el río y vuelve a su lugar */
        if (u.enojo) { const s = Math.sign(u.casa[0]), k = (u.x + u.z) / 2 * s, e = (u.enojo.x + u.enojo.z) / 2 * s; if (!u.rumbo || k > 20 || k < 5) u.rumbo = k > 20 ? -1 : k < 5 ? 1 : e > k ? -1 : 1; const q = (k + u.rumbo * 4) * s; this.andar(u, q - u.x, q - u.z, dt); } else { u.rumbo = 0; if (lejos > 0.5) this.andar(u, u.casa[0] - u.x, u.casa[1] - u.z, dt); } }
      else if (u.enojo) this.pelear(u, u.enojo, dt); else if (lejos > 0.5) this.ir(u, u.casa[0], u.casa[1], dt);
      if (!u.enojo && this.t - u.golpeT > 2) u.vida = Math.min(u.vidaMax, u.vida + u.vidaMax * 0.14 * dt);
      return;
    }
    /* súbditos */
    if (!u.obj || !this.visible(u.obj) || dist(u, u.obj) > 9 || (u.mira = (u.mira || 0) - dt) <= 0) {
      u.mira = 0.5; let m = null, md = 6.5;
      for (const e of this.u) if (e.eq !== u.eq && e.eq !== 2 && this.visible(e) && !this.protegida(e)) { const d = dist(u, e) - e.r + (e.tipo === 'campeon' ? 2 : 0); if (d < md) { md = d; m = e; } }
      u.obj = m;
    }
    if (u.obj) return this.pelear(u, u.obj, dt);
    const s = SENDAS[u.eq][u.senda]; let g = s[u.paso];
    while (u.paso < s.length - 1 && Math.hypot(g[0] - u.x, g[1] - u.z) < 3.5) g = s[++u.paso];
    this.ir(u, g[0], g[1], dt);
  }
  pasoTorre(u) {
    if (u.cd > 0) return;
    const en = this.rivales(u, u.alcance).filter(e => e.eq !== 2 && this.visible(e));
    if (!en.length) { u.fijo = null; return; }
    let o = en.find(e => e.tipo === 'campeon' && this.t - (e.agrede ?? -9) < 1.5 && e.agredeA && dist(e.agredeA, u) < u.alcance + 3);
    if (!o) o = en.includes(u.fijo) ? u.fijo : en.sort((a, b) => (a.tipo === 'campeon') - (b.tipo === 'campeon') || dist(a, u) - dist(b, u))[0];
    if (o !== u.fijo) { u.fijo = o; u.seguidos = 0; }
    u.cd = 1 / u.cadencia; const n = u.fuerza * (o.tipo === 'campeon' ? 1 + 0.3 * Math.min(4, u.seguidos++) : 1.25);
    this.tiro(u, o, n);
  }
  tiro(u, o, n) { this.proy.push({ id: this.id++, x: u.x, z: u.z, a: o, vel: u.tipo === 'torre' || u.tipo === 'nucleo' ? 20 : 17, dano: n, de: u, r: 0.3 }); this.ev('tiro', { de: u, a: o }); }
  pelear(u, o, dt) {
    const d = dist(u, o) - o.r;
    if (d > u.alcance) { this.ir(u, o.x, o.z, dt); return false; }
    const m = dist(u, o) || 1; u.dx = u.mx = (o.x - u.x) / m; u.dz = u.mz = (o.z - u.z) / m; if (u.cd <= 0) u.mirando = this.t + 0.4;
    if (u.cd <= 0) {
      u.cd = 1 / u.cadencia; let n = u.fuerza;
      if (u.tipo === 'campeon') { if (u.extra) { n += u.extra; u.extra = 0; } const p = CAMPEONES[u.clave].pas; if (p.k === 'tercero' && ++u.golpes % 3 === 0) n += this.valor(u, p.v); if (o.tipo === 'subdito') n *= 1.25; u.sigilo = 0; u.volver = 0; }
      this.ev('ataque', { de: u, a: o }); u.pega = { o, n, t: this.t + IMPACTO };
    }
    return true;
  }
  /* caminar hasta un punto rodeando rocas y murallas; el rumbo se revisa pocas veces por segundo */
  ir(u, x, z, dt) {
    const q = u.via; if (!q || this.t > q.t || Math.abs(q.X - x) + Math.abs(q.Z - z) > 0.8 || Math.hypot(q.x - u.x, q.z - u.z) < 0.6) { const [a, b] = D.rumbo(u.x, u.z, x, z, u.r + 0.1); u.via = { t: this.t + 0.3 + (u.id % 5) * 0.03, X: x, Z: z, x: a, z: b, fin: a === x && b === z }; }
    const v = u.via; this.andar(u, (v.fin ? x : v.x) - u.x, (v.fin ? z : v.z) - u.z, dt);
  }
  andar(u, dx, dz, dt, f = 1) {
    const m = Math.hypot(dx, dz); if (m < 0.05) return; dx /= m; dz /= m;
    let v = u.vel * f; if (u.lento > 0) v *= 1 - u.lentoF; if (u.rapido > 0) v *= 1 + u.rapidoF;
    u.dx = dx; u.dz = dz;
    const freno = (x, z, r) => { const ox = u.x - x, oz = u.z - z, d = Math.hypot(ox, oz) || 0.01, R = r + u.r + 0.12; if (d > R) return; const nx = ox / d, nz = oz / d, q = dx * nx + dz * nz; if (q >= 0) return;
      let tx = dx - q * nx, tz = dz - q * nz, k = Math.hypot(tx, tz); if (k < 0.12) { tx = -nz; tz = nx; k = 1; } dx = tx / k + nx * 0.08; dz = tz / k + nz * 0.08; };
    for (const o of D.cercanas(u.x, u.z)) freno(o.x, o.z, o.r);
    for (const o of this.u) if (o.tipo === 'torre' || o.tipo === 'nucleo') freno(o.x, o.z, o.r);
    u.x += dx * Math.min(v * dt, m); u.z += dz * Math.min(v * dt, m); u.anda = this.t; this.encajar(u);
  }
  encajar(u) {
    u.x = Math.max(-LIMITE, Math.min(LIMITE, u.x)); u.z = Math.max(-LIMITE, Math.min(LIMITE, u.z));
    const fuera = (x, z, r) => { const a = u.x - x, b = u.z - z, d = Math.hypot(a, b), R = r + u.r; if (d < R) { u.x = x + (d ? a / d : 1) * R; u.z = z + (d ? b / d : 0) * R; } };
    for (const o of D.cercanas(u.x, u.z)) fuera(o.x, o.z, o.r);
    for (const o of this.u) if ((o.tipo === 'torre' || o.tipo === 'nucleo') && o !== u) fuera(o.x, o.z, o.r);
  }
  separar() {
    const m = this.u.filter(u => u.vivo && u.vel && !u.carga);
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) { const a = m[i], b = m[j], dx = b.x - a.x, dz = b.z - a.z, R = (a.r + b.r) * 0.85; if (Math.abs(dx) > R || Math.abs(dz) > R || a.eq === b.eq && (a.tipo === 'campeon') !== (b.tipo === 'campeon')) continue; const d = Math.hypot(dx, dz) || 0.01; if (d >= R) continue;
      const q = (R - d) * 0.25, pa = a.tipo === 'monstruo' ? 0 : a.tipo === 'campeon' && b.tipo === 'subdito' ? 0.3 : 1, pb = b.tipo === 'monstruo' ? 0 : b.tipo === 'campeon' && a.tipo === 'subdito' ? 0.3 : 1; a.x -= dx / d * q * pa; a.z -= dz / d * q * pa; b.x += dx / d * q * pb; b.z += dz / d * q * pb; }
  }
  pasoProyectil(p, dt) {
    if (p.a) { const dx = p.a.x - p.x, dz = p.a.z - p.z, d = Math.hypot(dx, dz), v = p.vel * dt; if (!p.a.vivo) { p.fin = true; return; } if (d <= v + p.a.r * 0.5) { p.fin = true; this.herir(p.a, p.dano, p.de); return; } p.x += dx / d * v; p.z += dz / d * v; p.dx = dx / d; p.dz = dz / d; return; }
    const v = Math.min(p.vel * dt, p.queda); p.x += p.dx * v; p.z += p.dz * v; p.queda -= v;
    for (const e of this.rivales(p.de, p.r, p.x, p.z)) { if (p.dados.has(e)) continue; p.dados.add(e); this.herir(e, p.dano, p.de, p.h); if (!p.pasa) { p.fin = true; return; } }
    if (p.queda <= 0) p.fin = true;
  }
  pasoCampeon(c, dt) {
    /* si algo lo movió de golpe (salto, carga, volver a la base), el ataque automático parte desde donde quedó */
    if (c.carga || c.ux !== undefined && Math.hypot(c.x - c.ux, c.z - c.uz) > 1.2) c.punto = null; c.ux = c.x; c.uz = c.z;
    for (let i = 0; i < 4; i++) if (c.cds[i] > 0) c.cds[i] = Math.max(0, c.cds[i] - dt * (c.azul > this.t ? 1.3 : 1)); for (const i of [0, 1]) if (c.hz[i] > 0) c.hz[i] = Math.max(0, c.hz[i] - dt);
    const pas = CAMPEONES[c.clave].pas, rio = pas.k === 'rio' && Math.abs(c.x - c.z) < 5.4;
    const f = FUENTES[c.eq], g = FUENTES[1 - c.eq];
    c.enBase = Math.hypot(c.x - f[0], c.z - f[1]) < 8;
    let reg = c.regen; if (c.azul > this.t) reg += c.vidaMax * 0.004; if (this.t - c.golpeT > 6) reg *= 2; if (c.enBase) reg += c.vidaMax * 0.22;
    if (rio && c.golpeT < this.t) reg += c.vidaMax * pas.cura;
    if (pas.k === 'aura') for (const q of this.campeones) if (q !== c && q.vivo && q.eq === c.eq && dist(q, c) <= pas.r) q.vida = Math.min(q.vidaMax, q.vida + this.valor(c, pas.v) * dt);
    if (pas.k === 'escudo' && this.t >= c.tPas) { c.tPas = this.t + pas.cada; c.escudo = Math.max(c.escudo, this.valor(c, pas.v)); c.escudoT = Math.max(c.escudoT, 7); }
    c.vida = Math.min(c.vidaMax, c.vida + reg * dt);
    if (c.enBase) c.impulso = this.t + 6;
    const calma = this.t - c.golpeT > 4 && this.t - (c.agrede ?? -9) > 4;
    c.vel = c.velBase * (c.impulso > this.t && calma ? 1.45 : calma ? 1.08 : 1) * (rio || pas.k === 'ligero' && this.t - c.golpeT > 4 && this.t - (c.agrede ?? -9) > 4 ? 1 + pas.v : 1);
    if (Math.hypot(c.x - g[0], c.z - g[1]) < 7) { c.vida -= 260 * dt; c.golpeT = this.t; c.volver = 0; if (c.vida <= 0) return this.caer(c, this.nucleo[1 - c.eq]); }
    if (c.aturde > 0) return;
    if (c.carga) { const q = c.carga, v = Math.min(q.vel * dt, q.queda); c.x += q.dx * v; c.z += q.dz * v; q.queda -= v; const ax = c.x, az = c.z; this.encajar(c); if (Math.hypot(c.x - ax, c.z - az) > v * 0.9) q.queda -= v;
      for (const e of this.rivales(c, q.r)) if (!q.dados.has(e)) { q.dados.add(e); this.herir(e, q.dano, c, q.h); } if (c.carga && q.queda <= 0) c.carga = null; return; }
    if (c.volver > 0) { if (c.mov || c.destino || c.objetivo) c.volver = 0; else { c.volver -= dt; if (c.volver <= 0) { c.volver = 0; c.x = f[0]; c.z = f[1]; this.ev('volvio', { de: c }); } return; } }
    if (!c.humano) { if ((c.pensar -= dt) <= 0) { c.pensar = c.eq === 1 || !this.jugador ? this.dif.piensa : 0.35; this.pensar(c); } }
    if (c.mov) { this.andar(c, c.mov.x, c.mov.z, dt); c.punto = null; c.tMov = this.t; if (c.atacando || c.auto) { const o = this.fijar(c, 0.2); if (o && c.cd <= 0 && dist(c, o) - o.r <= c.alcance) this.pelear(c, o, dt); } return; }
    if (c.objetivo) { const o = c.objetivo; if (!o.vivo || !this.visible(o) || this.protegida(o) || dist(c, o) > 22) c.objetivo = null; else { this.pelear(c, o, dt); return; } }
    if (c.atacando) { const o = this.fijar(c, 6); if (o) { this.pelear(c, o, dt); return; } }
    if (c.destino) { const dx = c.destino.x - c.x, dz = c.destino.z - c.z; c.punto = null; if (Math.hypot(dx, dz) < 0.25) c.destino = null; else this.ir(c, c.destino.x, c.destino.z, dt); return; }
    /* quieto: ataca solo, y da unos pasos para alcanzar al rival sin alejarse de donde lo dejaste */
    if (c.humano && c.auto && this.t - (c.tMov ?? -9) > 0.1) { c.punto ||= { x: c.x, z: c.z }; const o = this.fijar(c, c.alcance > 4 ? 0.8 : 3); if (o && Math.hypot(o.x - c.punto.x, o.z - c.punto.z) - o.r <= c.alcance + 3.2) this.pelear(c, o, dt); }
  }
  /* Blanco del ataque: se mantiene mientras siga cerca. Solo (sin el botón) evita líos: no despierta criaturas,
     no delata si estás en un arbusto y no ataca a un personaje si una torre rival te alcanza. */
  fijar(c, extra) {
    const solo = !c.atacando, malo = o => solo && (o.eq === 2 && o.enojo !== c || o.tipo === 'campeon' && this.u.some(t => (t.tipo === 'torre' || t.tipo === 'nucleo') && t.eq !== c.eq && dist(t, c) < t.alcance + 1));
    if (solo && c.mata >= 0 && this.t - c.golpeT > 1.5) return c.fijado = null;
    const f = c.fijado, sirve = f && f.vivo && this.visible(f) && !this.protegida(f) && !malo(f) && dist(c, f) - f.r <= c.alcance + extra;
    if (sirve && f.tipo === 'campeon') return f;
    const o = this.mejorObjetivo(c, extra, false, malo); return c.fijado = sirve && !(o && o.tipo === 'campeon') ? f : o;
  }
  /* A quién apunta el botón Atacar: rivales débiles primero, luego súbditos, luego torres */
  mejorObjetivo(c, extra = 0.2, soloCampeon, malo) {
    let m = null, mv = 1e9;
    for (const e of this.u) { if (e.eq === c.eq || !this.visible(e) || this.protegida(e)) continue; if (soloCampeon && e.tipo !== 'campeon' || malo && malo(e)) continue; const d = dist(c, e) - e.r; if (d > c.alcance + extra) continue;
      const v = d + (e.tipo === 'campeon' ? e.vida / e.vidaMax * 4 : e.tipo === 'subdito' ? 20 + e.vida / 40 : e.tipo === 'monstruo' ? 60 : 45); if (v < mv) { mv = v; m = e; } }
    return m;
  }
  /* Para apuntar solo: el mejor blanco de una habilidad */
  blanco(c, h) {
    const al = (h.tipo === 'giro' || h.tipo === 'apoyo' ? h.r : h.alc + (h.r || 0)) || 6; let m = null, mv = 1e9;
    for (const e of this.u) { if (e.eq === c.eq || !this.visible(e) || e.tipo === 'torre' || e.tipo === 'nucleo') continue; const d = dist(c, e); if (d > al + e.r) continue; const v = d + (e.tipo === 'campeon' ? e.vida / e.vidaMax * 5 : e.tipo === 'monstruo' ? 25 : 40); if (v < mv) { mv = v; m = e; } }
    return m;
  }

  /* ---------- Compañeros y rivales que juegan solos ---------- */
  sendaDe(c) {
    if (this.t < 420) return SENDA_DE[c.puesto];
    /* después de un rato se juntan y empujan donde el rival está más débil */
    const k = Math.floor(this.t / 50); if (this[`junta${c.eq}`]?.k === k) return this[`junta${c.eq}`].s;
    let s = 1, mv = 1e9; for (let i = 0; i < 3; i++) { const v = this.u.filter(t => t.tipo === 'torre' && t.eq !== c.eq && t.senda === i).reduce((a, t) => a + t.vida, 0) + (i === 1 ? -200 : 0) + this.azar() * 900; if (v < mv) { mv = v; s = i; } }
    this[`junta${c.eq}`] = { k, s }; return s;
  }
  usar(c, i, e) {
    const h = CAMPEONES[c.clave].hab[i]; if (!this.puede(c, i)) return false;
    const tino = c.eq === 1 || !this.jugador ? this.dif.tino : 0.7; if (this.azar() > 0.35 + tino * 0.6) return false;
    const d = dist(c, e), err = (1 - tino) * 2.4, t = h.vel ? d / h.vel : h.demora || 0, mv = this.t - (e.anda ?? -9) < 0.15 ? tino * 0.6 * e.vel * t : 0;
    const x = e.x + e.dx * mv + (this.azar() - 0.5) * err, z = e.z + e.dz * mv + (this.azar() - 0.5) * err;
    return this.lanzar(c, i, x - c.x, z - c.z, Math.hypot(x - c.x, z - c.z));
  }
  /* se corre de lo que viene volando o de una zona marcada en el suelo */
  esquivar(c, sabe) {
    if (c.vel <= 0 || this.azar() > 0.25 + sabe * 0.6) return false;
    for (const p of this.proy) { if (p.a || p.de.eq === c.eq) continue; const x = c.x - p.x, z = c.z - p.z, l = x * p.dx + z * p.dz, w = x * p.dz - z * p.dx; if (l < 0 || l > Math.min(p.queda, p.vel * 0.55) || Math.abs(w) > p.r + c.r + 0.3) continue; const s = w >= 0 ? 1 : -1; c.mov = { x: p.dz * s, z: -p.dx * s }; return true; }
    for (const z of this.zonas) { if (z.de.eq === c.eq) continue; const x = c.x - z.x, y = c.z - z.z, d = Math.hypot(x, y); if (d < z.r + c.r) { c.mov = d > 0.1 ? { x: x / d, z: y / d } : { x: 1, z: 0 }; return true; } }
    return false;
  }
  /* defiende la serpiente y las torres, y va a ayudar a quien pelea cerca si juntos pueden ganar */
  acudir(c, sabe, poder, am2, en2) {
    const cerca = (q, n, r) => { const d = dist(c, q); return d < r && this.campeones.filter(a => a !== c && a.vivo && a.eq === c.eq && a.vida > a.vidaMax * 0.45 && dist(a, q) < d).length < n; };
    for (const q of [this.nucleo[c.eq], ...this.u.filter(u => u.tipo === 'torre' && u.eq === c.eq)]) { if (this.t - (q.golpeT ?? -9) > 3 || !en2(q).length) continue; const n = q.tipo === 'nucleo'; if (cerca(q, n ? 5 : en2(q).length, n ? 120 : 20 + 14 * sabe)) return q; }
    for (const a of this.campeones) { if (a === c || !a.vivo || a.eq !== c.eq || this.t - Math.max(a.golpeT, a.agrede ?? -9) > 1.5 || dist(a, c) > 12 + 10 * sabe) continue; const e = en2(a); if (e.length && poder([...am2(a), c]) >= poder(e) * 0.9 && !this.u.some(t => t.tipo === 'torre' && t.eq !== c.eq && dist(t, e[0]) < t.alcance)) return e[0]; }
    return null;
  }
  pensar(c) {
    c.mov = null; c.objetivo = null; c.destino = null; const p = c.vida / c.vidaMax, f = FUENTES[c.eq], hab = CAMPEONES[c.clave].hab;
    if (c.oferta) { const R = CAMPEONES[c.clave], g = /Tanque/.test(R.rol) ? 'poncho coraza manto volcan invunche' : /Luchador/.test(R.rol) ? 'cobre poncho coraza manto puma' : /Tirador/.test(R.rol) ? 'cobre puma basilisco condor' : /Asesino/.test(R.rol) ? 'cobre puma ojotas poncho' : /Mag[ao]/.test(R.rol) ? 'chonchon cobre lapis caleuche' : 'lapis chonchon poncho cobre', gusto = g.split(' ');
      /* la defensa que más sirve depende del daño del otro equipo */
      const mg = this.campeones.filter(e => e.eq !== c.eq && CAMPEONES[e.clave].dano === 'magico').length, v = c.oferta.map(id => (gusto.indexOf(id) + 1 ? 5 - gusto.indexOf(id) : 0) + (id === 'manto' ? mg - 2.5 : id === 'coraza' ? 2.5 - mg : 0) + this.azar()); this.elegirCarta(c, v.indexOf(Math.max(...v))); }
    if (c.enBase && p < 0.9) return;
    const en = this.campeones.filter(e => e.eq !== c.eq && this.visible(e) && dist(c, e) < 13).sort((a, b) => dist(c, a) - dist(c, b)), am = this.campeones.filter(e => e.eq === c.eq && e.vivo && dist(c, e) < 12);
    /* apoyo */
    hab.forEach((h, i) => { if (h.tipo !== 'apoyo' || !this.puede(c, i)) return; const mal = am.some(a => dist(a, c) <= h.r && a.vida / a.vidaMax < 0.65) || p < 0.6; if (mal && (en.length || h.cura) && !c.enBase) this.lanzar(c, i, c.dx, c.dz, 0); });
    const torre = this.u.find(t => (t.tipo === 'torre' || t.tipo === 'nucleo') && t.eq !== c.eq && dist(t, c) < t.alcance + 3.5);
    const escolta = torre ? this.u.filter(q => q.tipo === 'subdito' && q.eq === c.eq && dist(q, torre) < torre.alcance).length : 0;
    if (p < 0.4 && en.length && dist(c, en[0]) < 9 && c.hzs[1] === 1 && c.hz[1] <= 0 && this.azar() < 0.5) this.hechizo(c, 1);
    const huye = () => { if (p < 0.24 && en[0] && dist(en[0], c) < 6 && c.hz[0] <= 0 && this.azar() < 0.4) this.hechizo(c, 0, f[0] - c.x, f[1] - c.z); if (c.sigilo <= 0 && en[0]) { const i = hab.findIndex(h => h.tipo === 'sigilo'); if (i >= 0) this.lanzar(c, i, 0, 0, 0); }
      const cop = this.copihues.find(q => q.listo && dist(q, c) < 16 && !en.some(e => dist(e, q) < dist(c, q))); if (cop) { c.destino = { x: cop.x, z: cop.z }; return; }
      if (!en.length && this.t - c.golpeT > 2 && !torre && !c.enBase) { this.empezarVolver(c); return; } c.destino = { x: f[0], z: f[1] }; };
    if (c.volver > 0) return;
    if (p < 0.27 || (p < 0.45 && c.huyendo)) { c.huyendo = true; return huye(); } c.huyendo = false;
    const sabe = this.listeza[c.eq], am2 = q => this.campeones.filter(e => e.vivo && e.eq === c.eq && dist(e, q) < 12), en2 = q => this.campeones.filter(e => e.eq !== c.eq && this.visible(e) && dist(e, q) < 12), poder = l => l.reduce((a, e) => a + (0.3 + e.vida / e.vidaMax) * (1 + e.nivel * 0.12 + e.nCartas * 0.05), 0);
    if (sabe && this.esquivar(c, sabe)) return;
    if (torre && dist(torre, c) < torre.alcance + 1.5 && (escolta < 1 || (torre.fijo === c && p < 0.7))) { c.destino = { x: c.x + (c.x - torre.x) * 2, z: c.z + (c.z - torre.z) * 2 }; const e = en[0]; if (e && dist(c, e) < c.alcance) { c.destino = null; c.objetivo = e; } if (torre.fijo === c) { c.objetivo = null; c.destino = { x: f[0], z: f[1] }; } return; }
    if (en.length) {
      /* varios contra uno: conviene golpear al mismo que ya golpea un compañero */
      const junto = e => sabe && am.some(a => a !== c && a.agredeA === e && this.t - (a.agrede ?? -9) < 1.5) ? 1 - 0.4 * sabe : 1, v = e => e.vida * (1 + dist(e, c) / 8) * junto(e), o = [...en].sort((a, b) => v(a) - v(b))[0];
      const pt = this.u.some(t => t.tipo === 'torre' && t.eq !== c.eq && dist(t, o) < t.alcance) && o.vida / o.vidaMax > 0.2 && escolta < 2;
      if (poder(am) >= poder(en) * (c.eq === 1 && this.dif.cauto || 0.82) && !pt) {
        const d = dist(c, o);
        for (let i = 3; i >= 0; i--) { const h = hab[i]; if (h.tipo === 'apoyo') continue; if (h.tipo === 'sigilo') { if (d > 4 && d < 11) this.usar(c, i, o); continue; } if (i === 3 && o.vida / o.vidaMax > 0.75 && en.length < 2) continue; if (d < (h.tipo === 'giro' ? h.r : h.alc * 0.92) && this.usar(c, i, o)) break; }
        if (c.alcance > 5 && d < 4 && p < 0.6) { c.destino = { x: c.x + (c.x - o.x) * 2, z: c.z + (c.z - o.z) * 2 }; return; }
        /* a distancia: entre disparo y disparo se aleja de quien pelea de cerca */
        if (sabe && c.alcance > 5 && c.cd > 0.28 && !c.pega && en[0].alcance < 5 && dist(en[0], c) < c.alcance * 0.75 && this.azar() < sabe) { const q = en[0]; c.destino = { x: c.x + (c.x - q.x) * 1.5, z: c.z + (c.z - q.z) * 1.5 }; return; }
        c.objetivo = o; return;
      }
      if (dist(c, en[0]) < 8 && poder(am) < poder(en) * 0.7) return huye();
    }
    if (sabe && p > 0.45 && !en.length && !c.enBase) { const d = this.acudir(c, sabe, poder, am2, en2); if (d) { c.destino = { x: d.x, z: d.z }; return; } }
    /* Trueno: para rematar una criatura, sobre todo las grandes que también pelea el rival */
    if (c.hzs[1] === 2 && c.hz[1] <= 0) { const m = this.presa(c); if (m && m.vida < m.vidaMax && (m.vida <= this.trueno(c) || m.jefe && m.menor && c.nivel < 4)) this.hechizo(c, 1); }
    /* mitos del río: el Cuero lo buscan la selva y los de abajo; el Cherufe, la selva, el centro y la senda superior */
    if (c.nivel >= 4 && p > 0.6 && !en.length) { const m = this.u.find(q => q.tipo === 'monstruo' && !q.menor && dist(q, c) < (c.puesto === 1 ? 40 : (q.clase === 'cuero') === (c.puesto > 2) || c.puesto === 2 ? 24 : 12) && (q.clase === 'cuero' || this.campeones.filter(a => a.eq === c.eq && a.vivo && dist(a, q) < 30).length >= 3 && c.nivel >= 6)); if (m && (m.vida < m.vidaMax || c.puesto === 1)) { if (dist(m, c) < 6) for (let i = 0; i < 4; i++) if (hab[i].tipo !== 'apoyo' && hab[i].tipo !== 'sigilo') this.usar(c, i, m); c.objetivo = m; return; } }
    /* selva: limpia los campamentos de su lado y, si ve a un rival débil en una senda, va a ayudar */
    if (c.puesto === 1 && (this.t < 420 || c.nivel < NIVEL_MAX) && p > 0.4 && !en.length) {
      if (c.nivel >= 3 && p > 0.6) { const o = this.campeones.filter(e => e.eq !== c.eq && this.visible(e) && e.vida < e.vidaMax * 0.6 && dist(e, c) < 26 && !this.u.some(t => t.tipo === 'torre' && t.eq !== c.eq && dist(t, e) < t.alcance)).sort((a, b) => dist(a, c) - dist(b, c))[0]; if (o) { const i = hab.findIndex(h => h.tipo === 'sigilo'); if (i >= 0 && dist(o, c) < 15) this.lanzar(c, i, 0, 0, 0); c.destino = { x: o.x, z: o.z }; return; } }
      const m = this.u.filter(q => q.menor && !(q.huye && c.nivel < 3) && ((q.casa[0] < q.casa[1]) === (c.eq === 0) || q.huye) && (!q.huye || dist(q, c) < 18)).sort((a, b) => dist(a, c) - dist(b, c) + (a.vida < a.vidaMax ? -3 : 0) - (b.vida < b.vidaMax ? -3 : 0))[0];
      if (m) { if (dist(m, c) < 6) for (let i = 0; i < 3; i++) if (hab[i].dmg && hab[i].tipo !== 'carga') this.usar(c, i, m); if (dist(m, c) < 12) c.objetivo = m; else c.destino = { x: m.x, z: m.z }; return; }
      /* sin criaturas vivas: espera junto al campamento que vuelve primero, no se mete en la línea de otra persona */
      const g = this.campos.filter(q => q.t && q.clase !== 'carbunclo' && (q.p[0] < q.p[1]) === (c.eq === 0)).sort((a, b) => a.t - b.t || Math.hypot(a.p[0] - c.x, a.p[1] - c.z) - Math.hypot(b.p[0] - c.x, b.p[1] - c.z))[0];
      if (g) { if (Math.hypot(g.p[0] - c.x, g.p[1] - c.z) > 3.5) c.destino = { x: g.p[0], z: g.p[1] }; return; } }
    /* súbditos y torres */
    let sub = null, sv = 1e9; for (const e of this.u) if (e.tipo === 'subdito' && e.eq !== c.eq && dist(c, e) < c.alcance + 6) { const v = e.vida + dist(c, e) * 12; if (v < sv) { sv = v; sub = e; } }
    if (sub) { const n = this.rivales(c, 9).filter(e => e.tipo === 'subdito').length; if (n >= 3 && dist(c, sub) < 7) { const i = hab[0].tipo === 'carga' ? 1 : 0; if (hab[i].dmg && this.azar() < 0.4) this.usar(c, i, sub); } c.objetivo = sub; return; }
    if (torre && escolta >= 1 && !this.protegida(torre)) { c.objetivo = torre; return; }
    const s = this.sendaDe(c), L = SENDAS[c.eq][s], nuc = NUCLEOS[c.eq]; let guia = null, gv = -1;
    for (const q of this.u) if (q.tipo === 'subdito' && q.eq === c.eq && q.senda === s) { const v = Math.hypot(q.x - nuc[0], q.z - nuc[1]) + (s === 1 ? 0 : q.paso * 30); if (v > gv) { gv = v; guia = q; } }
    /* si los ayudantes vienen recién saliendo de la base, espera la oleada en su torre en vez de devolverse a buscarlos */
    const mia = c.puesto !== 1 && this.t < 420 && this.u.filter(q => q.tipo === 'torre' && q.eq === c.eq && q.senda === s).sort((a, b) => a.k - b.k)[0];
    if (mia && gv < Math.hypot(mia.x - nuc[0], mia.z - nuc[1]) + (s === 1 ? 0 : 30)) { const l = Math.hypot(mia.x - c.x, mia.z - c.z); if (l > 4) c.destino = { x: mia.x * 0.96, z: mia.z * 0.96 }; return; }
    if (guia) { const lej = Math.hypot(guia.x - c.x, guia.z - c.z); if (lej > 26) { /* caminar por la senda, no por el bosque */ let k = 0, md = 1e9; L.forEach((a, i) => { const d = Math.hypot(a[0] - c.x, a[1] - c.z); if (d < md) { md = d; k = i; } }); const gk = guia.paso; const meta = k < gk - 0 ? L[Math.min(k + (md < 5 ? 1 : 0), L.length - 1)] : [guia.x, guia.z]; c.destino = { x: meta[0], z: meta[1] }; } else if (lej > 2.5) c.destino = { x: guia.x - guia.dx * 2.2, z: guia.z - guia.dz * 2.2 }; }
    else { const t = this.u.filter(q => q.tipo === 'torre' && q.eq === c.eq && q.senda === s).sort((a, b) => a.k - b.k)[0] || this.nucleo[c.eq], d = dist(t, c); if (d > 4) c.destino = { x: t.x, z: t.z }; }
  }
}
raiz.Partida = Partida; raiz.xpPara = xpPara;
})(typeof window !== 'undefined' ? window : globalThis);
