const abre=n=>fetch('v6/'+n+'.json').then(r=>{if(!r.ok)throw new Error('No se pudo cargar '+n);return r.json();}).then(j=>new Promise((res,rej)=>loader.parse(Uint8Array.from(atob(j.glb),c=>c.charCodeAt(0)).buffer,'',g=>{MODELS[n]=g;if(n==='Knight')for(const a of g.animations)CLIPS[a.name]=a;res();},rej)));
await Promise.all(['Knight','Vecino'].map(abre));
await Promise.all([...['camahueto','piuchen','trentren','kaikai','basilisco','cuero','chonchon'].map(cargarCriatura),...['roca','copihue','cangrejo','caballito',...Object.keys(PINTADOS)].map(k=>cargarFigura(k,{fuego:FUEGO[k]}))]);for(const k in PINTADOS)PINTADOS[k].model=k;Object.assign(HEROES,PINTADOS);
for(const k in FIGURAS){pisar(k,'Idle');pisar(k,'Running_A',.25);pisar(k,(PINTADOS[k]||SUBDITOS[k]).at);}
const ESFERA=new THREE.SphereGeometry(1,12,8);
/* un personaje de este juego: g es lo que se pone en la escena */
function crear(k,{alta=false}={}){const def=alta?{...HEROES[k],cal:.85}:HEROES[k],ch=FIGURAS[def.model]?charPintado(def):new Char(def);ch.g.removeFromParent();
  const cab=ch.root.getObjectByName('cabeza');if(cab)cab.scale.multiplyScalar(.9);
  if(def.luz){const [y,r,c]=def.luz,m=new THREE.Mesh(ESFERA,new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.8)}));m.scale.setScalar(r);m.position.y=y;ch.luz=m;ch.root.getObjectByName('handslotr').add(m);}
  if(def.fusil){const m=ch.fus=ch.root.getObjectByName('handslotr').children[0];ch.root.add(m);m.scale.set(1.45,1,1.6);ch.antes=[];}
  ch.arma=def.alza&&ch.root.getObjectByName('handslotr').children;return ch;}
/* las armas largas van en alto, con la punta hacia arriba y adelante; al atacar vuelven a seguir la mano */
const qA=new THREE.Quaternion(),qB=new THREE.Quaternion(),qE=new THREE.Euler();
function alzar(ch,dt,anda){const q=ch.ata?paso(.05,.2,ch.fin):0;ch.alza=ch.alza===undefined||!dt?1-q:ch.alza+((1-q)-ch.alza)*Math.min(1,dt*20);const s=ch.arma[0].parent;s.updateWorldMatrix(true,false);s.getWorldQuaternion(qA).invert();ch.g.getWorldQuaternion(qB);qA.multiply(qB).multiply(qB.setFromEuler(qE.set(-ch.def.alza+anda*.3,0,.22)));
  for(const m of ch.arma){m.y0??=m.position.y;m.quaternion.identity().slerp(qA,ch.alza);m.position.set(0,m.y0,0).applyQuaternion(m.quaternion);}}
/* fusil a dos manos: el arma se pone en el espacio del cuerpo (cruzada al pecho, o apuntando al disparar) y los brazos la alcanzan */
const fA=new THREE.Vector3(),fB=new THREE.Vector3(),fC=new THREE.Vector3(),fD=new THREE.Vector3(),fE=new THREE.Vector3(),fP=new THREE.Vector3(),fQ=new THREE.Quaternion(),fR=new THREE.Quaternion(),fM=new THREE.Matrix4();
const poseFusil=(x,y,p)=>({q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.normalize(),y.normalize(),x.clone().cross(y))),p}),v3=(...a)=>new THREE.Vector3(...a);
const CRUZADO=poseFusil(v3(-.8,.6,0),v3(.6,.8,0),v3(-.27,1.06,.36)),APUNTA=poseFusil(v3(0,1,0),v3(0,0,1),v3(-.17,1.46,.36));
function brazoA(ch,lado,meta,polo){const R=ch.root,U=R.getObjectByName('upperarm'+lado),L=R.getObjectByName('lowerarm'+lado),W=R.getObjectByName('wrist'+lado);U.updateWorldMatrix(true,true);const pos=(o,v)=>R.worldToLocal(o.getWorldPosition(v));
  pos(U,fA);const a=pos(L,fB).distanceTo(fA),b=pos(W,fC).distanceTo(fB);fD.copy(meta).sub(fA);const d=Math.min(fD.length(),(a+b)*.995);fD.normalize();const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1);fE.copy(polo).addScaledVector(fD,-polo.dot(fD)).normalize();fE.multiplyScalar(a*Math.sqrt(1-c*c)).addScaledVector(fD,a*c);
  const gira=(B,de,a2)=>{R.getWorldQuaternion(fR).invert();const w=fR.clone().multiply(B.getWorldQuaternion(new THREE.Quaternion())),pa=fR.clone().multiply(B.parent.getWorldQuaternion(new THREE.Quaternion()));fQ.setFromUnitVectors(de.normalize(),a2.normalize());ch.antes.push([B,B.quaternion.clone()]);B.quaternion.copy(pa.invert().multiply(fQ).multiply(w));B.updateWorldMatrix(false,true);};
  const codo=fA.clone().add(fE),fin=fA.clone().addScaledVector(fD,d);gira(U,fB.clone().sub(fA),fE.clone());pos(L,fB);pos(W,fC);gira(L,fC.clone().sub(fB),fin.sub(fB));}
function fusil(ch,dt,t,anda){const m=ch.fus;ch.apunta=(ch.apunta||0)+((ch.ata&&ch.fin>.1?1:0)-(ch.apunta||0))*Math.min(1,dt*(ch.ata?26:9));const k=ch.apunta,re=ch.ata?paso(.28,.36,ch.fin)*(1-paso(.4,.46,ch.fin)):0;
  m.quaternion.slerpQuaternions(CRUZADO.q,APUNTA.q,k);m.position.lerpVectors(CRUZADO.p,APUNTA.p,k);m.position.y+=Math.abs(Math.sin(t*10))*.04*anda*(1-k);m.position.z-=re*.1;
  brazoA(ch,'r',fP.set(0,-.02,-.02).applyQuaternion(m.quaternion).add(m.position).clone(),v3(-.7,-.6,-.3));brazoA(ch,'l',fP.set(.02,.5,-.02).applyQuaternion(m.quaternion).add(m.position).clone(),v3(.6,-.8,-.1));}
/* pasos: anda 0..1; golpe sube a 1 al atacar. El ataque mueve solo el torso si va caminando. */
const PIERNAS=/^(hips|upperleg|lowerleg|foot|toes|control|knee|heel|root)/;
function golpeDe(ch,arriba){const n=ch.def.at,k=n+(arriba?'^':'');if(!ch.acts[k]){let c=clipDe(ch.def.model,n);if(arriba)c=new THREE.AnimationClip(k,c.duration,c.tracks.filter(t=>!PIERNAS.test(t.name)));else c=c.clone();const a=ch.acts[k]=ch.mixer.clipAction(c);a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;}return ch.acts[k];}
function mover(ch,t,anda,golpe){const dt=clamp(t-(ch.t0??t),0,.1);ch.t0=t;const co=anda>.4&&!ch.def.nada&&!ch.def.flota;ch.play(co?'Running_A':'Idle',{fade:.14,speed:co?1.15:1});
  if(golpe>(ch.g0||0)+.3){const a=golpeDe(ch,anda>.4||ch.def.nada),D=a.getClip().duration,v=D/.62;if(ch.ata&&ch.ata!==a)ch.ata.stop();a.reset();a.timeScale=v;a.time=D*.12;a.play();ch.ata=a;ch.fin=.54;}
  ch.g0=golpe;if(ch.ata){ch.fin-=dt;const p=paso(0,.14,ch.fin);ch.ata.setEffectiveWeight(30*p+1e-4);ch.lock=Math.max(ch.lock,ch.fin>.12?dt+.02:0);if(ch.fin<=0){ch.ata.stop();ch.ata=null;}}
  if(ch.antes){for(const [b,q] of ch.antes.reverse())b.quaternion.copy(q);ch.antes=[];}
  ch.update(dt);if(ch.fus)fusil(ch,dt,t,anda);if(ch.def.flota){ch.root.position.y=.2+.07*Math.sin(t*2.4);ch.root.rotation.x=.22*anda;}if(ch.def.nada){ch.root.position.y=-.16+.035*Math.sin(t*(2.4+anda*4));ch.root.rotation.set(.16*anda,Math.sin(t*(2+anda*5))*(.04+.1*anda),0);}if(ch.arma)alzar(ch,dt,anda);if(ch.alas?.length)aletear(ch,t,anda,ch.ata?paso(0,.3,ch.fin):0);}
return {CRIATURAS,GRAD_LISO,Char,crear,mover,HISTORICOS,MITOS,HEROES,AYUDANTES:typeof AYUDANTES==='undefined'?{}:AYUDANTES,tandas:typeof tandas==='undefined'?null:tandas,MODELS};
};
