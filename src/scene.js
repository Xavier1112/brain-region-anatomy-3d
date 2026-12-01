import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {swatch} from './anatomy';
const AXES={left:[1,0,0],right:[-1,0,0],front:[0,0,1],back:[0,0,-1],top:[0,1,.0001],bottom:[0,-1,.0001],oblique:[1,.25,.45]};
const obscured=new Set(['midbrain','pons','medulla','superior_colliculus','inferior_colliculus','cingulate_gyrus','parahippocampal_gyrus','transverse_temporal_gyri','calcarine_sulcus']);
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
export class BrainScene{
 constructor(pick){
  this.pick=pick;this.meshes=[];this.regions=new Map();this.geomData=new Map();this.current={id:null,side:'M',isolate:false};this.size=new THREE.Vector3();this.ray=new THREE.Raycaster();
  this.stage=document.getElementById('stage');this.holder=document.getElementById('webgl');this.landmark=document.getElementById('landmark');this.gizmo=document.getElementById('gizmo');
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'default'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));this.renderer.setClearColor(0x000000,0);this.holder.append(this.renderer.domElement);
  this.camera=new THREE.PerspectiveCamera(32,1,.02,70);this.camera.up.set(0,1,0);this.scene=new THREE.Scene();
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=false;this.controls.enablePan=false;this.controls.minDistance=.24;this.controls.maxDistance=10;this.controls.zoomSpeed=.85;
  this.scene.add(new THREE.HemisphereLight(0xfff3de,0x525655,1.65));
  this.key=new THREE.DirectionalLight(0xfff5e8,2.05);this.scene.add(this.key);
  this.fill=new THREE.DirectionalLight(0xc9e6ec,.65);this.scene.add(this.fill);
  this.controls.addEventListener('change',()=>this.invalidate());this.controls.addEventListener('start',()=>{this.cancelMotion();});
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(this.holder);this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();const node=document.getElementById('loading');node.hidden=false;node.textContent='三维显示已中断，请重新打开图谱。';});
  this.bindInput();this.resize();
 }
 invalidate(){if(this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});}
 cancelMotion(){this.motion=null;}
 draw(){
  if(this.motion){
   const m=this.motion,t=Math.min(1,(performance.now()-m.start)/320),s=t*t*(3-2*t);
   const direction=m.from.clone().applyAxisAngle(m.axis,m.angle*s).normalize();
   this.controls.target.lerpVectors(m.fromTarget,m.toTarget,s);this.camera.position.copy(this.controls.target).addScaledVector(direction,THREE.MathUtils.lerp(m.fromDist,m.toDist,s));this.controls.update();
   if(t===1)this.motion=null;else this.invalidate();
  }
  const cam=this.camera,q=cam.quaternion,center=this.controls.target;
  this.key.position.copy(new THREE.Vector3(-3,4,5).applyQuaternion(q)).add(center);this.key.target.position.copy(center);this.key.target.updateMatrixWorld();
  this.fill.position.copy(new THREE.Vector3(4,1,-2).applyQuaternion(q)).add(center);this.fill.target.position.copy(center);this.fill.target.updateMatrixWorld();
  this.renderer.render(this.scene,cam);this.drawCompass();this.projectLabel();
 }
 drawCompass(){
  const c=this.gizmo,ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
  const inv=this.camera.quaternion.clone().invert(), axes=[['L',1,0,0,'#edc09b'],['R',-1,0,0,'#edc09b'],['S',0,1,0,'#b6d7bd'],['I',0,-1,0,'#b6d7bd'],['A',0,0,1,'#b0d1dc'],['P',0,0,-1,'#b0d1dc']].map(([n,x,y,z,col])=>({n,col,v:new THREE.Vector3(x,y,z).applyQuaternion(inv)})).sort((a,b)=>a.v.z-b.v.z);
  const ox=78,oy=72;ctx.lineCap='round';ctx.font='bold 20px Segoe UI, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
  for(const {n,col,v} of axes){if(Math.hypot(v.x,v.y)<.34)continue;ctx.globalAlpha=v.z<-.03?.57:1;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+v.x*32,oy-v.y*32);ctx.stroke();ctx.fillText(n,ox+v.x*51,oy-v.y*51);}
  ctx.globalAlpha=1;ctx.fillStyle='#cadacf';ctx.beginPath();ctx.arc(ox,oy,3.4,0,Math.PI*2);ctx.fill();
 }
 projectLabel(){
  if(!this.anchor||this.landmark.hidden)return;
  const facing=this.camera.position.x>=this.controls.target.x?'L':'R';
  const anchor=this.labelAnchors?.[facing]||this.labelAnchors?.single||this.anchor;
  const w=this.holder.clientWidth,h=this.holder.clientHeight,p=anchor.clone().project(this.camera);
  const ax=(p.x*.5+.5)*w, ay=(-p.y*.5+.5)*h,sw=this.landmark.offsetWidth,sh=this.landmark.offsetHeight;
  const x=Math.max(6,Math.min(w-sw-6,ax+Math.max(25,Math.min(52,w*.085)))),y=Math.max(6,Math.min(h-sh-8,ay-sh-Math.min(30,h*.065)));
  this.landmark.style.left=x+'px';this.landmark.style.top=y+'px';
  this.leader?.setAttribute('x1',ax);this.leader?.setAttribute('y1',ay);this.leader?.setAttribute('x2',x+5);this.leader?.setAttribute('y2',y+sh-1);
 }
 resize(){const w=this.holder.clientWidth,h=this.holder.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.baseRadius&&!this.current.id)this.frameView(this.controls.target,new THREE.Vector3(...AXES[this.viewKey]||AXES.oblique),this.fullDistance(),false);this.invalidate();}
 async load(encoded,cards){
  if(!encoded)throw new Error('缺少本地模型文件。请将网页和 assets 文件夹放在一起。');
  let bytes;if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(encoded);else{const s=atob(encoded);bytes=Uint8Array.from(s,c=>c.charCodeAt(0));}
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');const model=gltf.scene;this.scene.add(model);model.updateMatrixWorld(true);
  const rawBounds=new THREE.Box3().setFromObject(model);if(rawBounds.isEmpty())throw new Error('模型中没有可显示的脑区。');
  const center=rawBounds.getCenter(new THREE.Vector3()),size=rawBounds.getSize(new THREE.Vector3()),scale=2/Math.max(size.x,size.y,size.z);
  const frame=new THREE.Group();this.scene.add(frame);frame.add(model);frame.scale.setScalar(scale);frame.position.copy(center).multiplyScalar(-scale);frame.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(frame);bounds.getSize(this.size);this.baseRadius=bounds.getBoundingSphere(new THREE.Sphere()).radius;
  model.traverse(o=>{
   if(!o.isMesh)return;
   let id='',side='M',layer='context',lobe='';
   for(let ancestor=o;ancestor;ancestor=ancestor.parent){if(ancestor.userData.region){id=ancestor.userData.region;side=ancestor.userData.side||'M';layer=ancestor.userData.layer||'surface';lobe=ancestor.userData.lobe||'';break;}}
   const valid=Boolean(cards[id]);if(valid){
    if(!this.regions.has(id))this.regions.set(id,new Set());this.regions.get(id).add(side);
    const names=new Set([id,...(lobe&&cards[lobe]?[lobe]:[])]);
    o.geometry.computeBoundingBox();const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    for(const name of names)for(const key of [name+':'+side,name+':B']){if(!this.geomData.has(key))this.geomData.set(key,new THREE.Box3());this.geomData.get(key).union(box);}
   }
   this.meshes.push(o);const mat=new THREE.MeshStandardMaterial({color:swatch(id),roughness:.86,metalness:0,side:THREE.DoubleSide});mat.forceSinglePass=true;
   o.material=mat;o.userData.atlas={id,side,layer,lobe,valid};
  });
  if(!this.regions.size)throw new Error('模型和学习卡片的脑区编号未匹配。');
  const ns='http://www.w3.org/2000/svg',overlay=document.createElementNS(ns,'svg');overlay.setAttribute('aria-hidden','true');overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';this.leader=document.createElementNS(ns,'line');this.leader.setAttribute('stroke','#d2d5bb');this.leader.setAttribute('stroke-width','1');this.leader.setAttribute('opacity','.9');overlay.append(this.leader);this.stage.insertBefore(overlay,this.landmark);this.leader.style.display='none';
  this.reset(false);return this.regions;
 }
 fullDistance(){
  const v=THREE.MathUtils.degToRad(this.camera.fov)/2;
  const halfHeight=this.size.y*.56+.07,halfWidth=Math.max(this.size.z,this.size.x)*.54+.07;
  return Math.max(halfHeight/Math.tan(v),halfWidth/(Math.tan(v)*this.camera.aspect))+.46;
 }
 frameView(target,direction,distance,animated){
  const dir=direction.clone().normalize();if(!dir.lengthSq())dir.set(...AXES.oblique).normalize();
  this.cancelMotion();if(!animated||reduceMotion){this.controls.target.copy(target);this.camera.position.copy(target).addScaledVector(dir,distance);this.controls.update();this.invalidate();return;}
  const delta=this.camera.position.clone().sub(this.controls.target),from=delta.clone().normalize(),axis=new THREE.Vector3().crossVectors(from,dir),angle=from.angleTo(dir);
  if(axis.lengthSq()<.000001){axis.crossVectors(from,new THREE.Vector3(0,1,0));if(axis.lengthSq()<.000001)axis.set(1,0,0);}
  this.motion={from,axis:axis.normalize(),angle,fromTarget:this.controls.target.clone(),toTarget:target.clone(),fromDist:delta.length(),toDist:distance,start:performance.now()};this.invalidate();
 }
 setView(key){this.viewKey=key;const target=this.controls.target;this.frameView(target,new THREE.Vector3(...(AXES[key]||AXES.oblique)),this.camera.position.distanceTo(target),true);}
 surfaceAnchor(id,side){
  const box=this.geomData.get(id+':'+side);if(!box)return null;const center=box.getCenter(new THREE.Vector3()),p=new THREE.Vector3(),best=center.clone();let dist=Infinity;
  for(const m of this.meshes){const a=m.userData.atlas;if((a.id!==id&&a.lobe!==id)||(side!=='B'&&a.side!==side))continue;
   const verts=m.geometry.attributes.position;for(let j=0;j<verts.count;j+=Math.max(1,Math.floor(verts.count/4000))){p.fromBufferAttribute(verts,j).applyMatrix4(m.matrixWorld);const d=p.distanceToSquared(center);if(d<dist){dist=d;best.copy(p);}}
  }return best;
 }
 reset(animated=true){this.current={id:null,side:'M',isolate:false};this.landmark.hidden=true;this.anchor=null;if(this.leader)this.leader.style.display='none';this.viewKey='oblique';this.paint();this.frameView(new THREE.Vector3(),new THREE.Vector3(...AXES.oblique),this.fullDistance(),animated);}
 select(id,side,isolate,label,animated=true){
  this.current={id,side,isolate};const box=this.geomData.get(id+':'+side)||this.geomData.get(id+':B');if(!box)return;
  this.anchor=box.getCenter(new THREE.Vector3());this.labelAnchors=side==='B'?{L:this.surfaceAnchor(id,'L'),R:this.surfaceAnchor(id,'R')}:{single:this.surfaceAnchor(id,side)};this.landmark.hidden=false;this.leader.style.display='block';
  document.getElementById('landmark-zh').textContent=label.zh;document.getElementById('landmark-en').textContent=label.en;
  this.paint();
  let direction=this.camera.position.clone().sub(this.controls.target).normalize();
  if(side==='L'||side==='R'){const turn=side==='L'?1:-1;if(direction.x*turn<.35)direction.set(turn,.23,.45);}
  if(!this.viewKey)direction.set(...AXES.oblique);
  const fitBox=box.getSize(new THREE.Vector3()),span=Math.max(fitBox.x,fitBox.y,fitBox.z);
  const distance=isolate?Math.max(.4,Math.max(span*.68,span*.6/this.camera.aspect)/Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))+.15):this.fullDistance()*.95;
  const aim=isolate?this.anchor:this.anchor.clone().multiplyScalar(.15);
  this.frameView(aim,direction,distance,animated);this.viewKey='custom';
 }
 paint(){
  const {id,side,isolate}=this.current;const active=m=>id&&(m.id===id||m.lobe===id)&&(side==='B'||side===m.side);const deep=id&&(obscured.has(id)||this.meshes.some(o=>active(o.userData.atlas)&&['deep','context'].includes(o.userData.atlas.layer)));
  for(const m of this.meshes){const d=m.userData.atlas,sel=active(d),mat=m.material;
   m.visible=!isolate||!!sel;if(!m.visible)continue;
   mat.color.set(sel?'#ffb866':swatch(d.id));mat.emissive.set(sel?'#8b3914':'#000000');mat.emissiveIntensity=sel?.24:0;
   let opacity=1;
   if(id&&!sel&&!isolate){
    if(deep){
     mat.color.lerp(new THREE.Color('#b0b9b4'),.5);
     if(d.layer==='surface')opacity=.047;
     else if(d.layer==='context')opacity=.023;
     else if(d.layer==='hind')opacity=.085;
     else opacity=.045;
    }else{
     mat.color.lerp(new THREE.Color('#b7bab0'),.47);
    }
   }
   const transparent=opacity<1; if(mat.transparent!==transparent){mat.transparent=transparent;mat.needsUpdate=true;}
   mat.opacity=opacity;mat.depthWrite=!transparent;mat.side=transparent?THREE.FrontSide:THREE.DoubleSide;
   m.renderOrder=sel?0:transparent?2:0;
  }
  this.invalidate();
 }
 zoom(factor){this.cancelMotion();const t=this.controls.target;const offset=this.camera.position.clone().sub(t);const d=THREE.MathUtils.clamp(offset.length()*factor,this.controls.minDistance,this.controls.maxDistance);this.camera.position.copy(t).add(offset.setLength(d));this.controls.update();this.invalidate();}
 bindInput(){
  const c=this.renderer.domElement;let down=null,moved=false,count=0;
  c.addEventListener('pointerdown',e=>{count++;if(count===1){down=[e.clientX,e.clientY];moved=false;}else moved=true;});
  c.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){moved=true;this.viewKey='custom';document.getElementById('view').value='custom';}});
  c.addEventListener('pointercancel',()=>{down=null;count=0;moved=false;});
  c.addEventListener('pointerup',e=>{count=Math.max(0,count-1);if(count||!down||moved||e.button!==0){if(!count)down=null;return;}down=null;
   const box=c.getBoundingClientRect();const p=new THREE.Vector2((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1);
   this.ray.setFromCamera(p,this.camera);const hits=this.ray.intersectObjects(this.meshes.filter(o=>o.visible&&o.userData.atlas.valid),false);
   const hit=hits.find(x=>x.object.material.opacity>.35)||hits[0];if(hit){const d=hit.object.userData.atlas;this.pick(d.id,d.side);}
  });
  this.stage.addEventListener('keydown',e=>{if(e.target!==this.stage)return;
   if(['+','=','-'].includes(e.key)){e.preventDefault();this.zoom(e.key==='-'?1.15:.87);return;}
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();const t=this.controls.target,offset=this.camera.position.clone().sub(t),s=new THREE.Spherical().setFromVector3(offset);
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')s.theta+=(e.key==='ArrowLeft'?1:-1)*.16;else s.phi+=(e.key==='ArrowUp'?-1:1)*.16;
   s.makeSafe();this.cancelMotion();this.camera.position.copy(t).add(new THREE.Vector3().setFromSpherical(s));this.controls.update();this.viewKey='custom';document.getElementById('view').value='custom';
  });
 }
}
