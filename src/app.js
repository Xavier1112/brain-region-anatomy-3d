import {BrainScene} from './scene';
import {swatch,directoryGroups,groupName,sides,icon,textSafe as esc} from './anatomy';
const $=id=>document.getElementById(id);
let scene,ready=false,id=null,side='M',isolated=false,activeTour=null,step=0,mode='regions',audioLang=null,query='';
const cards=window.ATLAS_DATA?.cards||{},tours=window.ATLAS_DATA?.tours||[],audioExt=window.ATLAS_DATA?.audioExtension||'mp3';
const audio=new Audio();audio.preload='none';let audioError='',audioSerial=0;
let available=new Map();const expanded=new Set(['大脑各叶','边缘系统']);
const regions=()=>Array.from(available.keys());const sideName=s=>sides[s]||sides.M;
const splitWhole=new Set(['midbrain','pons','medulla','optic_chiasm']);
function sideDescription(key,s){
 if(key==='cerebellum'&&s==='M')return ['小脑正中部','Midline cerebellum'];
 if((splitWhole.has(key)||key==='cerebellum')&&s==='B')return ['整体','Whole structure'];
 if(splitWhole.has(key)&&(s==='L'||s==='R'))return s==='L'?['左半','Left half']:['右半','Right half'];
 if(s==='M')return ['整体','Whole structure'];
 return s==='B'?['双侧','Bilateral']:s==='L'?['左侧','Left']:['右侧','Right'];
}
function landmarkLabel(key,s){const [zh,en]=sideDescription(key,s),c=cards[key];return {zh:(s==='M'&&key!=='cerebellum'?'':zh+' · ')+c.zh,en:(s==='M'&&key!=='cerebellum'?'':en+' · ')+c.en};}
const testSelector='data-testid=';
window.atlasState=()=>({ready,region:id,side,isolate:isolated,tour:activeTour?.id||null,step,regions:regions(),sides:Object.fromEntries([...available].map(([key,set])=>[key,[...set]])),view:scene?.viewKey||null,audio:{lang:audioLang,paused:audio.paused,currentTime:audio.currentTime,error:audioError},meshes:scene?.meshes?.length||0,visibleMeshes:scene?.meshes.filter(x=>x.visible).length||0});
document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon));
function openDrawer(on){
 $('library').classList.toggle('open',on);document.querySelector('.drawer-scrim').hidden=!on;$('menu').setAttribute('aria-expanded',String(on));
 if(on){if(mode==='regions')$('search').focus();else $('regions-tab').focus();}
}
$('menu').onclick=()=>openDrawer(!$('library').classList.contains('open'));document.querySelector('.drawer-close').onclick=()=>{openDrawer(false);$('menu').focus();};document.querySelector('.drawer-scrim').onclick=()=>openDrawer(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('library').classList.contains('open')){openDrawer(false);$('menu').focus();}}});
$('about').onclick=()=>$('about-dialog').showModal();$('close-about').onclick=()=>$('about-dialog').close();$('about-dialog').onclick=e=>{if(e.target===$('about-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}};
function setMode(value){mode=value;$('regions-tab').classList.toggle('selected',mode==='regions');$('tours-tab').classList.toggle('selected',mode==='tours');$('regions-tab').setAttribute('aria-pressed',mode==='regions');$('tours-tab').setAttribute('aria-pressed',mode==='tours');$('region-panel').hidden=mode!=='regions';$('tour-panel').hidden=mode!=='tours';}
$('regions-tab').onclick=()=>setMode('regions');$('tours-tab').onclick=()=>setMode('tours');
function parsedSearch(value){
 let s=value.trim().toLowerCase().normalize('NFKC').replaceAll('_',' '),which=null;
 if(/^(左侧?|左半球)\s*/.test(s)||/\bleft\b/.test(s))which='L';else if(/^(右侧?|右半球)\s*/.test(s)||/\bright\b/.test(s))which='R';
 if(which)s=s.replace(/^(左半球|右半球|左侧?|右侧?)\s*/,'').replace(/\b(left|right)\b/g,'').trim();return {s,which};
}
function matches(key,s){const c=cards[key];const parts=[key.replaceAll('_',' '),c.zh,c.en,...(c.aliases||[])];const tokens=s.split(/\s+/).filter(Boolean);return tokens.every(t=>parts.some(p=>String(p).toLowerCase().normalize('NFKC').includes(t)));}
function row(key,which){const c=cards[key],active=key===id;return '<button class="row'+(active?' on':'')+'" data-region="'+esc(key)+'" aria-pressed="'+active+'" '+testSelector+'"region-'+esc(key)+'"><i class="swatch" style="--sw:'+swatch(key)+'"></i><span><strong>'+esc((which?sideName(which)[0]+'侧 · ':'')+c.zh)+'</strong><small lang="en">'+esc(c.en)+'</small></span></button>';}
function renderDirectory(){
 const {s,which}=parsedSearch(query);let count=0;
 const html=directoryGroups(regions()).map(([group,keys])=>{
  const found=keys.filter(k=>matches(k,s)&&(!which||available.get(k).has(which)));if(!found.length)return '';
  count+=found.length;const open=!!query||expanded.has(group);return '<details class="group" data-group="'+esc(group)+'" '+(open?'open':'')+'><summary>'+esc(group)+'</summary>'+found.map(k=>row(k,which)).join('')+'</details>';
 }).join('');
 $('directory').innerHTML=html||'<p class="empty">'+(query?'没有匹配的脑区。可尝试英文名称、缩写或省略侧别。':'正在准备目录…')+'</p>';
 $('directory').querySelectorAll('details').forEach(d=>d.ontoggle=()=>{if(!query){if(d.open)expanded.add(d.dataset.group);else expanded.delete(d.dataset.group);}});
 $('directory').querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{select(b.dataset.region,which);openDrawer(false);});
}
$('search').addEventListener('input',e=>{query=e.target.value;renderDirectory();});
$('search').addEventListener('keydown',e=>{if(e.key==='Enter')$('directory').querySelector('button[data-region]')?.click();});
function renderTours(){
 $('tour-list').innerHTML=tours.map((t,i)=>'<button class="tour-row'+(activeTour?.id===t.id?' on':'')+'" data-tour="'+esc(t.id)+'" '+testSelector+'"tour-'+esc(t.id)+'"><span>'+icon('route')+'</span><span><strong>'+esc(t.zh)+'</strong><small lang="en">'+esc(t.en)+'</small></span></button>').join('');
 $('tour-list').querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>{startTour(b.dataset.tour);openDrawer(false);});
}
function renderTourNav(){
 const pane=$('tour-nav');pane.hidden=!activeTour;if(!activeTour){pane.innerHTML='';return;}
 const t=activeTour,s=t.steps[step];
 pane.innerHTML='<div class="tour-box"><header><span>'+esc(t.zh)+'</span><button class="mini" id="exit-tour" title="退出导览" aria-label="退出导览">'+icon('close')+'</button></header><p class="question">'+esc(t.question.zh)+'</p><p class="en-text" lang="en">'+esc(t.question.en)+'</p><p class="question">'+esc(s.zh)+'</p><p class="en-text" lang="en">'+esc(s.en)+'</p><div class="tour-controls"><button id="prev-step" '+(step===0?'disabled':'')+'>上一步</button><span>'+String(step+1)+' / '+String(t.steps.length)+'</span><button id="next-step" '+testSelector+'"tour-next">'+(step+1===t.steps.length?'完成导览':'下一步')+'</button></div></div>';
 $('exit-tour').onclick=()=>{activeTour=null;step=0;renderTourNav();renderTours();};
 $('prev-step').onclick=()=>goStep(step-1);$('next-step').onclick=()=>{if(step===t.steps.length-1){reset();}else goStep(step+1);};
}
function startTour(key){if(!ready)return;const t=tours.find(t=>t.id===key);if(!t)return;const steps=t.steps.filter(s=>available.has(s.region));if(!steps.length)return;activeTour={...t,steps};goStep(0);}
function goStep(n){step=n;select(activeTour.steps[n].region,null,true);}
function sideChoices(key){const found=available.get(key)||new Set();const paired=found.has('L')&&found.has('R');return paired?['B','L','R',...(found.has('M')?['M']:[])]:Array.from(found);}
function select(key,s=null,keepTour=false){
 if(!available.has(key))return;
 if(!keepTour){activeTour=null;step=0;}
 stopAudio();const changed=id!==key;id=key;const opts=sideChoices(key);side=opts.includes(s)?s:opts[0];if(changed)isolated=false;
 scene.select(id,side,isolated,landmarkLabel(key,side));
 $('view').value='custom';$('isolate').disabled=false;$('isolate').setAttribute('aria-pressed',String(isolated));$('iso-label').textContent=isolated?'恢复周围结构':'单独显示';
 expanded.add(groupName(key));renderCard();renderDirectory();renderTours();renderTourNav();$('study').scrollTop=0;
}
function reset(){
 activeTour=null;step=0;id=null;side='M';isolated=false;stopAudio();scene?.reset();$('view').value='oblique';$('isolate').disabled=true;$('isolate').setAttribute('aria-pressed','false');$('iso-label').textContent='单独显示';renderCard();renderDirectory();renderTours();renderTourNav();$('study').scrollTop=0;
}
$('reset').onclick=reset;$('zoom-in').onclick=()=>scene?.zoom(.83);$('zoom-out').onclick=()=>scene?.zoom(1.2);$('view').onchange=e=>{if(ready)scene.setView(e.target.value);};
$('isolate').onclick=()=>{if(!id)return;isolated=!isolated;scene.select(id,side,isolated,landmarkLabel(id,side));$('iso-label').textContent=isolated?'恢复周围结构':'单独显示';$('isolate').setAttribute('aria-pressed',String(isolated));};
function block(zh,en,content){return '<section class="card-block"><h3>'+zh+'<em lang="en">'+en+'</em></h3><p>'+esc(content?.zh)+'</p><p class="en-text" lang="en">'+esc(content?.en)+'</p></section>';}
function showHome(){
 const lobes=['frontal_lobe','parietal_lobe','temporal_lobe','occipital_lobe'].filter(k=>available.has(k));
 const suggestions=['hippocampus','thalamus','cerebellum'].filter(k=>available.has(k));
 return '<div class="card-type">全脑概览</div><h2 class="card-title">认识人脑</h2><p class="card-en" lang="en">The human brain</p><p class="lead">先从脑叶辨认方向，再逐层探索皮层下的核团和通路。</p><p class="en-text" lang="en">Start with the lobes, then explore the nuclei and pathways beneath the cortex.</p>'+
 (lobes.length?'<section class="card-block"><h3>脑叶配色<em lang="en">Cerebral lobes</em></h3><div class="legend">'+lobes.map(k=>'<button data-home-region="'+k+'"><i class="swatch" style="--sw:'+swatch(k)+'"></i><span>'+esc(cards[k].zh)+'<small lang="en">'+esc(cards[k].en)+'</small></span></button>').join('')+'</div></section>':'')+
 (suggestions.length?'<section class="card-block"><h3>定位一个结构<em lang="en">Find a structure</em></h3><div class="suggest">'+suggestions.map(k=>'<button data-home-region="'+k+'">'+esc(cards[k].zh)+'</button>').join('')+'</div></section>':'')+
 '<section class="card-block"><h3>课程导览<em lang="en">Guided study</em></h3><div class="suggest">'+tours.map(t=>'<button data-start-tour="'+esc(t.id)+'">'+esc(t.zh)+'</button>').join('')+'</div></section>';
}
function sourceLink(ref){
 const value=String(ref);
 const url=value.match(/https?:\/\/[^\s）)]+/);if(!url)return esc(value);
 const start=url.index,end=start+url[0].length;return esc(value.slice(0,start))+'<a target="_blank" rel="noopener" href="'+esc(url[0])+'">'+esc(url[0])+'</a>'+esc(value.slice(end));
}
function renderCard(){
 const panel=$('card');
 if(!id){panel.innerHTML=showHome();panel.querySelectorAll('[data-home-region]').forEach(b=>b.onclick=()=>select(b.dataset.homeRegion));panel.querySelectorAll('[data-start-tour]').forEach(b=>b.onclick=()=>{setMode('tours');startTour(b.dataset.startTour);});return;}
 const c=cards[id],choices=sideChoices(id),label=sideDescription(id,side)[0];
 panel.innerHTML='<div class="card-type">'+esc(groupName(id))+' · '+esc(label)+'</div><h2 class="card-title" data-testid="card-zh">'+esc(c.zh)+'</h2><p class="card-en" lang="en">'+esc(c.en)+'</p>'+
 (choices.length>1?'<div class="side-picker" aria-label="选择侧别">'+choices.map(s=>'<button class="side-button" data-side="'+s+'" data-testid="side-'+s+'" aria-pressed="'+(s===side)+'">'+esc(sideDescription(id,s)[0]+(s==='L'||s==='R'?' '+s:''))+'</button>').join('')+'</div>':'')+
 '<div class="audio"><button id="voice-zh" data-testid="audio-zh" aria-pressed="false"></button><button id="voice-en" data-testid="audio-en" aria-pressed="false"></button><button id="audio-stop" data-testid="audio-stop" class="stop" title="停止朗读" aria-label="停止朗读">'+icon('stop')+'</button></div><p id="audio-error" class="en-text" role="status" hidden></p>'+
 block('解剖位置','Location',c.location)+block('主要功能','Function',c.function)+block('课程联系','In the course',c.example)+
 '<details class="reference"><summary>参考来源 · Sources</summary><ul class="ref-list">'+(c.refs||[]).map(r=>'<li>'+sourceLink(r)+'</li>').join('')+'</ul></details>';
 panel.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>select(id,b.dataset.side,!!activeTour));$('voice-zh').onclick=()=>playVoice('zh');$('voice-en').onclick=()=>playVoice('en');$('audio-stop').onclick=()=>stopAudio();updateAudio();
}
function updateAudio(){
 if(!$('voice-zh'))return;
 for(const lang of ['zh','en']){const playing=audioLang===lang&&!audio.paused,paused=audioLang===lang&&audio.paused&&audio.currentTime>0;
  const b=$('voice-'+lang);b.innerHTML=icon(playing?'pause':'play')+(lang==='zh'?(playing?'暂停中文':paused?'继续中文':'中文朗读'):(playing?'Pause EN':paused?'Resume EN':'English audio'));b.setAttribute('aria-pressed',String(playing));}
 $('audio-stop').disabled=!audioLang;$('audio-error').hidden=!audioError;$('audio-error').textContent=audioError;
}
function stopAudio(){audioSerial++;audioLang=null;audioError='';audio.pause();if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load();}updateAudio();}
async function playVoice(lang){
 if(!id)return;if(audioLang===lang&&!audio.paused){audio.pause();updateAudio();return;}
 if(audioLang!==lang){stopAudio();audioLang=lang;audio.src='assets/audio/'+encodeURIComponent(id)+'.'+lang+'.'+audioExt;}
 audioError='';const current=audioSerial;try{await audio.play();}catch(e){if(current===audioSerial&&e.name!=='AbortError')audioError='朗读载入失败，请确认 assets/audio 文件夹与网页一同保存。';}updateAudio();
}
audio.addEventListener('playing',updateAudio);audio.addEventListener('pause',updateAudio);audio.addEventListener('ended',()=>{audioLang=null;updateAudio();});
function fail(e){const loading=$('loading');loading.hidden=false;loading.dataset.error='true';loading.textContent=e?.message?.includes('WebGL')?'当前浏览器的三维图形不可用，请启用硬件加速后重新打开。':(e?.message||'图谱无法载入，请保留页面配套的 assets 文件夹。');console.error(e);}
async function start(){
 try{
  if(!Object.keys(cards).length)throw new Error('缺少本地学习卡片。请将网页和 assets 文件夹放在一起。');
  scene=new BrainScene((key,s)=>select(key,s));available=await scene.load(window.ATLAS_GLB_BASE64,cards);window.ATLAS_GLB_BASE64=null;ready=true;$('loading').hidden=true;renderCard();renderTours();renderDirectory();
 }catch(e){fail(e);}
}
start();
