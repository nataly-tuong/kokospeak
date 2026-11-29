import { useEffect,useRef,useState } from 'react';
import { AudioLines,CircleHelp,Download,FilePlus2,FolderOpen,ListPlus,Maximize2,X } from 'lucide-react';
import { downloadText } from '../lib/files';
import type { BatchScript } from '../types/studio';

interface Props {
  text:string; connected:boolean; busy:boolean; version:string;
  batch:BatchScript[]; onBatch:(files:FileList|null)=>void; onRunBatch:()=>void;
  onNew:()=>void; onImport:(text:string)=>void; onAbout:()=>void; onStatus:(status:string)=>void;
}

export default function AppToolbar({text,connected,busy,version,batch,onBatch,onRunBatch,onNew,onImport,onAbout,onStatus}:Props){
  const input=useRef<HTMLInputElement>(null);
  const batchInput=useRef<HTMLInputElement>(null);
  const anchor=useRef<HTMLDivElement>(null);
  const [open,setOpen]=useState(false);
  useEffect(()=>{
    if(!open)return;
    const away=(e:PointerEvent)=>{if(!anchor.current?.contains(e.target as Node))setOpen(false);};
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};
    document.addEventListener('pointerdown',away);document.addEventListener('keydown',key);
    return ()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key);};
  },[open]);
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{onStatus('Fullscreen is unavailable in this window.');}
  }
  async function openText(file:File|undefined){
    if(!file)return;
    if(file.size>2*1024*1024){onStatus('Choose a text file smaller than 2 MB.');return;}
    try{
      const value=await file.text();
      if(value.length>100000){onStatus('Choose a script with at most 100,000 characters.');return;}
      onImport(value);onStatus(`Opened ${file.name}`);
    }catch{onStatus('Could not read that text file.');}
  }
  return <header className="toolbar glass-strong" aria-label="Workspace toolbar">
    <a className="brand" href="#script"><AudioLines size={23} strokeWidth={1.4} aria-hidden="true"/><span>KokoSpeak</span></a>
    <span className="divider"/>
    <button className="k-btn k-ghost tip" data-tip="New script (clears the editor)" aria-label="New script" disabled={busy} onClick={onNew}><FilePlus2 size={15}/><span className="tb-label">New</span></button>
    <button className="k-btn k-ghost tip" data-tip="Open a .txt or .md script" aria-label="Open text file" disabled={busy} onClick={()=>input.current?.click()}><FolderOpen size={15}/><span className="tb-label">Open text</span></button>
    <button className="k-btn k-ghost tip" data-tip="Download the script as .txt" aria-label="Save script" disabled={!text.trim()} onClick={()=>{downloadText(text);onStatus('Script downloaded');}}><Download size={15}/><span className="tb-label">Save text</span></button>
    <div className="batch-anchor" ref={anchor}>
      <button className={`k-btn k-ghost ${open?'':'tip'} ${open?'is-selected':''}`} data-tip="Batch: turn up to 8 files into takes" aria-label="Batch files" aria-expanded={open} disabled={busy} onClick={()=>setOpen(!open)}><ListPlus size={15}/><span className="tb-label">Batch</span>{batch.length>0&&<span className="count">{batch.length}</span>}</button>
      {open&&<div className="batch-pop pop" role="dialog" aria-label="Batch files">
        <header><span>Batch files <small>· up to 8</small></span><button className="k-btn k-ghost icon" aria-label="Close batch" onClick={()=>setOpen(false)}><X size={14}/></button></header>
        {batch.length>0&&<ul className="file-list well">{batch.map((file,index)=><li key={index}><span>{file.name}</span><small>{file.text.length.toLocaleString()} chars</small></li>)}</ul>}
        <p className="note">Each .txt or .md file becomes its own take, one at a time, with the current voice settings.</p>
        <div className="actions">
          <button className="k-btn k-secondary" onClick={()=>batchInput.current?.click()}>Choose files</button>
          <button className="k-btn k-primary" disabled={!batch.length||!connected||busy} onClick={()=>{setOpen(false);onRunBatch();}}>{batch.length?`Generate ${batch.length} ${batch.length===1?'file':'files'}`:'Generate files'}</button>
        </div>
      </div>}
    </div>
    <input ref={input} type="file" accept=".txt,.md,text/plain,text/markdown" hidden aria-label="Import text file" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void openText(file);}}/>
    <input ref={batchInput} type="file" accept=".txt,.md,text/plain,text/markdown" multiple hidden aria-label="Choose batch text files" onChange={e=>{onBatch(e.currentTarget.files);e.currentTarget.value='';}}/>
    <span className="spacer"/>
    <span className="engine" role="status">{connected?<><span className="dot-ok"/>Engine connected{version&&<span className="tb-label"> · Kokoro {version}</span>}</>:<><span className="dot-off"/>Start the Python server</>}</span>
    <span className="divider"/>
    <button className="k-btn k-ghost icon tip" data-tip="Fullscreen" aria-label="Toggle fullscreen" onClick={()=>{void fullscreen();}}><Maximize2 size={15}/></button>
    <button className="k-btn k-ghost icon tip end" data-tip="About KokoSpeak" aria-label="About KokoSpeak" aria-haspopup="dialog" onClick={onAbout}><CircleHelp size={16}/></button>
  </header>;
}
