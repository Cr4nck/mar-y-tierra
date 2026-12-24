/* Servidor de Mar y Tierra en Cloudflare: entrega el juego y mantiene las salas.
   Cada sala es un Durable Object: vive en memoria y desaparece cuando se va la última persona. No guarda datos. */
import { DurableObject } from 'cloudflare:workers';
import '../juego/datos.js';
import '../juego/partida.js';
import '../juego/red/comun.js';
import '../juego/red/sala.js';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ', json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const POR_SEGUNDO = 60, SIN_JUGAR = 20 * 60; /* mensajes por persona; segundos que una sala puede esperar sin empezar */

const ABIERTA = 85; /* segundos en que se puede entrar a una partida abierta: espera más elección */
const nuevoCodigo = () => [...crypto.getRandomValues(new Uint8Array(5))].map(n => LETRAS[n % LETRAS.length]).join('');

export class SalaDO extends DurableObject {
  sala = null; reloj = null; antes = 0; espera = 0;
  async fetch(req) {
    const url = new URL(req.url), clave = url.searchParams.get('clave') || '', [cliente, ws] = Object.values(new WebSocketPair()); ws.accept();
    const decir = tx => { try { ws.send(tx); } catch { } };
    const no = por => { decir(JSON.stringify({ k: 'no', por })); ws.close(1000, por); return new Response(null, { status: 101, webSocket: cliente }); };
    if (!this.sala) { if (!url.searchParams.has('crear')) return no('noexiste'); this.sala = new globalThis.Sala(1 + Math.floor(Math.random() * 1e9), url.searchParams.has('abierta')); this.antes = Date.now(); this.espera = 0; }
    const g = this.sala.entrar(clave, decir, +url.searchParams.get('puesto')); if (!g) { ws.close(1000, 'no'); return new Response(null, { status: 101, webSocket: cliente }); }
    let seg = 0, n = 0; const fuera = () => { if (!this.sala) return; this.sala.salir(g, decir); if (!this.sala.conectados().length && !this.sala.P) this.cerrar(); };
    ws.addEventListener('message', e => { const s = Math.floor(Date.now() / 1000); if (s !== seg) { seg = s; n = 0; } if (++n > POR_SEGUNDO || g.enviar !== decir || typeof e.data !== 'string') return; if (e.data === '{"k":"chao"}') { fuera(); return; } this.sala?.mensaje(g, e.data); this.marcha(); });
    ws.addEventListener('close', fuera); ws.addEventListener('error', fuera); this.marcha();
    return new Response(null, { status: 101, webSocket: cliente });
  }
  /* corre rápido solo mientras se juega */
  marcha() { if (!this.sala) return; const ms = this.sala.P ? 33 : 500; if (this.reloj && this.ms === ms) return; clearInterval(this.reloj); this.ms = ms; this.reloj = setInterval(() => this.paso(), ms); }
  paso() { const s = this.sala; if (!s) return; const t = Date.now(), dt = Math.min(1, (t - this.antes) / 1000); this.antes = t; this.espera = s.fase === 'espera' ? this.espera + dt : 0; if (!s.avanzar(dt) || this.espera > SIN_JUGAR) return this.cerrar(); this.marcha(); }
  cerrar() { clearInterval(this.reloj); this.reloj = null; const s = this.sala, por = s?.fase === 'fin' ? 'fin' : 'noexiste'; this.sala = null; for (const g of s?.conectados() || []) g.enviar(JSON.stringify({ k: 'no', por })); }
}

/* Uno solo para todos: manda a quienes buscan partida a la misma sala abierta mientras se pueda entrar en ella. */
export class Buscador extends DurableObject {
  codigo = ''; hasta = 0; n = 0;
  async fetch(req) {
    const no = new URL(req.url).searchParams.get('no') || '', t = Date.now();
    if (!this.codigo || t > this.hasta || this.n >= 10 || no === this.codigo) { this.codigo = nuevoCodigo(); this.hasta = t + ABIERTA * 1000; this.n = 0; }
    this.n++; return json({ codigo: this.codigo });
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/api/hola') return json({ juego: 'mar-y-tierra' });
    if (p === '/api/nueva') return json({ codigo: nuevoCodigo() });
    if (p === '/api/buscar') return env.BUSCADOR.get(env.BUSCADOR.idFromName('unico')).fetch(req);
    const m = p.match(/^\/api\/sala\/([A-Z0-9]{5})$/);
    if (m) {
      if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'falta websocket' }, 426);
      const o = req.headers.get('origin'); if (o && new URL(o).host !== url.host) return json({ error: 'origen' }, 403);
      return env.SALAS.get(env.SALAS.idFromName(m[1])).fetch(req);
    }
    return json({ error: 'no existe' }, 404);
  }
};
