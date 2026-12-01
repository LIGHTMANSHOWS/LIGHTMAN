import {activeCue,trackEnabled} from './engine.js';
import {compositeLaserFrame,compositeProjectedLaserFrame} from './laser-composite.js?v=encuadre-thriller';
import {projectDrawing,projectPoint} from './projection.js';
// The two preview performers share one complete programmed image.
// Never copy timeline layers or multiply samples in the physical DAC stream.
export const previewPerformerCount=2;
export function performerLayout(project,time,composition=project){
  const suits=project.tracks.filter(t=>t.type==='suit'),lasers=project.tracks.filter(t=>t.type==='laser');
  const source=suits.find(t=>t.id===project.effectSpace?.actorTrackId)||suits[0];
  const center=source.position,spacing=2.6,spread=project.stage.rigHeight*.53;
  const lateralOffsets=Array.from({length:previewPerformerCount},(_,i)=>(i-(previewPerformerCount-1)/2)*spacing);
  const projectors=lateralOffsets.map(x=>[x,project.stage.rigHeight,-.3]);
  const matchesOutput=composition.suiteShowId==='smi-completo-fb3'&&project.projection;
  const offset=[(center[0]-lasers[0].position[0])/spread,(center[2]-lasers[0].position[2])/spread];
  let drawing;
  if(matchesOutput)drawing=compositeProjectedLaserFrame(composition,time,lasers[0].id);
  else{
    const frame=compositeLaserFrame(composition,time,lasers[0].id);
    const paths=frame.paths.map(path=>({...path,points:path.points.map(p=>[p[0]-offset[0],p[1]-offset[1]])}));
    let maximum=1;for(const path of paths)for(const p of path.points)for(const v of p)maximum=Math.max(maximum,Math.abs(v));
    drawing=projectDrawing({paths:paths.map(path=>({...path,points:path.points.map(p=>p.map(v=>v/maximum))}))},project.projection);
  }
  const first=lasers.filter(t=>trackEnabled(project,t)).map(t=>activeCue(t.cues,time)).find(Boolean);
  const discrete=drawing.paths.length>0&&drawing.paths.every(path=>{
    const [a]=path.points;return path.points.every(p=>Math.hypot(p[0]-a[0],p[1]-a[1])<.02);
  });
  const framing=matchesOutput?projectPoint([0,0],project.projection):null;
  const positions=framing?projectors.map(([x,,z])=>[x+framing[0]*spread,center[1],z+framing[1]*spread]):
    lateralOffsets.map(x=>[center[0]+x,center[1],center[2]]);
  return {positions,
    // Ceiling mounts are fixed in stage space, independent of the body pose.
    projectors, origins:matchesOutput?projectors:lateralOffsets.map(x=>[center[0]+x,0,center[2]]), spread,
    projectionCorners:matchesOutput?project.projection.corners:null,
    sourceSuitIndex:suits.indexOf(source),drawing,discrete,
    height:first?.projectionHeight??(['hands','handPinch'].includes(first?.shape)?1.235:.035),
    lit:drawing.paths.some(p=>p.color!=='#000000'&&p.points.length>1)};
}
