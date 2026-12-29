import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowLeft,ChevronDown,Pause,Play,Redo2,Repeat,Rewind,RotateCcw,StepBack,StepForward,Undo2} from 'lucide-react'
import {home,type Camera} from './CubeView'
import {layerNames,type Move} from './cube'
import type {Player} from './player'
import {describeMove} from './setup'

const presets:[string,Camera][]=[
  ['左前',home],['右前',[34,27]],['顶面',[0,88]],['底面',[0,-88]],['背面',[-143,25]]
]
const extra:[string,Camera][]=[
  ['正面',[0,0]],['左面',[-90,0]],['右面',[90,0]],['正后',[180,0]],
  ['左前底',[-38,-36]],['右前底',[38,-36]],['右后上',[142,32]],['右后底',[142,-36]]
]

export function ResetView({reset}:{reset:()=>void}){
  return <button className="reset cube-reset" aria-label="复位视角" title="回到初始视角，保留当前手顺" onClick={reset}>
    <RotateCcw/><span>复位视角</span>
  </button>
}

type ViewsProps={camera:Camera,setCamera:(c:Camera)=>void,children?:ReactNode}
export function ViewBar({camera,setCamera,children}:ViewsProps){
  const [expanded,expand]=useState(false)
  function button([label,c]:[string,Camera]){
    const distance=Math.abs((camera[0]-c[0])%360)
    const active=Math.min(distance,360-distance)<.1&&Math.abs(camera[1]-c[1])<.1
    return <button key={label} aria-pressed={active} onClick={()=>{setCamera(c);expand(false)}}>{label}</button>
  }
  return <div className="view-row cube-views">
    <div className="views" role="group" aria-label="切换视角">
      {presets.map(button)}
      <button aria-expanded={expanded} onClick={()=>expand(!expanded)}>更多<ChevronDown/></button>
    </div>
    {expanded&&<div className="views more-views" role="group" aria-label="更多视角">{extra.map(button)}</div>}
    {children&&<div className="view-info">{children}</div>}
  </div>
}

function MoveStrip({moves,p}:{moves:Move[],p:Player}){
  const list=useRef<HTMLDivElement>(null)
  const current=Math.min(moves.length-1,Math.floor(p.time))
  useEffect(()=>{
    const row=list.current,el=row?.children[current] as HTMLElement|undefined
    if(!row||!el)return
    const d=el.offsetLeft-row.scrollLeft
    if(d<0||d+el.offsetWidth>row.clientWidth)row.scrollLeft=el.offsetLeft-(row.clientWidth-el.offsetWidth)/2
  },[current])
  return <div className="cube-moves" ref={list} role="group" aria-label="点一手单独播放">
    {moves.map((m,i)=><button key={i} title={'第 '+(i+1)+' 手 · '+describeMove(m)}
      aria-current={i===current&&p.time<p.end?'step':undefined} onClick={()=>p.one(i)}>{m}</button>)}
  </div>
}

type TransportProps={p:Player,moves:Move[],showMoves?:boolean,playSegment?:()=>void,children?:ReactNode}
export function Transport({p,moves,showMoves,playSegment,children}:TransportProps){
  if(!p.end)return null
  const percent=100*p.time/p.end
  const label=p.playing?'暂停':p.time===p.end?'重播':playSegment?'播放下一段':'播放'
  return <div className="transport cube-transport">
    <div className="cube-position">
      <div className="scrub">
        <div className="track"><div style={{width:`${percent}%`}}/>
          {moves.slice(1).map((_,i)=><i key={i} style={{left:`${100*(i+1)/p.end}%`}}/>)}
        </div>
        <input aria-label="转动时间轴" type="range" min="0" max={p.end} step=".001" value={p.time}
          onPointerDown={p.pause} onChange={e=>p.seek(Number(e.target.value))}/>
      </div>
      <span className="count">{Math.floor(p.time)} / {p.end} 手</span>
    </div>
    <div className="row playback">
      <button title="回到起点" aria-label="回到起点" disabled={!p.time&&!p.playing} onClick={()=>p.seek(0)}><RotateCcw/></button>
      <button title="上一手" aria-label="上一手" disabled={!p.time} onClick={()=>p.step(-1)}><StepBack/></button>
      <button className="play primary" aria-label={label} onClick={()=>p.playing?p.pause():playSegment?playSegment():p.play()}>
        {p.playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}{label}
      </button>
      <button title="下一手" aria-label="下一手" disabled={p.time===p.end} onClick={()=>p.step(1)}><StepForward/></button>
      {!playSegment&&<>
        <button title="从当前位置倒放" aria-label="倒放" aria-pressed={p.reverse} onClick={()=>p.reverse?p.pause():p.play(true)}><Rewind/></button>
        <button title="循环播放" aria-label="循环播放" aria-pressed={p.loop} onClick={()=>p.setLoop(!p.loop)}><Repeat/></button>
      </>}
      <label className="speed"><select aria-label="播放速度" value={p.speed} onChange={e=>p.setSpeed(Number(e.target.value))}>
        {[.1,.25,.5,.75,1].map(v=><option key={v} value={v}>{v}×</option>)}
      </select><ChevronDown/></label>
    </div>
    {showMoves&&<MoveStrip moves={moves} p={p}/>}
    {children&&<div className="cube-cue">{children}</div>}
  </div>
}

type ManualProps={
  history:Move[], busy:boolean, turn:(m:Move)=>void, undo:()=>void, redo?:()=>void, reset:()=>void,
  back?:()=>void, drag:boolean,toggleDrag:()=>void,extended?:boolean,backLabel?:string
}
export function Manual({history,busy,turn,undo,redo,reset,back,drag,toggleDrag,extended,backLabel='回演示'}:ManualProps) {
  const [suffix,setSuffix]=useState<''|"'"|'2'>('')
  useEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]:not(.checkpoint)')||
        (e.target instanceof HTMLElement&&e.target.matches('select,input,textarea')))return
      const layer=layerNames.find(l=>l===e.key.toUpperCase())
      if(layer&&!busy)turn(`${layer}${e.shiftKey?"'":suffix}`)
    }
    window.addEventListener('keydown',handle)
    return ()=>window.removeEventListener('keydown',handle)
  },[busy,turn,suffix])
  return <div className="manual cube-manual">
    <div className="row">
      <div className="segment">{(['',"'","2"] as const).map((s,i)=>
        <button key={s} aria-pressed={s===suffix} onClick={()=>setSuffix(s)}>{['顺转','逆转','半转'][i]}</button>)}</div>
      <button className="subtle" aria-pressed={drag} onClick={toggleDrag}>{drag?'改为转视角':'改为拖贴纸'}</button>
    </div>
    <div className="keys">{(extended?[...layerNames,'r','z'] as const:layerNames).map(l=>
      <button disabled={busy} title={describeMove(`${l}${suffix}`)} key={l} onClick={()=>turn(`${l}${suffix}`)}>{l}{suffix}</button>)}</div>
    <div className="row history">
      <span title={history.join(' ')}>{history.length>8?'… ':''}{history.slice(-8).join(' ')||'还没有转动'}</span>
      <button disabled={busy||!history.length} onClick={undo} title="撤销"><Undo2/>撤销</button>
      <button disabled={busy} onClick={reset}><RotateCcw/>重试</button>
      {back&&<button onClick={back}><ArrowLeft/>{backLabel}</button>}
      <button disabled={busy||!redo} onClick={redo} title="重做"><Redo2/>重做</button>
    </div>
  </div>
}
