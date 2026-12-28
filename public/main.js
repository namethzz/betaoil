import { createBloodFlat } from './bloodFlat.js';
import { oils, reviewFrame } from './oilReview.js';
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const flat=createBloodFlat($('canvas'),{mobile:innerWidth<760,strong:true,still,wallReview:true});
let scene=flat;
const stops=[0,.25,.5,1], extent=()=>document.documentElement.scrollHeight-innerHeight;
const buttons=oils.map(([name],i)=>{
 const btn=document.createElement('button');btn.textContent=name;
 btn.onclick=()=>scrollTo({top:(stops[i]+.008)*extent(),behavior:still?'instant':'smooth'});
 $('nav').append(btn);return btn;
});
let active=-1,pos=-1,raf=0,lastTime=0;
function update(now){
 const goal=Math.min(1,Math.max(0,scrollY/Math.max(1,extent())));
 const k=1-Math.exp(-Math.min(70,now-lastTime)/90);lastTime=now;
 pos=still||pos<0||Math.abs(goal-pos)<.0002?goal:pos+(goal-pos)*k;
 const {index,clear}=reviewFrame(pos);
 if(active!==index){active=index;if(!still) $("header").animate([{opacity:.25,transform:"translateY(6px)"},{opacity:1,transform:"translateY(0)"}],{duration:300,easing:"ease-out"});$("h1").textContent=oils[index][0];$('p').textContent=oils[index][1];}
 $('#hint').textContent=pos>.985?'↑ เลื่อนขึ้นเพื่อย้อนดู':index===2?'↓ เลื่อนต่อเพื่อดูหยดน้ำมันเคลื่อนผ่าน':'↓ เลื่อนลงเพื่อดูฉากถัดไป';
 buttons.forEach((b,i)=>{b.setAttribute('aria-current',String(i===index));b.style.setProperty('--p',100*Math.min(1,Math.max(0,(pos-stops[i])/(stops[i+1]-stops[i])))+'%')});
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
    gl=createBloodScene(canvas,{mobile:innerWidth<760,strong:true,still:false,wallReview:true});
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
