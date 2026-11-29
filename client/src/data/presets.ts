import type { VoiceSettings } from '../types/studio';
export const defaultSettings: VoiceSettings = {
  language:'a',voice:'af_heart',blend:[],speed:1,pitch:0,sentencePause:0.12,paragraphPause:0.45,
  gain:0,bass:0,treble:0,effect:'clean',trimSilence:true,normalize:true,fadeIn:10,fadeOut:50,
};
export const presets: {name:string; description:string; values:Partial<VoiceSettings>}[] = [
  {name:'Natural',description:'Clean voice, natural pacing',values:{}},
  {name:'Narration',description:'Slower pace, more space between ideas',values:{speed:0.9,sentencePause:0.24,paragraphPause:0.8,bass:2}},
  {name:'Bright',description:'Quicker pace with a treble lift',values:{speed:1.12,treble:3,sentencePause:0.08}},
  {name:'Broadcast',description:'Lower register and fuller low end',values:{pitch:-1,bass:3,treble:1,speed:0.98}},
  {name:'Soft room',description:'A small room echo with a relaxed pace',values:{speed:0.94,effect:'room',gain:-2}},
];

export type NumericKey='speed'|'pitch'|'sentencePause'|'paragraphPause'|'gain'|'bass'|'treble'|'fadeIn'|'fadeOut';
export type Tab='Voice'|'Delivery'|'Finish';
const signed=(unit:string)=>(v:number)=>`${v>0?'+':''}${v} ${unit}`;
export const effectLabels:Record<VoiceSettings['effect'],string>={clean:'Clean studio',room:'Small room echo',radio:'Radio bandpass'};
export const sliders:Record<NumericKey,{label:string;short:string;tab:Tab;min:number;max:number;step:number;format:(v:number)=>string}>={
  speed:{label:'Speaking speed',short:'Speed',tab:'Delivery',min:0.5,max:2,step:0.01,format:v=>`${v.toFixed(2)}×`},
  pitch:{label:'Pitch',short:'Pitch',tab:'Delivery',min:-12,max:12,step:0.5,format:signed('st')},
  sentencePause:{label:'Space between segments',short:'Segment gap',tab:'Delivery',min:0,max:3,step:0.01,format:v=>`${v.toFixed(2)} s`},
  paragraphPause:{label:'Space between paragraphs',short:'Paragraph gap',tab:'Delivery',min:0,max:5,step:0.05,format:v=>`${v.toFixed(2)} s`},
  gain:{label:'Output gain',short:'Gain',tab:'Finish',min:-12,max:12,step:1,format:signed('dB')},
  bass:{label:'Bass · low warmth',short:'Bass',tab:'Finish',min:-10,max:10,step:1,format:signed('dB')},
  treble:{label:'Treble · presence',short:'Treble',tab:'Finish',min:-10,max:10,step:1,format:signed('dB')},
  fadeIn:{label:'Fade in',short:'Fade in',tab:'Finish',min:0,max:2000,step:10,format:v=>`${v} ms`},
  fadeOut:{label:'Fade out',short:'Fade out',tab:'Finish',min:0,max:2000,step:10,format:v=>`${v} ms`},
};
export interface Change { key:string; label:string; tab:Tab; from:string; to:string }
const onOff=(v:boolean)=>v?'On':'Off';
export function changes(from:VoiceSettings,to:VoiceSettings):Change[]{
  const rows:Change[]=(Object.keys(sliders) as NumericKey[]).filter(k=>from[k]!==to[k]).map(k=>({key:k,label:sliders[k].short,tab:sliders[k].tab,from:sliders[k].format(from[k]),to:sliders[k].format(to[k])}));
  if(from.effect!==to.effect)rows.push({key:'effect',label:'Space',tab:'Finish',from:effectLabels[from.effect],to:effectLabels[to.effect]});
  if(from.trimSilence!==to.trimSilence)rows.push({key:'trimSilence',label:'Trim silence',tab:'Finish',from:onOff(from.trimSilence),to:onOff(to.trimSilence)});
  if(from.normalize!==to.normalize)rows.push({key:'normalize',label:'Normalize',tab:'Finish',from:onOff(from.normalize),to:onOff(to.normalize)});
  return rows;
}
export function presetTarget(settings:VoiceSettings,values:Partial<VoiceSettings>):VoiceSettings{
  return {...structuredClone(defaultSettings),language:settings.language,voice:settings.voice,blend:settings.blend,...values};
}
