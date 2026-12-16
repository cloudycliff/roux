import { useEffect, useRef, useState } from 'react'
import { type Move } from './cube.ts'

export function usePlayer(moves:Move[],restMs=0,initialTime=0) {
  const [time,setTime]=useState(()=>Math.max(0,Math.min(moves.length,initialTime)))
  const [speed,setSpeed]=useState(.5)
  const [loop,setLoop]=useState(false)
  const [dest,setDest]=useState<number|null>(null)
  const current=useRef(time)
  const end=moves.length

  function set(value:number) {
    current.current=value
    setTime(value)
  }
  function seek(t:number) {setDest(null);set(Math.max(0,Math.min(end,t)))}
  function play(reverse=false,restart=false) {
    if(!end)return
    if(restart || (reverse?current.current<=0:current.current>=end))set(reverse?end:0)
    setDest(reverse?0:end)
  }
  function step(dir:number) {
    const next=dir>0?Math.floor(current.current)+1:Math.ceil(current.current)-1
    if(next>=0 && next<=end)setDest(next)
  }
  function playTo(stop:number,from=current.current) {
    if(stop<=from||stop>end||from<0)return
    setLoop(false)
    set(from)
    setDest(stop)
  }
  function one(i:number) {playTo(i+1,i)}
  useEffect(()=>{
    if(dest===null)return
    let last=performance.now(),frame=0,rest=0
    const goal=dest
    const dir=goal>=current.current?1:-1
    const tick=(now:number)=>{
      const dt=Math.min(64,Math.max(0,now-last))
      last=now
      if(rest>0) {
        rest-=dt
        frame=requestAnimationFrame(tick)
        return
      }
      const i=dir>0?Math.floor(current.current):Math.ceil(current.current)-1
      const next=current.current+dir*speed*dt/(moves[i]?.endsWith('2')?1400:900)
      const boundary=dir>0?i+1:i
      if(dir*(goal-next)<=0) {
        set(goal)
        if(!loop || (goal!==0 && goal!==end)) {setDest(null);return}
        set(dir>0?0:end)
      } else if(restMs && dir*(next-boundary)>=0) {
        // Keep a whole, reproducible position on screen between physical turns.
        set(boundary)
        rest=restMs
      } else set(next)
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[dest,end,loop,moves,speed,restMs])
  return {time,end,speed,setSpeed,loop,setLoop,playing:dest!==null,reverse:dest!==null&&dest<time,
    seek,play,step,one,playTo,pause:()=>setDest(null)}
}
export type Player=ReturnType<typeof usePlayer>
