import {ResetView} from './CubeControls'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Box, Check, Eye, Hand, Play, RotateCcw } from 'lucide-react'
import { CubeView, home, type Camera } from './CubeView'
import { Header, Transport } from './controls'
import { type Move, type Scheme } from './cube.ts'
import { usePlayer, type Player } from './player'
import { write } from './progress.ts'
import { readTrials, SolveGrip, SolveTrial, SolveViews, trialKey } from './SolveTrial'
import { describeMove, inverseMove } from './setup.ts'
import {
  readSolveProgress, solveIds, solveLandmarks, solveRoute, solveVersion, type Branch, type SolveProgress,
} from './solve.ts'
import './solve.css'

export { solveIds }
const branchName=(b:Branch)=>b==='A'?'分步路线 (M)':'省步路线 (M′)'
type Stage=ReturnType<typeof solveRoute>['stages'][number]
type Props={scheme:Scheme,id:string,change:(s:Scheme)=>void,navigate:(id:string)=>void}
type Progress=SolveProgress&{trial?:number,setupStep?:number}

const key=(id:string)=>`roux.solve.${id}`
const defaults:SolveProgress={version:solveVersion,step:0,physical:false,branch:'A',grouped:false}
// A live handoff survives a keyed remount even when storage is unavailable.
// It never survives a refresh; a physical learner must then confirm their cube.
let handoff:{id:string,saved:SolveProgress,confirm:boolean,invalid:boolean}|undefined
function load(id:string):{saved:Progress,confirm:boolean,invalid:boolean} {
  if(handoff?.id===id)return handoff
  let raw=null
  try {raw=localStorage.getItem(key(id))} catch { /* storage disabled */ }
  const saved=raw===null?undefined:readSolveProgress(id,raw)
  return {saved:saved??defaults,invalid:raw!==null&&!saved,confirm:!!saved?.physical}
}
function save(id:string,progress:Progress) {
  try {localStorage.setItem(key(id),JSON.stringify(progress))} catch { /* storage disabled */ }
}

function useStagePlayer(stage:Stage,physical:boolean,grouped:boolean,initial:number) {
  const {moves,beats}=stage
  const player=usePlayer(moves,physical?1100:0,initial)
  function play(reverse=false) {
    if(reverse){player.play(true);return}
    const t=player.time===moves.length?0:player.time
    const stop=beats.find(b=>b.to>t && (grouped || (stage.id==='eo' && b.to===beats.at(-1)!.from)))
    if(stop && stop.to<moves.length)player.playTo(stop.to,t)
    else player.play()
  }
  return {...player,play}
}

type CheckpointProps={
  route:ReturnType<typeof solveRoute>,stage:Stage,step:number,scheme:Scheme,branch:Branch,
  p:Player,confirming:boolean,resume:()=>void,back:(ready:boolean)=>void
}

function Checkpoint({route,stage,step,scheme,branch,p,confirming,resume,back}:CheckpointProps) {
  const [camera,setCamera]=useState<Camera>(home)
  const {frames,stages}=route
  const moves=route.moves.slice(0,p.end)
  const done=p.time===p.end&&!p.playing
  const i=p.reverse?Math.ceil(p.time)-1:Math.min(Math.floor(p.time),p.end-1)
  const move=p.reverse?inverseMove(moves[i]):moves[i]
  const current=stages.find(s=>s.begin+s.moves.length>i)!
  const beat=current.beats.find(b=>current.begin+b.to>i)!
  const {U,L,B}=scheme
  function reset() {
    p.seek(0)
    setCamera(home)
    resume()
  }
  return <div className="desk solve-setup" data-time={p.time} data-target={p.end}>
    <div className="viewer" data-single-pass="true">
      <div className="stage">
        <div className="stage-top row">
          <button className="link" onClick={()=>back(false)}><ArrowLeft/>退出摆题</button>
          <b>摆实物 · {Math.floor(p.time)} / {p.end} 手</b>
          <ResetView reset={()=>setCamera(home)}/>
        </div>
        <SolveGrip scheme={scheme} setup={p.time<stages[1].begin+1}/>
        <div className="models">
          <CubeView cube={done?frames[p.end]:frames[i]} scheme={scheme} camera={camera} onCamera={setCamera}
            move={done||confirming?undefined:moves[i]} progress={done||confirming?0:p.time-i}
            targets={beat.targets} callouts={false} aids={{trail:!confirming,focus:false,labels:true,xray:false}}/>
        </div>
        <SolveViews camera={camera} setCamera={setCamera}/>
        <div className="solve-caption" aria-live="polite">
          {confirming?'请先核对实物':done?'已停在所选整步，请对照实物':
            <><span>{p.reverse?'退回':Number.isInteger(p.time)?'下一手':p.playing?'跟转':'已暂停'}</span>
              <strong>{move}</strong>{describeMove(move)}</>}
        </div>
      </div>
      {confirming?<div className="solve-confirm">
        <b>确认摆题进度 · {p.time} / {p.end} 手</b>
        <p>若换过持方，请先还原实物，按新拿法重新摆题。{solveLandmarks(frames[p.time],scheme)}</p>
        <button className="primary" onClick={resume}>实物与画面一致，继续</button>
        <button className="link" onClick={reset}>从复原态重新摆题</button>
      </div>:<>
        <Transport p={p} moves={moves}/>
        <div className="solve-confirm">
          {done&&<p>{solveLandmarks(frames[p.end],scheme)}</p>}
          <button className="primary" disabled={!done} onClick={()=>back(true)}>我已核对实物，回到停点</button>
          <button className="link" onClick={reset}><RotateCcw/>重新摆题</button>
        </div>
      </>}
    </div>
    <section className="panel">
      <div className="row solve-meta"><b>从复原态摆到停点</b><span>共 {p.end} 手</span></div>
      <h1>{stage.name}{['eo','lr','ep'].includes(stage.id)&&` · ${branchName(branch)}`} · {step?`第 ${step} 手后`:'段首'}</h1>
      <p>先拿成{L}顶、{B}前、{U}左。{moves.includes("z'")&&"看到 z' 才把整颗逆时针转 90°，之后不要跟着中心换拿法。"}网页只演示，不读取实物。逐手跟转，最后自行核对。</p>
      <div className="steps-title row"><span>累计手顺</span><small>{done?'已到停点':beat.title}</small></div>
      <div className="solve-groups">
        {stages.filter(s=>s.begin<p.end).map(s=><div key={s.id}>
          <span>{s.name}</span>
          <code>{moves.slice(s.begin,s.begin+s.moves.length).map((m,j)=>
            <b key={j} className={!done&&s.begin+j===i?'active':''}>{m}</b>)}</code>
        </div>)}
      </div>
      <p className="solve-tip">拖动时间轴只会移动屏幕进度。实物不确定转到哪里时，请先还原再重新摆题。</p>
    </section>
  </div>
}

export function Solve({scheme,id='setup',change,navigate}:Props) {
  const index=Math.max(0,solveIds.indexOf(id))
  const [{saved,invalid,confirm}]=useState(()=>load(solveIds[index]))
  const [branch,setBranch]=useState(saved.branch)
  const [physical,setPhysical]=useState(saved.physical)
  const [grouped,setGrouped]=useState(saved.grouped)
  const [confirming,setConfirming]=useState(confirm)
  const [labels,setLabels]=useState(true)
  const route=useMemo(()=>solveRoute(scheme,branch),[scheme,branch])
  const {stages,moves:allMoves}=route
  const stage=stages[index],next=stages[index+1]
  const {moves,beats,frames}=stage
  const p=useStagePlayer(stage,physical,grouped,saved.step)
  const step=Math.round(p.time)
  const [trials,setTrials]=useState(()=>readTrials(stage,branch))
  const [origin,setOrigin]=useState(()=>!physical&&saved.trial!==undefined&&Number.isInteger(saved.trial)&&trials.histories[saved.trial]
    ?saved.trial:undefined)
  const activeHistory=origin===undefined?undefined:trials.histories[origin]
  const commit=useCallback((history:Move[])=>{
    if(origin===undefined)return
    setTrials(prev=>prev.last===origin&&prev.histories[origin]===history?prev:
      {...prev,last:origin,histories:{...prev.histories,[origin]:history}})
  },[origin])
  useEffect(()=>{
    if(trials.last!==null)write(trialKey(stage.id,branch),trials)
  },[trials,stage.id,branch])

  // The setup player is bounded by the chosen demo frame. In particular the
  // scramble grip is route.frames[0], not a sequence of extra setup moves.
  const target=stage.begin+step
  const prefix=useMemo(()=>allMoves.slice(0,target),[allMoves,target])
  const [preparing,setPreparing]=useState(()=>physical&&target>0&&saved.setupStep!==undefined&&
    Number.isInteger(saved.setupStep)&&saved.setupStep>=0&&saved.setupStep<=target)
  const prep=usePlayer(prefix,1100,preparing?saved.setupStep:0)
  const setupStep=preparing?Math.round(prep.time):undefined
  const done=p.time===moves.length
  const i=p.reverse?Math.ceil(p.time)-1:Math.min(Math.floor(p.time),moves.length-1)
  const move=p.reverse?inverseMove(moves[i]):moves[i]
  const beat=beats.find(b=>b.to>i)!
  const checked=beats.find(b=>b.to===p.time)
  const fork=stages.find(s=>s.id==='eo')!.beats.at(-1)!.from
  const atFork=stage.id==='eo' && p.time===fork
  const lse=index>=solveIds.indexOf('eo')
  const defaultView:Camera=stage.id==='sb'?[36,24]:home
  const [camera,setCamera]=useState<Camera>(defaultView)
  const viewer=useRef<HTMLDivElement>(null)
  const {D,U,L,R,F,B}=scheme
  const setup=stage.id==='setup'||(stage.id==='fb'&&p.time<1)
  const hold=setup?`${L}顶、${B}前、${U}左`:`${D}底、${L}左、${F}前`

  useEffect(()=>{handoff=undefined},[])
  useEffect(()=>{
    save(stage.id,{version:solveVersion,step,physical,grouped,branch,trial:origin,setupStep})
  },[stage.id,step,physical,grouped,branch,origin,setupStep])

  function go(target:string,at?:number) {
    p.pause()
    prep.pause()
    const {saved:record,invalid}=load(target)
    const position=at??(branch===record.branch?record.step:0)
    if(stage.id===target){seek(position);return}
    const progress={version:solveVersion,step:position,branch,physical,grouped}
    const consecutive=done && next?.id===target && position===0 && !confirming && !preparing
    handoff={id:target,saved:progress,invalid:invalid && at===undefined,
      confirm:physical && !consecutive && (target!=='setup'||position>0)}
    save(target,progress)
    navigate(target)
    window.scrollTo({top:0})
  }
  function seek(t:number) {
    p.seek(t)
    if(viewer.current && viewer.current.getBoundingClientRect().top<0)viewer.current.scrollIntoView?.({block:'start'})
  }
  function restart() {
    setConfirming(false)
    go('setup',0)
  }
  function switchMode(real:boolean) {
    p.seek(step)
    p.setLoop(false)
    setPhysical(real)
    setGrouped(real)
    setConfirming(real && stage.begin+step>0)
  }
  function attempt(from:number) {
    p.seek(step)
    setPhysical(false)
    setConfirming(false)
    setOrigin(from)
    window.scrollTo({top:0})
  }
  function prepare() {
    switchMode(true)
    prep.seek(0)
    setPreparing(true)
    setConfirming(false)
    window.scrollTo({top:0})
  }
  function pick(path:Branch) {
    if(path===branch)return
    p.seek(Math.min(step,fork))
    setTrials(readTrials(stage,path))
    setBranch(path)
    if(physical && p.time>fork)setConfirming(true)
  }
  useEffect(()=>{
    if(origin!==undefined||preparing)return
    function keys(e:KeyboardEvent) {
      if(confirming||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||
        (e.target instanceof HTMLElement && e.target.matches('input,button,select,a,summary')))return
      if(e.code==='Space'){e.preventDefault();p.playing?p.pause():p.play()}
      if(e.key==='ArrowLeft')p.step(-1)
      if(e.key==='ArrowRight')p.step(1)
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[confirming,p,origin,preparing])

  return <>
    <Header scheme={scheme} change={s=>{
      if(preparing && (D!==s.D||L!==s.L)) {
        prep.seek(Math.round(prep.time));setConfirming(true)
      } else if(physical && (D!==s.D||L!==s.L) && stage.begin+p.time>0) {
        p.seek(step);setConfirming(true)
      }
      change(s)
    }} pause={preparing?prep.pause:p.pause} midSetup={physical && stage.begin+p.time>0} title="完整复原"/>
    <main className="wrap solve" data-stage={stage.id} data-time={p.time} data-branch={branch}>
      <nav className="solve-nav" aria-label="完整复原阶段">
        {stages.map((s,j)=><button key={s.id} data-stage={s.id} aria-label={s.name}
          aria-current={j===index?'step':undefined} onClick={()=>j!==index&&go(s.id)}>
          <span>{j}</span>{j<4?s.name:<><b>{s.id.toUpperCase()}</b><em>{s.name}</em></>}
        </button>)}
      </nav>
      {invalid&&<p role="status" className="feedback">本段记录已失效或课程已更新，已回到本段开头。</p>}
      {origin!==undefined?<SolveTrial stage={stage} scheme={scheme} branch={branch}
        origin={origin} demoStep={step} history={activeHistory??[]} commit={commit} labels={labels}
        initialCamera={camera} back={()=>{setOrigin(undefined);window.scrollTo({top:0})}}/>:
      preparing?<Checkpoint route={route} stage={stage} step={step} branch={branch} scheme={scheme} p={prep}
        confirming={confirming} resume={()=>setConfirming(false)} back={ready=>{
          prep.pause();setPreparing(false);setConfirming(!ready);window.scrollTo({top:0})
        }}/>:
      <div className="desk">
        <div className="viewer" ref={viewer} data-single-pass={physical||grouped||stage.id==='eo'}>
          <div className="stage">
            <div className="stage-top row">
              <div className="segment modes">
                <button aria-pressed={!physical} onClick={()=>physical&&switchMode(false)}><Play/>演示</button>
                <button onClick={()=>attempt(step)} data-action="trial"><Hand/>自己试</button>
                <button aria-label="拿实物跟练" aria-pressed={physical} onClick={()=>!physical&&switchMode(true)}><Box/>实物跟练</button>
              </div>
              <ResetView reset={()=>setCamera(defaultView)}/>
            </div>
            <SolveGrip scheme={scheme} setup={setup}/>
            <div className="models">
              <CubeView cube={done?frames.at(-1)!:frames[i]} scheme={scheme} camera={camera} onCamera={setCamera}
                move={done||confirming?undefined:moves[i]} progress={done||confirming?0:p.time-i}
                targets={beat.targets} callouts={false} aids={{trail:!confirming,focus:false,labels,xray:false}}/>
            </div>
            <SolveViews camera={camera} setCamera={setCamera}/>
            <div className="solve-caption" aria-live="polite">
              {confirming?`上次停点 · ${stage.name} ${step}/${moves.length}`:
                done?<><Check/>{next?'本段结束，请先自检':'示例已复原 · 翻看六面'}</>:
                  <><span>{p.reverse?'退回':Number.isInteger(p.time)?'下一手':p.playing?'跟转':'已暂停'}</span>
                    <strong>{move}</strong>{describeMove(move)}</>}
            </div>
          </div>
          {confirming?<div className="solve-confirm" role="status">
            <b>确认实物进度{lse&&` · ${branchName(branch)}`}</b>
            <p>{setup?'打乱拿法':'复原目标'}：{hold}。请对照屏幕，确认已跟到这里。若换过持方或不确定，请从复原态重新打乱。</p>
            <p>{solveLandmarks(frames[step],scheme)}</p>
            <button className="primary" onClick={()=>setConfirming(false)}>我已跟到这里</button>
            {target>0&&<button className="secondary" data-action="prepare" onClick={prepare}>从复原态摆到这里 · {target} 手</button>}
            <button className="link" onClick={restart}>从复原态重新打乱</button>
          </div>:<>
            <Transport p={p} moves={moves}/>
            <div className="tools">
              <button aria-pressed={grouped} onClick={()=>{p.pause();p.setLoop(false);setGrouped(!grouped)}}>每组暂停</button>
              <button aria-pressed={labels} onClick={()=>setLabels(!labels)}><Eye/>贴纸字</button>
              <button onClick={()=>seek(0)}><RotateCcw/>回段首</button>
            </div>
          </>}
        </div>

        <section className="panel">
          <div className="row solve-meta">
            <b>{stage.name}{lse&&` · ${branchName(branch)}`}</b>
            <span>全程 {stage.begin+Math.floor(p.time)} / {allMoves.length} 手</span>
          </div>
          <h1>{done?(next?`${stage.name} · 停下核对`:'六面都好了吗？'):atFork?'最后一手，往哪边转？':beat.title}</h1>
          {!p.playing&&p.time!==step&&<p className="solve-tip">暂停在半手，自己试和实物摆题会取最近的整步。</p>}
          {!confirming&&<div className="solve-actions">
            <button className="link" onClick={()=>attempt(step)}><Hand/>{trials.histories[step]?'继续':'从'}{step===0?'段首':`第 ${step} 手后`}{trials.histories[step]?'的尝试':'自己试'}</button>
            {trials.last!==null&&trials.last!==step&&<button className="link" data-action="resume-trial" onClick={()=>attempt(trials.last!)}>
              继续我的尝试 · {trials.last===0?'段首':`第 ${trials.last} 手后`}
            </button>}
            {target>0&&<button className="link" data-action="prepare" onClick={prepare}><Box/>从复原态摆到这里 · {target} 手</button>}
          </div>}
          {checked&&<div role="status" className="solve-check">
            <b><Check/>第 {checked.to} 手自检</b><p>{checked.check}</p>
          </div>}
          {!confirming&&!checked&&!p.playing&&step>0&&step===p.time&&<div className="solve-check">
            <b><Check/>第 {step} 手自检</b><p>{solveLandmarks(frames[step],scheme)}</p>
          </div>}
          {stage.id==='eo'&&<div className="solve-fork">
            <p>第 {fork} 手后必停：下后的{U+R}棱，怎样顺手让它留在底层？</p>
            <div className="segment" aria-label="选择收尾路线">
              {(['A','B'] as const).map(path=><button key={path} aria-pressed={path===branch}
                disabled={confirming} onClick={()=>pick(path)}>{branchName(path)}</button>)}
            </div>
            <p>两条都能翻好六棱。选 <b>M</b>（分步）会把目标带到上后，后续借底两次（六棱共 21 手）；选 <b>M′</b>（省步）让目标留在下前，只借底一次（六棱共 14 手）。</p>
            {done&&<p>切换路线会回到岔路口，不会接在另一条后面。真魔方请先撤销末手，做 {inverseMove(moves.at(-1)!)}。</p>}
          </div>}
          {!done&&<div className="solve-guide">
            <p><b>看哪里</b>{beat.watch}</p>
            <p><b>为什么</b>{beat.why}</p>
            <p><b>这组自检</b>{beat.check}</p>
          </div>}
          {done&&!confirming&&(next?
            <button className="primary" data-action="next" onClick={()=>go(next.id,0)}>
              自检后继续 · {next.name}<ArrowRight/>
            </button>:<>
              <p>这次跟完了示例。下次换一个打乱，试着自己判断，记下第一次需要查卡的地方。</p>
              <a className="primary" href="#challenge">换个打乱，独立挑战</a>
              <button className="link" onClick={restart}>从复原态再来一次</button>
            </>)}
          <div className="steps-title row"><span>本段手顺</span><small>点一组回到组首</small></div>
          <div className="solve-groups">
            {beats.map((b,j)=><button key={b.from} disabled={confirming} aria-current={beat===b?'step':undefined}
              aria-label={`回到第 ${j+1} 组起点：${b.title}`} onClick={()=>seek(b.from)}>
              <span>{j+1} · {b.title}</span>
              <code>{b.moves.map((m,k)=><b key={k} className={b.from+k===i&&!done?'active':''}>{m}</b>)}</code>
            </button>)}
          </div>
          {physical&&<p className="solve-tip">每手间留出跟转时间。网页只演示，不读取实物；回看、跳段不会移动手里的魔方。</p>}
          <details className="solve-recover">
            <summary onClick={p.pause}>走法不同，怎么回到示例？</summary>
            <p>走法不同也可能正确，后面的局面却未必相同。可按自己的思路继续，或逆序撤销自己走的动作，回到最后一致的整步。</p>
            {step>0&&<p>示例第 {step} 手是 {moves[step-1]}，撤销用 {inverseMove(moves[step-1])}。只在实物也做了这一手时使用。</p>}
            <p>记不清时先自行还原实物，按{L}顶、{B}前重新打乱。</p>
            <button className="link" onClick={restart}>从复原态重新打乱</button>
          </details>
          <div className="solve-links">
            <BookOpen/>
            {stage.id!=='setup'&&<a href={`#${stage.id}`}>补课 · {stage.name}</a>}
            {stage.id==='fb'&&<a href="#pair/intro">角棱配对</a>}
            {stage.id==='cmll'&&<a href="#cards">U 类与 J-perm</a>}
            {lse&&stage.id!=='eo'&&<button className="link" onClick={()=>go('eo',fork)}>回到 EO 岔路</button>}
            <a href="#basics">转动记号</a>
            <a href="#examples">更多完整实例</a>
          </div>
        </section>
      </div>}
    </main>
  </>
}
