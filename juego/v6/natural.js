/* Aspecto natural del mapa: texturas de pasto, tierra, arena, nieve, roca, corteza, muro, adobe y tablas; piedras partidas y follaje de hojas.
   Las imágenes de v6/tex/ las hacen horno/texturas.py y horno/hojas.py. */
window.cargarTexturas = async function (T) {
  const CAPAS = 9, N = 512, img = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
  const px = i => { const c = document.createElement('canvas'); c.width = N; c.height = N * CAPAS; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, N, N * CAPAS).data; };
  const datos = new Uint8Array(N * N * CAPAS * 4), media = []; let hojas;
  try {
    const [a, h, f] = await Promise.all(['capas.jpg', 'altura.jpg', 'hojas.webp'].map(n => img('v6/tex/' + n))), A = px(a), H = px(h); datos.set(A); for (let i = 3; i < datos.length; i += 4) datos[i] = H[i - 3];
    hojas = new T.Texture(f); hojas.needsUpdate = true;
  } catch (e) { console.warn('Sin texturas del mapa', e); datos.fill(150); hojas = new T.DataTexture(new Uint8Array([90, 110, 60, 255]), 1, 1); hojas.needsUpdate = true; }
  const lin = v => Math.pow(v / 255, 2.2); for (let k = 0; k < CAPAS; k++) { const m = [0, 0, 0]; let n = 0; for (let i = k * N * N * 4; i < (k + 1) * N * N * 4; i += 4 * 37) { for (let j = 0; j < 3; j++) m[j] += lin(datos[i + j]); n++; } media.push(new T.Vector3(m[0] / n, m[1] / n, m[2] / n)); }
  const capas = new T.DataArrayTexture(datos, N, N, CAPAS); capas.colorSpace = T.SRGBColorSpace; capas.wrapS = capas.wrapT = T.RepeatWrapping; capas.minFilter = T.LinearMipmapLinearFilter; capas.magFilter = T.LinearFilter; capas.generateMipmaps = true; capas.anisotropy = 4; capas.needsUpdate = true;
  hojas.colorSpace = T.SRGBColorSpace; hojas.generateMipmaps = true; hojas.minFilter = T.LinearMipmapLinearFilter; hojas.anisotropy = 4;
  return { capas, hojas, media };
};
window.crearNatural = function (T, TEX) {
  const D = window.DATOS, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, UN = { capas: { value: TEX.capas }, media: { value: TEX.media }, tv: { value: 0 } };
  /* qué material lleva cada pieza (número de capa más uno); 'tabla' usa las medidas de la propia pieza y 'lava' es roca sin musgo */
  const CAPA = { liso: 0, pasto: 1, tierra: 2, arena: 3, nieve: 4, piedra: 5, corteza: 6, muro: 7, adobe: 8, tablas: 9, tabla: 9, lava: 10 };
  const ESC = { pasto: 0.4, tierra: 0.4, arena: 0.3, nieve: 0.3, muro: 0.5, adobe: 0.34, tablas: 0.55, tabla: 1, corteza: 0.8 };
  /* desierto y hielo de cada lugar, igual que en mapa.js */
  const ZONA = 'float ondZ(vec2 p){return sin(p.x*.31+p.y*.17)+sin(p.y*.37-p.x*.12+2.)+.5*sin(p.x*.83-p.y*.71);}\nvec2 zonaZ(vec2 p){return vec2(1.-smoothstep(56.,74.,length(p-vec2(-74.,74.))+ondZ(p)*2.2),1.-smoothstep(56.,74.,length(p-vec2(74.,-74.))+ondZ(-p)*2.2));}\n';
  const RELIEVE = h => `if(rel>.5){float hR=${h};vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float de=dot(sx,R1);vec3 gr=sign(de)*(dFdx(hR)*R1+dFdy(hR)*R2);normal=normalize(abs(de)*normal-gr);}`;
  /* piezas: color de la pieza por textura; la roca se proyecta por los tres lados y arriba junta musgo, arena o nieve */
  const PIEZA = { vc: 'attribute vec3 capa;varying vec3 vCap,vNw;varying vec2 vZo;' + ZONA, v: '\nvCap=capa;vec3 nq=normal;\n#ifdef USE_INSTANCING\nnq=mat3(instanceMatrix)*nq;\n#endif\nvNw=mat3(modelMatrix)*nq;vZo=zonaZ(vMu.xz);',
    fc: 'varying vec3 vCap,vNw;varying vec2 vZo;uniform highp sampler2DArray capas;uniform vec3 media[9];float hT;',
    c: `{float kp=floor(vCap.z+.5),ro=step(4.5,kp)*step(kp,5.5)+step(9.5,kp),hay=step(.5,kp)*step(max(vColor.r,max(vColor.g,vColor.b)),1.3),L=ro>.5?4.:max(0.,kp-1.);vec3 nW=normalize(vNw),w=pow(abs(nW),vec3(4.));w/=w.x+w.y+w.z;w=mix(vec3(1.,0.,0.),w,ro);vec3 q=vMu*.21;
vec4 t,m=vec4(0.);float Lm=vZo.x>.5?2.:vZo.y>.5?3.:0.;if(rel>.5){t=texture(capas,vec3(ro>.5?q.zy:vCap.xy,L))*w.x+texture(capas,vec3(q.xz,L))*w.y+texture(capas,vec3(q.xy+.37,L))*w.z;m=texture(capas,vec3(vMu.xz*.33,Lm));}else{t=texture(capas,vec3(ro<.5?vCap.xy:w.x>.5?q.zy:w.y>.5?q.xz:q.xy,L));m.rgb=media[int(Lm)];}hT=t.a*hay;
float mus=ro*step(kp,5.5)*smoothstep(.5,.82,nW.y+(t.a-.5)*.7)*(.55+.45*max(vZo.x,vZo.y));
vec3 cT=vColor*mix(vec3(1.),t.rgb/media[int(L)],hay);diffuseColor.rgb=mix(cT,m.rgb*(Lm>2.5?.8:.85),mus*hay);}` };
  /* suelo: el dibujo da el color y dónde va cada cosa; las capas ponen el grano y el relieve.
     La pendiente (gS) se mide leyendo la altura al lado: con dFdx saldría en bloques de 2x2 puntos, que en el celular se ven como cuadrados. */
  const SUELO = { vc: 'varying vec2 vZo;' + ZONA, v: '\nvZo=zonaZ(vMu.xz);', fc: `varying vec2 vZo;uniform highp sampler2DArray capas;uniform vec3 media[9];vec2 gS=vec2(0.);
vec2 enCapa(vec2 p,float L,float b){return L<.5?(b>.5?mat2(.8,.6,-.6,.8)*p*.19+.4:p*.34):p*(L<1.5?.3:L<2.5?.21:.17);}
vec2 pendiente(vec2 p,float L,float b){float e=.025,k=L<.5?(b>.5?.19:.34):L<1.5?.3:L<2.5?.21:.17;vec2 X=dFdx(vMu.xz)*k,Y=dFdy(vMu.xz)*k;float o=textureGrad(capas,vec3(enCapa(p,L,b),L),X,Y).a;return vec2(textureGrad(capas,vec3(enCapa(p+vec2(e,0.),L,b),L),X,Y).a-o,textureGrad(capas,vec3(enCapa(p+vec2(0.,e),L,b),L),X,Y).a-o)/e*(L<.5?1.3:L<1.5?1.:L<2.5?.8:.7);}`,
    c: `{vec3 s=sqrt(diffuseColor.rgb);float gr=smoothstep(.004,.05,s.g-max(s.r,s.b)),az=smoothstep(.0,.05,s.b-s.r),lu=dot(s,vec3(.33)),ni=max(az*smoothstep(.55,.68,lu),vZo.y*(1.-gr)*smoothstep(.5,.62,lu)*.75),ag=az*(1.-smoothstep(.55,.68,lu)),osc=1.-smoothstep(.16,.26,lu),ar=vZo.x*(1.-gr)*(1.-az),ti=max(0.,1.-gr-ar-ni-ag);vec2 p=vMu.xz;
float sec=1.-max(ag,osc);vec3 d;if(rel>.5){vec4 P=texture(capas,vec3(p*.34,0.)),P2=P,E=texture(capas,vec3(p*.3,1.)),A=texture(capas,vec3(p*.21,2.)),I=texture(capas,vec3(p*.17,3.));
P2=texture(capas,vec3(mat2(.8,.6,-.6,.8)*p*.19+.4,0.));float mz=texture2D(relTx,p*.031).r;P=mix(P,P2,smoothstep(.44,.56,mz));vec4 w=vec4(gr*(.25+P.a),ti*(.25+E.a*.9),ar*(.3+A.a),ni*(.3+I.a));w=pow(w,vec4(2.2));w/=max(.0001,w.x+w.y+w.z+w.w);
d=mix(vec3(1.),P.rgb/media[0],.8)*w.x+E.rgb/media[1]*w.y+A.rgb/media[2]*w.z+I.rgb/media[3]*w.w;float mx=max(max(w.x,w.y),max(w.z,w.w));gS=pendiente(p,w.x>=mx?0.:w.y>=mx?1.:w.z>=mx?2.:3.,step(.5,mz))*sec*mx;}else{float L=gr>.5?0.:ar>.5?2.:ni>.5?3.:1.;d=mix(vec3(1.),texture(capas,vec3(p*.3,L)).rgb/media[int(L)],.8);}diffuseColor.rgb*=mix(vec3(1.),d,sec)*(.72+.56*texture2D(relTx,p*.012+.2).r);float lz=dot(diffuseColor.rgb,vec3(.3,.55,.15))*sec;diffuseColor.rgb=mix(diffuseColor.rgb,lz*vec3(1.62,.86,.44),vZo.x*.7*sec);}` };
  const RELIEVE_SUELO = 'if(rel>.5)normal=normalize(normal-mat3(viewMatrix)*vec3(gS.x,0.,gS.y)*.075);';
  /* hojas: se recortan por la transparencia, se mecen con el viento y toman la luz de toda la copa */
  const HOJA = { vc: 'uniform float tv;', antes: '\n{vec4 wv=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwv=instanceMatrix*wv;\n#endif\nwv=modelMatrix*wv;float fv=min(1.,max(0.,position.y)*.22);transformed.xz+=vec2(sin(tv*1.7+wv.x*.6+wv.z*.35),cos(tv*1.3+wv.z*.7))*.09*fv;}', v: '', fc: '',
    c: 'vec4 tH=texture2D(map,vMapUv);float aH=(tH.a-.42)/max(fwidth(tH.a),.0001)+.5;if(aH<.5)discard;diffuseColor.rgb*=tH.rgb;' };
  /* ---------- Piedras partidas ---------- */
  const alisar = (g, cu = 0.55) => { const p = g.attributes.position, m = new Map(), k = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; g.computeVertexNormals(); const n = g.attributes.normal, F = n.array.slice(); for (let i = 0; i < p.count; i++) { const q = k(i), a = m.get(q) || m.set(q, [0, 0, 0]).get(q); for (let j = 0; j < 3; j++) a[j] += F[i * 3 + j]; } for (let i = 0; i < p.count; i++) { const a = m.get(k(i)), l = Math.hypot(...a) || 1, v = V(...[0, 1, 2].map(j => a[j] / l * cu + F[i * 3 + j] * (1 - cu))).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
  const PIEDRAS = [3, 3, 2, 2, 2, 1, 1].map((det, e) => { const r = D.azar(40 + e), g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, C = []; for (let i = 0; i < 11; i++) { const h = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - h * h); C.push([V(Math.cos(a) * q, h, Math.sin(a) * q), 0.62 + r() * 0.26]); }
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(); let R = 1.02; for (const [n, d] of C) { const c = v.dot(n); if (c > 0.01) R = Math.min(R, d / c); } R *= 1 + 0.045 * Math.sin(v.x * 9 + e) * Math.sin(v.y * 8 + v.z * 7); p.setXYZ(i, v.x * R, v.y * R, v.z * R); } return alisar(g); });
  /* ---------- Follaje: láminas del cuadro de hojas (casillas de 256) ---------- */
  const CAS = { ramo: [0, 0], ramo2: [1, 0], arau: [2, 0, 2], helecho: [0, 1], nalca: [1, 1], cipres: [2, 1], cipresN: [3, 1], pasto: [0, 2], alto: [1, 2], junco: [2, 2], seco: [3, 2], flores: [0, 3], mata: [1, 3] };
  class Follaje { constructor() { this.P = []; this.N = []; this.C = []; this.U = []; }
    /* lámina: base o, hacia arriba up, ancho la; cen = centro de la copa para la luz; caer = cuánto baja la punta; echada = el dibujo va a lo largo de la rama */
    l(cas, o, up, la, col, cen = null, caer = 0, echada = false) { const [cx, cy, cw = 1] = CAS[cas], u0 = cx / 4 + 0.002, u1 = (cx + cw) / 4 - 0.002, v0 = 1 - (cy + 1) / 4 + 0.002, v1 = 1 - cy / 4 - 0.002, n = caer ? 2 : 1, f = [], nn = up.clone().cross(la).normalize(); if (nn.y < 0) nn.negate();
      for (let i = 0; i <= n; i++) for (const s of [-0.5, 0.5]) { const t = i / n, p = o.clone().addScaledVector(up, t).addScaledVector(la, s); p.y -= caer * t * t; f.push([p, echada ? [u0 + (u1 - u0) * t, v0 + (v1 - v0) * (s + 0.5)] : [u0 + (u1 - u0) * (s + 0.5), v0 + (v1 - v0) * t], t]); }
      for (let i = 0; i < n; i++) for (const j of [0, 1, 2, 1, 3, 2]) { const [p, uv, t] = f[i * 2 + j], m = cen ? p.clone().sub(cen).normalize().multiplyScalar(1.1).add(V(0, 0.35, 0)).addScaledVector(nn, 0.25).normalize() : nn, k = cen ? 1 : 0.5 + 0.5 * t; this.P.push(p.x, p.y, p.z); this.N.push(m.x, m.y, m.z); this.U.push(...uv); this.C.push(col[0] * k, col[1] * k, col[2] * k); } return this; }
    geo() { const g = new T.BufferGeometry(); for (const [n, a, k] of [['position', this.P, 3], ['normal', this.N, 3], ['color', this.C, 3], ['uv', this.U, 2]]) g.setAttribute(n, new T.Float32BufferAttribute(a, k)); return g; } }
  const tono = (r, a = 0.85, b = 1.2, cal = 0.12) => { const v = a + r() * (b - a), c = (r() - 0.5) * cal * 2; return [v * (1 + c), v, v * (1 - c)]; };
  return { UN, CAPA, ESC, PIEZA, SUELO, HOJA, RELIEVE, RELIEVE_SUELO, PIEDRAS, Follaje, tono, alisar, hojas: TEX.hojas };
};
