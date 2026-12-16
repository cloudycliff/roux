import { useEffect, useMemo, useState } from 'react'
import { apply, type Cube, type Move } from './cube.ts'

type Attempt = {start:Cube,history:Move[],pending?:Move,undo?:boolean,future?:Move[]}

// The demo cursor belongs to the player. A practice move is committed only
// when its animation has reached a legal boundary, including when undoing.
export function usePractice(initial:Cube,auto:boolean,restored?:Pick<Attempt,'start'|'history'>) {
  const [attempt,setAttempt]=useState<Attempt|null>(restored??(auto?{start:initial,history:[]}:null))
  const [active,setActive]=useState(auto)
  const [fraction,setFraction]=useState(0)
  useEffect(()=>{
    if(!attempt?.pending)return
    const move=attempt.pending
    const start=performance.now()
    const duration=move.endsWith('2')?520:360
    let frame=0
    const tick=(now:number)=>{
      const t=Math.min(1,Math.max(0,(now-start)/duration))
      if(t>=1) {
        const {start,history,future=[]}=attempt
        setAttempt(attempt.undo
          ?{start,history:history.slice(0,-1),future:[...future,history.at(-1)!]}
          :{start,history:[...history,move],future})
        setFraction(0)
      } else {
        setFraction(t*t*(3-2*t))
        frame=requestAnimationFrame(tick)
      }
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[attempt])
  function begin(start:Cube) {
    setFraction(0);setAttempt({start,history:[]});setActive(true)
  }
  function turn(pending:Move) {
    setAttempt(prev=>!prev || prev.pending?prev:{...prev,pending,future:[]})
  }
  function undo() {
    const m=attempt?.history.at(-1)
    if(!attempt || !m || attempt.pending)return
    const inverse=(m.length===1?m+"'":m.endsWith('2')?m:m[0]) as Move
    setAttempt({...attempt,pending:inverse,undo:true})
  }
  function redo() {
    setAttempt(prev=>!prev||prev.pending||!prev.future?.length?prev:
      {...prev,pending:prev.future.at(-1),future:prev.future.slice(0,-1)})
  }
  const cube=useMemo(()=>attempt?apply(attempt.start,attempt.history):initial,[initial,attempt])
  return {active,attempt,cube,turn,undo,redo,canRedo:!!attempt?.future?.length,begin,setActive,fraction}
}
