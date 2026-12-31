import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { glossary, type TermKey } from './glossary'
import './termTip.css'

export function TermTip({term,children}:{term:TermKey;children?:ReactNode}) {
  const entry=glossary[term]
  const [open,setOpen]=useState(false)
  const tipId=useId()
  const wrap=useRef<HTMLSpanElement>(null)

  useEffect(()=>{
    if(!open)return
    const onDoc=(e:MouseEvent)=>{
      if(wrap.current&&!wrap.current.contains(e.target as Node))setOpen(false)
    }
    const onKey=(e:KeyboardEvent)=>{
      if(e.key==='Escape')setOpen(false)
    }
    document.addEventListener('mousedown',onDoc)
    document.addEventListener('keydown',onKey)
    return ()=>{
      document.removeEventListener('mousedown',onDoc)
      document.removeEventListener('keydown',onKey)
    }
  },[open])

  return <span ref={wrap} className="term-tip">
    <button type="button" className="term-btn" aria-expanded={open} aria-controls={tipId}
      onClick={()=>setOpen(v=>!v)}>
      {children??entry.label}
    </button>
    {open&&<span id={tipId} role="tooltip" className="term-pop">
      <strong>{entry.label}</strong>
      <span>{entry.plain}</span>
    </span>}
  </span>
}
