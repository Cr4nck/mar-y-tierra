/* =========================================================
   FIGURAS PINTADAS: personajes hechos desde las láminas de quien dirige el juego (horno/imagen.py). Usan el mismo esqueleto y las mismas animaciones,
   con cada hueso movido al lugar que tiene en la lámina.
   ========================================================= */
const FIGURAS={},b64=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const GRAD_PINT=(()=>{const n=64,d=new Uint8Array(n);for(let i=0;i<n;i++){const t=clamp((i/(n-1)-.42)/.3,0,1);d[i]=118+137*t*t*(3-2*t);}const t=new THREE.DataTexture(d,n,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;})();
const geoFig=q=>{const g=new THREE.BufferGeometry(),p=b64(q.p,Int16Array),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/8000;g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(b64(q.n,Int8Array),3,true));g.setAttribute('uv',new THREE.BufferAttribute(b64(q.t,Uint16Array),2,true));g.setIndex(new THREE.BufferAttribute(b64(q.i,Uint16Array),1));return g;};
/* la lámina ya trae luces y sombras: aquí solo se suma un borde cálido y el fuego propio */
const matPint=(map,fuego,brillo=1)=>{const m=new THREE.MeshToonMaterial({map,gradientMap:GRAD_PINT});m.userData.antes=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`${fuego===2?'outgoingLight+=diffuseColor.rgb*vec3(.1,.16,.24);':fuego?'vec3 cp=diffuseColor.rgb;float fg=smoothstep(.55,.95,cp.r)*smoothstep(.13,.3,cp.g)*smoothstep(.35,.7,cp.r-cp.b);outgoingLight+=cp*fg*2.6;':''}
  float bo=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.);outgoingLight+=(diffuseColor.rgb*.7+vec3(.1,.08,.05))*bo*${brillo.toFixed(2)};outgoingLight*=${fuego===2?".66":".78"};outgoingLight=max(mix(vec3(dot(outgoingLight,vec3(.3,.59,.11))),outgoingLight,1.16),0.);
  #include <opaque_fragment>`);};m.onBeforeCompile=m.userData.antes;m.customProgramCacheKey=()=>'pint'+(fuego||0)+brillo;return m;};
const ORDEN_H=['hips','spine','chest','head','upperarmr','lowerarmr','wristr','handr','upperarml','lowerarml','wristl','handl','upperlegr','lowerlegr','footr','upperlegl','lowerlegl','footl'];
async function cargarFigura(k,{fuego}={}){
  const [J,img]=await Promise.all([fetch('v6/fig/'+k+'.json').then(r=>r.json()),new THREE.TextureLoader().loadAsync('v6/fig/'+k+'.jpg')]);img.colorSpace=THREE.SRGBColorSpace;img.anisotropy=4;
  for(const s of 'lr')J.joint['wrist'+s]=J.joint['hand'+s].map((v,i)=>v*.8+J.joint['lowerarm'+s][i]*.2);
  const root=SkeletonUtils.clone(MODELS.Vecino.scene);root.updateMatrixWorld(true);const malla=[];root.traverse(o=>{if(o.isMesh)malla.push(o);});for(const m of malla)m.removeFromParent();
  const v=new THREE.Vector3();for(const n of ORDEN_H){const b=root.getObjectByName(n);v.set(...J.joint[n]);b.parent.updateWorldMatrix(true,false);b.position.copy(b.parent.worldToLocal(v));b.updateMatrixWorld(true);}
  for(const n of ['alal','alar'])if(J.joint[n]){const b=new THREE.Bone(),c=root.getObjectByName('chest');b.name=n;c.add(b);b.position.copy(c.worldToLocal(v.set(...J.joint[n])));b.quaternion.copy(c.getWorldQuaternion(new THREE.Quaternion()).invert());b.updateMatrixWorld(true);}
  const g=geoFig(J.cuerpo);g.setAttribute('skinIndex',new THREE.BufferAttribute(b64(J.cuerpo.wi,Uint8Array),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(b64(J.cuerpo.ww,Uint8Array),4,true));
  MODELS[k]={scene:root};SUELO[k]=0;if(!DETALLADOS.includes(k))DETALLADOS.push(k);ACC[k]=[];
  return FIGURAS[k]={J,g,mat:matPint(img,fuego),root,arma:J.arma&&geoFig(J.arma)};}
/* pisar firme: las animaciones comunes dan saltos muy altos para estas piernas. Se mide el punto más bajo del cuerpo en cada momento y se baja la cadera; queda solo una parte del rebote. */
function pisar(k,n,rebote=0){const c=clipDe(k,n),i=c.tracks.findIndex(t=>t.name==='hips.position');if(i<0||c.pisa)return;c.pisa=1;const F=FIGURAS[k],root=SkeletonUtils.clone(F.root),B=F.J.huesos.map(q=>root.getObjectByName(q));root.updateMatrixWorld(true);const inv=B.map(b=>b.matrixWorld.clone().invert()),M=B.map(()=>new THREE.Matrix4()),P=F.g.attributes.position,I=F.g.attributes.skinIndex,W=F.g.attributes.skinWeight,mx=new THREE.AnimationMixer(root),v=new THREE.Vector3(),hip=root.getObjectByName('hips'),N=24,T=[],Y=[],pie=['footl','footr'].map(q=>root.getObjectByName(q));let cx=0,cz=0;mx.clipAction(c).play();
  for(let q=0;q<=N;q++){const t=c.duration*q/N;mx.setTime(Math.min(t,c.duration-1e-4));root.updateMatrixWorld(true);B.forEach((b,j)=>M[j].multiplyMatrices(b.matrixWorld,inv[j]));for(const q of pie){if(q){q.getWorldPosition(v);cx+=v.x/2/(N+1);cz+=v.z/2/(N+1);}}let m=9;for(let j=0;j<P.count;j+=2){let y=0;v.fromBufferAttribute(P,j);for(let h=0;h<4;h++){const w=W.getComponent(j,h);if(!w)continue;const e=M[I.getComponent(j,h)].elements;y+=w*(e[1]*v.x+e[5]*v.y+e[9]*v.z+e[13]);}if(y<m)m=y;}T.push(t);Y.push(hip.position.x,hip.position.y-m*(1-rebote),hip.position.z);}
  /* los pies quedan al centro del aro (el tobillo va un poco atrás de la punta) */cz+=.09;for(let q=0;q<Y.length;q+=3){Y[q]-=cx;Y[q+2]-=cz;}
  mx.stopAllAction();c.tracks[i]=new THREE.VectorKeyframeTrack('hips.position',T,Y);}
/* personaje pintado con la misma forma de usarse que Char */
function charPintado(def){const F=FIGURAS[def.model],ch=Object.create(Char.prototype),root=SkeletonUtils.clone(F.root);root.updateMatrixWorld(true);const B=[...F.J.huesos,'wristl','wristr'].map(n=>root.getObjectByName(n)),m=new THREE.SkinnedMesh(F.g,F.mat);root.add(m);m.bind(new THREE.Skeleton(B),new THREE.Matrix4());m.castShadow=true;m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.1,0),2.2);
  const som=[m];if(F.arma){const a=new THREE.Mesh(F.arma,F.mat);a.castShadow=true;root.getObjectByName('handslotr').add(a);som.push(a);}
  root.scale.setScalar(def.h/F.J.talla);const g=new THREE.Group();g.add(root);
  Object.assign(ch,{def,root,g,som,outs:[],meshes:[],pares:[],finas:[],salta:1,nT:0,dT:0,acts:{},cur:null,curName:'',lock:0,base:'Idle',pintado:1,mixer:new THREE.AnimationMixer(root),alas:['alar','alal'].map(n=>root.getObjectByName(n)).filter(Boolean)});ch.alas=ch.alas.map((b,i)=>({b,s:i?1:-1,q:b.quaternion.clone()}));prepararBrazos(ch);ch.play('Idle');return ch;}
const eZ=new THREE.Vector3(0,0,1),eY=new THREE.Vector3(0,1,0),qW=new THREE.Quaternion();
function aletear(ch,t,anda,golpe){const w=Math.sin(t*(2.6+anda*7));for(const {b,s,q} of ch.alas)b.quaternion.copy(q).multiply(qW.setFromAxisAngle(eZ,s*(.1+w*(.09+.26*anda)+golpe*.75))).multiply(qW.setFromAxisAngle(eY,s*(.12+.2*anda-golpe*.5)));}

/* criaturas y serpientes (horno/criaturas.py): piezas sueltas que se mueven como las demás criaturas del juego */
const CRIATURAS={};
async function cargarCriatura(k){const [J,img]=await Promise.all([fetch('v6/fig/'+k+'.json').then(r=>r.json()),new THREE.TextureLoader().loadAsync('v6/fig/'+k+'.jpg')]);img.colorSpace=THREE.SRGBColorSpace;img.anisotropy=4;
  CRIATURAS[k]={mat:matPint(img,k==='chonchon'?2:false,.3),partes:J.partes.map(q=>({t:q.t,v:q.v,padre:q.padre,g:geoFig({...q,t:q.t2}).scale(J.esc,J.esc,J.esc)}))};}
