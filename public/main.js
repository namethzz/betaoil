import { createLiquid } from './liquid.js';
import { createBloodFlat } from './bloodFlat.js';
import { reviewFrame } from './oilReview.js';
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const paintOil=createLiquid($('#liquid'),still);
const flat=createBloodFlat($('canvas'),{mobile:innerWidth<760,strong:true,still,wallReview:true,paintOil});
let scene=flat;
const extent=()=>document.documentElement.scrollHeight-innerHeight;
let pos=-1,raf=0,lastTime=0;
function update(now){
 const goal=Math.min(1,Math.max(0,scrollY/Math.max(1,extent())));
 const k=1-Math.exp(-Math.min(70,now-lastTime)/90);lastTime=now;
 pos=still||pos<0||Math.abs(goal-pos)<.0002?goal:pos+(goal-pos)*k;
 const {clear}=reviewFrame(pos);
 const hint=pos>.985?'↑ เลื่อนขึ้นเพื่อย้อนดู':'↓ เลื่อนลงเพื่อดูน้ำมันมะกอกไหลผ่าน';
 if($('#hint').textContent!==hint) $('#hint').textContent=hint;
 scene.story({share:1,ring:false,clear,clearH:.2});
 raf=pos===goal?0:requestAnimationFrame(update);
}
function kick(){if(!raf)raf=requestAnimationFrame(update)}
update(performance.now());scene.setMode('ldl');scene.start();
addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);

document.addEventListener('visibilitychange',()=>document.hidden ? scene.stop() : scene.start());
async function enable3D(){
  if(still || navigator.connection?.saveData || (navigator.deviceMemory ?? 8)<4 ||
      (navigator.hardwareConcurrency ?? 8)<6 || !window.WebGL2RenderingContext) return;
  const canvas=$('#gl');
  let gl;
  const restore=()=>{
    if(scene!==gl) return;
    gl.stop();
    scene=flat;
    scene.story({share:1,ring:false,clear:reviewFrame(pos).clear,clearH:.2});
    if(!document.hidden) scene.start();
    $('figure').classList.remove('ready');
  };
  try{
    const {createBloodScene}=await import('./bloodScene.js');
    gl=createBloodScene(canvas,{mobile:innerWidth<760,strong:true,still:false,wallReview:true,paintOil});
    await gl.ready;
    if(canvas.getContext('webgl2')?.isContextLost()) return;
    gl.story({share:1,ring:false,clear:reviewFrame(pos).clear,clearH:.2});
    gl.setMode('ldl');
    gl.adopt(flat.state());
    canvas.addEventListener('webglcontextlost',restore);
    scene=gl;
    if(!document.hidden) gl.start();
    requestAnimationFrame(()=>{if(scene===gl){flat.stop();$('figure').classList.add('ready')}});
  }catch(error){restore();console.warn('Using Canvas renderer',error)}
}
if('requestIdleCallback' in window) requestIdleCallback(enable3D);
else setTimeout(enable3D,800);
