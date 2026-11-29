import { useState } from 'react';
import AppToolbar from '../components/AppToolbar';
import ScriptPanel from '../components/ScriptPanel';
import ListenPanel from '../components/ListenPanel';
import VoicePanel from '../components/VoicePanel';
import AboutDialog from '../components/AboutDialog';
import { useStudio } from '../hooks/useStudio';

const example='[voice=af_heart]\nEvery story begins with a voice.\n\n[pause=1.0]\n[voice=am_adam]\nAnd sometimes, a second perspective.';

export default function StudioPage(){
  const studio=useStudio();
  const [about,setAbout]=useState(false);
  return <div className="app">
    <a href="#script" className="skip-link">Skip to script</a>
    <div className="app-inner">
      <AppToolbar text={studio.text} connected={studio.connected} busy={studio.busy} version={studio.version} batch={studio.batch} onBatch={files=>{void studio.loadBatch(files);}} onRunBatch={()=>{void studio.generate(studio.batch);}} onNew={studio.newScript} onImport={studio.setText} onAbout={()=>setAbout(true)} onStatus={studio.setStatus}/>
      <main className="workspace">
        <div className="column">
          <ScriptPanel text={studio.text} onChange={studio.setText} onClear={studio.clearText} onExample={()=>{studio.changeLanguage('a');studio.setText(example);}} words={studio.words} connected={studio.connected} busy={studio.busy} onGenerate={()=>{void studio.generate();}} job={studio.job} onCancel={()=>{void studio.cancel();}} stopping={studio.stopping} batchPosition={studio.batchPosition}/>
          <ListenPanel audio={studio.audio} takes={studio.takes} busy={studio.busy} connected={studio.connected} onSelect={studio.selectTake} onRestore={studio.restoreTake} filename={studio.filename} onFilename={studio.setFilename} format={studio.format} onFormat={studio.setFormat} exporting={studio.exporting} onExport={()=>{void studio.exportAudio();}}/>
        </div>
        <VoicePanel settings={studio.settings} onChange={studio.setSettings} onLanguage={studio.changeLanguage} busy={studio.busy} ffmpeg={studio.ffmpeg} onSave={studio.saveRecipe} onImport={file=>{void studio.importRecipe(file);}}/>
      </main>
      <footer className="status-bar"><span role="status">{studio.status}</span><span>Local workspace · takes reset when you reload</span></footer>
    </div>
    {about&&<AboutDialog version={studio.version} onClose={()=>setAbout(false)}/>}
  </div>;
}
