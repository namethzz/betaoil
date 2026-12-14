import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { frontArtwork } from './artwork.js';

function faceTexture(kind) {
  const canvas=document.createElement('canvas');
  canvas.width=kind==='front'||kind==='back'?1024:512; canvas.height=1024;
  const ctx=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  const g=ctx.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#f7e9bf'); g.addColorStop(.47,'#cfad65'); g.addColorStop(1,'#9e7739');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='rgba(61,41,14,.25)';ctx.lineWidth=3;ctx.strokeRect(24,24,w-48,h-48);
  ctx.fillStyle='#2d2518';ctx.textAlign='center';
  if(kind==='front'){
    ctx.font='24px sans-serif';ctx.fillText('PACKAGING CONCEPT',w/2,112);
    ctx.beginPath();ctx.arc(w/2,308,82,0,Math.PI*2);ctx.strokeStyle='#6c512b';ctx.stroke();
    ctx.font='italic 125px Georgia';ctx.fillText('β',w/2,350);
    ctx.font='118px Georgia';ctx.fillText('BETA',w/2,545);
    ctx.font='italic 122px Georgia';ctx.fillText('OIL',w/2,675);
    ctx.beginPath();ctx.moveTo(w*.18,741);ctx.lineTo(w*.82,741);ctx.stroke();
    ctx.font='23px sans-serif';ctx.fillText('DESIGN STUDY',w/2,851);ctx.fillText('NOT FINAL ARTWORK',w/2,890);
  }else if(kind==='back'){
    ctx.font='38px Georgia';ctx.fillText('LABEL STUDY',w/2,140);
    ctx.font='23px sans-serif';ctx.fillText('PENDING APPROVED ARTWORK',w/2,190);
    ctx.fillStyle='rgba(255,250,232,.65)';ctx.fillRect(72,265,w-144,555);
    ctx.fillStyle='#51442f';ctx.font='24px sans-serif';ctx.fillText('PRODUCT INFORMATION',w/2,327);
    for(let i=0;i<8;i++){ctx.fillStyle='rgba(81,68,47,.25)';ctx.fillRect(115,385+i*43,w-230,2);}
    ctx.fillStyle='#51442f';ctx.font='22px sans-serif';ctx.fillText('NO VERIFIED LABEL DATA',w/2,700);
  }else{
    ctx.font='italic 90px Georgia';ctx.fillText('β',w/2,300);
    ctx.font='22px sans-serif';ctx.fillText('CONCEPT',w/2,540);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

export default function ProductScene(){
  const mount=useRef(null), api=useRef(null);
  const [failed,setFailed]=useState(false);
  const [angle,setAngle]=useState('มุมเริ่มต้น');
  useEffect(()=>{
    let renderer, controls, ro, scene, textures=[], materials=[], geometry, disposed=false;
    const el=mount.current;
    function cleanup(){
      disposed=true;ro?.disconnect();controls?.dispose();geometry?.dispose();
      materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
      renderer?.dispose();renderer?.domElement.remove();api.current=null;
    }
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;
      renderer.domElement.setAttribute('aria-hidden','true');
      el.appendChild(renderer.domElement);
      scene=new THREE.Scene();
      const camera=new THREE.PerspectiveCamera(37,1,.1,50);
      camera.position.set(3.8,2.4,6.4);
      scene.add(new THREE.HemisphereLight(0xfff9eb,0x8e7956,2.4));
      const key=new THREE.DirectionalLight(0xfff5e2,3.2);key.position.set(3,6,5);scene.add(key);
      const fill=new THREE.DirectionalLight(0xf9f0dd,1.4);fill.position.set(-4,1,-3);scene.add(fill);
      textures=['side','side','top','top','front','back'].map(faceTexture);
      materials=textures.map(map=>new THREE.MeshStandardMaterial({map,roughness:.48,metalness:.12}));
      geometry=new THREE.BoxGeometry(3.0,3.0 / 1.4,.52);
      if(frontArtwork){
        const loader=new THREE.TextureLoader();
        loader.load(frontArtwork, texture=>{
          if(disposed){texture.dispose();return;}
          texture.colorSpace=THREE.SRGBColorSpace;
          texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
          textures.push(texture);
          materials[4].map=texture;
          materials[4].needsUpdate=true;
          render();
        },undefined,()=>{/* Keep schematic material if artwork fails. */});
      }
      scene.add(new THREE.Mesh(geometry,materials));
      controls=new OrbitControls(camera,renderer.domElement);
      controls.enablePan=false;controls.enableDamping=false;controls.enableZoom=true;
      controls.minDistance=4.5;controls.maxDistance=11;controls.minPolarAngle=.25;controls.maxPolarAngle=Math.PI-.25;
      controls.target.set(0,0,0);
      function render(){if(!disposed)renderer.render(scene,camera);}
      function resize(){if(disposed)return;const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render();}
      controls.addEventListener('change',render);
      controls.update();
      ro=new ResizeObserver(resize);ro.observe(el);resize();
      api.current={
        turn(delta){const p=camera.position.clone().sub(controls.target);p.applyAxisAngle(new THREE.Vector3(0,1,0),delta);camera.position.copy(p.add(controls.target));controls.update();render();},
        front(){camera.position.set(0,.2,7);controls.update();render();},
        back(){camera.position.set(0,.2,-7);controls.update();render();},
        reset(){camera.position.set(3.8,2.4,6.4);controls.update();render();}
      };
      renderer.domElement.addEventListener('webglcontextlost',onLost);
      function onLost(event){event.preventDefault();setFailed(true);cleanup();}
      return cleanup;
    }catch(error){cleanup();setFailed(true);}
  },[]);
  function act(action,label){api.current?.[action]?.();setAngle(label);}
  if(failed)return <div className="webgl-failed" role="status"><span className="fallback-symbol">β</span><p>อุปกรณ์นี้ไม่สามารถแสดงโมเดล 3D ได้</p><small>ปิดมุมมองเพื่อกลับไปดูภาพจำลอง และอ่านข้อมูลได้ตามปกติ</small></div>;
  return <div className="scene"><div className="scene-canvas" ref={mount}/><div className="scene-hint">ลากเพื่อหมุน · ด้านหลังและด้านข้างเป็นภาพจำลอง</div><div className="scene-controls" aria-label="ควบคุมมุมมองสามมิติ"><button aria-label="หมุนซ้าย" onClick={()=>{api.current?.turn(-Math.PI/6);setAngle('หมุนซ้าย');}}>←</button><button onClick={()=>act('front','ด้านหน้า')}>หน้า</button><button onClick={()=>act('back','ด้านหลัง')}>หลัง</button><button aria-label="หมุนขวา" onClick={()=>{api.current?.turn(Math.PI/6);setAngle('หมุนขวา');}}>→</button><button onClick={()=>act('reset','มุมเริ่มต้น')}>รีเซ็ต</button></div><span className="sr-only" role="status">{angle}</span></div>;
}
