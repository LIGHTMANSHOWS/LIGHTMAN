import {createScene} from './scene.js';
import {createLedEngine} from './led-engine.js';
import {validateProject} from './engine.js';

const $=id=>document.getElementById(id);
const video=$('referenceVideo'), timeline=$('timeline'), block=$('block'), play=$('play'), status=$('status');
const format=time=>`${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;
async function json(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('No se pudo cargar '+url);
  return response.json();
}
try{
  const [saved,fixture]=await Promise.all([json('smi-ensayo-runtime/show.json'),json('assets/jacket-patch.json')]);
  const project=validateProject(saved);
  const position=()=>Math.min(project.duration,video.currentTime);
  const updateTime=()=>{
    if(!timeline.matches(':active'))timeline.value=position();
    $('time').textContent=format(position())+' / '+format(project.duration);
    if(video.currentTime>=project.duration&&!video.paused)video.pause();
  };
  const seek=value=>{
    const t=Math.min(project.duration,Math.max(0,Number(value)));
    if(Number.isFinite(t))video.currentTime=t;
    updateTime();
  };
  video.volume=.75;
  timeline.max=project.duration;
  timeline.oninput=()=>seek(timeline.value);
  for(const part of project.sequenceParts??[])block.add(new Option(part.name,part.start));
  block.onchange=()=>{if(block.value!=='')seek(block.value);block.value='';};
  video.addEventListener('timeupdate',updateTime);
  video.addEventListener('seeked',updateTime);
  video.addEventListener('play',()=>{play.textContent='Ⅱ Pausar';});
  video.addEventListener('pause',()=>{play.textContent='▶ Reproducir';});
  video.addEventListener('error',()=>{status.textContent='No se pudo reproducir el video.';});
  play.onclick=()=>{
    if(!video.paused){video.pause();return;}
    if(position()>=project.duration)seek(0);
    void video.play().catch(()=>{status.textContent='Toca Reproducir para iniciar el video.';});
  };
  play.disabled=timeline.disabled=block.disabled=false;
  updateTime();
  try{
    const stage=createScene($('stage'),fixture);
    const led=createLedEngine(fixture,stage.points),suits=project.tracks.filter(t=>t.type==='suit');
    let lastTime=-1,lastDraw=-Infinity,buffers=[],top=false;
    stage.view('front');
    $('view').disabled=false;
    $('view').onclick=()=>{
      top=!top;
      stage.view(top?'top':'front');
      $('view').textContent=top?'Vista frontal':'Vista cenital';
    };
    function draw(now){
      requestAnimationFrame(draw);
      if(document.hidden||now-lastDraw<1000/30)return;
      lastDraw=now;
      const t=position();
      if(t!==lastTime){buffers=suits.map(track=>led.render(project,track,t));lastTime=t;}
      stage.update(project,t,buffers);
    }
    requestAnimationFrame(draw);
    status.textContent='';
  }catch(error){console.error(error);status.textContent='El 3D requiere WebGL. Puedes reproducir el video.';}
}catch(error){
  console.error(error);
  status.textContent='No se pudo cargar el SMI. Recarga el visor.';
}
