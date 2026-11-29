import { AudioLines,X } from 'lucide-react';
import Modal from './Modal';
import { languages,voices } from '../data/voices';

const voiceCount=Object.values(voices).reduce((sum,list)=>sum+Object.keys(list).length,0);

export default function AboutDialog({version,onClose}:{version:string;onClose:()=>void}){
  return <Modal labelledBy="about-title" className="about" onClose={onClose}>
    <div className="top"><AudioLines size={26} strokeWidth={1.3} aria-hidden="true"/><button className="k-btn k-ghost icon" aria-label="Close about dialog" onClick={onClose}><X size={16}/></button></div>
    <div><p className="label">LOCAL TEXT TO SPEECH</p><h2 id="about-title">KokoSpeak</h2></div>
    <div className="diffs"><span className="diff">{Object.keys(languages).length} languages</span><span className="diff">{voiceCount} voices</span><span className="diff">Runs on this computer</span>{version&&<span className="diff">Kokoro {version}</span>}</div>
    <p>A local studio for voice blending, dialogue scripts, batch generation and audio finishing with the open-source Kokoro model.</p>
    <p>Your script and settings stay in memory and reset when you reload. Recent takes last for this session. Generated audio and captions are kept in the server’s generated folder. Model and voice files may download on first use.</p>
    <button className="k-btn k-primary" onClick={onClose}>Back to workspace</button>
  </Modal>;
}
