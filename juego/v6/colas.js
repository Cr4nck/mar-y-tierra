/* =========================================================
   COLAS, CUERPOS LARGOS Y TELAS
   - Serpientes (Piuchén, Basilisco, Tren Tren, Kai Kai): una fila de huesos desde la punta de la cola hasta la cabeza.
     Quietas se enrollan y levantan la cola; al avanzar se estiran y culebrean; al atacar dan un coletazo y muerden.
   - Telas, pelo, plumas y colas cortas: la tarjeta de video las mece según un peso guardado en cada punto (atributo «tela»).
   ========================================================= */
import * as T from 'three';
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), su = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mez = (a, b, t) => a + (b - a) * t;
/* golpe va de 1 a 0: primero toma impulso (gz), luego descarga (em) */
export function pulso(golpe) { if (golpe <= 0) return [0, 0]; const p = 1 - golpe, ba = su(0.2, 0.32, p); return [su(0, 0.2, p) * (1 - ba), ba * (1 - su(0.5, 1, p))]; }

/* ---------- Serpientes ---------- */
/* m: anillos del cuerpo enrollado; n: puntos por anillo; cuello: puntos desde la base hasta la cabeza, relativos a la pieza; alto: cuánto levanta la cola */
const SERP = {
  piuchen: { m: 118, n: 11, dy: 0.9, cuello: [[-0.25, 0.62, -0.28], [-0.1, 0.8, -0.24], [0, 0.94, -0.25], [0, 1.18, -0.14], [0, 1.45, -0.06], [0, 1.72, -0.04], [0, 1.95, -0.05], [0, 2.14, 0]], cola: 1.25, largo: 3.5, onda: 0.52 },
  basilisco: { m: 112, n: 11, dy: 0.5, cuello: [[-0.25, 0.66, -0.3], [-0.1, 0.8, -0.27], [0, 0.95, -0.3], [0, 1.2, -0.25], [0, 1.5, -0.14], [0, 1.85, -0.08], [0, 2.15, -0.1], [0, 2.42, -0.02]], cola: 1.25, largo: 3.5, onda: 0.54 },
  trentren: { m: 96, n: 12, dy: 0, cuello: null, cola: 3.4, largo: 0, onda: 0 },
  kaikai: { m: 96, n: 12, dy: 0, cuello: null, cola: 3.4, largo: 0, onda: 0 },
};
const NUCLEO = [[0, 2.6, -0.9], [0, 3.2, -0.9], [0, 3.8, -0.66], [0, 4.5, -0.32], [0, 5.2, -0.2], [0, 5.9, -0.3], [0, 6.6, -0.32], [0, 7.2, 0]];
const NB = 30, Y = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), mt = new T.Matrix4(), q1 = new T.Quaternion(), eu = new T.Euler();
const marco = (t, q) => { v2.copy(Y).addScaledVector(t, -t.y).normalize(); v3.crossVectors(v2, t); return q.setFromRotationMatrix(mt.makeBasis(v3, v2, t)); };
export const esSerpiente = k => !!SERP[k];
export function prepararSerpiente(k, g) {
  const S = SERP[k], P = g.attributes.position, C = [], v = new T.Vector3(), dy = S.dy;
  for (let j = 0; j < S.m; j++) { const c = new T.Vector3(); for (let i = 0; i < S.n - 1; i++) c.add(v.fromBufferAttribute(P, j * S.n + i)); C.push(c.divideScalar(S.n - 1)); }
  const cuello = (S.cuello || NUCLEO).map(p => new T.Vector3(p[0], p[1] - dy, p[2])), paso = (S.m - 1) / (NB - 1), hu = [];
  for (let b = 0; b < NB; b++) { const f = b * paso, i = Math.min(S.m - 2, Math.floor(f)); hu.push(C[i].clone().lerp(C[i + 1], f - i)); }
  const N = P.count, si = new Uint8Array(N * 4), sw = new Float32Array(N * 4), nT = S.m * S.n;
  /* después del tubo vienen las dos tapas; la aleta de la cola (si hay) está pegada a la punta, lejos del cuello */
  const punta = hu[0];
  for (let i = 0; i < N; i++) {
    let a, b, w; v.fromBufferAttribute(P, i);
    if (i < nT) { const f = Math.floor(i / S.n) / paso; a = Math.min(NB - 2, Math.floor(f)); b = a + 1; w = f - a; }
    else if (S.cuello && Math.hypot(v.x, v.z) > 0.7 && v.y < punta.y + 0.4) { a = b = 0; w = 0; }
    else { let me = 1e9; a = b = NB; w = 0; for (let q = 0; q < cuello.length - 1; q++) { const s = v1.copy(cuello[q + 1]).sub(cuello[q]), t = lim(v2.copy(v).sub(cuello[q]).dot(s) / s.lengthSq()), d = v2.copy(cuello[q]).addScaledVector(s, t).distanceToSquared(v); if (d < me) { me = d; a = NB + q; b = a + 1; w = t; } } }
    si[i * 4] = a; si[i * 4 + 1] = b; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
  }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  /* reposo: ángulo, radio y altura de cada hueso del rollo, con el ángulo seguido */
  let ant = 0; const re = hu.map((p, i) => { let a = Math.atan2(p.x, p.z); if (i) { while (a - ant > Math.PI) a -= 2 * Math.PI; while (a - ant < -Math.PI) a += 2 * Math.PI; } ant = a; return [a, Math.hypot(p.x, p.z), p.y]; });
  const inv = [], qr = []; const tan = (L, i, o) => o.copy(L[Math.min(L.length - 1, i + 1)]).sub(L[Math.max(0, i - 1)]).normalize();
  hu.forEach((p, i) => { const q = marco(tan(hu, i, v4), new T.Quaternion()); qr.push(q); inv.push(new T.Matrix4().compose(p, q, new T.Vector3(1, 1, 1)).invert()); });
  cuello.forEach(p => inv.push(new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  return { S, g, re, inv, cuello, dir: Math.sign(re[NB - 1][0] - re[0][0]), R: re[0][1], piso: -dy };
}
export function crearSerpiente(D, mat, sombra) {
  const m = new T.SkinnedMesh(D.g, mat), B = D.inv.map(() => new T.Bone()); for (const b of B) m.add(b);
  m.bind(new T.Skeleton(B, D.inv), new T.Matrix4()); m.castShadow = sombra; m.boundingSphere = new T.Sphere(new T.Vector3(0, D.cuello[3].y, 0), D.R * 4.2); m.frustumCulled = true;
  const s = { D, m, B, est: 0, t0: undefined, giro: 0, lado: 1, P: D.re.map(() => new T.Vector3()) }; moverSerpiente(s, 0, 0, 0, 0); return s;
}
/* rumbo: hacia dónde mira, para que el cuerpo siga la curva cuando dobla */
export function moverSerpiente(s, t, anda, golpe, rumbo = 0) {
  const { D, P, B } = s, { S, re, dir, R, piso, cuello } = D, dt = lim(t - (s.t0 ?? t), 0, 0.1); s.t0 = t; const [gz, em] = pulso(golpe);
  s.est += ((S.largo ? anda : 0) - s.est) * (1 - Math.exp(-dt * 7)); const es = su(0, 1, s.est);
  let dg = (rumbo - s.giro) % 6.2832; if (dg > 3.1416) dg -= 6.2832; if (dg < -3.1416) dg += 6.2832; s.giro = rumbo - dg * Math.exp(-dt * 5); dg = lim(dg, -1.6, 1.6);
  const lento = S.largo ? 1 : 0.6, fin = NB - 1, yb = mez(cuello[0].y, piso + R * 0.36, es * 0.8);
  for (let i = 0; i < NB; i++) {
    const u = 1 - i / fin, cola = su(0.62, 1, u), [a0, r0, y0] = re[i], p = P[i]; /* u: 0 en el cuello, 1 en la punta */
    /* rollo: resbala sobre sí mismo, con ondas que lo recorren, y la cola en alto meciéndose */
    const a = a0 + dir * u * 0.95 + Math.sin(t * 1.5 * lento - u * 2.6) * 0.34 * u + Math.sin(t * 2.7 * lento - u * 5) * 0.28 * cola + dir * gz * 0.7 * cola - dir * em * 2.5 * su(0.2, 1, u);
    const r = r0 * (1 + 0.075 * Math.sin(u * 15 - t * 3.2 * lento)) + R * cola * (0.28 + em * 1.0 - gz * 0.15);
    p.set(Math.sin(a) * r, y0 + S.cola * Math.pow(cola, 1.6) * (0.62 + 0.13 * Math.sin(t * 2.1 * lento) + gz * 0.5 - em * 0.25), Math.cos(a) * r);
    if (es > 0.001) { /* estirada: culebrea detrás de la cabeza */
      const am = S.onda * su(0, 0.16, u) * (1 - 0.35 * u), x = Math.sin(u * 13 - t * 11) * am + em * dir * -1.5 * cola, z = -0.22 - u * S.largo + em * 1.1 * cola, k = -dg * u * 1.1, c = Math.cos(k), q = Math.sin(k);
      v1.set(x * c + z * q, mez(yb, piso + 0.05 + (y0 - piso) * 0.22 + 0.12 * (1 - u), su(0, 0.12, u)) + (em * 0.7 + gz * 0.4) * cola + 0.12 * cola, z * c - x * q); p.lerp(v1, es);
    }
  }
  for (let i = 0; i < NB; i++) { v4.copy(P[Math.min(fin, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); B[i].position.copy(P[i]); marco(v4, B[i].quaternion); }
  /* cuello y cabeza: se mecen, se inclinan al avanzar, se echan atrás y muerden */
  const n = cuello.length, v = v4.copy(cuello[0]); v.y = yb; v.z = mez(cuello[0].z, -0.24, es); v.x = mez(cuello[0].x, 0, es); let rx = 0, ry = 0, rz = 0;
  for (let i = 0; i < n; i++) { const b = B[NB + i], f = i / (n - 1), cab = i >= n - 2 ? 1 : 0;
    if (i) { v1.copy(cuello[i]).sub(cuello[i - 1]).applyQuaternion(q1.setFromEuler(eu.set(rx, ry, rz))); v.add(v1); }
    b.position.copy(v); const o = f * 2.4;
    rx = (0.2 * es * (1 - f * 0.4) - gz * 0.5 * (0.4 + f) + em * (0.95 - 0.25 * f)) + 0.07 * Math.sin(t * 1.9 * lento - o); rz = (0.13 * Math.sin(t * 1.5 * lento - o) + es * 0.16 * Math.sin(t * 11 - o * 0.8)) * (0.4 + f); ry = 0.12 * Math.sin(t * 1.1 * lento - o) * f;
    if (cab) { rx = rx * 0.35; rz *= -0.4; ry *= 0.4; }
    b.quaternion.setFromEuler(eu.set(rx, ry, rz)); }
}

/* ---------- Telas, pelo, plumas y colas cortas ---------- */
/* cada regla devuelve [vaivén de lado, vaivén de alto, cuánto se va hacia atrás al andar, coletazo] para un punto */
const falda = (cin, bas) => (x, y, z) => { const w = Math.pow(lim((cin - y) / (cin - bas)), 1.4) * su(bas - 0.14, bas - 0.02, y) * su(0.08, 0.3, Math.hypot(x, z)); return [0.06 * w, 0.018 * w, 0.15 * w, 0.05 * w]; };
const pelo = (sup, inf, fondo, k = 1) => (x, y, z) => { const w = su(-fondo, -fondo - 0.2, z) * su(sup, sup - 0.5, y) * su(inf - 0.1, inf, y) * k; return [0.06 * w, 0.01 * w, 0.12 * w, 0.06 * w]; };
const suma = (...f) => (x, y, z) => f.map(q => q(x, y, z)).reduce((a, b) => a.map((v, i) => v + b[i]));
/* poncho, manto o capa que flamea (figuras realistas) */
const capa = (x, y, z) => { const w = su(-0.24, -0.3, z) * su(1.7, 0.85, y); return [0.07 * w, 0.02 * w, 0.26 * w, 0.1 * w]; };
const REGLAS = {
  janequeo: suma(falda(1.32, 0.56), capa), huillac: suma(falda(1.35, 0.25), capa), candelaria: falda(1.35, 0.33), ananuca: suma(falda(1.3, 0.25), pelo(1.9, 1.35, 0.17)), pincoya: suma(falda(1.3, 0.25), pelo(1.9, 1.25, 0.17, 1.2)),
  lautaro: capa, caupolican: capa, rodriguez: capa,
  alicanto: (x, y, z) => { const w = su(-0.35, -0.8, z) * su(0.64, 0.42, y); /* solo la cola: las alas plegadas no ondulan */ return [0.13 * w, 0.09 * w, 0.05 * w, 0.2 * w]; },
  guirivilo: (x, y, z) => { const w = su(-0.85, -2.9, z); return [0.42 * w, 0.1 * w, 0, 0.7 * w]; }, anchimallen: suma(falda(1.05, 0.2)),
  millalobo: (x, y, z) => { const w = su(-0.12, -0.8, z) * su(0.75, 0.45, y); return [0.2 * w, 0.24 * w, 0.06 * w, 0.42 * w]; },
  caballito: (x, y, z) => { const w = su(0.9, 0.15, y) * su(0.4, 0.2, Math.abs(x)); return [0.2 * w, 0, 0.1 * w, 0]; },
  cuero: (x, y, z) => { const ala = su(0.35, 1.9, Math.abs(x)), co = su(-1.1, -2.9, z); return [0.5 * co, 0.34 * ala + 0.12 * co, 0, 0.9 * co]; },
};
export function prepararTela(k, g, mat) {
  const f = REGLAS[k]; if (!f || g.attributes.tela) return; const P = g.attributes.position, A = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) A.set(f(P.getX(i), P.getY(i), P.getZ(i)), i * 4);
  g.setAttribute('tela', new T.BufferAttribute(A, 4)); mat.userData.uTela = { value: new T.Vector4() };
}
/* se llama al armar el material (matPint) */
export function telaGLSL(m, s) {
  if (!m.userData.uTela) return; s.uniforms.uTela = m.userData.uTela;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tela;uniform vec4 uTela;').replace('#include <begin_vertex>', `#include <begin_vertex>
{float tv=uTela.x*(2.6+2.*uTela.w);
#ifdef USE_INSTANCING
tv+=instanceMatrix[3].x*2.+instanceMatrix[3].z;
#endif
float fz=position.y*3.4-position.z*2.6+abs(position.x)*1.6,oa=sin(tv+fz),ob=sin(tv*1.3+fz+atan(position.x,position.z+.001)*2.);
transformed+=vec3(tela.x*oa*(1.+.5*uTela.y)+tela.w*uTela.z,tela.y*ob*(1.+.4*uTela.y)+abs(tela.w*uTela.z)*.35,-tela.z*uTela.y*(1.+.35*ob)+tela.x*.35*ob);}`);
}
export function moverTela(m, t, anda, golpe, rapido = 0) { const u = m.userData.uTela; if (!u) return; const [gz, em] = pulso(golpe); u.value.set(t, anda, em * 1.2 - gz, rapido); }
