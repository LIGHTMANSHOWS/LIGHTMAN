import {compositeLaserFrame} from './laser-composite.js?v=smi-40d039b726';
import {sequenceMix,sequencePartProject,sequenceProjectAt} from './sequence-context.js?v=smi-40d039b726';
import {blendLaserFrames} from './transitions.js?v=smi-40d039b726';

// Presentation space deliberately excludes the show/event optical calibration.
// Authored effect enlargement remains visible; the physical path never imports this module.
const visualScale=.6;
const layouts=new WeakMap();
export function independentPreview(project){return project.suiteShowId==='smi-completo-fb3';}
export function previewFormation(composition,revision=0){
  const cached=layouts.get(composition);
  if(cached?.revision===revision)return cached.result;
  let radius=0;
  const parts=composition.sequenceParts||[{context:{stage:composition.stage},id:null}];
  for(const part of parts){
    let cueScale=1;
    for(const track of composition.tracks)if(track.type==='laser')for(const cue of track.cues)
      if(!part.id||cue.sequenceId===part.id)cueScale=Math.max(cueScale,cue.projectionScale??1);
    radius=Math.max(radius,part.context.stage.rigHeight*.53*visualScale*(part.context.projectionScale??1)*cueScale);
  }
  const spacing=radius*2+.6;
  const result={spacing,bounds:{min:[-spacing/2-radius,-.1,-radius-.4],max:[spacing/2+radius,composition.stage.rigHeight+.3,radius+.4]}};
  layouts.set(composition,{revision,result});return result;
}
export function previewDrawing(composition,time,partScale=1){
  const mix=sequenceMix(composition,time);
  if(mix)return blendLaserFrames(
    previewDrawing(sequencePartProject(composition,mix.from),time,mix.from.context.projectionScale??1),
    previewDrawing(sequencePartProject(composition,mix.to),time,mix.to.context.projectionScale??1),mix.amount,'fade');
  const project=sequenceProjectAt(composition,time);
  if(composition.sequenceParts)partScale=composition.sequenceParts.find(p=>p.id===project.sequencePartId)?.context.projectionScale??1;
  const source=project.tracks.find(t=>t.id===project.effectSpace?.actorTrackId)||project.tracks.find(t=>t.type==='suit');
  const laser=project.tracks.find(t=>t.type==='laser'),spread=project.stage.rigHeight*.53;
  const offset=[(source.position[0]-laser.position[0])/spread,(source.position[2]-laser.position[2])/spread];
  const frame=compositeLaserFrame(project,time,laser.id);
  return {paths:frame.paths.map(path=>({...path,points:path.points.map(p=>p.map((v,i)=>(v-offset[i])*visualScale*partScale*(path.projectionScale??1)))}))};
}
