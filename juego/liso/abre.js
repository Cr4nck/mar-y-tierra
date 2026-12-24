/* Personajes de estilo liso. Se arma con liso/armar.sh: no editar liso.js a mano. */
window.crearLiso = async function (THREE, { GLTFLoader, SkeletonUtils, MeshoptDecoder, renderer, scene, camera, LOW }) {
const $=i=>document.getElementById(i),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(()=>{let s=1234567;return()=>(s=(s*16807)%2147483647)/2147483647;})();
const hash=(x,y)=>{let h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h);};
const glowMat=c=>new THREE.MeshBasicMaterial({color:c});
