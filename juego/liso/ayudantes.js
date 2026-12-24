/* =========================================================
   SÚBDITOS DE LAS SENDAS. Tierra: guardián de roca (cerca) y espíritu del copihue (lejos). Mar: cangrejo guerrero (cerca) y caballito de mar (lejos).
   Cada uno es una sola malla. Sus movimientos se guardan en una textura y todos los iguales se dibujan de una vez.
   ========================================================= */
const SUBDITOS={roca:{h:1.62,at:'1H_Melee_Attack_Chop'},copihue:{h:1.6,at:'Throw'},cangrejo:{h:1.55,at:'1H_Melee_Attack_Slice_Diagonal'},caballito:{h:1.6,at:'Spellcast_Shoot',flota:1}};
const CUADROS=16;
function mallaSubdito(k){const S=SUBDITOS[k],F=FIGURAS[k],geo=F.g,root=SkeletonUtils.clone(F.root);root.updateMatrixWorld(true);const B=F.J.huesos.map(n=>root.getObjectByName(n)),sk={skeleton:new THREE.Skeleton(B)};
  /* tres movimientos, uno tras otro: quieto, caminar, atacar */
  const nB=B.length,D=new Float32Array(nB*3*4*CUADROS*3),mx=new THREE.AnimationMixer(root),M=new THREE.Matrix4();let f=0;
  for(const cn of ['Idle',S.flota?'Idle':'Running_A',S.at]){const c=clipDe(k,cn),a=mx.clipAction(c);mx.stopAllAction();a.reset().play();for(let q=0;q<CUADROS;q++,f++){mx.setTime(c.duration*(cn===S.at?.12+.8*q/(CUADROS-1):q/CUADROS));root.updateMatrixWorld(true);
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
  volcar(){for(const k in TANDAS){const T=TANDAS[k];T.m.count=T.n;T.m.visible=T.n>0;if(T.n){T.m.instanceMatrix.needsUpdate=T.cu.needsUpdate=true;}T.n=0;}}};
