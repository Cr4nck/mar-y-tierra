/* Revisa que cada figura traiga los mismos datos para todos sus puntos. Si a una le faltan, los celulares no la dibujan aunque en el computador se vea bien.
   Uso: node pruebas/figuras.js */
const fs = require('fs'), dir = __dirname + '/../v6/fig/', BYTES = { p: 6, n: 3, t: 4, t1: 4, t2: 4, mz: 1, wi: 4, ww: 4 };
let malas = 0, total = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const J = JSON.parse(fs.readFileSync(dir + f)), piezas = J.cuerpo ? { cuerpo: J.cuerpo, arma: J.arma } : { ...J.partes };
  for (const [nombre, q] of Object.entries(piezas)) {
    if (!q) continue; total++;
    const n = Buffer.from(q.p, 'base64').length / 6, i = Buffer.from(q.i, 'base64'), fallas = [];
    /* en las criaturas, «t» es el tipo de pieza y no la pintura */
    for (const a in BYTES) if (q[a] !== undefined && !(a === 't' && q.t2)) { const m = Buffer.from(q[a], 'base64').length / BYTES[a]; if (m !== n) fallas.push(`${a}: ${m} de ${n}`); }
    for (let j = 0; j < i.length; j += 2) if (i.readUInt16LE(j) >= n) { fallas.push('usa puntos que no existen'); break; }
    if (fallas.length) { malas++; console.log(f, nombre, fallas.join(', ')); }
  }
}
console.log(`${total} piezas revisadas, ${malas} con fallas`); process.exit(malas ? 1 : 0);
