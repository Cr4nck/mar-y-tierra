/* Destello del Alicanto con Effekseer. Si algo falla, el poder se dibuja como antes (evento 'zona' en juego.js).
   Para volver al efecto anterior basta poner activo: false aquí abajo.
   Efectos hechos por nosotros (efk/efectos.js); Effekseer es de Effekseer Project, licencia MIT (efk/LICENCIA-EFFEKSEER.txt). */
window.crearOro = function () {
  const O = { activo: true, listo: false, falla: '', kb: 0, ms: 0 };
  let motor = null, ctx = null, gl = null, ef = {}, queda = 0;
  /* el motor pesa 1,6 MB y se baja una sola vez */
  const bajar = () => motor ||= new Promise((si, no) => { const s = document.createElement('script'); s.src = 'efk/effekseer.min.js'; s.onerror = () => no(new Error('no bajó')); s.onload = () => effekseer.initRuntime('efk/effekseer.wasm', si, () => no(new Error('no partió'))); setTimeout(() => no(new Error('no partió')), 20000); document.head.append(s); });
  const cargar = n => new Promise((si, no) => { const e = ctx.loadEffect(Uint8Array.from(atob(EFECTOS_ORO[n]), c => c.charCodeAt(0)).buffer, 1, () => setTimeout(() => si(e)), (m, r) => no(new Error(`${m} ${r}`)), r => 'efk/' + r.split('/').pop().replace('undefined', '')); });
  /* se llama al empezar y cada vez que cambia el lienzo o vuelve la imagen */
  O.preparar = async R => {
    const g = R.getContext(); if (!O.activo || (O.listo && gl === g)) return; O.listo = false; queda = 0;
    try {
      const t = performance.now(); await bajar(); if (g.isContextLost()) return;
      /* lo del lienzo perdido ya no existe en la placa: no hay nada que soltar */
      ctx = effekseer.createContext(); gl = g; ctx.init(g, { instanceMaxCount: 600, squareMaxCount: 1200 }); ctx.setRestorationOfStatesFlag(false);
      const [a, b] = await Promise.all(['carga', 'destello'].map(cargar)); if (gl !== g) return; ef = { carga: a, destello: b };
      R.resetState(); O.ms = Math.round(performance.now() - t); O.falla = ''; O.listo = true;
    } catch (e) { O.falla = e.message || 'error'; console.warn('Effekseer', e); try { R.resetState(); } catch { } }
  };
  O.apagar = () => { O.listo = false; queda = 0; };
  O.usa = () => O.activo && O.listo;
  O.tocar = (n, x, z) => { ctx.play(ef[n], x, 0, z); queda = Math.max(queda, n === 'carga' ? 0.8 : 1.3); };
  O.limpiar = () => { if (ctx && O.listo) ctx.stopAll(); queda = 0; };
  O.avanzar = dt => { if (dt > 0 && queda > 0 && O.listo) { queda -= dt; ctx.update(dt * 60); } };
  /* sin efectos en pantalla no se llama al motor: cuesta cero */
  O.dibujar = (R, cam) => { if (queda <= 0 || !O.listo || R.getContext() !== gl) return; try { ctx.setProjectionMatrix(cam.projectionMatrix.elements); ctx.setCameraMatrix(cam.matrixWorldInverse.elements); ctx.draw(); } catch (e) { O.falla = e.message; O.listo = false; console.warn('Effekseer', e); } R.resetState(); };
  return O;
};
