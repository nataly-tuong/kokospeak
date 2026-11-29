import { useRef,useState } from 'react';
import { Check,ChevronDown,Download,RotateCcw,Upload,X } from 'lucide-react';
import Modal from './Modal';
import { languages,voices } from '../data/voices';
import { changes,effectLabels,presets,presetTarget,sliders,type NumericKey,type Tab } from '../data/presets';
import type { BlendVoice,LanguageCode,VoiceSettings } from '../types/studio';

interface Props { settings:VoiceSettings; onChange:(settings:VoiceSettings)=>void; onLanguage:(language:LanguageCode)=>void; busy:boolean; ffmpeg:boolean; onSave:()=>void; onImport:(file:File)=>void }
interface Snapshot { preset:string; before:VoiceSettings; after:VoiceSettings }

const colors=['#8fb4ff','#f0a36b','#f08fb8'];
const tabs:Tab[]=['Voice','Delivery','Finish'];
const clampShare=(x:number)=>Math.max(0,Math.min(100,Math.round(Number.isFinite(x)?x:0)));

function normalize(list:BlendVoice[]):BlendVoice[]{
  const total=list.reduce((sum,b)=>sum+b.weight,0);
  const out=list.map(b=>({voice:b.voice,weight:total?Math.round(b.weight/total*100):Math.round(100/list.length)}));
  if(out.length)out[0]!.weight+=100-out.reduce((sum,b)=>sum+b.weight,0);
  return out;
}
function rebalance(list:BlendVoice[],index:number,share:number):BlendVoice[]{
  const value=clampShare(share);
  const others=list.filter((_,i)=>i!==index);
  const rest=others.reduce((sum,b)=>sum+b.weight,0);
  const left=100-value;
  const out=list.map((b,i)=>i===index?{voice:b.voice,weight:value}:{voice:b.voice,weight:rest?Math.round(left*b.weight/rest):Math.round(left/others.length)});
  const fix=out.findIndex((_,i)=>i!==index);
  if(fix>=0)out[fix]!.weight+=100-out.reduce((sum,b)=>sum+b.weight,0);
  return out;
}

function Chevron(){return <ChevronDown className="chev" size={14} aria-hidden="true"/>;}

export default function VoicePanel({settings,onChange,onLanguage,busy,ffmpeg,onSave,onImport}:Props){
  const recipe=useRef<HTMLInputElement>(null);
  const [tab,setTab]=useState<Tab>('Voice');
  const [presetName,setPresetName]=useState('Natural');
  const [pending,setPending]=useState<string|null>(null);
  const [undo,setUndo]=useState<Snapshot|null>(null);
  const preset=presets.find(p=>p.name===presetName)??presets[0]!;
  const edits=changes(presetTarget(settings,preset.values),settings);
  const edited=edits.length>0;
  const fromDefault=changes(presetTarget(settings,{}),settings);
  const counts=Object.fromEntries(tabs.map(t=>[t,fromDefault.filter(c=>c.tab===t).length+(t==='Voice'&&settings.blend.length?1:0)])) as Record<Tab,number>;
  const options=Object.entries(voices[settings.language]);
  const shares=normalize(settings.blend);
  const canUndo=Boolean(undo&&undo.after===settings);
  const pendingPreset=presets.find(p=>p.name===pending);

  function set<K extends keyof VoiceSettings>(key:K,value:VoiceSettings[K]){onChange({...settings,[key]:value});}
  function apply(name:string){
    const next=presets.find(p=>p.name===name);if(!next)return;
    const after=presetTarget(settings,next.values);
    const moved=name!==presetName||changes(settings,after).length>0;
    onChange(after);setPresetName(name);setPending(null);
    setUndo(moved?{preset:presetName,before:settings,after}:null);
  }
  function pick(name:string){
    if(name===presetName&&!edited)return;
    if(edited&&name!==presetName){setPending(name);return;}
    apply(name);
  }
  function slider(key:NumericKey){
    const spec=sliders[key];const value=settings[key];const base=presetTarget(settings,{})[key];const changed=value!==base;
    return <div className="srow" key={key}>
      <div className="srow-head"><label htmlFor={`setting-${key}`}>{spec.label}{changed&&<span className="mod" title="Changed from default"/>}</label><output htmlFor={`setting-${key}`}>{spec.format(value)}{changed&&<span> · default {spec.format(base)}</span>}</output></div>
      <input id={`setting-${key}`} type="range" min={spec.min} max={spec.max} step={spec.step} value={value} onChange={e=>set(key,Number(e.target.value))}/>
    </div>;
  }

  return <section className="panel glass voice" aria-labelledby="voice-heading">
    <fieldset className="plain" disabled={busy}>
      <div className="voice-head">
        <h2 id="voice-heading">Voice</h2>
        <div className="tools">
          <button className="k-btn k-ghost icon tip end" aria-label="Export settings file" data-tip="Export all settings as a .json file" onClick={onSave}><Download size={14}/></button>
          <button className="k-btn k-ghost icon tip end" aria-label="Import settings file" data-tip="Import a settings .json file" onClick={()=>recipe.current?.click()}><Upload size={14}/></button>
          <button className="k-btn k-ghost icon tip end" aria-label="Reset to defaults" data-tip="Reset all voice settings to defaults" onClick={()=>pick('Natural')}><RotateCcw size={14}/></button>
        </div>
        <input ref={recipe} type="file" accept=".json,application/json" hidden aria-label="Import settings file" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)onImport(file);}}/>
      </div>
      <div className="voice-top">
        <div className="chips" role="group" aria-label="Presets">{presets.map(p=>{const on=p.name===presetName;return <button key={p.name} className={`k-btn k-chip ${on?'is-selected':''}`} aria-pressed={on} title={p.description} onClick={()=>pick(p.name)}>{on&&<Check size={12} strokeWidth={2.5} aria-hidden="true"/>}{on&&edited?`${p.name} · edited`:p.name}</button>;})}</div>
        <div className="preset-card well">
          <div className="row">
            <span><b>{preset.name}</b><span> · {preset.description}</span></span>
            {edited&&<button className="k-btn k-ghost sm" onClick={()=>apply(presetName)}>Revert</button>}
            {!edited&&canUndo&&<button className="k-btn k-ghost sm" onClick={()=>{if(undo){onChange(undo.before);setPresetName(undo.preset);setUndo(null);}}}>Undo</button>}
          </div>
          <div className="diffs">{fromDefault.length?fromDefault.map(c=><span key={c.key} className="diff"><span>{c.label}</span>{c.to}</span>):<span className="note">Default settings. Nothing changed.</span>}</div>
        </div>
        <div className="seg well" role="group" aria-label="Voice settings">{tabs.map(t=><button key={t} className={`k-btn k-tab ${tab===t?'is-selected':''}`} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}{counts[t]>0&&<span className="count" title="Changed from default">{counts[t]}</span>}</button>)}</div>
      </div>
      <div className="voice-body scroll">
        {tab==='Voice'&&<div className="stack">
          <div className="grid-2">
            <label className="field"><span>Language</span><span className="sel"><select className="k-field" value={settings.language} onChange={e=>onLanguage(e.target.value as LanguageCode)}>{Object.entries(languages).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><Chevron/></span></label>
            <label className="field"><span>Base voice</span><span className="sel"><select className="k-field" value={settings.voice} onChange={e=>set('voice',e.target.value)}>{options.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><Chevron/></span></label>
          </div>
          <p className="voice-id">Script ID <b>{settings.voice}</b> · {options.length} {options.length===1?'voice':'voices'} in {languages[settings.language]}</p>
          <label className="mixer-toggle"><span><b>Voice mixer</b><small>{options.length<2?'This language has one voice, so there is nothing to blend.':'Blend up to three voices from this language.'}</small></span><input type="checkbox" checked={settings.blend.length>0} disabled={options.length<2} onChange={e=>set('blend',e.target.checked?[{voice:settings.voice,weight:50},{voice:options.find(([id])=>id!==settings.voice)![0],weight:50}]:[])}/></label>
          {settings.blend.length>0&&<div className="mixer well">
            <div className="mix-bar" aria-hidden="true">{shares.map((b,i)=><span key={i} style={{width:`${b.weight}%`,background:colors[i]}}/>)}</div>
            {shares.map((b,i)=><div key={i}>
              <div className="blend-row">
                <span className="swatch" style={{background:colors[i]}}/>
                <span className="sel"><select className="k-field sm" aria-label={`Blend voice ${i+1}`} value={b.voice} onChange={e=>set('blend',shares.map((x,j)=>j===i?{...x,voice:e.target.value}:x))}>{options.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><ChevronDown className="chev" size={13} aria-hidden="true"/></span>
                <label className="pct"><span className="vh">Share for blend voice {i+1} in percent</span><input className="k-field sm" type="number" min={0} max={100} step={1} value={b.weight} onChange={e=>set('blend',rebalance(shares,i,Number(e.target.value)))}/></label>
                <button className="k-btn k-ghost icon" aria-label={`Remove blend voice ${i+1}`} onClick={()=>set('blend',shares.length>1?normalize(shares.filter((_,j)=>j!==i)):[])}><X size={13}/></button>
              </div>
              <input type="range" min={0} max={100} value={b.weight} aria-label={`Share for blend voice ${i+1}`} style={{accentColor:colors[i]}} onChange={e=>set('blend',rebalance(shares,i,Number(e.target.value)))}/>
            </div>)}
            {shares.length<3&&options.length>shares.length&&<button className="k-btn k-ghost sm" onClick={()=>{const list=[...shares,{voice:(options.find(([id])=>!shares.some(b=>b.voice===id))??options[0]!)[0],weight:0}];set('blend',rebalance(list,list.length-1,25));}}>+ Add voice</button>}
          </div>}
        </div>}
        {tab==='Delivery'&&<div className="stack tight">
          {(['speed','pitch','sentencePause','paragraphPause'] as const).map(slider)}
          <p className="note">Pitch is in semitones and keeps the speaking pace. Pauses are added after generated speech.</p>
        </div>}
        {tab==='Finish'&&<div className="stack tight">
          <div className="srow"><label className="field"><span>Space &amp; texture{settings.effect!=='clean'&&<span className="mod" title="Changed from default"/>}</span><span className="sel"><select className="k-field" value={settings.effect} onChange={e=>set('effect',e.target.value as VoiceSettings['effect'])}>{Object.entries(effectLabels).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><Chevron/></span></label></div>
          {(['gain','bass','treble','fadeIn','fadeOut'] as const).map(slider)}
          <label className="srow check"><span>Trim segment edge silence</span><input type="checkbox" checked={settings.trimSilence} onChange={e=>set('trimSilence',e.target.checked)}/></label>
          <label className="srow check"><span>Normalize peak to −1 dB before gain</span><input type="checkbox" checked={settings.normalize} onChange={e=>set('normalize',e.target.checked)}/></label>
          {ffmpeg?<p className="note ok">ffmpeg found · pitch, EQ, room and radio effects and MP3 are available.</p>:<p className="note warn">ffmpeg is unavailable. Install it for pitch, EQ, room and radio effects, and MP3.</p>}
        </div>}
      </div>
    </fieldset>
    {pendingPreset&&<Modal role="alertdialog" labelledBy="switch-title" describedBy="switch-text" onClose={()=>setPending(null)}>
      <h2 id="switch-title">Switch to {pendingPreset.name}?</h2>
      <p id="switch-text">You've changed {edits.length===1?'1 setting':`${edits.length} settings`} from {preset.name}. Switching replaces them with these values:</p>
      <ul className="swap well">{changes(settings,presetTarget(settings,pendingPreset.values)).map(c=><li key={c.key}><span>{c.label}</span><span><s>{c.from}</s>  →  {c.to}</span></li>)}</ul>
      <div className="actions"><button className="k-btn k-secondary" onClick={()=>setPending(null)}>Keep my changes</button><button className="k-btn k-primary" onClick={()=>apply(pendingPreset.name)}>Switch preset</button></div>
    </Modal>}
  </section>;
}
