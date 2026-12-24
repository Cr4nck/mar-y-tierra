/* Personajes de estilo liso. Se arma con liso/armar.sh: no editar liso.js a mano. */
window.crearLiso = async function (THREE, { GLTFLoader, SkeletonUtils, MeshoptDecoder, renderer, scene, camera, LOW, CO }) {
const $=i=>document.getElementById(i),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(()=>{let s=1234567;return()=>(s=(s*16807)%2147483647)/2147483647;})();
const hash=(x,y)=>{let h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h);};
const glowMat=c=>new THREE.MeshBasicMaterial({color:c});
/* ===== Patria Vieja: c_chars.js ===== */

/* ---------- Personajes 3D (modelos animados de uso libre, recoloreados) ---------- */
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const MODELS={};let CLIPS={};
const GRAD=(()=>{const d=new Uint8Array([70,150,215,255]);const t=new THREE.DataTexture(d,4,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t;})();
function toon(map){const m=new THREE.MeshToonMaterial({map,gradientMap:GRAD});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 vdir=normalize(vViewPosition);float rim=pow(1.0-clamp(dot(normal,vdir),0.,1.),3.0);
    outgoingLight+=rim*vec3(1.,.93,.8)*.32;
    #include <opaque_fragment>`);};return m;}
const OUTLINE=new THREE.MeshBasicMaterial({color:0x24181a,side:THREE.BackSide});
OUTLINE.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  #ifdef USE_SKINNING
  vec3 oN=objectNormal;
  #else
  vec3 oN=normal;
  #endif
  vec3 nv=normalize(normalMatrix*oN);float dz=clamp(-mvPosition.z*.0018,0.,.05);mvPosition.xyz+=nv*(0.022+dz);mvPosition.z-=.015;gl_Position=projectionMatrix*mvPosition;`);};
const TEXC={},MATC={};
function rgb2hsl(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6;}return[h,s,l];}
function recolor(model,rules,tinte){const key=model+JSON.stringify(rules||[])+(tinte?JSON.stringify(tinte):'');if(MATC[key])return MATC[key];
  let base=null;MODELS[model].scene.traverse(o=>{if(o.isMesh&&o.material.map&&!base)base=o.material.map;});
  let tex=base;
  if(rules&&rules.length||tinte){rules=rules||[];const S=DETALLADOS.includes(model)?(LOW?512:1024):256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.drawImage(base.image,0,0,S,S);
    const id=g.getImageData(0,0,S,S),d=id.data,tc=new THREE.Color(),orig=tinte&&d.slice();
    const R=rules.map(r=>{tc.set(r.to);return{h0:r.h[0],h1:r.h[1],sMin:r.sMin??.18,hsl:tc.getHSL({}),l:r.l??.1,lMax:r.lMax??1,sMax:r.sMax??1,no:r.no,solo:r.solo}});
    for(let i=0;i<d.length;i+=4){const [h,s,l]=rgb2hsl(d[i]/255,d[i+1]/255,d[i+2]/255);
      for(const r of R){if(r.no||r.solo){const x=(i/4%S)/S,y=(i/4/S|0)/S;if(r.solo&&(y<r.solo[0]||y>r.solo[1]))continue;if(r.no&&x>r.no[0]&&y>r.no[1]&&x<r.no[2]&&y<r.no[3])continue;}if(s>=r.sMin&&s<=r.sMax&&h>=r.h0&&h<=r.h1&&l<=r.lMax){tc.setHSL(r.hsl.h,Math.min(1,r.hsl.s*(.6+s*.6)),clamp(r.hsl.l+(l-.42)*.85+r.l,0,1));d[i]=tc.r*255;d[i+1]=tc.g*255;d[i+2]=tc.b*255;break;}}}
    if(tinte){if(tinte.calvo)limpiarFrente(orig,S,model);tintar(orig,d,S,model,tinte);if(tinte.rostro)pintarRostro(d,S,model,tinte.rostro);}g.putImageData(id,0,0);tex=new THREE.CanvasTexture(c);tex.flipY=base.flipY;tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.LinearFilter;}
  return MATC[key]=toon(tex);}
const ROG=['Knife_Offhand','1H_Crossbow','2H_Crossbow','Knife','Throwable'];
const ACC={Knight:['1H_Sword_Offhand','Badge_Shield','Rectangle_Shield','Round_Shield','Spike_Shield','1H_Sword','2H_Sword','Knight_Helmet'],Barbarian:['1H_Axe_Offhand','Barbarian_Round_Shield','1H_Axe','2H_Axe','Mug','Barbarian_Hat'],Mage:['Spellbook','Spellbook_open','1H_Wand','2H_Staff','Mage_Hat'],Rogue:ROG,Rogue_Hooded:ROG};
const MHEIGHT={},ALTO_LISO=2.3;/* alto de una persona lisa con pelo, en medidas del modelo: igual para todos, lleven o no gorro */
function weaponFrom(model,node){const n=MODELS[model].scene.getObjectByName(node);const c=n.clone(true);c.traverse(o=>{if(o.isMesh){o.material=recolor(model);o.castShadow=true;}});c.visible=true;return c;}
function stickFrom(len=1.05,col=0x7a5232){const sw=weaponFrom('Knight','1H_Sword');const bb=new THREE.Box3().setFromObject(sw);const sz=bb.getSize(new THREE.Vector3());
  const g=new THREE.Group();g.position.copy(sw.position);g.quaternion.copy(sw.quaternion);g.scale.copy(sw.scale);
  let L=Math.max(sz.x,sz.y,sz.z);const ax=sz.x===L?'x':sz.y===L?'y':'z';const geo=new THREE.CylinderGeometry(L*.03,L*.045,L*len,7);
  if(ax==='x')geo.rotateZ(Math.PI/2);if(ax==='z')geo.rotateX(Math.PI/2);
  const mid=bb.getCenter(new THREE.Vector3());const m=new THREE.Mesh(geo,new THREE.MeshToonMaterial({color:col,gradientMap:GRAD}));
  sw.updateMatrix();const inv=new THREE.Matrix4().copy(sw.matrix).invert();m.position.copy(mid.applyMatrix4(inv));m.castShadow=true;g.add(m);return g;}
const ce_v=new THREE.Vector3(),aEspaldas=p=>{const e=camera.matrixWorld.elements;return ce_v.set(p.x-e[12],p.y+1-e[13],p.z-e[14]).dot(ce_v2.set(e[8],e[9],e[10]))>2;},ce_v2=new THREE.Vector3();
const masGrande=(o,k)=>{o.scale.multiplyScalar(k);o.position.multiplyScalar(k);return o;};
class Char{
  constructor(def){this.def=def;const src=MODELS[def.model].scene;const root=SkeletonUtils.clone(src);this.root=root;
    const mat=recolor(def.model,def.rules,def.tinte);const show=new Set(def.show||[]);
    root.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=true;o.frustumCulled=false;}});if(def.ropa&&!def.liso)vestir(root,def.ropa,def.model);if(def.peinado&&!def.liso)peinar(root,def);if(def.mito)armarMito(root,def,this);else if(def.liso)armarLiso(root,def);else if(def.rostro)ponerRostro(root,def);
    for(const n of ACC[def.model]){if(!show.has(n)){const o=root.getObjectByName(n);if(o)o.visible=false;}}
    if(def.noCape){root.traverse(o=>{if(/_Cape$/.test(o.name))o.visible=false;});}
    const hr=root.getObjectByName('handslotr'),hl=root.getObjectByName('handslotl');
    const aL=def.liso&&armaLisa(def.weapon);if(aL&&hr)hr.add(aL);else if(def.weapon==='sword'&&hr)hr.add(masGrande(weaponFrom('Knight','1H_Sword'),1.25));
    if(def.weapon==='stick'&&hr)hr.add(stickFrom());
    if(def.weapon==='lance'&&hr)hr.add(stickFrom(2.6,0xc9b27a));
    if(!aL&&def.weapon==='axe'&&hr)hr.add(masGrande(weaponFrom('Barbarian','1H_Axe'),1.55));
    if(!aL&&def.weapon==='halberd'&&hr)hr.add(weaponFrom('Barbarian','2H_Axe'));
    if(def.weapon==='crossbow'&&hr)hr.add(weaponFrom('Rogue','1H_Crossbow'));
    if(!aL&&def.weapon==='staff'&&hr)hr.add(weaponFrom('Mage','2H_Staff'));
    colgarArmas(this,def,root);
    if(def.shield&&hl)hl.add(def.liso&&armaLisa(def.shield)||weaponFrom('Knight',def.shield));if(def.liso||def.mito)root.traverse(o=>{if(o.isMesh)o.userData.sinBorde=true;});
    if(def.band){const head=root.getObjectByName('head');if(head){const t=new THREE.Mesh(new THREE.TorusGeometry(1,.12,6,24),new THREE.MeshToonMaterial({color:def.band,gradientMap:GRAD}));t.rotation.x=Math.PI/2;t.name='band';t.userData.fit=true;head.add(t);}}
    const outs=[];root.traverse(o=>{if(o.isMesh&&o.material!==OUTLINE&&!o.userData.sinBorde)outs.push(o);});
    this.meshes=outs;this.outs=[];this.som=[];root.traverse(o=>{if(o.isMesh&&o.material!==OUTLINE&&o.castShadow)this.som.push(o);});/* también las piezas sin borde dejan de dar sombra de lejos */
    /* lo que queda fuera de la pantalla no se dibuja; el cuerpo lleva una esfera holgada para que quepan los golpes y saltos */
    if(def.liso)for(const m of this.som){m.frustumCulled=true;if(m.isSkinnedMesh)m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.9);}for(const o of outs){let om;if(o.isSkinnedMesh){om=new THREE.SkinnedMesh(o.geometry,DETALLADOS.includes(def.model)?OUTLINE_FINO:OUTLINE);om.bind(o.skeleton,o.bindMatrix);om.bindMode=o.bindMode;}else om=new THREE.Mesh(o.geometry,o.userData.bordeFino||DETALLADOS.includes(def.model)?OUTLINE_FINO:OUTLINE);om.frustumCulled=false;om.castShadow=false;o.add(om);this.outs.push(om);}
    if(!MHEIGHT[def.model]&&!def.mito&&!def.liso){root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root,true);MHEIGHT[def.model]=b.max.y-b.min.y||2.5;}
    const sc=(def.h||1.75)/(def.mito?2.2:def.liso?ALTO_LISO:MHEIGHT[def.model]);root.scale.setScalar(sc);
    if(def.band){const head=root.getObjectByName('head');head.updateMatrixWorld(true);const ws=new THREE.Vector3();head.getWorldScale(ws);const t=head.getObjectByName('band');t.scale.setScalar(.3/(ws.x*sc));t.position.y=.36/(ws.y*sc);}
    this.g=new THREE.Group();this.g.add(root);scene.add(this.g);
    if(def.liso)prepararBrazos(this);this.mixer=new THREE.AnimationMixer(root);this.acts={};this.cur=null;this.curName='';this.lock=0;this.base=def.idle||'Idle';this.play(this.base);
    this.g.traverse(o=>{if(o.isMesh)o.userData.char=this;});
    this.pares=[];this.finas=[];this.salta=1;this.nT=0;this.dT=0;if(def.liso){prepararLigero(this);for(const m of this.finas)m.castShadow=false;this.som=this.som.filter(m=>!this.finas.includes(m));CON_SOMBRA.add(this);}
  }
  act(n){return this.acts[n]||(this.acts[n]=this.mixer.clipAction(POSES[n]?clipDe(this.def.model,'Idle').clone():clipDe(this.def.model,n)));}
  play(n,{once=false,fade=.15,speed=1,lock=0}={}){const a=this.act(n);if(this.cur===a&&!once)return;
    a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.timeScale=speed;a.setEffectiveWeight(1);a.play();
    if(this.cur&&this.cur!==a)this.cur.crossFadeTo(a,fade,false);this.cur=a;this.curName=n;
    if(this.hu&&POSES[n])this.pose={n,t:0,v:speed,w0:this.pw||0};
    if(once)this.lock=lock||((POSES[n]?.d||CLIPS[n]?.duration||1)/speed);}
  /* los que están lejos o a tu espalda mueven los huesos menos veces por segundo; el tiempo se acumula, así que van a la misma velocidad */
  update(dt){if(this.salta>1){this.dT+=dt;if(++this.nT%this.salta)return;dt=this.dT;}else dt+=this.dT;this.dT=0;
    if(this.lock>0){this.lock-=dt;}if(this.guard)soltarPose(this);if(this.rel)tensar(this);this.mixer.update(dt);if(this.br)moverBrazos(this,dt);if(this.hu)posar(this,dt);if(this.mito)this.mito.tick(dt);
    if(this.filo)this.filo.tick(dt,this.lock>0&&/Melee/.test(this.curName));}
  conEstela(col){const s=this.root.getObjectByName('handslotr');if(s&&!this.filo&&!this.hu)this.filo=new Estela(s,col);}
  set visible(v){this.g.visible=v;}
  lod(d){const sh=d<(LOW?22:38),ol=d<(LOW?35:60);if(sh!==this._sh){this._sh=sh;for(const m of this.som)m.castShadow=sh;}if(ol!==this._ol){this._ol=ol;for(const m of this.outs)m.visible=ol;}
    const lj=d>(this._lj?1:1.12)*(LOW?12:17);if(lj!==this._lj){this._lj=lj;for(const [m,a,b] of this.pares)m.geometry=lj?b:a;for(const m of this.finas)m.visible=!lj;}
    this.salta=d<(LOW?14:24)?1:(d<(LOW?30:50)?2:3)*(aEspaldas(this.g.position)?2:1);}
  dispose(){CON_SOMBRA.delete(this);this.g.removeFromParent();if(this.filo)this.filo.quitar();this.mixer.stopAllAction();}
}
/* Retratos para la barra del equipo */
function portraits(defs,cuerpo){const out={};try{const r=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setSize(cuerpo?220:128,cuerpo?280:128);r.setPixelRatio(1);r.toneMapping=THREE.ACESFilmicToneMapping;
  const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x8899aa,2.2));const dl=new THREE.DirectionalLight(0xfff2dd,2);dl.position.set(1,2,3);sc.add(dl);
  const cam=new THREE.PerspectiveCamera(30,cuerpo?220/280:1,.1,20);
  for(const [k,def] of Object.entries(defs)){if(def.liso){out[k]=fotoLisa(def.liso,'retrato');continue;}const c=new Char(def);scene.remove(c.g);sc.add(c.g);c.mixer.update(.5);c.g.updateMatrixWorld(true);
    const hd=c.root.getObjectByName('head');const p=new THREE.Vector3();hd.getWorldPosition(p);const lejos=def.ropa?2.5:1.25;/* con gorro se aleja para que se vea entero */p.y+=(def.h||1.75)*(def.ropa?.19:.1);cam.position.set(p.x+.2*lejos,p.y+.05,p.z+lejos);cam.lookAt(p);if(cuerpo){c.g.rotation.y=.3;cam.position.set(0,1.3,4.3);cam.lookAt(0,1.13,0);}
    r.render(sc,cam);out[k]=r.domElement.toDataURL();sc.remove(c.g);}
  r.dispose();r.forceContextLoss();}catch(e){console.warn(e);}return out;}
/* ===== Patria Vieja: c2_armas.js ===== */

/* =========================================================
   ARMAS QUE SE NOTAN: arco, boleadoras y honda en la mano, posturas de tiro, estelas y golpes
   Los modelos no traen animación de arco: la postura se arma encima del reposo, hueso por hueso.
   ========================================================= */
/* d: cuánto dura; rel: cuándo sale el tiro (segundos, con velocidad 1). e_game dispara en ese mismo instante. */
const POSES={
  Tiro_Arco:{d:.8,rel:.2},Tiro_Arco_Alto:{d:1.05,rel:.3,alto:1},Tiro_Arco_Fuerte:{d:1.05,rel:.65},
  Tiro_Giro:{d:.62,rel:.2,giro:1},Tiro_Giro_Largo:{d:1.05,rel:.45,giro:1},
};
const poseTiro=(c,n,sp=1)=>{c.play(n,{once:true,speed:sp});return POSES[n].rel/sp*1000;};
const tv_tm=new Map();const tinta=col=>{if(!tv_tm.has(col))tv_tm.set(col,new THREE.MeshToonMaterial({color:col,gradientMap:GRAD}));return tv_tm.get(col);};
const CUERDA=new THREE.MeshBasicMaterial({color:0xf4ead0});
const cordel=(r=.018)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,4),CUERDA);m.userData.sinBorde=true;return m;};
const tv_a=new THREE.Vector3(),tv_b=new THREE.Vector3(),tv_c=new THREE.Vector3(),tv_d=new THREE.Vector3(),tv_e=new THREE.Vector3(),tv_q=new THREE.Quaternion(),tv_q2=new THREE.Quaternion(),tv_q3=new THREE.Quaternion(),tv_UP=new THREE.Vector3(0,1,0);
function tender(m,a,b){m.position.copy(a).add(b).multiplyScalar(.5);tv_d.copy(b).sub(a);const l=tv_d.length()||.001;m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(tv_UP,tv_d.divideScalar(l));}

/* ---------- Modelos (medidas en unidades del modelo KayKit: una persona mide ~2,5) ---------- */
function flechaGeo(L=1.25,g=1){ // punta hacia +Z, cola en el origen
  const pt=(geo,col)=>{const c=new THREE.Color(col),n=geo.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);geo.setAttribute('color',new THREE.BufferAttribute(a,3));return geo.index?geo.toNonIndexed():geo;};
  const P=[pt(new THREE.CylinderGeometry(.026*g,.026*g,L,5).rotateX(Math.PI/2).translate(0,0,L/2),0xc89a5a),pt(new THREE.ConeGeometry(.075*g,.24*g,4).rotateX(Math.PI/2).translate(0,0,L+.08*g),0xe8eef4)];
  for(let i=0;i<3;i++)P.push(pt(new THREE.BoxGeometry(.012*g,.13*g,.3*g).translate(0,.08*g,.17*g).rotateZ(i*2.094),i?0xfff4e0:0xe2483a));
  const pos=[],nor=[],col=[];for(const q of P){pos.push(...q.attributes.position.array);nor.push(...q.attributes.normal.array);col.push(...q.attributes.color.array);}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));G.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return G;}
const FLECHA=flechaGeo(),FLECHA_MAT=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:GRAD});
const ARCO={alto:.98,cuerda:-.3,tenso:-.86};
const arcoGeo=(()=>{const V=(y,z)=>new THREE.Vector3(0,y,z),h=ARCO.alto,z=ARCO.cuerda;
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-h-.06,z+.16),V(-h,z),V(-h*.72,-.06),V(-h*.32,.07),V(0,0),V(h*.32,.07),V(h*.72,-.06),V(h,z),V(h+.06,z+.16)]),28,.058,6);})();
function arcoNuevo(fino){const g=new THREE.Group();g.name='arco';g.scale.setScalar(fino?1.4:1.25); // grande a propósito: se tiene que ver desde atrás
  const palo=new THREE.Mesh(arcoGeo,tinta(fino?0x8a3a22:0xa8672e));g.add(palo);
  const puno=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.34,8),tinta(0x3a241a));puno.position.z=.02;g.add(puno);
  for(const s of [-1,1]){const v=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.09,8),tinta(fino?0xf2c14a:0xe2483a));v.position.set(0,s*.3,.06);g.add(v);}
  const c1=cordel(),c2=cordel(),fl=new THREE.Mesh(FLECHA,FLECHA_MAT);g.add(c1,c2,fl);
  const u={palo,c1,c2,fl};u.tensar=(z,conFlecha)=>{const k=(z-ARCO.cuerda)/(ARCO.tenso-ARCO.cuerda);palo.scale.set(1,1-.07*k,1+.55*k);
    const p=tv_e.set(0,0,z),y=ARCO.alto*(1-.07*k),zz=ARCO.cuerda*(1+.55*k);tender(c1,tv_a.set(0,y,zz),p);tender(c2,tv_a.set(0,-y,zz),p);fl.position.z=z;fl.visible=conFlecha;};
  u.tensar(ARCO.cuerda,false);g.userData=u;return g;}
function carcaj(col){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.2,.15,.82,8),tinta(0x6a4024));g.add(t);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.215,.215,.1,8),tinta(col));b.position.y=.36;g.add(b);
  for(let i=0;i<4;i++){const f=new THREE.Mesh(FLECHA,FLECHA_MAT);f.scale.setScalar(.8);f.rotation.x=Math.PI/2;f.position.set(Math.cos(i*1.6)*.09,.86,Math.sin(i*1.6)*.09);f.userData.sinBorde=true;g.add(f);}
  return g;}
const BOLA=new THREE.IcosahedronGeometry(.17,1),PIEDRA=new THREE.DodecahedronGeometry(.15,0);
/* boleadoras: tres bolas con cordel; honda: dos cordeles y la piedra en su cuna */
function boleadorasNuevas(esHonda){const g=new THREE.Group();g.name='giro';const pts=[],cs=[],bs=[];const n=esHonda?1:3;
  for(let i=0;i<n;i++){const b=new THREE.Mesh(esHonda?PIEDRA:BOLA,tinta(esHonda?0xb8b2a6:[0xc9824a,0x8a4a2a,0xe0a860][i]));const p=new THREE.Vector3();pts.push(p);bs.push(b);const c=cordel(.026);cs.push(c);g.add(b,c);}
  let cuna=null;if(esHonda){cuna=new THREE.Mesh(new THREE.SphereGeometry(.17,8,5,0,6.3,1.5,1.7),tinta(0x7a4a2a));g.add(cuna);}
  const O=new THREE.Vector3();g.userData={L:esHonda?1.1:1.05,mostrar(v){for(let i=0;i<n;i++){bs[i].visible=v;if(!esHonda)cs[i].visible=v;}},
    poner(giro,ang){const L=this.L;for(let i=0;i<n;i++){const a=ang+i*.5,ab=(i-(n-1)/2)*.2;pts[i].set(Math.sin(a)*L*giro+ab*(1-giro),-.5*(1-giro)*(1-i*.14)+.7*giro,Math.cos(a)*L*giro);bs[i].position.copy(pts[i]);tender(cs[i],O,pts[i]);}if(cuna)cuna.position.copy(pts[0]);}};
  g.userData.poner(0,0);return g;}

/* ---------- Colgar el arma del personaje (antes de escalarlo) ---------- */
function colgarArmas(ch,def,root){const hr=root.getObjectByName('handslotr'),hl=root.getObjectByName('handslotl');
  if(def.weapon==='bow'&&hl){ch.arco=arcoNuevo(def.fino);hl.add(ch.arco);
    const pecho=root.getObjectByName('chest');if(pecho){root.updateMatrixWorld(true);const q=carcaj(def.fino?0xf2c14a:0xe2483a);pecho.getWorldPosition(tv_a);
      const m=new THREE.Matrix4().compose(tv_b.set(tv_a.x-.2,tv_a.y+.05,tv_a.z-.5),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12,0,.5)),tv_c.set(.82,.82,.82));
      m.premultiply(pecho.matrixWorld.clone().invert());m.decompose(q.position,q.quaternion,q.scale);pecho.add(q);}}
  if((def.weapon==='bolas'||def.weapon==='honda')&&hr){ch.giro=boleadorasNuevas(def.weapon==='honda');hr.add(ch.giro);}
  if(ch.arco||ch.giro){ch.hu={};for(const n of ['hips','spine','chest','head','upperarml','lowerarml','handl','handslotl','upperarmr','lowerarmr','handr','handslotr'])ch.hu[n]=root.getObjectByName(n);ch.guard=new Map();}}

/* ---------- Postura de tiro ---------- */
const suave=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
function girarMundo(b,q){b.parent.getWorldQuaternion(tv_q2);b.quaternion.premultiply(tv_q3.copy(tv_q2).invert().multiply(q).multiply(tv_q2));b.updateMatrixWorld(true);}
function apuntar(b,desde,actual,meta){tv_a.copy(actual).sub(desde).normalize();tv_b.copy(meta).sub(desde).normalize();girarMundo(b,tv_q.setFromUnitVectors(tv_a,tv_b));}
const tv_S=new THREE.Vector3(),tv_E=new THREE.Vector3(),tv_H=new THREE.Vector3(),tv_T=new THREE.Vector3(),tv_P=new THREE.Vector3(),tv_N=new THREE.Vector3();
/* brazo de dos huesos: lleva la mano a T con el codo hacia el lado P */
function brazo(sup,inf,mano,T,P){sup.getWorldPosition(tv_S);inf.getWorldPosition(tv_E);mano.getWorldPosition(tv_H);
  const l1=tv_S.distanceTo(tv_E),l2=tv_E.distanceTo(tv_H);tv_N.copy(T).sub(tv_S);const d=clamp(tv_N.length(),Math.abs(l1-l2)+.01,(l1+l2)*.995);tv_N.normalize();const meta=tv_T.copy(tv_S).addScaledVector(tv_N,d);
  const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));const perp=tv_P.copy(P).addScaledVector(tv_N,-P.dot(tv_N)).normalize();
  const codo=tv_c.copy(tv_S).addScaledVector(tv_N,x).addScaledVector(perp,h);
  apuntar(sup,tv_S,tv_E,codo);inf.getWorldPosition(tv_E);mano.getWorldPosition(tv_H);apuntar(inf,tv_E,tv_H,meta);}
const tv_u=new THREE.Vector3(),tv_v=new THREE.Vector3(),tv_w=new THREE.Vector3(),tv_qr=new THREE.Quaternion(),tv_qa=new THREE.Quaternion(),tv_eu=new THREE.Euler();
const enRoot=(ch,x,y,z,o)=>o.set(x,y,z).applyQuaternion(tv_qr); // dirección del personaje al mundo
function soltarPose(ch){for(const [b,q] of ch.guard)b.quaternion.copy(q);ch.guard.clear();}
function posar(ch,dt){const h=ch.hu,p=ch.pose;const esc=ch.root.scale.x*(ch.g.scale.x||1);let w=0,t=9,P=null;
  if(p){p.t+=dt*p.v;t=p.t;P=POSES[p.n];w=Math.max(suave(0,.07,t),p.w0*(1-suave(0,.07,t)))*(1-suave(P.d*.72,P.d,t));if(t>=P.d||ch.curName!==p.n){ch.pose=null;P=null;w=0;}}
  ch.pw=w;
  if(!ch.reposo){ // cómo cuelga el arma en reposo, medido una vez
    ch.g.updateMatrixWorld(true);ch.root.getWorldQuaternion(tv_qr);if(ch.arco){ch.arco.parent.getWorldQuaternion(tv_q2);ch.reposo=tv_q2.clone().invert().multiply(tv_qr).multiply(tv_qa.setFromEuler(tv_eu.set(.4,.35,-.6)));}else ch.reposo=new THREE.Quaternion();}
  if(w>.001){ch.g.updateMatrixWorld(true);ch.root.getWorldQuaternion(tv_qr);
    for(const n in h)ch.guard.set(h[n],h[n].quaternion.clone());
    if(ch.arco){const alto=P.alto?.75:0,rel=P.rel;const tira=suave(.03,rel-.02,t)*(t<rel?1:0),suelta=t<rel?0:1-suave(rel,rel+.1,t);
      const yaw=a=>tv_q.setFromAxisAngle(tv_UP,a);
      girarMundo(h.hips,yaw(-.35*w));girarMundo(h.spine,yaw(-.75*w));girarMundo(h.head,yaw(.95*w));
      // brazo del arco, estirado hacia el rival
      h.upperarml.getWorldPosition(tv_u);h.handslotl.getWorldPosition(tv_v);
      enRoot(ch,.42,Math.sin(alto)+.12,Math.cos(alto),tv_w).multiplyScalar(3*esc).add(tv_u);tv_v.lerp(tv_w.sub(tv_u).normalize().multiplyScalar(1.02*esc).add(tv_u),w);
      brazo(h.upperarml,h.lowerarml,h.handslotl,tv_v,enRoot(ch,.6,-1,0,tv_w));
      ch.arco.parent.getWorldQuaternion(tv_q2);tv_qa.copy(tv_q2).invert().multiply(tv_qr).multiply(tv_q3.setFromEuler(tv_eu.set(-alto,0,-.8)));
      ch.arco.quaternion.copy(ch.reposo).slerp(tv_qa,w);
      const z=ARCO.cuerda+(ARCO.tenso-ARCO.cuerda)*tira+(t>=rel&&t<rel+.16?Math.sin((t-rel)*110)*.05*suelta:0);
      ch.arco.userData.tensar(z,t<rel);ch.arco.updateMatrixWorld(true);
      // la otra mano tira la cuerda y al soltar se va hacia atrás
      tv_u.set(0,0,t<rel?z:ARCO.tenso-.22*(1-suelta)).applyMatrix4(ch.arco.matrixWorld);h.handslotr.getWorldPosition(tv_v);tv_v.lerp(tv_u,w*(1-suave(rel+.22,P.d*.8,t)));
      brazo(h.upperarmr,h.lowerarmr,h.handslotr,tv_v,enRoot(ch,-1,.15,-.5,tv_w));
    }else if(ch.giro){const rel=P.rel;const lanza=suave(rel-.05,rel+.07,t);
      girarMundo(h.spine,tv_q.setFromAxisAngle(tv_UP,(-.35+.95*lanza)*w));girarMundo(h.head,tv_q.setFromAxisAngle(tv_UP,(.3-.8*lanza)*w));
      h.upperarmr.getWorldPosition(tv_u);h.handslotr.getWorldPosition(tv_v);
      enRoot(ch,-.35*(1-lanza),1.05-1*lanza,.1+.95*lanza,tv_w).multiplyScalar(esc).add(tv_u);tv_v.lerp(tv_w,w);
      brazo(h.upperarmr,h.lowerarmr,h.handslotr,tv_v,enRoot(ch,-1,0,-.2,tv_w));
    }
  }else if(ch.arco){ch.arco.quaternion.copy(ch.reposo);if(ch._tz!==0)ch.arco.userData.tensar(ARCO.cuerda,false);}
  ch._tz=w>.001?1:0;
  if(ch.giro){const G=ch.giro,u=G.userData;const antes=P&&t<P.rel;u.mostrar(!P||antes||t>P.d*.8);
    ch.ga=(ch.ga||0)+dt*(p?p.v:1)*21;const k=P?(antes?suave(0,.1,t):ch.def.weapon==='honda'?.8*(1-suave(P.rel,P.rel+.25,t)):0):0;u.poner(k*.97,ch.ga);
    G.parent.updateWorldMatrix(true,false);G.parent.getWorldQuaternion(tv_q2);ch.root.getWorldQuaternion(tv_qr);G.quaternion.copy(tv_q2).invert().multiply(tv_qr);}
}

/* ---------- Estela del filo: cinta que sigue la hoja mientras pega ---------- */
const ESTELA_N=20,ESTELA_T=.17;
const ESTELA_MAT=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide});
class Estela{constructor(slot,col=0xffe6a0){this.slot=slot;this.h=[];this.c=new THREE.Color(col);
    // la hoja: el eje más largo del arma, medido en la mano
    slot.updateWorldMatrix(true,true);const inv=slot.matrixWorld.clone().invert(),bb=new THREE.Box3(),b1=new THREE.Box3();
    slot.traverse(o=>{if(o.isMesh&&o.visible&&o.material!==OUTLINE){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b1.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));bb.union(b1);}});
    this.ok=!bb.isEmpty();const s=bb.getSize(new THREE.Vector3()),m=bb.getCenter(new THREE.Vector3());const ax=s.x>s.y&&s.x>s.z?'x':s.y>s.z?'y':'z';
    this.tip=m.clone();this.tip[ax]=Math.abs(bb.max[ax])>Math.abs(bb.min[ax])?bb.max[ax]:bb.min[ax];this.mid=m.clone();this.mid[ax]=this.tip[ax]*.42;
    const g=this.geo=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ESTELA_N*6),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(ESTELA_N*8),4).setUsage(THREE.DynamicDrawUsage));
    const ix=[];for(let i=0;i<ESTELA_N-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}g.setIndex(ix);
    this.m=new THREE.Mesh(g,ESTELA_MAT);this.m.frustumCulled=false;this.m.visible=false;scene.add(this.m);}
  tick(dt,on){if(!this.ok)return;for(const q of this.h)q.t+=dt;while(this.h.length&&this.h[this.h.length-1].t>ESTELA_T)this.h.pop();
    if(on){this.slot.updateWorldMatrix(true,false);this.h.unshift({t:0,a:this.tip.clone().applyMatrix4(this.slot.matrixWorld),b:this.mid.clone().applyMatrix4(this.slot.matrixWorld)});}
    const H=this.h,n=H.length;this.m.visible=n>2;if(n<3)return;
    const p=this.geo.attributes.position.array,c=this.geo.attributes.color.array;const cr=(k,i,f)=>{const g=j=>H[clamp(j,0,n-1)][k],A=g(i-1),B=g(i),C=g(i+1),D=g(i+2),f2=f*f,f3=f2*f;
      return tv_a.set(0,0,0).addScaledVector(A,-.5*f3+f2-.5*f).addScaledVector(B,1.5*f3-2.5*f2+1).addScaledVector(C,-1.5*f3+2*f2+.5*f).addScaledVector(D,.5*f3-.5*f2);};
    for(let j=0;j<ESTELA_N;j++){const x=j/(ESTELA_N-1)*(n-1),i=Math.min(n-2,x|0),f=x-i;cr('a',i,f).toArray(p,j*6);cr('b',i,f).toArray(p,j*6+3);
      const k=Math.max(0,1-(H[i].t+(H[i+1].t-H[i].t)*f)/ESTELA_T),q=j*8;for(const o of [0,4]){c[q+o]=this.c.r*1.25;c[q+o+1]=this.c.g*1.25;c[q+o+2]=this.c.b*1.25;}c[q+3]=k*.9;c[q+7]=k*.12;}
    this.geo.attributes.position.needsUpdate=true;this.geo.attributes.color.needsUpdate=true;}
  quitar(){scene.remove(this.m);this.geo.dispose();}}

/* ---------- Lo que vuela ---------- */
const FLECHA_TIRO=flechaGeo(1.15,1.7);
const COLA_MAT=new THREE.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
const COLA_GEO=new THREE.ConeGeometry(.13,2.6,6,1,true).rotateX(-Math.PI/2).translate(0,0,-1.2);
function tiroNuevo(tipo){const g=new THREE.Group();
  if(tipo==='bolas'){const b=boleadorasNuevas(false);b.userData.L=.5;b.userData.poner(1,0);g.add(b);g.userData.gira=b;b.userData.poner=()=>{};const ch=b.children.filter(o=>o.geometry===BOLA),cs=b.children.filter(o=>o.geometry!==BOLA),O=new THREE.Vector3();ch.forEach((o,i)=>{const a=i*2.094;o.position.set(Math.sin(a)*.5,0,Math.cos(a)*.5);tender(cs[i],O,o.position);});}
  else if(tipo==='honda'){const p=new THREE.Mesh(PIEDRA,tinta(0xb8b2a6));p.scale.setScalar(1.2);g.add(p);g.userData.rueda=p;}
  else g.add(new THREE.Mesh(FLECHA_TIRO,FLECHA_MAT));
  const c=new THREE.Mesh(COLA_GEO,COLA_MAT);g.add(c);return g;}
function moverTiro(m,dt){const u=m.userData;if(u.gira)u.gira.rotation.y+=dt*22;if(u.rueda)u.rueda.rotation.x+=dt*14;}
/* lluvia: caen flechas, bolas o piedras sobre un lugar (solo se ve; el daño lo pone la habilidad) */
const caidas=[];
function lluvia(tipo,x,z,r,n=9){for(let i=0;i<n;i++){const m=tiroNuevo(tipo),a=rnd()*6.28,d=Math.sqrt(rnd())*r,tx=x+Math.cos(a)*d,tz=z+Math.sin(a)*d;m.visible=false;scene.add(m);caidas.push({m,x:tx,z:tz,y:H(tx,tz),t:-(i/n*.55+.12),fin:0});}}
function updCaidas(dt){for(let i=caidas.length-1;i>=0;i--){const c=caidas[i];c.t+=dt;if(c.t<0)continue;const k=Math.min(1,c.t/.24),alt=9*(1-k);c.m.visible=true;c.m.position.set(c.x-pl0(c).x*alt*.3,c.y+alt+.75,c.z-pl0(c).z*alt*.3);
    if(k<1){c.m.lookAt(c.x,c.y,c.z);moverTiro(c.m,dt);}else if(!c.fin){c.fin=1;c.m.children[c.m.children.length-1].visible=false;burst(c.x,c.y+.3,c.z,0xffe6a8,4,3,.35,.8);}
    if(c.t>.75){scene.remove(c.m);caidas.splice(i,1);}}}
const pl0=c=>c.dir||(c.dir={x:Math.sin(pl.face),z:Math.cos(pl.face)});
/* golpe: destello en estrella donde pega */
const CHISPA=(()=>{const s=new THREE.Shape();for(let i=0;i<16;i++){const a=i/16*6.283,r=i%2?.2:(i%4?.62:1);i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0);}return new THREE.ShapeGeometry(s);})();
function destello(x,y,z,crit){const m=new THREE.Mesh(CHISPA,glowMat(crit?0xffb52e:0xfff0c0));const d=tv_a.set(camera.position.x-x,0,camera.position.z-z).normalize();m.position.set(x+d.x*.7,y,z+d.z*.7);m.quaternion.copy(camera.quaternion);m.rotateZ(rnd()*1.5);m.scale.setScalar(.3);scene.add(m);FX.push({m,pop:crit?1.7:1.1,life:.2,t:0});}
/* ===== Patria Vieja: c3_ropa.js ===== */

/* =========================================================
   ROPA DE ÉPOCA: gorros, mantas, correajes y canastos hechos aquí, colgados de los huesos.
   Regla: el personaje del jugador usa los cuerpos Mage y Rogue; ningún rival los usa (ver LOOK en d_data).
   def.ropa={gorro,torso,espalda,joya,c,c2}. Medidas en unidades del modelo KayKit (cabeza: 1,2 a 2,2 de alto).
   ========================================================= */
const ROPA_MAT=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:GRAD,side:THREE.DoubleSide});
const ORO=0xe8b63a,PLATA=0xd4dae2,BLANCO=0xf2ede0,NEGRO=0x25222b;
const rp_pinta=(geo,col)=>{const g=geo.index?geo.toNonIndexed():geo,n=g.attributes.position.count,a=new Float32Array(n*3),c=new THREE.Color();
  for(let i=0;i<n;i+=3){c.set(typeof col==='function'?col(g.attributes.position,i):col);for(let k=0;k<3;k++)c.toArray(a,(i+k)*3);}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;};
function rp_junta(P){const G=new THREE.BufferGeometry();for(const [k,s] of [['position',3],['normal',3],['color',3]]){let n=0;for(const g of P)n+=g.attributes[k].array.length;const a=new Float32Array(n);n=0;for(const g of P){a.set(g.attributes[k].array,n);n+=g.attributes[k].array.length;}G.setAttribute(k,new THREE.BufferAttribute(a,s));}return G;}
const cil=(r1,r2,h,y,n=20,abierto=false)=>new THREE.CylinderGeometry(r1,r2,h,n,1,abierto).translate(0,y,0);
const caja=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const bola=(r,x,y,z,sx=1,sy=1,sz=1)=>new THREE.SphereGeometry(r,10,7).scale(sx,sy,sz).translate(x,y,z);
/* escarapela: tricolor de 1812 (azul, blanco y amarillo) para patriotas, roja para realistas */
function escarapela(P,cols,x,y,z,r=.13){cols.forEach((c,i)=>P.push(rp_pinta(new THREE.CylinderGeometry(r*(1-i*.32),r*(1-i*.32),.04,14).rotateX(Math.PI/2).translate(x,y,z+i*.022),c)));}

const GORROS={
  chaco(P,o){ // chacó de infantería, con pompón y escarapela
    P.push(rp_pinta(cil(.59,.55,.42,2.16),o.c),rp_pinta(cil(.615,.605,.07,2.38),o.c2),rp_pinta(cil(.575,.565,.09,1.97),o.c2));
    P.push(rp_pinta(new THREE.CylinderGeometry(.66,.66,.05,20,1,false,-1.05,2.1).scale(1,1,1.18).rotateX(.16).translate(0,2.03,.02),NEGRO));
    escarapela(P,o.esc,0,2.2,.58);
    P.push(rp_pinta(bola(.12,0,2.46,.5),o.pluma),rp_pinta(bola(.1,0,2.62,.49,1,1.5,1),o.pluma2));},
  birretina(P,o){ // gorra alta de granadero: el batallón de Granaderos de Chile (1810) la usaba en vez del morrión
    const f=(k,z,d,c)=>{const s=new THREE.Shape();s.moveTo(-.5*k,0);s.quadraticCurveTo(-.5*k,.45*k,0,.92*k);s.quadraticCurveTo(.5*k,.45*k,.5*k,0);s.lineTo(-.5*k,0);
      P.push(rp_pinta(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10}).rotateX(-.14).translate(0,1.93,z),c));};
    f(1.12,.47,.05,ORO);f(.98,.5,.05,o.c);f(.98,.44,.05,o.c);
    P.push(rp_pinta(new THREE.ConeGeometry(.56,.8,18,1,true).scale(1,1,.95).rotateX(-.05).translate(0,2.3,0),o.c),rp_pinta(new THREE.TorusGeometry(.555,.07,6,24).rotateX(Math.PI/2).translate(0,1.95,0),o.c2));
    escarapela(P,o.esc,0,2.24,.545,.15);P.push(rp_pinta(bola(.1,0,2.88,.36),o.pluma),rp_pinta(bola(.08,0,3.0,.35),o.pluma2));},
  bonete(P,o){ // bonete arribano: gorro de paño en punta, rojo o azul, de los campesinos del Maule al sur
    const n=6,g=new THREE.CylinderGeometry(.12,.57,.66,18,n,true).translate(0,2.27,0),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const k=Math.max(0,(p.getY(i)-1.94)/.66);p.setZ(i,p.getZ(i)-k*k*.34);p.setY(i,p.getY(i)-k*k*.08);}g.computeVertexNormals();
    P.push(rp_pinta(g,(q,i)=>{const f=n-1-((i/6|0)%n);return f===2?o.c2:f===3?BLANCO:o.c;}));
    P.push(rp_pinta(new THREE.TorusGeometry(.56,.075,7,24).rotateX(Math.PI/2).translate(0,1.95,0),o.c2),rp_pinta(bola(.13,0,2.52,-.36),o.c2));},
  bicornio(P,o){ // sombrero de dos picos de los oficiales
    const s=new THREE.Shape();s.moveTo(-.95,-.02);s.quadraticCurveTo(-.55,.12,-.42,.42);s.quadraticCurveTo(0,.78,.42,.42);s.quadraticCurveTo(.55,.12,.95,-.02);s.quadraticCurveTo(0,-.2,-.95,-.02);
    const e=(d,z,k,c)=>P.push(rp_pinta(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8}).scale(k,k,1).translate(0,2.02,z),c));
    e(.1,.42,1,NEGRO);e(.1,-.52,1,NEGRO);e(.04,.4,1.05,o.c2);P.push(rp_pinta(bola(.56,0,2,0,1,.8,.95),NEGRO));escarapela(P,o.esc,.3,2.3,.53,.14);
    P.push(rp_pinta(bola(.1,.3,2.62,.48,1,2,1),o.pluma));},
  panuelo(P,o){ // pañuelo amarrado atrás, con lunares
    P.push(rp_pinta(new THREE.SphereGeometry(.575,20,9,0,6.284,0,1.62).scale(1,.9,1).rotateX(-.3).translate(0,1.72,-.02),o.c));
    P.push(rp_pinta(new THREE.TorusGeometry(.572,.03,5,24).rotateX(Math.PI/2-.3).translate(0,1.71,-.02),o.c2));
    for(const [t,f] of [[.75,0],[.75,.9],[.75,-.9],[1.15,.42],[1.15,-.42],[1.15,1.3],[1.15,-1.3],[.8,2.2],[.8,-2.2],[1.15,3.1],[1.2,2.4],[1.2,-2.4]])P.push(rp_pinta(new THREE.CircleGeometry(.05,8).rotateX(-Math.PI/2).translate(0,.582,0).rotateX(t).rotateY(f).scale(1,.9,1).rotateX(-.3).translate(0,1.72,-.02),BLANCO));
    P.push(rp_pinta(bola(.1,0,1.53,-.6),o.c));for(const s of [-1,1])P.push(rp_pinta(new THREE.ConeGeometry(.12,.42,6).scale(1,1,.4).rotateZ(s*.5).translate(s*.13,1.34,-.62),o.c));},
  flores(P,o){ // pañuelo con flores de copihue
    GORROS.panuelo(P,o);for(let i=0;i<5;i++){const a=-.9+i*.45;P.push(rp_pinta(new THREE.ConeGeometry(.085,.19,7).rotateX(Math.PI-.25).rotateY(a).translate(Math.sin(a)*.56,1.95-Math.abs(a)*.05,Math.cos(a)*.56),i%2?0xf4f0f0:0xe0365a));}},
  trarilonko(P,o){ // cintillo mapuche: tejido, o de plata con colgantes
    const hw=new THREE.CylinderGeometry(.585,.585,.13,28,1,true).translate(0,1.94,0);let k=0;P.push(rp_pinta(hw,()=>o.plata?PLATA:(k++>>1)%4<2?o.c2:BLANCO));
    if(o.plata)for(let i=0;i<7;i++){const a=-1.2+i*.4;P.push(rp_pinta(new THREE.CylinderGeometry(.06,.06,.025,10).rotateX(Math.PI/2).rotateY(a).translate(Math.sin(a)*.6,1.83,Math.cos(a)*.6),PLATA));}
    else for(const s of [0,1])P.push(rp_pinta(caja(.07,.4,.03,.05+s*.11,1.72-s*.05,-.6),s?BLANCO:o.c2));}
};
/* poncho grueso (el que se compra): lana color tierra con flecos */
function flecos(P,o,y,r){for(let i=0;i<26;i++){const a=i/26*6.283;P.push(rp_pinta(new THREE.ConeGeometry(.045,.17,4).rotateX(Math.PI).translate(Math.sin(a)*r,y-.08,Math.cos(a)*r*.92),i%2?o.c2:BLANCO));}}
const TORSOS={
  correaje(P,o){for(const s of [-1,1])P.push(rp_pinta(new THREE.TorusGeometry(1,.075,4,28).scale(.47,.445,.62).rotateY(Math.PI/2).rotateZ(s*.6).translate(0,.93,0),BLANCO));
    P.push(rp_pinta(caja(.15,.15,.05,0,.95,.44),ORO));TORSOS.charreteras(P,o);},
  charreteras(P,o){for(const s of [-1,1]){P.push(rp_pinta(new THREE.CylinderGeometry(.15,.15,.06,14).translate(s*.36,1.27,0),ORO));for(let i=0;i<6;i++){const a=i/5*3.14-1.57;P.push(rp_pinta(new THREE.CylinderGeometry(.026,.026,.13,5).translate(s*(.36+Math.cos(a)*.14),1.18,Math.sin(a)*.14),ORO));}}},
  manta(P,o){ // manta corta con listas de colores
    P.push(rp_pinta(new THREE.CylinderGeometry(.27,.58,.62,18,7,true).scale(1,1,.92).translate(0,.99,0),(p,i)=>{const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,f=Math.min(6,Math.floor((y-.68)/.62*7));return f===1?o.c2:f===2?BLANCO:f===3?o.c2:o.grueso?0x9a4a2a:o.c;}));if(o.grueso)flecos(P,o,.7,.57);
    P.push(rp_pinta(new THREE.TorusGeometry(.28,.055,6,16).rotateX(Math.PI/2).translate(0,1.28,0),o.c2));},
  makun(P,o){ // makuñ: manta mapuche con dibujos escalonados
    P.push(rp_pinta(new THREE.CylinderGeometry(.27,.6,.68,24,8,true).scale(1,1,.92).translate(0,.96,0),(p,i)=>{const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,x=Math.atan2(p.getX(i)+p.getX(i+1)+p.getX(i+2),p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/6.2832+.5;
      const f=Math.min(7,Math.floor((y-.62)/.68*8)),q=Math.floor(x*24+.001)%6,d=Math.abs(q-2.5);return f===0?o.c2:f>=1&&f<=5&&d+Math.abs(f-3)<2.6?(f===3&&d<1?o.c2:BLANCO):o.grueso?0x6a3428:o.c;}));if(o.grueso)flecos(P,o,.64,.59);
    P.push(rp_pinta(new THREE.TorusGeometry(.28,.05,6,16).rotateX(Math.PI/2).translate(0,1.28,0),o.c2));},
  coleto(P,o){P.push(rp_pinta(new THREE.CylinderGeometry(.33,.47,.66,16,1,true).scale(1,1,.95).translate(0,.94,0),0x7a4c2a),rp_pinta(new THREE.TorusGeometry(.46,.05,5,20).scale(1,.94,1).rotateX(Math.PI/2).translate(0,.63,0),0x54321c));
    for(let i=0;i<4;i++)P.push(rp_pinta(bola(.036,0,1.17-i*.14,.35+i*.036),ORO));},
  coraza(P,o){const c=o.cuero?0x5a3a24:0xaab4c0,b=o.cuero?PLATA:ORO;P.push(rp_pinta(new THREE.SphereGeometry(.5,18,10).scale(.95,.82,.92).translate(0,.92,0),c),rp_pinta(new THREE.TorusGeometry(.47,.045,6,22).scale(1,.94,1).rotateX(Math.PI/2).translate(0,.7,0),b));
    for(const s of [-1,1]){P.push(rp_pinta(bola(.045,s*.2,1.14,.36),b));P.push(rp_pinta(bola(.18,s*.36,1.2,0,1,.7,1),c));}}
};
const ESPALDAS={
  canasto(P,o){P.push(rp_pinta(new THREE.CylinderGeometry(.3,.22,.46,12,3).translate(0,.98,-.58),(p,i)=>Math.floor(p.getY(i)*9)%2?0xc08a4a:0x9a6a34),rp_pinta(new THREE.TorusGeometry(.3,.04,5,14).rotateX(Math.PI/2).translate(0,1.21,-.58),0x7a4c24));
    for(let i=0;i<7;i++){const a=i*.9;P.push(rp_pinta(new THREE.ConeGeometry(.1,.36,5).rotateZ(Math.cos(a)*.5).rotateX(Math.sin(a)*.5).translate(Math.cos(a)*.16,1.36,-.58+Math.sin(a)*.14),[0x5fae4a,0x3f8a3c,0x86c65a][i%3]));}
    for(let i=0;i<3;i++)P.push(rp_pinta(bola(.055,Math.cos(i*2.1)*.17,1.52,-.58+Math.sin(i*2.1)*.12),[0xf4d04a,0xe0365a,0xf4f0f0][i]));}
};
const JOYAS={trapelacucha(P){ // joya de plata del pecho
  P.push(rp_pinta(caja(.26,.05,.03,0,1.15,.37),PLATA),rp_pinta(new THREE.CylinderGeometry(.09,.09,.03,14).rotateX(Math.PI/2-.4).translate(0,.93,.47),PLATA));for(const s of [-1,0,1])P.push(rp_pinta(new THREE.BoxGeometry(.03,.18,.02).rotateX(-.4).translate(s*.08,1.05,.42),PLATA),rp_pinta(bola(.032,s*.07,.81,.52),PLATA));}};
const ROPA_GEO={};
function vestir(root,r,model){const det=DETALLADOS.includes(model);if(det){vestirDetallado(root,r,model);return;}root.updateMatrixWorld(true);
  const pon=(hueso,lista,tipo,d)=>{const b=root.getObjectByName(hueso);if(!b||!lista[tipo])return;const k=hueso+tipo+JSON.stringify(r);
    if(!ROPA_GEO[k]){const P=[];lista[tipo](P,r);ROPA_GEO[k]=rp_junta(P).translate(0,-d,0);}
    const m=new THREE.Mesh(ROPA_GEO[k],ROPA_MAT);m.name='ropa_'+tipo;m.userData.ropa=true;b.add(m);};
  if(gorroNuevo(r))gorroGrande(root.getObjectByName('head'),r);else pon('head',GORROS,r.gorro,1.242);pon('chest',TORSOS,r.torso,.973);pon('chest',ESPALDAS,r.espalda,.973);pon('chest',JOYAS,r.joya,.973);}
/* ===== Patria Vieja: c4_ia.js ===== */

/* =========================================================
   PERSONAJES DETALLADOS (O'Higgins y la base de los personajes mapuche).
   Modelos creados con Meshy (CC BY 4.0), aligerados y pintados para el juego (herramientas en herramientas/personajes/).
   Usan los mismos huesos que los demás, pero con otras medidas: por eso las animaciones se adaptan al cargar.
   ========================================================= */
const DETALLADOS=['OHiggins','Mapuche','Vecino'];for(const n of DETALLADOS)ACC[n]=[];
/* Borde más delgado: con el normal se tapan los detalles de la cara y la ropa. */
const OUTLINE_FINO=OUTLINE.clone();OUTLINE_FINO.onBeforeCompile=s=>{OUTLINE.onBeforeCompile(s);s.vertexShader=s.vertexShader.replace('(0.022+dz)','(0.009+dz*.4)');};
const SUELO={OHiggins:.035,Vecino:.035,Mapuche:.018};/* para que los pies no se hundan */
/* Copia las animaciones comunes: conserva los giros de cada hueso y solo ajusta el vaivén de la cadera al largo de sus piernas. */
function adaptarClips(model){
  const de=n=>MODELS.Knight.scene.getObjectByName(n),a=MODELS[model].scene.getObjectByName('hips').position,b=de('hips').position,k=a.y/b.y;const out={};
  for(const [n,c] of Object.entries(CLIPS)){const tr=[];
    for(const t of c.tracks){if(t.name==='hips.position'){const q=t.clone();for(let i=0;i<q.values.length;i+=3){q.values[i]=a.x+(q.values[i]-b.x)*k;q.values[i+1]=a.y+SUELO[model]+(q.values[i+1]-b.y)*k;q.values[i+2]=a.z+(q.values[i+2]-b.z)*k;}tr.push(q);}
      else if(t.name.endsWith('.quaternion'))tr.push(t);}
    out[n]=new THREE.AnimationClip(n,c.duration,tr);}
  return out;}
const CLIPS_DE={};
const clipDe=(model,n)=>{const C=DETALLADOS.includes(model)?(CLIPS_DE[model]||(CLIPS_DE[model]=adaptarClips(model))):CLIPS;return C[n]||C.Idle;};
const ESC_R=[0xd22c34,0xf0c04a],ESC_P=[0xf4c93a,0xf6f2ea,0x2f62c8];
/* Un mismo modelo para los personajes mapuche; cambian el color de la manta y el pelo. */
const MANTA=[.6,.8],GASTADA={h:[0,1],sMin:0,sMax:.22,lMax:.5,solo:[.35,.56]},CANAS={h:[0,1],sMin:0,sMax:.3,lMax:.2,to:0xdedbd6,l:0,solo:[0,.35],no:[.19,.155,.31,.19]};/* solo: franja de la textura; no: los ojos no se tocan */
const MAPUCHES={weychafe:{model:'Mapuche',weapon:'lance',h:1.84},
  toki:{model:'Mapuche',rules:[{h:MANTA,to:0xd8383c,l:0,sMin:.06},{...GASTADA,to:0xd8383c,l:0}],weapon:'lance',h:1.95},
  lonko:{model:'Mapuche',rules:[{h:MANTA,to:0x6a6460,l:.02,sMin:.06},{...GASTADA,to:0x6a6460,l:.02},CANAS],h:1.85},
  werken:{model:'Mapuche',rules:[{h:MANTA,to:0x58d890,l:.06,sMin:.06},{...GASTADA,to:0x58d890,l:.06}],h:1.78},
  rutrafe:{model:'Mapuche',rules:[{h:MANTA,to:0xe09050,l:.03,sMin:.06},{...GASTADA,to:0xe09050,l:.03}],h:1.82},
  kimche:{model:'Mapuche',rules:[{h:MANTA,to:0xa878e0,l:.04,sMin:.06},{...GASTADA,to:0xa878e0,l:.04},CANAS],h:1.76},
  palife:{model:'Mapuche',rules:[{h:MANTA,to:0xe0a030,l:0,sMin:.06},{...GASTADA,to:0xe0a030,l:0}],weapon:'stick',h:1.8}};
/* ---------- Gorros con forma de sombrero de verdad ----------
   Medidas de la cabeza detallada (frente a .36 de alto, radio .28). En los personajes KayKit se agrandan (ver vestir). */
const sup=(nu,nv,f)=>{const g=new THREE.PlaneGeometry(1,1,nu,nv),p=g.attributes.position,v=new THREE.Vector3();for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){f(i/nu,1-j/nv,v);p.setXYZ(j*(nu+1)+i,v.x,v.y,v.z);}g.computeVertexNormals();return g;};
const tubo=(pts,r,n=40,cerrado=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),cerrado),n,r,5,cerrado);
const aro=(rx,rz,y,r)=>new THREE.TorusGeometry(1,r/rx,6,40).rotateX(Math.PI/2).scale(rx,rx,rz).translate(0,y,0);
/* fieltro: el color se aclara hacia arriba y varía apenas, como paño gastado */
const pano=(col,y0,y1,k=.35)=>{const c=new THREE.Color(col),o=new THREE.Color();let n=0;return (p,i)=>{const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;n=(n*73+19)%97;return o.copy(c).multiplyScalar(1-k/2+k*clamp((y-y0)/(y1-y0),0,1)+(n/97-.5)*.05);};};
const FIELTRO=0x3a3640,CUERO=0x2c2220,DORADO=0xd9a232,LATON=0xe6b548;
function roseta(P,cols,x,y,z,ry,r=.05){cols.forEach((c,i)=>{const R=r*(1-i*.3),g=sup(28,1,(u,v,o)=>{const a=u*6.2832,k=v?R:0;o.set(Math.cos(a)*k,Math.sin(a)*k,(v?Math.cos(a*14)*.005:.006)+i*.007);});P.push(rp_pinta(g.rotateY(ry).translate(x,y,z),c));});
  P.push(rp_pinta(new THREE.SphereGeometry(r*.2,8,6).translate(0,0,cols.length*.008+.004).rotateY(ry).translate(x,y,z),LATON));}
/* penacho de plumas: barbas finas alrededor de un tallo que se curva */
function penacho(P,x,y,z,h,c1,c2){const n=9;for(let i=0;i<n;i++){const t=i/(n-1),r=.034*Math.sin(.5+t*2.2)+.006;for(let k=0;k<5;k++){const a=k*1.2566+i*.7;P.push(rp_pinta(new THREE.ConeGeometry(r*.75,h*.3,4).rotateZ(-Math.cos(a)*.35).rotateX(Math.sin(a)*.35).translate(x+Math.cos(a)*r*.6,y+h*(.12+t*.82),z+Math.sin(a)*r*.6-t*t*h*.16),t<.45?c2:c1));}}}
const GORROS_DET={
  bicornio(P,o){ // dos alas de fieltro levantadas que se juntan en las puntas
    const L=.47,borde=(l,u,v,q)=>{const s=u*2-1,k=1-s*s,h=(l>0?.2:.28)*Math.pow(k,.8)+.055;
      q.set(L*s,.345-.035*s*s+h*v,l*(.012+(.318+.05*v*v)*Math.pow(k,.72)));return q;};
    P.push(rp_pinta(new THREE.SphereGeometry(1,24,8,0,6.2832,0,1.5708).scale(.285,.3,.3).translate(0,.35,-.005),pano(FIELTRO,.3,.6)));
    const q=new THREE.Vector3();
    for(const l of [1,-1]){P.push(rp_pinta(sup(36,5,(u,v,w)=>borde(l,l>0?u:1-u,v,w)),pano(FIELTRO,.3,.62,.5)));
      P.push(rp_pinta(sup(36,1,(u,v,w)=>{borde(l,u,1,w);w.y+=(v-.75)*.032;w.z+=l*.006;}),o.c2===NEGRO?FIELTRO:DORADO));
      const pts=[];for(let i=0;i<=24;i++){borde(l,i/24,1,q);pts.push([q.x,q.y+.008,q.z]);}P.push(rp_pinta(tubo(pts,.009,48),CUERO));}
    P.push(rp_pinta(aro(.283,.3,.352,.014),CUERO));
    borde(1,.67,.55,q);const ry=.42,Z=q.z+.012;roseta(P,o.esc,q.x,q.y,Z,ry,.052);
    borde(1,.67,1,q);P.push(rp_pinta(new THREE.BoxGeometry(.016,.1,.006).rotateY(ry).translate(q.x,q.y-.045,q.z+.008),DORADO));
    penacho(P,q.x,q.y-.05,q.z-.02,.2,o.pluma,o.pluma2??o.pluma);
    for(const s of [-1,1])for(let i=0;i<5;i++)P.push(rp_pinta(new THREE.CylinderGeometry(.004,.006,.05,4).translate(s*(L-.004)+(i-2)*.007,.29,(i%2)*.008),DORADO));},
  chaco(P,o){ // copa de paño más ancha arriba, visera de cuero, chapa de latón y cordones
    const r=v=>.292-.012*Math.sin(v*3.14)+.03*v;
    P.push(rp_pinta(sup(36,6,(u,v,w)=>{const a=u*6.2832;w.set(Math.sin(a)*r(v),.335+v*.3,Math.cos(a)*r(v)*1.05);}),pano(o.c,.33,.64,.3)));
    P.push(rp_pinta(new THREE.CylinderGeometry(.318,.322,.012,36).scale(1,1,1.05).translate(0,.636,0),CUERO),rp_pinta(aro(.324,.34,.625,.012),CUERO),rp_pinta(aro(.32,.336,.592,.009),DORADO),rp_pinta(aro(.296,.311,.35,.017),CUERO));
    P.push(rp_pinta(sup(24,4,(u,v,w)=>{v=1-v;const a=(u-.5)*2.5,k=Math.cos(a*1.2566);w.set(Math.sin(a)*(.295+.1*v*k),.345-(.02+.045*v)*k*v-.0*v,Math.cos(a)*(.31+.125*v*k));}),CUERO));
    const vis=[];for(let i=0;i<=16;i++){const a=(i/16-.5)*2.5,k=Math.cos(a*1.2566);vis.push([Math.sin(a)*(.295+.1*k),.345-.065*k,Math.cos(a)*(.31+.125*k)]);}P.push(rp_pinta(tubo(vis,.006),DORADO));
    P.push(rp_pinta(new THREE.SphereGeometry(.062,14,8).scale(1,1.1,.22).translate(0,.44,.318),LATON),rp_pinta(new THREE.TorusGeometry(.05,.006,5,20).scale(1,1.1,1).translate(0,.44,.33),DORADO));
    roseta(P,o.esc,0,.565,.337,0,.044);penacho(P,0,.6,.325,.19,o.pluma,o.pluma2);
    for(const [d,c] of [[.1,BLANCO],[.135,BLANCO]]){const pts=[];for(let i=0;i<=12;i++){const t=i/12,a=(t-.5)*3.1,y=.58-d*Math.sin(t*3.1416),R=r((y-.335)/.3)+.01;pts.push([Math.sin(a)*R,y,Math.cos(a)*R*1.05]);}P.push(rp_pinta(tubo(pts,.0085),c));}
    for(const y of [.55,.47])P.push(rp_pinta(new THREE.SphereGeometry(.017,8,6).translate(.325,y,.01),BLANCO));P.push(rp_pinta(new THREE.CylinderGeometry(.007,.02,.075,8).translate(.325,.42,.01),BLANCO));},
  birretina(P,o){ // gorra alta y puntiaguda de paño, con vuelta lacre y granada dorada (Granaderos de Chile, 1810)
    const q=new THREE.Vector3(),en=(a,v,e,w)=>{const R=.305*Math.pow(1-v,.62)*(1+.12*v)+e;return w.set(Math.sin(a)*R,.345+.5*v+e*v,Math.cos(a)*R*1.05-.05*v);};
    P.push(rp_pinta(sup(36,14,(u,v,w)=>en(u*6.2832,v,.002,w)),pano(o.c,.33,.8,.4)));
    /* ribetes: el frente, que sube en punta, y la costura de atrás */
    const linea=(fn,r)=>{const pts=[];for(let i=0;i<=20;i++){fn(i/20);pts.push([q.x,q.y,q.z]);}P.push(rp_pinta(tubo(pts,r,40),DORADO));};
    for(const s of [-1,1])linea(t=>en(s*1.15*(1-t*.6),t*.985,.008,q),.009);linea(t=>en(3.1416,t*.985,.006,q),.006);
    en(0,1,0,q);P.push(rp_pinta(new THREE.SphereGeometry(.03,10,8).translate(q.x,q.y+.01,q.z),DORADO));
    const alto=a=>.07+.045*Math.max(0,Math.cos(a)),lis=[];
    P.push(rp_pinta(sup(36,3,(u,v,w)=>{const a=u*6.2832,R=.316+.012*v;w.set(Math.sin(a)*R,.335+alto(a)*v,Math.cos(a)*R*1.06);}),pano(0xb52c30,.33,.45,.3)));
    for(let i=0;i<36;i++){const a=i/36*6.2832;lis.push([Math.sin(a)*.328,.335+alto(a),Math.cos(a)*.348]);}P.push(rp_pinta(tubo(lis,.007,72,true),DORADO));
    /* granada: bomba redonda con la llama encima, inclinada con el frente */
    const g=new THREE.Matrix4().makeRotationX(-.3).scale(new THREE.Vector3(1.3,1.3,1.3)).setPosition(en(0,.36,.014,q)),mas=(geo,c)=>P.push(rp_pinta(geo.applyMatrix4(g),c));
    mas(new THREE.SphereGeometry(.046,16,12).scale(1,1,.45),LATON);
    for(const [x,z,h] of [[-.024,.4,.075],[.024,-.4,.075],[0,0,.11]])mas(new THREE.ConeGeometry(.02,h,8).scale(1,1,.6).rotateZ(z).translate(x,.04+h*.4,0),LATON);}
};
Object.assign(GORROS_DET,{
  bonete(P,o){ // bonete de paño: vuelta gruesa y punta que cae hacia atrás, con borla
    const eje=v=>[.2*Math.pow(v,3),.35+.52*Math.sin(Math.min(1,v*1.2)*1.5708)-1.7*Math.pow(Math.max(0,v-.66),2),-.01-.2*v*v*v],R=v=>.3*(1-v)+.024;
    P.push(rp_pinta(sup(32,18,(u,v,w)=>{const a=u*6.2832,e=eje(v),pl=1+.03*Math.sin(a*5+v*9)*v;w.set(e[0]+Math.sin(a)*R(v)*pl,e[1],e[2]+Math.cos(a)*R(v)*1.05*pl);}),(()=>{const f=pano(o.c,.33,.9,.35),q=new THREE.Color();return (p,i)=>{const y=p.getY(i);return y>.45&&y<.49||y>.53&&y<.55?q.set(o.c2):f(p,i);};})()));
    P.push(rp_pinta(aro(.292,.306,.375,.036),pano(o.c2,.33,.42,.45)));const e=eje(1);P.push(rp_pinta(new THREE.SphereGeometry(.045,10,8).translate(e[0],e[1]-.03,e[2]-.03),pano(o.c2,e[1]-.08,e[1]+.03,.5)));
    for(let i=0;i<7;i++)P.push(rp_pinta(new THREE.CylinderGeometry(.006,.004,.09,4).translate(e[0]+Math.cos(i*.9)*.02,e[1]-.1,e[2]-.03+Math.sin(i*.9)*.02),o.c2));},
  panuelo(P,o){ // pañuelo amarrado a la nuca, con orilla y puntas sueltas
    P.push(rp_pinta(sup(36,12,(u,v,w)=>{const a=u*6.2832,b=v*1.5708,pl=1+.012*Math.sin(a*9+v*5)*(1-v),baja=(.085*(1-Math.cos(a))+.008*Math.sin(a*7))*(1-v);w.set(Math.sin(a)*Math.cos(b)*(.285+.03*v)*pl,.335-baja+Math.sin(b)*(.312+.03*(1-Math.cos(a))*Math.cos(b)),-.005+Math.cos(a)*Math.cos(b)*(Math.cos(a)<0?.34+.02*v:.302+.03*v)*pl);}),(()=>{const f=pano(o.c,.27,.64,.4),q=new THREE.Color();return (p,i)=>{const t=i/6|0,c=t%36,j=t/36|0;return (c+(j%4>1?2:0))%4===0&&j%2===0?q.set(BLANCO):f(p,i);};})()));
    const orilla=[];for(let i=0;i<32;i++){const a=i/32*6.2832;orilla.push([Math.sin(a)*.286,.338-.085*(1-Math.cos(a)),-.005+Math.cos(a)*(Math.cos(a)<0?.34:.303)]);}P.push(rp_pinta(tubo(orilla,.007,64,true),o.c));
    P.push(rp_pinta(new THREE.SphereGeometry(.045,10,8).scale(1.2,.8,.7).translate(0,.17,-.35),pano(o.c,.2,.3,.4)));
    for(const s of [-1,1])P.push(rp_pinta(sup(4,6,(u,v,w)=>w.set(s*(.02+.07*v)+(u-.5)*(.03+.09*Math.sin(v*2.4)),.17-.2*v,-.36-.03*Math.sin(v*3)-.01*Math.cos(u*6))),pano(o.c,.03,.25,.5)));}
});
GORROS_DET.flores=(P,o)=>{GORROS_DET.panuelo(P,o);for(let i=0;i<5;i++){const a=-.8+i*.4;P.push(rp_pinta(new THREE.ConeGeometry(.034,.085,8).rotateX(2.8).rotateY(a).translate(Math.sin(a)*.3,.375,Math.cos(a)*.315),i%2?0xf4f0f0:0xe0365a));}};
/* ---------- Ropa sobre el cuerpo detallado: se dobla con los mismos huesos ---------- */
/* sobre la manta mapuche, que es suelta, la coraza sigue una forma lisa en vez de cada pliegue */
const RAYOS={Mapuche:(a,y)=>{const k=1-.2*Math.pow(clamp((y-1.12)/.34,0,1),1.5)-.1*clamp((1-y)/.15,0,1);return k/Math.hypot(Math.sin(a)/.37,Math.cos(a)/.345);}};
function radioTorso(model){if(RAYOS[model])return RAYOS[model];const m=mallaDe(MODELS[model].scene),B=m.skeleton.bones,g=m.geometry,p=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,ix=g.index,T=[];
  const tronco=i=>{let w=0;for(let k=0;k<4;k++)if(/^(chest|spine|hips)$/.test(B[I.getComponent(i,k)]?.name))w+=W.getComponent(i,k);return w>.45;},v=i=>new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.bindMatrix);
  for(let i=0;i<ix.count;i+=3){const t=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];if(t.every(tronco))T.push(t.map(v));}
  const R=new THREE.Ray(),q=new THREE.Vector3();return RAYOS[model]=(a,y)=>{R.origin.set(0,y,-.02);R.direction.set(Math.sin(a),0,Math.cos(a));let d=0;for(const t of T)if(R.intersectTriangle(t[0],t[1],t[2],false,q))d=Math.max(d,q.distanceTo(R.origin));return clamp(d||.24,.12,.4);};}
function mallaDe(s){let m;s.updateMatrixWorld(true);s.traverse(o=>{if(o.isSkinnedMesh&&!m)m=o;});return m;}
/* cinta que da la vuelta al torso pegada a la ropa: alto(a) da la altura en cada ángulo */
const cinta=(P,rad,alto,ancho,col,sep=.012)=>P.push(rp_pinta(sup(48,2,(u,v,w)=>{const a=u*6.2832,y=alto(a)+(v-.5)*ancho,r=rad(a,y)+sep;w.set(Math.sin(a)*r,y,-.02+Math.cos(a)*r);}),col));
const TORSOS_DET={
  correaje(P,o,rad){for(const s of [-1,1])cinta(P,rad,a=>1.19+s*.2*Math.sin(a),.055,BLANCO);cinta(P,rad,()=>.93,.05,BLANCO,.016);
    const r=rad(0,1.19)+.03;P.push(rp_pinta(new THREE.CylinderGeometry(.036,.036,.014,16).rotateX(1.5708).translate(0,1.19,r-.02),LATON));
    P.push(rp_pinta(new THREE.BoxGeometry(.15,.12,.06).translate(-.2,.84,-.19),CUERO),rp_pinta(new THREE.CylinderGeometry(.025,.025,.01,12).rotateX(1.5708).translate(-.2,.84,-.225),LATON));},
  manta(P,o){ // poncho de listas a lo largo, con cuello abierto y flecos
    const f=(u,v,w)=>{const a=u*6.2832,s=Math.sin(a),c=Math.cos(a),k=Math.pow(v,.75),as=Math.abs(s);
      const h=o.holgado?1.22:1;w.set(s*(.135+.44*k*(h>1?1.08:1)),(h>1?.03:0)+1.55-.07*as*Math.min(1,v*2)-(.62-.2*as)*Math.pow(v,1.35)+.012*Math.sin(a*8)*v,-.02+c*(.145+.19*h*1*Math.sqrt(v)*(h>1?1.15:1)+.02*Math.sin(a*6)*v));return w;};
    const base=new THREE.Color(o.c),q=new THREE.Color(),l=o.grueso?[0x8a5a34,0xe8dcc0,0x5a3822]:[o.c,BLANCO,o.c2];
    P.push(rp_pinta(sup(64,14,f),(p,i)=>{const y=p.getY(i),t=(i/6|0)%64%8;q.set(t<4?l[0]:t===5||t===6?l[2]:l[1]);return q.multiplyScalar(.85+.25*clamp((y-.85)/.65,0,1));}));
    const w=new THREE.Vector3(),cu=[];for(let i=0;i<24;i++){f(i/24,.01,w);cu.push([w.x,w.y,w.z]);}P.push(rp_pinta(tubo(cu,.018,48,true),l[2]));
    for(let i=0;i<72;i++){f(i/72,1,w);P.push(rp_pinta(new THREE.CylinderGeometry(.006,.003,.06,3).translate(w.x,w.y-.025,w.z),i%3?l[0]:l[1]));}},
  coleto(P,o,rad){peto(P,rad,0x8a5a32,o.c2===0xd8432f?.012:.022);for(let i=0;i<5;i++){const y=1.38-i*.1;P.push(rp_pinta(new THREE.SphereGeometry(.014,8,6).translate(0,y,rad(0,y)+.012),LATON));}cinta(P,rad,()=>.9,.06,0x4e301c,.034);},
  coraza(P,o,rad){const c=o.cuero?0x6a4428:0xb4bec8,b=o.cuero?PLATA:LATON;peto(P,rad,c,o.cuero?.016:.035);cinta(P,rad,()=>.88,.035,b,.046);for(const s of [-1,1])for(const y of [1.36,1.1])P.push(rp_pinta(new THREE.SphereGeometry(.017,8,6).translate(s*.12,y,rad(s*.5,y)*.9+.02),b));}
};
TORSOS_DET.charreteras=(P,o,rad)=>{for(const s of [-1,1]){P.push(rp_pinta(new THREE.CylinderGeometry(.075,.08,.022,18).scale(1.15,1,.95).rotateZ(-s*.42).translate(s*.27,1.485,-.03),DORADO));
    for(let i=0;i<11;i++){const a=(i/10-.5)*2.9;P.push(rp_pinta(new THREE.CylinderGeometry(.009,.007,.075,5).rotateZ(s*.12).translate(s*(.275+Math.cos(a)*.085),1.435,-.03+Math.sin(a)*.078),LATON));}}
  TORSOS_DET.correaje(P,o,rad);for(const s of [-1,1])for(let i=0;i<4;i++){const y=1.4-i*.115,x=s*.3;P.push(rp_pinta(new THREE.SphereGeometry(.013,8,6).translate(Math.sin(x)*rad(x,y),y,-.02+Math.cos(x)*rad(x,y)+.006),LATON));}};
TORSOS_DET.makun=(P,o,rad)=>{if(o.grueso)TORSOS_DET.manta(P,{...o,grueso:0,holgado:1,c:0x5a3a2c,c2:0xb03a34});};
TORSOS_DET.cuello=(P,o,rad)=>{ // pañuelo al cuello, amarrado adelante
  const aroC=[];for(let i=0;i<20;i++){const a=i/20*6.2832;aroC.push([Math.sin(a)*.165,1.5-.045*Math.cos(a)+.006*Math.sin(a*5),-.01+Math.cos(a)*.165]);}P.push(rp_pinta(tubo(aroC,.032,48,true),pano(o.c,1.42,1.56,.5)));
  P.push(rp_pinta(sup(12,5,(u,v,w)=>{const a=3.1416+(u-.5)*2.2*(1-v*.92),y=1.5-.24*v;w.set(Math.sin(a)*(rad(a,y)+.015),y,-.02+Math.cos(a)*(rad(a,y)+.018));}).scale(1,1,1),pano(o.c,1.25,1.52,.4)));
  P.push(rp_pinta(new THREE.SphereGeometry(.036,10,8).scale(1.1,.9,.8).translate(0,1.45,.175),o.c));for(const s of [-1,1])P.push(rp_pinta(sup(3,5,(u,v,w)=>w.set(s*(.015+.055*v)+(u-.5)*(.025+.06*Math.sin(v*2.5)),1.44-.13*v,.185+.012*Math.sin(v*4)-.01*v)),pano(o.c,1.3,1.46,.5)));};
const peto=(P,rad,col,sep)=>P.push(rp_pinta(sup(40,12,(u,v,w)=>{const a=u*6.2832,y=.86+v*(.6-.12*Math.abs(Math.sin(a))),r=rad(a,y)+sep*Math.min(1,(1-v)*6+.2);w.set(Math.sin(a)*r,y,-.02+Math.cos(a)*r);}),pano(col,.85,1.45,.45)));
function vestirTorso(root,r,model){if(!TORSOS_DET[r.torso])return;const m=mallaDe(root),k='torso'+model+JSON.stringify(r);
  if(!ROPA_GEO[k]){const P=[];TORSOS_DET[r.torso](P,r,radioTorso(model));if(!P.length)return;const g=rp_junta(P),p=g.attributes.position,B=m.skeleton.bones.map(b=>b.name),id=n=>B.indexOf(n),I=[],W=[],poncho=/manta|makun/.test(r.torso);
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),br=poncho?.7*clamp((Math.abs(x)-.2)/.2,0,1):0,ab=poncho?0:clamp((1.05-y)/.2,0,1);I.push(id('chest'),id('spine'),id(x>0?'upperarml':'upperarmr'),0);W.push((1-br)*(1-ab),(1-br)*ab,br,0);}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g.applyMatrix4(m.bindMatrix.clone().invert());ROPA_GEO[k]=g;}
  const s=new THREE.SkinnedMesh(ROPA_GEO[k],ROPA_MAT);s.bind(m.skeleton,m.bindMatrix);s.position.copy(m.position);s.quaternion.copy(m.quaternion);s.scale.copy(m.scale);s.frustumCulled=false;s.name='ropa_torso';s.userData.ropa=true;m.parent.add(s);}
/* canasto de hierbas a la espalda */
function canastoDetallado(root){const b=root.getObjectByName('chest'),P=[];ESPALDAS.canasto(P,{});const m=new THREE.Mesh(ROPA_GEO.canastoDet||(ROPA_GEO.canastoDet=rp_junta(P)),ROPA_MAT);m.scale.setScalar(.8);m.position.set(0,-.72,.09);m.userData.ropa=m.userData.bordeFino=true;b.add(m);}
/* Barba: una malla que sigue la forma de la cara, más gruesa en el mentón, con mechones. */
const CARA={};
function radioCara(model){if(CARA[model])return CARA[model];let m;const s=MODELS[model].scene;s.updateMatrixWorld(true);s.traverse(o=>{if(o.isSkinnedMesh)m=o;});
  const hb=m.skeleton.bones.findIndex(b=>b.name==='head'),M=new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[hb],m.bindMatrix),p=m.geometry.attributes.position,ix=m.geometry.index,T=[];
  const v=k=>new THREE.Vector3().fromBufferAttribute(p,ix.getX(k)).applyMatrix4(M);
  for(let i=0;i<ix.count;i+=3){const t=[v(i),v(i+1),v(i+2)];if(t.every(q=>q.y>-.08&&q.y<.32&&Math.abs(q.x)<.32&&q.length()<.5))T.push(t);}
  const R=new THREE.Ray(),q=new THREE.Vector3();
  return CARA[model]=(a,y)=>{R.origin.set(0,y,0);R.direction.set(Math.sin(a),0,Math.cos(a));let d=0;for(const t of T)if(R.intersectTriangle(t[0],t[1],t[2],false,q))d=Math.max(d,q.distanceTo(R.origin));return d||.2;};}
function barba(P,col,model,chiva){const cara=radioCara(model),c=new THREE.Color(col),o=new THREE.Color(),nu=44,nv=15,A=chiva?.5:1.62;
  const arriba=a=>{const s=Math.abs(a);return s<.32?.142-.03*s:s<.95?.132-.045*Math.sin((s-.32)/.63*1.5708)+.0*s:.087+.125*Math.min(1,(s-.95)/.5);};
  const g=sup(nu,nv,(u,v,w)=>{const a=(u-.5)*2*A,y1=arriba(a),y0=-.055*Math.max(0,Math.cos(a*.9))+.01,y=y0+(y1-y0)*v,r=cara(a,Math.max(y,.028));
    const orilla=Math.min(v*6,(1-v)*5,(1-Math.abs(u*2-1))*9,1),bx=Math.sin(a)*r,boca=Math.hypot(bx/.062,(y-.098)/.019)-1,m=Math.min(orilla,clamp(boca*1.6,-.6,1));
    const mechon=(Math.sin(a*31+Math.sin(y*47)*1.6)+Math.sin(a*53-y*70)*.7)*.003,e=-.01+m*(.03+.016*(1-v)*Math.max(0,Math.cos(a)))+(m>0?mechon*m:0),R=r+e-(y<.028?(.028-y)*.9:0);w.set(Math.sin(a)*R,y,Math.cos(a)*R);});
  let n=0;P.push(rp_pinta(g,(p,i)=>{const x=p.getX(i),z=p.getZ(i);n=(n*31+7)%53;return o.copy(c).multiplyScalar(.88+.12*Math.sin(Math.atan2(x,z)*31+Math.sin(p.getY(i)*47)*1.6)+(n/53-.5)*.14);}));}
function colgarDetalle(b,k,arma){if(!ROPA_GEO[k]){const P=[];arma(P);ROPA_GEO[k]=rp_junta(P);}const m=new THREE.Mesh(ROPA_GEO[k],ROPA_MAT);m.name='ropa_det';m.userData.ropa=m.userData.bordeFino=true;b.add(m);return m;}
function vestirDetallado(root,r,model){const b=root.getObjectByName('head');if(!b)return;
  if(GORROS_DET[r.gorro])colgarDetalle(b,'det'+JSON.stringify(r),P=>GORROS_DET[r.gorro](P,r));
  vestirTorso(root,r,model);if(r.espalda==='canasto')canastoDetallado(root);
  if(r.barba)colgarDetalle(b,'barba'+model+r.barba+(r.chiva||'')+(r.rostro?r.rostro.r:''),P=>{barba(P,r.barba,model,r.chiva);barbaRostro(P,model,r.rostro);}).userData.sinBorde=true;}
/* Los mismos gorros en los personajes comunes, agrandados a su cabeza. */
const gorroNuevo=r=>!!GORROS_DET[r.gorro];
function gorroGrande(b,r){const m=colgarDetalle(b,'det'+JSON.stringify(r),P=>GORROS_DET[r.gorro](P,r));m.scale.setScalar(1.95);m.position.y=.7-.35*1.95;}
/* Soldados: el modelo de O'Higgins con otro uniforme, pelo, gorro y bigote. */
const uniforme=(casaca,vivos,pelo)=>[{h:[0,.09],sMin:.25,lMax:.5,solo:[0,.262],to:pelo,l:0,no:[.225,.165,.28,.2135]}/* la nariz no se tiñe */,...(casaca?[{h:[.54,.74],sMin:.2,solo:[.262,1],to:casaca,l:.02}]:[]),...(vivos?[{h:[.86,1],sMin:.25,solo:[.262,1],to:vivos,l:0},{h:[0,.035],sMin:.5,lMax:.6,solo:[.262,1],to:vivos,l:0}]:[])];
const NEGRO_P=0x6a5a50,CASTANO=0xa8744c,GRIS_P=0xe4e0da,ROJO=0xe8343c,AZUL_M=0x4a5a9c;
const oficial=(esc,pluma,mas)=>Object.assign({gorro:'bicornio',c2:ORO,esc,pluma},mas);
const SOLDADOS={
  'Dragón':{model:'OHiggins',rules:uniforme(ROJO,AZUL_M,NEGRO_P),weapon:'sword',ropa:oficial(ESC_R,0xf0c04a,{barba:0x2a2020}),h:1.82},
  figueroa:{model:'OHiggins',rules:uniforme(ROJO,AZUL_M,GRIS_P),weapon:'sword',shield:'Round_Shield',ropa:oficial(ESC_R,0xd22c34,{barba:0xb8b2aa}),h:1.9},
  ruiz:{model:'OHiggins',rules:uniforme(ROJO,AZUL_M,CASTANO),weapon:'halberd',ropa:{gorro:'chaco',c:0xb02a33,c2:ORO,esc:ESC_R,pluma:0xf0c04a,pluma2:0xd22c34,barba:0x4a3020},h:1.86},
  boss_patriotas:{model:'OHiggins',rules:uniforme(ROJO,AZUL_M,GRIS_P),weapon:'sword',ropa:oficial(ESC_R,0xd22c34,{barba:0xb8b2aa}),h:3.1},
  boss_mapuche:{model:'OHiggins',rules:uniforme(ROJO,AZUL_M,NEGRO_P),weapon:'sword',shield:'Badge_Shield',ropa:oficial(ESC_R,0xf0c04a,{barba:0x2a2020}),h:3.1},
  boss_realistas:{model:'OHiggins',rules:uniforme(0,0,NEGRO_P),weapon:'halberd',ropa:oficial(ESC_P,0x4a86ea,{barba:0x2a2020}),h:3.1}};
const GUARDIAS={centinela:SOLDADOS['Dragón'],artillero:{...SOLDADOS['Dragón'],rules:uniforme(ROJO,AZUL_M,CASTANO),ropa:oficial(ESC_R,0xf0c04a)},
  capitan:{model:'OHiggins',rules:uniforme(0x68c8d8,0,GRIS_P),ropa:oficial(ESC_R,0xf6f2ea),h:1.85},
  maestro:{model:'OHiggins',rules:uniforme(0x8a8a98,0,GRIS_P),weapon:'sword',ropa:{barba:0xb8b2aa},h:1.85}};
/* ===== Patria Vieja: c5_aspecto.js ===== */
/* =========================================================
   ASPECTO DEL JUGADOR: piel, pelo, ojos, barba, gorro, color de la ropa y estatura.
   CUERPOS es la ficha de cada modelo. Para enchufar un modelo nuevo basta con agregar su ficha aquí.
     det     modelo detallado: textura con el frente a la izquierda y la espalda a la derecha
     k, y    escala y altura de los peinados sobre la cabeza (medidas de la cabeza detallada)
     craneo  [ancho, alto, fondo, altura del centro, centro en z] sin pelo
     frente  altura donde nace el pelo
     ojos    centro de cada iris en la textura (0 a 1) y su radio
     es      dice qué es cada punto de la textura: 'piel', 'pelo', 'cinta' o nada (h,s,v de 0 a 1)
     nat     colores propios del modelo
   ========================================================= */
const celdas=(h,s,v,x,y)=>y<.25?(x<.125?'piel':x<.25?'pelo':x<.375?'ojo':0):0;
const CUERPOS={
  Mage:{k:1.95,y:.0,craneo:[.247,.262,.25,.245,0],frente:.335,es:celdas,nat:{piel:0xf6c3a0,pelo:0x2a2628,ojos:0x1c2226}},
  Rogue:{k:1.95,y:.0,craneo:[.247,.262,.25,.245,0],frente:.335,es:celdas,nat:{piel:0xf6c3a0,pelo:0x4a2c1c,ojos:0x1c2226}},
  Mapuche:{det:1,k:1,y:0,craneo:[.222,.285,.225,.31,.012],frente:.425,ojos:[[.221,.17],[.281,.17],.0105],
    es:(h,s,v,x,y)=>{if(y<.34&&v<.42&&(s<.3||v<.16))return'pelo';if(y<.215&&(x>.5||y<.142)&&(h>.93||h<.02||s<.3)&&v>.3)return'cinta';return h>.005&&h<.105&&s>.28&&s<.8&&v>.45&&(y<.34||Math.abs(x%.5-.25)>.1&&y>.38)?'piel':0;},
    nat:{piel:0xc98a60,pelo:0x23201f,ojos:0x2e1c14},base:{o:1,r:1,j:4,q:1,n:2,m:5}},
  Vecino:{det:1,k:1,y:0,craneo:[.215,.29,.222,.33,-.005],frente:.402,ovalo:[.196,.165,.215],ojos:[[.22,.171],[.28,.172],.0115],
    es:(h,s,v,x,y)=>{const u=Math.abs(x%.5-.25);if(y>.12&&y<.156&&x<.5&&u>.008&&u<.06&&(v<.6||v<.85&&(h>.92||h<.035)))return'pelo';if(y<.262&&v<.5&&h<.13&&s>.15&&!(x<.5&&y>.185&&u<.042))return'pelo';return(y<.31||u<.035&&y<.36&&x<.5||u>.11&&y>.55&&y<.87)&&(h<.11||h>.97)&&s>.12&&s<.72&&v>.42?'piel':0;},
    nat:{piel:0xdca888,pelo:0x4a3524,ojos:0x5a3820},
    base:{p:7,h:9,c:1,o:1,r:1,j:4,q:1,n:2,m:5}}/* cara inicial de los hombres: redonda, cejas gruesas y sonrisa grande */
};
/* 0 siempre es «como viene el modelo», para que las partidas antiguas se vean igual. Los números se guardan: agregar solo al final. */
const PIELES=[0,0xf3cdb0,0xe2ae86,0xc98d62,0xa66c46,0x7d4d32,0x5a3625,0xd8a47c];
const PELOS=[0,0x2b2529,0x3b261b,0x6e4527,0xa2582b,0xc99a4c,0xb9b4ae];
const OJOS=[0,0x4a2a16,0x8a5a26,0x4f7a3a,0x3f7fb8,0x6f7f8c];
const TELAS=[0,0xb3262f,0xe07b2a,0xe2b23c,0x3f8a4a,0x1f8f96,0x2f62c8,0x6d48a8,0xd05a8c,0x6b5140,0x3a3f4a];
const PEINADOS=[['propio','Natural'],['corto','Corto'],['lado','De lado'],['rulos','Rulos'],['cola','Cola baja'],['melena','Melena'],['trenza','Trenza'],['trenzas','Dos trenzas'],['mono','Moño'],['parado','Parado'],['chasquilla','Chasquilla']];
const BARBAS=[['','Sin barba'],['barba','Barba'],['chiva','Chiva']];
const GORRAS={criollo:[['','De tu clase'],['nada','Sin gorro'],['panuelo','Pañuelo'],['bonete','Bonete']],mapuche:[['','De tu clase'],['nada','Sin cintillo'],['trarilonko','Trarilonko'],['trariplata','De plata']]};
const CONTEXTURAS=['Mediana','Delgada','Fuerte'];
const ESTATURAS=['Mediana','Baja','Alta'],ESTATURA=[1,.94,1.06];
/* x: personaje listo (0 = ninguno, 1 = el arquero homenaje) */
const AP_MAX={x:2,p:PIELES.length,h:PEINADOS.length,c:PELOS.length,o:OJOS.length,b:BARBAS.length,g:4,t:TELAS.length,e:3,w:3};
/* deja solo números conocidos: sirve para partidas antiguas y para lo que mandan otros jugadores */
function limpiaAp(a){const o={};for(const k in AP_MAX){const v=a&&a[k];o[k]=Number.isInteger(v)&&v>=0&&v<AP_MAX[k]?v:0;}return o;}
/* el aspecto propio de un modelo (base) reemplaza a los 0: así cambia su cara sin tocar lo que se guarda */
const conBase=(model,ap)=>{const B=CUERPOS[model]&&CUERPOS[model].base,o={...ap};if(B)for(const k in B)if(!o[k])o[k]=B[k];return o;};
const natDe=model=>{const C=CUERPOS[model],B=C.base||{};return{piel:B.p?PIELES[B.p]:C.nat.piel,pelo:B.c?PELOS[B.c]:C.nat.pelo,ojos:B.o?OJOS[B.o]:C.nat.ojos};};
const rgbDe=hex=>[hex>>16&255,hex>>8&255,hex&255];

/* ---------- Colores: se tiñe conservando las sombras pintadas ---------- */
function tintar(o,d,S,model,t){const C=CUERPOS[model];if(!C)return;const piel=t.piel&&rgbDe(t.piel),pelo=t.pelo&&rgbDe(t.pelo),ojos=t.ojos&&rgbDe(t.ojos),np=rgbDe(C.nat.piel),ref=C.det?(rgbDe(C.nat.pelo).reduce((a,b)=>a+b)/765):.25,peloN=pelo||rgbDe(C.nat.pelo);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const q=(j*S+i)*4,r=o[q],g=o[q+1],b=o[q+2],M=Math.max(r,g,b),m=Math.min(r,g,b),c=M-m,x=i/S,y=j/S;
    if(C.det&&ojos){let dentro=9;for(const e of [C.ojos[0],C.ojos[1]])dentro=Math.min(dentro,Math.hypot(x-e[0],y-e[1])/C.ojos[2]);
      if(dentro<1){if(M<165&&dentro>.36){const k=clamp(.45+M/170,.5,1.25)*(dentro>.84?.55:1);for(let z=0;z<3;z++)d[q+z]=Math.min(255,ojos[z]*k);}continue;}}
    else if(C.det&&C.ojos.slice(0,2).some(e=>Math.hypot(x-e[0],y-e[1])<C.ojos[2]*1.5))continue;
    const h=c?(M===r?((g-b)/c+6)%6:M===g?(b-r)/c+2:(r-g)/c+4)/6:0,q2=C.es(h,M?c/M:0,M/255,x,y);if(!q2)continue;
    if(q2==='piel'){if(piel){const f=C.det?clamp((M/255-.4)/.1,0,1):1;for(let z=0;z<3;z++)d[q+z]=o[q+z]*(1-f+f*piel[z]/np[z]);}}
    else if(q2==='pelo'){if(t.manta&&y>.27){const w=rgbDe(t.manta);for(let z=0;z<3;z++)d[q+z]=w[z]*.6;}else if(pelo){const l=(r+g+b)/765,k=clamp(C.det?.72+(l-ref)*2.4:.65+l*1.6,.4,1.6);for(let z=0;z<3;z++)d[q+z]=Math.min(255,pelo[z]*k);}}
    else if(q2==='cinta'){if(t.cinta){const w=t.cinta==='piel'?(piel||np):peloN,k=t.cinta==='piel'?.97:.8+.12*Math.sin(x*520);for(let z=0;z<3;z++)d[q+z]=w[z]*k;}}
    else if(q2==='ojo'&&ojos)for(let z=0;z<3;z++)d[q+z]=ojos[z]*.5;}}

/* ---------- Cabeza sin el pelo del modelo: esos puntos se recogen al cráneo ---------- */
const SINPELO={};
function sinPelo(root,model){const C=CUERPOS[model];root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isSkinnedMesh||o.userData.ropa||!C.det&&!/Head/.test(o.name))return;const key=model+o.name;
    if(!SINPELO[key]){const S=512,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d',{willReadFrequently:true});let img;MODELS[model].scene.traverse(q=>{if(q.isMesh&&q.material.map&&!img)img=q.material.map.image;});x.drawImage(img,0,0,S,S);const D=x.getImageData(0,0,S,S).data;
      const hb=o.skeleton.bones.findIndex(b=>b.name==='head'),M=new THREE.Matrix4().multiplyMatrices(o.skeleton.boneInverses[hb],o.bindMatrix),Mi=M.clone().invert(),g=o.geometry.clone(),P=g.attributes.position,U=g.attributes.uv,I=g.attributes.skinIndex,W=g.attributes.skinWeight,A=new Float32Array(P.count*3),v=new THREE.Vector3(),[rx,ry,rz,cy,cz]=C.craneo,K=C.k,mov=new Uint8Array(P.count),B=new Float32Array(P.count*3);
      for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);let w=0;for(let k=0;k<4;k++)if(I.getComponent(i,k)===hb)w+=W.getComponent(i,k);
        if(w>.35||C.det){const X=clamp(U.getX(i),0,.999),Y=clamp(U.getY(i),0,.999),q=((Y*S|0)*S+(X*S|0))*4,r=D[q],G=D[q+1],b=D[q+2],mx=Math.max(r,G,b),c=mx-Math.min(r,G,b),h=c?(mx===r?((G-b)/c+6)%6:mx===G?(b-r)/c+2:(r-G)/c+4)/6:0,e=C.es(h,mx?c/mx:0,mx/255,X,Y);
          v.applyMatrix4(M).divideScalar(K);v.y-=C.y;
          const cara=v.z>.13&&v.y<(C.det?C.rostro.ceja[1]+.035:C.frente-.04)&&Math.abs(v.x)<.2&&v.y>.0;/* cejas y ojos se quedan */
          if((e==='pelo'||e==='cinta'||!e&&w>.6&&(!C.det||v.y>.12))&&v.y>-.4&&Math.abs(v.x)<.34&&!cara){mov[i]=1;if(v.y<.1){const l=Math.hypot(v.x,v.z)||1,R=.115;if(l>R){v.x*=R/l;v.z*=R/l;}v.y=Math.max(v.y,-.02);}
            else{const dx=v.x/rx,dy=(v.y-cy)/ry,dz=(v.z-cz)/rz,l=Math.hypot(dx,dy,dz);if(l>1){v.x/=l;v.y=cy+(v.y-cy)/l;v.z=cz+(v.z-cz)/l;}}}
          if(C.ovalo&&w>.5&&v.z>-.03&&v.y<C.ovalo[1]&&v.y>-.06){/* mandíbula redonda, sin el bulto de las patillas */const [ow,oy,oh]=C.ovalo,lim=ow*Math.sqrt(Math.max(.2,1-((v.y-oy)/oh)**2)),e=Math.abs(v.x)-lim;if(e>0)v.x=Math.sign(v.x)*(lim+e*.15);}
          if(C.det&&!mov[i]&&v.z>.05&&v.y>C.rostro.ceja[1]+.03){/* frente lisa, sin los rizos del modelo */const l=Math.hypot(v.x/rx,(v.y-cy)/ry,(v.z-cz)/rz),k=clamp((v.y-C.rostro.ceja[1]-.03)/.04,0,1);if(l>1){const e=1+(1/l-1)*k;v.x*=e;v.y=cy+(v.y-cy)*e;v.z=cz+(v.z-cz)*e;}}
          v.toArray(B,i*3);v.y+=C.y;v.multiplyScalar(K).applyMatrix4(Mi);}
        v.toArray(A,i*3);}
      if(C.det){/* los puntos vecinos que quedaron afuera se acercan, para que no asomen picos */
        const id={},gr=new Int32Array(P.count),ix=g.index;let n=0;for(let i=0;i<P.count;i++){const k=P.getX(i)+','+P.getY(i)+','+P.getZ(i);gr[i]=id[k]??(id[k]=n++);}
        const pos=[],fijo=new Uint8Array(n).fill(1),movido=new Uint8Array(n),vec=Array.from({length:n},()=>new Set());
        for(let i=0;i<P.count;i++){const q=gr[i];if(!pos[q]||mov[i])pos[q]=[B[i*3],B[i*3+1],B[i*3+2]];if(mov[i])movido[q]=1;}
        for(let i=0;i<ix.count;i+=3){const a=gr[ix.getX(i)],b=gr[ix.getX(i+1)],c=gr[ix.getX(i+2)];vec[a].add(b).add(c);vec[b].add(a).add(c);vec[c].add(a).add(b);}
        let borde=movido;for(let k=0;k<2;k++){const m=new Uint8Array(borde);for(let q=0;q<n;q++)if(borde[q])for(const o of vec[q]){const p=pos[o];if(!m[o]&&p[1]<.16&&p[1]>-.16&&Math.hypot(p[0],p[2])<.32&&!(p[2]>.07&&Math.abs(p[0])<.17)){m[o]=1;fijo[o]=0;}}borde=m;}
        for(let k=0;k<14;k++)for(let q=0;q<n;q++)if(!fijo[q]){const s=[0,0,0];for(const o of vec[q])for(let z=0;z<3;z++)s[z]+=pos[o][z];for(let z=0;z<3;z++)pos[q][z]=s[z]/vec[q].size;}
        for(let i=0;i<P.count;i++){const q=gr[i];if(fijo[q]&&!movido[q])continue;v.fromArray(pos[q]);v.y+=C.y;v.multiplyScalar(K).applyMatrix4(Mi).toArray(A,i*3);}}
      if(C.det){/* luz pareja en la cara: las normales siguen un óvalo, y la nariz conserva parte de las suyas */const N=g.attributes.normal.clone(),n=new THREE.Vector3(),R=C.rostro,yc=(R.ceja[1]+R.menton)/2;
        for(let i=0;i<P.count;i++){v.fromArray(A,i*3).applyMatrix4(M).divideScalar(K);const k=clamp((v.y-R.menton+.005)/.03,0,1)*clamp((v.z+.06)/.06,0,1)*(Math.abs(v.x)>.25?0:1);let w=0;for(let j=0;j<4;j++)if(I.getComponent(i,j)===hb)w+=W.getComponent(i,j);if(!k||w<.5)continue;
          const nar=Math.exp(-((v.x/.06)**2)-((v.y-R.nariz)/.06)**2);n.fromBufferAttribute(N,i);v.set(v.x/.05,(v.y-yc)/.09,(v.z+.05)/.055).normalize().transformDirection(Mi);n.lerp(v,k*(.92-.45*nar)).normalize();N.setXYZ(i,n.x,n.y,n.z);}
        g.setAttribute('normal',N);}
      g.setAttribute('position',new THREE.BufferAttribute(A,3));SINPELO[key]=g;}
    o.geometry=SINPELO[key];});}

/* ---------- Peinados ---------- */
const PELO_MAT=new Map();
const peloMat=col=>{if(!PELO_MAT.has(col))PELO_MAT.set(col,new THREE.MeshToonMaterial({color:col,vertexColors:true,gradientMap:GRAD,side:THREE.DoubleSide}));return PELO_MAT.get(col);};
/* mechas: vetas claras y oscuras según el ángulo, con la raíz más oscura */
const EJE={caida:(x,y,z)=>Math.atan2(x,z),atras:(x,y,z,cy)=>Math.atan2(x,Math.max(.02,y-cy+.16)),lados:(x,y,z,cy)=>Math.atan2(z,Math.max(.02,y-cy+.2))};
const vetas=(n=26,k=.22,dir='caida',cy=.3)=>{const c=new THREE.Color();return(p,i)=>{const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,a=EJE[dir](x,y,z,cy);if(dir==='lados'&&Math.abs(x)<.012&&z>-.06&&y>cy)return c.setScalar(.42);/* partidura */return c.setScalar(clamp(.86+k*Math.sin(a*n+(dir==='caida'?y*9:0))*.5+.22*(y-.25),.55,1.2));};};
/* mechón: tubo aplanado que se afina, siguiendo una curva */
function mechon(P,pts,w,gr=.45,n=8,pico=0){const cur=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),t=new THREE.Vector3(),q=new THREE.Vector3(),l=new THREE.Vector3(),nn=new THREE.Vector3(),fuera=new THREE.Vector3();
  P.push(rp_pinta(sup(6,n,(u,v,o)=>{const s=1-v;cur.getPoint(s,q);cur.getTangent(s,t);fuera.set(q.x,q.y-.3,q.z).normalize();l.crossVectors(t,fuera).normalize();nn.crossVectors(l,t).normalize();const a=u*6.2832,R=w*(pico?Math.pow(1-s,.7):Math.pow(Math.max(0,1-s*s),.6))+.002;o.copy(q).addScaledVector(l,Math.cos(a)*R).addScaledVector(nn,Math.sin(a)*R*gr);}),vetas(9,.16)));}
/* casco de pelo: cubre el cráneo desde la línea del pelo hacia arriba. grosor(a,f): a es el ángulo (0 al frente), f la altura de 0 a 1 */
function casco(P,E,grosor,{raya=0,largo=null,n=26,k=.22,dir='caida',surco=.005}={}){const [rx,ry,rz,cy,cz]=E.craneo;
  const orilla=a=>{const s=Math.abs(a),pts=[[0,E.frente],[.45,E.frente+.004],[.85,E.frente-.035],[1.1,E.frente-.12],[1.22,E.frente-.215],[1.36,E.frente-.2],[1.62,E.frente-.17],[1.95,E.frente-.23],[2.3,E.frente-.33],[3.15,E.frente-.385]];
    for(let i=1;i<pts.length;i++)if(s<=pts[i][0]){const t=(s-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);return pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t*t*(3-2*t);}return pts[pts.length-1][1];};
  const punto=(a,f,w,extra=0)=>{const y0=orilla(a),p0=Math.asin(clamp((y0-cy)/ry,-.98,.98)),p=p0+(1.5708-p0)*f,g=E.bajo&&f>.12?Math.min(.012,grosor(a,f)):grosor(a,f),e=Math.min(1,f*9+.12),ca=Math.cos(p),sp=Math.sin(p),G=g*e+.008+extra+(dir==='caida'?0:surco*e*Math.sin(n*EJE[dir](Math.sin(a)*ca*rx,cy+sp*ry,Math.cos(a)*ca*rz,cy))),bajo=p<0?1:0,R=bajo?Math.max(ca,.8):ca;
    const hun=raya&&!E.bajo?.018*Math.exp(-Math.pow((a-raya)*7*Math.max(.25,ca),2))*(f>.02?1:0):0;
    w.set(Math.sin(a)*R*(rx+G-hun),cy+Math.sin(p)*(ry+G-hun),cz+Math.cos(a)*R*(rz+G-hun));return w;};
  P.push(rp_pinta(sup(104,26,(u,v,w)=>punto((u-.5)*6.2832,v,w)),vetas(n,k,dir,cy)));
  if(largo){const A=largo.desde,w0=new THREE.Vector3();for(const s of [0]){P.push(rp_pinta(sup(64,14,(u,v,w)=>{const a=A+u*(6.2832-2*A),aa=a>3.1416?a-6.2832:a;punto(aa,.1,w0);const t=1-v,y1=largo.y+largo.onda*Math.sin(aa*13)*.5,yy=w0.y+(y1-w0.y)*t,l=Math.hypot(w0.x,w0.z-cz)||1,abre=1+(.03+largo.abre*Math.sin(t*2.4)+.012*Math.sin(aa*n))/l;w.set(w0.x*abre,yy,cz+(w0.z-cz)*abre);}),vetas(n,k)));}}
  return punto;}
function trenza(P,pts,r,n=11){const cur=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),q=new THREE.Vector3();for(let i=0;i<n;i++){const t=i/(n-1),R=r*(1-.35*t);cur.getPoint(t,q);for(const s of [-1,1])P.push(rp_pinta(new THREE.SphereGeometry(R,9,7).scale(.95,1.25,.8).rotateZ(s*.65).translate(q.x+s*R*.55,q.y+(s>0?R*.35:0),q.z),(p,k)=>new THREE.Color().setScalar(.78+.22*((k/3|0)%3)/2)));}return cur.getPoint(1);}
const CINTA_PELO=0xb3262f;
const PEINAR={
  corto(P,E){const pt=casco(P,E,(a,f)=>.02+.022*Math.sin(f*2.6));if(E.bajo)return;const w=new THREE.Vector3(),q=new THREE.Vector3(),m=new THREE.Vector3();
    /* mechones cortos en capas, peinados hacia adelante y un poco al lado; el flequillo apenas pasa la línea del pelo */
    for(let j=0;j<5;j++){const N=[13,13,11,9,6][j];for(let i=0;i<N;i++){const a=(i+.5*(j%2)-(N-1)/2)*(6.2832/N),fr=Math.abs(a)<1.1,f=[.24,.4,.56,.72,.88][j],t=fr?[.015,.16,.33,.5,.66][j]:[.05,.18,.34,.5,.66][j];
      pt(a,f,w,.004);pt(a+.1,(f+t)/2,m,.034+.006*Math.sin(i*2.3));pt(a+.2,t,q,fr&&j===0?.03:.016);mechon(P,[[w.x,w.y,w.z],[m.x,m.y,m.z],[q.x,q.y-(j===0&&fr?.012*(1+Math.sin(i*4)):0),q.z]],.062-.004*j,.38,7);}}},
  /* corto a los lados y arriba peinado hacia arriba, en puntas gruesas */
  parado(P,E){const pt=casco(P,E,(a,f)=>.006+.02*Math.min(1,f*1.5),{n:46,k:.14,surco:.002});if(E.bajo)return;const w=new THREE.Vector3(),c=new THREE.Vector3(0,E.craneo[3],E.craneo[4]),d=new THREE.Vector3();
    for(let j=0;j<6;j++){const N=[19,19,17,14,10,5][j],f=[.1,.32,.47,.62,.77,.92][j];for(let i=0;i<N;i++){const a=(i+.5*(j%2)-(N-1)/2)*(6.2832/N),fr=Math.max(0,Math.cos(a));if(j<2&&fr<.62)continue;/* los lados van cortos */const s=Math.sin(i*5.1+j*2.7),lado=1-fr*.6,L=(.062+.028*fr+.014*s)*(j===0?.8:1);
      pt(a,f,w,-.012);d.copy(w).sub(c).normalize();d.y+=.35+.75*fr;d.x+=.22+.16*s;d.z+=.18;d.normalize();const m=w.clone().addScaledVector(d,L*.55),q=w.clone().addScaledVector(d,L);q.x+=.012;q.z-=.012*lado;mechon(P,[[w.x,w.y,w.z],[m.x,m.y,m.z],[q.x,q.y,q.z]],.037,.6,7,1);}}},
  lado(P,E){const pt=casco(P,E,(a,f)=>.026+.024*Math.sin(Math.min(1,f*1.2)*2.4)+.012*Math.sin(a+.6)*(1-f),{raya:.6,n:24,dir:'lados'});if(E.bajo)return;const w=new THREE.Vector3(),q=new THREE.Vector3(),r=new THREE.Vector3();
    for(let i=0;i<7;i++){pt(.56,.1+i*.075,w,.004);pt(-.2-i*.13,.13+i*.06,q,.024);pt(-.98-i*.13,.04+i*.03,r,.018);mechon(P,[[w.x,w.y,w.z],[q.x,q.y,q.z],[r.x,r.y,r.z]],.05,.4,10);}
    for(let i=0;i<4;i++){pt(.66,.12+i*.13,w,.004);pt(.95+i*.05,.16+i*.06,q,.022);pt(1.25+i*.12,.03,r,.012);mechon(P,[[w.x,w.y,w.z],[q.x,q.y,q.z],[r.x,r.y,r.z]],.045,.4);}},
  rulos(P,E){const pt=casco(P,E,()=>.022);const w=new THREE.Vector3(),n=130;let s=7;const az=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<n;i++){const f=1-Math.sqrt((i+.5)/n),a=((i*2.39996)%6.2832)-3.1416;if(E.bajo&&f>.1)continue;pt(a,Math.max(.035,f),w,.018+az()*.014);const r=.032+az()*.02;
      P.push(rp_pinta(new THREE.TorusGeometry(r*.72,r*.55,6,9).rotateX(az()*6).rotateY(az()*6).translate(w.x,w.y,w.z),(p,k)=>new THREE.Color().setScalar(.74+.4*clamp((p.getY(k)-w.y)/r*.5+.5,0,1)*.8)));}},
  cola(P,E){casco(P,E,(a,f)=>.022+.014*Math.sin(f*3),{n:24,dir:'atras',surco:.007});const z=E.craneo[4]-E.craneo[2],y=E.frente-.33;
    for(const s of [-1,0,1])mechon(P,[[s*.02,y+.03,z-.01],[s*.045,y-.05,z-.075],[s*.035,y-.17,z-.075],[s*.012,y-.27,z-.05]],.05,.8,12);
    P.push(rp_pinta(new THREE.TorusGeometry(.04,.02,7,14).rotateX(1.2).translate(0,y-.0,z-.035),CINTA_PELO));for(const s of [-1,1])P.push(rp_pinta(new THREE.SphereGeometry(.035,8,6).scale(1.3,.7,.4).rotateZ(s*.4).translate(s*.05,y+.005,z-.055),CINTA_PELO));},
  melena(P,E){const y=E.frente,pt=casco(P,E,(a,f)=>.026+.02*Math.sin(f*2.7),{raya:.0001,largo:{desde:1.0,y:y-.52,abre:.04,onda:.03},n:22});if(E.bajo)return;const w=new THREE.Vector3(),q=new THREE.Vector3(),r=new THREE.Vector3();
    for(const s of [-1,1])for(let i=0;i<4;i++){pt(s*.1,.1+i*.14,w,.0);pt(s*(.62+i*.08),.12+i*.09,q,.016);pt(s*(1.04+i*.1),.03,r,.014);mechon(P,[[w.x,w.y,w.z],[q.x,q.y,q.z],[r.x,r.y,r.z],[r.x*1.03,r.y-.13,r.z*.98]],.05,.32,12);}},
  trenza(P,E){casco(P,E,(a,f)=>.02+.014*Math.sin(f*3),{raya:.0001,n:24,dir:'lados',surco:.006});const z=E.craneo[4]-E.craneo[2],y=E.frente-.33,f=trenza(P,[[0,y+.04,z-.0],[0,y-.06,z-.06],[0,y-.22,z-.075],[0,y-.42,z-.06]],.046,10);
    P.push(rp_pinta(new THREE.TorusGeometry(.026,.013,6,12).rotateX(1.57).translate(f.x,f.y-.035,f.z),CINTA_PELO));mechon(P,[[f.x,f.y-.03,f.z],[f.x,f.y-.07,f.z-.005],[f.x,f.y-.11,f.z+.005]],.035,.8);},
  trenzas(P,E){casco(P,E,(a,f)=>.02+.014*Math.sin(f*3),{raya:.0001,n:24,dir:'lados',surco:.006});const X=E.craneo[0],y=E.frente-.25;
    for(const s of [-1,1]){const f=trenza(P,[[s*(X+.0),y+.04,-.04],[s*(X+.035),y-.06,.02],[s*(X-.01),y-.2,.1],[s*(X-.04),y-.36,.17]],.038,10);P.push(rp_pinta(new THREE.TorusGeometry(.022,.012,6,12).rotateX(1.57).translate(f.x,f.y-.03,f.z),CINTA_PELO));mechon(P,[[f.x,f.y-.02,f.z],[f.x,f.y-.06,f.z],[f.x,f.y-.09,f.z+.005]],.03,.8);}},
  mono(P,E){casco(P,E,(a,f)=>.022+.016*Math.sin(f*3),{n:24,dir:'atras',surco:.007});const z=E.craneo[4]-E.craneo[2],y=E.bajo?E.frente-.22:E.frente+.02,q=new THREE.Color();
    P.push(rp_pinta(sup(28,14,(u,v,w)=>{const a=u*6.2832,b=(v-.5)*3.1416,R=.088*(1+.06*Math.sin(a*5+b*4));w.set(Math.cos(b)*Math.cos(a)*R,y+Math.cos(b)*Math.sin(a)*R,z-.045+Math.sin(b)*R*.8);}),(p,i)=>{const a=Math.atan2(p.getY(i)-y,p.getX(i)),l=Math.hypot(p.getY(i)-y,p.getX(i));return q.setScalar(.84+.2*Math.sin(a*3+l*60));}));
    P.push(rp_pinta(new THREE.TorusGeometry(.062,.014,6,20).translate(0,y,z-.0),CINTA_PELO));}
};
function peinar(root,def){const C=CUERPOS[def.model],e=def.peinado;if(!C||!PEINAR[e])return;sinPelo(root,def.model);const b=root.getObjectByName('head');if(!b)return;
  const r=def.ropa||{},bajo=!!r.gorro&&r.gorro!=='trarilonko',k='pelo'+def.model+e+bajo;
  if(!ROPA_GEO[k]){const P=[];PEINAR[e](P,{craneo:C.craneo,frente:C.frente,bajo});ROPA_GEO[k]=rp_junta(P);}
  const m=new THREE.Mesh(ROPA_GEO[k],peloMat(def.colorPelo??C.nat.pelo));m.scale.setScalar(C.k);m.position.y=C.y*C.k;m.name='pelo';m.userData.bordeFino=true;m.userData.pelo=true;b.add(m);}
/* trarilonko sobre los peinados de los modelos detallados: tejido, o de plata con colgantes */
GORROS_DET.trarilonko=(P,o)=>{const Y=.405,rx=.262*(o.ancho||1),rz=.27*(o.ancho||1);const nu=112,nv=6;let k=0;P.push(rp_pinta(sup(nu,nv,(u,v,w)=>{const a=u*6.2832;w.set(Math.sin(a)*rx,Y+(v-.5)*.066,.004+Math.cos(a)*rz);}),()=>{const t=k++>>1,c=t%nu,j=t/nu|0;/* zigzag tejido */return o.plata?PLATA:Math.abs(j-Math.abs(c%8-4)*1.1-.6)<1.1?BLANCO:0xc22f36;}));
  for(const s of [-1,1]){const pts=[];for(let i=0;i<32;i++){const a=i/32*6.2832;pts.push([Math.sin(a)*(rx+.002),Y+s*.033,.004+Math.cos(a)*(rz+.002)]);}P.push(rp_pinta(tubo(pts,.007,64,true),o.plata?PLATA:0x8a1f28));}
  if(o.plata)for(let i=0;i<9;i++){const a=(i-4)*.26;P.push(rp_pinta(new THREE.CylinderGeometry(.021,.021,.007,12).rotateX(1.5708).rotateY(a).translate(Math.sin(a)*(rx+.012),Y-.055,.004+Math.cos(a)*(rz+.012)),PLATA));}
  else for(const s of [-1,1])P.push(rp_pinta(new THREE.BoxGeometry(.03,.15,.01).rotateZ(s*.14).translate(s*.025,Y-.09,-rz-.012),0xc22f36));};

/* ---------- Une el aspecto elegido con la ropa de la clase ---------- */
function conAspecto(L,fac,gen,ap){const C=CUERPOS[L.model];if(!C||!ap&&!C.base)return L;ap=conBase(L.model,limpiaAp(ap));L=Object.assign({},L);const r=L.ropa=Object.assign({},L.ropa),M=fac==='mapuche',de=(M?GORRAS.mapuche:GORRAS.criollo)[ap.g][0],t={};
  if(ap.t){const c=TELAS[ap.t],cr=C.det&&M?new THREE.Color(c).lerp(new THREE.Color(0xffffff),.38).getHex():c;/* la manta es oscura de base */L.rules=(L.rules||[]).map((q,i)=>i<(C.det?2:1)?{...q,to:cr}:q);r.c=c;if(r.c2===c)r.c2=BLANCO;}
  if(de){delete r.plata;r.gorro=de==='nada'?undefined:de==='trariplata'?'trarilonko':de;if(de==='trariplata')r.plata=1;}
  const suelto=PEINADOS[ap.h][0];
  if(C.det&&M){/* este modelo trae el trarilonko tejido pintado sobre el pelo */if(suelto!=='propio'){t.cinta='piel';if(!de)r.gorro='trarilonko';if(L.rules&&L.rules[0])t.manta=L.rules[0].to;}else if(de==='nada'||de==='trariplata')t.cinta='pelo';else r.gorro=undefined;}
  if(r.gorro==='trarilonko'&&/corto|lado|rulos|melena/.test(suelto))r.ancho={lado:1.1,melena:1.07}[suelto]||1.15;
  if(ap.p)t.piel=PIELES[ap.p];if(ap.c)t.pelo=PELOS[ap.c];if(ap.o)t.ojos=OJOS[ap.o];const F={};for(const k of RASGOS)F[k]=ap[k];
  if(hayRostro(F)){L.rostro=F;Object.defineProperty(r,'rostro',{value:F});/* no enumerable: no cambia la clave de la ropa */if(C.det&&(F.j||F.q||F.m||F.d))t.rostro={...F,r:0,n:0};}
  if(Object.keys(t).length)L.tinte=t;
  if(suelto!=='propio'){L.peinado=suelto;if(C.det)L.tinte={...L.tinte,calvo:1};}L.colorPelo=ap.c?PELOS[ap.c]:C.nat.pelo;
  if(C.det&&gen!=='f'&&ap.b){r.barba=new THREE.Color(L.colorPelo).multiplyScalar(.85).getHex();if(BARBAS[ap.b][0]==='chiva')r.chiva=1;}
  L.h*=ESTATURA[ap.e];return L;}
/* ===== Patria Vieja: c6_rostro.js ===== */
/* =========================================================
   LA CARA DEL JUGADOR: forma, ojos, cejas, nariz, boca y detalles.
   La forma y la nariz mueven los puntos de la malla. En los modelos detallados los ojos, las cejas y la boca
   están pintados, así que se estira la pintura; en los antiguos son piezas y se mueven igual que el resto.
   Ficha rostro de cada cuerpo, en medidas de la cabeza detallada (como k y craneo en CUERPOS):
     ojo [x,y]  ceja [x,y]  nariz y  boca y  menton y
     tx, ty     paso de la textura a la cabeza: x = tx[0]*u + tx[1]   (solo modelos detallados)
   ========================================================= */
CUERPOS.Vecino.rostro={ojo:[.083,.213],ceja:[.085,.272],nariz:.142,boca:.085,menton:-.02,tx:[2.6775,-.6722],ty:[-2.1827,.5867]};
CUERPOS.Mapuche.rostro={ojo:[.085,.286],ceja:[.093,.345],nariz:.21,boca:.15,menton:.025,tx:[2.8498,-.7158],ty:[-2.3051,.6776]};
CUERPOS.Rogue.rostro=CUERPOS.Mage.rostro={ojo:[.104,.188],ceja:[.1,.25],nariz:.152,boca:.07,menton:-.01};
/* Los números se guardan: agregar solo al final. */
const FORMAS=['Natural','Redonda','Alargada','Cuadrada','En punta'];
const OJOS_F=['Naturales','Grandes','Chicos','Rasgados','Alegres','Caídos'];
const CEJAS=['Naturales','Gruesas','Finas','Arqueadas','Firmes'];
const NARICES=['Natural','Chica','Ancha','Larga','Respingada'];
const BOCAS=['Natural','Sonriente','Seria','Chica','Labios gruesos','Con dientes'];
const DETALLES=['Nada','Pecas','Lunar','Cicatriz','Chapitas'];
Object.assign(AP_MAX,{r:FORMAS.length,j:OJOS_F.length,q:CEJAS.length,n:NARICES.length,m:BOCAS.length,d:DETALLES.length});
/* caras listas: un toque y después se ajusta lo que uno quiera */
const CARAS=[['Natural',{}],['Alegre',{r:1,j:4,q:3,n:1,m:1,d:4}],['Valiente',{r:3,j:3,q:4,n:2,m:2,d:3}],['Traviesa',{r:4,j:1,q:3,n:4,m:1,d:1}],['Serena',{r:2,j:5,q:2,n:3,m:3,d:2}],['Firme',{r:3,j:2,q:1,n:3,m:4}]];
const RASGOS=['r','j','q','n','m','d'];

/* qué hace cada opción: escala x, escala y, giro (hacia afuera), curva */
const OJO_T=[0,[1.38,1.38,0],[.74,.74,0],[1.2,.64,.14],[1.14,1.1,.27],[1.08,.9,-.27]];
const CEJA_T=[0,[1.08,1.7,0,0],[1,.55,0,0],[1.04,.95,0,.55],[1.06,1.25,.26,0]];
const BOCA_T=[0,[1.42,1.15,0,.42],[1.08,.95,0,-.32],[.72,1,0,0],[1.02,1.85,0,.05],[1,1,0,.3]];
const suaveR=(r,a=.55)=>r<=a?1:r>=1?0:(k=>k*k*(3-2*k))((1-r)/(1-a));
const campana=(x,c,s)=>Math.exp(-(((x-c)/s)**2));

/* borra pintura de una zona y la rellena con la piel de alrededor. m: 1 = borrar */
function rellenar(d,S,x0,y0,x1,y1,m){const w=x1-x0,h=y1-y0,A=new Float32Array(w*h*3),L=[];let n=0;const s=[0,0,0];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*w+i,p=((j+y0)*S+i+x0)*4;if(m[q]){if(i&&j&&i<w-1&&j<h-1)L.push(q);}else if(d[p]>150&&d[p]>d[p+2]*1.25){n++;for(let z=0;z<3;z++)s[z]+=d[p+z];}for(let z=0;z<3;z++)A[q*3+z]=d[p+z];}
  for(let q=0;q<m.length;q++)if(m[q])for(let z=0;z<3;z++)A[q*3+z]=s[z]/n;
  for(let k=0;k<50;k++)for(let e=0;e<L.length;e++){const q=L[k&1?L.length-1-e:e]*3;for(let z=0;z<3;z++)A[q+z]=(A[q-3+z]+A[q+3+z]+A[q-w*3+z]+A[q+w*3+z])/4;}
  for(const q of L){const p=(((q/w|0)+y0)*S+q%w+x0)*4;for(let z=0;z<3;z++)d[p+z]=A[q*3+z];}}
/* con otro peinado, la chasquilla y las patillas pintadas sobran (adelante y en los costados de atrás) */
function limpiarFrente(d,S,model){const C=CUERPOS[model],R=C&&C.rostro;if(!R||!R.tx)return;for(const at of [0,.5]){const X=u=>(u-at)*R.tx[0]+R.tx[1],U=x=>((x-R.tx[1])/R.tx[0]+at)*S|0,V=y=>(y-R.ty[1])/R.ty[0]*S|0,x0=Math.max(1,U(-.3)),x1=U(.3),y0=Math.max(1,V(at?.24:.56)),y1=V(R.menton-.03),w=x1-x0,h=y1-y0,m=new Uint8Array(w*h),g=S/1024*7|0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=((j+y0)*S+i+x0)*4,x=Math.abs(X((i+x0)/S)),y=(j+y0)/S*R.ty[0]+R.ty[1];if(at?x<.12:y<R.ceja[1]+.032&&x<(y>R.boca+.07?.165:.105))continue;
    const r=d[p],G=d[p+1],b=d[p+2],M=Math.max(r,G,b),c=M-Math.min(r,G,b),H=c?(M===r?((G-b)/c+6)%6:M===G?(b-r)/c+2:(r-G)/c+4)/6:0,e=C.es(H,M?c/M:0,M/255,(i+x0)/S,(j+y0)/S);
    if(e==='pelo'||e==='cinta'||x>.15&&y>R.boca&&M>140&&c/M<.17)for(let a=-g;a<=g;a++)for(let q=-g;q<=g;q++){const Y=j+q,Z=i+a;if(Z>=0&&Y>=0&&Z<w&&Y<h)m[Y*w+Z]=1;}}
  rellenar(d,S,x0,y0,x1,y1,m);}}
/* sonrisa con dientes: borde de arriba y de abajo según t, de -1 a 1 */
const RISA={w:.082,arriba:t=>.004+.02*t*t,abajo:t=>.004+.02*t*t-.044*Math.pow(1-t*t,.7)};
function pintarRisa(d,S,R){const px=1/R.tx[0]*S,U=x=>(x-R.tx[1])*px,py=S/R.ty[0],V=y=>(y-R.ty[1])*py,x0=U(-.125)|0,x1=U(.125)|0,y0=V(R.boca+.036)|0,y1=V(R.boca-.055)|0,w=x1-x0,h=y1-y0,m=new Uint8Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+x0)/px+R.tx[1],y=(j+y0)/py+R.ty[1]-R.boca;if((x/.118)**2+((y-.004)/.024)**2<1)m[j*w+i]=1;}
  rellenar(d,S,x0,y0,x1,y1,m);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+x0)/px+R.tx[1],y=(j+y0)/py+R.ty[1]-R.boca,t=x/RISA.w,p=((j+y0)*S+i+x0)*4;const pon=(c,a)=>{a=clamp(a,0,1);for(let z=0;z<3;z++)d[p+z]=d[p+z]*(1-a)+c[z]*a;};
    if(Math.abs(t)>=1){const e=Math.hypot(Math.abs(x)-RISA.w,y-.024);pon([120,58,48],(.0075-e)/.004);continue;}
    const a=RISA.arriba(t),b=RISA.abajo(t),D=Math.min(a-y,y-b);pon([158,74,66],(D+.0085)/.004);pon([92,34,34],(D+.001)/.0025);
    const diente=Math.min(a-.003-y,y-b-.0075);pon([250,246,236],diente/.003);if(diente>.002){const k=Math.abs(((x/.0165+.5)%1+1)%1-.5);pon([205,196,186],(k-.45)*9*(1-t*t));}}}

/* ---------- Pintura: se estira alrededor de cada rasgo ---------- */
function pintarRostro(d,S,model,F){const C=CUERPOS[model],R=C&&C.rostro;if(!R||!R.tx)return;const U=x=>(x-R.tx[1])/R.tx[0],V=y=>(y-R.ty[1])/R.ty[0],ax=1/R.tx[0],ay=1/-R.ty[0],Z=[];
  const zona=(x,y,rx,ry,T,lado,tope=0)=>T&&Z.push({x:U(x),y:V(y),rx:rx*ax,ry:ry*ay,sx:T[0],sy:T[1],g:(T[2]||0)*lado,c:T[3]||0,tope});
  for(const s of [-1,1]){zona(s*R.ojo[0],R.ojo[1],.068,.052,OJO_T[F.j],s,-.03*ay);zona(s*R.ceja[0],R.ceja[1],.082,.036,CEJA_T[F.q],s*-1,.018*ay);}
  zona(0,R.boca,.112,.05,BOCA_T[F.m],1);
  if(Z.length){const x0=Math.max(0,Math.min(...Z.map(z=>z.x-z.rx))*S|0),x1=Math.min(S-1,Math.max(...Z.map(z=>z.x+z.rx))*S+1|0),y0=Math.max(0,Math.min(...Z.map(z=>z.y-z.ry))*S|0),y1=Math.min(S-1,Math.max(...Z.map(z=>z.y+z.ry))*S+1|0),o=d.slice();
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const x=i/S,y=j/S;let qx=x,qy=y;
      for(const z of Z){const dx=x-z.x,dy=y-z.y,nx=dx/z.rx,ny=dy/z.ry,w=suaveR(Math.hypot(nx,ny));if(!w)continue;const co=Math.cos(z.g),si=Math.sin(z.g),cy=dy+(z.c?z.c*z.ry*(Math.abs(z.c)>.5?1-nx*nx*2.2:nx*nx*2.2-.35):0),a=(dx*co+cy*si)/z.sx,b0=(-dx*si+cy*co)/z.sy,b=z.tope>0?Math.min(b0,Math.max(dy,z.tope)):z.tope<0?Math.max(b0,Math.min(dy,z.tope)):b0;/* la ceja no copia pintura del ojo, ni al revés */qx+=(a-dx)*w;qy+=(b-dy)*w;}
      if(qx===x&&qy===y)continue;const X=clamp(qx*S,0,S-1.01),Y=clamp(qy*S,0,S-1.01),a=X|0,b=Y|0,f=X-a,g=Y-b,q=(j*S+i)*4,p=(b*S+a)*4;for(let k=0;k<3;k++)d[q+k]=(o[p+k]*(1-f)+o[p+4+k]*f)*(1-g)+(o[p+S*4+k]*(1-f)+o[p+S*4+4+k]*f)*g;}}
  if(F.m===5)pintarRisa(d,S,R);
  /* detalles de la piel, encima de todo */
  const gota=(x,y,rx,ry,col,k,duro)=>{const cx=U(x)*S,cy=V(y)*S,w=rx*ax*S,h=ry*ay*S;for(let j=Math.max(0,cy-h|0);j<=Math.min(S-1,cy+h+1);j++)for(let i=Math.max(0,cx-w|0);i<=Math.min(S-1,cx+w+1);i++){const r=Math.hypot((i-cx)/w,(j-cy)/h);if(r>=1)continue;const a=k*(duro?Math.min(1,(1-r)*3):(1-r)*(1-r*.4)),q=(j*S+i)*4;for(let z=0;z<3;z++)d[q+z]=d[q+z]*(1-a)+d[q+z]*col[z]*a;}};
  for(const [x,y,rx,ry,col,k,duro] of detalles(R,F.d))gota(x,y,rx,ry,col,k,duro);}
/* [x,y,ancho,alto,color que multiplica la piel,fuerza,borde duro] */
function detalles(R,d){const y=(R.ojo[1]+R.boca)/2+.005,L=[];
  if(d===1)for(const [x,q] of [[.052,.012],[.075,.02],[.1,.012],[.066,-.006],[.09,-.008],[.112,-.004],[.022,.022],[.04,.03]])for(const s of [-1,1])L.push([s*x+(s>0?.004:0),y+q*(s>0?1:.8),.0085,.0085,[.62,.45,.36],.85,1]);
  if(d===2)L.push([.072,R.boca+.026,.0105,.0105,[.3,.2,.17],.95,1]);
  if(d===3)for(let i=0;i<11;i++)L.push([-.118+i*.0052,y+.028-i*.0062,.0065,.0065,i%4===1?[.78,.52,.46]:[.62,.36,.33],.85,1]);
  if(d===4)for(const s of [-1,1])L.push([s*.1,y,.052,.044,[1.12,.6,.56],.75,0]);return L;}

/* ---------- Malla: forma de la cara y nariz (y ojos y cejas en los modelos antiguos) ---------- */
function moverPunto(v,R,F,pieza){const f=suaveR(clamp((.09-v.z)/.16,0,1),.01),t=(v.y-R.menton)/(R.ceja[1]-R.menton);
  if(f>0&&t>-.4){const abajo=t<0?1+t/.4:1,w=f*abajo,b=clamp(t,0,1);
    if(F.r===1){v.x*=1+w*.13*Math.sin(3.1416*clamp(t*.95+.08,0,1));v.z+=w*.012*campana(t,.35,.3);v.y+=w*.014*(1-b);}
    else if(F.r===2){v.x*=1-w*.09*(1-b*.6);v.y-=w*(R.tx?.048:.02)*(1-b);}
    else if(F.r===3){v.x*=1+w*.17*campana(t,.12,.3);v.y+=w*.006*(1-b);}
    else if(F.r===4){v.x*=1-w*.27*Math.pow(1-b,1.2)+w*.05*campana(t,.62,.22);v.y-=w*(R.tx?.02:.006)*(1-b);}}
  if(F.n&&v.z>.1){const y=(v.y-R.nariz)/(v.y>R.nariz?.075:.036),g=Math.exp(-((v.x/.058)**2)-y*y);
    if(F.n===1){v.z-=g*.03;v.x*=1-.36*g;}else if(F.n===2){v.x*=1+.68*g;v.z+=g*.006;}else if(F.n===3){v.z+=g*.036;v.y-=g*.02;v.x*=1-.08*g;}else if(F.n===4){v.z+=g*.014;v.y+=g*.027*(v.y<R.nariz+.02?1:.3);v.x*=1-.14*g;}}
  if(pieza){const T=pieza==='ojo'?OJO_T[F.j]:CEJA_T[F.q],c=pieza==='ojo'?R.ojo:R.ceja;if(T){const s=v.x<0?-1:1,g=(T[2]||0)*s*(pieza==='ojo'?1:-1),dx=v.x-s*c[0],dy=v.y-c[1],X=dx*T[0],Y=dy*T[1]+(T[3]?.022*(1-(dx/.055)**2):0);v.x=s*c[0]+X*Math.cos(g)-Y*Math.sin(g);v.y=c[1]+X*Math.sin(g)+Y*Math.cos(g);if(T[1]>1.2||T[0]>1.2)v.z+=.004;}}
  return v;}
const ROSTRO_GEO={},hayRostro=F=>!!F&&RASGOS.some(k=>F[k]);
const claveRostro=F=>RASGOS.map(k=>F[k]||0).join('');
function ponerRostro(root,def){const F=def.rostro,C=CUERPOS[def.model];if(!C||!hayRostro(F))return;const R=C.rostro,K=C.k,pint=F.j||F.q;
  if(F.r||F.n||!C.det&&pint)root.traverse(o=>{if(!o.isSkinnedMesh||o.userData.ropa||!C.det&&!/Head/.test(o.name))return;const key=def.model+o.name+(def.peinado?1:0)+F.r+F.n+(C.det?'':'-'+F.j+F.q);
    if(!ROSTRO_GEO[key]){const hb=o.skeleton.bones.findIndex(b=>b.name==='head'),M=new THREE.Matrix4().multiplyMatrices(o.skeleton.boneInverses[hb],o.bindMatrix),Mi=M.clone().invert(),g=o.geometry.clone(),P=g.attributes.position,U=g.attributes.uv,I=g.attributes.skinIndex,W=g.attributes.skinWeight,A=new Float32Array(P.count*3),v=new THREE.Vector3(),v0=new THREE.Vector3();
      for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);let w=0;for(let k=0;k<4;k++)if(I.getComponent(i,k)===hb)w+=W.getComponent(i,k);
        if(w>.05){v.applyMatrix4(M).divideScalar(K);v0.copy(v);let pieza=0;if(!C.det){const u=U.getX(i),y=U.getY(i);if(y<.25&&u>.25&&u<.375)pieza='ojo';else if(y<.25&&u>.125&&u<.25&&v.z>.14&&v.z<.232&&v.y>.222&&v.y<.28&&Math.abs(v.x)>.035&&Math.abs(v.x)<.165)pieza='ceja';}
          moverPunto(v,R,F,pieza);v.lerpVectors(v0,v,Math.min(1,w*1.2)).multiplyScalar(K).applyMatrix4(Mi);}
        v.toArray(A,i*3);}
      g.setAttribute('position',new THREE.BufferAttribute(A,3));ROSTRO_GEO[key]=g;}
    o.geometry=ROSTRO_GEO[key];});
  /* los modelos antiguos no tienen boca ni manchas pintadas: van como piezas chicas pegadas a la cara */
  if(!C.det&&(F.m||F.d)){const b=root.getObjectByName('head'),k='rasgos'+def.model+F.r+F.n+F.m+F.d;if(!ROPA_GEO[k]){const z=frenteZ(def.model),P=[],v=new THREE.Vector3(),en=(x,y,e)=>{v.set(x,y,z(x,y));moverPunto(v,R,F);return[v.x,v.y,v.z+e];};
      if(F.m===5){for(const [g,e,c] of [[.006,.002,0x8a3f38],[-.003,.006,BLANCO]])P.push(rp_pinta(sup(16,5,(u,v,o)=>{const t=(u*2-1)*.995,a=RISA.arriba(t)+g,b=Math.min(a-.001,RISA.abajo(t)-g);o.set(...en(t*(RISA.w*.8+g),R.boca-.004+b+(a-b)*v,e));}),c));}
      else if(F.m){const T=BOCA_T[F.m],w=.042*T[0],pts=[];for(let i=0;i<=12;i++){const t=i/6-1;pts.push(en(t*w,R.boca+T[3]*.045*(t*t-.4),.002));}P.push(rp_pinta(tubo(pts,.0045*T[1],24),0x8a3f38));}
      for(const [x,y,rx,ry,col,,duro] of detalles(R,F.d)){const q=en(x,y,.0025),n=new THREE.Vector3(q[0]*.9,0,q[2]+.04).normalize();P.push(rp_pinta(new THREE.CircleGeometry(1,12).scale(rx*(duro?.8:F.d===4?.62:.5),ry*(duro?.8:F.d===4?.5:.5),1).lookAt(n).translate(q[0]+n.x*.002,q[1],q[2]+(F.d===4?.004:.001)),F.d===4?0xf09a86:F.d===3?0xb8685a:F.d===2?0x4a2a22:0xb07850));}
      ROPA_GEO[k]=rp_junta(P);}
    const m=new THREE.Mesh(ROPA_GEO[k],ROPA_MAT);m.scale.setScalar(K);m.userData.sinBorde=true;m.name='rasgos';b.add(m);}}
/* altura de la cara vista de frente, para apoyar cosas en ella */
const FRENTE_Z={};
function frenteZ(model){if(FRENTE_Z[model])return FRENTE_Z[model];const C=CUERPOS[model],s=MODELS[model].scene,T=[];s.updateMatrixWorld(true);
  s.traverse(o=>{if(!o.isSkinnedMesh||!C.det&&!/Head/.test(o.name))return;const hb=o.skeleton.bones.findIndex(b=>b.name==='head'),M=new THREE.Matrix4().multiplyMatrices(o.skeleton.boneInverses[hb],o.bindMatrix),P=o.geometry.attributes.position,ix=o.geometry.index,v=k=>new THREE.Vector3().fromBufferAttribute(P,ix.getX(k)).applyMatrix4(M).divideScalar(C.k);
    for(let i=0;i<ix.count;i+=3){const t=[v(i),v(i+1),v(i+2)];if(t.some(q=>q.z>.05))T.push(t);}});
  const R=new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(0,0,-1)),q=new THREE.Vector3();return FRENTE_Z[model]=(x,y)=>{R.origin.set(x,y,1);let z=-1;for(const t of T)if(R.intersectTriangle(t[0],t[1],t[2],false,q))z=Math.max(z,q.z);return z<0?.22:z;};}
/* la barba sigue la forma de la cara */
function barbaRostro(P,model,F){if(!F||!(F.r||F.n))return;const R=CUERPOS[model].rostro,v=new THREE.Vector3(),G={r:F.r,n:0};for(const g of P){const p=g.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);moverPunto(v,R,G);p.setXYZ(i,v.x,v.y,v.z);}}}

/* ---------- Dibujos para elegir ---------- */
function dibujoCara(F,piel,pelo,ojos,K){const h=c=>'#'+new THREE.Color(c).getHexString(),n=(a,i,z=0)=>a[i]?a[i][z]:1,
    cara=['M20 34C20 58 33 71 45 71S70 58 70 34C70 12 20 12 20 34Z','M16 36C14 58 30 70 45 70S76 58 74 36C73 12 17 12 16 36Z','M22 32C21 58 35 77 45 77S69 58 68 32C68 11 22 11 22 32Z','M19 32C18 52 21 66 32 70C40 72 50 72 58 70C69 66 72 52 71 32C70 12 20 12 19 32Z','M18 32C18 50 36 73 45 75C54 73 72 50 72 32C72 11 18 11 18 32Z'][F.r];
  const oj=OJO_T[F.j]||[1,1,0],ce=CEJA_T[F.q]||[1,1,0,0],bo=BOCA_T[F.m]||[1,1,0,.1];
  const ojo=s=>`<g transform="translate(${45+s*11.5} 38) rotate(${-s*oj[2]*57}) scale(${oj[0]} ${oj[1]})"><ellipse rx="5.6" ry="5.4" fill="#fff"/><circle r="3.6" fill="${h(ojos)}"/><circle r="1.7" fill="#1a1210"/></g>`;
  const cej=s=>`<path transform="translate(${45+s*11.5} 28) rotate(${s*ce[2]*57})" d="M${-7*ce[0]} 1Q0 ${-3-ce[3]*8} ${7*ce[0]} 1" fill="none" stroke="${h(pelo)}" stroke-width="${3*ce[1]}" stroke-linecap="round"/>`;
  const na=['M45 42Q49 51 44 52','M45 46Q47.500 51 44 51.500','M45 42L45 47M38.500 51Q41 54.500 45 52.500Q49 54.500 51.500 51','M45 40Q53 53 43 55','M44 42Q46 47 51 48Q49 53 43 52'][F.n],w=8.5*bo[0],c=F.m===0?3:bo[3]*(bo[3]<0?9:20);
  const de=['',[[-15,49],[-11,51],[-13,46],[15,49],[11,51],[13,46]].map(p=>`<circle cx="${45+p[0]}" cy="${p[1]}" r="1.300" fill="#8a4a2a"/>`).join(''),'<circle cx="55" cy="56" r="1.900" fill="#3a1f18"/>','<path d="M27 43L35 54M28 50L33 46" stroke="#a04a40" stroke-width="1.800" stroke-linecap="round"/>','<ellipse cx="29" cy="50" rx="6" ry="4.500" fill="#f0604a" opacity=".5"/><ellipse cx="61" cy="50" rx="6" ry="4.500" fill="#f0604a" opacity=".5"/>'][F.d];
  return `<svg viewBox="10 6 70 74" aria-hidden="true"><path d="M13 42C8 4 82 4 77 42L70 40L20 40Z" fill="${h(pelo)}"/><path d="${cara}" fill="${h(piel)}"/><path d="M19 30C24 14 66 14 71 30C60 22 32 22 19 30Z" fill="${h(pelo)}"/>${ojo(-1)}${ojo(1)}${cej(-1)}${cej(1)}<path d="${na}" fill="none" stroke="#0005" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>${F.m===5?'<path d="M35 57Q45 60 55 57Q53 67 45 67Q37 67 35 57Z" fill="#fff" stroke="#8a3f38" stroke-width="2" stroke-linejoin="round"/>':`<path d="M${45-w} ${60-c/2}Q45 ${60+c} ${45+w} ${60-c/2}" fill="none" stroke="#8a3f38" stroke-width="${2.2*Math.max(1,bo[1]*1.1)}" stroke-linecap="round"/>`}${de}</svg>`;}
/* ===== Patria Vieja: c7_liso.js ===== */
/* =========================================================
   ESTILO LISO: personajes hechos por código, en dos tonos y sin texturas de foto.
   Usan los huesos del modelo Vecino, así que sirven las animaciones y las armas de siempre.
   Cómo se arma uno: ver docs/PERSONAJES.md. En corto, es un dato así:
     {model:'Vecino', h:1.84, weapon:'sword', liso:{
        cuerpo:{edad:'nino|joven|adulto|viejo', ancho:1, mujer:0},
        cara:{piel, ojos, r,j,q,n,m,d (rasgos, ver c6_rostro), barba:'barba|chiva|bigote|patillas'},
        pelo:{estilo, color}, gorro:{gorro:'bicornio', ...},
        ropa:[['camisa',{c,c2}],['chaleco',{c,borde}],...] }}      (de adentro hacia afuera)
   Para agregar una prenda, un peinado o un gorro basta con sumarlo a PRENDAS, PELOS_LISOS o GORROS_DET desde otro archivo.
   ========================================================= */
const AMARRAS={};/* cintas de los peinados, por nombre: van con su propio color */
let CAL=1;/* cuánto detalle lleva la malla: 1 en primer plano, menos para los que se ven de lejos */
const vec3=(x,y,z)=>new THREE.Vector3(x,y,z),paso=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},gau=(x,s)=>Math.exp(-(x/s)*(x/s));
const supL=(nu,nv,f)=>sup(Math.max(4,Math.round(nu*CAL)),Math.max(2,Math.round(nv*CAL)),f);
const bolaL=(x,y,z,a,b,c)=>new THREE.SphereGeometry(1,Math.max(8,18*CAL|0),Math.max(6,12*CAL|0)).scale(a,b??a,c??a).translate(x,y,z);
/* dos tonos lisos, luz y sombra, con el corte apenas suavizado */
const GRAD_LISO=(()=>{const n=128,d=new Uint8Array(n);for(let i=0;i<n;i++){const t=clamp((i/(n-1)-.55)/.035,0,1);d[i]=70+185*t*t*(3-2*t);}const t=new THREE.DataTexture(d,n,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;})();
const LISO_MAT=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:GRAD_LISO,side:THREE.DoubleSide}),LISO_M={},LISO_G={};
const matLiso=(k,f)=>LISO_M[k]??(LISO_M[k]=f()),geoLiso=(k,f)=>LISO_G[k+'|'+CAL]??(LISO_G[k+'|'+CAL]=indexar(f()));

/* ---------- Cabeza ---------- */
const CAB={cy:.29,arriba:.3,abajo:.312,x:.25,z:.238,zb:.262,ojo:[.094,.232],ceja:[.097,.302],nariz:.158,boca:.09};
/* forma: [ancho de mejillas, ancho de mandíbula, largo del mentón, cara más angosta] */
const FORMA_L=[[.15,0,0,0],[.2,.06,-.012,-.02],[.07,-.02,.03,.05],[.12,.2,.004,0],[.12,-.16,.018,0]];
/* nariz: [saliente, ancho, alto, altura, puente] */
const NARIZ_L=[[.04,.046,.036,.158,.012],[.026,.036,.03,.16,.006],[.038,.062,.036,.156,.012],[.054,.04,.046,.15,.022],[.042,.038,.03,.166,.004]];
function cabPunto(a,p,w,extra=0,F={}){const s=Math.sin(p),c=Math.pow(Math.max(0,Math.cos(p)),.86),[mj,md,mt,an]=FORMA_L[F.r||0],[ns,nx,ny,ny0,np]=NARIZ_L[F.n||0],f=Math.cos(a),ad=F.edad==='adulto'||F.edad==='viejo';
  const y=CAB.cy+s*(s>0?CAB.arriba:CAB.abajo+mt+(ad?.014:0)),mej=1+(mj-(F.mujer?.03:0))*gau(s+.56,.3)+(md+(ad&&!F.mujer?.07:0))*gau(s+.86,.16)-an,X=CAB.x*c*mej,Z=(f>0?CAB.z:CAB.zb)*c*(f>0?1+.24*gau(s+.8,.3):1);
  let x=Math.sin(a)*X,z=f*Z;if(f>0)z+=(1-Math.abs(Math.sin(a)))*0;
  if(extra){const l=Math.hypot(x,(y-CAB.cy)*.8,z)||1,e=1+extra/l;return w.set(x*e,CAB.cy+(y-CAB.cy)*(1+extra/.3*Math.abs(s)),z*e);}
  if(f>0&&!F.lisa){z+=ns*gau(x,nx)*gau(y-ny0,ny)+np*gau(x,.026)*gau(y-.215,.05);
    z+=.016*gau(x,.085)*gau(y-CAB.boca,.042)+.012*gau(x,.07)*gau(y-.012,.035);z-=.012*(gau(x-CAB.ojo[0],.05)+gau(x+CAB.ojo[0],.05))*gau(y-CAB.ojo[1],.045);}
  return w.set(x,y,z);}
const CAB_UV=[.32,.64];/* medio ancho y alto que cubre el dibujo */
function geoCabeza(F){const nu=Math.round(84*Math.max(.7,CAL)),nv=Math.round(58*Math.max(.7,CAL)),g=sup(nu,nv,(u,v,w)=>{const t=u*2-1,a=Math.sign(t)*Math.pow(Math.abs(t),1.35)*Math.PI;cabPunto(a,(v-.5)*Math.PI,w,0,F);}),P=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal,A=vec3();
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);U.setXY(i,z<-.02?(x<0?.002:.998):.5+x/CAB_UV[0]/2,clamp((y+.04)/CAB_UV[1],0,1));}
  for(let j=0;j<=nv;j++){const a=j*(nu+1),b=a+nu,n=vec3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,n.x,n.y,n.z);N.setXYZ(b,n.x,n.y,n.z);}
  /* luz pareja: las normales siguen la forma redonda, y la nariz casi no corta la sombra */
  for(let i=0;i<P.count;i++){const y=P.getY(i),z=P.getZ(i);if(z<0)continue;const n=vec3(P.getX(i)/.066,(y-CAB.cy)/.11,z/.052).normalize();A.fromBufferAttribute(N,i).lerp(n,.78).normalize();N.setXYZ(i,A.x,A.y,A.z);}
  return g;}
const mez=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
/* ojos: [ancho, alto, giro, tamaño del iris]; cejas: [largo, grosor, giro, curva] */
const OJO_L=[[1,.93,0,1],[1.14,1.16,0,1.12],[.86,.82,0,.92],[1.08,.7,.1,.96],[1.04,1,.13,1.02],[1.04,.88,-.14,1]];
const CEJA_L=[[1,1,0,0],[1.08,1.5,0,0],[.98,.55,0,.004],[1,.85,.05,.014],[1.04,1.25,-.24,-.004]];
function dibujarCabeza(C,tam=1024){const {piel,pelo,ojos}=C,S=tam,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),k=S/CAB_UV[1],hx=n=>'#'+new THREE.Color(n).getHexString(),viejo=C.edad==='viejo',ad=viejo||C.edad==='adulto';
  g.fillStyle=hx(piel);g.fillRect(0,0,S,S);g.setTransform(k,0,0,-k,S/2,S-.04*k);g.lineCap=g.lineJoin='round';
  const mancha=(x,y,rx,ry,col,a)=>{g.save();g.translate(x,y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1),R=new THREE.Color(col).getStyle().match(/\d+/g).join(','),r=t=>`rgba(${R},${t})`;q.addColorStop(0,r(a));q.addColorStop(.5,r(a*.55));q.addColorStop(1,r(0));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();};
  const linea=(col,w,f)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();f();g.stroke();};
  const som=mez(piel,0x7a3418,.42),osc=mez(piel,0x4a1c10,.72),lab=C.mujer?mez(piel,0xb8323e,.62):'#8c3f38',ny=NARIZ_L[C.n||0][3]-.158,na=NARIZ_L[C.n||0][1]/.046;
  for(const s of [-1,1])mancha(s*.142,.13,.055,.04,0xe0604a,C.d===4?.62:ad&&!C.mujer?.14:.26);mancha(0,.15+ny,.05,.03,0xd8624a,.18);
  mancha(0,.128+ny,.05*na,.016,som,.6);for(const s of [-1,1]){g.fillStyle=osc;g.globalAlpha=.75;g.beginPath();g.ellipse(s*.0185*na,.1335+ny,.0085,.0042,s*.35,0,7);g.fill();g.globalAlpha=1;}
  if(C.v){/* costado, punta y aletas de la nariz */const y0=.158+ny;g.save();g.globalAlpha=.5;g.fillStyle=som;g.beginPath();g.moveTo(.016,.262);g.bezierCurveTo(.02,.22,.022,y0+.03,.036*na,y0-.004);g.bezierCurveTo(.03*na,y0-.02,.02,y0-.012,.016,y0+.006);g.bezierCurveTo(.012,.21,.011,.23,.016,.262);g.fill();g.restore();
    for(const s of [-1,1])linea(osc,.0042,()=>{g.moveTo(s*.034*na,y0+.008);g.quadraticCurveTo(s*.045*na,y0-.012,s*.031*na,y0-.021);});mancha(-.004,y0+.012,.016,.013,0xffffff,.5);mancha(-.004,.215,.007,.04,0xffffff,.22);}
  const O=OJO_L[C.j||0],E=CEJA_L[C.q||0];
  for(const s of [-1,1]){g.save();g.translate(s*CAB.ojo[0],CAB.ojo[1]);g.scale(s*O[0]*1.02,O[1]);mancha(0,.006,.066,.056,som,.3);g.rotate(O[2]);
    const forma=()=>{g.beginPath();g.moveTo(-.047,-.008);g.bezierCurveTo(-.034,.036,.022,.045,.05,.005);g.bezierCurveTo(.036,-.026,-.02,-.034,-.047,-.008);g.closePath();};
    forma();g.fillStyle='#fffdf8';g.fill();g.save();g.clip();g.save();g.scale(O[3]/O[0],O[3]/O[1]);
    const ir=g.createRadialGradient(0,-.008,.004,0,.002,.033);ir.addColorStop(0,mez(ojos,0xe0a868,.4));ir.addColorStop(.7,hx(ojos));ir.addColorStop(1,mez(ojos,0,.6));g.fillStyle=ir;g.beginPath();g.arc(0,.003,.032,0,7);g.fill();g.fillStyle='#120a08';g.beginPath();g.arc(0,.003,.0165,0,7);g.fill();g.restore();
    g.fillStyle='rgba(40,16,10,.28)';g.beginPath();g.ellipse(0,.04,.06,.02,0,0,7);g.fill();g.restore();
    g.fillStyle='#fff';g.beginPath();g.arc(-s*.011,.015,.0088,0,7);g.fill();g.globalAlpha=.75;g.beginPath();g.arc(s*.012,-.009,.0045,0,7);g.fill();g.globalAlpha=1;
    g.fillStyle='#1c100d';g.beginPath();g.moveTo(-.049,-.01);g.bezierCurveTo(-.036,.038,.022,.047,.052,.004);g.lineTo(C.mujer?.066:.057,C.mujer?.02:.011);g.bezierCurveTo(.028,C.mujer?.064:.058,-.038,.05,-.049,-.01);g.fill();
    if(C.mujer)for(const [x,y,l] of [[.042,.022,.017],[.028,.036,.013]])linea('#1c100d',.005,()=>{g.moveTo(x,y);g.lineTo(x+l,y+l*.8);});
    linea(som,.0035,()=>{g.moveTo(-.03,-.0265);g.quadraticCurveTo(.006,-.036,.037,-.016);});if(viejo)for(const d of [0,1])linea(som,.0035,()=>{g.moveTo(.06,-.002-d*.014);g.lineTo(.078,.004-d*.022);});
    g.restore();
    g.save();g.translate(s*CAB.ceja[0],CAB.ceja[1]+(C.j===1?.01:0));g.scale(s*E[0],1);g.rotate(E[2]);const t=E[1]*(C.mujer?C.v?.74:.62:1),u=E[3];g.fillStyle=mez(pelo,0x000000,.15);g.beginPath();g.moveTo(-.055,-.004*t);g.bezierCurveTo(-.05,.02*t+u*.5,-.01,.028*t+u,.03,.021*t+u);g.quadraticCurveTo(.054,.014*t+u*.6,.068,-.01);g.quadraticCurveTo(.042,-.003*t+u,.016,-.006*t+u);g.bezierCurveTo(-.012,-.006*t+u,-.034,-.01*t+u*.5,-.047,-.016*t);g.quadraticCurveTo(-.057,-.015*t,-.055,-.004*t);g.fill();if(C.v)for(let i=0;i<7;i++){const x=-.04+i*.014;linea(mez(pelo,0xc09070,.07),.0022,()=>{g.moveTo(x,-.006*t+u*.6);g.lineTo(x+.013,.013*t+u*.8-i*.0008);});}g.restore();}
  /* boca */
  g.save();g.translate(0,CAB.boca-.002);if(C.ms)g.scale(C.ms,C.ms);const m=C.m||0;mancha(0,-.05,.04,.011,som,.45);
  if(m===5||m===1&&0){const B=()=>{g.beginPath();g.moveTo(-.07,.016);g.bezierCurveTo(-.04,.004,.04,.004,.07,.016);g.bezierCurveTo(.056,-.03,.026,-.039,0,-.039);g.bezierCurveTo(-.026,-.039,-.056,-.03,-.07,.016);g.closePath();};
    B();g.fillStyle='#7a2a2c';g.fill();g.save();g.clip();g.fillStyle='#fffaf0';g.beginPath();g.moveTo(-.08,.03);g.lineTo(.08,.03);g.lineTo(.066,.002);g.bezierCurveTo(.04,-.027,-.04,-.027,-.066,.002);g.fill();g.fillStyle='#d9686a';g.beginPath();g.ellipse(0,-.043,.03,.012,0,0,7);g.fill();for(let i=-3;i<=3;i++)linea('rgba(150,120,110,.3)',.0016,()=>{g.moveTo(i*.0155,.02);g.lineTo(i*.0148,-.02);});g.restore();B();g.strokeStyle=lab;g.lineWidth=C.mujer?.0075:.0055;g.stroke();}
  else{const [w,cu,gr]=[[.04,-.011,.006],[.056,-.022,.0065],[.042,.007,.006],[.026,-.006,.006],[.042,-.01,.006]][m];if(m===4||C.mujer){const G=m===4?1.25:.9;g.fillStyle=m===4&&!C.mujer?mez(piel,0xa8483c,.55):lab;g.beginPath();g.moveTo(-w,0);g.bezierCurveTo(-w*.5,cu*.3+.011*G,-w*.15,cu+.018*G,0,cu*.7+.011*G);g.bezierCurveTo(w*.15,cu+.018*G,w*.5,cu*.3+.011*G,w,0);g.bezierCurveTo(w*.5,cu*1.6-.016*G,-w*.5,cu*1.6-.016*G,-w,0);g.fill();}
    linea(m===4||C.mujer?'#6e2628':lab,gr,()=>{g.moveTo(-w,0);g.quadraticCurveTo(0,cu*2,w,0);});}
  if(C.v&&m!==5){mancha(0,-.036,.03,.008,som,.35);if(m===4||C.mujer)mancha(-.008,-.016,.014,.005,0xffffff,.45);}
  const bx=[.043,.06,.046,.03,.046,.072][m],by=m===5?.016:0;if(m!==2)for(const s of [-1,1])linea(som,.0045,()=>{g.moveTo(s*bx,by+.01);g.quadraticCurveTo(s*(bx+.01),by,s*(bx+.004),by-.01);});g.restore();
  if(viejo)for(const s of [-1,1]){linea(som,.005,()=>{g.moveTo(s*.05,.145);g.quadraticCurveTo(s*.085,.12,s*.09,.085);});linea(som,.004,()=>{g.moveTo(s*.012,.36);g.quadraticCurveTo(s*.05,.368,s*.09,.358);});}
  /* detalles */
  const pto=(x,y,r,col,a)=>{g.globalAlpha=a;g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha=1;};
  if(C.d===1)for(const [x,y] of [[.075,.158],[.1,.168],[.125,.158],[.09,.143],[.115,.14],[.14,.147],[.05,.165]])for(const s of [-1,1])pto(s*x+(s>0?.003:0),y+(s>0?0:.002),.0052,mez(piel,0x8a3c18,.55),.9);
  if(C.d===2)pto(.082,.112,.0072,'#3a1f18',1);
  if(C.d===3){linea(mez(piel,0xa03028,.55),.0085,()=>{g.moveTo(-.158,.172);g.lineTo(-.108,.112);});for(const t of [.3,.65])linea(mez(piel,0xa03028,.5),.005,()=>{const x=-.158+.05*t,y=.172-.06*t;g.moveTo(x-.011,y-.009);g.lineTo(x+.011,y+.009);});}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
/* barba: una capa lisa que sigue la cara, con la boca libre */
function barbaLisa(P,tipo,F){const w=vec3(),chi=tipo==='chiva',A=chi?.42:tipo==='patillas'?1.6:1.62,col=new THREE.Color();
  if(tipo!=='patillas'&&tipo!=='bigote')P.push(rp_pinta(supL(48,16,(u,v,o)=>{const a=(u*2-1)*A,s=Math.abs(a),y1=chi?.056:s<.4?.062-.0*s:.062+.15*paso(.4,1.5,s),y0=-.028+.05*paso(.3,1.5,s),y=y0+(y1-y0)*v,p=Math.asin(clamp((y-CAB.cy)/CAB.abajo,-1,1)),or=Math.min(1,v*5+.3,(1-v)*6,(1-Math.abs(u*2-1))*8);cabPunto(a,p,o,0,{...F,lisa:1});const l=Math.hypot(o.x,o.z)||1,e=1+(-.008+or*(.026+.014*gau(a,.5)*(1-v)))/l;o.x*=e;o.z*=e;o.y-=.02*gau(a,.45)*(1-v);}),(p,i)=>col.setScalar(p.getY(i)>.03?1:.9)));
  if(tipo==='patillas')for(const s of [-1,1])P.push(rp_pinta(supL(8,12,(u,v,o)=>{const a=s*(1.12+.4*u*(1-.3*v)),y=.06+.19*v,p=Math.asin(clamp((y-CAB.cy)/CAB.abajo,-1,1));cabPunto(a,p,o,0,{...F,lisa:1});const l=Math.hypot(o.x,o.z),e=1+(-.006+.026*Math.min(1,u*5,(1-u)*5,v*6+.2))/l;o.x*=e;o.z*=e;}),0xffffff));
  if(tipo!=='patillas')for(const s of [-1,1]){const q=[];for(const [x,y] of [[.004,.124],[.035,.122],[.066,.108],tipo==='bigote'?[.09,.116]:[.078,.07]]){const p=Math.asin((y-CAB.cy)/CAB.abajo);let a=0;for(let i=0;i<12;i++){cabPunto(a,p,w,0,F);a+=(x-w.x)*3;}cabPunto(a,p,w,0,F);q.push(vec3(s*w.x,w.y,w.z+.008));}mecha(P,q,.017,.7,.95);}}
/* ---------- Pelo ----------
   mecha: cinta gruesa que sigue una curva y termina en punta (pico) o redonda */
function mecha(P,pts,w,gr=.4,k0=.9,pico=1){const cur=new THREE.CatmullRomCurve3(pts),t=vec3(),q=vec3(),l=vec3(),n=vec3(),o0=vec3(0,CAB.cy,-.01),col=new THREE.Color();
  const g=supL(9,12,(u,v,o)=>{const s=1-v;cur.getPoint(s,q);cur.getTangent(s,t);n.copy(q).sub(o0);if(q.y<.1)n.y*=.2;n.normalize();l.crossVectors(t,n).normalize();n.crossVectors(l,t).normalize();const R=w*(s<.45?.55+.45*Math.sin(s/.45*1.5708):Math.pow(Math.max(0,1-((s-.45)/.55)**(pico?1.8:5)),pico?.8:.5))+.0006,A=u*6.2832,c=Math.cos(A);o.copy(q).addScaledVector(l,Math.sign(c)*Math.pow(Math.abs(c),.8)*R).addScaledVector(n,Math.sin(A)*R*gr);});
  P.push(rp_pinta(g,(p,i)=>col.setScalar(k0*(.86+.4*clamp((p.getY(i)-.42)/.24,0,1)))));}
const LINEA_H=[[0,.412],[.5,.416],[.82,.392],[.98,.35],[1.1,.29],[1.2,.225],[1.32,.215],[1.42,.262],[1.75,.26],[1.98,.17],[2.4,.075],[3.15,.06]],LINEA_M=[[0,.425],[.5,.418],[.82,.385],[1,.33],[1.15,.27],[1.35,.255],[1.6,.25],[1.98,.15],[2.4,.05],[3.15,.03]];
/* E: herramientas de cada peinado. pt(a,f,e): punto a un ángulo a (0 al frente), altura f (0 en la línea del pelo, 1 arriba) y separación e */
function baseLisa(P,L,grosor,bajo){const col=new THREE.Color(),linea=a=>{const s=Math.abs(a);for(let i=1;i<L.length;i++)if(s<=L[i][0]){const t=(s-L[i-1][0])/(L[i][0]-L[i-1][0]);return L[i-1][1]+(L[i][1]-L[i-1][1])*t;}return L[L.length-1][1];},alt=y=>Math.asin(clamp((y-CAB.cy)/(y>CAB.cy?CAB.arriba:CAB.abajo),-1,1));
  const pt=(a,f,e=0,o=vec3())=>{const p0=alt(linea(a));return cabPunto(a,p0+(1.5708-p0)*f,o,e||1e-5,{});};
  P.push(rp_pinta(supL(84,20,(u,v,o)=>{const a=(u*2-1)*Math.PI;pt(a,v,v<=0?-.006:(bajo?.01:grosor(a,v))+.006*clamp(v*10,0,1),o);}),(p,i)=>col.setScalar(p.getY(i)<.4?.84:.92)));return pt;}
const trenzaLisa=(P,pts,r,n=10,cinta=0xb3262f)=>{const cur=new THREE.CatmullRomCurve3(pts),q=vec3(),c=new THREE.Color();for(let i=0;i<n;i++){const t=i/(n-1),R=r*(1-.3*t);cur.getPoint(t,q);for(const s of [-1,1])P.push(rp_pinta(new THREE.SphereGeometry(R,8,6).scale(.95,1.25,.85).rotateZ(s*.65).translate(q.x+s*R*.5,q.y+(s>0?R*.35:0),q.z),c.clone().setScalar(i%2?.86:1).getHex()));}
  cur.getPoint(1,q);P.push(rp_pinta(new THREE.TorusGeometry(r*.62,r*.3,6,12).rotateX(1.57).translate(q.x,q.y-r*.9,q.z),cinta));mecha(P,[vec3(q.x,q.y-r*.8,q.z),vec3(q.x,q.y-r*1.8,q.z+.004),vec3(q.x,q.y-r*3,q.z)],r*.75,.8);};
const PELOS_LISOS={
  parado(P,o){const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,(a,v)=>.012+.03*clamp((v-.25)/.4,0,1),o.bajo);if(o.bajo)return;
    for(const [a,w,z,h] of [[-1,.062,.62,.62],[-.72,.072,.7,.85],[-.42,.078,.76,1.02],[-.1,.08,.78,1.12],[.22,.08,.76,1.08],[.54,.074,.7,.92],[.84,.066,.62,.7]]){const l=.3,f=pt(a*.8+l,z,.092*h);f.y+=.012*h;mecha(P,[pt(a,.02,.004),pt(a*.96+l*.25,.24,.055*h),pt(a*.9+l*.6,.5,.09*h),f],w,.46,.95+.1*Math.sin(a*9));}
    for(const [a,f,h,w] of [[-.95,.42,.8,.06],[-.45,.5,1.12,.066],[.1,.52,1.25,.068],[.62,.46,1.05,.062],[1.5,.5,.65,.055],[-1.5,.5,.6,.055],[2.2,.5,.7,.066],[-2.2,.5,.7,.066],[3,.5,.75,.068],[2.65,.3,.45,.06],[-2.65,.3,.45,.06],[1.85,.3,.4,.055],[-1.85,.3,.4,.055]]){const e=pt(a+.12,f+.26,.085*h);mecha(P,[pt(a,f),pt(a,f+.12,.07*h),e,e.clone().add(vec3(.03,.025*h,-.015))],w,.5,.88);}},
  corto(P,o){const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,(a,v)=>.016+.022*Math.sin(Math.min(1,v*1.3)*1.57),o.bajo);if(o.bajo)return;
    for(let j=0;j<3;j++){const N=[8,7,5][j];for(let i=0;i<N;i++){const a=(i-(N-1)/2)*(2.3/N)+.1*(j%2),k=Math.sin(i*4.1+j);mecha(P,[pt(a*.7-.1,.72-j*.02+j*.12,.03),pt(a*.9,.42+j*.14,.05),pt(a+.08,.16+j*.17,.04),pt(a+.14+.04*k,.02+j*.17-.03*(j===0?1+k:0),.022)],.06,.42,.96-.05*j);}}
    for(const s of [-1,1])for(let i=0;i<5;i++)mecha(P,[pt(s*(1.25+i*.38),.75,.03),pt(s*(1.3+i*.38),.45,.036),pt(s*(1.34+i*.38),.14,.02)],.066,.32,.84);},
  lado(P,o){const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,(a,v)=>.014+.026*Math.sin(Math.min(1,v*1.2)*1.57),o.bajo);if(o.bajo)return;
    for(let i=0;i<6;i++)mecha(P,[pt(.56,.05+i*.13,.012),pt(.15-i*.05,.16+i*.12,.062-i*.004),pt(-.5-i*.09,.16+i*.1,.056),pt(-1.05-i*.16,.05+i*.05,.024)],.07,.42,1-.03*i);
    for(let i=0;i<4;i++)mecha(P,[pt(.62,.08+i*.17,.01),pt(.92+i*.06,.2+i*.12,.034),pt(1.24+i*.12,.06+i*.03,.018)],.06,.36,.88);
    for(let i=0;i<5;i++)mecha(P,[pt(2+i*.57,.8,.02),pt(2+i*.57,.45,.034),pt(2+i*.57,.08,.014)],.085,.28,.84);},
  rulos(P,o){const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,()=>.02,o.bajo),n=o.bajo?0:78,c=new THREE.Color();for(let i=0;i<n;i++){const f=1-Math.sqrt((i+.5)/n),a=((i*2.39996)%6.2832)-Math.PI,k=.5+.5*Math.sin(i*12.9),q=pt(a,Math.max(.05,f),.022+k*.016),r=.042+k*.02,h=.84+.2*k*clamp((q.y-.3)/.25,.2,1);P.push(rp_pinta(new THREE.SphereGeometry(r,CAL<.8?7:10,CAL<.8?5:7).translate(q.x,q.y,q.z),c.setScalar(h).getHex()));}},
  tirante(P,o,f1=.95){const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,(a,v)=>.014+.014*Math.sin(v*2.8),o.bajo);if(!o.bajo)for(let i=0;i<11;i++){const a=(i-5)*.27;mecha(P,[pt(a,.02,.006),pt(a*1.05,.36,.03),pt(a*1.25,.7,.03),pt(a*1.7,f1,.012)],.052,.3,.94+.06*(i%2));}return pt;},
  cola(P,o){PELOS_LISOS.tirante(P,o);P.push(rp_pinta(new THREE.TorusGeometry(.042,.02,7,14).rotateX(1.15).translate(0,.13,-.275),0xb3262f));for(const s of [-1,0,1])mecha(P,[vec3(s*.02,.14,-.25),vec3(s*.05,.07,-.33),vec3(s*.05,-.06,-.34),vec3(s*.015,-.19,-.29)],.05,.8,.95);},
  melena(P,o){const L=o.mujer?LINEA_M:LINEA_H.map(([a,y])=>[a,a>1.05&&a<1.8?Math.min(y,.24):y]),pt=baseLisa(P,L,(a,v)=>.018+.02*Math.sin(v*2.7),o.bajo),y1=o.largo?-.34:-.17,c=new THREE.Color();
    P.push(rp_pinta(supL(44,14,(u,v,q)=>{const a=1.02+u*(6.2832-2.04),t=1-v,b=pt(a>Math.PI?a-6.2832:a,.12,.014),k=1+(.02+.1*Math.sin(t*2.2))*(1-.3*t);q.set(b.x*k,b.y+(y1+.02*Math.sin(a*9)-b.y)*t,b.z*k-.02*t);}),(p,i)=>c.setScalar(.8+.14*clamp((p.getY(i)+.1)/.5,0,1))));
    if(!o.bajo)for(const s of [-1,1])for(let i=0;i<5;i++)mecha(P,[pt(s*.06,.06+i*.18,.01),pt(s*(.55+i*.09),.2+i*.12,.05),pt(s*(1.02+i*.12),.03+i*.05,.034)],.066,.38,.97-.03*i);
    for(const s of [-1,1])for(let i=0;i<7;i++){const a=s*(1.08+i*.32),b=pt(a,.16,.03),l=y1-.03*Math.sin(i*3+s);mecha(P,[b,vec3(b.x*1.1,b.y-.13,b.z*1.08+.004),vec3(b.x*1.12,(b.y+l)/2-.03,b.z*1.06),vec3(b.x*1.0,l-.02,b.z*1.0-.01)],.068,.34,.9+.07*(i%2));}},
  trenza(P,o){PELOS_LISOS.tirante(P,o);trenzaLisa(P,[vec3(0,.12,-.27),vec3(0,.02,-.325),vec3(0,-.14,-.32),vec3(0,-.32,-.27)],.05,11);},
  trenzas(P,o){const pt=baseLisa(P,LINEA_M,(a,v)=>.014+.016*Math.sin(v*2.8),o.bajo);if(!o.bajo)for(const s of [-1,1])for(let i=0;i<6;i++)mecha(P,[pt(s*.05,.04+i*.16,.006),pt(s*(.6+i*.12),.24+i*.1,.036),pt(s*(1.15+i*.2),.05+i*.03,.016)],.066,.32,.97-.04*(i%2));
    for(const s of [-1,1])trenzaLisa(P,[vec3(s*.255,.14,-.05),vec3(s*.285,.05,.02),vec3(s*.25,-.1,.1),vec3(s*.2,-.27,.15)],.042,10,o.cinta);},
  mono(P,o){PELOS_LISOS.tirante(P,o,1);const y=o.bajo?.2:.53,z=o.bajo?-.3:-.12,c=new THREE.Color();P.push(rp_pinta(supL(26,14,(u,v,w)=>{const a=u*6.2832,b=(v-.5)*3.1416,R=.095*(1+.05*Math.sin(a*4+b*5));w.set(Math.cos(b)*Math.sin(a)*R,y+Math.sin(b)*R*.85,z+Math.cos(b)*Math.cos(a)*R);}),(p,i)=>c.setScalar(p.getY(i)>y?1.05:.88)));P.push(rp_pinta(new THREE.TorusGeometry(.066,.016,6,20).rotateX(o.bajo?0:1.3).translate(0,y-(o.bajo?0:.06),z+(o.bajo?.05:.02)),o.cinta||0xb3262f));},
  calvo(P,o){baseLisa(P,LINEA_H.map(([a,y])=>[a,a<1.05?.56-.2*a:y]),(a,v)=>.014*(1-v),1);}
};

/* ---------- Une cabeza, pelo, barba y gorro ---------- */
const EDAD_L={nino:1.2,joven:1.1,adulto:1.02,viejo:1.02};
function cabezaLisa(root,D){const hb=root.getObjectByName('head'),B=D.cuerpo||{},ed=B.edad||'joven',F={...D.cara,edad:ed,mujer:B.mujer?1:0},pel=D.pelo||{},col=pel.color??0x3a2e30,g=D.gorro,k=EDAD_L[ed];F.pelo=col;
  const cab=new THREE.Group();cab.name='cabeza';cab.scale.setScalar(k);cab.position.set(0,-.045*(k/1.1),.012);hb.add(cab);const pon=(geo,mat,en=cab,n='')=>{const m=new THREE.Mesh(geo,mat);m.userData.sinBorde=true;m.castShadow=true;m.name=n;en.add(m);return m;};
  const tx=JSON.stringify([F.piel,F.ojos,col,F.j,F.q,F.n,F.m,F.d,ed,F.mujer,F.v,F.ms]);
  pon(geoLiso('cab'+[F.r||0,F.n||0,ed==='adulto'||ed==='viejo',F.mujer],()=>geoCabeza(F)),matLiso('cara'+tx,()=>new THREE.MeshToonMaterial({map:dibujarCabeza(F,CAL<.8?512:1024),gradientMap:GRAD_LISO})),cab,'cara');
  pon(geoLiso('orejas',()=>{const P=[];for(const s of [-1,1]){P.push(rp_pinta(bolaL(0,0,0,.022,.05,.036).rotateY(s*.45).rotateZ(-s*.12).translate(s*.262,.205,-.02),0xffffff));P.push(rp_pinta(bolaL(0,0,0,.012,.031,.021).rotateY(s*.45).rotateZ(-s*.12).translate(s*.272,.207,-.002),0xd9a08c));}return rp_junta(P);}),matLiso('piel'+F.piel,()=>new THREE.MeshToonMaterial({color:F.piel,vertexColors:true,gradientMap:GRAD_LISO})));
  const mp=matLiso('pelo'+col,()=>new THREE.MeshToonMaterial({color:col,vertexColors:true,gradientMap:GRAD_LISO,side:THREE.DoubleSide})),bajo=!!g&&!/trarilonko/.test(g.gorro),est=pel.estilo||'parado',po={mujer:F.mujer,bajo,largo:pel.largo,cinta:pel.cinta};
  pon(geoLiso('pelo'+est+JSON.stringify(po),()=>{const P=[];(PELOS_LISOS[est]||PELOS_LISOS.corto)(P,po);return rp_junta(P);}),mp,cab,'pelo');
  if(AMARRAS[est])pon(geoLiso('amarra'+est,()=>{const P=[];AMARRAS[est](P);return rp_junta(P);}),LISO_MAT,cab,'pelo');
  if(F.barba)pon(geoLiso('barba'+[F.barba,F.r,F.n,ed],()=>{const P=[];barbaLisa(P,F.barba,F);return rp_junta(P);}),mp,cab,'barba');
  if(D.aros&&D.chaway)pon(geoLiso('chaway'+D.aros,()=>{const P=[],e=()=>sup(28,3,(u,v,o)=>{const g=u*6.2832,k=v,x=Math.sin(g),y=Math.cos(g);o.set(x*(.046-.022*k),y*(.046-.022*k)+.013*k,.007*Math.sin(k*3.14));});
    for(const s of [-1,1]){P.push(rp_pinta(new THREE.TorusGeometry(.013,.0035,6,14).translate(s*.268,.15,.012),D.aros),rp_pinta(e().rotateY(s*.45).translate(s*.284,.092,.016),D.aros));}return rp_junta(P);}),LISO_MAT);
  else if(D.aros)pon(geoLiso('aros'+D.aros,()=>{const P=[];for(const s of [-1,1]){P.push(rp_pinta(new THREE.TorusGeometry(.016,.004,6,14).translate(s*.27,.145,0),D.aros));P.push(rp_pinta(new THREE.CylinderGeometry(.018,.026,.03,4).translate(s*.272,.112,0),D.aros));}return rp_junta(P);}),LISO_MAT);
  if(g&&GORROS_DET[g.gorro])pon(geoLiso('gorro'+JSON.stringify(g),()=>{const P=[];GORROS_DET[g.gorro](P,g);return rp_junta(P);}),LISO_MAT,cab,'gorro');}

/* =========================================================
   CUERPO Y ROPA. Cada prenda de PRENDAS recibe K (herramientas) y sus colores, y agrega piezas con K.pon(malla, color, peso).
   peso(p) dice a qué huesos sigue cada punto; PESO trae los de torso, brazo, mano, pierna y pie.
   ========================================================= */
/* altura media del cuadro al que pertenece el vértice: así los colores cambian en línea recta */
const altoQ=(p,i)=>{const b=i-i%6;return(p.getY(b)+p.getY(b+1)+p.getY(b+2)+p.getY(b+3)+p.getY(b+4)+p.getY(b+5))/6;};
const PESO={
  torso:p=>{const h=1-paso(.82,1.0,p.y),c=paso(1.08,1.3,p.y);return[['hips',h],['chest',c],['spine',Math.max(0,1-h-c)]];},
  cadera:()=>[['hips',1]],pecho:()=>[['chest',1]],
  brazo:s=>p=>{const e=paso(1.24,1.07,p.y),m=paso(.95,.87,p.y),k=paso(.2,.31,Math.abs(p.x));return p.y>1.24?[['chest',1-k],['upperarm'+s,k]]:[['upperarm'+s,1-e],['lowerarm'+s,e*(1-m)],['hand'+s,e*m]];},
  mano:s=>()=>[['hand'+s,1]],
  pierna:s=>p=>{const h=paso(.64,.8,p.y),r=1-paso(.36,.52,p.y),f=1-paso(.07,.16,p.y);return h>0?[['hips',h],['upperleg'+s,1-h]]:[['upperleg'+s,1-r],['lowerleg'+s,r*(1-f)],['foot'+s,r*f]];},
  pie:s=>p=>{const t=paso(.17,.24,p.z);return[['foot'+s,1-t],['toes'+s,t]];},
  falda:p=>{const t=(1-paso(.42,.84,p.y))*.96,l=paso(-.12,.12,p.x);return[['hips',1-t],['upperlegl',t*l],['upperlegr',t*(1-l)]];},
  poncho:p=>{const x=Math.abs(p.x),b=.5*paso(.2,.44,x),a=paso(1.02,.84,p.y)*(1-b);return[['chest',1-b-a],['spine',a],[p.x>0?'upperarml':'upperarmr',b]];}};
/* tubo con aros {p centro, r [ancho, fondo]}: lado fija hacia dónde mira el ancho */
function tuboAros(A,{lado=vec3(1,0,0),nu=18,nv=12,cua=1}={}){const C=new THREE.CatmullRomCurve3(A.map(a=>vec3(...a.p)),false,'centripetal'),R=t=>{const k=t*(A.length-1),i=Math.min(A.length-2,k|0),f=k-i,s=f*f*(3-2*f);return[0,1].map(j=>A[i].r[j]+(A[i+1].r[j]-A[i].r[j])*s);},c=vec3(),t=vec3(),x=vec3(),z=vec3();
  return supL(nu,nv,(u,v,o)=>{const s=1-v;C.getPoint(s,c);C.getTangent(s,t);z.crossVectors(lado,t).normalize();x.crossVectors(t,z).normalize();const [a,b]=R(s),g=u*6.2832,X=Math.sin(g),Z=-Math.cos(g),q=e=>Math.sign(e)*Math.pow(Math.abs(e),cua);o.copy(c).addScaledVector(x,q(X)*a).addScaledVector(z,q(Z)*b);});}
const TORSO_H=[[.76,.176,.135,-.03],[.86,.172,.13,-.02],[.98,.176,.132,-.005],[1.12,.2,.146,0],[1.26,.23,.156,-.005],[1.36,.24,.148,-.012],[1.43,.208,.127,-.018],[1.485,.137,.106,-.02],[1.53,.098,.093,-.018]],
  TORSO_M=[[.76,.182,.14,-.03],[.86,.163,.124,-.02],[.98,.152,.118,-.005],[1.12,.168,.13,.002],[1.26,.198,.15,0],[1.36,.208,.14,-.012],[1.43,.186,.118,-.018],[1.485,.125,.1,-.02],[1.53,.09,.088,-.018]];
function herramientas(B){const Q=[],w=B.ancho||1,T0=(B.mujer?TORSO_M:TORSO_H).map(([y,a,b,z])=>[y,a*(1+(w-1)*(y<1.4?1:.4)),b*(1+(w-1)*(y<1.4?1.35:.4)),z]),X=B.mujer?.9:1;
  const en=(y,e=0)=>{let i=T0.findIndex((a,j)=>j+1<T0.length&&T0[j+1][0]>=y);if(i<0)i=T0.length-2;const A=T0[i],C=T0[i+1],f=clamp((y-A[0])/(C[0]-A[0]),0,1),s=f*f*(3-2*f);return[A[1]+(C[1]-A[1])*s+e,A[2]+(C[2]-A[2])*s+e,A[3]+(C[3]-A[3])*f];};
  const K={B,Q,w,lados:[['l',1],['r',-1]],en,pon:(g,col,peso)=>Q.push([rp_pinta(g,col),peso]),
    /* aros del torso entre dos alturas, separados e de la piel */
    torso:(e,y0,y1,nv=14)=>supL(34,nv,(u,v,o)=>{const y=y0+(y1-y0)*v,[a,b,z]=en(y,e),g=u*6.2832;o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),
    /* lámina alrededor del torso, desde el ángulo a0(v) hasta a1(v); 0 es adelante */
    manto:(e,a0,a1,y0,y1,nu=34,nv=14)=>supL(nu,nv,(u,v,o)=>{const y=y0+(y1-y0)*v,[a,b,z]=en(y,typeof e==='function'?e(u,v):e),g=a0(v)+(a1(v)-a0(v))*u;o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),
    frente:(x,y,e=0)=>{const [a,b,z]=en(y,e);return z+b*Math.sqrt(Math.max(0,1-(x/a)**2));},
    tubo:(A,o={})=>tuboAros(A.map(q=>({p:q.p,r:q.r.map(r=>r*(o.fijo?1:1+(w-1)*.8))})),o),
    boton:(x,y,e,c=0xe6b548,r=.012)=>K.pon(bolaL(x,y,K.frente(x,y,e)+.004,r,r,r*.6),c,PESO.torso),
    /* hombro a muneca: tramo de manga con radio extra */
    manga:(s,e,largo)=>{const L=[[.15*X,1.415,-.02,.06,.06],[.21*X,1.42,-.026,.083,.09],[.283*X+.005,1.385,-.037,.088,.092],[.35,1.29,-.05,.08,.082],[.41,1.175,-.062,.077,.077],[.445,1.105,-.062,.073,.073],[.482,1.03,-.052,.07,.07],[.53,.94,-.035,.06,.06],[.556,.885,-.022,.055,.057]];const m=B.mujer?.88:1;return K.tubo(L.slice(0,largo?9:6).map(q=>({p:[s*q[0],q[1],q[2]],r:[q[3]*m+e,q[4]*m+e]})),{lado:vec3(0,0,1),nv:largo?18:12});}};
  return K;}
const PRENDAS={
  /* piel que queda a la vista: cuello, brazos, manos, pantorrillas */
  piel(K,{c,brazo=1,pierna=1,pie}){const {pon,tubo}=K,m=K.B.mujer?.86:1,b=m*(K.B.edad==='nino'?.92:1);
    pon(tubo([{p:[0,1.4,-.02],r:[.09*m,.085*m]},{p:[0,1.52,-.018],r:[.078*m,.076*m]},{p:[0,1.66,-.015],r:[.078*m,.076*m]}],{fijo:1,nv:8}),c,p=>{const k=paso(1.5,1.6,p.y);return[['chest',1-k],['head',k]];});
    for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z];
      if(brazo)pon(tubo([...(brazo>1?[{p:X(.2,1.4,-.026),r:[.05*b,.05*b]},{p:X(.27,1.375,-.036),r:[.069*b,.072*b]},{p:X(.35,1.27,-.054),r:[.064*b,.066*b]}]:[]),{p:X(.415,1.16,-.066),r:[.058*b,.058*b]},{p:X(.462,1.075,-.058),r:[.066*b,.064*b]},{p:X(.51,.985,-.042),r:[.06*b,.058*b]},{p:X(.55,.905,-.026),r:[.047*b,.05*b]},{p:X(.574,.84,-.01),r:[.046*b,.052*b]},{p:X(.592,.785,.004),r:[.04*b,.05*b]}],{lado:vec3(0,0,1)}),c,PESO.brazo(n));
      if(pierna)pon(tubo([{p:X(.21,.38,.004),r:[.06*b,.062*b]},{p:X(.23,.28,.03),r:[.066*b,.07*b]},{p:X(.258,.18,.066),r:[.053*b,.055*b]},{p:X(.278,.09,.085),r:[.045*b,.048*b]}],{nv:9}),c,PESO.pierna(n));
      /* mano que empuña: palma, cuatro dedos y pulgar alrededor del arma */
      const h=b*1.12,cen=vec3(...X(.611,.703,.019)),eje=vec3(0,.12,1).normalize(),afu=vec3(s*.95,.28,0).normalize(),arr=vec3().crossVectors(eje,afu).normalize(),PM=PESO.mano(n);if(arr.y<0)arr.negate();const L=(a,r,e)=>cen.clone().addScaledVector(afu,a*h).addScaledVector(arr,r*h).addScaledVector(eje,e*h);
      const pal=L(.018,.05,0);pon(bolaL(0,0,0,.038*h,.066*h,.064*h).applyMatrix4(new THREE.Matrix4().makeBasis(afu,arr,eje)).translate(pal.x,pal.y,pal.z),c,PM);
      for(let i=0;i<4;i++){const z=-.044+i*.0295,q=[],l=[.9,1,1,.92][i];for(let k=0;k<=5;k++){const g=.95-k/5*3.35*l,R=.0375;q.push(L(Math.cos(g)*R,Math.sin(g)*R*1.08,z));}pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),CAL<.8?5:8,.0185*h,CAL<.8?6:8),c,PM);pon(bolaL(q[5].x,q[5].y,q[5].z,.0185*h),c,PM);}
      {const q=[L(.004,.062,.034),L(-.03,.05,.05),L(-.043,.018,.05),L(-.032,-.012,.044)];pon(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),CAL<.8?5:8,.0205*h,CAL<.8?6:8),c,PM);pon(bolaL(q[3].x,q[3].y,q[3].z,.0205*h),c,PM);}}},
  camisa(K,{c,c2,manga='arremangada',escote=1}){const {pon}=K,piel=K.piel;pon(K.torso(0,.76,1.53,18),c,PESO.torso);
    if(escote){pon(supL(8,8,(u,v,o)=>{const y=1.315+.2*v,x=(u*2-1)*.07*v;o.set(x,y,K.frente(x,y)+.007);}),piel,PESO.torso);
      for(const s of [-1,1])pon(supL(7,10,(u0,v,o)=>{const u=s>0?u0:1-u0,t=v,x=s*(.004+.092*t),y=1.305+.225*t,k=u*(.05-.018*t),X=x+s*k,Y=Math.min(1.5,y-k*.35);o.set(X,y-k*.35,K.frente(Math.min(.12,Math.abs(X)),Y)+.024*(1-t*.3)+.006*Math.sin(u*3.14)-.05*paso(.75,1,t));}),c2,PESO.torso);}
    else pon(K.tubo([{p:[0,1.47,-.02],r:[.115,.105]},{p:[0,1.5,-.018],r:[.1,.098]},{p:[0,1.545,-.014],r:[.098,.096]},{p:[0,1.55,-.014],r:[.085,.084]}],{fijo:1,nv:6}),c2,PESO.pecho);
    for(const [n,s] of K.lados){if(manga==='nada')continue;pon(K.manga(s,0,manga==='larga'),c,PESO.brazo(n));const X=(x,y,z)=>[s*x,y,z];
      if(manga==='larga')pon(K.tubo([{p:X(.535,.93,-.032),r:[.06,.062]},{p:X(.54,.92,-.03),r:[.068,.07]},{p:X(.562,.87,-.018),r:[.066,.068]},{p:X(.566,.86,-.016),r:[.05,.05]}],{lado:vec3(0,0,1),nv:7}),c2,PESO.brazo(n));
      else pon(K.tubo([{p:X(.425,1.15,-.063),r:[.074,.074]},{p:X(.43,1.14,-.063),r:[.09,.09]},{p:X(.448,1.1,-.06),r:[.091,.091]},{p:X(.46,1.075,-.058),r:[.082,.082]},{p:X(.455,1.08,-.058),r:[.05,.05]}],{lado:vec3(0,0,1),nv:9}),c2,PESO.brazo(n));}},
  chaleco(K,{c,borde,botones=0xe6b548}){const or=v=>.52-.12*Math.sin(v*2.6)+.1*paso(.7,1,v),{pon}=K;pon(K.manto(.014,or,v=>6.2832-or(v),.9,1.44),c,PESO.torso);pon(K.manto(.019,or,v=>6.2832-or(v),.9,.925,34,2),borde,PESO.torso);
    for(const s of [-1,1]){pon(K.manto(.02,v=>s*(or(v)-.02),v=>s*(or(v)+.085),.9,1.44,3),borde,PESO.torso);for(let i=0;i<4;i++){const y=.98+i*.095,g=or((y-.9)/.54)+.17,[a]=K.en(y,.014);K.boton(s*Math.sin(g)*a,y,.014,botones);}}},
  faja(K,{c,c2,caida=1}){const {pon}=K;pon(K.manto((u,v)=>.012+.012*Math.sin(v*3.14),()=>0,()=>6.2832,.8,.905,34,5),c,PESO.torso);pon(K.manto(.0265,()=>0,()=>6.2832,.848,.858,34,2),c2,PESO.torso);
    if(caida)for(const [dx,l] of [[0,.2],[.05,.16]])pon(sup(4,8,(u,v,o)=>{const t=1-v;o.set(-.135-dx*.7+(u-.5)*(.05+.02*t)-t*.02,.85-l*t,.112-dx*.5+.03*Math.sin(t*2)+(K.w-1)*.15);}),(p,i)=>new THREE.Color(altoQ(p,i)<.85-l*.82?c2:c),PESO.cadera);},
  pantalon(K,{c,c2,largo='corto'}){const {pon,tubo}=K;pon(tubo([{p:[0,.6,-.045],r:[.05,.08]},{p:[0,.66,-.045],r:[.165,.13]},{p:[0,.74,-.035],r:[.187,.146]},{p:[0,.84,-.025],r:[.178,.137]}],{nu:28,nv:9}),c,PESO.cadera);
    for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z];
      if(largo==='corto'){pon(tubo([{p:X(.098,.77,-.04),r:[.09,.12]},{p:X(.125,.7,-.045),r:[.11,.128]},{p:X(.165,.57,-.028),r:[.112,.118]},{p:X(.198,.45,-.008),r:[.108,.112]},{p:X(.212,.37,.008),r:[.096,.1]},{p:X(.217,.335,.016),r:[.07,.075]}],{nu:20,nv:15}),c,PESO.pierna(n));
        pon(tubo([{p:X(.213,.36,.01),r:[.085,.09]},{p:X(.214,.35,.012),r:[.09,.095]},{p:X(.219,.322,.02),r:[.088,.093]},{p:X(.221,.312,.022),r:[.07,.075]}],{nv:6}),c2,PESO.pierna(n));}
      else pon(tubo([{p:X(.098,.77,-.04),r:[.09,.12]},{p:X(.125,.7,-.045),r:[.106,.125]},{p:X(.165,.57,-.028),r:[.1,.106]},{p:X(.2,.44,-.006),r:[.082,.087]},...(largo==='metido'?[{p:X(.212,.38,.008),r:[.07,.075]}]:[{p:X(.235,.28,.035),r:[.077,.082]},{p:X(.268,.13,.078),r:[.07,.076]},{p:X(.27,.12,.08),r:[.055,.06]}])],{nu:20,nv:18}),c,PESO.pierna(n));}},
  /* botin, bota (alta) u ojota (pie desnudo con correas) */
  calzado(K,{c,c2,tipo='botin'}){const {pon,tubo}=K,oj=tipo==='ojota';for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],pi=oj?K.piel:c;
      if(tipo==='botin')pon(tubo([{p:X(.25,.205,.052),r:[.055,.057]},{p:X(.251,.2,.053),r:[.069,.071]},{p:X(.258,.165,.062),r:[.067,.07]},{p:X(.272,.1,.078),r:[.058,.064]},{p:X(.278,.05,.085),r:[.055,.066]}],{nv:9}),(p,i)=>new THREE.Color(altoQ(p,i)>.168?c2:c),PESO.pierna(n));
      if(tipo==='bota'){pon(tubo([{p:X(.2,.43,-.004),r:[.07,.075]},{p:X(.204,.42,-.002),r:[.093,.098]},{p:X(.222,.33,.02),r:[.09,.095]},{p:X(.25,.2,.053),r:[.074,.077]},{p:X(.272,.1,.078),r:[.06,.066]},{p:X(.278,.05,.085),r:[.056,.067]}],{nv:14}),(p,i)=>new THREE.Color(altoQ(p,i)>.375?c2:c),PESO.pierna(n));}
      const di=vec3(s*.44,0,.9).normalize(),pe=vec3(di.z,0,-di.x),o=vec3(s*.272,0,.075),pp=(d,y)=>o.clone().addScaledVector(di,d).setY(y).toArray();
      pon(tubo([{p:pp(-.075,.045),r:[.012,.012]},{p:pp(-.062,.05),r:[.045,.042]},{p:pp(0,.062),r:[.056,.056]},{p:pp(.07,.056),r:[.057,.05]},{p:pp(.14,.045),r:[.063,.04]},{p:pp(.2,.038),r:[.052,.034]},{p:pp(.232,.034),r:[.012,.014]}],{lado:pe,fijo:1,nv:16}),pi,PESO.pie(n));
      pon(tubo([{p:pp(-.082,.012),r:[.01,.011]},{p:pp(-.068,.012),r:[.05,.013]},{p:pp(.05,.012),r:[.06,.013]},{p:pp(.15,.012),r:[.068,.013]},{p:pp(.215,.012),r:[.055,.013]},{p:pp(.243,.012),r:[.012,.011]}],{lado:pe,nu:14,nv:12,cua:.6,fijo:1}),c2,PESO.pie(n));
      if(oj)for(const [d,r,h] of [[.03,.062,.058],[.135,.068,.044]])pon(tubo([{p:pp(d-.014,h),r:[r,h]},{p:pp(d+.014,h-.004),r:[r,h-.004]}],{lado:pe,fijo:1,nv:2}),c,PESO.pie(n));}},
  falda(K,{c,c2,franja,y1=.17,vuelo=1}){const {pon}=K,f=(u,v,o)=>{const a=u*6.2832,t=1-v,y=.89-(.89-y1)*t,[w,d,z]=K.en(.89,.012),pl=.012*Math.sin(a*11)*t*t*vuelo;o.set(Math.sin(a)*(w+(.17+pl)*Math.pow(t,.8)*vuelo),y,z+.02*t+Math.cos(a)*(d+(.17+pl)*Math.pow(t,.8)*vuelo));};
    pon(supL(48,16,f),(p,i)=>{const y=altoQ(p,i),z=(y-y1)/(.89-y1);return new THREE.Color(franja&&z>.1&&z<.17?franja:z<.075?c2:c);},PESO.falda);},
  delantal(K,{c,c2}){K.pon(supL(12,10,(u,v,o)=>{const t=1-v,y=.88-.48*t,a=(u*2-1)*(.62-.05*t),[w,d,z]=K.en(.89,.024);o.set(Math.sin(a)*(w+.15*Math.pow(t,.8)),y,z+.02*t+Math.cos(a)*(d+.162*Math.pow(t,.8)));}),(p,i)=>new THREE.Color(altoQ(p,i)<.44?c2:c),PESO.falda);},
  corpino(K,{c,borde,cordon=0xf3e3c0}){const {pon}=K,or=v=>.2+.24*v;pon(K.manto(.012,or,v=>6.2832-or(v),.87,1.33),c,PESO.torso);for(const s of [-1,1])pon(K.manto(.018,v=>s*(or(v)-.02),v=>s*(or(v)+.07),.87,1.33,3),borde,PESO.torso);
    for(let i=0;i<4;i++){const y=.95+i*.095,x=Math.sin(or((y-.87)/.46))*K.en(y)[0];pon(tubo([[-x,y-.03,K.frente(x,y)+.018],[0,y,K.frente(0,y)+.024],[x,y+.03,K.frente(x,y)+.018]],.005,8),cordon,PESO.torso);}
    for(const [n,s] of K.lados)pon(tubo([[s*.13,1.32,K.frente(.13,1.32)+.012],[s*.145,1.44,.075],[s*.14,1.475,-.02],[s*.14,1.42,-.13],[s*.13,1.3,-.155]],.02,16),c,PESO.pecho);},
  panuelo(K,{c,c2}){const {pon}=K;pon(tubo(Array.from({length:14},(_,i)=>{const a=i/14*6.2832;return[Math.sin(a)*.125,1.5-.035*Math.cos(a),-.018+Math.cos(a)*.122];}),.03,28,true),c,PESO.pecho);
    pon(supL(10,6,(u,v,o)=>{const a=Math.PI+(u-.5)*2.1*(1-v*.95),y=1.5-.26*v,[w,d,z]=K.en(y,.024);o.set(Math.sin(a)*w,y,z+Math.cos(a)*d);}),(p,i)=>new THREE.Color(altoQ(p,i)<1.32&&c2?c2:c),PESO.torso);pon(bolaL(0,1.452,.118,.034,.03,.026),c,PESO.pecho);for(const s of [-1,1])pon(sup(3,5,(u,v,o)=>o.set(s*(.014+.05*v)+(u-.5)*(.024+.055*Math.sin(v*2.5)),1.445-.12*v,.128+.02*v)),c,PESO.torso);},
  /* casaca militar: cerrada, peto de otro color, cuello alto, faldones y puños */
  casaca(K,{c,vivos,boton=0xe6b548,charreteras,peto=1}){const {pon}=K;pon(K.manto(.016,()=>0,()=>6.2832,.82,1.52,36,16),c,PESO.torso);
    if(peto){const pa=v=>.34+.38*v;pon(K.manto(.024,v=>-pa(v),pa,.92,1.44,14),vivos,PESO.torso);for(const s of [-1,1])for(let i=0;i<5;i++){const y=.96+i*.1,g=pa((y-.92)/.52)-.09,[a]=K.en(y,.024);K.boton(s*Math.sin(g)*a,y,.024,boton);}}else for(let i=0;i<7;i++)K.boton(0,.92+i*.082,.016,boton);
    pon(K.tubo([{p:[0,1.45,-.02],r:[.15,.13]},{p:[0,1.48,-.018],r:[.12,.115]},{p:[0,1.56,-.012],r:[.112,.108]},{p:[0,1.565,-.012],r:[.09,.088]}],{fijo:1,nv:7}),vivos,PESO.pecho);
    for(const s of [-1,1])pon(supL(12,10,(u,v,o)=>{const t=1-v,g=s*(1.15+1.92*u),y=.86-.36*t,[w,d,z]=K.en(.86,.02);o.set(Math.sin(g)*(w+.075*t),y,z+Math.cos(g)*(d+.085*t)-.02*t);}),(p,i)=>new THREE.Color(altoQ(p,i)<.535?vivos:c),PESO.falda);
    for(const [n,s] of K.lados){pon(K.manga(s,.008,1),c,PESO.brazo(n));const X=(x,y,z)=>[s*x,y,z];pon(K.tubo([{p:X(.505,.99,-.045),r:[.07,.07]},{p:X(.508,.98,-.043),r:[.084,.084]},{p:X(.56,.88,-.02),r:[.076,.077]},{p:X(.565,.87,-.018),r:[.05,.052]}],{lado:vec3(0,0,1),nv:8}),vivos,PESO.brazo(n));
      if(charreteras){pon(new THREE.CylinderGeometry(.078,.085,.026,18).scale(1.15,1,.95).rotateZ(-s*.42).translate(s*.262,1.487,-.03),charreteras,PESO.brazo(n));for(let i=0;i<13;i++){const a=(i/12-.5)*3.3;pon(new THREE.CylinderGeometry(.011,.009,.075,6).rotateZ(s*.12).translate(s*(.268+Math.cos(a)*.088),1.435,-.03+Math.sin(a)*.08),i%2?0xf4cf6a:charreteras,PESO.brazo(n));}}}},
  correaje(K,{c=0xf6f2ea,hebilla=0xe6b548}){for(const s of [-1,1])K.pon(supL(44,2,(u,v,o)=>{const g=u*6.2832,y=1.19+s*.2*Math.sin(g)+(v-.5)*.05,[a,b,z]=K.en(y,.031);o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),c,PESO.torso);K.pon(new THREE.CylinderGeometry(.036,.036,.014,16).rotateX(1.5708).translate(0,1.19,K.frente(0,1.19,.04)),hebilla,PESO.torso);},
  cinturon(K,{c,hebilla=0xe6b548,e=.03}){K.pon(K.manto(e,()=>0,()=>6.2832,.865,.92,34,3),c,PESO.torso);K.pon(new THREE.BoxGeometry(.075,.062,.014).translate(0,.892,K.frente(0,.892,e)+.004),hebilla,PESO.torso);},
  coleto(K,{c,c2}){const {pon}=K;pon(K.manto(v=>.02,()=>.03,()=>6.2532,.84,1.46,36,14),c,PESO.torso);for(const s of [-1,1]){pon(K.manto(.026,()=>s*.02,()=>s*.12,.84,1.44,2),c2,PESO.torso);for(let i=0;i<5;i++)K.boton(s*.03,.98+i*.095,.03,0xd9b46a,.01);}
    pon(supL(36,5,(u,v,o)=>{const t=1-v,g=.06+u*6.16,y=.86-.14*t,[w,d,z]=K.en(.86,.022);o.set(Math.sin(g)*(w+.035*t),y,z+Math.cos(g)*(d+.04*t));}),(p,i)=>new THREE.Color(altoQ(p,i)<.745?c2:c),PESO.falda);
    for(const [n,s] of K.lados)pon(K.tubo([{p:[s*.19,1.43,-.024],r:[.085,.095]},{p:[s*.27,1.41,-.035],r:[.103,.108]},{p:[s*.325,1.335,-.044],r:[.1,.1]},{p:[s*.33,1.325,-.045],r:[.08,.08]}],{lado:vec3(0,0,1),nv:7}),c2,PESO.brazo(n));},
  coraza(K,{c,borde}){const {pon}=K;pon(K.manto((u,v)=>.034+.02*Math.max(0,Math.cos(u*6.2832))*Math.sin(v*3.14),()=>0,()=>6.2832,.9,1.42,36,16),c,PESO.torso);for(const [y0,y1] of [[.885,.92],[1.4,1.435]])pon(K.manto(.046,()=>0,()=>6.2832,y0,y1,36,2),borde,PESO.torso);
    for(const s of [-1,1]){for(const y of [1.34,1.12])K.boton(s*.13,y,.05,borde,.015);pon(tubo([[s*.12,1.4,K.frente(.12,1.4,.05)],[s*.145,1.47,.06],[s*.145,1.49,-.03],[s*.13,1.4,-.17]],.024,14),borde,PESO.pecho);}
    for(const [n,s] of K.lados)for(let i=0;i<2;i++)pon(K.tubo([{p:[s*(.2+i*.05),1.44-i*.045,-.026-i*.006],r:[.095,.103]},{p:[s*(.28+i*.045),1.41-i*.06,-.036-i*.006],r:[.115,.118]},{p:[s*(.33+i*.035),1.335-i*.06,-.045-i*.004],r:[.108,.108]}],{lado:vec3(0,0,1),nv:5}),i?borde:c,PESO.brazo(n));},
  /* poncho, manta o makuñ. dibujo: 'listas' (a lo largo), 'cruces' (guemil escalonado) o 'liso' */
  poncho(K,{c,c2,c3=0xf6f0e0,dibujo='listas',largo=1}){const NU=96,NV=26,f=(u,v,o)=>{const a=u*6.2832,s=Math.sin(a),q=Math.cos(a),as=Math.abs(s),k=Math.pow(v,.72);o.set(s*(.115+.43*k),1.525-.075*as*Math.min(1,v*2)-(.6*largo-.2*as)*Math.pow(v,1.35)+.01*Math.sin(a*8)*v,-.018+q*(.115+.17*Math.sqrt(v)*K.w+.03*v+.016*Math.sin(a*6)*v));},co=new THREE.Color();
    K.pon(sup(NU,NV,(u,v,o)=>f(u,v,o)),(p,i)=>{const q=i/6|0,x=q%NU,y=q/NU|0,/* 0 abajo del cuello */ r=NV-1-y;const dx=Math.min(x,NU-x-1),de=Math.abs(x-47.5)|0;
      if(r>NV-3)return co.set(c2);if(dibujo==='listas'){const t=x%16;return co.set(t<6?c:t<8?c3:t<10?c2:t<12?c3:c);}
      if(dibujo==='cruces'){for(const d of [dx,de]){const yy=r-12.5,g=Math.abs(yy)+d*.9;if(d<9&&g<9.5){const e=Math.max(Math.abs(yy)|0,0)+d|0;if(e<9)return co.set(e<2?c2:e<4?c3:e<6?c:e<8?c3:c);}}const l=Math.min(dx,de);if(l===12||l===13)return co.set(c3);return co.set(c);}return co.set(c);},PESO.poncho);
    const w=vec3(),cu=[];for(let i=0;i<20;i++){f(i/20,.0,w);cu.push([w.x,w.y,w.z]);}K.pon(tubo(cu,.016,36,true),c2,PESO.pecho);for(let i=0;i<56;i++){f(i/56,1,w);K.pon(new THREE.CylinderGeometry(.008,.005,.055,4).translate(w.x,w.y-.022,w.z),i%2?c3:c2,PESO.poncho);}},
  /* küpam: vestido oscuro que cruza y deja un hombro libre, con trarüwe (faja labrada) */
  kupam(K,{c,borde,f1=0xb3262f,f2=0xf6f0e0}){const {pon}=K,co=new THREE.Color(),alto=g=>1.42+.03*Math.sin(g)-.02*Math.cos(g);pon(supL(40,16,(u,v,o)=>{const g=u*6.2832,y=.86+(alto(g)-.86)*v,[a,b,z]=K.en(y,.013);o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),c,PESO.torso);
    pon(supL(40,2,(u,v,o)=>{const g=u*6.2832,y=alto(g)-.012+.02*v,[a,b,z]=K.en(y,.019);o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),borde,PESO.torso);
    pon(tubo([[.1,1.42,K.frente(.1,1.42,.015)],[.135,1.475,.05],[.14,1.49,-.03],[.12,1.42,-.135]],.034,14),c,PESO.pecho);pon(new THREE.CylinderGeometry(.03,.03,.01,16).rotateX(1.2).translate(.12,1.462,.098),0xd8dee4,PESO.pecho);
    PRENDAS.falda(K,{c,c2:borde,franja:borde,y1:.2,vuelo:.72});
    pon(sup(60,5,(u,v,o)=>{const g=u*6.2832,y=.83+.095*v,[a,b,z]=K.en(y,.03);o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),(p,i)=>{const q=i/6|0,x=q%60,y=q/60|0;return co.set(y===0||y===4?f1:(Math.abs(x%6-2.5)|0)+Math.abs(y-2)<2?f2:f1);},PESO.torso);},
  /* ikülla: paño sobre los hombros, prendido adelante */
  ikulla(K,{c,borde}){const f=(u,v,o)=>{const g=.42+u*(6.2832-.84),t=1-v,s=Math.sin(g),q=Math.cos(g);o.set(s*(.13+.25*Math.pow(t,.6)),1.49-.06*Math.abs(s)-(.36+.13*(1-Math.abs(s)))*t,-.02+q*(.12+.14*Math.sqrt(t)));};K.pon(supL(44,14,f),(p,i)=>new THREE.Color(c),PESO.poncho);K.pon(supL(44,2,(u,v,o)=>{f(u,.0+v*.09,o);o.x*=1.012;o.z*=1.012;}),borde,PESO.poncho);},
  /* joyas de plata */
  plata(K,{tipo='trapelakucha'}){const {pon}=K,P=0xdfe5ea,S=0xb8c2cc,z=(y,e=.03)=>K.frente(0,y,e);pon(new THREE.CylinderGeometry(.052,.052,.012,20).rotateX(1.5708).scale(1,.72,1).translate(0,1.36,z(1.36)),P,PESO.torso);for(let i=0;i<3;i++)for(const s of [-1,0,1])pon(new THREE.BoxGeometry(.014,.05,.007).translate(s*.027,1.3-i*.055,z(1.3-i*.055)),i%2?P:S,PESO.torso);
    pon(new THREE.BoxGeometry(.095,.03,.01).translate(0,1.155,z(1.155)),P,PESO.torso);for(let i=-2;i<=2;i++)pon(new THREE.CylinderGeometry(.013,.013,.007,12).rotateX(1.5708).translate(i*.021,1.12-.008*(2-Math.abs(i)),z(1.12)),S,PESO.torso);},
  collar(K,{c=0xd8432f,c2=0xf6f0e0}){for(let i=0;i<13;i++){const a=(i-6)*.24,y=1.45-.075*Math.cos(a);K.pon(bolaL(Math.sin(a)*.1,y,K.frente(Math.sin(a)*.1,y,.012)+.002,.013),i%2?c2:c,PESO.torso);}},
  canasto(K,{c=0xc79a5c,c2=0x8a5f34,verde=0x5fae4e,e=.035}){const {pon}=K,cx=0,cy=1.12,cz=-.27;pon(supL(22,8,(u,v,o)=>{const a=u*6.2832,r=.115+.05*v;o.set(cx+Math.sin(a)*r,cy-.17+.32*v,cz+Math.cos(a)*r*.8);}),(p,i)=>new THREE.Color(((altoQ(p,i)*40)|0)%2?c:c2),PESO.pecho);pon(tubo(Array.from({length:14},(_,i)=>{const a=i/14*6.2832;return[Math.sin(a)*.168,cy+.15,cz+Math.cos(a)*.136];}),.014,28,true),c2,PESO.pecho);
    for(let i=0;i<14;i++){const a=i*2.4,r=.02+.007*i;pon(bolaL(cx+Math.sin(a)*r,cy+.17+.035*Math.sin(i*3),cz+Math.cos(a)*r*.8,.045,.06,.035),i%4===3?0xffd23c:i%2?verde:0x7cc45a,PESO.pecho);}for(const s of [-1,1])pon(tubo([[s*.1,1.24,-.17],[s*.13,1.48,-.04],[s*.13,1.38,K.frente(.13,1.38,e)],[s*.15,1.12,K.frente(.13,1.12,e)-.01],[s*.17,1.0,-.12]],.013,18),c2,PESO.torso);},
  vello(){}
};
function cuerpoLiso(root,D){let sk;root.traverse(o=>{if(o.isSkinnedMesh){sk??=o;o.visible=false;}});const k='cuerpo'+JSON.stringify([D.cuerpo,D.ropa,D.cara.piel]);
  const g=geoLiso(k,()=>{const K=herramientas(D.cuerpo||{});K.piel=D.cara.piel;for(const [n,o] of D.ropa)if(PRENDAS[n])PRENDAS[n](K,n==='piel'?{c:K.piel,...o}:o||{});
    const Q=K.Q,g=rp_junta(Q.map(q=>q[0])),N=g.attributes.position.count,I=new Uint16Array(N*4),W=new Float32Array(N*4),id={};sk.skeleton.bones.forEach((b,i)=>id[b.name]=i);let n=0;const v=vec3(),p=g.attributes.position;
    for(const [q,f] of Q)for(let i=0,m=q.attributes.position.count;i<m;i++,n++){const L=f(v.fromBufferAttribute(p,n)).filter(x=>x[1]>.001).sort((a,b)=>b[1]-a[1]).slice(0,4),s=L.reduce((a,x)=>a+x[1],0)||1;L.forEach(([b,w],j)=>{I[n*4+j]=id[b];W[n*4+j]=w/s;});}
    g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));return g;});
  const m=new THREE.SkinnedMesh(g,LISO_MAT);m.name='cuerpo';m.userData.ropa=m.userData.sinBorde=true;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;sk.parent.add(m);m.bind(sk.skeleton,sk.bindMatrix);}
/* quita del dibujo la malla del modelo y arma el personaje liso sobre sus huesos */
function armarLiso(root,def){const c0=CAL;CAL=def.cal||1;try{cuerpoLiso(root,def.liso);cabezaLisa(root,def.liso);}finally{CAL=c0;}}

/* ---------- Armas y escudos lisos. Nacen en la mano; el filo o la punta va hacia +y ---------- */
const ARMAS_L={
  sword(P){const cx=y=>-.16*Math.pow(Math.max(0,y-.1),2);P.push(rp_pinta(new THREE.CylinderGeometry(.021,.024,.17,12),0x4a2c22));for(let i=0;i<4;i++)P.push(rp_pinta(new THREE.TorusGeometry(.0235,.004,6,14).rotateX(1.5708).translate(0,-.055+i*.035,0),0xd9a93e));
    P.push(rp_pinta(bolaL(0,-.1,0,.033),0xe6b548),rp_pinta(new THREE.CylinderGeometry(.058,.05,.022,18).scale(1.25,1,.62).translate(.01,.095,0),0xe6b548),rp_pinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.055,.095,0],[.088,.04,0],[.075,-.06,0],[.01,-.105,0]].map(p=>vec3(...p))),16,.0095,8),0xe6b548));
    const hoja=(e0,e1)=>sup(1,20,(u,v,o)=>{const y=.1+.82*v,w=.038*(1-paso(.82,1,v)*.98);o.set(cx(y)+(e0+(e1-e0)*u)*w,y,0);});for(const k of [1,-1])P.push(rp_pinta(hoja(-1,.15).translate(0,0,k*.007),0xc9d6de),rp_pinta(hoja(.15,1).translate(0,0,k*.005),0xf4f9fb));},
  axe(P){P.push(rp_pinta(new THREE.CylinderGeometry(.02,.026,.95,10).translate(0,.22,0),0x9a6238),rp_pinta(new THREE.CylinderGeometry(.028,.028,.05,10).translate(0,-.24,0),0x6e4430));const s=new THREE.Shape();s.moveTo(-.03,-.05);s.lineTo(.05,-.055);s.quadraticCurveTo(.13,-.08,.19,-.14);s.quadraticCurveTo(.235,0,.19,.13);s.quadraticCurveTo(.13,.07,.05,.055);s.lineTo(-.03,.05);s.closePath();P.push(rp_pinta(new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false,curveSegments:8}).translate(0,.6,-.015),(p,i)=>new THREE.Color((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3>.12?0xf1f6f8:0x9fb0bc)));},
  halberd(P){P.push(rp_pinta(new THREE.CylinderGeometry(.02,.024,2,10).translate(0,.35,0),0x9a6238),rp_pinta(new THREE.ConeGeometry(.045,.32,4).translate(0,1.5,0),0xe4edf1));const Q=[];ARMAS_L.axe(Q);P.push(Q[2].translate(0,.66,0));},
  staff(P){P.push(rp_pinta(tubo([[0,-.75,0],[.015,-.2,0],[-.01,.35,.01],[.02,.8,0],[.09,.98,0],[.05,1.12,0],[-.05,1.1,0],[-.04,.99,0]],.024,40),0x8a5a38));for(let i=0;i<7;i++)P.push(rp_pinta(bolaL(0,0,0,.022,.062,.012).rotateZ(-1+i*.36).translate(-.02+Math.sin(i*1.9)*.07,.9+.035*i,.02*Math.cos(i*2)),i%2?0x5fae4e:0x86cc5e));P.push(rp_pinta(bolaL(.01,1.045,0,.036),0xffd23c));for(const y of [.62,.68])P.push(rp_pinta(new THREE.TorusGeometry(.028,.009,6,14).rotateX(1.5708).translate(.012,y,0),0xc8353c));},
  Round_Shield(P){P.push(rp_pinta(new THREE.SphereGeometry(.62,26,8,0,6.2832,0,.55).rotateX(1.5708).translate(0,0,-.5),0x9a6238),rp_pinta(new THREE.TorusGeometry(.324,.022,8,36).translate(0,0,.03),0x5a3626),rp_pinta(bolaL(0,0,.12,.07,.07,.04),0xe6b548));for(let i=0;i<10;i++){const a=i*.6283;P.push(rp_pinta(bolaL(Math.sin(a)*.255,Math.cos(a)*.255,.075,.016),0xe6b548));}},
  Badge_Shield(P){const s=new THREE.Shape();s.moveTo(0,-.46);s.quadraticCurveTo(-.31,-.2,-.31,.2);s.quadraticCurveTo(-.15,.3,0,.33);s.quadraticCurveTo(.15,.3,.31,.2);s.quadraticCurveTo(.31,-.2,0,-.46);const g=(k,z,c)=>P.push(rp_pinta(new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false,curveSegments:10}).scale(k,k,1).translate(0,0,z),c));g(1,0,0xe6b548);g(.88,.012,0xb8c6d0);P.push(rp_pinta(bolaL(0,.02,.05,.075,.075,.035),0xe6b548));}
};
function armaLisa(n){if(!ARMAS_L[n])return null;const m=new THREE.Mesh(geoLiso('arma'+n,()=>{const P=[];ARMAS_L[n](P);return rp_junta(P);}),LISO_MAT);m.userData.sinBorde=true;m.castShadow=true;return m;}

/* =========================================================
   BRAZOS NATURALES. Las animaciones del kit llevan los brazos abiertos y casi quietos; aquí se rehacen encima:
   cuelgan junto al cuerpo en reposo y, al andar, cada brazo va adelante con la pierna contraria y el codo se dobla al correr.
   Solo actúa en BRAZOS_EN; en ataques, saludos y demás manda la animación, con un paso suave entre una y otra.
   ========================================================= */
/* sep: cuánto se separan del cuerpo; ade: hacia adelante; vai: vaivén; codo: doblez; do: doblez extra al ir adelante; den: antebrazo hacia adentro */
const BRAZOS_EN={Idle:{sep:.2,ade:-.05,vai:0,codo:.3,do:0,den:.03},Walking_A:{sep:.19,ade:-.05,vai:.5,codo:.38,do:.22,den:.06},Running_A:{sep:.24,ade:-.12,vai:.72,codo:1.4,do:.2,den:.28},Jump_Idle:{sep:.62,ade:.3,vai:.25,codo:.75,do:0,den:.1}};
BRAZOS_EN.Unarmed_Idle=BRAZOS_EN.Idle;for(const n of ['Walking_B','Walking_C','Walking_D_Skeletons','Walking_Backwards'])BRAZOS_EN[n]=BRAZOS_EN.Walking_A;BRAZOS_EN.Running_B=BRAZOS_EN.Running_A;
/* en un golpe con la derecha, la izquierda queda recogida en guardia */
const GUARDIA={sep:.3,ade:-.15,vai:0,codo:1.35,do:0,den:.25};
const br_v=vec3(),br_w=vec3(),br_x=vec3(1,0,0),br_y=vec3(0,1,0),br_q=new THREE.Quaternion(),br_r=new THREE.Quaternion(),br_t=new THREE.Quaternion(),br_e=new THREE.Euler();
/* guarda la pose de nacimiento de cada hueso del brazo; se llama antes de la primera animación */
function prepararBrazos(ch){const R=ch.root,B=ch.br={w:0,wl:0,t:Math.random()*6,cur:{...BRAZOS_EN.Idle},L:[]};let sk;R.traverse(o=>{if(!sk&&o.isSkinnedMesh)sk=o.skeleton;});
  const mu=n=>{const i=sk.bones.findIndex(b=>b.name===n),m=sk.boneInverses[i].clone().invert(),p=vec3(),q=new THREE.Quaternion();m.decompose(p,q,vec3());return{b:sk.bones[i],p,q};};
  const w=ch.def.weapon||'',palo=/lance|staff|stick|halberd/.test(w),filo=/sword|axe/.test(w);
  for(const [n,s] of [['l',1],['r',-1]]){const pa=mu('chest'),u=mu('upperarm'+n),l=mu('lowerarm'+n),m=mu('wrist'+n),h=R.getObjectByName('handslot'+n);if(u.b.parent!==pa.b)Object.assign(pa,mu(u.b.parent.name));
    B.L.push({s,u,l,h,pi:pa.q.clone().invert(),du:l.p.clone().sub(u.p).normalize(),dl:m.p.clone().sub(l.p).normalize(),muslo:mu('upperleg'+n),rod:R.getObjectByName('lowerleg'+n),muneca:R.getObjectByName('wrist'+n),mano:R.getObjectByName('hand'+n),
      /* una mano cargada se mueve menos */ carga:n==='l'?(w==='bow'||ch.def.shield?.45:1):palo?.35:filo?.75:1,palo:n==='r'&&palo,filo:n==='r'&&filo});}
  for(const a of B.L)for(const b of [a.muneca,a.mano,a.h]){b.userData.q0=b.quaternion.clone();const m=b.name.startsWith('handslot')?b:null;if(m){ch.root.updateMatrixWorld(true);m.userData.w0=ch.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(m.getWorldQuaternion(new THREE.Quaternion()));}}
  const j=B.L[0];br_v.copy(j.rod.position).applyQuaternion(j.muslo.b.quaternion);B.pi=br_v.length();}
function moverBrazos(ch,dt){const B=ch.br,golpe=ch.lock>0&&/^1H_Melee/.test(ch.curName),E=golpe?GUARDIA:BRAZOS_EN[ch.curName],on=E&&!golpe&&!(ch.lock>0)&&!ch.pose;B.w+=((on?1:0)-B.w)*(1-Math.exp(-dt*(on?9:22)));B.wl+=((on||golpe&&!ch.def.shield&&!ch.arco?1:0)-B.wl)*(1-Math.exp(-dt*(on?9:22)));if(!B.nuevo){B.nuevo=1;if(on){B.w=B.wl=1;Object.assign(B.cur,E);}}B.t+=dt;if(E)for(const k in B.cur)B.cur[k]+=(E[k]-B.cur[k])*(1-Math.exp(-dt*10));
  ch.rel=[];if(B.w<.01&&B.wl<.01)return;const c=B.cur;
  /* el paso se lee de las piernas: así calza con cualquier velocidad o mezcla */
  const pz=B.L.map(a=>br_v.copy(a.rod.position).applyQuaternion(a.muslo.b.quaternion).z),paso_=clamp((pz[0]-pz[1])/(B.pi*1.05),-1,1),res=Math.sin(B.t*1.9);
  for(const a of B.L){const W=a.s>0?B.wl:B.w,peso=W*W*(3-2*W);if(W<.01)continue;const g=paso_*-a.s,cg=a.carga;for(const b of [a.u.b,a.l.b,a.muneca,a.mano,a.h])ch.rel.push([b,b.quaternion.clone()]);
    const th=c.ade+g*c.vai*cg+res*.015,co=(c.codo+Math.max(0,g)*c.do)*(cg<.5&&c.codo>1?.75:1),se=c.sep+(ch.def.sep||0)+res*.012+(a.palo?.08:0),f=th+co,de=c.den;
    /* direcciones en el espacio del pecho: +z adelante, +x a la izquierda */
    br_v.set(a.s*Math.sin(se),-Math.cos(se)*Math.cos(th),Math.cos(se)*Math.sin(th)).normalize();br_w.set(a.s*(Math.sin(se)*.6-de),-Math.cos(f),Math.sin(f)).normalize();
    br_q.setFromUnitVectors(a.du,br_v);br_t.copy(br_q).multiply(a.u.q);br_r.copy(a.pi).multiply(br_t);a.u.b.quaternion.slerp(br_r,peso);
    br_r.setFromUnitVectors(br_x.copy(a.dl).applyQuaternion(br_q),br_w).multiply(br_q).multiply(a.l.q);a.l.b.quaternion.slerp(br_t.invert().multiply(br_r),peso);
    for(const b of [a.muneca,a.mano])b.quaternion.slerp(b.userData.q0,peso);
    /* el arma: los palos van parados y el filo descansa hacia abajo y afuera, salvo al correr */
    a.h.quaternion.slerp(a.h.userData.q0,peso);if(a.palo||a.filo){const k=a.palo?-(1.5708-clamp(f,0,1.5)):.75*(1-clamp((f-.35)/.9,0,1));br_e.set(k*peso,(a.filo?-.7:0)*peso,0,'YXZ');br_t.setFromEuler(br_e);
      /* girar alrededor de los ejes del personaje: se pasa por la orientación de nacimiento de la mano */a.h.quaternion.multiply(br_q.copy(a.h.userData.w0).invert().multiply(br_t).multiply(a.h.userData.w0));}}}
/* deshace moverBrazos, para que la animación siga desde su propia pose */
function tensar(ch){for(const [b,q] of ch.rel)b.quaternion.copy(q);ch.rel=null;}
/* ===== Patria Vieja: c9_elegibles.js ===== */
/* =========================================================
   PERSONAJES PARA ELEGIR en estilo liso: une bando, clase, armadura y aspecto elegido en un dato para c7_liso.js.
   Los 0 del aspecto (S.ap) son la cara y el pelo iniciales, así las partidas antiguas siguen sirviendo.
   ========================================================= */
const BASE_L={/* cara inicial por bando y género */
  criollo_m:{piel:0xe6ad80,pelo:0x2e2628,ojos:0x4a2a16,h:'mechones',cara:{r:0,j:0,q:1,n:0,m:1}},
  criollo_f:{piel:0xeeba92,pelo:0x46302a,ojos:0x5a3820,h:'trenza_lado',cara:{r:0,j:1,q:1,n:0,m:4}},
  mapuche_m:{piel:0xd69a6c,pelo:0x2c2426,ojos:0x3c2214,h:'melena_suelta',cara:{r:0,j:0,q:1,n:0,m:4}},
  mapuche_f:{piel:0xd4966a,pelo:0x2c2426,ojos:0x3c2214,h:'trenzas_largas',cara:{r:0,j:0,q:1,n:0,m:4}}};
/* personajes listos: cara, pelo y ropa propios; van en S.ap.x */
const LISTOS=[0,{n:'GerD',d:'El mejor. Arquero alegre y de buena puntería.',cls:'cazador',gen:'m',piel:0xdca077,pelo:0x231d20,ojos:0x3a2114,h:'chasquilla',cara:{r:1,j:0,q:1,n:2,m:5,ms:1.18}}];
const baseL=(fac,gen,x)=>gen!=='f'&&LISTOS[x]||BASE_L[(fac==='mapuche'?'mapuche_':'criollo_')+(gen==='f'?'f':'m')];
const natL=(fac,gen,x)=>{const B=baseL(fac,gen,x);return{piel:B.piel,pelo:B.pelo,ojos:B.ojos};};
const tono=(c,k)=>k>0?new THREE.Color(c).lerp(new THREE.Color(0xffffff),k).getHex():new THREE.Color(c).multiplyScalar(1+k).getHex();
/* ropa de partida según los dibujos; si se elige un color de ropa, se usa la versión con chaleco, corpiño o ikülla de ese color */
function ropaInicial(fac,cls,gen){const f=gen==='f',R=fac==='realistas',LINO=0xf1e6cd,LINO2=0xfbf4e2,CU=0x8a5a38,CU2=0x5a3626,W=[['piel',{brazo:f?0:1,pierna:!f}]];
  if(fac==='mapuche'&&!f)W.push(['camisa',{c:LINO,c2:LINO2,manga:'nada',escote:0}],['pantalon_suelto',{c:0x423d42,c2:0x342f34}],['ojota_tiras',{c:CU,c2:CU2}],['makun_gris',{c:0x98938c,c2:0x4a4440,c3:0xe9e1cf,largo:1.5}]);
  else if(fac==='mapuche')W.push(['camisa_lino',{c:LINO,c2:LINO2,manga:'puno',cuello:'bajo',caida:0}],['kupam_blusa',{c:0x35323a}],['trapelakucha',{}],['ikulla_larga',{c:0x333a5c}],['ojota_tiras',{c:CU,c2:CU2}]);
  else if(f)W.push(['camisa_lino',{c:LINO,c2:LINO2,manga:'puno',cuello:'bajo'}],['falda_larga',{c:0x8a5c40}],['faja_ancha',{c:R?0xd9982e:0x2f6fb5}],['botin_cordon',{c:0x8a5230,c2:0x3e241a}]);
  else W.push(['camisa_lino',{c:LINO,c2:LINO2}],['pantalon_suelto',{c:0x7d5c42,c2:0x694a34}],['faja_ancha',{c:R?0xd9982e:0xc8353c}],['ojota_tiras',{c:CU,c2:CU2}]);
  if(cls==='hierbatero')W.push(['canasto',{e:fac==='mapuche'?.075:.04}]);return W;}
/* arquero homenaje: camisa oscura, coleto de cuero, muñequera de arquero y faja del color del bando */
const ropaArquero=(fac,cls)=>[['piel',{brazo:1,pierna:1}],['camisa',{c:0x39465a,c2:0x4a5a72,escote:1}],['pantalon_suelto',{c:0x7d5c42,c2:0x694a34}],['coleto',{c:0x9a6438,c2:0x6a4026}],['faja_ancha',{c:fac==='realistas'?0xd9982e:0xc8353c}],['munequera',{c:0x7a4a2c,c2:0x4a2a1c}],['botin_cordon',{c:0x7a4a2c,c2:0x3e241a}],...(cls==='hierbatero'?[['canasto',{e:.05}]]:[])];
/* uniforme realista: azul con cuello y vueltas rojas y calzón azul, como los dragones de la Frontera (ver docs/PERSONAJES.md). La ropa de civil sigue en el rojo del bando. */
const UNIF_R={c:0x2c55b4,vivos:0xc0392f,pant:0x274a9c};
function ropaL(fac,cls,gen,arma,tela,x){if(arma==='ropa'&&!tela)return x&&gen!=='f'&&fac!=='mapuche'?ropaArquero(fac,cls):ropaInicial(fac,cls,gen);const R=fac==='realistas',M=fac==='mapuche',f=gen==='f',mil=arma==='casaca'||arma==='coraza',LINO=0xf3ead6,LINO2=0xfffaf0,CU=0x5a3626,CU2=0x8c5a38;
  if(M){const c=tela||{guerrero:0x2f6f9f,cazador:0xb5344a,hierbatero:0x4f8a4a}[cls],W=[];
    if(f){W.push(['piel',{brazo:2}],['kupam',{c:0x33303c,borde:c}]);if(arma==='poncho')W.push(['poncho',{c,c2:0x33303c,dibujo:'cruces',largo:.85}]);else if(arma==='ropa')W.push(['ikulla',{c,borde:0xf0c95a}]);
      if(arma==='cuero'||arma==='casaca')W.push(['coleto',{c:0x9a6a40,c2:0x6a4428}]);if(arma==='coraza')W.push(['coraza',{c:0x7a4e30,borde:0xc9d2da}]);W.push(['plata',{}],['calzado',{c:CU,c2:CU2,tipo:'ojota'}]);}
    else{W.push(['piel',{brazo:2}],['camisa',{c:0xe9dcc0,c2:0xf6ecd4,manga:'nada',escote:0}],['pantalon',{c:0x4a3a3c,c2:0x34282c}],['calzado',{c:CU,c2:CU2,tipo:'ojota'}]);
      if(arma==='cuero'||arma==='casaca')W.push(['coleto',{c:0x9a6a40,c2:0x6a4428}],['faja',{c,c2:0xf6f0e0}]);else if(arma==='coraza')W.push(['coraza',{c:0x7a4e30,borde:0xc9d2da}],['faja',{c,c2:0xf6f0e0}]);
      else W.push(['faja',{c:0xb3262f,c2:0xf6f0e0}],['poncho',{c:arma==='poncho'?tono(c,-.35):c,c2:arma==='poncho'?0xf0b84a:0xb3262f,dibujo:'cruces',largo:arma==='poncho'?1.15:1}]);}
    if(cls==='hierbatero')W.push(['canasto',{e:arma==='coraza'?.075:mil||arma==='cuero'?.04:.03}]);return W;}
  const c=tela||(R?mil?UNIF_R.c:0xb8323e:0x2f6fb5),pm=R?tela?tono(tela,-.15):UNIF_R.pant:0xf0ead8,o=R?0xf0c04a:0xf0c95a,fa=R?0xe0a030:0xc8353c,W=[['piel',{brazo:mil?0:1,pierna:!f&&!mil}]];
  if(f){W.push(['camisa',{c:LINO,c2:LINO2,manga:mil?'larga':'arremangada'}],['falda',{c:mil?R?pm:LINO:tono(c,-.12),c2:tono(c,-.4),franja:o}],['calzado',{c:CU,c2:CU2}]);
    if(!mil)W.push(['corpino',{c:tono(c,-.45),borde:o}]);if(arma==='ropa'&&cls!=='guerrero')W.push(['delantal',{c:LINO2,c2:c}]);}
  else W.push(['camisa',{c:LINO,c2:LINO2,manga:mil?'larga':'arremangada',escote:!mil}],['pantalon',{c:mil?pm:0x8a5a3c,c2:mil&&R?pm:0x6e4430,largo:mil?'metido':'corto'}],['calzado',{c:mil?0x34282a:CU,c2:mil?0x5a3626:CU2,tipo:mil?'bota':'botin'}]);
  if(arma==='ropa'&&!f&&cls!=='hierbatero')W.push(['chaleco',{c,borde:o}]);if(arma==='ropa'||arma==='cuero')if(!f||arma==='cuero')W.push(['faja',{c:fa,c2:0xf3e3c0,caida:!f}]);
  if(cls==='hierbatero'&&!mil&&arma!=='poncho')W.push(['panuelo',{c,c2:o}]);
  if(arma==='poncho')W.push(['poncho',{c,c2:o,dibujo:'listas'}]);if(arma==='cuero')W.splice(W.length-(cls==='hierbatero'?2:1),0,['coleto',{c:0x9a6438,c2:0x6a4026}]);
  if(mil){W.push(['casaca',{c,vivos:R?UNIF_R.vivos:0xd8433c,peto:R?0:1,charreteras:cls==='guerrero'?0xe6b548:0}]);W.push(arma==='coraza'?['coraza',{c:0xb9c7d2,borde:0xe6b548}]:['correaje',{}],['cinturon',{c:0x34282a,e:arma==='coraza'?.05:.03}]);}
  if(cls==='hierbatero')W.push(['canasto',{e:arma==='coraza'?.075:mil||arma==='cuero'?.04:.03}]);return W;}
function gorroL(fac,cls,gen,arma,g,tela,h,x){const R=fac==='realistas',M=fac==='mapuche',f=gen==='f',mil=arma==='casaca'||arma==='coraza',c=tela||(R?0xb8323e:0x2f6fb5),c2=R?0xf0c04a:0xf0c95a,op=(M?GORRAS.mapuche:GORRAS.criollo)[g][0];
  const an={lado:1.06,melena:1.06,melena_suelta:1.14,parado:1,chasquilla:1.17,trenzas:1.02,trenzas_largas:1.05,corto:1.08,rulos:1.12}[h]||1.02;
  if(M)return op==='nada'?null:{gorro:op==='trariplata'||!op&&f?'trarilonko_plata':tela?'trarilonko':'trarilonko_tejido',ancho:an};
  if(op==='nada')return null;if(op)return{gorro:op,c,c2,esc:ESC[fac]};
  if(mil&&cls==='guerrero')return{gorro:R?'chaco':'birretina',c,c2:ORO,esc:ESC[fac],pluma:R?0xf0c04a:0xf6f2ea,pluma2:R?0xd22c34:0x4a86ea};
  return cls==='cazador'&&!f&&!x&&(arma!=='ropa'||tela)?{gorro:'bonete',c,c2,esc:ESC[fac]}:null;}
/* dato completo de un personaje elegible */
function lisoDe(fac,cls,gen,arma,ap){ap=limpiaAp(ap);const B=baseL(fac,gen,ap.x),cara={v:1,piel:ap.p?PIELES[ap.p]:B.piel,ojos:ap.o?OJOS[ap.o]:B.ojos,d:ap.d};for(const k of ['r','j','q','n','m'])cara[k]=ap[k]?ap[k]:B.cara[k]||0;if(!ap.m&&B.cara.ms)cara.ms=B.cara.ms;
  if(gen!=='f'&&ap.b)cara.barba=BARBAS[ap.b][0];const tela=ap.t?TELAS[ap.t]:0,h=ap.h?PEINADOS[ap.h][0]:B.h;
  const g=gorroL(fac,cls,gen,arma,ap.g,tela,h,ap.x);return{cuerpo:{edad:'joven',mujer:gen==='f'?1:0},cara,pelo:{estilo:h,color:ap.c?PELOS[ap.c]:B.pelo,largo:0},gorro:g||undefined,ropa:ropaL(fac,cls,gen,arma,tela,ap.x),aros:gen==='f'&&fac==='mapuche'?0xdfe5ea:0,chaway:1};}
/* pasa el aspecto del jugador (arma y escudo ya elegidos en L) al estilo liso */
const ANCHO_L=[1,.9,1.16];
function elegible(L,fac,cls,gen,arma,ap){ap=limpiaAp(ap);const D=lisoDe(fac,cls,gen,arma,ap);D.cuerpo.ancho=ANCHO_L[ap.w];return{model:'Vecino',h:(gen==='f'?1.8:1.84)*ESTATURA[ap.e],weapon:L.weapon,fino:L.fino,shield:L.shield,noCape:true,liso:D};}
/* borra de la memoria las caras, pelos y ropas que ya nadie lleva puestos */
function soltarLisos(...mundos){const m=new Set([LISO_MAT]),g=new Set();for(const w of mundos)w&&w.traverse(o=>{if(o.isMesh){m.add(o.material);g.add(o.userData.llena||o.geometry);}});
  for(const k in LISO_M)if(!m.has(LISO_M[k])){LISO_M[k].map&&LISO_M[k].map.dispose();LISO_M[k].dispose();delete LISO_M[k];}for(const k in LISO_G)if(!g.has(LISO_G[k])&&!/^(arma|orejas)/.test(k)){LISO_G[k].userData.lig?.dispose();LISO_G[k].dispose();delete LISO_G[k];}}

/* ---------- Fotos chicas de la cabeza, para los botones de la creación y los retratos ---------- */
const MINI={};
/* zona: [altura que se mira, alto que se ve, giro] */
const ZONAS={todo:[.33,.98,.32],retrato:[.36,1.12,.32],cara:[.24,.7,.28],r:[.2,.72,.1],j:[.235,.36,.12],q:[.29,.36,.12],n:[.17,.34,.5],m:[.1,.34,.12],d:[.17,.56,.25]};
function fotoLisa(D,zona='todo',px=128){if(!MINI.r){const r=MINI.r=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(px,px);const sc=MINI.sc=new THREE.Scene(),dl=new THREE.DirectionalLight(0xfff0d2,2.15);dl.position.set(-2.2,3,5);sc.add(new THREE.HemisphereLight(0xeaf6ff,0xc2b48a,1.35),dl);MINI.cam=new THREE.PerspectiveCamera(16,1,.1,20);}
  const [y,al,gi]=ZONAS[zona],raiz=new THREE.Group(),h=new THREE.Group(),antes=new Set(Object.keys(LISO_M)),c0=CAL;h.name='head';raiz.add(h);CAL=.7;try{cabezaLisa(raiz,D);}finally{CAL=c0;}
  raiz.rotation.y=gi;MINI.sc.add(raiz);const d=al*1.1/2/Math.tan(8*Math.PI/180);const x=/[jqnm]/.test(zona)&&zona.length<2?Math.sin(gi)*.25:0;MINI.cam.position.set(x,y*1.1-.045,d+.2);MINI.cam.lookAt(x,y*1.1-.045,0);MINI.r.render(MINI.sc,MINI.cam);const u=MINI.r.domElement.toDataURL();MINI.sc.remove(raiz);
  for(const k in LISO_M)if(k.startsWith('cara')&&!antes.has(k)){LISO_M[k].map.dispose();LISO_M[k].dispose();delete LISO_M[k];}return u;}
function soltarMini(){if(MINI.r){MINI.r.dispose();MINI.r.forceContextLoss();MINI.r=null;}}
/* ===== Patria Vieja: c10_historicos.js ===== */

/* =========================================================
   PERSONAJES HISTÓRICOS EN ESTILO LISO (constructor en c7_liso.js, guía en docs/PERSONAJES.md)
   La ropa y los rasgos siguen los dibujos aprobados por quien dirige el juego.
   ========================================================= */
/* Rizos: mechones que salen de la cabeza y se enroscan, más ordenados que 'rulos' */
PELOS_LISOS.rizos=(P,o)=>{const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,(a,v)=>.014+.03*Math.sin(Math.min(1,v*1.3)*1.57),o.bajo);if(o.bajo)return;
  /* cada rizo es un caracol de una vuelta y media, apoyado en la cabeza y con el centro levantado */
  const rizo=(a,f,s,R,g0,t)=>{const c=pt(a,f,.03),n=c.clone().sub(vec3(0,CAB.cy-.02,-.01)).normalize(),x=vec3().crossVectors(vec3(0,1,0),n).normalize(),y=vec3().crossVectors(n,x),q=[];if(x.lengthSq()<.5){x.set(1,0,0);y.crossVectors(n,x).normalize();}
    for(let k=0;k<=7;k++){const u=k/7,g=g0+s*u*8.6,r=R*(1.05-.85*u);q.push(c.clone().addScaledVector(x,Math.cos(g)*r).addScaledVector(y,Math.sin(g)*r).addScaledVector(n,.012+.05*u));}mecha(P,q,R*.62,.95,t,0);};
  for(let j=0;j<5;j++){const N=[13,12,10,7,3][j],f=[.1,.29,.48,.68,.9][j];for(let i=0;i<N;i++){const a=(i+(j%2)*.5)/N*6.2832-Math.PI;rizo(a,f+.035*Math.sin(i*2.7+j),(i+j)%2?1:-1,.05+.007*Math.sin(i*5+j*3),i*1.9+j,.88+.07*((i+j)%3));}}};

/* Uniforme de general: casaca con solapa ribeteada en oro, cuello alto bordado, charreteras macizas y faldones */
PRENDAS.uniforme=(K,{c,vivos,solapa=c,oro=0xe6b548,hombreras=1,forro})=>{const {pon}=K,sol=v=>.3+.42*v,co=new THREE.Color();
  pon(K.manto(.016,()=>0,()=>6.2832,forro!=null?.872:.82,1.5,36,16),c,PESO.torso);
  pon(K.manto(.022,v=>-sol(v)-.07,v=>sol(v)+.07,.92,1.425,14),oro,PESO.torso);pon(K.manto(.028,v=>-sol(v),sol,.93,1.412,14),solapa,PESO.torso);
  pon(K.manto(.031,()=>-.025,()=>.025,.93,1.412,2),oro,PESO.torso);
  for(const s of [-1,1])for(let i=0;i<5;i++){const y=.975+i*.095,g=sol((y-.92)/.5)-.11,[a]=K.en(y,.028);K.boton(s*Math.sin(g)*a,y,.028,oro,.0145);}
  const cue=(e,y0,y1,k=0)=>supL(30,6,(u,v,o)=>{const g=.2+k+u*(6.2832-.4-2*k),y=y0+(y1-y0)*v,r=.128+e+.012*v;o.set(Math.sin(g)*r*1.08,y+.012*Math.cos(g)*-1,-.018+Math.cos(g)*r);});
  pon(cue(0,1.455,1.585),vivos,PESO.pecho);pon(cue(.004,1.572,1.594),oro,PESO.pecho);for(const s of [-1,1])pon(supL(3,6,(u,v,o)=>{const g=s*(.2+(s>0?u:1-u)*.1),r=.133+.012*v;o.set(Math.sin(g)*r*1.08,1.455+.13*v-.012,-.018+Math.cos(g)*r);}),oro,PESO.pecho);
  const F=.13,faldon=(s,n,u0,u1,col)=>pon(supL(n,12,(u,v,o)=>{const t=1-v,g=s*(1.0+2.1*(u0+(u1-u0)*u)),y=.875-.42*t,[w,d,z]=K.en(.875,.024);o.set(Math.sin(g)*(w+.105*Math.sqrt(t)),y,z+Math.cos(g)*(d+.115*Math.sqrt(t))-.03*t);}),col,PESO.falda);
  for(const s of [-1,1])if(forro!=null){faldon(s,3,0,F,forro);faldon(s,14,F,1,c);}else faldon(s,16,0,1,(p,i)=>co.set(altoQ(p,i)<.482?oro:altoQ(p,i)<.525?vivos:c));
  for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],L={lado:vec3(0,0,1),nv:8};pon(K.manga(s,.008,1),c,PESO.brazo(n));
    pon(K.tubo([{p:X(.497,1.005,-.048),r:[.07,.07]},{p:X(.5,1,-.047),r:[.087,.087]},{p:X(.56,.88,-.02),r:[.08,.081]},{p:X(.566,.868,-.018),r:[.05,.052]}],L),vivos,PESO.brazo(n));
    pon(K.tubo([{p:X(.494,1.012,-.049),r:[.07,.07]},{p:X(.496,1.007,-.048),r:[.091,.091]},{p:X(.503,.992,-.046),r:[.091,.091]},{p:X(.505,.988,-.045),r:[.07,.07]}],L),oro,PESO.brazo(n));
    if(!hombreras)continue;
    /* charretera: placa abombada con flecos parejos */
    const e=.105,cx=s*.272,g=new THREE.Matrix4().makeRotationZ(-s*.36);pon(new THREE.SphereGeometry(e,20,8,0,6.2832,0,1.5708).scale(1.05,.42,1).applyMatrix4(g).translate(cx,1.478,-.03),oro,PESO.brazo(n));
    pon(new THREE.BoxGeometry(.13,.02,.07).applyMatrix4(new THREE.Matrix4().makeRotationZ(-s*.3)).translate(s*.18,1.512,-.022),oro,PESO.brazo(n));
    for(let i=0;i<18;i++){const a=(i/17-.5)*3.7,x=Math.cos(a)*e*1.03;pon(new THREE.CylinderGeometry(.0135,.011,.062,6).translate(cx+s*x*.94,1.462-x*.36,-.03+Math.sin(a)*e*.98),i%2?tono(oro,.12):oro,PESO.brazo(n));}}};

/* Fajín ancho con nudo al costado y punta que cae */
PRENDAS.fajin=(K,{c,c2})=>{const {pon}=K,os=new THREE.Color(c).multiplyScalar(.82).getHex();pon(K.manto((u,v)=>.026+.012*Math.sin(v*3.14),()=>0,()=>6.2832,.815,.945,36,8),c,PESO.torso);for(const y of [.858,.902])pon(K.manto(.0385,()=>0,()=>6.2832,y-.004,y+.004,36,2),os,PESO.torso);
  const x=.12*K.w,z=K.frente(.12,.88,.04);pon(bolaL(x,.88,z,.034,.048,.024),c,PESO.cadera);
  for(const [dx,l,d] of [[.022,.36,0],[-.018,.27,.012]])pon(supL(12,10,(u,v,o)=>{const t=1-v,g=u*6.2832;o.set(x+dx*(1+t*.8)+Math.sin(g)*(.026+.014*t),.88-l*t,z+d+.035*Math.sin(t*1.6)+Math.cos(g)*.009);}),(p,i)=>new THREE.Color(altoQ(p,i)<.88-l*.84?c2:c),PESO.cadera);};

/* Dormán de húsar: chaqueta corta con cordones de lado a lado */
PRENDAS.dorman=(K,{c,oro=0xe6b548})=>{const {pon}=K;pon(K.manto(.018,()=>0,()=>6.2832,.85,1.5,36,16),c,PESO.torso);
  for(let i=0;i<8;i++){const y=.925+i*.066,A=.5+.045*i;for(const s of [-1,1]){pon(K.manto(.027,()=>s*.015,()=>s*A,y-.0085,y+.0085,12,2),oro,PESO.torso);const [a]=K.en(y,.024);K.boton(s*Math.sin(A)*a,y,.024,oro,.016);}K.boton(0,y,.026,oro,.015);}
  pon(K.manto(.024,()=>0,()=>6.2832,.85,.872,36,2),oro,PESO.torso);
  const cue=(e,y0,y1)=>supL(30,5,(u,v,o)=>{const g=.16+u*5.96,r=.128+e+.012*v;o.set(Math.sin(g)*r*1.08,y0+(y1-y0)*v-.012*Math.cos(g),-.018+Math.cos(g)*r);});pon(cue(0,1.455,1.585),c,PESO.pecho);for(const y of [1.468,1.572])pon(cue(.005,y,y+.018),oro,PESO.pecho);
  for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],L={lado:vec3(0,0,1),nv:5};pon(K.manga(s,.008,1),c,PESO.brazo(n));for(const [q,r] of [[0,.083],[.045,.079]])pon(K.tubo([{p:X(.513+q,.98-q*2,-.043+q*.4),r:[.06,.06]},{p:X(.515+q,.975-q*2,-.042+q*.4),r:[r,r]},{p:X(.522+q,.96-q*2,-.039+q*.4),r:[r,r]},{p:X(.524+q,.955-q*2,-.038+q*.4),r:[.06,.06]}],L),oro,PESO.brazo(n));
    for(let i=0;i<3;i++)pon(new THREE.TorusGeometry(.036,.011,6,16).rotateX(1.5708).rotateZ(-s*.36).translate(s*(.215+i*.036),1.505-i*.011,-.026),oro,PESO.brazo(n));}};
/* banda ancha cruzada al pecho */
PRENDAS.banda=(K,{c,c2})=>{const co=new THREE.Color(),W=.098;K.pon(supL(56,4,(u,v,o)=>{const g=u*6.2832,y=1.17-.235*Math.sin(g)+(v-.5)*W,[a,b,z]=K.en(y,.036);o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),(p,i)=>co.set((i/6|0)>=(Math.max(2,Math.round(4*CAL))-1)*Math.max(4,Math.round(56*CAL))?c2:c),PESO.torso);};
/* vestido de una pieza o hábito: corte alto, falda hasta 'y1' y mangas 'globo' o 'larga' */
PRENDAS.vestido=(K,{c,borde,talle=1.14,y1=.15,manga='globo',vuelo=1,escote=1.4})=>{const {pon}=K,co=new THREE.Color(),oc=new THREE.Color(c).multiplyScalar(.86).getHex();
  pon(K.manto(.014,()=>0,()=>6.2832,talle-.02,escote,36,8),c,PESO.torso);pon(K.manto(.022,()=>0,()=>6.2832,escote-.02,escote+.012,36,2),borde,PESO.torso);
  pon(supL(52,20,(u,v,o)=>{const t=1-v,g=u*6.2832,y=talle-(talle-y1)*t,[w,d,z]=K.en(Math.max(y,.9),.02),k=Math.pow(t,1.15)*vuelo,pl=.013*Math.sin(g*12)*Math.min(1,t*2.2);o.set(Math.sin(g)*(w+.2*k+pl),y,z+.03*t+Math.cos(g)*(d+.2*k+pl));}),(p,i)=>{const y=altoQ(p,i),q=(y-y1)/(talle-y1);return co.set(q<.035||q>.075&&q<.1?borde:c);},p=>p.y>.95?PESO.torso(p):PESO.falda(p));
  pon(K.manto(.03,()=>0,()=>6.2832,talle-.03,talle+.022,36,3),borde,PESO.torso);
  for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],L={lado:vec3(0,0,1),nv:10};if(manga==='larga'){pon(K.manga(s,.014,1),c,PESO.brazo(n));pon(K.tubo([{p:X(.53,.945,-.034),r:[.06,.06]},{p:X(.533,.935,-.033),r:[.088,.09]},{p:X(.566,.86,-.016),r:[.094,.096]},{p:X(.567,.855,-.016),r:[.06,.06]}],L),oc,PESO.brazo(n));}
    else if(manga==='globo'){pon(K.tubo([{p:X(.15,1.415,-.02),r:[.05,.05]},{p:X(.21,1.425,-.026),r:[.1,.104]},{p:X(.29,1.39,-.036),r:[.112,.114]},{p:X(.345,1.3,-.048),r:[.086,.088]},{p:X(.352,1.285,-.05),r:[.06,.06]}],L),c,PESO.brazo(n));pon(K.tubo([{p:X(.338,1.315,-.046),r:[.07,.07]},{p:X(.342,1.305,-.047),r:[.087,.09]},{p:X(.354,1.28,-.05),r:[.085,.087]},{p:X(.356,1.275,-.05),r:[.06,.06]}],L),borde,PESO.brazo(n));}}};
/* cordón a la cintura, con punta que cuelga (fraile) */
PRENDAS.cordon=(K,{c})=>{K.pon(K.manto(.04,()=>0,()=>6.2832,.9,.93,34,3),c,PESO.torso);const z=K.frente(.08,.9,.05);for(const [x,l] of [[.07,.42],[.1,.34]]){K.pon(new THREE.CylinderGeometry(.011,.011,l,7).translate(x,.9-l/2,z+.05),c,PESO.falda);for(const q of [.55,.8,1])K.pon(bolaL(x,.9-l*q,z+.05,.018),c,PESO.falda);}};

/* pretina: tapa el ruedo de la camisa metida en el pantalón */
PRENDAS.pretina=(K,{c})=>K.pon(K.manto(v=>.016,()=>0,()=>6.2832,.765,.885,34,4),c,PESO.torso);
/* peinado de dama: moño alto y rizos que caen a los lados de la cara */
PELOS_LISOS.recogido=(P,o)=>{const pt=baseLisa(P,LINEA_M,(a,v)=>.014+.03*Math.sin(Math.min(1,v*1.2)*1.57),0),c=new THREE.Color();
  for(const s of [-1,1])for(let i=0;i<5;i++)mecha(P,[pt(s*.04,.05+i*.17,.008),pt(s*(.5+i*.14),.16+i*.12,.05),pt(s*(1.1+i*.24),.1+i*.1,.03)],.07,.42,1-.05*(i%2));
  P.push(rp_pinta(supL(26,14,(u,v,w)=>{const a=u*6.2832,b=(v-.5)*3.1416,R=.125*(1+.07*Math.sin(a*4+b*5));w.set(Math.cos(b)*Math.sin(a)*R,.655+Math.sin(b)*R*.82,-.075+Math.cos(b)*Math.cos(a)*R);}),(p,i)=>c.setScalar(p.getY(i)>.66?1.06:.88)));P.push(rp_pinta(new THREE.TorusGeometry(.1,.02,6,22).rotateX(1.35).translate(0,.585,-.06),o.cinta||0xb3262f));
  for(const s of [-1,1])for(const [a,l] of [[1.0,.2],[1.28,.27]]){const b=pt(s*a,.05,.02),q=[];for(let i=0;i<=8;i++){const t=i/8;q.push(vec3(b.x*1.04+Math.sin(t*13)*.02*s,b.y-l*t,b.z+.012+Math.cos(t*13)*.02));}mecha(P,q,.024,.9,.95,0);}};

/* ---------- Manuel Rodríguez: abogado de frac, según el dibujo que mandó quien dirige el juego ---------- */
/* pelo ondulado, partido al lado, con ondas que se levantan en las sienes y la nuca */
PELOS_LISOS.ondas=(P,o)=>{const pt=baseLisa(P,LINEA_H,(a,v)=>.014+.024*Math.sin(Math.min(1,v*1.2)*1.57),o.bajo);if(o.bajo)return;
  for(let i=0;i<7;i++){const f=.0+i*.125,k=i%2?.03:-.01;mecha(P,[pt(.5,f+.04,.02),pt(.26-i*.03,f+.17,.074),pt(-.14-i*.06,f+.08+k,.066),pt(-.5-i*.09,f+.14,.07),pt(-.86-i*.12,f+.02,.048),pt(-1.1-i*.13,f+.07,.078)],.066,.6,[1.12,.84,1][i%3]);}
  /* un rizo suelto sobre la frente */mecha(P,[pt(-.3,.12,.06),pt(-.5,.0,.05),pt(-.62,-.1,.03),pt(-.52,-.16,.024),pt(-.44,-.11,.03)],.026,.6,1.05);
  for(let i=0;i<4;i++){const f=.06+i*.17;mecha(P,[pt(.52,f,.03),pt(.74,f+.16,.062),pt(1.02+i*.1,f+.05,.05),pt(1.28+i*.1,f+.1,.078)],.06,.55,i%2?.84:1.08);}
  for(const s of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<6;i++){const a=s*(1.3+i*.34+(j%2)*.15),f=.6-j*.24+.03*Math.sin(i*3+j);mecha(P,[pt(a-s*.08,f+.2,.035),pt(a,f+.06,.058),pt(a+s*.04,f-.1,.042),pt(a+s*.16,f-.15+(j===2?.02:0),.088)],.056,.55,[1.1,.84,.98][(i+j)%3]);}
  for(const s of [-1,1])for(let i=0;i<3;i++){const b=pt(s*(1.62+i*.42),.0,.03);mecha(P,[b.clone().add(vec3(0,.05,0)),b.clone().add(vec3(s*.022,-.02,-.004)),b.clone().add(vec3(s*.05,-.045,-.01)),b.clone().add(vec3(s*.075,-.02,-.012))],.04,.5,.92);}};
/* chaleco cerrado con escote en V para el corbatín */
PRENDAS.chaleco_cerrado=(K,{c,boton})=>{const {pon}=K,ab=v=>.012+.5*Math.pow(paso(.62,1,v),1.2),os=new THREE.Color(c).multiplyScalar(.78).getHex();pon(K.manto(.016,ab,v=>6.2832-ab(v),.8,1.47,36,18),c,PESO.torso);for(const s of [-1,1])pon(K.manto(.024,v=>s*(ab(v)-.01),v=>s*(ab(v)+.12*paso(.55,.75,v)+.012),1.16,1.46,4,12),os,PESO.torso);
  pon(K.manto(.017,()=>-.03,()=>.03,.8,1.24,2,8),c,PESO.torso);for(let i=0;i<5;i++)K.boton(0,.86+i*.085,.018,boton,.0135);};
/* corbatín blanco: cuello envuelto, nudo y dos puntas */
PRENDAS.corbatin=(K,{c})=>{const {pon}=K,s2=new THREE.Color(c).multiplyScalar(.88).getHex();for(const [y,r,k] of [[1.475,.128,c],[1.515,.122,s2],[1.553,.117,c]])pon(K.tubo([{p:[0,y-.026,-.012],r:[r-.02,r-.02]},{p:[0,y-.012,-.01],r:[r+.004,r+.002]},{p:[0,y+.012,-.008],r:[r+.002,r]},{p:[0,y+.026,-.006],r:[r-.02,r-.02]}],{fijo:1,nv:5}),k,PESO.pecho);
  const z=K.frente(0,1.42,.05);pon(bolaL(0,1.445,z+.012,.04,.034,.028),c,PESO.pecho);for(const s of [-1,1])pon(supL(6,10,(u,v,o)=>{const t=1-v,x=s*(.004+.034*t)+(u-.5)*(.034+.075*Math.sin(t*2.2)),y=1.44-.21*t;o.set(x,y,K.frente(Math.min(.1,Math.abs(x)),y,.034)+.014*Math.sin(u*9.4)*t+.012);}),s>0?c:s2,PESO.pecho);
  for(const s of [-1,1])pon(supL(5,4,(u,v,o)=>{const g=s*(.24+.85*(s>0?u:1-u));o.set(Math.sin(g)*(.13+.022*v),1.545+.07*v-.05*Math.abs(u*0)-.03*(Math.abs(g)-.24),-.008+Math.cos(g)*(.128+.024*v));}),0xffffff,PESO.pecho);};
/* frac: abierto adelante, corto a la cintura, solapas anchas, dos filas de botones y faldones atrás */
PRENDAS.frac=(K,{c,boton=0xd9a93e})=>{const {pon}=K,cl=new THREE.Color(c).multiplyScalar(1.45).getHex(),os=tono(c,-.35),ab=v=>.46+.1*Math.sin(v*3.14)-.02*v;
  pon(K.manto(.03,ab,v=>6.2832-ab(v),.86,1.49,38,16),c,PESO.torso);pon(K.manto(.033,v=>ab(v),v=>6.2832-ab(v),.86,.874,38,2),os,PESO.torso);
  /* solapa: ancha arriba, con muesca, y se cierra hacia la cintura */
  for(const s of [-1,1]){const an=v=>.05+.42*Math.sin(Math.min(1,v*1.18)*1.5708)*(v>.8?1-(v-.8)*1.5:1);for(const [e,k,co] of [[.04,.028,os],[.048,0,cl]])pon(K.manto(e,v=>s*(ab(.38+.62*v)-.03-k*.5),v=>s*(ab(.38+.62*v)-.03+an(v)+k),1.1,1.455,6,16),co,PESO.torso);
    for(let i=0;i<3;i++){const y=.92+i*.082,g=ab((y-.86)/.63)+.2,[a]=K.en(y,.03);K.boton(s*Math.sin(g)*a,y,.03,boton,.0165);}}
  const cue=(e,y1,co)=>pon(supL(28,6,(u,v,o)=>{const g=.78+u*(6.2832-1.56),r=.142+e+.028*v;o.set(Math.sin(g)*r*1.1,1.45+(y1-1.45)*v,-.022+Math.cos(g)*r);}),co,PESO.pecho);cue(0,1.575,c);cue(.008,1.566,cl);
  const q=new THREE.Color();for(const s of [-1,1])pon(supL(16,14,(u,v,o)=>{const t=1-v,g=s*(1.25+.5*t+(1.86-.5*t)*u),y=.885-.5*t,[w,d,z]=K.en(.885,.03);o.set(Math.sin(g)*(w+.085*Math.sqrt(t)),y,z+Math.cos(g)*(d+.1*Math.sqrt(t))-.03*t);}),(p,i)=>q.set(altoQ(p,i)<.405?os:c),PESO.falda);
  for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],L={lado:vec3(0,0,1),nv:8};pon(K.manga(s,.012,1),c,PESO.brazo(n));pon(K.tubo([{p:X(.5,1,-.047),r:[.07,.07]},{p:X(.503,.993,-.046),r:[.09,.09]},{p:X(.548,.905,-.026),r:[.083,.084]},{p:X(.552,.897,-.024),r:[.05,.052]}],L),cl,PESO.brazo(n));}};
/* escarapela de 1812 en la solapa: blanco al centro, azul y amarillo al borde */
PRENDAS.escarapela=(K,{x=.135,y=1.265,cols=[0xf4c93a,0x2f62c8,0xf6f2ea],r=.05})=>{const z=K.frente(x,y,.05)+.006,a=Math.asin(Math.min(1,x/K.en(y,.05)[0]))*.8,p=(g,co)=>K.pon(g.rotateY(a).translate(x,y,z),co,PESO.torso);
  for(const [s,co] of [[-1,cols[0]],[1,cols[1]]])p(new THREE.BoxGeometry(.024,.085,.006).rotateZ(s*.3).translate(s*.02,-.066,.002),co);
  cols.forEach((co,i)=>{const R=r*(1-i*.31);p(sup(36,1,(u,v,o)=>{const g=u*6.2832,k=(v?R:0)*(1+(i?0:.05*Math.cos(g*12)));o.set(Math.cos(g)*k,Math.sin(g)*k,.012+i*.006);}),co);});};
/* pergamino enrollado, en la mano izquierda, y bastón de caballero */
ARMAS_L.pergamino=P=>{for(const [x,z,r,c] of [[0,0,.034,0xf0dfb4],[.03,.018,.026,0xe6d09c]]){P.push(rp_pinta(new THREE.CylinderGeometry(r,r,.44,14,1,true).translate(x,.06,z),c));for(const y of [-.16,.28])P.push(rp_pinta(new THREE.TorusGeometry(r*.6,r*.28,5,14).rotateX(1.5708).translate(x,y,z),0xc8a868));}P.push(rp_pinta(new THREE.TorusGeometry(.046,.009,6,18).rotateX(1.5708).translate(.012,.1,.008),0x8a2440));P.forEach(g=>g.rotateX(-1.32));/* parado cuando el brazo cuelga */};
ARMAS_L.staff_baston=P=>{P.push(rp_pinta(new THREE.CylinderGeometry(.019,.014,1.02,10).translate(0,-.18,0),0x4a2a1c),rp_pinta(bolaL(0,.36,0,.036),0xe6b548),rp_pinta(new THREE.CylinderGeometry(.023,.021,.05,10).translate(0,.31,0),0xe6b548),rp_pinta(new THREE.CylinderGeometry(.016,.012,.07,10).translate(0,-.7,0),0xd9a93e));};

/* ---------- O'Higgins, Carrera, Javiera y Coñoepán, según los dibujos que mandó quien dirige el juego ---------- */
const ondaCorta=(P,pt,f0)=>{for(let i=0;i<6;i++){const f=f0+i*.14,k=i%2?.035:-.01;mecha(P,[pt(.62,f+.03,.02),pt(.36-i*.03,f+.16,.07),pt(-.02-i*.05,f+.07+k,.062),pt(-.38-i*.08,f+.15,.068),pt(-.72-i*.11,f+.03,.05),pt(-.95-i*.12,f+.1,.082)],.062,.6,[1.12,.84,1][i%3]);}};
/* pelo corto y ondulado, frente amplia y mechones que se levantan en las sienes */
PELOS_LISOS.ondas_cortas=(P,o)=>{const pt=baseLisa(P,LINEA_H.map(([a,y])=>[a,a<.9?y+.03:y]),(a,v)=>.014+.02*Math.sin(Math.min(1,v*1.2)*1.57),o.bajo);if(o.bajo)return;ondaCorta(P,pt,.02);
  for(const s of [-1,1]){for(let j=0;j<3;j++)for(let i=0;i<5;i++){const a=s*(1.18+i*.4+(j%2)*.18),f=.62-j*.2+.02*Math.sin(i*3+j);mecha(P,[pt(a-s*.06,f+.18,.03),pt(a+s*.04,f+.06,.05),pt(a+s*.14,f-.04,.044),pt(a+s*.26,f-.04,.082)],.05,.55,[1.1,.84,.98][(i+j)%3]);}}};
/* peinado de Javiera: partido al medio, ondas a los lados, moño alto trenzado y rizos sueltos */
PELOS_LISOS.dama=(P,o)=>{const pt=baseLisa(P,LINEA_M,(a,v)=>.014+.034*Math.sin(Math.min(1,v*1.2)*1.57),0),c=new THREE.Color();
  for(const s of [-1,1]){for(let i=0;i<5;i++)mecha(P,[pt(s*.03,.03+i*.17,.006),pt(s*(.34+i*.1),.16+i*.13,.056),pt(s*(.7+i*.16),.05+i*.13,.05),pt(s*(1.05+i*.2),.13+i*.1,.064),pt(s*(1.4+i*.24),.03+i*.1,.03)],.072,.5,[1.06,.86,.97][i%3]);
    for(let i=0;i<4;i++)mecha(P,[pt(s*(1.2+i*.42),.5,.03),pt(s*(1.34+i*.42),.26,.074),pt(s*(1.3+i*.42),.06,.05)],.07,.6,i%2?.86:1.05);
    /* rizo pegado a la sien y rizos que caen junto a la oreja */
    mecha(P,[pt(s*.72,.05,.02),pt(s*.74,-.03,.018),pt(s*.66,-.09,.016),pt(s*.58,-.06,.016),pt(s*.62,-.02,.016)],.017,.7,.9);
    for(const [a,l] of [[1.12,.25],[1.6,.33]]){const b=pt(s*a,.03,.02),q=[];for(let i=0;i<=9;i++){const t=i/9;q.push(vec3(b.x*1.05+Math.sin(t*14)*.018*s,b.y-l*t,b.z+.01+Math.cos(t*14)*.018));}mecha(P,q,.017,.9,.95,0);}}
  for(let k=0;k<3;k++)for(let i=0;i<9;i++){const a=i/9*6.2832+k*.35,R=[.115,.085,.04][k],y=[.565,.63,.675][k];P.push(rp_pinta(bolaL(0,0,0,.062,.042,.046).rotateZ(.5).rotateY(a).translate(Math.sin(a)*R,y,-.09+Math.cos(a)*R),c.setScalar(i%2?.86:1.06).getHex()));}
  P.push(rp_pinta(bolaL(0,.61,-.09,.11,.09,.11),0xe0e0e0));};
/* charretera: placa con borde, estrella y flecos */
const charreteraL=(K,n,s,oro)=>{const {pon}=K,e=.102,cx=s*.27,cy=1.488,W=PESO.brazo(n),R=new THREE.Matrix4().makeRotationZ(-s*.3),en=g=>g.applyMatrix4(R).translate(cx,cy,-.03),os=0xb98428,cl=0xf4cf6a;
  pon(en(new THREE.CylinderGeometry(e,e*1.06,.034,24).scale(1.05,1,1)),oro,W);pon(en(new THREE.TorusGeometry(e*.92,.014,6,26).rotateX(1.5708).translate(0,.018,0)),cl,W);pon(en(new THREE.CylinderGeometry(.034,.034,.012,5).translate(0,.022,0)),cl,W);
  pon(new THREE.BoxGeometry(.13,.02,.066).applyMatrix4(R).translate(s*.17,1.518,-.022),oro,W);pon(bolaL(s*.13,1.54,-.02,.015),cl,W);
  for(let i=0;i<20;i++){const a=(i/19-.5)*4.2,x=Math.cos(a)*e*1.02;pon(new THREE.CylinderGeometry(.0135,.0115,.082,6).translate(cx+s*x*.96,cy-.05-x*.3,-.03+Math.sin(a)*e*.98),i%2?cl:os,W);}};
/* cuello alto abierto adelante, con ribete y hojas doradas; puntas blancas de la camisa */
const cuelloL=(K,c,oro)=>{const {pon}=K,W=PESO.pecho,A=v=>.3+.2*v,f=(e,y0,y1,a0,a1)=>supL(32,5,(u,v,o)=>{const y=y0+(y1-y0)*v,t=(y-1.455)/.14,l=A(t),g=a0===undefined?l+u*(6.2832-2*l):a0(t)+(a1(t)-a0(t))*u,r=.13+e+.016*t;o.set(Math.sin(g)*r*1.08,y-.012*Math.cos(g),-.018+Math.cos(g)*r);});
  pon(f(0,1.455,1.595),c,W);pon(f(.004,1.583,1.6),oro,W);
  for(const s of [-1,1]){pon(f(.005,1.455,1.597,t=>s>0?A(t):-A(t)-.09,t=>s>0?A(t)+.09:-A(t)),oro,W);
    for(let i=0;i<4;i++)for(const k of [-1,1]){const g=s*(.66+i*.17),y=1.512+i*.008,r=.147;pon(bolaL(0,0,0,.021,.0085,.006).rotateZ(k*.75).rotateY(g).translate(Math.sin(g)*r*1.08,y+k*.017-.012*Math.cos(g),-.018+Math.cos(g)*r),oro,W);}
    pon(supL(5,4,(u,v,o)=>{const g=s*(.3+.75*(s>0?u:1-u));o.set(Math.sin(g)*(.122+.022*v)*1.08,1.57+.06*v-.035*(Math.abs(g)-.3),-.014+Math.cos(g)*(.122+.022*v));}),0xffffff,W);}};
/* faldones de la casaca, con ribete */
const faldonesL=(K,c,oro,l=.42)=>{const {pon}=K,co=new THREE.Color();for(const s of [-1,1])pon(supL(16,14,(u0,v,o)=>{const u=s>0?u0:1-u0,t=1-v,g=s*(1.15+.5*t+(1.96-.5*t)*u),y=.875-l*t,[w,d,z]=K.en(.875,.026);o.set(Math.sin(g)*(w+.09*Math.sqrt(t)),y,z+Math.cos(g)*(d+.105*Math.sqrt(t))-.03*t);}),(p,i)=>co.set(altoQ(p,i)<.875-l+.03?oro:c),PESO.falda);};
/* bocamanga ancha con ribete y hojas */
const bocamangaL=(K,n,s,c,oro)=>{const {pon}=K,X=(x,y,z)=>[s*x,y,z],L={lado:vec3(0,0,1),nv:8},W=PESO.brazo(n);pon(K.tubo([{p:X(.497,1.005,-.048),r:[.07,.07]},{p:X(.5,1,-.047),r:[.087,.087]},{p:X(.56,.88,-.02),r:[.08,.081]},{p:X(.566,.868,-.018),r:[.05,.052]}],L),c,W);
  pon(K.tubo([{p:X(.494,1.012,-.049),r:[.07,.07]},{p:X(.496,1.007,-.048),r:[.091,.091]},{p:X(.503,.992,-.046),r:[.091,.091]},{p:X(.505,.988,-.045),r:[.07,.07]}],L),oro,W);
  for(let i=0;i<9;i++)for(const k of [-1,1]){const a=i/9*6.2832,q=.5+k*.13,cx=.5+.06*q,cy=1-.12*q;pon(bolaL(0,0,0,.008,.019,.008).rotateX(k*.7).rotateY(a).rotateZ(s*.46).translate(s*(cx+Math.sin(a)*s*.076),cy+Math.sin(a)*.036,-.047+.027*q+Math.cos(a)*.085),oro,W);}};
/* casaca de general: lisa, una fila de botones, cuello y bocamangas bordados */
PRENDAS.guerrera=(K,{c,oro=0xe6b548})=>{const {pon}=K;pon(K.manto(.018,()=>0,()=>6.2832,.85,1.5,36,16),c,PESO.torso);pon(K.manto(.0225,()=>-.09,()=>.02,.87,1.44,3,12),new THREE.Color(c).multiplyScalar(1.22).getHex(),PESO.torso);
  for(let i=0;i<5;i++)K.boton(-.012,.985+i*.098,.026,oro,.0205);cuelloL(K,c,oro);faldonesL(K,c,oro);for(const [n,s] of K.lados){pon(K.manga(s,.01,1),c,PESO.brazo(n));bocamangaL(K,n,s,c,oro);charreteraL(K,n,s,oro);}};
/* dormán de Carrera: se suma al dormán con charreteras, cordón de ayudante, cuello bordado y faldones */
PRENDAS.gala=(K,{c,oro=0xe6b548})=>{const {pon}=K;cuelloL(K,c,oro);faldonesL(K,c,oro,.38);for(const [n,s] of K.lados)charreteraL(K,n,s,oro);
  for(const [a,b,h] of [[-.2,1.43,.13],[-.19,1.41,.2],[-.165,1.42,.08]])pon(tubo([[a,b,K.frente(a,b,.035)],[a+.02,b-h*.75,K.frente(a+.02,b-h*.75,.05)],[a+.1,b-h,K.frente(a+.1,b-h,.055)],[-.02,1.36,K.frente(.02,1.36,.05)]],.0115,22),h>.15?0xf4cf6a:oro,PESO.torso);
  for(const [x,l] of [[-.03,.13],[.005,.17]]){pon(tubo([[x*.5,1.36,K.frente(0,1.36,.055)],[x,1.36-l,K.frente(0,1.36-l,.058)]],.007,6),oro,PESO.torso);pon(bolaL(x,1.35-l,K.frente(0,1.35-l,.058),.015,.026,.015),0xf4cf6a,PESO.torso);}};
/* tahalí dorado del hombro izquierdo a la cadera derecha, con placa */
PRENDAS.tahali=(K,{c,c2})=>{const co=new THREE.Color(),W=.082;K.pon(supL(56,5,(u,v,o)=>{const g=u*6.2832,y=1.18+.24*Math.sin(g)+(v-.5)*W,[a,b,z]=K.en(y,.043);o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),(p,i)=>{const nu=Math.max(4,Math.round(56*CAL)),nv=Math.max(2,Math.round(5*CAL)),j=i/6/nu|0;return co.set(j===0||j===nv-1?c2:c);},PESO.torso);
  const x=.075,y=1.26,z=K.frente(x,y,.05);K.pon(new THREE.CylinderGeometry(.045,.045,.014,4).rotateX(1.5708).scale(1.15,.8,1).rotateZ(.75).rotateY(.3).translate(x,y,z),0xf6d67a,PESO.torso);K.pon(bolaL(x,y,z+.008,.017,.017,.01),c2,PESO.torso);};
/* fajín de tres franjas */
PRENDAS.fajin3=(K,{c})=>{for(let i=0;i<3;i++){const a=.945-i*.043;K.pon(K.manto((u,v)=>.03+.009*Math.sin(v*3.14),()=>0,()=>6.2832,a-.044,a,36,4),c[i],PESO.torso);}};
/* franja dorada al costado del pantalón, y ribete en la caña de la bota */
PRENDAS.franja=(K,{c,bota})=>{const a=1+(K.w-1)*.8,C=new THREE.CatmullRomCurve3([[.196,.8,-.035],[.233,.7,-.045],[.268,.57,-.028],[.285,.45,-.006]].map(p=>vec3(p[0]*a,p[1],p[2]))),q=vec3();for(const [n,s] of K.lados){K.pon(sup(2,14,(u,v,o)=>{C.getPoint(1-v,q);o.set(s*(q.x+.004),q.y,q.z+(s>0?.5-u:u-.5)*.034);}),c,PESO.pierna(n));
    if(bota)K.pon(K.tubo([{p:[s*.2,.436,-.005],r:[.08,.085]},{p:[s*.201,.43,-.004],r:[.099,.104]},{p:[s*.204,.412,0],r:[.099,.104]},{p:[s*.205,.408,0],r:[.08,.085]}],{nv:5}),bota,PESO.pierna(n));}};
/* chal: rodea la espalda, cubre los brazos hasta el codo y cae a los lados */
PRENDAS.chal=(K,{c})=>{const {pon}=K,os=new THREE.Color(c).multiplyScalar(.8).getHex(),cl=new THREE.Color(c).multiplyScalar(1.18).getHex(),ab=v=>.98-.32*v;
  pon(K.manto(.034,ab,v=>6.2832-ab(v),1.08,1.475,40,12),c,PESO.torso);for(const s of [-1,1])pon(K.manto((u,v)=>.046+.012*Math.sin(u*3.14),v=>s*(ab(v)-.03),v=>s*(ab(v)+.22),1.08,1.47,4,12),cl,PESO.torso);
  for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],W=PESO.brazo(n);pon(K.tubo([{p:X(.12,1.43,-.02),r:[.07,.075]},{p:X(.19,1.435,-.026),r:[.1,.11]},{p:X(.27,1.39,-.037),r:[.116,.122]},{p:X(.34,1.29,-.05),r:[.108,.114]},{p:X(.4,1.185,-.062),r:[.112,.118]},{p:X(.44,1.105,-.062),r:[.122,.128]},{p:X(.452,1.08,-.06),r:[.1,.106]},{p:X(.45,1.09,-.06),r:[.06,.06]}],{lado:vec3(0,0,1),nv:20}),c,W);
    for(const [y,x,r] of [[1.25,.365,.112],[1.14,.425,.12]])pon(new THREE.TorusGeometry(r,.011,5,22).rotateX(1.5708).rotateZ(s*.5).translate(s*x,y,-.055),os,W);
    /* caída: cola larga con pliegues, siempre por fuera del vestido */
    pon(supL(26,18,(u0,v,o)=>{const u=s>0?u0:1-u0,t=1-v,g=s*(.9+2.26*u),y=1.14-(.68+.05*Math.cos(u*9))*t,q=clamp((1.14-y)/.99,0,1),[w,d,z]=K.en(Math.max(y,.9),.055),k=.2*Math.pow(q,1.15)+.016*Math.sin(u*24)*(.2+t);o.set(Math.sin(g)*(w+k),y,z+.03*q+Math.cos(g)*(d+k));}),c,p=>p.y>.95?PESO.torso(p):PESO.falda(p));}};
/* mantón de mujer: pañuelo grande doblado en punta por la espalda, con flecos y cruzado en el pecho */
PRENDAS.manton=(K,{c})=>{const cl=tono(c,.1),os=tono(c,-.18),f=(u,t,o,e=0)=>{const g=.16+u*5.963,s=Math.sin(g),q=Math.cos(g),as=Math.abs(s),lar=q<0?.42+.2*Math.pow(-q,1.5):.42-.02*q;return o.set(s*(.125+(.4+e)*Math.pow(t,.68-.12*as)+.006*Math.sin(u*40)*t),1.53+.012*as*Math.sin(t*3.14)-lar*Math.pow(t,1.25+1.1*as),-.02+q*(.13+(.19+e)*Math.sqrt(t)));};
  K.pon(supL(52,14,(u,v,o)=>f(u,1-v,o)),c,PESO.poncho);
  const a=vec3(),pts=[];for(let i=0;i<=52;i++){f(i/52,.9,a,.012);pts.push([a.x,a.y,a.z]);}K.pon(tubo(pts,.007,80),cl,PESO.poncho);
  for(let i=0;i<46;i++){f((i+.5)/46,1,a);K.pon(new THREE.CylinderGeometry(.009,.005,.06,5).translate(a.x,a.y-.026,a.z),i%2?cl:os,PESO.poncho);}
  K.pon(bolaL(0,1.4,K.frente(0,1.4,.06),.034,.03,.022),os,PESO.pecho);};
/* makuñ de lonko: negro, con cuello bordado y cuatro franjas labradas que bajan del hombro al ruedo */
PRENDAS.makun_lonko=(K,{c,c2,c3,largo=1.15})=>{const NU=160,NV=40,co=new THREE.Color(),w=vec3(),f=(u,v,o)=>{const a=u*6.2832,s=Math.sin(a),q=Math.cos(a),as=Math.abs(s),k=Math.pow(v,.72);return o.set(s*(.115+.43*k),1.525-.075*as*Math.min(1,v*2)-(.6*largo-.2*as)*Math.pow(v,1.35)+.01*Math.sin(a*8)*v,-.018+q*(.115+.17*Math.sqrt(v)*K.w+.03*v+.016*Math.sin(a*6)*v));},
    rombo=(x,y)=>{const d=Math.abs(x)+Math.abs(((y%10)+10)%10-4.5);return d<1.4?c:d<3?c3:d<4.4?c:d<5.8?c3:c;};
  K.pon(sup(NU,NV,f),(p,i)=>{const q=i/6|0,x=q%NU,r=NV-1-(q/NU|0),dx=Math.min(x,NU-1-x),de=Math.abs(x-79.5)|0,d=Math.min(dx,de)-19;
    if(dx<16&&r<14){if(dx>14||r>12)return co.set(c3);if(dx===14||r===12||dx===0)return co.set(c2);return co.set(rombo(dx-7,r));}
    if(d>=0&&d<14&&r>1){if(d===0||d===13||d===2||d===11)return co.set(c3);if(d===1||d===12)return co.set(c2);return co.set(rombo(d-6.5,r));}return co.set(c);},PESO.poncho);
  const cu=[];for(let i=0;i<20;i++){f(i/20,0,w);cu.push([w.x,w.y,w.z]);}K.pon(tubo(cu,.016,36,true),c2,PESO.pecho);for(let i=0;i<72;i++){f(i/72,1,w);K.pon(new THREE.CylinderGeometry(.008,.005,.065,4).translate(w.x,w.y-.027,w.z),i%2?0x8a7450:0x5c4c38,PESO.poncho);}};
/* trarilonko ancho, tejido con rombos rojos y grises */
GORROS_DET.trarilonko_ancho=(P,o)=>{const nu=144,nv=14,rx=.268*(o.ancho||1),rz=.277*(o.ancho||1);let k=0;P.push(rp_pinta(sup(nu,nv,(u,v,w)=>{const a=u*6.2832;w.set(Math.sin(a)*rx*(1-.05*v),.41+(v-.5)*.115,.004+Math.cos(a)*rz*(1-.05*v));}),()=>{const t=k++>>1,x=(t%nu+12)%24-11.5,j=(t/nu|0)-6.5,b=Math.abs(j),d=Math.abs(x)*.75+b;
  if(b>6)return 0xb3363a;if(b>5)return 0xf0e6d2;return d<1.6?0xf0e6d2:d<3.2?0xb3363a:d<4.2?0xf0e6d2:d<6?0xb3363a:d<7.2?0xf0e6d2:d<8.6?0x4a3f4a:0xf0e6d2;}));
  for(const y of [.352,.468])P.push(rp_pinta(new THREE.TorusGeometry(1,.02,5,60).rotateX(1.5708).scale(rx*(y>.4?.955:1.003),.3,rz*(y>.4?.955:1.003)).translate(0,y,.004),0xe2d4ba));};

/* ---------- Fichas ---------- */
const OROL=0xe6b548,BL_L=0xf3ead6,CUL=0x5a3626,NEGL=0x2e2a30;
const caraL=(piel,ojos,r,j,q,n,m,d=0,barba)=>({piel,ojos,r,j,q,n,m,d,...(barba?{barba}:{})});
const fichaL=(o,L)=>({model:'Vecino',noCape:true,cal:.42,h:1.82,...o,liso:L});
/* soldado: casaca de solapa ribeteada, pantalón claro y botas */
const soldadoL=(o,{c,vivos,solapa=vivos,pant=0xefe8d8,ancho=1.08,edad='adulto',cara,pelo,gorro,faja,hombreras=0,oro=0xe6b548,forro,corbata=NEGL,cinto=0xf6f2ea,mas=[]})=>fichaL(o,{cuerpo:{edad,ancho,mujer:0},cara,pelo,gorro,ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:pant,c2:corbata,manga:'larga',escote:0}],['pantalon',{c:pant,c2:pant,largo:'metido'}],['pretina',{c:pant}],['calzado',{c:NEGL,c2:0x201c22,tipo:'bota'}],['uniforme',{c,vivos,solapa,hombreras,oro,forro}],...(faja?[['fajin',faja]]:[['correaje',{}],['cinturon',{c:cinto,e:.036}]]),...mas]});
const bicornioL=(esc,pluma)=>({gorro:'bicornio',c2:ORO,esc,pluma});
/* hombre mapuche: manta con greca, trarilonko, faja y ojotas */
const mapucheL=(o,{c,c2=0xb3262f,c3=0xf6f0e0,edad='adulto',ancho=1.06,cara,pelo=0x2c2426,estilo='melena',largo=1,pant=0x5a4636,faja=0xb3262f,pies='ojota',plata,dibujo='cruces',man=1})=>fichaL(o,{cuerpo:{edad,ancho,mujer:0},cara,pelo:{estilo,color:pelo,largo},gorro:{gorro:'trarilonko',ancho:1.06,...(plata?{plata:1}:{})},ropa:[['piel',{brazo:2}],['camisa',{c:0xe9dcc0,c2:0xf6ecd4,manga:'nada',escote:0}],['pantalon',{c:pant,c2:pant}],['pretina',{c:pant}],['calzado',{c:CUL,c2:0x8c5a38,tipo:pies}],['faja',{c:faja,c2:c3}],['poncho',{c,c2,c3,dibujo,largo:man}]]});
/* mujer mapuche: küpam, ikülla, faja labrada y joyas */
const mapuchitaL=(o,{c,edad='adulto',cara,pelo=0x2c2426,estilo='trenzas',cinta=0xb3262f,ancho=1,plata=1,canasto})=>fichaL(o,{cuerpo:{edad,ancho,mujer:1},cara,pelo:{estilo,color:pelo,cinta},gorro:{gorro:'trarilonko',ancho:1.02,...(plata?{plata:1}:{})},aros:0xdfe5ea,ropa:[['piel',{brazo:2}],['kupam',{c:0x33303c,borde:c}],['ikulla',{c,borde:0xf0c95a}],...(plata?[['plata',{}]]:[]),['calzado',{c:CUL,c2:0x8c5a38,tipo:'ojota'}],...(canasto?[['canasto',{e:.03}]]:[])]});
/* hombre de pueblo */
const vecinoL=(o,{c,c2=0xf0c95a,edad='adulto',ancho=1.06,cara,pelo,estilo='corto',gorro,pant=0x6a4a34,poncho,chaleco=1,delantal,panuelo,camisa=BL_L,faja,bota})=>fichaL(o,{cuerpo:{edad,ancho,mujer:0},cara,pelo:{estilo,color:pelo},gorro,ropa:[['piel',{brazo:1}],['camisa',{c:camisa,c2:camisa}],['pantalon',{c:pant,c2:tono(pant,-.25),largo:bota?'metido':'corto'}],['pretina',{c:pant}],['calzado',{c:CUL,c2:0x8c5a38,tipo:bota?'bota':'botin'}],...(chaleco&&!poncho?[['chaleco',{c,borde:c2}]]:[]),...(faja?[['faja',{c:faja,c2:0xf3e3c0}]]:[['cinturon',{c:CUL}]]),...(delantal?[['delantal',{c:delantal,c2:tono(delantal,-.3)}]]:[]),...(panuelo?[['panuelo',{c:panuelo,c2}]]:[]),...(poncho?[['poncho',{c,c2,c3:poncho===1?0xf6f0e0:poncho,dibujo:'listas'}]]:[])]});
/* señor de casaca larga: autoridades y comerciantes */
const senorL=(o,{c,vivos,edad='adulto',ancho=1.08,cara,pelo,estilo='lado',gorro,oro=OROL,mas=[]})=>fichaL(o,{cuerpo:{edad,ancho,mujer:0},cara,pelo:{estilo,color:pelo},gorro,ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:0xfaf5ea,c2:0xfffaf0,manga:'larga',escote:0}],['pantalon',{c:0xe6dcc8,c2:0xe6dcc8,largo:'metido'}],['calzado',{c:NEGL,c2:0x201c22,tipo:'bota'}],['casaca',{c,vivos,boton:oro,peto:0}],...mas]});
/* mujer de pueblo */
const vecinaL=(o,{c,c2=0xf0c95a,edad='adulto',ancho=1,cara,pelo,estilo='mono',gorro,delantal,falda,cinta,panuelo,manton})=>fichaL(o,{cuerpo:{edad,ancho,mujer:1},cara,pelo:{estilo,color:pelo,cinta},gorro,ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:BL_L,c2:0xfffaf0}],['falda',{c:falda||c,c2:tono(falda||c,-.35),franja:c2}],['calzado',{c:CUL,c2:0x8c5a38}],['corpino',{c:tono(c,-.35),borde:c2}],...(delantal?[['delantal',{c:delantal,c2:tono(delantal,-.25)}]]:[]),...(panuelo?[['panuelo',{c:panuelo,c2}]]:[]),...(manton?[['manton',{c:manton}]]:[])]});
const damaL=(o,{c,borde=OROL,cara,pelo,estilo='recogido',edad='adulto',cinta,manga,mas=[]})=>fichaL(o,{cuerpo:{edad,ancho:1,mujer:1},cara,pelo:{estilo,color:pelo,cinta},aros:OROL,ropa:[['piel',{brazo:2,pierna:0}],['vestido',{c,borde,manga}],['calzado',{c:0xe8d8b8,c2:0xc8b088}],...mas]});

/* azul, blanco y amarillo: los colores de la Patria Vieja (en los dibujos el fajín salió rojo y dorado) */
const FAJA_P=[0x3f74c8,0xf6f2ea,0xf0c23c];
const HISTORICOS={
  ohiggins:fichaL({cal:.8,h:1.9,weapon:'sword'},{cuerpo:{edad:'adulto',ancho:1.12,mujer:0},cara:caraL(0xf2c0a0,0x4a86c4,3,0,1,2,1,4,'patillas'),pelo:{estilo:'rizos',color:0x7e4626},
    ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:BL_L,c2:0x24222a,manga:'larga',escote:0}],['pantalon',{c:0xf4f0e6,c2:0xf4f0e6,largo:'metido'}],['pretina',{c:0xf4f0e6}],['franja',{c:OROL}],['calzado',{c:NEGL,c2:NEGL,tipo:'bota'}],['guerrera',{c:0x25365e}],['fajin3',{c:FAJA_P}]]}),
  carrera:fichaL({h:1.86,weapon:'sword',cal:.8},{cuerpo:{edad:'adulto',ancho:1.02,mujer:0},cara:caraL(0xf0c09c,0x5a4028,2,0,1,3,0,0,'patillas'),pelo:{estilo:'ondas_cortas',color:0x3a2a22},
    ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:BL_L,c2:0x24222a,manga:'larga',escote:0}],['pantalon',{c:0x2f6448,c2:0x2f6448,largo:'metido'}],['pretina',{c:0x2f6448}],['franja',{c:OROL,bota:OROL}],['calzado',{c:NEGL,c2:NEGL,tipo:'bota'}],['dorman',{c:0x24543c}],['gala',{c:0x24543c}],['tahali',{c:0xdcb964,c2:0xb98428}],['fajin3',{c:FAJA_P}]]}),
  rodriguez:fichaL({h:1.8,weapon:'staff_baston',shield:'pergamino',cal:.8},{cuerpo:{edad:'adulto',ancho:1.02,mujer:0},cara:caraL(0xe6ae84,0x4a2a16,2,0,1,3,1,0,'patillas'),pelo:{estilo:'ondas',color:0x3f2c24},
    ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:0xfaf5ea,c2:0xffffff,manga:'larga',escote:0}],['pantalon',{c:0x39405a,c2:0x39405a,largo:'largo'}],['calzado',{c:NEGL,c2:0x201c22}],['chaleco_cerrado',{c:0x86264a,boton:0xc85a78}],['corbatin',{c:0xfbf8f0}],['frac',{c:0x2c3a60}],['escarapela',{}]]}),
  venancio:fichaL({h:1.84,cal:.8},{cuerpo:{edad:'adulto',ancho:1.08,mujer:0},cara:caraL(0xc4835a,0x3c2214,3,2,1,3,0),pelo:{estilo:'melena',color:0x2a2628,largo:0},gorro:{gorro:'trarilonko_ancho',ancho:1.06},
    ropa:[['piel',{brazo:2}],['camisa',{c:0x322c2a,c2:0x322c2a,escote:0}],['pantalon',{c:0x443c38,c2:0x443c38,largo:'metido'}],['pretina',{c:0x443c38}],['calzado',{c:0x7e5838,c2:0x8a6240,tipo:'bota'}],['makun_lonko',{c:0x322c2a,c2:0xa8442e,c3:0xd0b27e,largo:1.32}]]}),
  javiera:damaL({h:1.7,cal:.8},{c:0xf3e8cc,borde:0xe4d3aa,cara:caraL(0xf4c8a8,0x4a3422,0,0,1,3,4),pelo:0x3a2a24,estilo:'dama',manga:'nada',mas:[['chal',{c:0x34569a}]]})
};

Object.assign(HISTORICOS.javiera.liso,{aros:0xf6efdc});HISTORICOS.javiera.liso.ropa.find(q=>q[0]==='calzado')[1].c=0x3a363e;

/* =========================================================
   MITOS. El Cherufe usa los huesos de una persona, cubiertos de roca. Los otros tres no son personas: una sola malla
   que se mueve punto a punto. mito.tick mira la animación en curso del Char (caminar, atacar, rendirse) y la imita.
   ========================================================= */
const azarM=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const rocaM=(x,y,z,a,b,c,k)=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),q=.8+.34*azarM(Math.round(X*50)+Math.round(Y*50)*3.1+Math.round(Z*50)*7.7+k*13);p.setXYZ(i,X*q,Y*q,Z*q);}g.rotateY(k*1.7).rotateX(k);g.scale(a,b,c).translate(x,y,z);g.computeVertexNormals();return g;};
const PIEDRA_M=[0x6f6660,0x7c726a,0x5f5752,0x877c72];
PRENDAS.lava=K=>{const {pon}=K,c=(p,i)=>new THREE.Color(azarM(i/18|0)>.5?0xff7a14:0xffb030);pon(new THREE.SphereGeometry(1,20,14).scale(.36,.33,.29).translate(0,1.27,-.03),c,PESO.torso);pon(new THREE.SphereGeometry(1,16,12).scale(.26,.2,.22).translate(0,.92,-.02),c,PESO.torso);for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z];
    pon(K.tubo([{p:X(.22,1.4,-.02),r:[.13,.13]},{p:X(.35,1.29,-.05),r:[.13,.13]},{p:X(.445,1.105,-.06),r:[.095,.095]},{p:X(.53,.94,-.035),r:[.09,.09]},{p:X(.6,.76,.01),r:[.07,.07]}],{lado:vec3(0,0,1)}),c,PESO.brazo(n));
    pon(K.tubo([{p:X(.1,.82,-.04),r:[.14,.15]},{p:X(.17,.57,-.028),r:[.115,.115]},{p:X(.2,.44,0),r:[.095,.095]},{p:X(.26,.14,.07),r:[.09,.09]}]),c,PESO.pierna(n));}};
PRENDAS.roca=K=>{const {pon}=K;let k=1;const R=(x,y,z,a,b,c,w)=>{pon(rocaM(x,y,z,a*1.08,b*1.08,c*1.08,++k),PIEDRA_M[k%4],w);},T=PESO.torso;
  /* placas grandes como músculos, con la lava a la vista entre ellas: pecho, vientre, costados y espalda */
  for(const s of [-1,1]){R(s*.172,1.345,.155,.165,.135,.14,T);R(s*.085,1.125,.225,.078,.062,.08,T);R(s*.225,1.13,.15,.068,.085,.1,T);R(s*.085,.995,.205,.078,.058,.08,T);R(s*.215,.985,.13,.066,.066,.1,T);
    R(s*.32,1.2,.04,.085,.13,.12,T);R(s*.17,1.5,.05,.1,.06,.09,T);R(s*.18,1.42,-.2,.18,.15,.15,T);R(s*.17,1.16,-.23,.155,.12,.1,T);R(s*.31,1.05,-.08,.09,.12,.13,T);R(s*.12,.92,-.19,.12,.1,.09,T);}
  R(0,1.225,.24,.05,.045,.06,T);R(0,.86,.15,.17,.075,.12,T);R(0,.76,.1,.11,.09,.1,T);R(0,1.54,-.14,.17,.09,.14,T);R(0,1.3,-.27,.06,.16,.07,T);
  for(const [n,s] of K.lados){const b=PESO.brazo(n),p=PESO.pierna(n),m=PESO.mano(n),t=PESO.pie(n);R(s*.35,1.45,-.02,.2,.17,.2,b);R(s*.27,1.56,-.1,.1,.08,.11,b);R(s*.47,1.36,.02,.09,.11,.12,b);
    for(const [x,y,z,r] of [[.38,1.23,.07,.115],[.42,1.21,-.16,.115],[.51,1.21,-.04,.1],[.39,1.09,-.05,.085],[.57,.99,-.02,.125],[.47,.98,.085,.11],[.48,.96,-.15,.12],[.42,.91,-.03,.09],[.62,.88,-.06,.085]])R(s*x,y,z,r,r*1.15,r,b);
    R(s*.5,1.08,.03,.075,.09,.07,b);R(s*.55,1.08,-.09,.07,.1,.08,b);R(s*.18,.56,.08,.085,.075,.07,p);R(s*.1,.5,-.02,.07,.12,.09,p);R(s*.29,.52,-.0,.07,.11,.1,p);R(s*.19,.46,-.11,.1,.1,.07,p);
    /* mano enorme, con pulgar y cuatro dedos */
    R(s*.63,.73,.02,.12,.13,.15,m);R(s*.6,.7,.17,.05,.1,.055,m);for(let i=0;i<4;i++){R(s*(.655+.01*i),.6,.12-i*.072,.05,.075,.04,m);R(s*(.625+.01*i),.515,.125-i*.074,.043,.055,.037,m);}
    for(const [x,y,z,r] of [[.13,.7,.09,.125],[.26,.66,-.02,.115],[.14,.67,-.18,.12],[.06,.6,-.04,.08],[.22,.485,.1,.1],[.26,.33,.12,.12],[.34,.28,.02,.11],[.22,.28,-.07,.115],[.17,.3,.05,.09],[.27,.17,.08,.125]])R(s*x,y,z,r,r*1.15,r,p);
    R(s*.28,.08,.07,.15,.085,.15,t);for(let i=0;i<4;i++)R(s*(.2+i*.055),.045,.26-i*.018,.034+(i?0:.012),.045,.06,t);}};
const LAVA_MAT=new THREE.MeshBasicMaterial({vertexColors:true});
function cabezaCherufe(hb){const P=[],Q=[];let k=40;const R=(x,y,z,a,b,c,co)=>P.push(rp_pinta(rocaM(x,y,z,a,b,c,++k),co??PIEDRA_M[k%4])),E=(x,y,z,a,b,c,co,rz=0)=>P.push(rp_pinta(new THREE.IcosahedronGeometry(1,2).scale(a,b,c).rotateZ(rz).translate(x,y,z),co));Q.push(rp_pinta(bolaL(0,.25,0,.222,.25,.2),0xff8a1a));
  /* cráneo pelado en placas, con grietas de lava entre medio */
  R(0,.45,.06,.125,.125,.15);R(0,.47,-.12,.17,.1,.12);for(const s of [-1,1]){R(s*.185,.42,.0,.085,.13,.17);R(s*.2,.27,-.08,.075,.15,.15);R(s*.165,.13,.07,.095,.095,.14);E(s*.262,.26,-.01,.035,.075,.05,0x6a615b);E(s*.272,.26,.01,.018,.045,.03,0x4a4340);}R(0,.24,-.2,.2,.2,.09);
  /* cara: ceño pesado, nariz ancha, pómulos, labios y mentón */
  for(const s of [-1,1]){E(s*.098,.335,.185,.112,.042,.06,0x877c72,s*.3);E(s*.135,.2,.165,.075,.055,.06,0x7c726a,-s*.25);E(s*.04,.2,.235,.03,.024,.03,0x6f6660);}
  for(const s of [-1,1]){R(s*.215,.3,.1,.05,.1,.08);E(s*.03,.285,.2,.03,.05,.035,0x6f6660);}
  E(0,.255,.215,.036,.075,.04,0x7c726a);E(0,.205,.25,.042,.034,.04,0x877c72);E(0,.135,.19,.13,.045,.065,0x6f6660);E(0,.112,.222,.098,.018,.03,0x9a8e84);E(0,.092,.232,.085,.012,.02,0x2e2826);E(0,.072,.222,.09,.02,.03,0x9a8e84);R(0,.015,.15,.15,.065,.1);
  for(const s of [-1,1]){Q.push(rp_pinta(bolaL(s*.094,.268,.2,.052,.03,.03),0xff5a10));Q.push(rp_pinta(bolaL(s*.094,.268,.214,.036,.021,.024),0xffc23a));Q.push(rp_pinta(bolaL(s*.092,.268,.23,.018,.013,.012),0xfffbe0));}
  for(const [q,m] of [[P,LISO_MAT],[Q,LAVA_MAT]]){const o=new THREE.Mesh(geoLiso('cheru'+(m===LISO_MAT),()=>rp_junta(q)),m);o.castShadow=true;hb.add(o);}}
/* humo que sale de los hombros del Cherufe */
const HUMO_G=new THREE.SphereGeometry(1,10,8);
function humoCherufe(pecho){const L=[];for(const [x,z,h] of [[-.4,-.08,.75],[-.21,-.2,1],[.22,-.2,1.15],[.41,-.08,.75]])for(let i=0;i<4;i++){const m=new THREE.Mesh(HUMO_G,new THREE.MeshBasicMaterial({color:0x8c8684,transparent:true,depthWrite:false}));m.userData.sinBorde=true;pecho.add(m);L.push({m,x,z,h,f:i/4});}
  let t=0;return dt=>{t+=dt;for(const q of L){const u=(t*.32+q.f+q.x)%1,k=u<0?u+1:u;q.m.position.set(q.x+.07*Math.sin(k*7+q.x*9),.42+q.h*.62*k,q.z-.12*k);q.m.scale.setScalar(.035+.085*k);q.m.material.opacity=.8*Math.sin(Math.min(1,k*3)*1.57)*(1-k);}};}

/* Cada bicho: construir() da las piezas; mover(o,x,y,z,e) deja en o el punto movido. e: t tiempo, p paso, a ataque, c caído (0 a 1) */
const PZ=(P,g,c)=>P.push(rp_pinta(g,c));
const curvaKai=s=>{/* s de 0 (cola) a 1 (cabeza): dos vueltas en el suelo y luego se levanta */
  if(s<.55){const q=s/.55,a=q*11.4,R=.95-.36*q;return[Math.sin(a)*R,.17+.3*q*q+.06*Math.sin(q*3),-.15+Math.cos(a)*R];}
  const q=(s-.55)/.45,a=11.4,x0=Math.sin(a)*.59,z0=-.15+Math.cos(a)*.59,k=q*q*(3-2*q);return[x0*(1-k)+.0*q,.5+1.95*q,z0*(1-k)-.35*Math.sin(q*3.14)+.25*k*q];};
const BICHOS={
  caicai:{construir(P){const C=new THREE.CatmullRomCurve3(Array.from({length:34},(_,i)=>vec3(...curvaKai(i/33)))),co=new THREE.Color(),R=s=>s<.12?.03+.13*s/.12:.16+.11*Math.sin(Math.min(1,(s-.12)/.5)*1.57)-.07*paso(.72,1,s),t=vec3(),c=vec3(),l=vec3(),n=vec3(),NU=20,NV=120;
      const marco=s=>{C.getPoint(s,c);C.getTangent(s,t);l.crossVectors(vec3(0,1,0),t);if(l.lengthSq()<.02)l.set(1,0,0);l.normalize();if(s>.62)l.lerp(vec3(1,0,0),paso(.62,.78,s)).normalize();n.crossVectors(t,l).normalize();};
      /* lomo azul, costados verdes con escamas y vientre claro en anillos */
      PZ(P,sup(NU,NV,(u,v,o)=>{marco(1-v);const a=u*6.2832,r=R(1-v);o.copy(c).addScaledVector(l,Math.sin(a)*r).addScaledVector(n,Math.cos(a)*r);}),(p,i)=>{const q=i/6|0,x=q%NU,y=q/NU|0,d=Math.abs(x-9.5)|0;return co.set(d<3?(y%4?0xe6ecd2:0xb9cdb8):d<4?0x8fc7b0:d<6?((x+y)%2?0x5fb294:0x4a9c92):d<8?((x+y)%2?0x3a7fa0:0x326f98):(x+y)%2?0x2b5a92:0x244c80);});
      /* aletas: lenguas de ola que se doblan hacia atrás, con la punta blanca */
      const ola=(b,dir,at,an,h,w)=>{const W=an.clone();PZ(P,sup(4,7,(u,v,o)=>{const k=Math.pow(1-v,.75)*w;o.copy(b).addScaledVector(dir,h*Math.sin(v*1.75)).addScaledVector(at,h*1.05*v*v-(u-.5)*k*2+.0).addScaledVector(W,.03*Math.sin(u*6.28)*(1-v));}),(p,i)=>co.set((i/6|0)<8?0xf2fcf8:(i/6|0)<16?0xa6dccb:(i/6|0)%4<2?0x5cb5a8:0x79c8b4));};
      for(let i=0;i<34;i++){const s=.07+i*.0268;marco(s);ola(c.clone().addScaledVector(n,R(s)*.9),n.clone(),t.clone().negate(),l.clone(),(.15+.1*Math.sin(s*3.1))*(1+.35*(i%2))*(s>.7?1.25:1),.085);}
      /* cola en forma de hoja */
      {marco(.02);const b=C.getPoint(0),d=t.clone().negate(),up=vec3(0,1,0);for(const [k,h] of [[.9,.5],[.35,.62],[-.2,.42]])PZ(P,sup(5,9,(u,v,o)=>{const e=Math.sin(Math.min(1,v*1.02)*3.0)*.12+.02*(1-v);o.copy(b).addScaledVector(d,h*v*Math.cos(k)).addScaledVector(up,h*v*Math.sin(k)*1.1+.06+(u-.5)*e*2).addScaledVector(l,.05*Math.sin(v*5));}),(p,i)=>co.set((i/6|0)<10?0xf2fcf8:(i/6|0)%5===2?0x4a9c92:0x8fd0bd));}
      const H0=C.getPoint(1),q=(x,y,z,a,b,d)=>bolaL(H0.x+x,H0.y+y,H0.z+z,a,b,d),T=(p0,r,col)=>PZ(P,tubo(p0.map(([x,y,z])=>[H0.x+x,H0.y+y,H0.z+z]),r,14),col);
      /* cabeza: frente azul, hocico largo, boca cerrada que sonríe */
      PZ(P,q(0,.11,.08,.245,.2,.29),0x2f6699);PZ(P,q(0,.03,.1,.235,.14,.28),0x5fb294);PZ(P,q(0,.06,.4,.165,.105,.26),0x4f9fae);PZ(P,q(0,.1,.36,.12,.09,.24),0x3a7fa0);PZ(P,q(0,-.035,.32,.17,.07,.29),0xe6ecd2);PZ(P,q(0,.065,.6,.115,.075,.075),0x6fbcc0);
      T([[-.215,.07,.16],[-.19,-.005,.3],[-.145,.0,.48],[-.075,-.005,.625],[0,-.012,.66],[.075,-.005,.625],[.145,.0,.48],[.19,-.005,.3],[.215,.07,.16]],.0105,0x1c3f5c);
      for(const s of [-1,1]){PZ(P,q(s*.175,.17,.25,.07,.07,.055),0x1f3d60);PZ(P,q(s*.188,.17,.268,.056,.058,.046),0xf09a1e);PZ(P,q(s*.2,.172,.292,.036,.04,.026),0xffc84a);PZ(P,q(s*.21,.172,.307,.011,.036,.014),0x140c08);PZ(P,q(s*.2,.19,.318,.01,.01,.008),0xffffff);
        PZ(P,bolaL(0,0,0,.09,.026,.06).rotateZ(-s*.28).translate(H0.x+s*.165,H0.y+.243,H0.z+.25),0x79c8b4);PZ(P,q(s*.05,.115,.655,.024,.018,.016),0x4f9fae);PZ(P,q(s*.053,.114,.667,.013,.01,.01),0x12283c);
        /* oreja: abanico con varillas */
        PZ(P,sup(12,5,(u,v,o)=>{const g=-.75+1.75*u,h=v*(.3+.05*Math.abs(((u*4)%1)-.5)*4*(v>.9?1:0));o.set(H0.x+s*(.19+h*.72*Math.cos(g*.55)),H0.y+.08+h*Math.sin(g)*1.05,H0.z+.02-h*.55);}),(p,i)=>co.set((i/6|0)<12?0xf2fcf8:0x9ad6c2));
        for(let i=0;i<5;i++){const g=-.75+1.75*i/4,h=.34;T([[s*.19,.08,.03],[s*(.19+h*.36*Math.cos(g*.55)),.08+h*.52*Math.sin(g),.03-h*.27],[s*(.19+h*.72*Math.cos(g*.55)),.08+h*1.05*Math.sin(g),.02-h*.55]],.011,0x3a7fa0);}}
      for(let i=0;i<5;i++)ola(vec3(H0.x,H0.y+.27-.02*Math.abs(i-2),H0.z+.22-i*.1),vec3(0,1,0),vec3(0,.05,-1),vec3(1,0,0),.2+.05*i,.09);},
    mover(o,x,y,z,e){const s=Math.max(0,(y-.42)/2.2),k=s*s;o[0]=x+Math.sin(e.t*1.5-s*2.6)*.24*k*(1-e.a)+Math.sin(e.t*2+z*3)*.012;o[1]=y-e.c*1.75*k-e.a*.55*k+Math.sin(e.t*1.5)*.03*s;o[2]=z+Math.cos(e.t*1.1-s*2)*.07*k+e.a*1.15*k+e.c*1.1*k+(e.p?Math.sin(e.t*5-s*4)*.06*k:0);}},
  cuero:{construir(P){const co=new THREE.Color(),borde=a=>{/* cuero estirado: cuello arriba, cuatro patas y cola */const g=(c,w,h)=>{let d=Math.atan2(Math.sin(a-c),Math.cos(a-c));return h*Math.exp(-d*d/w);};return .78+.05*Math.cos(2*a)+g(0,.035,.24)+g(.8,.022,.5)+g(-.8,.022,.5)+g(2.35,.022,.5)+g(-2.35,.022,.5)+g(3.1416,.006,.22);};
      const pt=(a,r,z,o)=>o.set(Math.sin(a)*borde(a)*r*.98,1.22+Math.cos(a)*borde(a)*r*1.1,z+.1*r*r),mancha=(x,y)=>Math.sin(x*4.1+1.3)*Math.cos(y*3.7-.6)+.6*Math.sin(x*7.3+y*5.1)+.25*Math.sin(x*13-y*11)>.42;
      /* cuerpo carnoso: más grueso al centro */
      for(const c of [1,-1])PZ(P,sup(80,14,(u,v,o)=>pt(c*u*6.2832,v,c*(c>0?.13:.05)*Math.pow(1-v*v*.98,.7),o)),(p,i)=>{const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,r=Math.hypot(x,y-1.22)/borde(Math.atan2(x,y-1.22));return co.set(c<0?(r>.9?0xb88a68:0xd8b090):r>.94?0x5a3420:mancha(x,y)?0xf4e8d2:Math.sin(x*9+y*4)*Math.cos(y*8)>.55?0x7a4526:0x9a5f36);});
      /* garras curvas en todo el borde, cada una con su base */
      const q=vec3(),q2=vec3(),N=36;for(let i=0;i<N;i++){const a=(i+.5)/N*6.2832;pt(a-.02,1,0,q2);pt(a+.02,1,0,q);const d=vec3(-(q.y-q2.y),q.x-q2.x,0).normalize();pt(a,1,0,q);if(d.x*q.x+d.y*(q.y-1.22)<0)d.negate();const h=.15+.05*(i%3===0),cu=(i%2?1:-1)*.0+Math.sign(q.x||1)*.06,L=vec3(-d.y,d.x,0);
        PZ(P,bolaL(q.x,q.y,q.z,.047,.047,.04),0x6a3e26);PZ(P,sup(7,6,(u,v,o)=>{const g=u*6.2832,k=.036*(1-v*.94);o.copy(q).addScaledVector(d,h*v).addScaledVector(L,-cu*v*v+Math.cos(g)*k);o.z+=Math.sin(g)*k+.05*v*v;}),(p,i)=>co.set((i/6|0)<14?0xf4e8cc:0xc4a87e));}
      /* dos ojos rojos con tallo */
      for(const [x,y,dx,dy] of [[-.3,1.66,-.13,.1],[.2,1.72,.07,.15]]){const T=[[x,y,.08],[x+dx*.35,y+dy*.3,.17],[x+dx,y+dy,.27]];PZ(P,new THREE.TorusGeometry(.062,.024,7,18).translate(x,y,.1),0x8e3a34);PZ(P,tubo(T,.043,12),0xb8443e);const [a,b,c]=T[2];PZ(P,bolaL(a,b,c,.092,.092,.09),0xe2574e);PZ(P,bolaL(a,b,c+.03,.074,.074,.07),0xf49a8c);PZ(P,bolaL(a,b,c+.078,.043,.045,.03),0xa81e22);PZ(P,bolaL(a,b,c+.1,.022,.026,.014),0x160808);PZ(P,bolaL(a+.022,b+.026,c+.1,.012,.012,.008),0xffffff);}
      /* boca al centro, con labios y dientes */
      const bo=(g,k)=>[.02+Math.cos(g)*.225*k,1.24+Math.sin(g)*(.115+.03*Math.cos(g*2))*k],lab=[];for(let i=0;i<20;i++){const [x,y]=bo(i/20*6.2832,1);lab.push([x,y,.145]);}PZ(P,tubo(lab,.031,40,true),0xc87a6c);PZ(P,bolaL(.02,1.24,.125,.215,.115,.026),0x35141a);PZ(P,bolaL(.02,1.19,.145,.11,.04,.018),0xc65a62);
      for(let i=0;i<7;i++)for(const s of [1,-1]){if(s<0&&i%6===0)continue;const x=-.14+i*.047,y=1.24+s*.1*Math.sqrt(Math.max(.1,1-(x/.22)**2)),c=i===1||i===5;PZ(P,(c?new THREE.ConeGeometry(.021,.085,6):new THREE.BoxGeometry(.035,.045,.02)).rotateZ(s>0&&c?Math.PI:0).translate(x+.02,y-s*(c?.035:.02),.163),0xf4e4b8);}},
    mover(o,x,y,z,e){const Y=y-1.22,r=Math.hypot(x,Y),w=Math.sin(e.t*2.4-r*3.2+x)*.075*r+Math.sin(e.t*1.7+Y*2.5)*.05,g=e.a*1.25,X=g>.01?Math.sin(x*g)/g:x,zz=g>.01?(1-Math.cos(x*g))/g:0;let yy=1.22+Y*(1-.12*e.a),z2=z+w+zz+e.a*.35*(1+.5*Y);if(e.c>0){const t=e.c*1.35;z2+=(yy-.1)*Math.sin(t)*1;yy=.1+(yy-.1)*Math.cos(t);}o[0]=X;o[1]=yy+.1+.05*Math.sin(e.t*1.8)*(1-e.c);o[2]=z2+(e.p?.18*(Y+.9)*.5:0);}},
  calchona:{construir(P){const co=new THREE.Color(),LA=[0x3a322f,0x463c37,0x2e2829,0x524640,0x343340];let k=0;
      PZ(P,bolaL(0,1.05,-.1,.47,.45,.74),0x2e2829);PZ(P,bolaL(0,1.17,.42,.34,.38,.36),0x2e2829);
      /* lana: mechones ondulados que caen por filas, de abajo hacia arriba para que se monten */
      const mechon=(b,n,l,w,j)=>{const ab=vec3(0,-1,0).addScaledVector(n,n.y).normalize(),L=vec3().crossVectors(ab,n).normalize();if(L.lengthSq()<.5)L.set(0,0,1);PZ(P,sup(4,6,(u,v,o)=>{const e=w*Math.pow(Math.sin(Math.min(1,.18+v*.82)*3.0),.8),x=u*2-1;o.copy(b).addScaledVector(ab,l*(v-.15)).addScaledVector(n,.03+.05*Math.sin(v*2.8)*(1-x*x*.8)+.035*v*v).addScaledVector(L,x*e+.03*Math.sin(v*6+j*2));}),LA[k++%5]);};
      const EL=(c,R,F,C,l,w,cond)=>{for(let f=0;f<F;f++){const ph=1.25-f/(F-1)*2.15;const nn=Math.max(5,Math.round(C*Math.cos(ph)));for(let i=0;i<nn;i++){const a=(i+(f%2)*.5)/nn*6.2832,n=vec3(Math.sin(a)*Math.cos(ph),Math.sin(ph),Math.cos(a)*Math.cos(ph));if(cond&&!cond(n))continue;const b=vec3(c[0]+n.x*R[0],c[1]+n.y*R[1],c[2]+n.z*R[2]);n.set(n.x/R[0],n.y/R[1],n.z/R[2]).normalize();mechon(b,n,l*(.85+.35*azarM(i*3+f*17)),w,i+f);}}};
      EL([0,1.06,-.12],[.46,.44,.76],8,20,.27,.085);EL([0,1.2,.44],[.34,.4,.36],6,13,.27,.075,n=>n.z>-.3);
      /* patas y pezuñas partidas */
      for(const [x,z] of [[-.23,.4],[.23,.4],[-.23,-.58],[.23,-.58]]){PZ(P,new THREE.CylinderGeometry(.085,.058,.66,9).translate(x,.45,z),0x353031);PZ(P,bolaL(x,.36,z+.01,.072,.07,.072),0x413a39);PZ(P,bolaL(x,.14,z,.075,.05,.075),0x2e2829);for(const s of [-1,1])PZ(P,bolaL(x+s*.035,.045,z+.03,.036,.05,.075),0x8a7862);}
      /* cola lanuda */
      PZ(P,bolaL(0,0,0,.075,.23,.085).rotateX(.35).translate(0,1.05,-.98),0x2e2829);for(let i=0;i<9;i++){const a=i/9*6.2832;mechon(vec3(Math.sin(a)*.05,1.2-(i%3)*.13,-.95-(i%3)*.05+Math.cos(a)*.05),vec3(Math.sin(a),.1,Math.cos(a)-.4).normalize(),.26,.07,i);}
      /* cabeza: cara larga con hocico gris, casi humana y triste */
      const X=bolaL;PZ(P,X(0,1.43,.74,.2,.22,.2),0x3a3333);PZ(P,X(0,1.32,.88,.145,.19,.16),0x413939);PZ(P,X(0,1.38,.935,.075,.17,.1),0x5e5654);PZ(P,X(0,1.19,.955,.115,.095,.115),0x7a706c);PZ(P,X(0,1.13,.95,.085,.05,.095),0x8a7f7a);PZ(P,X(0,1.225,1.045,.062,.04,.04),0x5a4f4e);
      PZ(P,tubo([[-.075,1.15,1.035],[-.03,1.137,1.062],[0,1.15,1.07],[.03,1.137,1.062],[.075,1.15,1.035]],.0065,12),0x241c1c);
      for(const s of [-1,1]){PZ(P,X(0,0,0,.021,.011,.01).rotateZ(s*.6).translate(s*.031,1.226,1.08),0x140e0e);
        PZ(P,X(s*.122,1.425,.885,.062,.05,.045),0x1c1616);PZ(P,X(s*.128,1.422,.905,.047,.038,.036),0xf2b81c);PZ(P,X(s*.13,1.42,.925,.032,.028,.022),0xffdc4a);PZ(P,X(s*.13,1.424,.94,.019,.011,.012),0x120c08);PZ(P,X(s*.118,1.435,.944,.007,.007,.005),0xffffff);
        /* párpado y ceja caídos hacia afuera: mirada triste */
        PZ(P,X(0,0,0,.072,.02,.045).rotateZ(-s*.32).translate(s*.128,1.466,.9),0x413939);PZ(P,X(0,0,0,.058,.011,.02).rotateZ(-s*.5).translate(s*.115,1.51,.9),0x1a1415);PZ(P,X(0,0,0,.05,.01,.02).rotateZ(-s*.25).translate(s*.125,1.38,.905),0x8a6460);
        /* orejas largas hacia los lados, rosadas por dentro */
        PZ(P,X(0,0,0,.175,.062,.035).rotateZ(-s*.06).translate(s*.33,1.47,.72),0x3a3333);PZ(P,X(0,0,0,.135,.04,.022).rotateZ(-s*.06).translate(s*.34,1.465,.745),0xa87a72);
        /* cuernos curvos con anillos */
        const cu=new THREE.CatmullRomCurve3([[.1,1.58,.68],[.17,1.72,.66],[.29,1.76,.67],[.38,1.68,.7],[.39,1.58,.73]].map(q=>vec3(s*q[0],q[1],q[2]))),t=vec3(),c=vec3(),l=vec3(),n=vec3();PZ(P,sup(9,20,(u,v,o)=>{const w=1-v;cu.getPoint(w,c);cu.getTangent(w,t);l.set(0,0,1).cross(t).normalize();n.crossVectors(t,l).normalize();const g=u*6.2832,q=.062*(1-w*.86)*(1+.05*(Math.round(w*20)%2));o.copy(c).addScaledVector(l,Math.cos(g)*q).addScaledVector(n,Math.sin(g)*q);}),(p,i)=>co.set((i/54|0)%2?0xb8925e:0xd2ae78));}
      /* copete y melena de rizos alrededor de la cara */
      for(let i=0;i<15;i++){const a=(i/14-.5)*4.6,b=vec3(Math.sin(a)*.18,1.6+.06*Math.cos(a)-.012*Math.abs(a)*4,.72+Math.cos(a)*.1);mechon(b,vec3(Math.sin(a)*.8,.25,Math.cos(a)*.9).normalize(),Math.abs(a)<.9?.16:.3,.055,i);}
      for(let i=0;i<9;i++){const a=i/9*6.2832;mechon(vec3(Math.sin(a)*.09,1.66,.68+Math.cos(a)*.09),vec3(Math.sin(a)*.7,.8,Math.cos(a)*.7).normalize(),.17,.055,i);}},
    mover(o,x,y,z,e){let X=x,Y=y,Z=z;if(y<.62){const f=paso(.66,.5,y),s=(x>0?1:-1)*(z>0?1:-1),g=e.p*Math.sin(e.t*9)*s*.5*f;Z+=(.72-y)*Math.sin(g);Y+=(.72-y)*(1-Math.cos(g));}
      const h=paso(.42,.66,z)*paso(.8,1.05,y);Y+=h*(.03*Math.sin(e.t*1.6)-.2*e.a)+.02*Math.sin(e.t*2+z*2)*paso(.6,.9,y)+e.p*.04*Math.abs(Math.sin(e.t*9));Z+=h*.3*e.a+.22*e.a*paso(.5,.9,y);if(e.c>0){Y=Math.max(.04,Y-e.c*.62*paso(.0,.9,y)-e.c*.2*h);if(y<.62){Z+=e.c*.25*(.62-y)*(z>0?1:-1);X+=e.c*.3*(.62-y)*Math.sign(x);}}o[0]=X;o[1]=Y;o[2]=Z;}}};
function armarMito(root,def,ch){let sk;root.traverse(o=>{if(o.isSkinnedMesh){sk??=o;o.visible=false;}});ch.mito={tick(){}};
  if(def.mito==='cherufe'){const D=r=>({cuerpo:{edad:'adulto',ancho:1.16},ropa:[[r,{}]],cara:{piel:0}}),pa=sk.parent;cuerpoLiso(root,D('lava'));const lava=pa.children[pa.children.length-1];lava.material=LAVA_MAT;cuerpoLiso(root,D('roca'));lava.visible=true;cabezaCherufe(root.getObjectByName('head'));const humo=humoCherufe(root.getObjectByName('chest'));ch.mito.tick=humo;humo(0);return;}
  const B=BICHOS[def.mito],base=geoLiso('mito'+def.mito,()=>{const P=[],c0=CAL;CAL=.45;try{B.construir(P);}finally{CAL=c0;}const g=rp_junta(P),a=g.attributes.position.array,M=new Map(),pu=[],de=new Uint16Array(a.length/3);/* puntos sin repetir: se mueve cada uno una sola vez */for(let i=0;i<de.length;i++){const k=[a[i*3],a[i*3+1],a[i*3+2]].map(v=>Math.round(v*2e3)).join();let n=M.get(k);if(n===undefined){M.set(k,n=pu.length/3);pu.push(a[i*3],a[i*3+1],a[i*3+2]);}de[i]=n;}g.userData={pu:new Float32Array(pu),de};return g;}),g=base.clone(),{pu:b,de}=base.userData,q=new Float32Array(b.length),p=g.attributes.position,m=new THREE.Mesh(g,LISO_MAT),e={t:rnd()*9,p:0,a:0,c:0},o=[0,0,0];
  p.setUsage(THREE.DynamicDrawUsage);m.castShadow=true;m.frustumCulled=false;m.name='mito';root.add(m);let ult='',ta=9;
  ch.mito={e,tick(dt){const n=ch.curName||'',va=(k,v,r)=>{e[k]+=(v-e[k])*Math.min(1,dt*r);};e.t+=dt;if(n!==ult){ult=n;if(/Attack|Throw|Spell/.test(n))ta=0;}else if(ch.lock<=0&&ta>1)ta=9;
    ta+=dt;va('p',/Walk|Run/.test(n)?1:0,8);va('a',ta<.45?1:0,ta<.45?11:6);va('c',/Sit|Death|Lie/.test(n)?1:0,4);
    const a=p.array;for(let i=0;i<b.length;i+=3){B.mover(o,b[i],b[i+1],b[i+2],e);q[i]=o[0];q[i+1]=o[1];q[i+2]=o[2];}for(let i=0,j=0;i<de.length;i++){const k=de[i]*3;a[j++]=q[k];a[j++]=q[k+1];a[j++]=q[k+2];}p.needsUpdate=true;}};ch.mito.tick(0);}
/* h: alto parecido al que tenían en el juego, porque tintBoss no los agranda */
const MITOS={Alborotador:{model:'Vecino',mito:'calchona',noCape:true,h:2.9},Cuatrero:{model:'Vecino',mito:'cuero',noCape:true,h:2.7},Hondero:{model:'Vecino',mito:'caicai',noCape:true,h:2.7},'Dragón':{model:'Vecino',mito:'cherufe',noCape:true,h:3.6}};

/* ---------- Todos los demás: rivales, compañeros y vecinos ---------- */
/* se arma al usarla, porque ESC se define más adelante */
let LISOS_;const lisos=()=>LISOS_??=(()=>{const R=ESC.realistas,A=ESC.patriotas,AM=0xf0c04a,T=[0xf0c09c,0xe4ae84,0xd69a6c,0xc48458],MO=0xcf9264,cr=(p,...a)=>caraL(T[p],0x4a2a16,...a),mp=(...a)=>caraL(MO,0x3c2214,...a);
  /* Uniformes según las láminas de «4 siglos de Uniformes en Chile» (A. y A. Márquez, 1977): los dragones de la Frontera, azul vivo con cuello, vueltas y forro rojos y calzón azul; los Granaderos de Chile, azul oscuro con rojo y calzón blanco */
  const DRA=0x2c55b4,GRA=0x22315e,LAC=0xc0392f,PLATA=0xcdd5de;
  const drag=(o,x={})=>soldadoL({weapon:'sword',h:1.84,...o},{c:DRA,vivos:LAC,solapa:DRA,forro:LAC,pant:0x274a9c,cinto:0x2a2426,cara:cr(1,3,0,1,0,2,0,'barba'),pelo:{estilo:'corto',color:0x2a2020},gorro:bicornioL(R,0xd22c34),...x});
  /* Tomás de Figueroa según su retrato: casaca azul noche, chupa y vueltas rojas, charreteras de plata, pelo empolvado y sin barba */
  const figueroa=(o,x={})=>drag({h:1.9,shield:'Round_Shield',cal:.8,...o},{c:0x232c48,solapa:LAC,pant:0xefe8d8,oro:PLATA,hombreras:1,corbata:0xfaf6ee,ancho:1.14,cara:caraL(T[0],0x4a3524,3,1,0,3,2),pelo:{estilo:'cola',color:0xdcd8d2,cinta:0x2a2426},faja:{c:0x5a6070,c2:PLATA},...x});
  const L={
    'Dragón':drag({}),figueroa:figueroa({}),
    ruiz:drag({weapon:'halberd',h:1.86,cal:.8},{cara:cr(2,1,0,1,2,1,0,'barba'),pelo:{estilo:'corto',color:0x5a3620},ancho:1.16,gorro:bicornioL(R,AM),faja:{c:LAC,c2:AM}}),
    boss_patriotas:figueroa({h:3.1,cal:1}),boss_mapuche:drag({h:3.1,cal:1,shield:'Badge_Shield'},{ancho:1.14,hombreras:1,cara:caraL(T[1],0x3c2a20,3,3,4,3,2,0,'barba'),gorro:bicornioL(R,AM),faja:{c:LAC,c2:AM}}),
    boss_realistas:soldadoL({h:3.1,cal:1,weapon:'halberd'},{c:GRA,vivos:LAC,solapa:LAC,forro:LAC,ancho:1.14,cara:cr(1,3,3,4,0,2,0,'barba'),pelo:{estilo:'corto',color:0x3a2a22},gorro:bicornioL(A,0xf6f2ea),hombreras:1}),
    carrera:HISTORICOS.carrera,rodriguez:HISTORICOS.rodriguez,javiera:HISTORICOS.javiera,
    josefa:damaL({h:1.66,cal:.8},{c:0x7a3f9a,cara:cr(0,1,0,3,4,0,4),pelo:0x7a6a62,edad:'viejo',cinta:0x7a3f9a,mas:[['manton',{c:0x33283a}]]}),
    /* bandidos: ponchos oscuros, pañuelo o bonete, y barba */
    Alborotador:vecinoL({h:1.78,weapon:'stick'},{c:0x7a6a4a,c2:0x4a3c2a,poncho:0xa89468,cara:cr(2,3,2,4,2,2,0,'barba'),pelo:0x33261e,gorro:{gorro:'panuelo',c:0x6a7a3a,c2:0x3a4422},pant:0x4a4038}),
    Salteador:vecinoL({h:1.78,weapon:'stick'},{c:0x4a4650,c2:0x8a2a30,poncho:0x6a6670,cara:cr(1,4,3,4,3,2,3,'chiva'),pelo:0x241e20,gorro:{gorro:'panuelo',c:0x3a363e,c2:0x8a2a30},pant:0x3a343a,bota:1}),
    Cuatrero:vecinoL({h:1.78,weapon:'stick'},{c:0x5e4630,c2:0xc89a5a,chaleco:1,camisa:0xcbb894,cara:cr(2,1,3,1,1,2,0,'barba'),pelo:0x5a3a24,gorro:{gorro:'bonete',c:0x6a4a30,c2:0xb08a5a},faja:0x3a2a20,panuelo:0x9a3a2a}),
    Hondero:vecinoL({h:1.72},{c:0xb58a2e,c2:0x6a4a1c,camisa:0xd8c49a,ancho:.96,edad:'joven',cara:cr(3,2,3,4,1,2,1),pelo:0x2a2020,gorro:{gorro:'panuelo',c:0xc9962e,c2:0x6a4a1c},faja:0x6a4a1c}),
    Contrabandista:vecinoL({h:1.78,weapon:'stick'},{c:0x2a4a5a,c2:0xc8d0d4,camisa:0xb8c4c8,cara:cr(1,2,3,4,3,2,2,'barba'),pelo:0x2a2628,gorro:{gorro:'panuelo',c:0x2a5a70,c2:0x1a3444},faja:0x8a2430,pant:0x34343e,bota:1}),
    jefe:vecinoL({h:2,weapon:'stick',cal:.8},{c:0x6a2028,c2:0x2a2226,poncho:0x3a2e32,ancho:1.2,cara:cr(2,3,3,4,2,2,3,'barba'),pelo:0x241e20,gorro:{gorro:'panuelo',c:0x8a2430,c2:0x2a2226},pant:0x2e2a30,bota:1}),
    weychafe:mapucheL({h:1.86,weapon:'lance',cal:.8},{c:0x2a4a8a,edad:'joven',cara:mp(3,0,4,2,0)}),
    toki:mapucheL({h:1.95,weapon:'lance',cal:.8},{c:0xa82a30,c2:0x2c2830,faja:0x2c2830,ancho:1.16,cara:mp(3,3,4,3,2)}),
    lawentuchefe:mapuchitaL({h:1.66,weapon:'stick',cal:.8},{c:0x3f8a4a,cara:mp(1,0,3,2,1),canasto:1})};
  /* vecinos, por el id que tienen en NPCS */
  const N={
    carretero5:vecinoL({h:1.8},{c:0x6a7a3a,cara:cr(2,1,0,1,2,2,0,'barba'),pelo:0x3a2a20,poncho:0xe8d8a8}),carretero6:vecinoL({h:1.8},{c:0x8a5a3a,cara:cr(1,2,0,1,1,1),pelo:0x5a3a24,poncho:0xf0dcb0}),
    rosario:vecinaL({h:1.68,cal:.8},{c:0xc8582c,c2:0xf4d27a,cara:cr(2,1,1,0,2,1,4),pelo:0x33241c,estilo:'trenzas',cinta:0xf4d27a,panuelo:0x2f6a8a}),
    herrero_t:vecinoL({h:1.84},{c:0x5a4a44,ancho:1.18,delantal:0x6e4a30,cara:cr(2,3,2,1,2,2,0,'barba'),pelo:0x2a2020,chaleco:0}),
    lavandera_t:vecinaL({h:1.62},{c:0x4a86a8,cara:cr(3,2,1,0,1,1),pelo:0x2a2020,delantal:0xf0e8d8}),
    vigia_t:soldadoL({h:1.84,weapon:'halberd'},{c:0x2b4690,vivos:0xcf3036,solapa:0xcf3036,edad:'joven',cara:cr(1,2,0,1,0,1),pelo:{estilo:'corto',color:0x3a2a22},gorro:bicornioL(A,0x4a86ea)}),
    balsero:vecinoL({h:1.8},{c:0x2f5a7a,camisa:0xe0d4b8,cara:cr(3,1,3,1,2,2,0,'barba'),edad:'viejo',pelo:0xb8b0a8,faja:0xb8323e,gorro:{gorro:'panuelo',c:0xb8323e,c2:0xf0dcb0}}),
    armero_t:vecinaL({h:1.72},{c:0x7a3a3a,cara:cr(1,2,2,0,2,1),pelo:0x5a3a24,delantal:0x6e4a30}),
    nino_t:vecinaL({h:1.3},{c:0xe0a030,edad:'nino',cara:cr(2,1,1,0,1,5,4),pelo:0x33241c,estilo:'trenzas',cinta:0xe04a3a}),
    alcalde:senorL({},{c:0x33305a,vivos:0xb8323e,edad:'viejo',ancho:1.14,cara:cr(0,1,0,1,3,1,0,'patillas'),pelo:0xd8d2ca,mas:[['banda',{c:0xb8323e,c2:0xf0c95a}]]}),
    ramon:senorL({},{c:0x9a5530,vivos:0xe8c47a,ancho:1.18,cara:cr(1,1,4,1,2,1,4),pelo:0x5a3a24}),
    tomas:senorL({h:1.76},{c:0x46507e,vivos:0xc8d0e0,ancho:.94,cara:cr(0,2,5,2,3,0,0,'chiva'),pelo:0x8a8078,estilo:'corto'}),
    oidor:fichaL({},{cuerpo:{edad:'viejo',ancho:1.06,mujer:0},cara:cr(0,2,3,3,3,2),pelo:{estilo:'melena',color:0xe8e2d8},ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:0xfaf5ea,c2:0xffffff,manga:'larga',escote:0}],['calzado',{c:NEGL,c2:0x201c22}],['vestido',{c:0x2a2834,borde:0xb8323e,manga:'larga',talle:.95,escote:1.46,vuelo:.7}]]}),
    pedro:senorL({},{c:0x6e2e50,vivos:0xe6b548,edad:'viejo',ancho:1.12,cara:cr(0,3,0,1,3,0,0,'barba'),pelo:0xb8b0a8}),
    nina:vecinaL({h:1.3},{c:0xd8607e,edad:'nino',cara:cr(0,1,1,0,1,5,4),pelo:0x7a4a2c,estilo:'trenzas',cinta:0xd8607e}),
    centinela:drag({}),centinela2:drag({},{cara:cr(2,1,0,1,2,0,0,'barba'),pelo:{estilo:'corto',color:0x5a3620}}),
    artillero:soldadoL({h:1.84},{c:0x2a3f7c,vivos:LAC,solapa:0x2a3f7c,forro:LAC,pant:0x26386e,cara:cr(2,2,0,1,0,1),pelo:{estilo:'corto',color:0x3a2a22},gorro:bicornioL(R,AM),ancho:1.02}),
    capitan:soldadoL({h:1.86},{c:0x24405e,vivos:0xf0ead8,solapa:0x24405e,edad:'viejo',cara:caraL(T[1],0x4a6a7a,3,0,1,3,0),pelo:{estilo:'corto',color:0xc8c2ba},gorro:bicornioL(R,0xf6f2ea),hombreras:1,faja:{c:0xf0ead8,c2:0xe6b548}}),
    maestro:soldadoL({h:1.86,weapon:'sword'},{c:0x565a6a,vivos:0xc8a050,solapa:0x565a6a,edad:'viejo',cara:cr(1,3,0,1,2,2,3,'barba'),pelo:{estilo:'corto',color:0xc0bab2},pant:0x4a4450}),
    aguatero:vecinoL({h:1.76},{c:0x3f86a8,cara:cr(2,1,4,0,2,1),pelo:0x33261e,faja:0xc8953a}),
    vendedora:vecinaL({h:1.64},{c:0xdc8a34,cara:cr(2,1,4,0,2,1),pelo:0x33241e,delantal:0xfaf5ea,gorro:{gorro:'panuelo',c:0xdc8a34,c2:0xb8603a}}),
    lavandera:vecinaL({h:1.64},{c:0x4a7aa8,cara:cr(3,0,0,0,2,1),pelo:0x2a2020,estilo:'trenza',delantal:0xd8e4ec,cinta:0x4a7aa8}),
    fraile:fichaL({h:1.76},{cuerpo:{edad:'viejo',ancho:1.14,mujer:0},cara:cr(0,1,4,2,2,1,4),pelo:{estilo:'calvo',color:0x9a9088},ropa:[['piel',{brazo:1,pierna:0}],['calzado',{c:CUL,c2:0x8c5a38,tipo:'ojota'}],['vestido',{c:0x7a6248,borde:0x5a4632,manga:'larga',talle:.93,escote:1.5,vuelo:.62}],['cordon',{c:0xf0e6d0}]]}),
    arriero:vecinoL({},{c:0xb0482e,c2:0x5a2a1e,poncho:0xe8c890,cara:cr(2,3,0,1,2,1,0,'bigote'),pelo:0x2a2020,gorro:{gorro:'bonete',c:0x8a3626,c2:0xe8c890}}),
    tipografo:vecinoL({},{c:0x34466e,c2:0xc8d0e0,cara:caraL(T[0],0x3f7fc0,2,0,0,3,1,1,'patillas'),pelo:0xb8783a,delantal:0x5a4a3e,estilo:'lado'}),
    pescadora:vecinaL({h:1.64},{manton:0x8a4a38,c:0x2a8a96,cara:cr(3,3,4,0,0,1),pelo:0x2a2020,estilo:'trenza',cinta:0xe0a030,panuelo:0xe0a030}),
    nino_puerto:vecinoL({h:1.3},{c:0xe0a030,edad:'nino',ancho:.96,cara:cr(1,1,1,0,1,5,1),pelo:0x6a4228,estilo:'lado',pant:0x4a6a8a}),
    armero2:vecinaL({h:1.76},{c:0x2f5478,cara:cr(1,3,0,4,0,1),pelo:0x7a3a22,estilo:'cola',delantal:0x7a5436,ancho:1.1,cinta:0x2f5478}),
    armero:vecinoL({h:1.86},{c:0x5a4636,delantal:0x7a5436,chaleco:0,ancho:1.2,cara:cr(2,3,0,1,2,0,0,'barba'),pelo:0x2e2422,camisa:0xd8c8a8}),
    pregonero:vecinoL({h:1.76},{c:0xc88a2e,c2:0x7a2a2a,cara:cr(0,2,1,3,4,5),pelo:0x4a3020,faja:0x7a2a2a,estilo:'lado'}),
    lonko:mapucheL({h:1.87},{c:0x26232c,edad:'viejo',cara:mp(3,0,1,3,2),pelo:0x8a8486,plata:1,man:1.15}),
    machi:mapuchitaL({h:1.68},{c:0x3a4a9a,edad:'viejo',cara:mp(1,0,0,2,0),pelo:0x9a9496}),
    tejedora:mapuchitaL({h:1.64},{c:0xb0343c,cara:mp(2,4,3,0,1)}),
    rayen:mapuchitaL({h:1.3},{c:0x8a4aa8,edad:'nino',cara:mp(1,1,0,1,5,4),plata:0}),
    kuku:mapuchitaL({h:1.58},{c:0x8a3f5e,edad:'viejo',cara:mp(1,4,2,2,1),pelo:0xd8d4d0,ancho:1.12}),
    palife:mapucheL({h:1.8,weapon:'stick'},{c:0xd0902c,edad:'joven',cara:mp(1,0,1,2,5),man:.85}),
    rutrafe:mapucheL({h:1.82},{c:0xb0602c,ancho:1.16,cara:mp(3,0,1,2,0),plata:1,dibujo:'liso'}),
    kimche:mapucheL({h:1.76},{c:0x6a4a9a,edad:'viejo',cara:mp(2,5,2,3,1),pelo:0xd0ccc8}),
    mapuche:mapucheL({h:1.8},{c:0x2f8a68,edad:'joven',cara:mp(2,4,0,2,1)})};
  N.werken2=N.mapuche;const car=(c,b,p)=>vecinoL({},{c,c2:0xe8dcc0,poncho:1,cara:cr(b,b?3:1,0,1,2,1,0,b?'barba':'bigote'),pelo:p,gorro:{gorro:'bonete',c:tono(c,-.3),c2:0xe8dcc0}});
  N.carretero=N.carretero2=car(0x9a7436,1,0x4a3020);N.carretero3=N.carretero4=car(0x5a7a3a,0,0x7a6a5e);
  /* paseantes de Santiago y del lof */
  const S=[vecinaL({},{manton:0x5a4438,c:0xa87a3a,cara:cr(1,0,0,0,0,1),pelo:0x4a3020}),vecinoL({},{c:0x5a7088,cara:cr(0,3,0,0,0,0,0,'bigote'),pelo:0x5a3a24,faja:0x8a2430}),damaL({},{c:0xa83e4a,borde:0xf6e6c8,cara:cr(0,2,1,3,1,4),pelo:0x33241e,cinta:0xa83e4a,mas:[['manton',{c:0x2c2630}]]}),vecinoL({},{c:0x3f6a48,c2:0xe8dcc0,poncho:1,cara:cr(2,1,4,0,2,1),pelo:0x2a2020}),
    senorL({},{c:0x6a5a44,vivos:0xe8dcc0,cara:cr(0,2,0,3,3,0,0,'patillas'),pelo:0x3a2a22}),damaL({},{c:0x3f5a9a,borde:0xf0e6d0,cara:cr(1,1,0,3,0,1),pelo:0x5a3524,cinta:0xf0e6d0}),vecinaL({},{c:0xb8527a,cara:cr(2,1,4,0,2,1),pelo:0x2a2020,estilo:'trenza',delantal:0xfaf5ea}),vecinoL({},{c:0x7a5236,cara:cr(3,3,0,1,2,2),pelo:0x241e20,delantal:0xc8b48a})];
  const W=[mapuchitaL({},{c:0x3f5ab0,cara:mp(1,0,0,1,1)}),mapuchitaL({},{c:0xa82a4a,edad:'viejo',cara:mp(2,0,0,2,0),pelo:0x8a8486}),mapucheL({weapon:'stick'},{c:0xb0343c,edad:'joven',cara:mp(4,0,1,2,1),man:.85}),mapucheL({weapon:'stick'},{c:0x3a6a9a,edad:'joven',cara:mp(1,4,0,2,5),man:.85}),mapucheL({},{c:0x4a3a3a,c2:0xe0a030,cara:mp(3,0,1,2,0)}),mapuchitaL({},{c:0x6a4a8a,cara:mp(1,1,0,0,1),plata:0})];
  for(const l of [...S,...W])l.h=(l.liso.cuerpo.mujer?1.62:1.74)+(l.liso.cara.r%3)*.03;
  return{L,N,S,W};})();
/* Todos los vecinos, soldados, rivales y mitos pasan al estilo liso. Se llama una vez, al cargar el juego. */
function usarLisos(){const LISOS=lisos();const poner=(o,n)=>{for(const k in o)delete o[k];Object.assign(o,n);};
  for(const k in LISOS.L)poner(LOOK[k]??(LOOK[k]={}),LISOS.L[k]);for(const n of NPCS){const k=LISOS.N[n.id]||LISOS.N[n.id.replace(/_t$/,"")];if(k)n.look=k;}
  WALK_LOOKS.splice(0,WALK_LOOKS.length,...LISOS.S);WALKERS.filter(p=>p[2]).forEach((p,i)=>{p[2]=LISOS.W[i%LISOS.W.length];});
  for(const k in MITOS)LOOK['mito_'+k]=MITOS[k];}
/* ===== Patria Vieja: c11_iniciales.js ===== */
/* =========================================================
   PERSONAJES INICIALES: peinados y ropa de partida según los dibujos que mandó quien dirige el juego
   (joven campesino, joven campesina y joven mapuche). Los usa c9_elegibles.js.
   ========================================================= */
/* pelo corto y desordenado: mechones en punta que suben y se van hacia un lado */
PELOS_LISOS.mechones=(P,o)=>{const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,(a,v)=>.012+.026*clamp((v-.15)/.4,0,1),o.bajo);if(o.bajo)return;
  const pico=(a,f,l,alto,w,t,g=.3)=>{const b=pt(a,f,.012),m=pt(a+g*.35,f+l*.45,.05+.03*alto),n=pt(a+g*.8,f+l*.85,.075+.05*alto),e=n.clone().add(vec3(Math.sign(g)*.012,.05*alto,.012*Math.cos(a)));mecha(P,[b,m,n,e],w,.5,t);};
  /* copete, de adelante hacia atrás */
  [[-.92,.0,.5,.75],[-.62,.0,.58,1.15],[-.34,.0,.55,.9],[-.06,.0,.6,1.1],[.2,.0,.52,.8],[.46,.0,.5,.7],[.72,.02,.42,.55]].forEach(([a,f,l,h],i)=>pico(a,f,l,h,.066,[1.6,.8,1.1][i%3],.42));
  [[-1,.34],[-.55,.38],[-.1,.36],[.35,.38],[.85,.34],[1.35,.36],[-1.45,.36],[1.95,.4],[-1.95,.4],[2.6,.4],[-2.6,.4],[3.14,.42]].forEach(([a,f],i)=>pico(a,f,.36,.55+.35*((i*7)%5)/4,.066,[.82,1.5,1.1][i%3],Math.abs(a)>2?.15:.4));
  [[-.5,.66],[.1,.66],[.7,.66],[1.8,.68],[-1.6,.68],[3,.68]].forEach(([a,f],i)=>pico(a,f,.24,.5,.062,[1.5,.85][i%2],.5));
  /* costados y nuca: puntas cortas que se separan */
  for(const s of [-1,1]){for(let j=0;j<2;j++)for(let i=0;i<5;i++){const a=s*(1.16+i*.42+(j?.2:0)),f=.42-j*.24;mecha(P,[pt(a-s*.06,f+.16,.026),pt(a,f,.036),pt(a+s*.1,f-.13,.03),pt(a+s*.2,f-.2,.052)],.052,.45,[.8,1.4,1][(i+j)%3]);}
    mecha(P,[pt(s*1.1,.16,.02),pt(s*1.14,.02,.016),pt(s*1.16,-.12,.012),pt(s*1.15,-.26,.008)],.028,.4,.9);}};
/* pelo corto con chasquilla en puntas, que cae hacia un lado y deja ver parte de la frente */
PELOS_LISOS.chasquilla=(P,o)=>{const pt=baseLisa(P,o.mujer?LINEA_M:LINEA_H,(a,v)=>.014+.026*Math.sin(Math.min(1,v*1.3)*1.57),o.bajo);if(o.bajo)return;const T=[1.6,.8,1.15];
  /* puntas cortas paradas en la coronilla */
  for(let j=0;j<3;j++){const N=[11,9,5][j],f=[.4,.6,.82][j];for(let i=0;i<N;i++){const a=(i+(j%2)*.5)/N*6.2832-Math.PI,g=.22+.12*Math.sin(i*2.3+j),b=pt(a,f,.014),m=pt(a+g*.5,f+.1,.05),e=pt(a+g,f+.17,.082+.02*Math.sin(i*4.1+j));mecha(P,[b,m,e,e.clone().add(vec3(.01,.022,.008))],.05,.5,T[(i+j)%3]);}}
  /* chasquilla: nace arriba y cae en puntas; más larga hacia su izquierda */
  [[-.86,.1,.05,.038],[-.6,.12,.09,.04],[-.36,.1,.05,.042],[-.12,.16,-.1,.04],[.08,.18,-.2,.036],[.25,.2,-.27,.034],[.42,.2,-.33,.034],[.6,.18,-.27,.034],[.8,.14,-.32,.034]].forEach(([a,g,f1,w],i)=>mecha(P,[pt(a-g*1.5,.5,.03),pt(a-g*.8,.26,.056),pt(a-g*.2,.08,.05),pt(a+g*.25,f1*.6,.03),pt(a+g*.55,f1,.012)],w*1.25,.42,T[i%3]));
  [[-.02,-.16],[.18,-.28],[.37,-.37],[.55,-.31],[.74,-.4]].forEach(([a,f1],i)=>mecha(P,[pt(a-.2,.3,.05),pt(a-.06,.08,.056),pt(a+.03,f1,.02)],.024,.5,T[(i+1)%3]));
  for(const s of [-1,1]){for(let j=0;j<2;j++)for(let i=0;i<5;i++){const a=s*(1.14+i*.42+(j?.2:0)),f=.4-j*.22;mecha(P,[pt(a-s*.05,f+.16,.024),pt(a,f,.034),pt(a+s*.06,f-.14,.026),pt(a+s*.12,f-.24,.03)],.052,.42,T[(i+j)%3]);}
    mecha(P,[pt(s*1.12,.14,.018),pt(s*1.14,.0,.014),pt(s*1.15,-.16,.008)],.026,.4,.9);}};
/* partido al medio, con ondas hacia atrás y mechones sueltos junto a la cara */
const partido=(P,o,suelto)=>{const pt=baseLisa(P,LINEA_M,(a,v)=>.012+.028*Math.sin(Math.min(1,v*1.2)*1.57),o.bajo);
  for(const s of [-1,1]){if(!o.bajo){for(let i=0;i<7;i++){const k=i/6;mecha(P,[pt(s*.02,.02+k*.86,.006),pt(s*(.3+k*.25),.1+k*.62,.044),pt(s*(.72+k*.4),.02+k*.4,.046),pt(s*(1.14+k*.5),-.02+k*.26,.038),pt(s*(1.62+k*.5),-.04+k*.14,.022)],.056,.45,[1.4,.82,1.08][i%3]);}
      for(let i=0;i<4;i++)mecha(P,[pt(s*(1.7+i*.36),.62,.03),pt(s*(1.76+i*.36),.34,.04),pt(s*(1.8+i*.34),.08,.024)],.07,.32,i%2?.84:1.25);}
    for(const [a,l,w,c] of suelto){const b=pt(s*a,o.bajo?-.02:.08,.02);mecha(P,[b,vec3(b.x*1.07,b.y-l*.35,b.z+.012),vec3(b.x*1.1,b.y-l*.7,b.z+.018),vec3(b.x*1.03+s*c,b.y-l,b.z+.03)],w,.6,.96);}}return pt;};
/* trenza gruesa: tres cabos que se cruzan, amarrados abajo */
const trenzaGruesa=(P,pts,r,n,l=.1)=>{const cur=new THREE.CatmullRomCurve3(pts),q=vec3(),t=vec3(),x=vec3(),c=new THREE.Color(),Z=vec3(0,0,1);for(let i=0;i<n;i++){const k=i/(n-1),R=r*(1-.34*k);cur.getPoint(k,q);cur.getTangent(k,t);x.crossVectors(t,Z).normalize();const s=i%2?1:-1,g=Math.atan2(-t.x,-t.y);P.push(rp_pinta(new THREE.SphereGeometry(R,CAL<.8?8:12,CAL<.8?6:9).scale(.82,1.42,.86).rotateZ(s*.62-g).translate(q.x+x.x*s*R*.42,q.y+x.y*s*R*.42,q.z+(i%3-1)*.004),c.setScalar([1.4,.84,1.05][i%3]).getHex()));}
  cur.getPoint(1,q);const R=r*.66;for(const s of [-1,0,1])mecha(P,[vec3(q.x,q.y-R*1.3,q.z),vec3(q.x+s*R*.5,q.y-l*.6,q.z+.004),vec3(q.x+s*R*.35,q.y-l-R,q.z)],R*.72,.8,s?.86:1.05);};
PELOS_LISOS.trenza_lado=(P,o)=>{partido(P,o,[[1.0,.26,.017,.012],[1.16,.33,.013,-.02]]);trenzaGruesa(P,[vec3(.225,.12,-.13),vec3(.285,.03,-.05),vec3(.262,-.1,.075),vec3(.215,-.3,.135)],.062,10);};
PELOS_LISOS.trenzas_largas=(P,o)=>{partido(P,o,[[1.04,.24,.015,.014]]);for(const s of [-1,1])trenzaGruesa(P,[vec3(s*.235,.13,-.09),vec3(s*.29,.03,-.01),vec3(s*.262,-.12,.1),vec3(s*.21,-.31,.15)],.054,11);};
/* melena hasta los hombros, partida al medio, con puntas disparejas */
PELOS_LISOS.melena_suelta=(P,o)=>{const pt=partido(P,o,[]),c=new THREE.Color();P.push(rp_pinta(supL(44,12,(u,v,q)=>{const a=1.12+u*(6.2832-2.24),t=1-v,b=pt(a>Math.PI?a-6.2832:a,.1,.016),k=1+.09*Math.sin(t*2.2);q.set(b.x*k,b.y+(-.01-b.y)*t,b.z*k-.02*t);}),(p,i)=>c.setScalar(.82+.12*clamp((p.getY(i)+.1)/.5,0,1))));
  for(const s of [-1,1])for(let j=0;j<2;j++)for(let i=0;i<8;i++){const a=s*(1.12+i*.27+j*.13),b=pt(a,.0,.026+j*.008),l=-.03-.05*Math.sin(i*2.6+j*2+s),e=.03+.03*Math.abs(Math.sin(i*1.7+j));mecha(P,[b,vec3(b.x*1.09,b.y-.1,b.z*1.07+.004),vec3(b.x*1.13,(b.y+l)/2-.04,b.z*1.08),vec3(b.x*1.09,l+.03,b.z*1.05),vec3(b.x*1.09+s*e*Math.abs(Math.sin(a)),l-.035,b.z*1.05+e*Math.cos(a))],.054,.4,[1.45,.82,1.05][(i+j)%3]);}
  for(const s of [-1,1])mecha(P,[pt(s*1.0,.1,.02),pt(s*1.06,-.05,.03),vec3(s*.262,.12,.075),vec3(s*.285,.02,.07)],.022,.5,1.05);};
/* amarras de las trenzas: van aparte porque no llevan el color del pelo */
const amarra=(P,x,y,z,R,c)=>{for(const d of [0,1])P.push(rp_pinta(new THREE.TorusGeometry(R*.72,R*.36,6,14).rotateX(1.57).translate(x,y-R*(1+d*.6),z),c));};
Object.assign(AMARRAS,{trenza_lado:P=>amarra(P,.215,-.3,.135,.041,0x8a5230),trenzas_largas:P=>{for(const s of [-1,1])amarra(P,s*.21,-.31,.15,.0356,0xc0283a);}});

/* trarilonko de plata: placas unidas por argollas, cada una con su medalla */
GORROS_DET.trarilonko_plata=(P,o)=>{const A=0xe4eaee,B=0xaab4be,k=o.ancho||1,rx=.272*k,rz=.281*k,N=26,L=0xc6ced6;for(let i=0;i<N;i++){const a=(i+.5)/N*6.2832,en=(g,y,e=0,c=A)=>P.push(rp_pinta(g.rotateY(a).translate(Math.sin(a)*(rx+e),y,.004+Math.cos(a)*(rz+e)),c));
    en(new THREE.CylinderGeometry(.034,.034,.012,8).rotateY(.39).rotateX(1.5708).scale(1,.86,1),.412,.004,A);en(new THREE.CylinderGeometry(.02,.02,.012,8).rotateX(1.5708),.412,.009,L);
    en(new THREE.TorusGeometry(.0085,.003,5,10),.376,.01,B);en(new THREE.CylinderGeometry(.0235,.0235,.008,16).rotateX(1.5708).scale(1,1.12,1),.346,.012,A);en(new THREE.CylinderGeometry(.013,.013,.008,12).rotateX(1.5708),.346,.016,L);}
  P.push(rp_pinta(sup(48,1,(u,v,w)=>{const a=u*6.2832;w.set(Math.sin(a)*rx,.404+.016*v,.004+Math.cos(a)*rz);}),B));};

/* ---------- Ropa ---------- */
/* camisa de lino suelta: cuello, abertura corta y mangas anchas. manga 'subida' (remangada al codo) o 'puno' (hasta la muñeca) */
PRENDAS.camisa_lino=(K,{c,c2,manga='subida',cuello='solapa',alto=1.53,caida=1})=>{const {pon}=K,os=tono(c,-.1),W=PESO.torso,L={lado:vec3(0,0,1)};
  /* el cuerpo de la camisa cae un poco sobre la faja */
  pon(supL(48,20,(u,v,o)=>{const y=.86+(alto-.86)*v,[a,b,z]=K.en(y,.004),g=u*6.2832,k=caida*.032*gau(y-.985,.045),r=.006*Math.sin(g*9+1)*paso(1.15,.95,y);o.set(Math.sin(g)*(a+k+r),y,z+Math.cos(g)*(b+k+r));}),c,W);
  const ho=cuello==='solapa',y0=ho?1.25:1.345,an=ho?.074:.04;pon(supL(8,10,(u,v,o)=>{const y=y0+(1.52-y0)*v,x=(u*2-1)*an*Math.pow(v,.8);o.set(x,y,K.frente(x,y,.004)+.007);}),K.piel,W);
  if(ho){for(const s of [-1,1])pon(supL(8,12,(u0,v,o)=>{const u=s>0?u0:1-u0,t=v,x=s*(.002+.088*Math.pow(t,.8)),y=1.3+.232*t,an=(.035+.05*Math.sin(Math.min(1,t*1.15)*3.0))*(t>.02?1:0),X=x+s*u*an,Y=Math.min(1.5,y-u*an*.7);o.set(X,y-u*an*.75,K.frente(Math.min(.13,Math.abs(X)),Y,.004)+.02*(1-t*.3)+.008*Math.sin(u*3.14)-.05*paso(.78,1,t));}),c2,W);
    pon(supL(3,8,(u,v,o)=>{const y=1.1+.17*v,x=(u-.5)*.034;o.set(x,y,K.frente(x,y,.004)+.007);}),c2,W);for(const y of [1.13,1.2])K.boton(0,y,.014,0xb99a68,.0085);}
  else{pon(supL(30,4,(u,v,o)=>{const g=.24+u*(6.2832-.48),r=.112+.006*v;o.set(Math.sin(g)*r*1.04,1.475+.066*v-.014*Math.cos(g),-.016+Math.cos(g)*r);}),c2,PESO.pecho);for(const s of [-1,1])pon(supL(3,8,(u,v,o)=>{const x=s*(.004+an*Math.pow(v,.8))+(u-.5)*.018,y=y0+(1.5-y0)*v;o.set(x,y,K.frente(x,y,.004)+.013);}),c2,W);
    for(let i=0;i<8;i++){const x=(i-3.5)*.034;if(Math.abs(x)<.05)continue;const q=[];for(let j=0;j<4;j++){const y=1.41-j*.03;q.push([x*(1+j*.06),y,K.frente(x,y,.004)+.002]);}pon(tubo(q,.004,6),os,W);}}
  for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],m=K.B.mujer?.9:1,W=PESO.brazo(n),r=(a,b=a)=>[a*m,b*m];
    if(manga==='subida'){pon(K.tubo([{p:X(.15*m,1.415,-.02),r:r(.062)},{p:X(.21*m,1.422,-.026),r:r(.088,.094)},{p:X(.283*m+.005,1.385,-.037),r:r(.094,.098)},{p:X(.35,1.29,-.05),r:r(.091,.093)},{p:X(.405,1.185,-.06),r:r(.094,.095)},{p:X(.44,1.11,-.062),r:r(.082)}],{...L,nv:14}),c,W);
      for(const [d,q] of [[0,.004],[.045,0]])pon(K.tubo([{p:X(.418+d*.62,1.15-d,-.063),r:r(.07)},{p:X(.421+d*.62,1.142-d,-.063),r:r(.1+q)},{p:X(.445+d*.6,1.095-d,-.06),r:r(.1+q)},{p:X(.45+d*.6,1.085-d,-.059),r:r(.066)}],{...L,nv:9}),d?c2:tono(c2,-.04),W);}
    else{pon(K.tubo([{p:X(.14*m,1.415,-.02),r:r(.06)},{p:X(.21*m,1.43,-.026),r:r(.092,.098)},{p:X(.283*m+.005,1.385,-.037),r:r(.095,.1)},{p:X(.35,1.29,-.05),r:r(.09,.092)},{p:X(.41,1.175,-.062),r:r(.092)},{p:X(.46,1.075,-.058),r:r(.097)},{p:X(.505,.99,-.045),r:r(.098)},{p:X(.53,.94,-.034),r:r(.08)},{p:X(.538,.925,-.03),r:r(.06)}],{...L,nv:20}),c,W);
      pon(K.tubo([{p:X(.53,.94,-.034),r:r(.05)},{p:X(.532,.935,-.033),r:r(.072)},{p:X(.557,.885,-.02),r:r(.07)},{p:X(.56,.878,-.019),r:r(.05)}],{...L,nv:7}),c2,W);}}};
/* faja ancha de tela, enrollada, sin puntas */
PRENDAS.faja_ancha=(K,{c})=>{const os=tono(c,-.22),cl=tono(c,.08);[[.83,.868,cl],[.862,.905,c],[.898,.945,cl]].forEach(([a,b,k],i)=>K.pon(supL(44,5,(u,v,o)=>{const g=u*6.2832,y=a+(b-a)*v+.008*Math.sin(g+i*2),[w,d,z]=K.en(y,.028+.014*Math.sin(v*3.14));o.set(Math.sin(g)*w,y,z+Math.cos(g)*d);}),k,PESO.torso));for(const y of [.866,.902])K.pon(K.manto(.03,()=>0,()=>6.2832,y-.004,y+.004,40,2),os,PESO.torso);};
/* pantalón suelto a media pierna, con el ruedo gastado */
PRENDAS.pantalon_suelto=(K,{c,c2})=>{const {pon}=K,os=tono(c,-.25);pon(K.tubo([{p:[0,.6,-.045],r:[.05,.08]},{p:[0,.66,-.045],r:[.175,.138]},{p:[0,.74,-.035],r:[.194,.153]},{p:[0,.86,-.022],r:[.18,.14]}],{nu:28,nv:9}),c,PESO.cadera);
  for(const [n,s] of K.lados){const X=(x,y,z)=>[s*x,y,z],W=PESO.pierna(n);pon(K.tubo([{p:X(.098,.77,-.04),r:[.095,.125]},{p:X(.125,.7,-.045),r:[.116,.134]},{p:X(.165,.57,-.028),r:[.116,.124]},{p:X(.198,.45,-.008),r:[.11,.116]},{p:X(.218,.35,.012),r:[.107,.113]},{p:X(.236,.262,.036),r:[.108,.114]},{p:X(.238,.255,.038),r:[.09,.096]}],{nu:24,nv:18}),c,W);
    pon(K.tubo([{p:X(.232,.285,.03),r:[.1,.106]},{p:X(.233,.28,.031),r:[.111,.117]},{p:X(.238,.252,.038),r:[.112,.118]},{p:X(.239,.246,.039),r:[.09,.096]}],{nu:24,nv:6}),c2,W);
    /* bolsillo */pon(tubo([[s*.115,.85,K.frente(.115,.85,.012)],[s*.15,.8,.085],[s*.178,.765,.045]],.0045,8),os,PESO.cadera);}};
/* falda larga y plisada, sin adornos */
PRENDAS.falda_larga=(K,{c,y1=.15,vuelo=1,pliegues=13})=>{const os=tono(c,-.2),co=new THREE.Color(),nu=Math.max(4,Math.round(104*CAL));K.pon(supL(104,18,(u,v,o)=>{const g=u*6.2832,t=1-v,y=.89-(.89-y1)*t,[w,d,z]=K.en(.89,.012),e=.17*Math.pow(t,.8)*vuelo+(.004+.015*t)*Math.sin(g*pliegues);o.set(Math.sin(g)*(w+e),y+.012*t*Math.sin(g*pliegues)*(t>.98?1:0),z+.02*t+Math.cos(g)*(d+e));}),(p,i)=>{const x=((i/6|0)%nu+.5)/nu*6.2832;return co.set(Math.sin(x*pliegues+.6)<-.55?os:c);},PESO.falda);};
/* botín de cuero con cordones, u ojota de tiras cruzadas hasta el tobillo */
PRENDAS.botin_cordon=(K,{c,c2})=>{const {pon}=K;PRENDAS.calzado(K,{c,c2:tono(c,-.35)});for(const [n,s] of K.lados)for(let i=0;i<4;i++){const y=.095+i*.031,x=s*(.284-i*.005),z=.158-i*.014-(i>1?.004:0);for(const k of [-1,1])pon(new THREE.CylinderGeometry(.0052,.0052,.05,5).rotateZ(1.5708+k*.42).rotateY(s*.45).translate(x+s*.01,y,z),c2,PESO.pierna(n));}};
PRENDAS.ojota_tiras=(K,{c,c2})=>{const {pon}=K;PRENDAS.calzado(K,{c,c2,tipo:'ojota'});const m=K.B.mujer?.88:1;for(const [n,s] of K.lados){const W=PESO.pierna(n);if(K.B.mujer)pon(K.tubo([{p:[s*.25,.23,.045],r:[.046,.048]},{p:[s*.258,.18,.066],r:[.047,.049]},{p:[s*.278,.09,.085],r:[.04,.043]}],{nv:6}),K.piel,W);const aro=(y,x,z,r,inc)=>pon(new THREE.TorusGeometry(r*m+.004,.0085,5,20).rotateX(1.5708+inc).translate(s*x,y,z),c,W);aro(.17,.26,.068,.055,0);aro(.125,.27,.077,.056,.55);aro(.125,.27,.077,.056,-.45);}};
/* küpam negro con blusa debajo, y trarüwe rojo con rombos, nudo y puntas con flecos */
PRENDAS.kupam_blusa=(K,{c,c2=0xc0303c,c3=0xf3d9cf})=>{const {pon}=K,co=new THREE.Color(),es=g=>1.325+.1*Math.pow(Math.abs(Math.sin(g)),1.5);pon(supL(44,14,(u,v,o)=>{const g=u*6.2832,y=.87+(es(g)-.87)*v,[a,b,z]=K.en(y,.018);o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),c,PESO.torso);
  for(const [n,s] of K.lados)pon(tubo([[s*.13,1.32,K.frente(.13,1.32)+.016],[s*.145,1.445,.075],[s*.14,1.48,-.02],[s*.14,1.42,-.13],[s*.13,1.3,-.155]],.03,16),c,PESO.pecho);PRENDAS.falda_larga(K,{c,y1:.17,vuelo:.86,pliegues:11});
  const rombo=(x,y)=>{const a=Math.abs((x%8+8)%8-3.5),b=Math.abs(y-3),d=a+b;return d<.9||d>2.9&&d<3.9;};pon(sup(96,7,(u,v,o)=>{const g=u*6.2832,y=.845+.1*v,[a,b,z]=K.en(y,.03+.008*Math.sin(v*3.14));o.set(Math.sin(g)*a,y,z+Math.cos(g)*b);}),(p,i)=>{const q=i/6|0,x=q%96,y=q/96|0;return co.set(y===0||y===6?tono(c2,-.2):rombo(x,y)?c3:c2);},PESO.torso);
  const x0=.085,z0=K.frente(x0,.895,.045);pon(bolaL(x0,.895,z0,.034,.042,.024),c2,PESO.cadera);
  for(const [dx,l,dz] of [[-.022,.32,.004],[.036,.25,-.004]]){const W=PESO.falda,f=(u,v,o)=>{const t=1-v,y=.885-l*t;o.set(x0+dx*(1+t*.5)+(u-.5)*.062,y,z0+dz+.03+.135*Math.pow(t,.8)-.012*Math.abs(u-.5)-.03*(1-t));};pon(sup(7,22,f),(p,i)=>{const q=i/6|0,x=q%7,y=21-(q/7|0);return co.set(x===0||x===6?tono(c2,-.2):(Math.abs(x-3)+Math.abs(y%8-3.5)|0)===2||x===3&&(y%8===3||y%8===4)?c3:c2);},W);
    const w=vec3();for(let i=0;i<6;i++){f(i/5,0,w);pon(new THREE.CylinderGeometry(.006,.004,.05,4).translate(w.x,w.y-.024,w.z),tono(c2,-.12),W);}}};
/* ikülla larga: cubre los hombros, se prende adelante y cae por la espalda con flecos */
PRENDAS.ikulla_larga=(K,{c,largo=.98})=>{const {pon}=K,os=tono(c,-.3),cl=tono(c,.1),W=p=>p.y>.95?PESO.poncho(p):(L=>[...PESO.falda(p).map(([b,w])=>[b,w*L]),['spine',1-L]])(paso(.95,.7,p.y));
  /* u recorre de un borde al otro por detrás; adelante es corta y atrás larga */
  const f=(u,v,o)=>{const t=1-v,k=Math.abs(u*2-1),g=Math.PI+(u*2-1)*(2.86-.95*paso(.12,.6,t)),s=Math.sin(g),q=Math.cos(g),l=.3+(largo-.3)*paso(1,.62,k),y=1.5-.05*Math.abs(s)-l*t,h=Math.pow(Math.min(1,t*l*2.6),.6);return o.set(s*(.13+.245*h+.03*t),y,-.02+q*(.125+(q<0?.15:.115)*h+(q<0?.07*t:0))+.012*Math.sin(u*40)*t);};
  const co=new THREE.Color(),nu=Math.max(4,Math.round(80*CAL));pon(supL(80,20,(u,v,o)=>f(u,v,o)),(p,i)=>co.set(Math.sin(((i/6|0)%nu+.5)/nu*40+.5)<-.6?os:c),W);
  const w=vec3(),e=[];for(let i=0;i<=24;i++){f(i/24,1,w);e.push([w.x*1.02,w.y+.004,w.z]);}pon(tubo(e,.022,36),cl,PESO.pecho);for(const u of [0,1]){const b=[];for(let i=0;i<=8;i++){f(u,1-i/8,w);b.push([w.x,w.y,w.z]);}pon(tubo(b,.009,14),cl,PESO.poncho);}
  for(let i=0;i<=46;i++){const u=.17+.66*i/46;f(u,0,w);pon(new THREE.CylinderGeometry(.006,.004,.06,4).translate(w.x,w.y-.026,w.z),i%2?c:os,W);}};
/* trapelakucha grande, con placa de arriba, tres cadenas, placa de abajo y medallas; y tupu (alfiler) al lado */
PRENDAS.trapelakucha=K=>{const {pon}=K,A=0xe4eaee,B=0xaab4be,W=PESO.torso,E=.05,z=(x,y)=>K.frente(x,y,E);
  const pl=(pts,y,d=.012)=>{const s=new THREE.Shape();pts.forEach(([x,q],i)=>i?s.lineTo(x,q):s.moveTo(x,q));s.closePath();return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,y,z(0,y)-.004);};
  pon(pl([[-.075,.03],[-.05,.022],[-.022,.034],[0,.024],[.022,.034],[.05,.022],[.075,.03],[.066,-.032],[-.066,-.032]],1.37),A,W);pon(pl([[-.05,.008],[.05,.008],[.045,-.018],[-.045,-.018]],1.37,.016),0xc6ced6,W);
  for(const s of [-1,0,1])for(let i=0;i<6;i++){const y=1.315-i*.027;pon(new THREE.BoxGeometry(.026,.02,.009).translate(s*.042,y,z(s*.042,y)),i%2?B:A,W);}
  pon(pl([[-.05,.026],[.05,.026],[.07,-.028],[-.07,-.028]],1.125),A,W);pon(pl([[-.03,.012],[.03,.012],[.04,-.012],[-.04,-.012]],1.125,.016),0xc6ced6,W);for(let i=-2;i<=2;i++)pon(new THREE.CylinderGeometry(.0145,.0145,.009,12).rotateX(1.5708).translate(i*.029,1.075,z(i*.029,1.075)),i%2?B:A,W);
  pon(new THREE.CylinderGeometry(.033,.033,.012,18).rotateX(1.5708).translate(.125,1.385,z(.125,1.385)+.012),A,W);pon(bolaL(.125,1.385,z(.125,1.385)+.02,.014,.014,.008),B,W);pon(tubo([[.06,1.355,z(.06,1.355)+.012],[.125,1.385,z(.125,1.385)+.01]],.005,4),B,W);};
/* makuñ gris con guardas de rombos: dos franjas a lo largo, el borde de los brazos y el cuello */
PRENDAS.makun_gris=(K,{c,c2,c3,largo=1.2})=>{const NU=176,NV=44,co=new THREE.Color(),w=vec3(),os=tono(c,-.12),cl=tono(c2,.12),f=(u,v,o)=>{const a=u*6.2832,s=Math.sin(a),q=Math.cos(a),as=Math.abs(s),k=Math.pow(v,.5);return o.set(s*(.115+.475*k),1.525-.075*as*Math.min(1,v*2)-(.6*largo-.24*as)*Math.pow(v,1.35)+.01*Math.sin(a*8)*v,-.018+q*(.115+.17*Math.sqrt(v)*K.w+.03*v+.016*Math.sin(a*6)*v));},
    rombo=(x,y)=>{const d=Math.abs(x)+Math.abs(((y%10)+10)%10-4.5);return d<1.4?c3:d<2.9?c2:d<4.4?c3:d<5.6?c2:c3;},franja=(d,y,n)=>d===0||d===n?c2:d===1||d===n-1?c3:d===2||d===n-2?cl:rombo(d-n/2,y);
  K.pon(sup(NU,NV,f),(p,i)=>{const q=i/6|0,x=q%NU,r=NV-1-(q/NU|0),dx=Math.min(x,NU-1-x),de=Math.abs(x-(NU-1)/2)|0,m=Math.min(dx,de),d=m-17;
    if(dx<13&&r<15){if(r>13)return co.set(c2);if(dx<1)return co.set(c);return co.set(franja(dx-1,r,11));}
    if(d>=0&&d<13&&r>4)return co.set(franja(d,r,12));if(m>=31&&r>20&&r<34)return co.set(franja(r-21,m,12));if(r===NV-3&&x%4<2)return co.set(c2);return co.set(Math.sin(x*.55)<-.75&&r>16?os:c);},PESO.poncho);
  const cu=[];for(let i=0;i<20;i++){f(i/20,0,w);cu.push([w.x,w.y-(i===0?.045:i===1||i===19?.016:0),w.z+(i===0?.008:0)]);}K.pon(tubo(cu,.014,40,true),c2,PESO.pecho);K.pon(sup(6,4,(u,v,o)=>{const x=(u*2-1)*.05*v;o.set(x,1.475+.055*v,.118+.012*(1-v)-Math.abs(x)*.25);}),0xf1e6cd,PESO.pecho);
  for(let i=0;i<72;i++){f(i/72,1,w);if(Math.abs(w.x)>.46)continue;K.pon(new THREE.CylinderGeometry(.008,.005,.07,4).translate(w.x,w.y-.029,w.z),i%2?os:tono(c,-.3),PESO.poncho);}};
/* trarilonko tejido: rombos escalonados rojos sobre crema */
GORROS_DET.trarilonko_tejido=(P,o)=>{const nu=176,nv=13,k0=o.ancho||1,rx=.268*k0,rz=.277*k0;let k=0;P.push(rp_pinta(sup(nu,nv,(u,v,w)=>{const a=u*6.2832;w.set(Math.sin(a)*rx*(1-.05*v),.41+(v-.5)*.108,.004+Math.cos(a)*rz*(1-.05*v));}),()=>{const t=k++>>1,x=(t%nu+11)%22-10.5,j=(t/nu|0)-6,b=Math.abs(j);if(b>5)return 0xf0e6d2;const d=(Math.abs(x)|0)+b,R=0xb8323a,B=0xf0e6d2;return d<2?R:d<4?B:d<6?R:d<8?B:R;}));
  for(const y of [.355,.465])P.push(rp_pinta(new THREE.TorusGeometry(1,.016,5,60).rotateX(1.5708).scale(rx*(y>.4?.955:1.003),.3,rz*(y>.4?.955:1.003)).translate(0,y,.004),0xe2d4ba));};
/* muñequera de cuero del arquero, en el brazo que sostiene el arco */
PRENDAS.munequera=(K,{c,c2})=>{const s=1,W=PESO.brazo('l'),T=(a,b,r,k)=>{const L=t=>[s*(.51+.064*t),.985-.145*t,-.042+.032*t],q=[.0,.12,.88,1].map((u,i)=>({p:L(a+(b-a)*u),r:[r-(i%3?0:.014),r+.002-(i%3?0:.014)]}));K.pon(K.tubo(q,{lado:vec3(0,0,1),nv:7}),k,W);};T(.02,.86,.066,c);for(const t of [.12,.42,.7])T(t,t+.1,.0705,c2);};
/* ===== Patria Vieja: c12_ligero.js ===== */
/* =========================================================
   PERSONAJES LIVIANOS: la misma figura con menos trabajo para el equipo.
   1. indexar: los puntos repetidos se guardan una vez (el dibujo queda idéntico).
   2. ligera: versión con menos triángulos, para los que están lejos y para las sombras.
   3. prepararLigero: le deja a cada personaje sus dos versiones; Char.lod() elige.
   ========================================================= */
const ATR_N=['normal','color','uv','skinIndex','skinWeight'];
function reducir(g,clave,promedio){const A=ATR_N.filter(k=>g.attributes[k]),P=g.attributes.position,n=P.count,M=new Map(),de=new Uint32Array(n),primero=[];
  for(let i=0;i<n;i++){const k=clave(i);let j=M.get(k);if(j===undefined){M.set(k,j=primero.length);primero.push(i);}de[i]=j;}
  const m=primero.length,o=new THREE.BufferGeometry();
  for(const k of ['position',...A]){const s=g.attributes[k],t=s.itemSize,a=new s.array.constructor(m*t);
    if(promedio&&(k==='position'||k==='normal'||k==='uv')){const c=new Uint32Array(m);for(let i=0;i<n;i++){const j=de[i];c[j]++;for(let q=0;q<t;q++)a[j*t+q]+=s.array[i*t+q];}
      for(let j=0;j<m;j++){let d=c[j];if(k==='normal'){d=Math.hypot(a[j*3],a[j*3+1],a[j*3+2]);if(d<1e-4){for(let q=0;q<3;q++)a[j*3+q]=s.array[primero[j]*3+q];d=1;}}for(let q=0;q<t;q++)a[j*t+q]/=d;}}
    else for(let j=0;j<m;j++)for(let q=0;q<t;q++)a[j*t+q]=s.array[primero[j]*t+q];
    o.setAttribute(k,new THREE.BufferAttribute(a,t,s.normalized));}
  const I=[],ix=g.index,N=ix?ix.count:n;for(let i=0;i<N;i+=3){const a=de[ix?ix.getX(i):i],b=de[ix?ix.getX(i+1):i+1],c=de[ix?ix.getX(i+2):i+2];if(a!==b&&b!==c&&a!==c)I.push(a,b,c);}
  o.setIndex(I);return o;}
/* junta solo los puntos que son iguales en todo */
function indexar(g){if(g.userData.de)return g;/* los mitos mueven sus puntos por su cuenta */
  const L=['position',...ATR_N].filter(k=>g.attributes[k]).map(k=>[g.attributes[k].array,g.attributes[k].itemSize,k==='position'?2e4:k==='uv'?4e3:k==='skinIndex'?1:250]);
  const r=reducir(g,i=>{let s='';for(const [a,t,e] of L)for(let q=0;q<t;q++)s+=String.fromCharCode((Math.round(a[i*t+q]*e)+32768)&65535);return s;},false);r.userData=g.userData;g.dispose();return r;}
/* junta los puntos que caen en el mismo cubito, sin mezclar colores: así la ropa conserva sus bordes */
function ligera(g,lado){const p=g.attributes.position.array,c=g.attributes.color?.array,u=g.attributes.uv?.array,s=g.attributes.skinIndex?.array;
  return reducir(g,i=>((Math.floor(p[i*3]/lado)+512)*1024+Math.floor(p[i*3+1]/lado)+512)*1024+Math.floor(p[i*3+2]/lado)+512+':'+(c?((c[i*3]*12|0)*16+(c[i*3+1]*12|0))*16+(c[i*3+2]*12|0):0)+':'+(u&&!c?Math.floor(u[i*2]*4):0)+(s?':'+s[i*4]:''),true);}
function prepararLigero(ch){ch.pares=[];
  for(const m of ch.som){const g=m.geometry;if(!g.index||g.userData.de||!m.material.isMeshToonMaterial)continue;
    let l=g.userData.lig;if(l===undefined){if(g.index.count<600)l=null;else{l=ligera(g,.042);if(l.index.count>g.index.count*.75){l.dispose();l=null;}}g.userData.lig=l;}
    if(l){m.userData.llena=g;ch.pares.push([m,g,l]);}}
  /* orejas, aros y otras piezas mínimas: no dan sombra propia y de lejos no se dibujan */
  ch.finas=ch.som.filter(m=>{if(m.isSkinnedMesh)return false;const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();return m.name==='barba'||g.index&&g.index.count<3200&&g.boundingBox===null&&(g.computeBoundingBox(),g.boundingBox.max.y-g.boundingBox.min.y<.16);});}
/* mientras se dibujan las sombras, todos usan su versión liviana: el borde de la sombra no cambia */
const CON_SOMBRA=new Set();
function sombrasLivianas(rr){const sm=rr.shadowMap,normal=sm.render;sm.render=function(luces,esc_,cam){if(luces.length===0||!sm.enabled||sm.autoUpdate===false&&!sm.needsUpdate)return normal.call(sm,luces,esc_,cam);
  const v=[];for(const ch of CON_SOMBRA)if(ch.g.visible&&ch._sh&&!ch._lj)for(const p of ch.pares){p[0].geometry=p[2];v.push(p);}
  normal.call(sm,luces,esc_,cam);for(const p of v)p[0].geometry=p[1];};}
sombrasLivianas(renderer);
/* ===== heroes.js ===== */
/* Los nueve personajes humanos, hechos con las prendas de Patria Vieja y algunas propias. */
const pinta=(P,g,c)=>P.push(rp_pinta(g,c)),cilH=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n);
/* ---------- armas: el eje Y sigue el mango y la mano queda en el origen ---------- */
ARMAS_L.lanza_toki=P=>{pinta(P,cilH(.021,.025,2.3).translate(0,.3,0),0x8a5a34);pinta(P,new THREE.ConeGeometry(.075,.36,4).scale(1,1,.4).translate(0,1.62,0),0xdfe8ee);pinta(P,cilH(.036,.036,.13).translate(0,1.4,0),0xb3262f);for(const y of [.18,-.16])pinta(P,cilH(.03,.03,.05).translate(0,y,0),0xf0c95a);
  for(let i=0;i<9;i++){const a=i/9*6.283;pinta(P,new THREE.ConeGeometry(.017,.2,4).rotateX(3.14).translate(Math.sin(a)*.045,1.27,Math.cos(a)*.045),i%2?0xc8362f:0xf3e6cc);}};
ARMAS_L.macana=P=>{pinta(P,cilH(.026,.03,1.05).translate(0,.2,0),0x6e4426);pinta(P,sup(20,10,(u,v,o)=>{const a=u*6.283,r=.06+.1*Math.sin(v*2.9+.15);o.set(Math.sin(a)*r,.62+v*.5,Math.cos(a)*r*.75);}),0x8d5c33);for(let j=0;j<3;j++)for(let i=0;i<6;i++){const a=i/6*6.283+j*.5;pinta(P,new THREE.OctahedronGeometry(.042).translate(Math.sin(a)*.15,.74+j*.13,Math.cos(a)*.115),0x4c4a52);}pinta(P,cilH(.037,.037,.09).translate(0,.56,0),0xd9a23c);};
ARMAS_L.tronco=P=>{pinta(P,sup(16,12,(u,v,o)=>{const a=u*6.283,r=(.04+.115*paso(.15,.8,v))*(1+.08*Math.sin(a*5+v*3));o.set(Math.sin(a)*r,-.4+v*1.75,Math.cos(a)*r);}),0x7a4e2c);pinta(P,cilH(.152,.156,.03,16).translate(0,1.35,0),0xd8b078);pinta(P,cilH(.095,.1,.018,16).translate(0,1.369,0),0xb98a54);for(const y of [.72,1.12])pinta(P,cilH(.163,.158,.06,16).translate(0,y,0),0xb5762e);pinta(P,new THREE.ConeGeometry(.04,.16,6).rotateZ(-1.1).translate(.19,.95,0),0x6b4224);};
ARMAS_L.sable=P=>{const c=new THREE.CatmullRomCurve3([[0,.08,0],[0,.45,.03],[0,.85,.015],[0,1.22,-.09]].map(q=>vec3(...q)));pinta(P,sup(5,16,(u,v,o)=>{c.getPoint(v,o);const w=.042*(1-paso(.82,1,v)*.94),a=u*6.283;o.x+=Math.sin(a)*.011;o.z+=Math.cos(a)*w;}),0xe6eef4);pinta(P,cilH(.024,.026,.2).translate(0,-.02,0),0x2a2430);pinta(P,new THREE.TorusGeometry(.085,.013,6,16,3.3).rotateZ(1.57).rotateY(1.57).translate(0,.0,.03),0xe6b548);pinta(P,bolaL(0,.085,0,.055,.018,.07),0xe6b548);pinta(P,bolaL(0,-.13,0,.032),0xe6b548);};
ARMAS_L.fusil=P=>{pinta(P,cilH(.017,.019,1.15).translate(0,.72,.02),0x8d99a6);pinta(P,cilH(.03,.034,.78).translate(0,.42,-.008),0x7a4a28);pinta(P,new THREE.BoxGeometry(.05,.42,.12).rotateX(.24).translate(0,-.15,-.045),0x7a4a28);pinta(P,new THREE.BoxGeometry(.054,.03,.13).rotateX(.24).translate(0,-.355,-.095),0xd6a545);for(const y of [.55,.78])pinta(P,cilH(.037,.037,.03).translate(0,y,.004),0xd6a545);pinta(P,new THREE.BoxGeometry(.03,.09,.05).translate(.028,.09,.02),0xc9d2da);};
ARMAS_L.cetro_sol=P=>{pinta(P,cilH(.02,.025,1.7).translate(0,.1,0),0x8c3a24);for(const y of [.18,-.14,.8])pinta(P,cilH(.034,.034,.05).translate(0,y,0),0xf0bc3e);pinta(P,cilH(.15,.15,.04,24).rotateX(1.571).translate(0,1.13,0),0xf0bc3e);pinta(P,new THREE.TorusGeometry(.15,.022,6,24).translate(0,1.13,0),0xffe08a);for(let i=0;i<12;i++){const a=i/12*6.283;pinta(P,new THREE.ConeGeometry(.032,i%2?.13:.2,4).translate(0,.23,0).rotateZ(-a).translate(0,1.13,0),i%2?0xffe08a:0xe8932c);}};
ARMAS_L.vara_mar=P=>{pinta(P,sup(8,26,(u,v,o)=>{const a=u*6.283,r=.024;o.set(Math.sin(a)*r+.018*Math.sin(v*18),-.75+v*1.7,Math.cos(a)*r+.018*Math.cos(v*18));}),0xe9dfd0);/* concha */for(let i=0;i<7;i++){const a=(i-3)*.33;pinta(P,bolaL(0,.14,0,.045,.17,.035).rotateZ(-a).translate(0,.98,0),i%2?0xffc9c2:0xfff0e4);}for(let i=0;i<5;i++)pinta(P,new THREE.ConeGeometry(.03,.3,4).scale(1,1,.3).rotateX(3).rotateY(i*1.26).translate(Math.sin(i*1.26)*.05,.8,Math.cos(i*1.26)*.05),i%2?0x2f8f5a:0x54b878);};
ARMAS_L.tridente=P=>{pinta(P,cilH(.024,.028,1.9).translate(0,.15,0),0x3a6a78);pinta(P,cilH(.045,.03,.14).translate(0,1.12,0),0xf0c04a);pinta(P,tubo([[-.17,1.52,0],[-.16,1.26,0],[0,1.17,0],[.16,1.26,0],[.17,1.52,0]],.024,20),0xf0c04a);for(const x of [-.17,0,.17])pinta(P,new THREE.ConeGeometry(.044,.2,4).translate(x,x?1.6:1.62,0),0xfff0b8);pinta(P,cilH(.018,.022,.36).translate(0,1.36,0),0xf0c04a);for(const y of [.2,-.18])pinta(P,cilH(.034,.034,.05).translate(0,y,0),0xf0c04a);};
const florH=(P,x,y,z,r,rx,ry,c=0xe0263f,c2=0xff6a70)=>{const M=g=>g.rotateX(rx).rotateY(ry).translate(x,y,z);for(let i=0;i<6;i++){const a=i/6*6.283;pinta(P,M(bolaL(0,r*.62,0,r*.3,r*.62,r*.12).rotateX(.55).rotateZ(-a)),i%2?c2:c);}for(let i=0;i<4;i++)pinta(P,M(cilH(r*.03,r*.03,r*.7,4).translate(0,r*.35,0).rotateX(1.2).rotateZ(i*1.57)),0xffd85a);pinta(P,M(bolaL(0,0,r*.12,r*.16)),0xffe27a);};
ARMAS_L.vara_flor=P=>{pinta(P,sup(8,22,(u,v,o)=>{const a=u*6.283,r=.026-.006*v;o.set(Math.sin(a)*r+.03*Math.sin(v*7),-.75+v*1.72,Math.cos(a)*r);}),0x4a8a3c);for(const [y,s] of [[.35,1],[.55,-1],[.75,1]])pinta(P,bolaL(0,.12,0,.04,.14,.014).rotateZ(-s*.9).translate(s*.02,y,0),0x6fb24a);florH(P,.02,1.02,.03,.21,.35,0);};
ARMAS_L.kultrun=P=>{/* escudo redondo de madera y cuero, con sus cuatro partes pintadas */pinta(P,cilH(.33,.27,.07,32).rotateX(1.571),0x7a4a28);pinta(P,cilH(.3,.3,.02,32).rotateX(1.571).translate(0,0,.042),0xf0e2c4);for(let i=0;i<4;i++){pinta(P,new THREE.BoxGeometry(.03,.29,.008).translate(0,.145,.055).rotateZ(i*1.571),0x8a3aa0);pinta(P,new THREE.CircleGeometry(.05,16).translate(.13,.13,.056).rotateZ(i*1.571),i%2?0xd84a3a:0x2f62c8);}pinta(P,new THREE.TorusGeometry(.315,.026,6,36),0xd8dee4);};

/* ---------- tocados ---------- */
GORROS_DET.quepi=(P,o)=>{const f=(r,y)=>(u,v,w)=>{const a=u*6.283;w.set(Math.sin(a)*r(v),y(v)+.05*Math.cos(a+3.14)*v,-.005+Math.cos(a)*r(v)*1.04);};pinta(P,sup(32,6,f(v=>.292-.03*v,v=>.4+.2*v)),o.c);pinta(P,sup(32,2,f(v=>.297-.004*v,v=>.4+.055*v)),o.c2);pinta(P,cilH(.262,.262,.012,32).rotateX(.18).translate(0,.6,-.005),o.c);pinta(P,new THREE.TorusGeometry(.263,.012,6,32).rotateX(1.571+.18).translate(0,.603,-.005),o.c2);
  pinta(P,sup(18,4,(u,v,w)=>{const a=(u-.5)*2.1;w.set(Math.sin(a)*(.29+.085*v),.41-.035*v,-.005+Math.cos(a)*(.3+.12*v));}),0x23222a);pinta(P,bolaL(0,.5,.285,.034,.034,.014),0xf0c04a);};
GORROS_DET.corona_sol=(P,o)=>{pinta(P,sup(48,3,(u,v,w)=>{const a=u*6.283;w.set(Math.sin(a)*.27,.375+v*.07,.004+Math.cos(a)*.279);}),0xc8362f);for(const y of [.375,.445])pinta(P,new THREE.TorusGeometry(1,.035,5,48).rotateX(1.571).scale(.272,.3,.281).translate(0,y,.004),0xf0bc3e);pinta(P,cilH(.078,.078,.022,24).rotateX(1.571).translate(0,.47,.287),0xf0bc3e);pinta(P,bolaL(0,.47,.3,.038,.038,.014),0xffe9a0);for(let i=0;i<9;i++){const a=(i-4)*.36;pinta(P,new THREE.ConeGeometry(.018,.085,4).translate(0,.115,0).rotateZ(-a).translate(0,.47,.287),i%2?0xe8932c:0xffd257);}};
GORROS_DET.corona_mar=P=>{for(let i=0;i<13;i++){const a=(i-6)*.27,x=Math.sin(a)*.268,z=Math.cos(a)*.276,h=.1+.05*(1-Math.abs(i-6)/6);if(i%2)pinta(P,bolaL(x,.43,z+.004,.024),0xfff6ea);else{for(let k=-1;k<=1;k++)pinta(P,bolaL(0,h*.5,0,.017,h*.5,.014).rotateZ(k*.45).rotateY(a).translate(x,.42,z),k?0xffa99c:0xffd6cc);}}pinta(P,new THREE.TorusGeometry(1,.05,5,48).rotateX(1.571).scale(.27,.3,.278).translate(0,.415,.004),0x2f9a7a);};
GORROS_DET.corona_flores=P=>{pinta(P,new THREE.TorusGeometry(1,.06,5,48).rotateX(1.571).scale(.272,.3,.28).translate(0,.43,.004),0x4a8a3c);for(let i=0;i<11;i++){const a=i/11*6.283,g=i%3===0;florH(P,Math.sin(a)*.285,.445,Math.cos(a)*.292,g?.105:.07,-.15,a,g?0xd8203a:0xf2f0e6,g?0xff6070:0xffd6dc);}};

/* ---------- prendas propias ---------- */
/* manto de piel: mechones por filas sobre los hombros */
PRENDAS.piel_hombros=(K,{c,c2,y0=1.2})=>{const co=new THREE.Color(),f=(a,v,o)=>{const s=Math.sin(a),q=Math.cos(a),as=Math.abs(s),k=Math.pow(v,.75);return o.set(s*(.12+.35*k*K.w),1.54-.06*as*v-(.33-.1*as)*Math.pow(v,1.3),-.02+q*(.12+.15*Math.sqrt(v)*K.w));},w=vec3();
  K.pon(sup(40,8,(u,v,o)=>f(u*6.283,1-v,o)),c2,PESO.poncho);for(let j=0;j<4;j++)for(let i=0;i<26;i++){const a=(i+(j%2)*.5)/26*6.283,v=.3+j*.22;f(a,v,w);const g=new THREE.ConeGeometry(.052,.17,4).rotateX(3.14-.35).rotateY(a).translate(w.x*1.04,w.y-.05,w.z*1.04);K.pon(g,co.set((i*7+j*3)%5<2?c2:c).getHex(),PESO.poncho);}};
/* hombreras de cuero con borde */
PRENDAS.hombrera=(K,{c,c2})=>{for(const [n,s] of K.lados)for(let i=0;i<3;i++)K.pon(K.tubo([{p:[s*(.2+i*.035),1.46-i*.05,-.026-i*.006],r:[.09,.1]},{p:[s*(.285+i*.035),1.425-i*.065,-.036-i*.006],r:[.125,.128]},{p:[s*(.345+i*.03),1.33-i*.065,-.046-i*.004],r:[.122,.12]}],{lado:vec3(0,0,1),nv:5}),i%2?c2:c,PESO.brazo(n));};
PRENDAS.brazalete=(K,{c,c2})=>{for(const [n,s] of K.lados)K.pon(K.tubo([{p:[s*.505,.99,-.044],r:[.066,.066]},{p:[s*.508,.98,-.043],r:[.078,.077]},{p:[s*.555,.89,-.022],r:[.068,.069]},{p:[s*.56,.88,-.02],r:[.05,.052]}],{lado:vec3(0,0,1),nv:9}),(p,i)=>new THREE.Color(altoQ(p,i)>.965||altoQ(p,i)<.905?c2:c),PESO.brazo(n));};
/* collar ancho de placas */
PRENDAS.collar=(K,{c,c2})=>{const n=22;for(let j=0;j<2;j++)for(let i=0;i<n;i++){const a=(i+.5*j)/n*6.283,y=1.44-j*.055,[w,d,z]=K.en(y,.03);K.pon(bolaL(Math.sin(a)*w,y,z+Math.cos(a)*d,.027,.038,.016),(i+j)%2?c:c2,PESO.pecho);}};
/* capa que cae por la espalda */
PRENDAS.capa=(K,{c,borde,largo=1})=>{K.pon(supL(30,16,(u,v,o)=>{const t=1-v,g=1.75+u*2.78,y=1.46-1.06*largo*t,s=Math.sin(g),q=Math.cos(g);o.set(s*(.2+.17*Math.sqrt(t)*K.w+.015*Math.sin(u*25)*t),y+.02*Math.sin(u*12)*t,-.03+q*(.13+.17*t+.02*Math.sin(u*25)*t));}),(p,i)=>new THREE.Color(altoQ(p,i)<1.46-1.06*largo+.09?borde:c),p=>p.y>.95?[['chest',1]]:(L=>[...PESO.falda(p).map(([b,w])=>[b,w*L]),['spine',1-L]])(paso(.98,.6,p.y)*.85));};
/* bigotes de lobo marino */
PRENDAS.bigotes=K=>{for(const s of [-1,1])for(let i=0;i<3;i++)K.pon(tubo([[s*.05,1.79-i*.014,.262],[s*.15,1.785-i*.03,.29],[s*.25,1.76-i*.05,.25]],.0055,8),0xfff2cc,()=>[['head',1]]);};

const HM={ojos:0x3c2214,piel:0xc4835a};
/* pintados: salen de las láminas de quien dirige el juego */
const PINTADOS={lautaro:{h:2.05,at:'1H_Melee_Attack_Stab',alza:-.1,sep:.16},alicanto:{h:2.05,at:'Spellcast_Shoot',sep:.2,ave:1},
  caupolican:{h:2.26,arma:1.2,at:'1H_Melee_Attack_Chop',alza:-.25,sep:.2},janequeo:{h:1.94,at:'1H_Melee_Attack_Stab',alza:-.1,sep:.18},rodriguez:{h:2.02,at:'1H_Melee_Attack_Slice_Diagonal',sep:.12},huillac:{h:1.96,at:'Spellcast_Shoot',alza:-.12,sep:.18},
  candelaria:{h:2.0,at:'Spellcast_Shoot',fusil:1,sep:.14},ananuca:{h:1.98,arma:1.9,at:'Spellcast_Shoot',alza:-.12,sep:.18},pincoya:{h:2.0,at:'Spellcast_Shoot',alza:-.12,sep:.2},millalobo:{h:2.0,at:'1H_Melee_Attack_Stab',alza:-.1,sep:.2,nada:2}},FUEGO={roca:1,copihue:1,cherufe:1,anchimallen:2};
/* criaturas de la selva con cuerpo de persona */
Object.assign(PINTADOS,{anchimallen:{h:1.7,at:'Spellcast_Shoot',sep:.12,flota:1,alza:-.12},cherufe:{h:2.35,at:'1H_Melee_Attack_Chop',sep:.2}});
const HEROES={
  lautaro:fichaL({h:1.9,weapon:'lanza_toki',alza:-0.12,at:'1H_Melee_Attack_Stab'},{cuerpo:{edad:'adulto',ancho:1.14,mujer:0},cara:caraL(HM.piel,HM.ojos,3,2,1,3,0),pelo:{estilo:'melena',color:0x2a2628,largo:0},gorro:{gorro:'trarilonko_ancho',ancho:1.06},
    ropa:[['piel',{brazo:2}],['camisa',{c:0xb23a2a,c2:0xf0e2c4,manga:'nada',escote:1}],['pantalon',{c:0x4a3a34,c2:0x4a3a34,largo:'metido'}],['pretina',{c:0x4a3a34}],['calzado',{c:0x7e5838,c2:0xc8a06a,tipo:'bota'}],['coleto',{c:0x7c4a2c,c2:0xe0b45a}],['faja',{c:0xb3262f,c2:0xf6f0e0}],['piel_hombros',{c:0xc89a62,c2:0x9a6c40}],['brazalete',{c:0x7c4a2c,c2:0xe0b45a}]]}),
  janequeo:fichaL({h:1.84,weapon:'macana',shield:'kultrun',at:'1H_Melee_Attack_Slice_Horizontal'},{cuerpo:{edad:'adulto',ancho:1.08,mujer:1},cara:caraL(HM.piel,HM.ojos,1,3,1,3,1),pelo:{estilo:'trenzas_largas',color:0x2a2426,cinta:0xb97ae8},gorro:{gorro:'trarilonko_plata',ancho:1.02},aros:0xdfe5ea,
    ropa:[['piel',{brazo:2}],['kupam',{c:0x33303c,borde:0x9a62d8}],['ikulla',{c:0x6e44b4,borde:0xf0c95a}],['plata',{}],['calzado',{c:CUL,c2:0x8c5a38,tipo:'bota'}],['hombrera',{c:0x7c4a2c,c2:0xd8dee4}],['brazalete',{c:0xb8c2cc,c2:0xeaf0f4}]]}),
  rodriguez:{...HISTORICOS.rodriguez,h:1.86,cal:.42,weapon:'sable',shield:undefined,at:'1H_Melee_Attack_Slice_Diagonal',liso:{...HISTORICOS.rodriguez.liso,ropa:[...HISTORICOS.rodriguez.liso.ropa.filter(q=>q[0]!=='calzado'),['calzado',{c:NEGL,c2:0x5a3a2a,tipo:'bota'}],['capa',{c:0x24305a,borde:0xd9a93e,largo:.92}]]}},
  caupolican:fichaL({h:1.98,weapon:'tronco',alza:-0.5,at:'1H_Melee_Attack_Chop'},{cuerpo:{edad:'adulto',ancho:1.3,mujer:0},cara:caraL(0xb87850,HM.ojos,3,3,4,3,2),pelo:{estilo:'melena',color:0x241f22,largo:1},gorro:{gorro:'trarilonko_tejido',ancho:1.06},
    ropa:[['piel',{brazo:2}],['camisa',{c:0x6a4a34,c2:0xe0c088,manga:'nada',escote:0}],['pantalon',{c:0x5a4434,c2:0x5a4434,largo:'metido'}],['pretina',{c:0x5a4434}],['calzado',{c:0x6a4428,c2:0xb5762e,tipo:'bota'}],['coraza',{c:0x9a642e,borde:0xe0aa4a}],['faja',{c:0xb5762e,c2:0xf6e6c0}],['piel_hombros',{c:0x5a4438,c2:0x3e2f2a}],['brazalete',{c:0x6a4428,c2:0xe0aa4a}]]}),
  candelaria:fichaL({h:1.82,weapon:'fusil',alza:-0.45,at:'Spellcast_Shoot'},{cuerpo:{edad:'adulto',ancho:1.04,mujer:1},cara:caraL(0xd69a6c,0x4a2a16,1,2,1,3,1),pelo:{estilo:'trenza',color:0x33241c},gorro:{gorro:'quepi',c:0x2c55a4,c2:0xc8323a},
    ropa:[['piel',{brazo:1,pierna:0}],['camisa',{c:BL_L,c2:0x24222a,manga:'larga',escote:0}],['falda',{c:0xb8323e,c2:0x8a222c,franja:0xf0c04a,y1:.3,vuelo:.9}],['calzado',{c:NEGL,c2:0x201c22,tipo:'bota'}],['uniforme',{c:0x2c55a4,vivos:0xc8323a,solapa:0xc8323a,hombreras:1}],['correaje',{}],['cinturon',{c:0xf6f2ea,e:.036}]]}),
  huillac:fichaL({h:1.84,weapon:'cetro_sol',alza:-0.15,luz:[1.13,.075,0xffd45a],at:'Spellcast_Shoot'},{cuerpo:{edad:'adulto',ancho:1,mujer:1},cara:caraL(0xc98d62,0x3c2214,1,1,1,3,1),pelo:{estilo:'trenzas_largas',color:0x2a2224},gorro:{gorro:'corona_sol'},aros:OROL,
    ropa:[['piel',{brazo:2,pierna:0}],['vestido',{c:0xd8542a,borde:0xf0bc3e,manga:'nada'}],['calzado',{c:0xd9a23c,c2:0x8c5a38}],['fajin3',{c:[0xf0bc3e,0x8a2a3a,0xf0bc3e]}],['collar',{c:0xf0bc3e,c2:0x2fa89a}],['capa',{c:0x9a2438,borde:0xf0bc3e,largo:.95}],['brazalete',{c:0xf0bc3e,c2:0xffe08a}]]}),
  pincoya:fichaL({h:1.84,weapon:'vara_mar',alza:-0.15,luz:[1.0,.06,0x7af0e6],at:'Spellcast_Shoot'},{cuerpo:{edad:'adulto',ancho:1,mujer:1},cara:caraL(0xf0c4a0,0x1f8f8a,0,0,1,3,4),pelo:{estilo:'melena_suelta',color:0xd89a3c},gorro:{gorro:'corona_mar'},aros:0xfff0e4,
    ropa:[['piel',{brazo:2,pierna:0}],['vestido',{c:0x1fa39c,borde:0xbff4e6,manga:'nada'}],['calzado',{c:0x2f8f5a,c2:0x1f6a4a}],['fajin3',{c:[0x2f8f5a,0x54b878,0x2f8f5a]}],['collar',{c:0xfff0e4,c2:0xffa99c}],['capa',{c:0x1a7f98,borde:0xe8fff8,largo:1}],['brazalete',{c:0x2f9a7a,c2:0xbff4e6}]]}),
  millalobo:fichaL({h:1.94,weapon:'tridente',alza:-0.12,luz:[1.17,.05,0xffd45a],at:'1H_Melee_Attack_Stab'},{cuerpo:{edad:'adulto',ancho:1.24,mujer:0},cara:caraL(0xd6a468,0x2a6a78,3,3,1,3,2,0,'barba'),pelo:{estilo:'melena',color:0xd8a038,largo:1},
    ropa:[['piel',{brazo:2,pierna:0}],['camisa',{c:0xc08a34,c2:0xf0d088,manga:'nada',escote:0}],['pantalon',{c:0x1f6a80,c2:0x1f6a80,largo:'metido'}],['pretina',{c:0x1f6a80}],['calzado',{c:0x2a4a5a,c2:0xf0c04a,tipo:'bota'}],['coraza',{c:0x2a8a9a,borde:0xf0c04a}],['faja',{c:0xf0c04a,c2:0xfff0b8}],['piel_hombros',{c:0xe0b050,c2:0xb07a2a}],['brazalete',{c:0x2a8a9a,c2:0xf0c04a}],['bigotes',{}]]}),
  ananuca:fichaL({h:1.82,weapon:'vara_flor',alza:-0.15,luz:[1.03,.05,0xffd45a],at:'Spellcast_Shoot'},{cuerpo:{edad:'adulto',ancho:1,mujer:1},cara:caraL(0xd69a6c,0x4a2a16,0,1,1,3,4),pelo:{estilo:'melena_suelta',color:0x33221e},gorro:{gorro:'corona_flores'},aros:0xffd85a,
    ropa:[['piel',{brazo:2,pierna:0}],['vestido',{c:0xd62a44,borde:0xffd0c4,manga:'globo'}],['calzado',{c:0x4a8a3c,c2:0x2f5a2a}],['fajin3',{c:[0x4a8a3c,0x7ac05a,0x4a8a3c]}],['chal',{c:0xf2a0a4}],['brazalete',{c:0x4a8a3c,c2:0xffd85a}]]})
};
/* ===== figuras.js ===== */
/* =========================================================
   FIGURAS PINTADAS: personajes hechos desde las láminas de quien dirige el juego (horno/imagen.py). Usan el mismo esqueleto y las mismas animaciones,
   con cada hueso movido al lugar que tiene en la lámina.
   ========================================================= */
const FIGURAS={},b64=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const GRAD_PINT=(()=>{const n=64,d=new Uint8Array(n);for(let i=0;i<n;i++){const t=clamp((i/(n-1)-.42)/.3,0,1);d[i]=118+137*t*t*(3-2*t);}const t=new THREE.DataTexture(d,n,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;})();
const geoFig=q=>{const g=new THREE.BufferGeometry(),p=b64(q.p,Int16Array),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/8000;g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(b64(q.n,Int8Array),3,true));g.setAttribute('uv',new THREE.BufferAttribute(b64(q.t,Uint16Array),2,true));g.setIndex(new THREE.BufferAttribute(b64(q.i,Uint16Array),1));return g;};
/* la lámina ya trae luces y sombras: aquí solo se suma un borde cálido y el fuego propio */
const matPint=(map,fuego,brillo=1)=>{const m=new THREE.MeshToonMaterial({map,gradientMap:GRAD_PINT});m.userData.antes=s=>{CO.telaGLSL(m,s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`${fuego===2?'outgoingLight+=diffuseColor.rgb*vec3(.1,.16,.24);':fuego?'vec3 cp=diffuseColor.rgb;float fg=smoothstep(.55,.95,cp.r)*smoothstep(.13,.3,cp.g)*smoothstep(.35,.7,cp.r-cp.b);outgoingLight+=cp*fg*2.6;':''}
  float bo=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.);outgoingLight+=(diffuseColor.rgb*.7+vec3(.1,.08,.05))*bo*${brillo.toFixed(2)};outgoingLight*=${fuego===2?".66":".78"};outgoingLight=max(mix(vec3(dot(outgoingLight,vec3(.3,.59,.11))),outgoingLight,1.16),0.);
  #include <opaque_fragment>`);};m.onBeforeCompile=m.userData.antes;m.customProgramCacheKey=()=>'pint'+(fuego||0)+brillo+(m.userData.uTela?'t':'');return m;};
/* figuras realistas: la luz del juego sí las modela, con relieve y brillo propios (horno/mapas.py) */
const REALES={lautaro:'lautaror',caupolican:'caupolicanr',janequeo:'janequeor',rodriguez:'rodriguezr',candelaria:'candelariar',huillac:'huillacr',pincoya:'pincoyar',ananuca:'ananucar',millalobo:'millalobor',alicanto:'alicantor',cherufe:'cherufer',piuchen:'piuchenr',basilisco:'basiliscor',camahueto:'camahuetor',roca:'rocar',copihue:'copihuer',cangrejo:'cangrejor',caballito:'caballitor',trentren:'trentrenr',kaikai:'kaikair',anchimallen:'anchimallenr',chonchon:'chonchonr',cuero:'cueror',carbunclo:'carbunclor',huallepen:'huallepenr',colocolo:'colocolor',guirivilo:'guirivilor'}; /* personaje: figura. Para volver a la anterior basta quitarlo de aquí (y su regla en colas.js) */
const TONO_R={colocolo:0xb0a090,huallepen:0xa8a89c,guirivilo:0xb8a090,carbunclo:0xb8a898,trentren:'#b9b9b0',alicanto:0xd2ab72,basilisco:0xb08a80,camahueto:0xb8c4b8}; /* láminas claras: se oscurecen para que no se laven con el sol */
/* memoria del celular: las láminas se achican al cargarlas, y las que no se usan se sueltan (vuelven solas cuando hacen falta) */
const LAMINAS=[];
async function lamina(url){const t=await new THREE.TextureLoader().loadAsync(url);let q=t;if(LOW){const i=t.image,c=document.createElement('canvas'),k=Math.min(1,.62);c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);q=new THREE.CanvasTexture(c);t.image=null;}LAMINAS.push(q);return q;}
const soltarLaminas=()=>{for(const t of LAMINAS)t.dispose();};
const matReal=(map,normalMap,roughnessMap,fuego)=>{const m=new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:1,metalness:0,envMapIntensity:.4});m.normalScale.set(1.1,1.1);
  m.userData.antes=s=>{CO.telaGLSL(m,s);
  /* costura: en los costados se funde la pintura del frente con la de la espalda */
  s.vertexShader='attribute vec2 uvB;attribute float mezB;varying vec3 vCos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCos=vec3(uvB,mezB);');
  s.fragmentShader='varying vec3 vCos;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.58,1.,roughnessFactor);').replace('#include <map_fragment>','#include <map_fragment>\nif(vCos.z>.004)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vCos.xy).rgb,vCos.z);').replace('#include <opaque_fragment>',`float bo=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.5);outgoingLight+=(diffuseColor.rgb*.8+vec3(.03,.026,.02))*bo*.45;outgoingLight=max(outgoingLight,diffuseColor.rgb*.85);${fuego?'{float la=smoothstep(.22,.6,diffuseColor.r-diffuseColor.b)*smoothstep(.3,.7,diffuseColor.r);outgoingLight=mix(outgoingLight,diffuseColor.rgb*2.4,la);}':''}
  #include <opaque_fragment>`);};m.onBeforeCompile=m.userData.antes;m.customProgramCacheKey=()=>'real'+(m.userData.uTela?'t':'')+(fuego?'f':'');return m;};
/* Alicanto: plumas de metal. El dorado refleja el cielo, un destello le recorre el cuerpo y los ojos alumbran (OJOS_A: dónde están en la lámina, de frente; el ojo de la vista de lado no se enciende porque caería al costado del otro) */
const OJOS_A=[[.1594,.9],[.2022,.9]];
function dorar(m){m.metalness=.38;m.envMapIntensity=1;const antes=m.userData.antes,cl=m.customProgramCacheKey;m.userData.antes=m.onBeforeCompile=s=>{antes(s);const ti=m.userData.uTela?'uTela.x':'0.';if(m.userData.uTela)s.fragmentShader='uniform vec4 uTela;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('void main() {',`float ojoA(vec2 u){float d=9.;${OJOS_A.map(o=>`d=min(d,length((u-vec2(${o[0]},${o[1]}))*vec2(1.82,1.)));`).join('')}return 1.-smoothstep(.006,.0125,d);}\nvoid main() {`)
  .replace('#include <opaque_fragment>',`{float lz=dot(outgoingLight,vec3(.4,.5,.1));outgoingLight=mix(outgoingLight,lz*vec3(1.8,1.02,.14),.62*smoothstep(.03,.2,diffuseColor.r-diffuseColor.b));float or=smoothstep(.1,.45,diffuseColor.r-diffuseColor.b),ba=pow(max(0.,sin(vViewPosition.y*2.2+vViewPosition.x*.9+${ti}*1.7)),22.);outgoingLight+=diffuseColor.rgb*vec3(1.5,1.15,.5)*or*(.12+ba*1.1);outgoingLight=mix(outgoingLight,vec3(2.6,1.35,.22),ojoA(vMapUv)*(1.-vCos.z));}\n#include <opaque_fragment>`);};m.customProgramCacheKey=()=>cl()+'oro';}
const ORDEN_H=['hips','spine','chest','head','upperarmr','lowerarmr','wristr','handr','upperarml','lowerarml','wristl','handl','upperlegr','lowerlegr','footr','upperlegl','lowerlegl','footl'];
async function cargarFigura(k,{fuego}={}){
  const f=REALES[k]||k,[J,img]=await Promise.all([fetch('v6/fig/'+f+'.json').then(r=>r.json()),lamina('v6/fig/'+f+'.jpg')]);img.colorSpace=THREE.SRGBColorSpace;img.anisotropy=4;
  for(const s of 'lr')J.joint['wrist'+s]=J.joint['hand'+s].map((v,i)=>v*.8+J.joint['lowerarm'+s][i]*.2);
  const root=SkeletonUtils.clone(MODELS.Vecino.scene);root.updateMatrixWorld(true);const malla=[];root.traverse(o=>{if(o.isMesh)malla.push(o);});for(const m of malla)m.removeFromParent();
  const v=new THREE.Vector3();for(const n of ORDEN_H){const b=root.getObjectByName(n);v.set(...J.joint[n]);b.parent.updateWorldMatrix(true,false);b.position.copy(b.parent.worldToLocal(v));b.updateMatrixWorld(true);}
  for(const n of ['alal','alar'])if(J.joint[n]){const b=new THREE.Bone(),c=root.getObjectByName('chest');b.name=n;c.add(b);b.position.copy(c.worldToLocal(v.set(...J.joint[n])));b.quaternion.copy(c.getWorldQuaternion(new THREE.Quaternion()).invert());b.updateMatrixWorld(true);}
  const g=geoFig(J.cuerpo);g.setAttribute('skinIndex',new THREE.BufferAttribute(b64(J.cuerpo.wi,Uint8Array),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(b64(J.cuerpo.ww,Uint8Array),4,true));
  MODELS[k]={scene:root};SUELO[k]=0;if(!DETALLADOS.includes(k))DETALLADOS.push(k);ACC[k]=[];
  let mat;if(REALES[k]){g.setAttribute('uvB',new THREE.BufferAttribute(b64(J.cuerpo.t1,Uint16Array),2,true));g.setAttribute('mezB',new THREE.BufferAttribute(b64(J.cuerpo.mz,Uint8Array),1,true));const [n,r]=await Promise.all(['_n','_r'].map(q=>lamina('v6/fig/'+f+q+'.jpg')));n.anisotropy=r.anisotropy=img.anisotropy=8;mat=matReal(img,n,r,fuego&&k!=='copihue');if(SUBDITOS[k]){mat.normalScale.set(.6,.6);mat.envMapIntensity=.25;}if(TONO_R[k])mat.color.set(TONO_R[k]);}else mat=matPint(img,fuego);CO.prepararTela(k,g,mat);if(k==='alicanto'&&REALES[k])dorar(mat);
  const arma=J.arma&&geoFig(J.arma);if(arma)arma.setAttribute('tela',new THREE.BufferAttribute(new Float32Array(arma.attributes.position.count*4),4)); /* el arma no ondula como la ropa */
  return FIGURAS[k]={J,g,mat,root,arma};}
/* pisar firme: las animaciones comunes dan saltos muy altos para estas piernas. Se mide el punto más bajo del cuerpo en cada momento y se baja la cadera; queda solo una parte del rebote. */
function pisar(k,n,rebote=0){const c=clipDe(k,n),i=c.tracks.findIndex(t=>t.name==='hips.position');if(i<0||c.pisa)return;c.pisa=1;const F=FIGURAS[k],root=SkeletonUtils.clone(F.root),B=F.J.huesos.map(q=>root.getObjectByName(q));root.updateMatrixWorld(true);const inv=B.map(b=>b.matrixWorld.clone().invert()),M=B.map(()=>new THREE.Matrix4()),P=F.g.attributes.position,I=F.g.attributes.skinIndex,W=F.g.attributes.skinWeight,mx=new THREE.AnimationMixer(root),v=new THREE.Vector3(),hip=root.getObjectByName('hips'),N=24,T=[],Y=[],pie=['footl','footr'].map(q=>root.getObjectByName(q));let cx=0,cz=0;mx.clipAction(c).play();
  for(let q=0;q<=N;q++){const t=c.duration*q/N;mx.setTime(Math.min(t,c.duration-1e-4));root.updateMatrixWorld(true);B.forEach((b,j)=>M[j].multiplyMatrices(b.matrixWorld,inv[j]));for(const q of pie){if(q){q.getWorldPosition(v);cx+=v.x/2/(N+1);cz+=v.z/2/(N+1);}}let m=9;for(let j=0;j<P.count;j+=2){let y=0;v.fromBufferAttribute(P,j);for(let h=0;h<4;h++){const w=W.getComponent(j,h);if(!w)continue;const e=M[I.getComponent(j,h)].elements;y+=w*(e[1]*v.x+e[5]*v.y+e[9]*v.z+e[13]);}if(y<m)m=y;}T.push(t);Y.push(hip.position.x,hip.position.y-m*(1-rebote),hip.position.z);}
  /* los pies quedan al centro del aro (el tobillo va un poco atrás de la punta) */cz+=.09;for(let q=0;q<Y.length;q+=3){Y[q]-=cx;Y[q+2]-=cz;}
  mx.stopAllAction();c.tracks[i]=new THREE.VectorKeyframeTrack('hips.position',T,Y);}
/* personaje pintado con la misma forma de usarse que Char */
function charPintado(def){const F=FIGURAS[def.model],ch=Object.create(Char.prototype),root=SkeletonUtils.clone(F.root);root.updateMatrixWorld(true);const B=[...F.J.huesos,'wristl','wristr'].map(n=>root.getObjectByName(n)),m=new THREE.SkinnedMesh(F.g,F.mat);root.add(m);m.bind(new THREE.Skeleton(B),new THREE.Matrix4());m.castShadow=true;m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.1,0),2.2);
  const som=[m];if(F.arma){const a=new THREE.Mesh(F.arma,F.mat);a.castShadow=true;if(def.arma)a.scale.set(def.arma*1.15,def.arma,def.arma*1.15);root.getObjectByName('handslotr').add(a);som.push(a);}
  root.scale.setScalar(def.h/F.J.talla);const g=new THREE.Group();g.add(root);
  Object.assign(ch,{def,root,g,som,outs:[],meshes:[],pares:[],finas:[],salta:1,nT:0,dT:0,acts:{},cur:null,curName:'',lock:0,base:'Idle',pintado:1,mixer:new THREE.AnimationMixer(root),alas:['alar','alal'].map(n=>root.getObjectByName(n)).filter(Boolean)});ch.alas=ch.alas.map((b,i)=>({b,s:i?1:-1,q:b.quaternion.clone()}));prepararBrazos(ch);ch.play('Idle');return ch;}
const eZ=new THREE.Vector3(0,0,1),eY=new THREE.Vector3(0,1,0),qW=new THREE.Quaternion();
function aletear(ch,t,anda,golpe){if(ch.def.ave)return plegar(ch,t,anda,golpe);const w=Math.sin(t*(2.6+anda*7));for(const {b,s,q} of ch.alas)b.quaternion.copy(q).multiply(qW.setFromAxisAngle(eZ,s*(.1+w*(.09+.26*anda)+golpe*.75))).multiply(qW.setFromAxisAngle(eY,s*(.12+.2*anda-golpe*.5)));}

/* criaturas y serpientes (horno/criaturas.py): piezas sueltas que se mueven como las demás criaturas del juego */
const CRIATURAS={};
async function cargarCriatura(k){const f=REALES[k]||k,t=n=>lamina('v6/fig/'+f+n+'.jpg'),[J,img,no,ru]=await Promise.all([fetch('v6/fig/'+f+'.json').then(r=>r.json()),t(''),REALES[k]&&t('_n'),REALES[k]&&t('_r')]);img.colorSpace=THREE.SRGBColorSpace;img.anisotropy=no?8:4;
  CRIATURAS[k]={mat:no?matReal(img,no,ru):matPint(img,k==='chonchon'?2:false,.3),partes:J.partes.map(q=>({t:q.t,v:q.v,padre:q.padre,g:geoFig({...q,t:q.t2}).scale(J.esc,J.esc,J.esc)}))};
  const C=CRIATURAS[k];if(TONO_R[k])C.mat.color.set(TONO_R[k]);const p0=C.partes[0].g;CO.prepararTela(k,p0,C.mat);if(p0.attributes.tela)for(const q of C.partes)if(!q.g.attributes.tela)q.g.setAttribute('tela',new THREE.BufferAttribute(new Float32Array(q.g.attributes.position.count*4),4)); /* sin esto las patas se separan del cuerpo */if(CO.esSerpiente(k))C.serp=CO.prepararSerpiente(k,p0);}
/* ===== ayudantes.js ===== */
/* =========================================================
   SÚBDITOS DE LAS SENDAS. Tierra: guardián de roca (cerca) y espíritu del copihue (lejos). Mar: cangrejo guerrero (cerca) y caballito de mar (lejos).
   Cada uno es una sola malla. Sus movimientos se guardan en una textura y todos los iguales se dibujan de una vez.
   ========================================================= */
const SUBDITOS={roca:{h:1.62,at:'1H_Melee_Attack_Chop'},copihue:{h:1.6,at:'Throw'},cangrejo:{h:1.55,at:'1H_Melee_Attack_Slice_Diagonal'},caballito:{h:1.6,at:'Spellcast_Shoot',flota:1}};
const CUADROS=16;
function mallaSubdito(k){const S=SUBDITOS[k],F=FIGURAS[k],geo=F.g,root=SkeletonUtils.clone(F.root);root.updateMatrixWorld(true);const B=F.J.huesos.map(n=>root.getObjectByName(n)),sk={skeleton:new THREE.Skeleton(B)};
  /* tres movimientos, uno tras otro: quieto, caminar, atacar */
  const nB=B.length,D=new Float32Array(nB*3*4*CUADROS*3),mx=new THREE.AnimationMixer(root),M=new THREE.Matrix4();let f=0;const fg={root,def:{model:k,...S},antes:[]};
  for(const cn of ['Idle',S.flota?'Idle':'Running_A',S.at]){const c=clipDe(k,cn===S.at?'Idle':cn),a=mx.clipAction(c);mx.stopAllAction();a.reset().play();for(let q=0;q<CUADROS;q++,f++){for(const [b,q0] of fg.antes.reverse())b.quaternion.copy(q0);fg.antes=[];root.position.set(0,0,0);mx.setTime(cn===S.at?0:c.duration*q/CUADROS);if(cn===S.at)golpear(fg,GOLPES[FORMA[k][0]],FIN_GOLPE*(q+.5)/CUADROS,S.flota?0:1);root.updateMatrixWorld(true);
      B.forEach((b,i)=>{M.multiplyMatrices(b.matrixWorld,sk.skeleton.boneInverses[i]);const e=M.elements,o=(f*nB+i)*12;for(let r=0;r<3;r++)for(let c1=0;c1<4;c1++)D[o+r*4+c1]=e[c1*4+r];});}}
  const tex=new THREE.DataTexture(D,nB*3,CUADROS*3,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;return{geo,tex,S,F};}
const HUESOS_GLSL=`attribute vec4 skinIndex;attribute vec4 skinWeight;attribute float cuadro;uniform highp sampler2D huesos;
mat4 hu(float i){int x=int(i)*3,y=int(cuadro);vec4 a=texelFetch(huesos,ivec2(x,y),0),b=texelFetch(huesos,ivec2(x+1,y),0),c=texelFetch(huesos,ivec2(x+2,y),0);return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}
mat4 piel(){return hu(skinIndex.x)*skinWeight.x+hu(skinIndex.y)*skinWeight.y+hu(skinIndex.z)*skinWeight.z+hu(skinIndex.w)*skinWeight.w;}`;
const conHuesos=(m,tex)=>{const antes=m.userData.antes,cl=k=>'huesos'+k;m.onBeforeCompile=s=>{antes&&antes(s);s.uniforms.huesos={value:tex};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HUESOS_GLSL).replace('#include <beginnormal_vertex>','mat4 PM=piel();\n#include <beginnormal_vertex>\nobjectNormal=mat3(PM)*objectNormal;').replace('#include <begin_vertex>',(m.isMeshDepthMaterial?'mat4 PM=piel();\n':'')+'#include <begin_vertex>\ntransformed=(PM*vec4(transformed,1.)).xyz;');};const cla=m.customProgramCacheKey();m.customProgramCacheKey=()=>cl(m.isMeshDepthMaterial?'s':cla);return m;};
const TOPE=48,TANDAS={};
function tanda(k){if(TANDAS[k])return TANDAS[k];const {geo,tex,S,F}=mallaSubdito(k),m=new THREE.InstancedMesh(geo,conHuesos(F.mat,tex),TOPE),cu=new THREE.InstancedBufferAttribute(new Float32Array(TOPE),1);cu.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('cuadro',cu);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.customDepthMaterial=conHuesos(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),tex);m.frustumCulled=false;m.castShadow=true;m.count=0;return TANDAS[k]={m,cu,S,e:S.h/F.J.talla,n:0};}
const cuadroDe=(t,anda,golpe)=>golpe>.02?CUADROS*2+Math.min(CUADROS-1,(1-golpe)*CUADROS|0):anda>.4?CUADROS+((t*1.45%1)*CUADROS|0):(t*.8%1)*CUADROS|0;
const tandas={tanda,cuadroDe,claves:Object.keys(SUBDITOS),
  /* o: objeto liviano con posición, giro y tamaño */
  pon(k,o,t,anda,golpe){const T=tanda(k),i=T.n;if(i>=TOPE)return;T.n++;o.updateMatrix();const e=T.m.instanceMatrix.array,a=o.matrix.elements,f=i*16;for(let q=0;q<16;q++)e[f+q]=a[q]*(q<12?T.e:1);if(T.S.flota)e[f+13]+=.07+.05*Math.sin(t*3);T.cu.array[i]=cuadroDe(t,anda,golpe);},
  volcar(t=0){for(const k in TANDAS){const T=TANDAS[k];CO.moverTela(FIGURAS[k].mat,t,0,0);T.m.count=T.n;T.m.visible=T.n>0;if(T.n){T.m.instanceMatrix.needsUpdate=T.cu.needsUpdate=true;}T.n=0;}}};
/* ===== cierra.js ===== */
const abre=n=>fetch('v6/'+n+'.json').then(r=>{if(!r.ok)throw new Error('No se pudo cargar '+n);return r.json();}).then(j=>new Promise((res,rej)=>loader.parse(Uint8Array.from(atob(j.glb),c=>c.charCodeAt(0)).buffer,'',g=>{MODELS[n]=g;if(n==='Knight')for(const a of g.animations)CLIPS[a.name]=a;res();},rej)));
await Promise.all(['Knight','Vecino'].map(abre));
await Promise.all([...['camahueto','piuchen','trentren','kaikai','basilisco','cuero','chonchon','carbunclo','huallepen','colocolo','guirivilo'].map(cargarCriatura),...['roca','copihue','cangrejo','caballito',...Object.keys(PINTADOS)].map(k=>cargarFigura(k,{fuego:FUEGO[k]}))]);for(const k in PINTADOS)PINTADOS[k].model=k;Object.assign(HEROES,PINTADOS);
for(const k in FIGURAS){pisar(k,'Idle');pisar(k,'Running_A',.25);pisar(k,(PINTADOS[k]||SUBDITOS[k]).at);}
const ESFERA=new THREE.SphereGeometry(1,12,8);
/* un personaje de este juego: g es lo que se pone en la escena */
function crear(k,{alta=false}={}){const def=alta?{...HEROES[k],cal:.85}:HEROES[k],ch=FIGURAS[def.model]?charPintado(def):new Char(def);ch.g.removeFromParent();
  const cab=ch.root.getObjectByName('cabeza');if(cab)cab.scale.multiplyScalar(.9);
  if(def.luz){const [y,r,c]=def.luz,m=new THREE.Mesh(ESFERA,new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.8)}));m.scale.setScalar(r);m.position.y=y;ch.luz=m;ch.root.getObjectByName('handslotr').add(m);}
  if(def.fusil){const m=ch.fus=ch.root.getObjectByName('handslotr').children[0];ch.root.add(m);m.scale.set(1.45,1,1.6);ch.antes=[];}
  ch.arma=def.alza&&ch.root.getObjectByName('handslotr').children;if(ch.arma&&!ch.arma.length)ch.arma=null;return ch;}
/* las armas largas van en alto, con la punta hacia arriba y adelante; al atacar vuelven a seguir la mano */
const qA=new THREE.Quaternion(),qB=new THREE.Quaternion(),qE=new THREE.Euler();
function alzar(ch,dt,anda){const q=0;ch.alza=ch.alza===undefined||!dt?1-q:ch.alza+((1-q)-ch.alza)*Math.min(1,dt*20);const s=ch.arma[0].parent;s.updateWorldMatrix(true,false);s.getWorldQuaternion(qA).invert();ch.g.getWorldQuaternion(qB);qA.multiply(qB).multiply(qB.setFromEuler(qE.set(-ch.def.alza+anda*.3,0,.22)));
  for(const m of ch.arma){m.y0??=m.position.y;m.quaternion.identity().slerp(qA,ch.alza);m.position.set(0,m.y0,0).applyQuaternion(m.quaternion);}}
/* fusil a dos manos: el arma se pone en el espacio del cuerpo (cruzada al pecho, o apuntando al disparar) y los brazos la alcanzan */
const fA=new THREE.Vector3(),fB=new THREE.Vector3(),fC=new THREE.Vector3(),fD=new THREE.Vector3(),fE=new THREE.Vector3(),fP=new THREE.Vector3(),fQ=new THREE.Quaternion(),fR=new THREE.Quaternion(),fM=new THREE.Matrix4();
const poseFusil=(x,y,p)=>({q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.normalize(),y.normalize(),x.clone().cross(y))),p}),v3=(...a)=>new THREE.Vector3(...a);
const CRUZADO=poseFusil(v3(-.8,.6,0),v3(.6,.8,0),v3(-.27,1.06,.36)),APUNTA=poseFusil(v3(0,1,0),v3(0,0,1),v3(-.17,1.46,.36));
function brazoA(ch,lado,meta,polo,[n1,n2,n3]=['upperarm','lowerarm','wrist']){const R=ch.root,U=R.getObjectByName(n1+lado),L=R.getObjectByName(n2+lado),W=R.getObjectByName(n3+lado);U.updateWorldMatrix(true,true);const pos=(o,v)=>R.worldToLocal(o.getWorldPosition(v));
  pos(U,fA);const a=pos(L,fB).distanceTo(fA),b=pos(W,fC).distanceTo(fB);fD.copy(meta).sub(fA);const d=Math.min(fD.length(),(a+b)*.995);fD.normalize();const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1);fE.copy(polo).addScaledVector(fD,-polo.dot(fD)).normalize();fE.multiplyScalar(a*Math.sqrt(1-c*c)).addScaledVector(fD,a*c);
  const gira=(B,de,a2)=>{R.getWorldQuaternion(fR).invert();const w=fR.clone().multiply(B.getWorldQuaternion(new THREE.Quaternion())),pa=fR.clone().multiply(B.parent.getWorldQuaternion(new THREE.Quaternion()));fQ.setFromUnitVectors(de.normalize(),a2.normalize());ch.antes.push([B,B.quaternion.clone()]);B.quaternion.copy(pa.invert().multiply(fQ).multiply(w));B.updateWorldMatrix(false,true);};
  const codo=fA.clone().add(fE),fin=fA.clone().addScaledVector(fD,d);gira(U,fB.clone().sub(fA),fE.clone());pos(L,fB);pos(W,fC);gira(L,fC.clone().sub(fB),fin.sub(fB));}
function fusil(ch,dt,t,anda){const m=ch.fus;ch.apunta=(ch.apunta||0)+((ch.forma&&ch.sG<.42?1:0)-(ch.apunta||0))*Math.min(1,dt*(ch.forma?30:9));const k=ch.apunta,re=ch.forma?paso(IMPACTO-.02,IMPACTO+.03,ch.sG)*(1-paso(IMPACTO+.05,.42,ch.sG)):0;
  m.quaternion.slerpQuaternions(CRUZADO.q,APUNTA.q,k);m.position.lerpVectors(CRUZADO.p,APUNTA.p,k);m.position.y+=Math.abs(Math.sin(t*10))*.04*anda*(1-k);m.position.z-=re*.24;m.position.y+=re*.07;m.quaternion.premultiply(gS.setFromAxisAngle(gX,-re*.3));
  brazoA(ch,'r',fP.set(0,-.02,-.02).applyQuaternion(m.quaternion).add(m.position).clone(),v3(-.7,-.6,-.3));brazoA(ch,'l',fP.set(.02,.5,-.02).applyQuaternion(m.quaternion).add(m.position).clone(),v3(.6,-.8,-.1));}
/* =========================================================
   GOLPES CON TODO EL CUERPO. Cada forma de atacar es una coreografía de tres poses: toma impulso, pega (justo cuando cae el daño, IMPACTO) y acompaña.
   Se suma sobre la animación de estar quieto o correr y luego se suelta.
   Las manos se miden en largos de brazo desde el centro de los hombros: x hacia su izquierda, y arriba, z adelante. arma: hacia dónde apunta la punta.
   gi/in/la: giro, inclinación y ladeo del torso; av: avance; pd/pi: pierna derecha e izquierda [adelante, rodilla].
   ========================================================= */
const IMPACTO=.17,FIN_GOLPE=.56;
const P_=(gi,inc,la,av,d,i,arma,pd,pi)=>({gi,inc,la,av,d,i,arma,pd,pi});
const GOLPES={
  estocada:[P_(-.95,-.12,-.1,-.16,[-.62,-.3,-.5],[.05,-.18,.45],[.1,.06,1],[-.5,.35],[.4,.35]),P_(.85,.34,.05,.5,[-.12,-.12,1],[.1,-.42,.4],[.03,-.03,1],[.85,.75],[-.6,.12]),P_(.75,.3,.05,.46,[-.14,-.16,.95],[.12,-.42,.36],[.04,-.06,1],[.8,.7],[-.58,.14])],
  tajo:[P_(-1,-.15,-.15,-.12,[-.62,.62,-.3],[.35,-.2,.6],[-.35,.75,-.55],[-.4,.3],[.35,.3]),P_(.45,.32,.1,.38,[-.12,-.02,.95],[.75,-.4,-.2],[.25,.1,1],[.65,.6],[-.5,.15]),P_(1.05,.36,.15,.42,[.5,-.62,.5],[.6,-.5,-.5],[.85,-.5,.15],[.65,.6],[-.5,.15])],
  reves:[P_(.95,.05,.15,-.05,[.45,.1,.45],[.55,-.5,-.4],[.8,.55,-.25],[-.2,.25],[.3,.3]),P_(-.1,.24,0,.32,[-.2,-.05,.95],[.5,-.5,.1],[-.05,.05,1],[-.4,.2],[.6,.55]),P_(-1,.12,-.15,.36,[-.92,.12,.1],[.4,-.35,.5],[-1,.25,-.05],[-.4,.2],[.6,.55])],
  mazo:[P_(-.35,-.42,0,-.14,[-.2,.92,-.2],[.12,.86,-.12],[0,.35,-1],[-.35,.3],[.3,.35]),P_(.2,.8,0,.42,[-.1,-.45,.85],[.12,-.4,.75],[.02,-.35,1],[.7,.85],[-.55,.35]),P_(.2,.88,0,.44,[-.1,-.68,.7],[.12,-.62,.62],[.02,-.6,.85],[.7,.95],[-.55,.4])],
  magia:[P_(-.75,-.28,-.08,-.12,[-.5,.12,-.35],[.25,.1,.7],[-.05,1,-.35],[-.35,.25],[.3,.25]),P_(.6,.32,.05,.34,[-.1,.08,1],[.7,-.15,-.45],[.02,.5,.9],[.65,.55],[-.5,.12]),P_(.5,.26,.05,.32,[-.12,.12,.95],[.68,-.2,-.4],[.02,.62,.8],[.6,.5],[-.48,.12])],
  palmas:[P_(-.2,-.25,0,-.12,[-.42,-.3,.05],[.42,-.3,.05],null,[-.3,.25],[.3,.3]),P_(0,.36,0,.32,[-.14,.05,1],[.14,.05,1],null,[.6,.5],[-.45,.12]),P_(0,.3,0,.3,[-.22,.12,.95],[.22,.12,.95],null,[.55,.5],[-.45,.12])],
  aletazo:[P_(0,-.42,0,-.18,[-.85,.6,-.35],[.85,.6,-.35],null,[-.2,.3],[.2,.3]),P_(0,.55,0,.45,[-.2,-.05,.95],[.2,-.05,.95],null,[.35,.5],[-.45,.2]),P_(0,.5,0,.42,[.05,-.3,.85],[-.05,-.3,.85],null,[.35,.5],[-.45,.2])],
  zarpazo:[P_(-.8,-.25,-.1,-.2,[-.7,.62,-.2],[.3,-.1,.55],null,[-.4,.5],[.35,.45]),P_(.7,.5,.1,.6,[.1,-.05,.95],[.5,-.3,-.3],null,[.7,.6],[-.65,.2]),P_(.95,.55,.12,.6,[.42,-.5,.6],[.5,-.4,-.4],null,[.65,.6],[-.6,.2])],
  disparo:[P_(-.3,.08,0,-.02,null,null,null,[-.35,.12],[.3,.25]),P_(-.62,-.3,-.06,-.2,null,null,null,[-.5,.1],[.36,.12]),P_(-.4,-.12,-.03,-.13,null,null,null,[-.45,.1],[.34,.18])],
  /* habilidades */
  h_giro:[P_(-.7,.12,0,0,[-.85,.05,-.2],[.75,-.1,.3],[-1,.1,-.2],[-.35,.4],[.35,.4]),P_(.35,.2,0,0,[-.9,.02,.35],[.9,.02,-.3],[-1,.02,.25],[.35,.45],[-.35,.45]),P_(.35,.2,0,0,[-.9,.02,.35],[.9,.02,-.3],[-1,.02,.25],[.3,.4],[-.3,.4])],
  h_area:[P_(0,-.38,0,-.08,[-.32,.92,.05],[.32,.92,.05],[0,1,-.1],[-.15,.15],[.2,.2]),P_(.1,.6,0,.26,[-.25,-.35,.9],[.3,-.3,.85],[0,.15,1],[.6,.7],[-.45,.25]),P_(.1,.5,0,.26,[-.25,-.4,.85],[.32,-.35,.8],[0,.25,1],[.6,.7],[-.45,.25])],
  h_apoyo:[P_(0,.32,0,0,[-.3,-.45,.5],[.3,-.45,.5],[0,1,.2],[.1,.45],[-.1,.45]),P_(0,-.3,0,.05,[-.45,.88,.12],[.6,.76,.12],[-.1,1,0],[.12,.05],[-.12,.05]),P_(0,-.26,0,.05,[-.5,.84,.12],[.66,.7,.12],[-.12,1,0],[.12,.05],[-.12,.05])],
  h_carga:[P_(-.6,.2,0,-.1,[-.55,-.3,-.2],[.2,-.1,.6],[.05,0,1],[-.5,.5],[.5,.6]),P_(.45,.78,0,.3,[-.2,-.05,.95],[.4,-.35,-.55],[.02,0,1],[.95,.9],[-.8,.4]),P_(.45,.72,0,.3,[-.2,-.05,.95],[.4,-.35,-.55],[.02,0,1],[.95,.9],[-.8,.4])],
  h_sigilo:[P_(.3,.35,0,0,[.15,-.1,.5],[-.15,0,.55],[.5,.6,.3],[.3,.6],[-.2,.6]),P_(.4,.6,0,.1,[.2,.02,.45],[-.2,.08,.5],[.6,.6,.2],[.45,.95],[-.35,.8]),P_(.4,.5,0,.1,[.2,0,.45],[-.2,.05,.5],[.6,.6,.2],[.4,.8],[-.3,.7])]};
const FORMA={lautaro:['estocada'],janequeo:['estocada','reves'],millalobo:['estocada','reves'],rodriguez:['tajo','reves'],caupolican:['mazo'],cherufe:['mazo'],roca:['mazo'],candelaria:['disparo'],huillac:['magia'],ananuca:['magia'],anchimallen:['magia'],pincoya:['palmas'],caballito:['palmas'],copihue:['palmas'],alicanto:['aletazo'],colocolo:['zarpazo'],cangrejo:['zarpazo'],carbunclo:['zarpazo']};
const gA=new THREE.Vector3(),gB=new THREE.Vector3(),gC=new THREE.Vector3(),gQ=new THREE.Quaternion(),gR=new THREE.Quaternion(),gS=new THREE.Quaternion(),gX=new THREE.Vector3(1,0,0),gY=new THREE.Vector3(0,1,0),gZ=new THREE.Vector3(0,0,1),mezcla=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),suav=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
/* pose del golpe a los s segundos */
function poseGolpe(L,s){const a=IMPACTO*.72,b=IMPACTO+.02;let p=L[0],q=L[0],t=0;if(s>b){p=L[1];q=L[2];t=suav((s-b)/.12);}else if(s>a){q=L[1];t=clamp((s-a)/(b-a),0,1);t*=t;}
  const n=k=>p[k]+(q[k]-p[k])*t,v=k=>p[k]&&mezcla(p[k],q[k],t);return{gi:n('gi'),inc:n('inc'),la:n('la'),av:n('av'),d:v('d'),i:v('i'),arma:v('arma'),pd:v('pd'),pi:v('pi')};}
/* gira un hueso en los ejes del cuerpo */
function giraEn(ch,b,eje,an){if(!an)return;ch.root.getWorldQuaternion(gQ).invert();gR.copy(gQ).multiply(b.parent.getWorldQuaternion(gS));gS.setFromAxisAngle(eje,an);b.quaternion.premultiply(gS.premultiply(gR.clone().invert()).multiply(gR));}
/* s: segundos desde que empezó; quieto 0..1: cuánto mandan las piernas del golpe (caminando mandan las del paso); fz: fuerza */
function golpear(ch,L,s,quieto=1,fz=1){const R=ch.root,H=ch.hu||=Object.fromEntries(['spine','chest','head','upperarmr','lowerarmr','wristr','upperarml','lowerarml','wristl','upperlegr','lowerlegr','footr','upperlegl','lowerlegl','footl','handslotr'].map(n=>[n,R.getObjectByName(n)]));
  const w=suav(s/.07)*(1-suav((s-IMPACTO-.15)/(FIN_GOLPE-IMPACTO-.15)));if(w<=.001)return 0;const p=poseGolpe(L,s),lista=[],guarda=b=>{if(b){lista.push([b,b.quaternion.clone()]);}};for(const k in H)if(H[k]&&k!=='handslotr'&&(p.d||!/arm|wrist/.test(k)))guarda(H[k]);
  R.updateWorldMatrix(true,true);const loc=(o,v)=>R.worldToLocal(o.getWorldPosition(v)),suelo0=Math.min(loc(H.footl,gA).y,loc(H.footr,gB).y);
  for(const [b,k] of [[H.spine,.45],[H.chest,.55]]){giraEn(ch,b,gX,p.inc*k*fz);giraEn(ch,b,gZ,p.la*k);giraEn(ch,b,gY,p.gi*k*fz);b.updateWorldMatrix(false,true);}
  giraEn(ch,H.head,gY,-p.gi*.72*fz);giraEn(ch,H.head,gX,-p.inc*.6*fz);
  if(quieto>.02)for(const [m,r,f,k] of [[H.upperlegr,H.lowerlegr,H.footr,p.pd],[H.upperlegl,H.lowerlegl,H.footl,p.pi]]){giraEn(ch,m,gX,-k[0]*quieto*.85);m.updateWorldMatrix(false,true);giraEn(ch,r,gX,k[1]*quieto);r.updateWorldMatrix(false,true);giraEn(ch,f,gX,(k[0]*.85-k[1])*quieto*.85);}
  if(p.d){R.updateWorldMatrix(true,true);const an=ch.antes,S=loc(H.upperarmr,new THREE.Vector3()).add(loc(H.upperarml,gB)).multiplyScalar(.5),La=loc(H.lowerarmr,gB).distanceTo(loc(H.upperarmr,gA))+loc(H.wristr,gC).distanceTo(gB);ch.antes=[];
    const m=v=>new THREE.Vector3(...v).multiplyScalar(La).add(S);brazoA(ch,'r',m(p.d),v3(-.6,-.75,-.25));brazoA(ch,'l',m(p.i),v3(.6,-.75,-.25));ch.antes=an;}
  for(const [b,q] of lista){gQ.copy(b.quaternion);b.quaternion.copy(q).slerp(gQ,w);ch.antes.push([b,q]);}
  R.updateWorldMatrix(true,true);
  if(p.arma&&H.handslotr)for(const m of H.handslotr.children){if(m===ch.luz)continue;const q0=m.quaternion.clone();ch.antes.push([m,q0]);R.getWorldQuaternion(gQ).invert();gR.copy(gQ).multiply(H.handslotr.getWorldQuaternion(gS)).invert();gS.setFromUnitVectors(gY,gC.set(...p.arma).normalize());m.quaternion.copy(q0).slerp(gR.multiply(gS),w);}
  /* pisar firme y dar el paso */
  const sube=quieto>.02&&!ch.def.nada&&!ch.def.flota?Math.min(loc(H.footl,gA).y,loc(H.footr,gB).y)-suelo0:0;R.position.y-=sube*R.scale.x;R.position.z+=p.av*w*fz*(.25+.75*quieto)*R.scale.x;return w;}
/* AVE QUE CAMINA (Alicanto): no vuela. Lleva las alas plegadas contra el cuerpo y solo las abre para pegar; corre pisando, con un pie siempre en el suelo.
   Cada pie se apoya, queda quieto en el suelo mientras el cuerpo avanza y luego se levanta hacia adelante. */
function plegar(ch,t,anda,golpe){const p=1-golpe,re=Math.sin(t*2.2)*.02+Math.sin((ch.fase||0)*12.566)*.035*anda;for(const a of ch.alas){const {b,s,q}=a;a.p||=b.position.clone();b.position.copy(a.p);b.position.y-=.23*p;b.position.x-=Math.sign(a.p.x)*.13*p;b.quaternion.copy(q).multiply(qW.setFromAxisAngle(gX,.12*p)).multiply(qW.setFromAxisAngle(eY,s*(1.24*p-.5*golpe))).multiply(qW.setFromAxisAngle(eZ,s*(golpe*.85+re-.1*p)));}}
const PATA=['upperleg','lowerleg','foot'],APOYO=.56,ZANCADA=.46;
function inclinarAve(ch,t,anda){const b=n=>ch.root.getObjectByName(n),i=.05+.15*anda,ca=b('hips'),cu=b('head');ch.antes.push([ca,ca.quaternion.clone()],[cu,cu.quaternion.clone()]);ch.root.updateWorldMatrix(true,true);giraEn(ch,ca,gX,i);ca.updateWorldMatrix(false,true);giraEn(ch,cu,gX,-i*.85+Math.sin((ch.fase||0)*12.566)*.07*anda);}
function pisarAve(ch,dt,anda){const R=ch.root,e=R.scale.x;ch.fase=((ch.fase||0)+dt*2.75*anda)%1;R.updateWorldMatrix(true,true);
  const F=ch.pies||={};for(const l of 'lr'){const b=R.getObjectByName('foot'+l);F[l]||={p:R.worldToLocal(b.getWorldPosition(new THREE.Vector3())).add(gA.set(0,(R.position.y)/e,0)).clone(),q:R.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion()))};}
  const baja=(.07+.025*Math.cos(ch.fase*12.566))*anda;R.position.y-=baja*e;R.updateWorldMatrix(true,true);
  for(const l of 'lr'){const f=(ch.fase+(l==='l'?0:.5))%1,b=R.getObjectByName('foot'+l),pi=F[l];let z,y=0,g=0;if(f<APOYO)z=ZANCADA*(1-2*f/APOYO);else{const u=(f-APOYO)/(1-APOYO);z=-ZANCADA*Math.cos(u*Math.PI);y=.27*Math.sin(u*Math.PI);g=Math.sin(u*Math.PI*1.15)*.75;}
    const m=pi.p.clone();m.x*=1-.25*anda;m.y+=y*anda-R.position.y/e;m.z+=(z-.02)*anda;ch.antes.push([b,b.quaternion.clone()]);brazoA(ch,l,m,v3(0,.1,-1),PATA);
    R.getWorldQuaternion(gQ).multiply(gS.setFromAxisAngle(gX,g*anda)).multiply(pi.q);b.parent.getWorldQuaternion(gR).invert();b.quaternion.copy(gR.multiply(gQ));}}
/* pasos: anda 0..1; golpe sube a 1 al atacar. El ataque mueve solo el torso si va caminando. */
const PIERNAS=/^(hips|upperleg|lowerleg|foot|toes|control|knee|heel|root)/;
function golpeDe(ch,arriba){const n=ch.def.at,k=n+(arriba?'^':'');if(!ch.acts[k]){let c=clipDe(ch.def.model,n);if(arriba)c=new THREE.AnimationClip(k,c.duration,c.tracks.filter(t=>!PIERNAS.test(t.name)));else c=c.clone();const a=ch.acts[k]=ch.mixer.clipAction(c);a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;}return ch.acts[k];}
function mover(ch,t,anda,golpe){CO.moverTela(FIGURAS[ch.def.model]?.mat||ch,t,anda,golpe,anda);const dt=clamp(t-(ch.t0??t),0,.1);ch.t0=t;const ave=ch.def.ave,co=anda>.4&&!ch.def.nada&&!ch.def.flota&&!ave;ch.play(co?'Running_A':'Idle',{fade:.14,speed:co?1.15:1});
  /* empieza un golpe: los ataques alternan entre las formas del personaje; una habilidad trae la suya en ch.modo */
  if(golpe>(ch.g0||0)+.3){const F=FORMA[ch.def.model]||['zarpazo'],h=ch.modo;ch.modo=null;ch.nG=(ch.nG||0)+1;ch.forma=GOLPES['h_'+h]||GOLPES[F[ch.nG%F.length]];ch.fzG=h?1.15:1;ch.vuelta=h==='giro';ch.sG=h?.06:0;}
  ch.g0=golpe;if(ch.forma){ch.sG+=dt;if(ch.sG>=FIN_GOLPE)ch.forma=null;}
  if(ch.antes)for(const [b,q] of ch.antes.reverse())b.quaternion.copy(q);ch.antes=[];ch.root.position.set(0,0,0);ch.root.rotation.set(0,0,0);
  ch.update(dt);if(ch.def.flota){ch.root.position.y=.2+.07*Math.sin(t*2.4);ch.root.rotation.x=.22*anda;}if(ch.def.nada){ch.root.position.y=(ch.def.nada===2?0:-.16)+.035*Math.sin(t*(2.4+anda*4));ch.root.rotation.set(.16*anda,Math.sin(t*(2+anda*5))*(.04+.1*anda),0);}
  if(ave)inclinarAve(ch,t,anda);if(ch.arma)alzar(ch,dt,anda);if(ch.forma){if(ch.vuelta)ch.root.rotation.y+=6.2832*suav((ch.sG-.08)/.38);golpear(ch,ch.forma,ch.sG,ch.def.nada||ch.def.flota?0:1-clamp(anda*1.4,0,1),ch.fzG);}
  if(ave)pisarAve(ch,dt,anda);if(ch.fus)fusil(ch,dt,t,anda);if(ch.alas?.length)aletear(ch,t,anda,ch.forma?suav(ch.sG/.1)*(1-suav((ch.sG-.3)/.25)):0);}
return {soltarLaminas,sombrasLivianas,CRIATURAS,GRAD_LISO,Char,crear,mover,HISTORICOS,MITOS,HEROES,AYUDANTES:typeof AYUDANTES==='undefined'?{}:AYUDANTES,tandas:typeof tandas==='undefined'?null:tandas,MODELS};
};
