import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, FlaskConical, Focus, MousePointerClick, RotateCcw, Scan, Tags } from 'lucide-react'
import type { Settings } from './Library'
import { Header, Transport } from './controls'
import { CubeView, home, type Camera } from './CubeView'
import { PhysicalSetup } from './PhysicalSetup'
import { usePlayer } from './player'
import { read, write } from './progress'
import { describeMove, inverseMove } from './setup'
import { Editor, strings, TurnEditor } from './LabEdit'
import { EdgeComparison, PickTask, Readout, summary } from './LabNotes'
import { fullCases, type FullCase } from './fullCmll'
import {
  example, experimentIds, experiments, isExample, observe, pieceName, restore, run, sample, sharedClock,
  type Experiment, type Field, type Lane, type Program, type Session, type View,
} from './labModel'
import './lab.css'

const cameras:[string,Camera][]=[['左前',home],['右前',[35,25]],['俯视',[0,82]],['底面',[-30,-60]],['背面',[148,25]]]
const views:[View,string][]=[['both','同步对比'],['A','只看 A'],['B','只看 B']]
const toggle=(list:string[],k:string)=>list.includes(k)?list.filter(v=>v!==k):[...list,k]

export function Lab({scheme,change,cardId,navigate}:Settings&{cardId?:string;navigate:(url:string)=>void}) {
  const [id,setId]=useState<Experiment>(()=>{
    const last=read<Experiment>('lab.active')
    return last&&experimentIds.includes(last)?last:'pair'
  })
  const card=useMemo(()=>cardId?fullCases(scheme).find(c=>c.id===cardId):undefined,[scheme,cardId])
  return <Workbench key={id} scheme={scheme} change={change} id={card?'cmll':id} card={card} switchTo={next=>{
    write('lab.active',next)
    if(card)navigate('#lab')
    else setId(next)
  }}/>
}

type Source={program:Program;title:string;back:()=>void}
export function BlockLab({source,...settings}:Settings&{source:Source}) {
  return <Workbench {...settings} id="free" source={source}/>
}

function Workbench({scheme,change,id,switchTo,card,source}:Settings&{id:Experiment;switchTo?:(id:Experiment)=>void;card?:FullCase;source?:Source}) {
  const spec=experiments[id],storageKey='lab.'+(card?'full.'+card.id:id)
  const preset=source?.program??(card?{setup:card.setup,A:card.moves,B:card.alternate}:example(id))
  const [saved]=useState(()=>restore(id,source?undefined:read<Session>(storageKey),preset,!!card))
  const [program,setProgram]=useState(saved.program)
  const [draft,setDraft]=useState(()=>strings(saved.program))
  const [view,setView]=useState(saved.view)
  const [asking,setAsking]=useState(saved.asking)
  const [selected,setSelected]=useState(saved.selected)
  const [tracked,setTracked]=useState(saved.tracked)
  const [camera,setCamera]=useState<Camera>(()=>id==='borrow'?[35,25]:id==='protect'?[148,25]:home)
  const [manual,setManual]=useState<Field>()
  const [revision,setRevision]=useState(0)
  const [physical,setPhysical]=useState(false)
  const [focus,setFocus]=useState(true)
  const [xray,setXray]=useState(false)
  const [labels,setLabels]=useState(true)
  const [explain,setExplain]=useState(false)
  const [confirmReset,setConfirmReset]=useState(false)
  const viewer=useRef<HTMLDivElement>(null)
  const frames=useMemo(()=>run(program),[program])
  const clock=useMemo(()=>sharedClock(program,view),[program,view])
  const p=usePlayer(clock,550,saved.step)
  const setupSource=useMemo(()=>({name:spec.name,setup:program.setup}),[program,spec])
  const setup=usePlayer(program.setup,1100)
  const step=Math.floor(p.time),whole=p.time===step
  const ready=whole&&!p.playing
  const original=!card&&isExample(id,program)
  const taskLane:Lane=view==='B'||view==='both'&&step>program.A.length?'B':'A'
  const lanes:Lane[]=view==='both'&&!asking?['A','B']:[taskLane]
  const dual=lanes.length===2
  const scenes=lanes.map(key=>({key,...sample(frames[key],program[key],p.time)}))
  const targets=asking?[]:tracked.length?tracked:card&&step===p.end?experiments.eo.targets:spec.targets
  useEffect(()=>{
    if(source)return
    const session:Session={version:1,program,view,asking,tracked,selected,step}
    write(storageKey,session)
  },[program,view,asking,tracked,selected,storageKey,step,source])
  useEffect(()=>{
    if(asking||manual||physical)return
    function keys(e:KeyboardEvent) {
      if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||
        (e.target instanceof HTMLElement&&e.target.matches('button,select,input,summary,textarea,a')))return
      if(e.code==='Space'){e.preventDefault();p.playing?p.pause():p.play()}
      if(e.key==='ArrowLeft')p.step(-1)
      if(e.key==='ArrowRight')p.step(1)
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[p,asking,manual,physical])

  function showCube() {
    viewer.current?.scrollIntoView?.({block:'nearest'})
  }
  function commit(next:Program,reset=false) {
    p.seek(0);p.setLoop(false);setup.seek(0)
    setDraft(strings(next))
    setProgram(next);setView('both');setManual(undefined);setRevision(i=>i+1)
    setSelected([]);setAsking(reset&&!card&&id!=='free');setExplain(false);setConfirmReset(false)
    if(reset){setTracked([]);setFocus(true);setLabels(true);setXray(false)}
    window.scrollTo({top:0})
  }
  function chooseView(next:View) {
    p.seek(Math.min(p.time,sharedClock(program,next).length))
    setView(next)
  }
  function pick(key:string) {
    if(!ready)return
    if(asking)setSelected(prev=>toggle(prev,key))
    else {
      setTracked(prev=>toggle(prev,key).slice(-4))
      setFocus(true)
    }
  }
  function ask(active:boolean) {
    p.pause();setAsking(active);setSelected([])
    if(!active){setTracked([]);setFocus(true);setLabels(true);setXray(false)}
    showCube()
  }
  const header=<Header title="原理实验室" scheme={scheme} change={change}
    pause={physical?setup.pause:p.pause} midSetup={physical&&setup.time>0}/>
  if(physical)return <>{header}<main className="wrap unit-setup">
    <PhysicalSetup lesson={setupSource} scheme={scheme} player={setup}
      onBack={()=>{setup.pause();setPhysical(false)}}
      onReady={()=>{p.seek(0);setPhysical(false);window.scrollTo({top:0})}}/>
  </main></>

  return <>{header}<main className="wrap lab" data-experiment={id}>
    <div className="lab-menu">
      <h1><FlaskConical/>原理实验室</h1>
      {source&&<button className="secondary" onClick={source.back}>← 回搭桥预判</button>}
      {switchTo&&<div role="group" aria-label="选择实验">
        {experimentIds.map(k=><button key={k} disabled={!!manual} aria-pressed={id===k}
          onClick={()=>switchTo(k)}>{experiments[k].name}</button>)}
      </div>}
    </div>
    {manual?<TurnEditor id={id} field={manual} scheme={scheme} program={program} start={frames.start}
      step={step} camera={camera} onCamera={setCamera} cancel={()=>setManual(undefined)}
      commit={commit} tracked={tracked.length?tracked:spec.targets}/>:
    <div className="desk">
      <div className="viewer" ref={viewer} data-time={p.time}>
        <div className="stage">
          <div className="row stage-top">
            {asking?<b>{step?`路线 ${lanes[0]} · 第 ${step} 手后`:'共同起点'} · 点选题</b>:
              <div className="segment">{views.map(([k,text])=>
                <button key={k} aria-pressed={view===k} onClick={()=>chooseView(k)}>{text}</button>)}</div>}
            <button className="reset" aria-label="复位视角" onClick={()=>setCamera(home)}><RotateCcw/><span>复位视角</span></button>
          </div>
          <div className={'models'+(dual?' compare':'')}>
            {scenes.map(({key,cube,move,progress,step:i})=>{
              const moves=program[key]
              const ended=i===moves.length
              const metrics=!asking&&whole?observe(frames[key],i):undefined
              const eo=!!metrics?.eo&&!tracked.length&&(id==='eo'||!!card&&step===p.end)
              return <div key={key} className="lab-cube" data-lane={key} data-step={i}>
                {!asking&&<b>{key} · {i}/{moves.length} {ended?'停':move?(p.reverse?inverseMove(move):move):
                  i?`已做 ${moves[i-1]}`:`下一手 ${moves[i]}`}</b>}
                <CubeView small={dual} camera={camera} onCamera={setCamera} scheme={scheme} cube={cube}
                  move={move} progress={progress} targets={targets} callouts={false}
                  aids={{focus:!asking&&focus,xray:!asking&&xray,trail:!asking,labels:!asking&&labels,eo:eo&&labels}}
                  selected={asking?selected:tracked} onPick={ready?pick:undefined}/>
                {!asking&&<span>{metrics?summary(id,metrics):ended?'已到终点':'转动中…'}</span>}
              </div>
            })}
          </div>
          <div className="view-row row">
            <span>{asking?'轻点选择 · 拖动观察':dual?'双镜头联动':'拖动换视角'}</span>
            <div className="views">{cameras.map(([name,cam])=>
              <button key={name} aria-pressed={cam[0]===camera[0]&&cam[1]===camera[1]} onClick={()=>setCamera(cam)}>{name}</button>)}</div>
          </div>
        </div>
        {!asking&&<>
          {p.end?<Transport p={p} moves={clock}/>:<div className="lab-caption">路线为空，先写手顺或手动转层。</div>}
          {p.end>0&&<div className="lab-track">
            <button className="link" onClick={()=>p.seek(0)}>回起点</button>
            <div>
              {Array.from({length:p.end},(_,i)=>i).filter(i=>Math.abs(i-step)<5||i===0||i===p.end-1).map(i=>
                <button key={i} aria-current={i===Math.ceil(p.time)-1?'step':undefined} title={`停在第 ${i+1} 手后`}
                  onClick={()=>p.seek(i+1)}>
                  <small>{i+1}</small>{lanes.map(l=><code key={l}>{program[l][i]??'—'}</code>)}
                </button>)}
            </div>
            <button className="link" onClick={()=>p.seek(p.end)}>看终点</button>
          </div>}
          <div className="tools">
            <button aria-pressed={focus} onClick={()=>setFocus(!focus)}><Focus/>聚焦</button>
            <button aria-pressed={xray} onClick={()=>setXray(!xray)}><Scan/>透视</button>
            <button aria-pressed={labels} onClick={()=>setLabels(!labels)}><Tags/>标记</button>
            <button disabled={!ready} onClick={()=>ask(true)}><MousePointerClick/>点选题</button>
          </div>
          <div className="lab-caption">
            {!whole?'转动中不作判断，停到整步再看结果。':tracked.length?
              <>{tracked.map(k=>pieceName(k,scheme)).join(' · ')} <button className="link" onClick={()=>setTracked([])}>取消追踪</button></>:
              '整步暂停时点贴纸追踪同一枚块，最多 4 枚。'}
          </div>
        </>}
      </div>
      {asking?<PickTask selected={selected} id={id} scheme={scheme} cube={scenes[0].cube}
        clear={()=>setSelected([])} finish={()=>ask(false)}/>:
      <section className="panel">
        <div className="row">
          <div className="eyebrow">{card?'公式对比':original&&id!=='free'?'对照实验':'自定义局面'} · {spec.name}</div>
          {program.setup.length>0&&<button className="link" onClick={()=>{
            p.pause();setup.seek(0);setPhysical(true);window.scrollTo({top:0})
          }}><Box/>实物摆题</button>}
        </div>
        <h2>{source?source.title:card?<a href={'#full/'+card.id}>{card.title} · 回到卡片 →</a>:original?spec.title:'换了条件，再试一次'}</h2>
        <p>{source?'临时对照。只改一手，看两路从哪里开始不同。退出后不保留这里的改动，原题和自由实验不受影响。':
          card?'默认 A 是主手顺，B 是备选。先预测哪条路线会改变棱的好坏，再看终点。此题起点由主手顺倒摆，换局面后要重新检查六棱。':
          original?spec.prompt:'两条路线共享打乱和持方。比较同一步后各块的位置、朝向和桥的状态。'}</p>
        {source&&<p>{(['A','B'] as const).map(key=>{
          const rotations=program[key].filter(m=>m[0]==='z').length
          return `${key}：${program[key].length-rotations} 手，整转 ${rotations} 次`
        }).join(' · ')}。实验室按固定视角读桥位，含 z 的保护判定请回原题查看。</p>}
        <Editor key={revision} program={program} draft={draft} setDraft={setDraft} commit={commit} pause={p.pause} whole={ready}
          manual={k=>{p.pause();setManual(k);window.scrollTo({top:0})}}/>
        <div className="lab-live">
          {dual&&p.time===p.end&&<EdgeComparison a={frames.A[program.A.length]} b={frames.B[program.B.length]} scheme={scheme}/>}
          <b>整步观察</b>
          {whole?scenes.map(({key,step:i})=>
            <Readout key={key} id={id} frames={frames[key]} step={i} waiting={i<step} tracked={tracked}
              label={`${key} · ${i?`第 ${i} 手后`:'起点'}`} scheme={scheme}/>):
            scenes.map(({key,move})=><p key={key}>{key} · {move?describeMove(p.reverse?inverseMove(move):move):'已停在终点'}</p>)}
          {id==='eo'&&<p>始终认{scheme.U}和{scheme.D}，不跟着中心换标准。开启标记且未自选追踪时，✓ 好，× 坏，虚线标出中层棱位。</p>}
        </div>
        {original&&spec.why&&<>
          <button className="secondary" aria-expanded={explain} onClick={()=>setExplain(!explain)}>
            {explain?'收起解释':'为什么两条路线不同？'}</button>
          {explain&&<p className="feedback ok">{spec.why}</p>}
        </>}
        <details className="lab-real">
          <summary>实物跟转与计步</summary>
          <p>从复原态开始，{scheme.D}底、{scheme.L}左、{scheme.F}前。{program.setup.length?
            '先按上面的打乱摆题，或点「实物摆题」逐手跟。':'不打乱，直接从复原态练。'}中层转动后不要追着中心换拿法。只在 z 时整转。</p>
          <p>选「只看 A」或「只看 B」，从起点慢放。换路线前还原重摆，网页不读取实物。时间轴每格对应一个动作，含半转、宽转和 z；搭桥比较手数时 z 另列。短路线停在终点，表中用 — 表示等待。</p>
        </details>
        <div className="row lab-footer">
          <a className="text-link" href={spec.link}>回课程看原理 →</a>
          <button className="link" onClick={()=>{p.pause();setConfirmReset(!confirmReset)}}>{confirmReset?'取消':'重置本实验'}</button>
        </div>
        {confirmReset&&<button className="secondary" onClick={()=>commit(preset,true)}>确认清除本实验的修改</button>}
      </section>}
    </div>}
  </main></>
}
