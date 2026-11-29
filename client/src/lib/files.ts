import { saveBlob } from './engine';

export function downloadText(text:string,name='kokospeak-script.txt'){
  saveBlob(new Blob([text],{type:'text/plain;charset=utf-8'}),name);
}
