import {ViewBar,ResetView} from './CubeControls'
import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, Box, Check, ChevronDown, Eye, Pause, Play, RotateCcw, StepBack, StepForward, Undo2 } from 'lucide-react'
import { CubeView, home, type Camera } from './CubeView'
import { Dot } from './controls'
import { find, layerNames, type Move, type Scheme } from './cube.ts'
import type { Player } from './player'
import { describeMove, inverseMove, setupChecks, setupFrames, type SetupSource } from './setup.ts'
import './physical.css'

type Props={
  lesson:SetupSource, scheme:Scheme, player:Player, onBack:()=>void, onReady:()=>void
}

// A wrong physical turn is not necessarily the last turn of the example.
// Explain its inverse without changing the reference cube.
function UndoGuide({pause}:{pause:()=>void}) {
  const [wrong,setWrong]=useState<Move>()
  const undo=wrong&&inverseMove(wrong)
  return <details className="undo-guide">
    <summary onClick={pause}><Undo2/>实物拧错了？<ChevronDown/></summary>
    <p>「退一手」只回退屏幕示范。手里转错了，选你实际拧的动作，看怎么撤销。屏幕会留在原处。</p>
    <select aria-label="实际拧错的动作" value={wrong??''} onChange={e=>{
      pause()
      setWrong(e.target.value as Move)
    }}>
      <option value="" disabled>选择刚刚拧的动作</option>
      {[...layerNames,'r','z'].flatMap(layer=>['',"'",'2'].map(s=>{
        const move=`${layer}${s}` as Move
        return <option key={move} value={move}>{move} · {describeMove(move)}</option>
      }))}
    </select>
    {undo&&<p className="undo-result" role="status">实物做 <b>{undo}</b>：{describeMove(undo)}。再对照屏幕，补上漏掉的动作。</p>}
    <p>记不清从哪一步出错？先把手里的魔方还原，再点「重新摆题」。</p>
  </details>
}

export function PhysicalSetup({lesson,scheme,player:p,onBack,onReady}:Props) {
  const [camera,setCamera]=useState<Camera>(home)
  const [inspecting,setInspecting]=useState(false)
  const [guideKey,setGuideKey]=useState(0)
  const checksRef=useRef<HTMLDetailsElement>(null)
  const frames=useMemo(()=>setupFrames(lesson),[lesson])
  const checks=useMemo(()=>setupChecks(lesson,scheme),[lesson,scheme])
  const moves=lesson.setup
  const done=p.time===p.end&&!p.playing
  const start=p.time===0&&!p.playing
  // At a stop preview the next setup move, never the first solution move.
  const i=p.reverse?Math.ceil(p.time)-1:Math.min(Math.floor(p.time),p.end-1)
  const move=moves[i]
  const display=p.reverse?inverseMove(move):move
  const progress=p.time-i
  const turning=!Number.isInteger(p.time)
  const action=p.reverse?'退回':turning?(p.playing?'跟转':'已暂停'):'下一手'
  const focus=done&&inspecting
  function reset() {
    p.seek(0)
    setCamera(home)
    setInspecting(false)
    setGuideKey(k=>k+1)
  }
  function inspect(id:string) {
    const [x,y,z]=find(frames[p.end],id).p
    setCamera([Math.atan2(x,z)*180/Math.PI,y*37])
    setInspecting(true)
    window.scrollTo({top:0})
  }
  function showChecks() {
    setCamera(home)
    setInspecting(true)
    const details=checksRef.current
    if(details) {
      details.open=true
      details.scrollIntoView?.({block:'nearest'})
    }
  }
  function step(dir:number) {
    if(focus) {
      setCamera(home)
      setInspecting(false)
    }
    p.step(dir)
  }
  return <div className="desk physical" data-time={p.time}>
    <div className="viewer">
      <div className="stage">
        <div className="stage-top row">
          <button className="link" aria-label="返回课程" onClick={onBack}><ArrowLeft/>返回课程</button>
          <strong>{lesson.name} · 实物摆题</strong>
          <ResetView reset={()=>{setCamera(home);setInspecting(false)}}/>
        </div>
        <div className="hold">
          <span>起始拿法</span>
          {(['D','L','F'] as const).map((f,j)=><b key={f}>
            <Dot color={scheme[f]}/>{scheme[f]}{['底','左','前'][j]}
          </b>)}
        </div>
        <div className="models">
          <CubeView camera={camera} onCamera={setCamera} scheme={scheme}
            cube={done?frames[p.end]:frames[i]} move={done?undefined:move} progress={done?0:progress}
            targets={focus?checks.map(c=>c.id):[]}
            aids={{focus,labels:focus,xray:false,trail:!done}}/>
        </div>
        <ViewBar camera={camera} setCamera={setCamera}/>
        <div className="setup-caption" aria-live="polite">
          {done?<><Check/>已停在题目起点，请核对实物</>:<>
            <span>{action} {i+1}/{p.end}</span>
            <strong>{display}</strong>
            {describeMove(display)}
          </>}
        </div>
      </div>
      <div className="setup-controls">
        <div className="setup-track" aria-label="摆题手顺">
          {moves.map((m,j)=>Math.abs(i-j)<=3&&<span key={j} aria-current={j===i&&!done?'step':undefined}
            className={j<Math.floor(p.time)?'past':''}>
            {j<Math.floor(p.time)&&<Check/>}{m}
          </span>)}
        </div>
        <div className="setup-play">
          <button aria-label="退一手" disabled={p.time===0||p.playing} onClick={()=>step(-1)}>
            <StepBack/>退一手
          </button>
          {done?<button className="primary" onClick={showChecks}><Eye/>核对题面</button>:
            <button className="primary" aria-label={p.playing?'等我跟上':'连续摆题'}
              onClick={()=>p.playing?p.pause():p.play()}>
              {p.playing?<><Pause/>等我跟上</>:<><Play/>{start?'连续摆题':'继续摆题'}</>}
            </button>}
          <button aria-label="下一手" disabled={done||p.playing} onClick={()=>step(1)}>
            下一手<StepForward/>
          </button>
        </div>
        <div className="row setup-options">
          <button aria-label="重新摆题" onClick={reset}><RotateCcw/>重新摆题</button>
          <label>跟转速度
            <select aria-label="摆题速度" value={p.speed} onChange={e=>p.setSpeed(Number(e.target.value))}>
              {[.1,.25,.5,.75,1].map(v=><option key={v} value={v}>{v}×</option>)}
            </select>
          </label>
        </div>
      </div>
    </div>
    <section className="panel">
      <div className="row kicker"><span><Box/>拿实物跟练</span><span>{lesson.name}</span></div>
      <h1>{done?'对照手里的两块':start?'从复原的魔方开始':'保持拿法，跟着转层'}</h1>
      {done?<div className="setup-finish">
        <p>先别转下一手。{moves.some(m=>'MESr'.includes(m[0]))?'转过中层后，中心色可能会变，别重新调整拿法。':''}对照两块的位置和贴纸朝向。</p>
        <details className="setup-checks" ref={checksRef} open>
          <summary>核对题面 · 两处<ChevronDown/></summary>
          {checks.map(c=><div className="check-piece" key={c.id}>
            <div className="row"><b>{c.name} · {c.position}</b>
              <button className="link" onClick={()=>inspect(c.id)}>
                <Eye/>看这块
              </button>
            </div>
            <p>{c.description}</p>
          </div>)}
        </details>
        <p>核对一致后回到题目。实物由你自己检查，网页不会读取魔方状态。</p>
      </div>:<>
        <p>{start?
          `把${scheme.D}色中心放在底下，${scheme.L}色中心朝左，${scheme.F}色中心朝自己。`:
          '动作方向以屏幕正面为准。'}{moves.some(m=>m[0]==='z')?'遇到 z 记号才转整颗魔方。':'跟转时别转动整颗魔方。'}拖动屏幕只会换视角。</p>
        <ol className="setup-list">
          {moves.map((m,j)=>(moves.length<=6||Math.abs(i-j)<=2)&&<li key={j} aria-current={j===i?'step':undefined}>
            <b>{m}</b>{describeMove(m)}{j<Math.floor(p.time)&&<Check/>}
          </li>)}
        </ol>
        <p>{turning&&!p.playing?'暂停在半途。「下一手」会补完这一手，「退一手」会回到这一手开始前。':
          '连续播放时，每手之间会停一下。也可以按「下一手」慢慢跟。摆到题面就停，不会自动演示答案。'}</p>
      </>}
      <button className="primary" aria-label="我摆好了" disabled={!done} onClick={onReady}><Check/>我摆好了，去练习</button>
      <UndoGuide key={guideKey} pause={p.pause}/>
    </section>
  </div>
}
