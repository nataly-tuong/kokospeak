import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import type { Job } from '../types/studio';

const shortcut=/Mac|iPhone|iPad/.test(navigator.userAgent)?'⌘↵':'Ctrl ↵';

interface Props {
  text:string; onChange:(text:string)=>void; onClear:()=>void; onExample:()=>void; words:number;
  connected:boolean; busy:boolean; onGenerate:()=>void; job:Job|null; onCancel:()=>void; stopping:boolean; batchPosition:string;
}

export default function ScriptPanel(p:Props){
  const [help,setHelp]=useState(false);
  const job=p.job;
  const measured=Boolean(job&&!job.indeterminate&&job.state!=='queued'&&job.total>0);
  const stage=p.stopping?'Stopping after the current model chunk…':job?.stage??'Submitting to the local engine…';
  const detail=p.batchPosition||(measured?`${job!.completed} / ${job!.total} segments`:'first run may download model files');
  const blocked=!p.connected||!p.text.trim();
  return <section className="panel glass script" aria-labelledby="script-heading">
    <div className="panel-head">
      <h2 id="script-heading">Script</h2>
      <div className="tools">
        <button className={`k-btn k-ghost sm ${help?'is-selected':''}`} aria-expanded={help} disabled={p.busy} onClick={()=>setHelp(!help)}>Script commands</button>
        <button className="k-btn k-ghost sm" disabled={p.busy} onClick={p.onExample}>Load dialogue example</button>
      </div>
    </div>
    {help&&<div className="help well">Put <b>[pause=1.2]</b> or <b>[voice=af_heart]</b> alone on a line to switch voice or add silence. Voice IDs come from the selected language. Plain text works too. Captions follow measured segment timing.</div>}
    <label htmlFor="script" className="vh">Text to turn into speech</label>
    <textarea id="script" className="editor" disabled={p.busy} maxLength={100000} value={p.text} spellCheck placeholder="Every voice starts with a few words. Write, paste, or open a script…" onChange={e=>p.onChange(e.target.value)} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!p.busy&&!blocked){e.preventDefault();p.onGenerate();}}}/>
    {p.busy&&<div className="progress">
      <div className="progress-row"><span><LoaderCircle className="spin" size={13} aria-hidden="true"/><span role="status">{stage} · {detail}</span></span><button className="k-btn k-ghost sm outlined" disabled={p.stopping} onClick={p.onCancel}>{p.stopping?'Stopping':'Cancel'}</button></div>
      {measured?<div className="bar" role="progressbar" aria-label="Completed script segments" aria-valuemin={0} aria-valuemax={job!.total} aria-valuenow={job!.completed}><span style={{width:`${Math.min(100,job!.completed/job!.total*100)}%`}}/></div>:<div className="bar indefinite" role="progressbar" aria-label="Preparing model or waiting for generation"><span/></div>}
    </div>}
    <div className="script-foot">
      <span className="counts">{p.words.toLocaleString()} {p.words===1?'word':'words'} · {p.text.length.toLocaleString()} / 100,000 characters</span>
      <button className="k-btn k-secondary" disabled={!p.text||p.busy} onClick={p.onClear}>Clear</button>
      <button className={`k-btn k-primary ${p.busy?'is-loading':''}`} aria-busy={p.busy} disabled={!p.busy&&blocked} onClick={()=>{if(!p.busy)p.onGenerate();}}>{p.busy&&<LoaderCircle className="spin" size={15} aria-hidden="true"/>}{p.busy?'Generating…':'Generate speech'}{!p.busy&&<span className="kbd">{shortcut}</span>}</button>
    </div>
  </section>;
}
