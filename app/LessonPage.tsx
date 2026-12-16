import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Box, Check, Eye, Focus, Hand, Lightbulb, Play, RotateCcw, Scan } from 'lucide-react'
import { at, timeline } from './cube'
import { CubeView, home, type Camera } from './CubeView'
import { Header, Manual, Transport } from './controls'
import { PhysicalSetup } from './PhysicalSetup'
import { describeMove, inverseMove } from './setup'
import { routeOf, startOf, type Unit } from './course'
import { order, titles } from './catalog'
import { Chapters, type Settings } from './Library'
import { classify, levels, loadProgress, pathOf, read, record, write, type UnitProgress } from './progress'
import { usePlayer } from './player'
import { usePractice } from './practice'

const cameras:[string,Camera][]=[['左前',home],['右前',[36,24]],['俯视',[0,82]],['底面',[-30,-50]],['背面',[147,25]]]
type Props=Settings&{unit:Unit;group:Unit[];navigate:(href:string)=>void;fresh:()=>void}

export function LessonPage({unit:u,scheme,change,group,navigate,fresh}:Props) {
  const path=pathOf(u),challenge=u.topic==='challenge',card=u.topic==='cards'
  const [{value:saved,invalid}]=useState(()=>loadProgress(u))
  const [state,setState]=useState(saved)
  const patch=(update:Partial<UnitProgress>)=>setState(prev=>({...prev,...update}))
  const {mode,settingUp,answer,strict,hint,shown,submitted}=state
  const [confirm,setConfirm]=useState(saved.settingUp||saved.mode==='real')
  const [checked,setChecked]=useState(false)
  const [drag,setDrag]=useState(false)
  const [focus,setFocus]=useState(!u.blind)
  const [xray,setXray]=useState(false)
  const [labels,setLabels]=useState(!u.blind)
  const [markEO,setMarkEO]=useState(true)
  const [camera,setCamera]=useState<Camera>(u.camera??home)
  const [verdict,setVerdict]=useState('')
  const viewer=useRef<HTMLDivElement>(null)
  const start=useMemo(()=>startOf(u),[u])
  const moves=useMemo(()=>routeOf(u),[u])
  const frames=useMemo(()=>timeline(start,moves),[start,moves])
  const player=usePlayer(moves,0,saved.step)
  const setup=usePlayer(u.setup,1100,saved.setupStep)
  const trial=usePractice(start,true,{start,history:saved.history})
  const history=trial.attempt!.history
  const busy=!!trial.attempt?.pending
  const manual=mode==='manual',real=mode==='real'
  const question=u.question
  const asking=question&&answer<0&&!shown
  const hidden=!!asking||!!u.blind&&!shown
  const demo=!manual&&!real&&!hidden&&moves.length>0
  const scene=at(frames,moves,player.time)
  const step=Math.round(player.time),setupStep=Math.round(setup.time)
  const visible=manual?trial.cube:demo?scene.cube:start
  const stable=manual?trial.cube:demo?frames[step]:start
  function evaluate() {
    if(strict&&state.undone)return {ok:false,message:'这次尝试用过撤销。全程保护需要从题面点「重试」重新验证，或取消限制只检查终点。'}
    return u.assess(trial.cube,history,strict)
  }
  const assessment=manual&&!busy&&checked?evaluate():null
  const reference=demo&&step===moves.length&&player.time===step?u.assess(stable,moves,strict):null
  const eo=u.topic==='eo'&&!hidden&&!real&&!!u.targets.length
  const hasCard=read('cards.'+path)===true
  const hasHelp=read('help.'+path)===true
  const index=group.indexOf(u)
  const next=group[index+1]
  const nextTopic=order[order.indexOf(u.topic)+1]
  const nextUrl=next?'#'+pathOf(next):card?'#cards':u.topic==='basics'?'#pair/intro':'#'+nextTopic
  const topicName=titles[u.topic]
  const beats=useMemo(()=>{
    let to=0
    return u.beats.map(b=>{
      const from=to
      to+=b.moves.length
      return {...b,from,to}
    })
  },[u])
  const current=beats.find(b=>scene.index>=b.from&&scene.index<b.to)
  const setupData=useMemo(()=>({name:topicName,setup:u.setup,targets:u.blind?[]:u.targets}),[u,topicName])

  useEffect(()=>{
    write('unit.'+path,{...state,history,step,setupStep})
  },[state,history,step,setupStep,path])
  useEffect(()=>{
    if(player.playing&&viewer.current&&viewer.current.getBoundingClientRect().top<0)
      viewer.current.scrollIntoView?.({block:'start'})
  },[player.playing])
  useEffect(()=>{
    if(!demo||settingUp||confirm)return
    function keys(e:KeyboardEvent) {
      if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||
        (e.target instanceof HTMLElement&&e.target.matches('input,select,button,a,summary')))return
      if(e.code==='Space'){e.preventDefault();player.playing?player.pause():player.play()}
      if(e.key==='ArrowLeft')player.step(-1)
      if(e.key==='ArrowRight')player.step(1)
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[demo,settingUp,confirm,player])

  function switchMode(to:UnitProgress['mode']) {
    player.pause()
    setDrag(false)
    setChecked(false)
    patch({mode:to})
  }
  function openSetup(open:boolean) {
    player.pause();setup.pause()
    patch({settingUp:open})
    window.scrollTo({top:0})
  }
  function reset() {
    player.seek(0)
    trial.begin(start)
    setChecked(false)
    setVerdict('')
    setCamera(u.camera??home)
    setFocus(!u.blind);setLabels(!u.blind);setXray(false)
    patch({submitted:false,seen:submitted||shown||state.seen||hint>0||state.assisted,
      shown:false,answer:-1,hint:0,assisted:false,undone:false})
  }
  function reveal() {
    patch({shown:true,mode:'observe'})
    player.play(false,true)
    setFocus(true);setLabels(true)
  }
  function submit() {
    if(submitted||busy)return
    if(manual) {
      setChecked(true)
      if(!evaluate().ok) {
        patch({assisted:true})
        return
      }
    }
    const reversed=challenge&&manual&&history.length===u.setup.length&&
      history.every((m,i)=>m===inverseMove(u.setup[u.setup.length-1-i]))
    const level=reversed?'review':classify({...state,assisted:state.assisted||hasHelp},!!u.blind,hasCard)
    const source=real?'physical':'virtual'
    record({path,level,source,strict,cards:hasCard})
    setVerdict(`${levels[level]} · ${real?'实物自评':'网页验证'}${hasCard?' · 查过公式卡':''}${reversed?' · 正好倒转了打乱，请换一局再试':''}`)
    patch({submitted:true})
  }
  const header=<Header title={topicName} scheme={scheme} change={s=>{
    if((real||settingUp)&&(scheme.L!==s.L||scheme.D!==s.D))setConfirm(true)
    change(s)
  }} pause={settingUp?setup.pause:player.pause} midSetup={setupStep>0}/>
  if(confirm)return <>{header}<main className="wrap resume-real panel">
    <h1>{u.title} · 确认实物</h1>
    <p>起始拿法：{scheme.D}底、{scheme.L}左、{scheme.F}前。上次摆题停在第 {setupStep} / {setup.end} 手。请确认手里和网页一致，换过拿法则需还原重摆。</p>
    <button className="primary" onClick={()=>setConfirm(false)}>实物已跟上，继续</button>
    <button className="secondary" onClick={()=>{setup.seek(0);openSetup(true);setConfirm(false)}}>从复原态重新摆题</button>
    <button className="link" onClick={()=>{patch({mode:'manual',settingUp:false});setConfirm(false)}}>回到虚拟练习</button>
  </main></>
  if(settingUp)return <>{header}<main className="wrap unit-setup">
    <PhysicalSetup lesson={setupData} scheme={scheme} player={setup} onBack={()=>openSetup(false)}
      onReady={()=>{openSetup(false);switchMode('real')}}/>
  </main></>
  return <>{header}<main className="wrap lesson" data-unit={path}>
    {card?<a className="text-link" href="#cards">← 公式目录与朝向查卡</a>:<Chapters current={u.topic}/>}
    {invalid&&<p className="feedback" role="status">本题已更新，旧进度无法续接，从题面重新开始。</p>}
    <div className="unit-head row">
      <b>{topicName} · {challenge?'第 '+u.id+' 局':`${index+1} / ${group.length}`}</b>
      {challenge?<button className="secondary" onClick={fresh}>换一个打乱</button>:
        <select aria-label="选择本章小节" value={path} onChange={e=>navigate('#'+e.target.value)}>
          {group.map((s,i)=><option key={s.id} value={pathOf(s)}>{i+1}. {s.title}{s.blind?' · 无辅助':''}</option>)}
        </select>}
    </div>
    <div className="desk">
      <div className="viewer" ref={viewer}>
        <div className="stage">
          <div className="stage-top row">
            <div className="segment modes">
              <button onClick={()=>switchMode('observe')} aria-pressed={!manual&&!real}><Eye/>{hidden?'观察':'演示'}</button>
              <button onClick={()=>switchMode('manual')} aria-pressed={manual}><Hand/>自己试</button>
              <button onClick={()=>openSetup(true)} disabled={busy} aria-pressed={real} aria-label="拿实物跟练"><Box/>摆实物</button>
            </div>
            <button className="reset" aria-label="复位视角" onClick={()=>setCamera(u.camera??home)}><RotateCcw/><span>复位视角</span></button>
          </div>
          <div className="models">
            <CubeView scheme={scheme} cube={visible} camera={camera} onCamera={setCamera} callouts={false}
              targets={u.targets} aids={{focus,labels,xray,trail:demo,eo:eo&&markEO&&!busy&&Number.isInteger(demo?player.time:0)}}
              move={manual?trial.attempt?.pending:demo?scene.move:undefined}
              progress={manual?trial.fraction:demo?scene.progress:0}
              onTurn={manual&&drag&&!busy?m=>{setChecked(false);trial.turn(m)}:undefined}/>
          </div>
          <div className="view-row row">
            <span>{real?'屏幕保留题面':manual&&drag?'拖贴纸转层':'拖动只换视角'}</span>
            <div className="views">{cameras.map(([label,cam])=><button key={label} onClick={()=>setCamera(cam)}
              aria-pressed={camera[0]===cam[0]&&camera[1]===cam[1]}>{label}</button>)}</div>
          </div>
        </div>
        {manual?<Manual extended busy={busy} history={history} drag={drag} toggleDrag={()=>setDrag(!drag)}
          turn={m=>{setChecked(false);trial.turn(m)}} undo={()=>{setChecked(false);patch({undone:true});trial.undo()}}
          reset={reset} back={()=>switchMode('observe')} backLabel="回观察"/>:
          demo?<><div className="move-caption"><b>{scene.move}</b>{describeMove(scene.move!)}</div><Transport p={player} moves={moves}/></>:
          <div className="still">{real?'用手里的魔方操作，最后自行核对。':asking?
            <button className="link" onClick={reveal}><Play/>先看一遍完整示范</button>:'先在题面找出目标块。'}</div>}
        {!!u.targets.length&&<div className="tools">
          <button aria-pressed={focus} onClick={()=>setFocus(!focus)}><Focus/>聚焦</button>
          <button aria-pressed={xray} onClick={()=>setXray(!xray)}><Scan/>透视</button>
          <button aria-pressed={labels} onClick={()=>setLabels(!labels)}>贴纸字</button>
          {eo&&<button aria-pressed={markEO} onClick={()=>setMarkEO(!markEO)}>好坏棱</button>}
        </div>}
        {u.observe&&!hidden&&!busy&&!real&&Number.isInteger(demo?player.time:0)&&<p className="readout">
          {u.observe(stable)}{eo&&markEO&&<small>✓ 好棱　× 坏棱　虚线为中层棱位</small>}
        </p>}
      </div>
      <section className="panel">
        <div className="eyebrow">{real?'实物自评':manual?'虚拟练习':card?'公式拆解':u.blind?'无辅助练习':'原理课'}</div>
        <h1>{u.title}</h1><p>{u.intro}</p>
        {challenge&&<details className="scramble"><summary>查看本局摆题手顺</summary><code>{u.setup.join(' ')}</code>
          <p>这串动作只用来摆题。如果还记得怎样倒着转回去，请换一局，用桥式重新判断。</p></details>}
        {u.strictLabel&&<label className="strict-rule"><input type="checkbox" checked={strict}
          onChange={()=>patch({strict:!strict})}/>{u.strictLabel}</label>}
        {question&&!manual&&<div className="answers">
          <b>{question.prompt}</b>
          {asking?question.options.map((option,i)=><button key={i} onClick={()=>patch({answer:i,shown:true})}>
            <span>{'ABCDE'[i]}</span>{option}
          </button>):<div className={'feedback '+(question.answers.includes(answer)?'ok':'')}>
            <b>{answer<0?'对照思路':question.answers.includes(answer)?'判断正确':`你选了「${question.options[answer]}」`}</b>
            <p>{question.explain}</p>
            <button onClick={()=>{player.seek(0);patch({answer:-1,shown:false,seen:true})}}>再判断一次</button>
          </div>}
        </div>}
        {demo&&<>
          <div className="steps-title row"><span>分组看手顺</span><small>点一组单独播放</small></div>
          <div className="beats">{beats.map(b=><button key={b.from} aria-current={current===b?'step':undefined}
            onClick={()=>player.playTo(b.to,b.from)}>
            <b>{b.title}</b><code>{b.moves.join(' ')}</code><Play/>
          </button>)}</div>
          {current&&<div className="note"><Lightbulb/><p>{current.why}</p></div>}
          {reference&&<p className={'feedback '+(reference.ok?'ok':'')}>{reference.message}</p>}
          <p className="check-copy">自检 · {u.check}</p>
          <details className="scramble"><summary>再想一想 · 判断要点</summary>
            {u.hints.map((text,i)=><p key={i}>{text}</p>)}
          </details>
          <button className="secondary" onClick={()=>switchMode('manual')}><Hand/>{history.length?'继续我的尝试':'从题面自己做'}</button>
        </>}
        {!real&&setup.time===setup.end&&<button className="link" onClick={()=>switchMode('real')}><Box/>回到实物自检</button>}
        {(real||manual)&&<>
          {real&&<p className="check-copy">实物自检 · {u.check}{strict?' 回想每一手是否都保住了左桥。':''}
            {challenge&&' 如果只是倒着拧回打乱，请直接换一局，不提交独立成绩。'}</p>}
          {assessment&&<p className={'feedback '+(assessment.ok?'ok':'')} role="status">{assessment.message}</p>}
          {submitted?<div className="feedback ok" role="status">
            <b>上次提交 · {verdict||'已记录'}</b><button onClick={reset}>再练一次</button>
          </div>:<button className="primary submit-unit" disabled={busy} onClick={submit}><Check/>
            {real?'我已核对实物，记录完成':'检查当前局面'}</button>}
          {manual&&submitted&&<button className="link" onClick={()=>setChecked(true)}>重新核对当前局面</button>}
        </>}
        {(hidden||manual||real)&&<>
          {hint>0&&<p className="feedback">{u.hints[hint-1]}</p>}
          <div className="hint-row">
            <button className="link" disabled={hint===u.hints.length} onClick={()=>patch({hint:hint+1})}>
              <Lightbulb/>提示 {hint}/{u.hints.length}</button>
            {!!moves.length&&<button className="link" onClick={reveal}><Play/>看参考演示</button>}
          </div>
          {u.blind&&<small className="muted">查看提示、查卡或补课会单独记录；已做过的题记作复练。</small>}
        </>}
        <div className="related">
          {u.related?.map(r=><a key={r.href} href={r.href}>{r.label}</a>)}
          {challenge&&<a href="#cards">查入门公式</a>}
        </div>
        {!challenge&&<a className="primary next-unit" href={nextUrl}>
          {next?`下一节 · ${next.title}`:card?'返回公式卡':u.topic==='basics'?'下一章 · 角棱配对':`下一章 · ${titles[nextTopic]}`}<ArrowRight/>
        </a>}
      </section>
    </div>
  </main></>
}
