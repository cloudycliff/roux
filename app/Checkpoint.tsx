import {ViewBar,ResetView} from './CubeControls'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Box, Hand, X } from 'lucide-react'
import { apply, complete, solved, type Move, type Scheme } from './cube'
import { home, CubeView } from './CubeView'
import { Manual } from './controls'
import type { Unit } from './course'
import { usePractice } from './practice'
import { usePlayer } from './player'
import { PhysicalSetup } from './PhysicalSetup'
import { read, write } from './progress'

type Props={
  scheme:Scheme;setup:Move[];storageKey:string;pause:()=>void
  evaluate?:Unit['assess'];prefix?:Move[];label?:string
  compare?:(moves:Move[])=>void
}
type Saved={history:Move[];step:number}

// Capture the exact prefix once. Scrubbing or watching another route must never
// change the starting position of an existing experiment.
export function Checkpoint(props:Props) {
  const [session,setSession]=useState<Props>()
  return <div className="point-action">
    <button className="link take-over" onClick={()=>{
      props.pause()
      setSession(props)
    }}><Hand/>{props.label??'接管这个停点'} · 可摆实物</button>
    {session&&createPortal(<Trial {...session} close={()=>setSession(undefined)}/>,document.querySelector('.site')!)}
  </div>
}

function Trial({scheme,setup,storageKey,evaluate,prefix=[],compare,close}:Props&{close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const key=`point.${storageKey}.${setup.join('.')}`
  const [saved]=useState(()=>read<Saved>(key))
  const [start]=useState(()=>apply(solved,setup))
  const history=Array.isArray(saved?.history)&&saved.history.length<=4096&&
    saved.history.every(m=>typeof m==='string'&&/^[ULRDFBMESrz]['2]?$/.test(m))?saved.history:[]
  const trial=usePractice(start,true,{start,history})
  const {pending,history:moves}=trial.attempt!
  const [cam,setCam]=useState(home)
  const [drag,setDrag]=useState(false)
  const [mode,setMode]=useState<'virtual'|'physical'|'confirm'>('virtual')
  const [check,setCheck]=useState(false)
  const step=saved&&Number.isInteger(saved.step)&&saved.step>0&&saved.step<=setup.length?saved.step:0
  const p=usePlayer(setup,1100,step)
  const result=check&&!pending?evaluate?.(trial.cube,[...prefix,...moves],false):undefined
  const done=solved.every(q=>complete(trial.cube,q.id))
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  useEffect(()=>{write(key,{history:moves,step:Math.round(p.time)})},[key,moves,p.time])
  const back=()=>{p.pause();setMode('virtual')}
  return <dialog className="checkpoint" ref={dialog} aria-label="从停点试一条新路线" onCancel={close}>
    <div className="row point-bar"><b>停点探索 · {scheme.D}底 {scheme.L}左 {scheme.F}前</b>
      <button className="icon" aria-label="关闭接管" onClick={close}><X/></button></div>
    {mode==='confirm'?<div className="dialog-body">
      <h2>续摆前核对实物</h2><p>已摆到第 {Math.round(p.time)} / {p.end} 手。换过拿法或没跟上时请还原后重摆。</p>
      <button className="primary" onClick={()=>setMode('physical')}>已跟上，继续摆题</button>
      <button className="link" onClick={()=>{p.seek(0);setMode('physical')}}>从复原态重摆</button>
    </div>:mode==='physical'?<PhysicalSetup lesson={{name:'演示停点',setup}} scheme={scheme} player={p} onReady={close} onBack={back}/>:
      <div className="desk">
        <div className="viewer">
          <div className="stage">
            <div className="stage-top row"><b>{drag?'拖贴纸转层':'拖动看背面'}</b>
              <ResetView reset={()=>setCam(home)}/></div>
            <div className="models"><CubeView cube={trial.cube} camera={cam} onCamera={setCam} scheme={scheme}
              progress={trial.fraction} move={pending} targets={[]} aids={{focus:false,trail:false,xray:false,labels:false}}
              onTurn={drag&&!pending?m=>{setCheck(false);trial.turn(m)}:undefined}/></div>
            <ViewBar camera={cam} setCamera={setCam}/>
          </div>
          <Manual extended history={moves} busy={!!pending} drag={drag} toggleDrag={()=>setDrag(!drag)}
            turn={m=>{setCheck(false);trial.turn(m)}} undo={()=>{setCheck(false);trial.undo()}}
            redo={trial.canRedo?()=>{setCheck(false);trial.redo()}:undefined} back={close}
            reset={()=>{setCheck(false);trial.begin(start)}}/>
        </div>
        <section className="panel">
          <b>从演示停点另试一条路</b>
          <p>你的手顺只保留在这个停点，不改变原题或演示，也不计入独立成绩。重试会回到接管时的局面。</p>
          <code>{moves.join(' ')||'还没有转动'}</code>
          <button className="primary" disabled={!!pending} onClick={()=>setCheck(true)}>核对{evaluate?'本节目标':'六面复原'}</button>
          {check&&!pending&&<p role="status" className={'feedback '+((result?.ok??done)?'ok':'')}>
            {result?.message??(done?'六面已对齐。':'还未按当前持方还原六面，试试换个角度看。')}</p>}
          {compare&&<button className="secondary" disabled={!!pending||!moves.length||moves.length>256}
            onClick={()=>{close();compare(moves)}}>{moves.length>256?'对照最多支持 256 手':'用这条手顺替换个人路线并对照'}</button>}
          {!!setup.length&&<button className="secondary" onClick={()=>setMode(p.time?'confirm':'physical')}>
            <Box/>从复原态摆到此处 · {setup.length} 手</button>}
          <p>实物跟到停点后，关掉窗口自己试。若想跟回原示范，请先撤销自己试过的动作。</p>
        </section>
      </div>}
  </dialog>
}
