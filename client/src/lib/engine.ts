import type { AudioFormat,GenerateRequest,Job,VoiceSettings } from '../types/studio';

export interface Health { status:string; appId:string; kokoroVersion:string; modelLoaded:boolean; ffmpegAvailable:boolean; managed:boolean }

async function failure(response:Response){
  try{
    const body=await response.json() as {detail?:unknown};
    if(typeof body.detail==='string')return new Error(body.detail);
    if(Array.isArray(body.detail))return new Error(body.detail.map(item=>(item as {msg?:string}).msg??'Invalid request').join('. '));
  }catch{return new Error(`Request failed (${response.status}).`);}
  return new Error(`Request failed (${response.status}).`);
}

async function request<T>(path:string,init:RequestInit={}):Promise<T>{
  const response=await fetch(path,{...init,headers:init.body?{'Content-Type':'application/json',...init.headers}:init.headers});
  if(!response.ok)throw await failure(response);
  return await response.json() as T;
}

export function getHealth(signal?:AbortSignal){return request<Health>('/api/health',{signal});}
export function startJob(body:GenerateRequest,signal?:AbortSignal){return request<Job>('/api/jobs',{method:'POST',body:JSON.stringify(body),signal});}
export function getJob(id:string,signal?:AbortSignal){return request<Job>(`/api/jobs/${id}`,{signal});}
export function cancelJob(id:string){return request<Job>(`/api/jobs/${id}/cancel`,{method:'POST'});}
export function validateSettings(settings:unknown){return request<VoiceSettings>('/api/settings/validate',{method:'POST',body:JSON.stringify(settings)});}

export function saveBlob(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export async function exportSpeech(id:string,filename:string,format:AudioFormat){
  const response=await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,filename:filename||'koko',format})});
  if(!response.ok)throw await failure(response);
  const match=/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(response.headers.get('Content-Disposition')??'');
  saveBlob(await response.blob(),match?decodeURIComponent(match[1]!):`${filename||'koko'}.${format}`);
}
