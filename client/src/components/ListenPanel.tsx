import { useEffect,useRef,useState,type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronDown,LoaderCircle,Pause,Play,RotateCcw } from 'lucide-react';
import type { AudioFormat,GeneratedAudio,Take } from '../types/studio';

interface Props {
  audio:GeneratedAudio|null; takes:Take[]; busy:boolean; connected:boolean;
  onSelect:(take:Take)=>void; onRestore:(take:Take)=>void;
  filename:string; onFilename:(value:string)=>void; format:AudioFormat; onFormat:(format:AudioFormat)=>void;
  exporting:boolean; onExport:()=>void;
}

const clock=(x:number,tenths=false)=>{const m=Math.floor(x/60);const s=x-m*60;return `${m}:${tenths?s.toFixed(1).padStart(4,'0'):String(Math.floor(s)).padStart(2,'0')}`;};
const at=(x:number)=>`calc(10px + (100% - 20px) * ${x.toFixed(4)})`;
const speeds=[0.75,1,1.25,1.5];

export default function ListenPanel(p:Props){
  const {audio}=p;
  const player=useRef<HTMLAudioElement>(null);
  const dragging=useRef(false);
  const [playing,setPlaying]=useState(false);
  const [time,setTime]=useState(0);
  const [hover,setHover]=useState<number|null>(null);
  const [transcript,setTranscript]=useState(false);
  const [loop,setLoop]=useState(false);
  const [autoplay,setAutoplay]=useState(false);
  const [rate,setRate]=useState(1);
  const duration=audio?.duration??0;
  const ratio=duration?Math.min(1,time/duration):0;
  const cues=audio?.cues??[];
  const segment=(t:number)=>{const i=cues.findIndex(c=>t>=c.start&&t<c.end);return i<0?cues.length-1:i;};
  const current=segment(time);
  const index=audio?p.takes.findIndex(t=>t.audio.id===audio.id):-1;
  const number=(i:number)=>String(p.takes.length-i).padStart(2,'0');

  useEffect(()=>{setTime(0);setPlaying(false);setHover(null);},[audio?.id]);
  useEffect(()=>{if(player.current){player.current.defaultPlaybackRate=rate;player.current.playbackRate=rate;}},[rate,audio?.id]);
  useEffect(()=>{
    if(!playing)return;
    let frame=0;
    const tick=()=>{if(player.current)setTime(player.current.currentTime);frame=requestAnimationFrame(tick);};
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing]);

  function seek(t:number){
    const next=Math.max(0,Math.min(duration,t));
    if(player.current)player.current.currentTime=next;
    setTime(next);
  }
  function toggle(){
    const el=player.current;if(!el)return;
    if(!el.paused){el.pause();return;}
    if(el.currentTime>=duration-0.05)seek(0);
    void el.play().catch(()=>setPlaying(false));
  }
  function play(from:number){seek(from);if(player.current?.paused)void player.current.play().catch(()=>setPlaying(false));}
  const position=(e:ReactPointerEvent<HTMLDivElement>)=>{const r=e.currentTarget.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left-10)/(r.width-20)));};

  return <section className="panel glass listen" aria-labelledby="takes-heading">
    <div className="takes">
      <div className="takes-head"><h2 id="takes-heading">Takes</h2><span>{p.takes.length} OF 12</span></div>
      {p.takes.length?<ul className="takes-list scroll">{p.takes.map((take,i)=>{const on=take.audio.id===audio?.id;return <li key={take.audio.id}>
        <button className={`k-take ${on?'is-selected':''}`} aria-current={on} disabled={p.busy} onClick={()=>p.onSelect(take)}>
          <span className="num">{number(i)}</span>
          <span className="text"><strong>{take.audio.label}</strong><small>{take.settings.blend.length?'Voice blend':take.settings.voice} · {take.settings.speed.toFixed(2)}× · {take.audio.duration.toFixed(1)} s</small></span>
        </button>
        <button className="k-btn k-ghost icon" disabled={p.busy} aria-label={`Restore script and settings for take ${number(i)}`} title="Restore this take's script and settings" onClick={()=>p.onRestore(take)}><RotateCcw size={13}/></button>
      </li>;})}</ul>:<p className="takes-empty">Your last 12 takes appear here. Restore one to get its script and settings back.</p>}
    </div>
    <div className="player">
      <div className="player-head"><span>Listen &amp; export</span>{audio&&<span>{index>=0?`Take ${number(index)} · `:''}{audio.duration.toFixed(1)} s · {audio.sampleRate.toLocaleString()} Hz</span>}</div>
      <div className="transport">
        <button className="k-play glass-strong" aria-label={playing?'Pause':'Play'} disabled={!audio} onClick={toggle}>{playing?<Pause size={16} fill="currentColor" strokeWidth={0}/>:<Play size={16} fill="currentColor" strokeWidth={0}/>}</button>
        <button className="k-btn k-ghost icon tip" data-tip="Back 5 seconds" aria-label="Back 5 seconds" disabled={!audio} onClick={()=>seek(time-5)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/><text x="12" y="15.5" fontSize="7.5" textAnchor="middle" fill="currentColor" stroke="none">5</text></svg></button>
        {!audio?<div className="well scrub empty">Generate speech to listen here</div>:transcript?<ol className="cues well scroll">{cues.map((cue,i)=><li key={i}><button className={`k-cue ${i===current?'on':''}`} title="Play from this segment" onClick={()=>play(cue.start)}><time>{cue.start.toFixed(1)}s</time><span>{cue.text}</span></button></li>)}</ol>:
          <div className="well scrub" role="slider" tabIndex={0} aria-label="Seek in take" aria-valuemin={0} aria-valuemax={Math.round(duration*10)/10} aria-valuenow={Math.round(time*10)/10} aria-valuetext={`${clock(time)} of ${clock(duration)}`}
            onPointerDown={e=>{dragging.current=true;e.currentTarget.setPointerCapture(e.pointerId);seek(position(e)*duration);}}
            onPointerMove={e=>{const x=position(e);setHover(x);if(dragging.current)seek(x*duration);}}
            onPointerUp={()=>{dragging.current=false;}}
            onPointerLeave={()=>{if(!dragging.current)setHover(null);}}
            onKeyDown={e=>{const step=e.shiftKey?5:1;let next:number|null=null;
              if(e.key==='ArrowRight')next=time+step;else if(e.key==='ArrowLeft')next=time-step;else if(e.key==='Home')next=0;else if(e.key==='End')next=duration;
              else if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle();return;}
              if(next!==null){e.preventDefault();seek(next);}}}>
            <div className="bars">{audio.waveform.map((peak,i)=>{const f=(i+0.5)/audio.waveform.length;const played=f<=ratio;const ahead=hover!==null&&f>ratio&&f<=hover;return <span key={i} style={{height:`${Math.max(2,Math.round(peak*44))}px`,background:played?'#ededed':ahead?'rgba(237,237,237,.55)':'rgba(237,237,237,.28)'}}/>;})}</div>
            {cues.slice(1).map((cue,i)=><span key={i} className="boundary" style={{left:at(cue.start/duration)}}/>)}
            <span className="head-line" style={{left:at(ratio)}}/>
            <span className="head-knob" style={{left:at(ratio)}}/>
            {hover!==null&&<><span className="hover-line" style={{left:at(hover)}}/><span className="hover-tip" style={{left:at(hover)}}>{clock(hover*duration,true)}{cues.length>1?` · segment ${segment(hover*duration)+1}`:''}</span></>}
          </div>}
        <span className="clock"><b>{clock(time)}</b> / {clock(duration)}</span>
      </div>
      <div className="play-options">
        <button className={`k-btn k-chip ${transcript?'is-selected':''}`} aria-pressed={transcript} disabled={!audio} onClick={()=>setTranscript(!transcript)}>Transcript{audio?` · ${cues.length}`:''}</button>
        <button className={`k-btn k-chip ${loop?'is-selected':''}`} aria-pressed={loop} onClick={()=>setLoop(!loop)}>Loop</button>
        <button className={`k-btn k-chip ${autoplay?'is-selected':''}`} aria-pressed={autoplay} onClick={()=>setAutoplay(!autoplay)}>Autoplay next</button>
        <div className="seg well compact" role="group" aria-label="Preview speed">{speeds.map(v=><button key={v} className={`k-btn k-tab ${rate===v?'is-selected':''}`} aria-pressed={rate===v} onClick={()=>setRate(v)}>{v}×</button>)}</div>
      </div>
      {audio&&audio.limitedSamples>0&&<p className="note warn">This take hit the peak limiter. Lower Output gain in Finish for more dynamic range.</p>}
      {audio&&<audio ref={player} key={audio.id} src={audio.url} preload="auto" loop={loop} autoPlay={autoplay} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>{setPlaying(false);setTime(duration);}} onTimeUpdate={e=>{if(!playing)setTime(e.currentTarget.currentTime);}}/>}
      <div className="export">
        <div className="export-head"><span className="label">EXPORT</span><span className="captions">Captions only {audio?<><a className="k-link" href={`/api/audio/${audio.id}/subtitles?format=srt`} download={`${p.filename||'koko'}.srt`}>.srt</a><a className="k-link" href={`/api/audio/${audio.id}/subtitles?format=vtt`} download={`${p.filename||'koko'}.vtt`}>.vtt</a></>:<><span className="k-link is-off">.srt</span><span className="k-link is-off">.vtt</span></>}</span></div>
        <div className="export-row">
          <label><span className="vh">Filename</span><input className="k-field" maxLength={120} value={p.filename} placeholder="Filename" onChange={e=>p.onFilename(e.target.value)}/></label>
          <label className="sel"><span className="vh">Format</span><select className="k-field" value={p.format} onChange={e=>p.onFormat(e.target.value as AudioFormat)}>{(['wav','flac','ogg','mp3'] as const).map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select><ChevronDown className="chev" size={14} aria-hidden="true"/></label>
          <button className={`k-btn k-primary ${p.exporting?'is-loading':''}`} aria-busy={p.exporting} disabled={!audio||!p.connected} onClick={()=>{if(!p.exporting)p.onExport();}}>{p.exporting&&<LoaderCircle className="spin" size={15} aria-hidden="true"/>}{p.exporting?'Preparing…':'Export audio'}</button>
        </div>
      </div>
    </div>
  </section>;
}
