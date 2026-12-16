import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, RotateCcw } from 'lucide-react'
import type { Settings } from './Library'
import { CubeView, home, type Camera } from './CubeView'
import { Header, Transport } from './controls'
import { PhysicalSetup } from './PhysicalSetup'
import { apply, solved, timeline, type Cube, type Move, type Scheme } from './cube.ts'
import { sample, slot } from './labModel.ts'
import { eoState, epDone } from './lse.ts'
import { usePlayer } from './player'
import { usePractice } from './practice'
import { read, write } from './progress'
import {
  checkFlow, edgeAt, edgeCases, edgeSlots, nameOf, offset, questions,
  type EdgeCase, type EdgeRoute, type Question,
} from './edgeFlowModel.ts'
import './edgeFlow.css'

const prefix='advanced.edges.'
const topics={lift:'提棱前看 EP',pair:'分步与 EOLR',mix:'联合变式'}
const names={lift:'提棱 → EP',split:'常规 EO → LR',joint:'联合 EOLR'}
const controls:Move[]=['U',"U'",'U2','M',"M'",'M2']
const byId=(id?:string)=>edgeCases.find(q=>q.id===id)??edgeCases[0]
type Saved={
  lane:number; step:number; setup:number; physical:boolean; history?:Move[]
  answers:number[]; shown:boolean; reflection:string
}

function resume(q:EdgeCase,quiz:Question[],s:Scheme):Saved {
  const v=read<Saved&{hold:string}>(prefix+q.id)
  const within=(n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max
  if(v&&within(v.lane,q.routes.length-1)&&within(v.step,q.routes[v.lane].moves.length)
    &&within(v.setup,q.setup.length)&&typeof v.physical==='boolean'&&typeof v.shown==='boolean'
    &&Array.isArray(v.answers)&&v.answers.length===quiz.length
    &&quiz.every((a,i)=>v.answers[i]===-1||within(v.answers[i],a.options.length-1))
    &&(v.history===undefined||Array.isArray(v.history)&&v.history.length<=4096&&v.history.every(m=>controls.includes(m)))
    &&(v.shown||!v.lane&&!v.step&&!v.history)){
    return {...v,setup:v.hold===s.D+s.L?v.setup:0}
  }
  return {lane:0,step:0,setup:0,physical:false,answers:quiz.map(()=>-1),shown:false,reflection:''}
}

function Readout({cube,scheme:s,focus}:{cube:Cube;scheme:Scheme;focus:string[]}) {
  const {bad,top,axis}=eoState(cube)
  return <div className="ef-readout">
    <div className="ef-slots">{edgeSlots.map(p=>{
      const id=edgeAt(cube,p)
      return <div key={p} className={focus.includes(id)?'ef-focus':''}>
        <b>{p}</b>{nameOf(id,s)}{bad.includes(p)&&<em>坏</em>}
      </div>
    })}</div>
    <p>{bad.length} 坏 · 顶中心{s[top]}（{axis?'在':'不在'}{s.U}{s.D}轴） · 顶层{offset(cube)?`偏 ${offset(cube)}`:'已对齐'}</p>
    <p>左 {s.U+s.L} 在 {slot(cube,'LU')}　右 {s.U+s.R} 在 {slot(cube,'RU')}</p>
  </div>
}

function Forecast({q,quiz,answers,pick,reveal}:{
  q:EdgeCase;quiz:Question[];answers:number[];pick:(a:number[])=>void;reveal:()=>void
}) {
  return <>
    <h2>{q.part==='lift'?'先预测，再做 M2':'在翻好前选路线'}</h2>
    <p>{q.part==='lift'?'两枚目标已在底下，接应的角已对好。准备 M2 提起，再转顶层对齐。先追现在的下前 DF、下后 DB，也看上面谁会下来。':
      '双桥完整，顶角相对完成。这里把色向（EO）和左右顶棱（LR）合起来做：翻好六棱、中心回到上下轴的同一拍，两枚目标都接上角。允许整个顶层一起偏转，留底不算。'}</p>
    {quiz.map(({prompt,options},i)=><fieldset key={i}>
      <legend>{i+1} · {prompt}</legend>
      <div className={'ef-options'+(i===0&&q.part!=='lift'?' ef-plans':'')}>
        {options.map((label,j)=><button key={j} aria-pressed={answers[i]===j}
          onClick={()=>pick(answers.map((a,k)=>k===i?j:a))}>{label}</button>)}
      </div>
    </fieldset>)}
    <details><summary>给我一个观察提示</summary><p>{q.hint}</p></details>
    <button className="primary" disabled={answers.includes(-1)} onClick={reveal}>提交预测，逐手核对</button>
    <button className="link" onClick={reveal}>先看讲解，稍后再试</button>
  </>
}

function Verdict({q,quiz,answers}:{q:EdgeCase;quiz:Question[];answers:number[]}) {
  const labels=q.part==='lift'?['DF / DB','中心','四棱']:['联合段','顶层对齐','中心']
  return <div className="ef-verdict" role="status">{quiz.map(({options,correct},i)=>{
    const chosen=answers[i]
    return <p key={i} className={chosen===correct?'ef-hit':''}>
      {labels[i]} · {chosen===correct?'预测对了：':chosen<0?'参考：':`你选了 ${options[chosen]}，应为 `}
      <b>{options[correct]}</b></p>
  })}</div>
}

function Comparison({q,start,lane,choose,s}:{q:EdgeCase;start:Cube;lane:number;choose:(n:number)=>void;s:Scheme}) {
  const [split,joint]=q.routes
  const diff=joint.moves.length-split.moves.length
  return <>
    <h2>同一起点，先走常规路线</h2>
    <div className="ef-compare">{q.routes.map((r,i)=>{
      const end=apply(start,r.moves.slice(0,r.eo))
      return <button key={r.kind} aria-pressed={i===lane} onClick={()=>choose(i)}>
        <b>{names[r.kind]}</b>
        <span>{i?'联合段':'单做 EO'} {r.eo} 手</span>
        <span>左 → {slot(end,'LU')} · 右 → {slot(end,'RU')}</span>
        <span>顶层{offset(end)?`偏 ${offset(end)}`:'已齐'} · {s[eoState(end).top]}顶</span>
        <span>接完两侧后，{r.moves.length===r.lr?'整方已好':`收尾还需 ${r.moves.length-r.lr} 手`}</span>
        <strong>完成 LR {r.lr} · 全程 {r.moves.length} 手</strong>
      </button>
    })}</div>
    <p>联合路线完成 LR 少 {split.lr-joint.lr} 手，算上 EP {diff===0?'一样长':`${diff>0?'反而多':'共少'} ${Math.abs(diff)} 手`}。每次转层算一手，半转也算一手。按分段演示计，交界同层可合并，不代表最快。</p>
    <p>点路线从原题重放；实物换路请先重新摆题。</p>
  </>
}

function LiftExplanation({start,route,s}:{start:Cube;route:EdgeRoute;s:Scheme}) {
  const lr=apply(start,route.moves.slice(0,route.lr))
  const aligned=apply(start,route.moves.slice(0,route.center))
  const bottom=(c:Cube)=>['DF','DB'].map(p=>nameOf(edgeAt(c,p),s)).join(' / ')
  return <>
    <h2>对角提起，先别急着停</h2>
    <p>下前 {nameOf(edgeAt(start,'DF'),s)} 去 UB，下后 {nameOf(edgeAt(start,'DB'),s)} 去 UF。原 UB、UF 补到底下，DF / DB 变成 {bottom(lr)}。</p>
    <p>顶中心由{s[eoState(start).top]}变{s[eoState(lr).top]}。{route.center>route.lr?
      `先 M2 调正，DF / DB 再变成 ${bottom(aligned)}。`:'已对准，不调。'}
      {route.center===route.moves.length?'上下两排都对，跳过排棱。':'再查 UF、UB 和底下两枚的两张贴纸，仍需排棱。'}</p>
  </>
}

function Lesson({q,scheme:s,change,select}:Settings&{q:EdgeCase;select:(q:EdgeCase)=>void}) {
  const quiz=useMemo(()=>questions(q,s),[q,s])
  const [saved]=useState(()=>resume(q,quiz,s))
  const [answers,setAnswers]=useState(saved.answers)
  const [shown,setShown]=useState(saved.shown)
  const [reflection,setReflection]=useState(saved.reflection)
  const [physical,setPhysical]=useState(saved.physical)
  const [lane,setLane]=useState(saved.lane)
  const [camera,setCamera]=useState<Camera>(home)
  const [mark,setMark]=useState(q.part==='mix'||q.name.startsWith('独立')?'无':'左右目标')
  const [aided,setAided]=useState(mark!=='无')
  const viewer=useRef<HTMLDivElement>(null)
  const [missing,setMissing]=useState(false)
  const route=q.routes[lane]
  const start=useMemo(()=>apply(solved,q.setup),[q])
  const frames=useMemo(()=>timeline(start,route.moves),[start,route])
  const p=usePlayer(route.moves,220,saved.step)
  const setup=usePlayer(q.setup,450,saved.setup)
  const source=useMemo(()=>({...q,targets:['UF','DB']}),[q])
  const preview=sample(frames,route.moves,p.time)
  const practice=usePractice(start,!!saved.history,saved.history?{start:preview.cube,history:saved.history}:undefined)
  const {active,attempt}=practice
  const step=preview.step,setupStep=Math.floor(setup.time)
  const history=active?attempt?.history:undefined
  const hold=s.D+s.L
  useEffect(()=>{
    write(prefix+'last',q.id)
    const data={lane,step,setup:setupStep,physical,history,answers,shown,reflection,hold}
    write(prefix+q.id,data)
    setMissing(JSON.stringify(read(prefix+q.id))!==JSON.stringify(data))
  },[q,lane,step,setupStep,physical,history,answers,shown,reflection,hold])

  const group=edgeCases.filter(item=>item.part===q.part)
  const index=group.indexOf(q)
  const next=()=>select(group[(index+1)%group.length])
  function seeCube() {
    if(window.matchMedia?.('(max-width:850px)').matches)viewer.current?.scrollIntoView?.({block:'start'})
  }
  function seek(n:number) {
    practice.setActive(false)
    p.seek(n)
    seeCube()
  }
  function choose(i:number) {
    seek(0)
    setLane(i)
  }
  function retry() {
    choose(0)
    setAnswers(quiz.map(()=>-1))
    setShown(false)
    setCamera(home)
  }
  const cube=active?practice.cube:preview.cube
  const focus=mark==='左右目标'?['LU','RU']:mark==='底色两棱'?['DF','DB']:[]
  const lift=q.part==='lift'
  const busy=!!attempt?.pending
  const stop=route.stops.find(a=>a.to>=p.time)!
  const last=step===route.moves.length
  const previous=frames[Math.max(0,step-1)]
  const targetsMoved=['LU','RU'].map((id,i)=>`${i?'右':'左'} ${slot(previous,id)} → ${slot(preview.cube,id)}`).join('　')
  const between=step>0&&!route.stops.some(a=>a.to===step)
  const demoNote=between&&step>route.lr?'正在排四棱。组内可能暂时翻坏或带走左右目标，等整组结束再判断。':
    between&&step>route.eo?'正在接应左右目标。途中可以暂时翻坏，先追两枚棱，整组结束再检查。':checkFlow(preview.cube,s)
  return <>
    <Header scheme={s} title="进阶六棱与 EOLR" change={nextScheme=>{
      if(nextScheme.D+nextScheme.L!==hold)setup.seek(0)
      change(nextScheme)
    }} pause={()=>{p.pause();setup.pause()}}/>
    <main className="wrap edge-flow">
      <a href="#advanced">← 进阶教学</a>
      {missing&&<p role="alert">本机未能保存进度，离开页面可能丢失本题练习。</p>}
      {physical?<><p>换色后请从复原态重新摆题。继续上次进度时，先核对实物和屏幕。</p><PhysicalSetup lesson={source} scheme={s} player={setup}
        onBack={()=>{setup.pause();setPhysical(false)}}
        onReady={()=>{setPhysical(false);setup.seek(0);seek(0);setCamera(home);window.scrollTo({top:0})}}/></>:<>
        <div className="ef-header">
          <h1>进阶六棱与 EOLR</h1>
          <div className="ef-tabs">{Object.entries(topics).map(([key,label])=>
            <button key={key} aria-pressed={key===q.part} onClick={()=>select(edgeCases.find(a=>a.part===key)!)}>{label}</button>)}</div>
        </div>
        <div className="ef-nav">
          <select aria-label="选择六棱题目" value={q.id} onChange={e=>select(byId(e.target.value))}>
            {group.map((a,i)=><option key={a.id} value={a.id}>{i+1}/{group.length} · {a.name}</option>)}
          </select>
          <button className="secondary" onClick={next}>{index+1===group.length?'回到首题':'换下一题'}</button>
          <button className="secondary" onClick={()=>{p.pause();setPhysical(true);window.scrollTo({top:0})}}>
            <Box/>{setupStep?'继续摆题':'实物摆题'}</button>
        </div>
        <div className="desk">
          <div className="viewer" ref={viewer}>
            <div className="stage">
              <div className="ef-toolbar">
                <div className="ef-tabs">{['无','左右目标','底色两棱'].map((label,i)=>
                  <button key={label} aria-pressed={mark===label} onClick={()=>setMark(label)}>{i?label:'不标记'}</button>)}</div>
                <button className="reset" aria-label="复位视角" onClick={()=>setCamera(home)}><RotateCcw/></button>
              </div>
              <div className="models">
                <CubeView camera={camera} onCamera={setCamera} scheme={s} cube={cube}
                  move={active?attempt?.pending:preview.move} progress={active?practice.fraction:preview.progress}
                  targets={focus} selected={focus} aids={{focus:false,labels:!!focus.length,xray:false,trail:true}}/>
              </div>
              <div className="ef-toolbar">
                <b>{active?`接管 · ${step?'第 '+step+' 手后':'起点'}`:shown?`${names[route.kind]} · ${preview.move??(last?'已复原':step?route.moves[step-1]+' 后':'起点')}`:`找左 ${s.U+s.L}、右 ${s.U+s.R}`}</b>
                <button className="reset" onClick={()=>setCamera([145,-50])}>看底和背</button>
              </div>
            </div>
            {shown&&!active&&<>
              <Transport p={p} moves={route.moves}/>
              <div className="ef-toolbar">
                <button className="link" onClick={()=>seek(0)}>回起点</button>
                <button className="link" onClick={()=>{p.setLoop(false);p.playTo(route.stops.find(a=>a.to>step)!.to)}} disabled={last}>播到下一停点</button>
                <button className="secondary" onClick={()=>{p.seek(step);practice.begin(frames[step])}}>{step?`接管第 ${step} 手后`:'从起点接管'}</button>
              </div>
              {step>0&&<p className="ef-track">第 {step} 手 {route.moves[step-1]} · {targetsMoved}</p>}
            </>}
            {active&&attempt&&<div className="ef-manual">
              <div className="keys">{controls.map(m=><button key={m} disabled={busy} onClick={()=>practice.turn(m)}>{m}</button>)}</div>
              <div className="ef-toolbar">
                <button disabled={busy||!history?.length} onClick={practice.undo}>撤销</button>
                <button disabled={busy||!practice.canRedo} onClick={practice.redo}>重做</button>
                <button onClick={()=>practice.begin(frames[step])}>重试</button>
                <button className="link" onClick={()=>seek(step)}>回演示</button>
              </div>
              <code>{history?.join(' ')||'只用 U / M，保留双桥和顶角关系。'}</code>
              <p role="status" className={'feedback'+(!busy&&epDone(cube)?' ok':'')}>{busy?'转动中，停稳再检查。':checkFlow(cube,s)}</p>
            </div>}
            {!shown&&<button className="ef-aids link" aria-pressed={aided} onClick={()=>setAided(!aided)}>
              {aided?'隐藏六棱读数':'查看六棱位置、方向和中心轴'}</button>}
            {(shown||aided)&&<>{(active?busy:!!preview.move)&&<p className="ef-track">转动中 · 以下仍是上一整步的读数</p>}
              <Readout cube={cube} scheme={s} focus={focus}/></>}
          </div>
          <section className="panel ef-notes">
            {!shown?<Forecast q={q} quiz={quiz} answers={answers} pick={setAnswers} reveal={()=>setShown(true)}/>:<>
              <Verdict q={q} quiz={quiz} answers={answers}/>
              {lift?<LiftExplanation start={start} route={route} s={s}/>:<Comparison q={q} start={start} lane={lane} choose={choose} s={s}/>}
              <h3>{names[route.kind]} · 点一段看末态</h3>
              <div className="ef-phases">{route.stops.map(({to,label},i)=>
                <button key={to} aria-current={!active&&stop.to===to?'step':undefined} onClick={()=>seek(to)}>
                  <span>{label}</span>
                  <code>{route.moves.slice(route.stops[i-1]?.to??0,to).join(' ')}</code>
                  <b>第 {to} 手</b>
                </button>)}</div>
              {!active&&<p className="ef-status">{demoNote}</p>}
              <h3>{lift?'判断依据':'为什么这样换人？'}</h3>
              <p>{q.why}</p>
              {!lift&&<>
                <h3>两条都试过，哪条更连贯？</h3>
                <div className="ef-tabs">{['分步','联合','还不确定'].map(a=>
                  <button key={a} aria-pressed={a===reflection} onClick={()=>setReflection(a)}>{a}</button>)}</div>
              </>}
              <div className="ef-toolbar">
                <button className="secondary" onClick={retry}>重做预测</button>
                <button className="primary" onClick={next}>{index+1===group.length?'回到首题':'换下一题'}</button>
              </div>
            </>}
            <details>
              <summary>只看实物摆题手顺</summary>
              <p>从复原态开始，{s.D}底、{s.L}左、{s.F}前。换色后先还原，再按新持方重摆。</p>
              <code>{q.setup.join(' ')}</code>
            </details>
          </section>
        </div>
        <aside>
          <h2>什么时候退回分步法？</h2>
          <p>这里收录 3 道联合对照和 5 道变式，不是全部 EOLR。坏棱位置、两枚目标、顶角偏移和中心轴要一起核对。只认出坏棱图案、跟丢任一目标，或起始条件不符，就先完成 <a href="#eo">EO</a>。零坏但顶中心不在{s.U}{s.D}轴，先调轴再重新找目标。</p>
          <p>接着用 <a href="#lr">LR 借底法</a>，只往空底位存目标，配角再提。允许中途暂时翻坏；两侧色带接回双桥、顶层对齐后，才进入 <a href="#ep">EP</a>。实物结果请自行核对。</p>
        </aside>
      </>}
    </main>
  </>
}

export function EdgeFlow(settings:Settings) {
  const [q,select]=useState(()=>byId(read<string>(prefix+'last')))
  return <Lesson key={q.id} q={q} {...settings} select={next=>{
    if(q!==next){select(next);window.scrollTo({top:0})}
  }}/>
}
