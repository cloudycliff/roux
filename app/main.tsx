import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowLeft, BookOpen, Box, Check, ChevronRight, Eye, Focus, Hand, Lightbulb, MousePointer2, Orbit, Play, RotateCcw, Route, Scan, SplitSquareHorizontal, Tags } from 'lucide-react'
import { at, direction, paired, timeline, type Move, type Scheme } from './cube.ts'
import { assessPair, chapters, initial, lessons, movesFor, pairRules, pairVersion, readPairProgress, type Lesson, type PairOrigin, type PairProgress, type PairRule } from './lesson.ts'
import {read,record} from './progress.ts'
import { CubeView, home, type Aids, type Camera } from './CubeView'
import { Dot, Header, Manual, Transport } from './controls'
import { usePlayer } from './player'
import { usePractice } from './practice'
import { PhysicalSetup } from './PhysicalSetup'
import { Checkpoint } from './Checkpoint'
import './style.css'

const aidsList=[
  ['focus','聚焦',Focus],['xray','透视',Scan],['trail','轨迹',Route],['labels','标注',Tags],
] as const

const progressKey=(id:string)=>`roux.pair.${id}`
function load(l:Lesson) {
  let raw:string|null=null
  try {raw=localStorage.getItem(progressKey(l.id))} catch { /* private browsing */ }
  const parsed=raw===null?undefined:readPairProgress(l,raw)
  const saved:PairProgress=parsed??{
    version:pairVersion,step:0,alternative:false,answer:-1,hint:0,compare:false,
    physical:false,setupStep:0,practice:!!l.practiceFirst
  }
  return {saved,invalid:raw!==null&&!parsed}
}
function save(id:string,p:PairProgress) {
  try {localStorage.setItem(progressKey(id),JSON.stringify(p))} catch { /* private browsing or quota */ }
}
function defaultAids(l:Lesson,answer=-1,hint=0):Aids {
  const guided=!l.question?.unaided||answer>=0
  return {focus:guided||hint>0,xray:false,trail:guided,labels:guided||hint>0}
}

export function PairLesson({scheme,change,id,navigate}:{
  scheme:Scheme,change:(s:Scheme)=>void,id:string,navigate:(id:string)=>void
}) {
  const all=useMemo(()=>lessons(scheme),[scheme])
  const index=Math.max(0,all.findIndex(l=>l.id===id))
  const [review,setReview]=useState<string>()
  useEffect(()=>setReview(undefined),[id])
  function go(target:string,practice=false) {
    // Keep the handoff even when the router remounts the entire lesson.
    if(practice)save(target,{...load(all[0]).saved,practice:true,physical:false})
    setReview(practice?target:undefined)
    navigate(target)
    window.scrollTo({top:0})
  }
  return <Workspace key={all[index].id} {...{scheme,change,all,index,go}} review={review===id}/>
}

function Workspace({scheme,change,all,index,go,review}:{
  scheme:Scheme,change:(next:Scheme)=>void,all:Lesson[],index:number,go:(id:string,practice?:boolean)=>void,review:boolean
}) {
  const l=all[index],q=l.question
  const [{saved,invalid}]=useState(()=>load(l))
  const [alternative,setAlternative]=useState(saved.alternative)
  const steps=alternative&&l.other?l.other:l.steps
  // Both paths share the same initial cube. Changing colors only changes copy.
  const [paths]=useState(()=>{
    const start=initial(l)
    const path=(steps:Lesson['steps'])=>{
      const moves=steps.map(s=>s.move)
      return {moves,frames:timeline(start,moves)}
    }
    return {main:path(l.steps),other:l.other&&path(l.other)}
  })
  const {moves,frames}=alternative&&paths.other?paths.other:paths.main
  const player=usePlayer(moves,0,saved.step)
  const [physical,setPhysical]=useState(saved.physical)
  const [confirmSetup,setConfirmSetup]=useState(!!saved.setupStep)
  const setup=usePlayer(l.setup,1100,saved.setupStep)
  const [compare,setCompare]=useState(saved.compare)
  const comparisons=useMemo(()=>q?.comparison?.ids.map(id=>{
    const item=all.find(s=>s.id===id)!
    const moves=movesFor(item),frames=timeline(initial(item),moves)
    const from=direction(frames[0],item.edge,'L'),to=direction(frames[moves.length],item.edge,'L')
    return {item,moves,frames,from,to}
  }),[all,q])
  const viewer=useRef<HTMLDivElement>(null)
  // On narrow screens, the learner can start a replay from below the cube.
  useEffect(()=>{
    const el=viewer.current
    if(el&&(player.playing||compare)&&el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'})
  },[player.playing,compare])
  const [origin,setOrigin]=useState<PairOrigin>(()=>{
    if(!saved.attempt)return {step:0,alternative:false}
    const {history,...origin}=saved.attempt
    return origin
  })
  const rule=origin.rule??'free'
  const [pendingRule,setPendingRule]=useState<PairRule>()
  const [restored]=useState(()=>saved.attempt?{
    start:(origin.alternative?paths.other!:paths.main).frames[origin.step],
    history:saved.attempt.history
  }:undefined)
  const trial=usePractice(frames[0],review||saved.practice,restored)
  const [drag,setDrag]=useState(false)
  const defaultCamera=(other:boolean)=>other&&l.otherCamera?l.otherCamera:l.camera??home
  const [camera,setCamera]=useState<Camera>(defaultCamera(alternative))
  const [answer,setAnswer]=useState(saved.answer)
  const [hint,setHint]=useState(saved.hint)
  const [aids,setAids]=useState<Aids>(()=>defaultAids(l,answer,hint))
  const asking=!!q && answer<0
  const [checked,setChecked]=useState(false)
  const mode=trial.active
  const [seen,setSeen]=useState(!!saved.seen||answer>=0||!!origin.step||!!saved.step||
    (!q&&!mode)||(!!q&&hint>0&&hint===q.hints.length))
  const [helped,setHelped]=useState(!!saved.helped||hint>0)
  const [passed,setPassed]=useState(!!saved.passed||!!origin.recorded)
  const busy=!!trial.attempt?.pending
  const scene=at(frames,moves,player.time)
  const step=Math.round(player.time),setupStep=Math.round(setup.time)
  const cursor=frames[step]
  const history=trial.attempt?.history
  useEffect(()=>{
    save(l.id,{version:pairVersion,step,alternative,answer,hint,compare,physical,setupStep,
      seen,helped,passed,practice:mode,attempt:history?{...origin,history}:undefined})
  },[l.id,step,alternative,answer,hint,compare,physical,setupStep,mode,origin,history,seen,helped,passed])
  const target=scene.index
  const {ok:reached,reason}=useMemo(()=>assessPair(l,trial.cube,origin,history??[]),[l,trial.cube,origin,history])
  const {D,L,F}=scheme
  const group=all.filter(v=>v.chapter===l.chapter)
  const current=group.indexOf(l)
  const first=(chapter:number)=>all.find(v=>v.chapter===chapter)!.id
  const targets=[l.edge,'LDF',...(l.block?[l.edge==='LF'?'LD':'LF','L']:[])]
  function switchSetup(open:boolean) {
    player.pause()
    setup.pause()
    setPhysical(open)
    window.scrollTo({top:0})
  }
  function demo() {
    if(!q)setSeen(true)
    setPendingRule(undefined)
    trial.setActive(false);setDrag(false)
  }
  function begin(position:PairOrigin) {
    setChecked(false)
    setPendingRule(undefined)
    setOrigin(position)
    trial.begin((position.alternative?paths.other!:paths.main).frames[position.step])
  }
  function takeOver(fresh=false) {
    player.pause()
    setChecked(false)
    if(!fresh && trial.attempt) trial.setActive(true)
    else begin({step,alternative,rule:step===0?rule:'free'})
  }
  function chooseRule(next:PairRule) {
    if(next!==rule && next!=='free' && (origin.step||history?.length||origin.undone)) {
      setPendingRule(next)
      return
    }
    setPendingRule(undefined)
    setChecked(false)
    setOrigin({...origin,rule:next})
  }
  function turn(m:Move) {
    setPendingRule(undefined);setChecked(false);trial.turn(m)
  }
  function undo() {
    setPendingRule(undefined);setChecked(false)
    if(l.other)setOrigin({...origin,undone:true})
    trial.undo()
  }
  function check() {
    setChecked(true)
    if(!reached||origin.recorded)return
    const path=`pair/${l.id}`
    const cards=read('cards.'+path)===true
    const assisted=helped||cards||read('help.'+path)===true
    const level=seen||passed?'review':assisted?'helped':q?.unaided?'alone':'guided'
    record({path,source:'virtual',level,cards})
    setOrigin({...origin,recorded:true})
    setPassed(true)
  }
  function predict(i:number) {
    setSeen(true)
    setAnswer(i)
    setAids(defaultAids(l,i))
    if(moves.length)player.play(false,true)
  }
  function retry() {
    setAnswer(-1);setHint(0);setCompare(false);setAlternative(false)
    player.seek(0);setCamera(l.camera??home)
    setAids(defaultAids(l))
  }
  const switchingPath=useRef(false)
  function switchPath() {
    player.seek(0)
    switchingPath.current=true
    setAlternative(!alternative)
    setCamera(defaultCamera(!alternative))
  }
  useEffect(()=>{
    // Start after usePlayer has received the new path and its length.
    if(switchingPath.current) {
      switchingPath.current=false
      player.play(false,true)
    }
  },[moves])
  function toggleAid(key:keyof Aids) {
    if(!aids[key])setHelped(true)
    setAids(prev=>({...prev,[key]:!prev[key]}))
  }
  function startOne(i:number) {player.setLoop(false);player.one(i)}
  useEffect(()=>{
    function keys(e:KeyboardEvent) {
      if(physical||mode||asking||!moves.length||document.querySelector('dialog[open]')||
        (e.target instanceof HTMLElement && e.target.matches('button,input,select')))return
      if(e.code==='Space'){e.preventDefault();player.playing?player.pause():player.play()}
      if(e.key==='ArrowLeft')player.step(-1)
      if(e.key==='ArrowRight')player.step(1)
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[physical,mode,asking,player,moves])
  const viewProps={camera,onCamera:setCamera,scheme,targets,aids:asking?{...aids,trail:false}:aids}
  const currentStep=steps[target]
  const activeCube=mode?trial.cube:cursor
  const next=all[index+1]
  const nextLabel=!next?'自己拼一次左前小块':next.chapter!==l.chapter?`下一节 · ${chapters[next.chapter]}`:
    q?.nextLabel??`继续 · ${next.name}`
  const showNav=!asking||mode
  const targetText=l.block?'左前小块':`${L}${l.edge==='LD'?D:F}棱 + ${L}${D}${F}角`
  const progress=scene.progress
  const showMotion=!!moves.length&&!asking
  const degrees=scene.move?.endsWith('2')?180:90
  const track=currentStep?.track==='corner'?'LDF':l.edge
  const from=direction(scene.cube,track,'L')
  const to=showMotion?direction(frames[target+1],track,'L'):from
  const liveHint=mode?drag?'沿贴纸拖动转层，拖空白处换视角':'拖动观察，用下方按钮转层':asking?'拖动观察，先别转层':'拖动魔方，换个角度看'

  return <>
    <Header scheme={scheme} change={s=>{
      if(setup.time>0&&(s.D!==D||s.L!==L))setConfirmSetup(true)
      change(s)
    }} pause={physical?setup.pause:player.pause} midSetup={setup.time>0}/>
    <main className="wrap">
      <nav className="chapters" aria-label="本课进度">
        {chapters.map((chapter,i)=><button key={chapter} aria-current={l.chapter===i?'step':undefined}
          onClick={()=>go(first(i))}>
          <span>0{i+1}</span>{chapter}
        </button>)}
      </nav>
      {invalid&&<p className="feedback" role="status">上次记录已失效，已从本题开头重新开始。</p>}
      {physical&&confirmSetup?<section className="panel">
        <h1>{l.name} · 确认实物进度</h1>
        <p>上次屏幕停在第 {setupStep} / {setup.end} 手。起始拿法：{D}底、{L}左、{F}前。请确认手里的魔方也已完成 {l.setup.slice(0,setupStep).join(' ')}。如果换过持方或不确定，请从复原态重新摆题。</p>
        <button className="primary" onClick={()=>setConfirmSetup(false)}>我已跟到这里</button>
        <button className="secondary" onClick={()=>{setup.seek(0);setConfirmSetup(false)}}>从复原态重新摆题</button>
        <button className="link" onClick={()=>switchSetup(false)}>返回课程</button>
      </section>:physical?<PhysicalSetup lesson={l} scheme={scheme} player={setup}
        onBack={()=>switchSetup(false)}
        onReady={()=>{switchSetup(false);demo();retry()}}/>:<div className="desk">
        <div className="viewer" ref={viewer}>
          <div className="stage">
            <div className="stage-top row">
              <div className="segment modes">
                <button aria-pressed={!mode} onClick={demo}><Play/>演示</button>
                <button aria-pressed={mode} onClick={()=>takeOver()}><Hand/>自己试</button>
              </div>
              {!mode&&showMotion&&<output className="angle">{scene.move} · {Math.round(progress*degrees)}° / {degrees}°</output>}
              <button className="reset" aria-label="复位视角" onClick={()=>setCamera(defaultCamera(alternative))}><RotateCcw/><span>复位视角</span></button>
            </div>
            <div className={'models'+(compare&&!mode?' compare':'')}>
              {compare&&!mode?comparisons?.map(({item,frames,moves,from,to})=>{
                const frame=at(frames,moves,player.time)
                return <div className="duo" key={item.id}>
                  <span>{item.name} · {L}贴{from} → {to}</span>
                  <CubeView {...viewProps} cube={frame.cube} move={frame.move} progress={frame.progress} small/>
                </div>
              }):mode?
                <CubeView {...viewProps} cube={trial.cube} move={trial.attempt?.pending} progress={trial.fraction}
                  onTurn={drag&&!busy?turn:undefined}/>:
                <CubeView {...viewProps} cube={scene.cube} move={asking?undefined:scene.move} progress={scene.progress}/>}
            </div>
            <div className="view-row row">
              {showMotion&&!mode&&!compare&&aids.labels&&player.time>0?
                <span className="tracking"><Dot color={L}/>{track==='LDF'?'角':'棱'}上{L}贴：{from===to?`仍朝${to}`:`${from} → ${to}`}</span>:
                <span><Orbit/>{liveHint}</span>}
              <div className="views">{([['上方',home],['底面',[-32,-42]],['背面',[-143,25]],['左侧',[-89,0]]] as [string,Camera][]).map(([label,c])=>
                <button key={label} onClick={()=>setCamera(c)} aria-pressed={camera[0]===c[0]&&camera[1]===c[1]}>{label}</button>)}</div>
            </div>
          </div>
          {mode?<Manual history={trial.attempt?.history??[]} busy={busy}
            turn={turn} undo={undo}
            redo={trial.canRedo?()=>{setChecked(false);trial.redo()}:undefined}
            reset={()=>begin({step:origin.step,alternative:origin.alternative,rule})} back={demo}
            drag={drag} toggleDrag={()=>setDrag(!drag)}/>:
            showMotion?<Transport p={player} moves={moves}/>:
            <div className="still"><Eye/>{asking?'先观察目标块，选择后再看验证。':'已配好，零步也成立。'}</div>}
          <div className="tools">
            {aidsList.map(([k,label,Icon])=><button key={k} aria-pressed={aids[k]&&!(asking&&k==='trail')}
              disabled={asking&&k==='trail'} onClick={()=>toggleAid(k)}><Icon/>{label}</button>)}
          </div>
        </div>

        <section className="panel">
          <div className="row kicker">
            <span><BookOpen/>左桥 · 角棱配对</span>
            <span>{mode?rule==='free'?'自由练习':pairRules[rule]:`0${l.chapter+1} / 0${chapters.length}`}</span>
          </div>
          {(group.length>1||l.physicalSetup)&&<div className="scene-options">
            {group.length>1&&<div className="tabs">{group.map((s,i)=><button key={s.id} aria-pressed={i===current}
              onClick={()=>go(s.id)}>{s.name}</button>)}</div>}
            {l.physicalSetup&&<button className="physical-entry" aria-label="拿实物跟练"
              disabled={busy} onClick={()=>switchSetup(true)}>
              <Box/>{setup.time>0?'继续实物跟练':'拿实物跟练'}
            </button>}
          </div>}
          <h1>{mode&&!l.practiceFirst?'自己试一试':l.title}</h1>
          <p className="intro">{mode&&!l.practiceFirst?
            `目标：${targetText}。${l.block?'检查左中心周围的四格，前色朝前、底色朝下。':'两种共享色分别同向就算配好，不要求入槽。'}`:l.intro}</p>
          {(mode||asking)&&(seen||passed)&&<p className="recap">{seen?'已看过解法':'已通过本题'}，再练记为复练。</p>}
          {mode?<div className="trial">
            {l.other&&<>
              <div className="tabs" role="group" aria-label="配对限制">
                {(Object.keys(pairRules) as PairRule[]).map(k=><button key={k} aria-pressed={rule===k}
                  disabled={busy} onClick={()=>chooseRule(k)}>{pairRules[k]}</button>)}
              </div>
              {pendingRule?<div className="feedback" role="status">
                「{pairRules[pendingRule]}」须从题面起点重新开始。重新开始将放弃本次尝试。
                <div>
                  <button onClick={()=>begin({step:0,alternative:false,rule:pendingRule})}>从题面重新开始</button>
                  <button onClick={()=>setPendingRule(undefined)}>保留本次尝试</button>
                </div>
              </div>:<p>{rule==='free'?'不限手数，不限制哪一块移动。':
                `保持${rule==='corner'?`${L}${D}${F}角`:`${L}${F}棱`}不动，只转一手（半转也算一手）。`}</p>}
            </>}
            <div className="observation">
              <b>观察这两块</b>
              {[l.edge,'LDF'].map((id,i)=><div className="row" key={id}>
                <span>{i?'角块':'棱块'}</span>
                {(['L',l.edge==='LD'?'D':'F'] as const).map(f=><span key={f}>
                  <Dot color={scheme[f]}/>{scheme[f]}朝{direction(activeCube,id,f)}
                </span>)}
              </div>)}
            </div>
            {!busy && !pendingRule && (checked||reached||reason)&&<p role="status" className={'feedback'+(reached?' ok':'')}>
              {reason??(reached?(l.block?'左前小块完成。':`配对成功！两张${L}贴同向，另一组共享色也对齐了。`):
                paired(activeCube,l.edge)?'已经配成一对，还要和另一枚棱、左中心组成小块。':
                `再对照两块的${L}贴和${l.edge==='LD'?D:F}贴。同一面上的两张贴纸应该同色。`)}
              {reached&&rule!=='free'&&`${pairRules[rule]}通过。`}
              {reached&&origin.recorded&&'本次尝试已记录。'}
            </p>}
            <button className="secondary" disabled={busy||!!pendingRule} onClick={check}><Check/>检查当前局面</button>
            <button className="secondary" onClick={()=>{
              demo()
              if(q&&asking)predict(q.options.length)
              else player.play(false,true)
            }}><Play/>{q?.referenceLabel??'看参考演示'}</button>
            {trial.attempt?.start!==cursor && <button className="link" onClick={()=>takeOver(true)}>放弃本次尝试，从演示停帧重新开始</button>}
          </div>:<>
            {q && asking && <div className="answers">
              {q.options.map((s,i)=><button key={s} onClick={()=>predict(i)}><span>{'ABCD'[i]}</span>{s}<ChevronRight/></button>)}
              {hint>0&&<p className="feedback">{q.hints[hint-1]}</p>}
              <button className="link" disabled={hint===q.hints.length} onClick={()=>{
                setHelped(true)
                if(hint+1===q.hints.length)setSeen(true)
                setHint(hint+1);setAids(prev=>({...prev,focus:true,labels:true}))
              }}><Lightbulb/>提示 {hint} / {q.hints.length}</button>
              <button className="link" onClick={()=>predict(q.options.length)}>直接看演示</button>
            </div>}
            {q&&!asking&&<div aria-live="polite" className={'feedback '+(answer===q.answer?'ok':'')}>
              <b>{answer===q.options.length?'看验证':answer===q.answer?'判断正确':q.feedback?.[answer]??`你选了「${q.options[answer]}」`}</b>
              <p>{q.explain}</p>
              <button onClick={retry}><RotateCcw/>再答一次</button>
              {q.comparison&&<button onClick={()=>{setCompare(!compare);setCamera(home);player.seek(0)}}><SplitSquareHorizontal/>{compare?'回单题':q.comparison.label}</button>}
              {l.other&&<button onClick={switchPath}>换一种解法</button>}
            </div>}
            {showMotion && <>
              <div className="steps-title row"><span>动作拆解</span><small>点选单独播放</small></div>
              <div className="steps">{steps.map((s,i)=>
                <button key={i} className={i===target?'current':''} onClick={()=>startOne(i)}>
                  <strong>{s.move}</strong>
                  <span>{s.title}</span>
                  {i===target?<Play fill="currentColor"/>:i<target?<Check/>:<ChevronRight/>}
                </button>)}</div>
              <div className="note"><Lightbulb/><p>{compare?q?.comparison?.note:currentStep.why}</p></div>
            </>}
            {!next&&!asking&&<p className="recap">回到完整示范，试着自己拼出小块：先找搭档，检查两种共享色是否各自同向，再把配好的一对一起送回去。</p>}
            {trial.attempt&&<button className="link" onClick={()=>takeOver(true)}>从演示当前整步重新接管</button>}
            {!asking&&!compare&&<Checkpoint scheme={scheme} storageKey={'pair.'+l.id} pause={()=>player.seek(step)}
              setup={[...l.setup,...moves.slice(0,step)]} label={`第 ${step} 手后另试`}
              evaluate={c=>{const {ok}=assessPair(l,c,{step:0,alternative:false},[])
                return {ok,message:ok?'本节目标已达到。':l.block?'还要检查左前小块。':'两种共享色还没有各自同向。'}}}/>}
          </>}
          {showNav && <div className="nav-actions">
            {index>0&&<button aria-label="上一节" className="prev" onClick={()=>go(all[index-1].id)}><ArrowLeft/></button>}
            <button className="primary" onClick={()=>go(next?.id??all[0].id,!next)}>{nextLabel}<ArrowRight/></button>
          </div>}
          <a className="text-link" href="#fb">从小块接到完整左桥 →</a>
        </section>
      </div>}
      <div className="foot"><MousePointer2/>点击右上角设置持方，所有颜色会跟着你习惯的拿法变化。</div>
    </main>
  </>
}
