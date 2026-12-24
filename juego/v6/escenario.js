/* Escenario para elegir personaje: de noche, con un gran disco de luz (sol del desierto a un lado, mar al otro) detrás de quien juega. */
window.crearEscenario = function (T) {
  const TAU = Math.PI * 2, lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const TI = '#ff9a3c', MA = '#38c6ea';
  /* fondo: cielo oscuro, cordillera con un volcán a la izquierda e hielos a la derecha */
  const fondo = lienzo(1024, 512, (g, w, h) => {
    let q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#2b1420'); q.addColorStop(0.5, '#0c1c33'); q.addColorStop(1, '#07303f'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#040a14d0'); q.addColorStop(0.55, '#040a1400'); q.addColorStop(1, '#040a14f0'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,240,210,${0.15 + r() * 0.55})`; const d = r() < 0.1 ? 2.4 : 1.2; g.fillRect(r() * w, r() * h * 0.5, d, d); }
    q = g.createRadialGradient(150, 235, 0, 150, 235, 150); q.addColorStop(0, '#ff6a2a90'); q.addColorStop(1, '#ff6a2a00'); g.fillStyle = q; g.fillRect(0, 60, 320, 330);
    for (const [b, a, c0, c1] of [[300, 74, '#35202c', '#0f3a4c'], [345, 52, '#1e1520', '#0a2533']]) { const c = g.createLinearGradient(0, 0, w, 0); c.addColorStop(0, c0); c.addColorStop(1, c1); g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 32) g.lineTo(x, b - a * (0.25 + r() * 0.75)); g.lineTo(w, h); g.fill(); }
    g.fillStyle = '#2a1620'; g.beginPath(); g.moveTo(20, 345); g.lineTo(128, 232); g.lineTo(172, 232); g.lineTo(285, 345); g.fill(); g.fillStyle = '#ff8a3a'; g.beginPath(); g.moveTo(128, 232); g.lineTo(172, 232); g.lineTo(160, 246); g.lineTo(156, 284); g.lineTo(149, 250); g.lineTo(140, 266); g.fill();
  });
  /* anillos: mitad fuego, mitad mar, con rombos y peldaños como los de los tejidos */
  const mitades = (g, n) => { const q = g.createLinearGradient(n * 0.18, 0, n * 0.82, 0); q.addColorStop(0, TI); q.addColorStop(0.46, '#ffe2a8'); q.addColorStop(0.54, '#d8fbff'); q.addColorStop(1, MA); return q; };
  const anillo = f => lienzo(1024, 1024, (g, n) => { g.translate(n / 2, n / 2); const c = mitades(g, n); g.translate(-n / 2, -n / 2); g.strokeStyle = g.fillStyle = mitades(g, n); g.translate(n / 2, n / 2); f(g, n / 2); });
  const aro = (g, r, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.globalAlpha = 1; };
  const fijo = anillo((g, R) => { g.globalAlpha = 0.13; g.beginPath(); g.arc(0, 0, R * 0.7, 0, TAU); g.fill(); aro(g, R * 0.7, 9); aro(g, R * 0.74, 3, 0.8); aro(g, R * 0.95, 14); aro(g, R * 0.985, 3, 0.7); aro(g, R * 0.42, 3, 0.35); });
  /* el color va por separado para que el dibujo gire y las mitades no */
  const motivo = lienzo(1024, 1024, (g, n) => { g.translate(n / 2, n / 2); g.fillStyle = '#fff'; const R = n / 2 * 0.845; for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * TAU); g.translate(0, -R); if (i % 2) { g.beginPath(); g.moveTo(0, -36); g.lineTo(28, 0); g.lineTo(0, 36); g.lineTo(-28, 0); g.closePath(); g.moveTo(0, -16); g.lineTo(-12, 0); g.lineTo(0, 16); g.lineTo(12, 0); g.closePath(); g.fill(); } else for (const [w, y] of [[46, 22], [30, 6], [14, -10]]) g.fillRect(-w / 2, y - 7, w, 12); g.restore(); } });
  const luz = (map, o = 1) => new T.MeshBasicMaterial({ map, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  const g = new T.Group(), plano = new T.PlaneGeometry(1, 1), D = 5.1, disco = new T.Mesh(plano, luz(fijo)); disco.scale.setScalar(D); disco.position.set(0, 1.75, -2.6); g.add(disco);
  const mGiro = luz(motivo, 0.9); mGiro.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLado;').replace('#include <project_vertex>', '#include <project_vertex>\nvLado=(modelMatrix*vec4(transformed,1.)).x;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLado;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.,.42,.1),vec3(.1,.62,.85),smoothstep(-.7,.7,vLado));'); };
  const giro = new T.Mesh(plano, mGiro); giro.scale.setScalar(D); giro.position.set(0, 1.75, -2.58); g.add(giro);
  /* piso oscuro con el mismo disco, y un aro bajo cada compañero */
  const suelo = lienzo(512, 512, (c, n) => { const q = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, '#2a3d55'); q.addColorStop(0.35, '#13233a'); q.addColorStop(1, '#060e1a00'); c.fillStyle = q; c.fillRect(0, 0, n, n); });
  const piso = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshLambertMaterial({ map: suelo, transparent: true })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; g.add(piso);
  const mBase = mGiro.clone(); mBase.onBeforeCompile = mGiro.onBeforeCompile; mBase.opacity = 0.35; const base = new T.Mesh(plano, mBase); base.rotation.x = -Math.PI / 2; base.scale.setScalar(6.4); base.position.set(0, 0.02, 0.2); g.add(base);
  /* chispas y gotas que suben */
  const N = 70, P = new Float32Array(N * 3), C = new Float32Array(N * 3), S = []; for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 13; S.push([x, Math.random() * 5, -3.5 + Math.random() * 4, 0.15 + Math.random() * 0.4]); C.set(x < 0 ? [2.2, 0.9, 0.25] : [0.3, 1.3, 1.8], i * 3); }
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(P, 3)); gp.setAttribute('color', new T.BufferAttribute(C, 3)); const chispas = new T.Points(gp, new T.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false })); chispas.frustumCulled = false; g.add(chispas);
  return { g, fondo, paso(t) { giro.rotation.z = -t * 0.07; base.rotation.z = t * 0.05; disco.material.opacity = 0.85 + 0.12 * Math.sin(t * 1.3); for (let i = 0; i < N; i++) { const [x, y, z, v] = S[i]; P[i * 3] = x + Math.sin(t * 0.6 + i) * 0.25; P[i * 3 + 1] = (y + t * v) % 5; P[i * 3 + 2] = z; } gp.attributes.position.needsUpdate = true; } };
};
