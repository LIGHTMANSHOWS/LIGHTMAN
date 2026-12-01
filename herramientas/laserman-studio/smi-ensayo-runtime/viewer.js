import {createScene} from './scene.js?v=smi-40d039b726';
import {createLedEngine} from './led-engine.js?v=smi-40d039b726';
import {validateProject} from './engine.js?v=smi-40d039b726';

const $=id=>document.getElementById(id);
const video=$('referenceVideo'),audio=$('showAudio'),timeline=$('timeline'),block=$('block'),play=$('play'),status=$('status');
const format=time=>`${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;
async function json(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('No se pudo cargar '+url);
  return response.json();
}
try{
  const [saved,fixture]=await Promise.all([json('smi-ensayo-runtime/show.json?v=smi-ada048dcab'),json('assets/jacket-patch.json')]);
  const project=validateProject(saved),referenceDuration=Number(saved.reference?.duration)||project.duration;
  const fps=Number(saved.reference?.fps)||30;
  let warning='',lastSync=-Infinity,stage=null,led=null,suits=[],lastTime=-1,lastDraw=-Infinity,buffers=[];
  const position=()=>Math.min(project.duration,Math.max(0,audio.currentTime));
  const referenceLimit=()=>Math.min(referenceDuration,Number.isFinite(video.duration)?video.duration:referenceDuration);
  const referenceTime=()=>Math.max(0,Math.min(referenceLimit()-1/fps,position()+(Number(saved.reference?.offset)||0)));
  const updateTime=()=>{
    if(!timeline.matches(':active'))timeline.value=position();
    $('time').textContent=format(position())+' / '+format(project.duration);
    status.textContent=warning||(position()>=referenceLimit()?'Cierre musical · el video de referencia ya terminó.':'');
    if(audio.currentTime>=project.duration&&!audio.paused)audio.pause();
  };
  const syncReference=(force=false)=>{
    const target=referenceTime(),atEnd=position()>=referenceLimit()-1/fps;
    if(video.readyState>=1&&(force||Math.abs(video.currentTime-target)>.12))video.currentTime=target;
    if(audio.paused||atEnd){if(!video.paused)video.pause();}
    else if(video.paused)void video.play().catch(()=>{});
  };
  const seek=value=>{
    const t=Math.min(project.duration,Math.max(0,Number(value)));
    if(Number.isFinite(t))audio.currentTime=t;
    syncReference(true);updateTime();
  };
  audio.volume=.75;
  video.muted=true;
  timeline.max=project.duration;
  timeline.oninput=()=>seek(timeline.value);
  for(const part of project.sequenceParts??[])block.add(new Option(part.name,part.start));
  block.onchange=()=>{if(block.value!=='')seek(block.value);block.value='';};
  audio.addEventListener('timeupdate',updateTime);
  audio.addEventListener('seeked',()=>{syncReference(true);updateTime();});
  audio.addEventListener('play',()=>{play.textContent='Ⅱ Pausar';syncReference();});
  audio.addEventListener('pause',()=>{play.textContent='▶ Reproducir';syncReference(true);});
  audio.addEventListener('ended',()=>{syncReference(true);updateTime();});
  audio.addEventListener('error',()=>{warning='No se pudo cargar la pista. Recarga el visor.';updateTime();});
  video.addEventListener('loadedmetadata',()=>syncReference(true));
  video.addEventListener('error',()=>{warning='No se pudo cargar el video de referencia.';updateTime();});
  play.onclick=()=>{
    if(!audio.paused){audio.pause();return;}
    if(position()>=project.duration-.02)seek(0);
    // Start both media from the same user gesture on mobile browsers.
    if(position()<referenceLimit()-1/fps)void video.play().catch(()=>{});
    void audio.play().catch(()=>{video.pause();warning='Toca Reproducir para iniciar la pista.';updateTime();});
  };
  play.disabled=timeline.disabled=block.disabled=false;
  updateTime();
  try{
    stage=createScene($('stage'),fixture);
    led=createLedEngine(fixture,stage.points);suits=project.tracks.filter(t=>t.type==='suit');
    let top=false;
    stage.view('front');
    $('view').disabled=false;
    $('view').onclick=()=>{
      top=!top;
      stage.view(top?'top':'front');
      $('view').textContent=top?'Vista frontal':'Vista cenital';
    };
  }catch(error){console.error(error);warning='El 3D requiere WebGL. Puedes reproducir el video y la pista.';updateTime();}
  function draw(now){
    requestAnimationFrame(draw);
    if(document.hidden)return;
    if(now-lastSync>=200){lastSync=now;syncReference();updateTime();}
    if(!stage||now-lastDraw<1000/30)return;
    lastDraw=now;
    const t=position();
    if(t!==lastTime){buffers=suits.map(track=>led.render(project,track,t));lastTime=t;}
    stage.update(project,t,buffers);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncReference(true);updateTime();}});
  requestAnimationFrame(draw);
}catch(error){
  console.error(error);
  status.textContent='No se pudo cargar el SMI. Recarga el visor.';
}
