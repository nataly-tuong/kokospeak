import { useEffect,useRef,type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props { labelledBy:string; describedBy?:string; role?:'dialog'|'alertdialog'; className?:string; onClose:()=>void; children:ReactNode }

export default function Modal({labelledBy,describedBy,role='dialog',className='',onClose,children}:Props){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    ref.current?.focus();
    return ()=>previous?.focus();
  },[]);
  return createPortal(<div className="backdrop" onClick={onClose} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose();}}}>
    <div ref={ref} className={`pop dialog ${className}`} role={role} aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy} tabIndex={-1} onClick={e=>e.stopPropagation()}>{children}</div>
  </div>,document.body);
}
