import {HoldFigure,OverviewFigure,PieceFigure,TurnFigure,pieceCamera} from './FirstFigures'
import {GoalCheck} from './GoalCheck'
import {landmarks} from './checkpoints'
import {FollowSection} from './StepIllustration'
import {BridgeGuide,BridgeChange} from './BridgeDiagram'
import {bridgeStage} from './bridgeStudy'
import {EdgeGuide} from './EdgeGuide'
import {EdgeChange} from './EdgeDiagram'
import {isEdge} from './edgeStudy'
import {CornerGuide} from './CornerGuide'
import {ViewBar,ResetView,Transport} from './CubeControls'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Box, Check, Play } from 'lucide-react'
import { CubeView, type Camera } from './CubeView'
import { Header } from './controls'
import { useQuickDrawer } from './QuickDrawer'
import { PhysicalSetup } from './PhysicalSetup'
import { apply, at, solved, timeline, type Face, type Scheme } from './cube'
import { describeMove, inverseMove } from './setup'
import { usePlayer } from './player'
import { read, write } from './progress'
import { chapters, finished, lessonNames, lessonUrl, pathway, type LessonId } from './learning'
import { beginnerCourse,solveSteps } from './beginner.ts'
import type { Settings } from './Library'
import { Rescue, Solo } from './Rescue'
import './beginner.css'

type DemoId=Exclude<LessonId,'solo'>
type Stop={step:number;setup:number;placing:boolean;hold:string}

function PiecePicker({scheme,piece,pick}:{scheme:Scheme;piece:string;pick:(id:string)=>void}){
  return <div className="pick-piece">
    <div className="segment">{['L','LD','LDF'].map((target,i)=>
      <button key={target} aria-pressed={piece.length===i+1} onClick={()=>pick(target)}>
        {['中心','棱','角'][i]}
      </button>)}</div>
    <p aria-live="polite">{Array.from(piece,f=>scheme[f as Face]).join('、')} · {piece.length} 张贴纸，
      这是一{['','个中心块','枚棱块','枚角块'][piece.length]}。</p>
  </div>
}

export function Beginner({id,...settings}:Settings&{id:LessonId}){
  return id==='solo'?<Solo {...settings}/>:<Demo id={id} {...settings}/>
}

function Demo({id,scheme,change}:Settings&{id:DemoId}){
  const drawer=useQuickDrawer()
  const course=useMemo(()=>beginnerCourse(scheme),[scheme])
  const lesson=useMemo(()=>course.get(id),[course,id])
  const {moves,setup,beats}=lesson
  const bridge=bridgeStage(id)
  const key='learn.v1.'+id
  const hold=scheme.D+scheme.L
  const [saved]=useState(()=>read<Stop>(key))
  const map=id==='map',follow=id==='follow',picker=id==='pieces'
  const position=pathway.indexOf(id)
  const prev=pathway[position-1],next=pathway[position+1]
  const chapter=chapters.findIndex(c=>c.lessons.includes(id))
  const [piece,setPiece]=useState('LDF')
  const [face,setFace]=useState<Face>('L')
  const [camera,setCamera]=useState<Camera>(lesson.angle)
  const [placing,setPlacing]=useState(!!setup.length&&saved?.placing===true)
  const [done,setDone]=useState(()=>finished(id))
  const [warn,setWarn]=useState(!!saved&&saved.hold!==hold)
  const [allColors,setAllColors]=useState(false)
  const p=usePlayer(moves,follow?720:0,Number.isInteger(saved?.step)?saved!.step:0)
  const prep=usePlayer(setup,1100,Number.isInteger(saved?.setup)?saved!.setup:0)
  const viewer=useRef<HTMLDivElement>(null)
  const frames=useMemo(()=>timeline(apply(solved,setup),moves),[moves,setup])
  const scene=at(frames,moves,p.time)
  const step=Math.floor(p.time),setupStep=Math.floor(prep.time)
  const [verify,setVerify]=useState(()=>!!saved&&!map&&!!(saved.step||saved.setup||saved.placing))
  let boundary=0
  const sections=beats.map(b=>{
    const from=boundary
    boundary+=b.moves.length
    return {...b,from,to:boundary}
  })
  const active=Math.max(0,sections.findIndex(b=>p.time<=b.to))
  const segment=sections[active]
  const nextBeat=sections.find(b=>p.time<b.to)??sections[0]
  const following=follow?solveSteps[active]:undefined
  const check=map?landmarks[active]:following??solveSteps.find(s=>s===id)
  const target=map?course.overview[active]:following?course.get(following):lesson
  const targets=picker?[piece]:target.targets
  const move=moves[step]
  const complete=p.time===p.end
  const hasSetup=!!setup.length&&!map
  const setupData=useMemo(()=>({name:lessonNames[id],setup,targets:lesson.targets}),[id,lesson,setup])
  useEffect(()=>{
    if(moves.length)write(key,{step,setup:setupStep,placing,hold})
  },[step,setupStep,placing,hold,key,moves.length])
  function switchSetup(value:boolean){
    prep.pause();p.pause();setPlacing(value);window.scrollTo({top:0})
  }
  function show(i:number,preview=false){
    const b=sections[i]
    if(viewer.current&&viewer.current.getBoundingClientRect().top<0)viewer.current.scrollIntoView?.({block:'start'})
    if(map)setCamera(course.overview[i].angle)
    if(preview)p.seek(b.to)
    else p.playTo(b.to,b.from)
  }
  function play(){
    if(p.playing){p.pause();return}
    if(map||follow){
      if(map)setCamera(course.overview[sections.indexOf(nextBeat)].angle)
      p.playTo(nextBeat.to,complete?0:p.time)
    }else p.play()
  }
  const header=<Header title={lessonNames[id]} scheme={scheme} change={s=>{
    if(s.L!==scheme.L||s.D!==scheme.D){
      const inProgress=hasSetup&&(placing||step>0||setupStep>0)
      setWarn(inProgress);setVerify(inProgress)
    }
    change(s)
  }} pause={placing?prep.pause:p.pause} midSetup={setupStep>0}/>
  return <>{header}<main className="wrap beginner" data-lesson={id}>
    {verify?<section className="panel">
      <h1>先核对手里的魔方</h1>
      <p>上次停在{placing?'摆题':'演示'}第 {placing?setupStep:step} 手。{warn?'持方已变，实物不能只换个拿法。':'只看动画可以直接继续；跟转实物请先对照画面。'}</p>
      <button className="primary" onClick={()=>setVerify(false)}>继续查看停点</button>
      <button className="secondary" onClick={()=>{prep.seek(0);p.seek(0);setVerify(false);switchSetup(hasSetup)}}>
        {hasSetup?'从复原态重新摆题':'从头演示'}</button>
    </section>:placing?<PhysicalSetup lesson={setupData} scheme={scheme} player={prep}
      onBack={()=>switchSetup(false)} onReady={()=>{p.seek(0);setWarn(false);switchSetup(false)}}/>:<>
      <div className="lesson-heading">
        <small>新手入门　/　第 {chapter} 章 · {chapters[chapter].title}</small>
        <h1>{lessonNames[id]}</h1>
        <p>{lesson.goal}</p>
      </div>
      {warn&&<p className="feedback" role="status">持方已变。已跟转的实物需重新摆题，或按实际位置查解。</p>}
      <div className="desk">
        <div className="viewer" ref={viewer}>
          <div className="stage">
            <div className="stage-top row">
              <span>{scheme.D}底 · {scheme.L}左 · {scheme.F}前</span>
              <ResetView reset={()=>setCamera(target.angle)}/>
            </div>
            <div className="models">
              <CubeView {...scene} scheme={scheme} camera={camera} onCamera={setCamera}
                onPick={picker?(id,f)=>{setPiece(id);setFace(f)}:undefined} targets={targets}
                aids={{focus:!allColors&&!(complete&&(id==='ep'||follow)),trail:!map&&!follow,labels:false,xray:false}}/>
            </div>
            <ViewBar camera={camera} setCamera={setCamera}>
              <span>拖动换视角</span>
              {!!targets.length&&!picker&&!(complete&&id==='ep')&&<button className="link" onClick={()=>setAllColors(!allColors)}>{allColors?'突出目标':'显示原色'}</button>}
            </ViewBar>
          </div>
          {picker?<PiecePicker scheme={scheme} piece={piece} pick={p=>{setPiece(p);setFace('L');setCamera(lesson.angle)}}/>:
            moves.length>0?<div className="first-player" data-step={step}>
              <Transport p={p} moves={moves} showMoves playSegment={map||follow?play:undefined}>
                {map?segment.title:move?<>{Number.isInteger(p.time)?'接着做':'正在转'} <b>{move}</b> · {describeMove(move)}</>:'示例完成，核对右侧或下方的检查点。'}
                {follow&&<p className="follow-status">{segment.title} · {p.time===segment.to?segment.why:'这段结束时会自动停下。'}</p>}
              </Transport>
            </div>:<p className="still">对照中心的颜色，转动整颗实物找到相同的拿法。</p>}
        </div>
        <section className="panel first-notes">
          {picker&&<PieceFigure scheme={scheme} face={face} piece={piece} pick={id=>{setPiece(id);setCamera(pieceCamera(id))}}/>}
          {id==='hold'&&<HoldFigure scheme={scheme}/>}
          {id==='turn'&&<TurnFigure key={active} scheme={scheme} frames={frames} moves={moves} active={active} play={i=>show(i)}/>}
          {map&&<OverviewFigure scheme={scheme} frames={frames} active={p.time?active:-1} show={i=>show(i,true)}
            steps={course.overview.map((part,i)=>({...part,to:sections[i].to}))}/>}
          {following&&<>
            <Rescue key={hold+following} scheme={scheme} id={following} pause={p.pause}/>
            <FollowSection scheme={scheme} id={following} before={frames[segment.from]} after={frames[segment.to]}
              goal={course.get(following).goal} why={course.get(following).why}/>
          </>}
          {(id==='orient'||id==='permute')&&<CornerGuide scheme={scheme} section={id}
            initial={id==='orient'?'S':'J'}/>}
          {hasSetup&&(bridge||isEdge(id))&&<Rescue key={hold} scheme={scheme} id={id} pause={p.pause}/>}
          {bridge&&<BridgeGuide scheme={scheme} stage={bridge} insert={id==='insert'} lesson={frames[0]}/>}
          {isEdge(id)&&<EdgeGuide scheme={scheme} stage={id} section="learn" lesson={frames[0]} expanded/>}
          <p>{lesson.why}</p>
          {hasSetup&&<button className="secondary" onClick={()=>switchSetup(true)}><Box/>从复原态摆成这个示例</button>}
          {hasSetup&&!follow&&!bridge&&!isEdge(id)&&<Rescue key={hold} scheme={scheme} id={id} pause={p.pause}/>}
          {segment&&<>
            <div className="beat-list">
              {sections.map((b,i)=><button key={b.from} aria-current={i===active?'step':undefined}
                onClick={()=>show(i,map)}>
                {i+1}. {b.title}{map?<span>看目标</span>:follow?<Play/>:<code>{b.moves.join(' ')}</code>}
              </button>)}
            </div>
            <div className="beat-why">
              <b>{follow?'做完这段再检查':segment.title}</b>
              <p>{segment.why}</p>
              {bridge&&<BridgeChange stage={bridge} scheme={scheme} before={frames[segment.from]} after={frames[segment.to]}/>}
              {isEdge(id)&&<EdgeChange stage={id} s={scheme} before={frames[segment.from]} after={frames[segment.to]}/>}
              {map&&<button className="link" onClick={()=>show(active)}>慢放这一段 <Play/></button>}
            </div>
          </>}
          {!map&&!!moves.length&&<details>
            <summary onClick={p.pause}>转错了或忘了字母方向？</summary>
            <p>多做了一手就按相反方向退回，半圈（2）再转一次半圈。点「退一手」只影响屏幕动画，不会替你转手里的魔方。</p>
            {step>0&&<p>要撤回示例的第 {step} 手 <b>{moves[step-1]}</b>，手里做 <b>{inverseMove(moves[step-1])}</b>：{describeMove(inverseMove(moves[step-1]))}。</p>}
            <p><button type="button" className="link" onClick={()=>{p.pause();drawer.open(id==='orient'||id==='permute'?'cmll':isEdge(id)?'lse':'notation')}}>
              打开就地速查抽屉（不离开本课）→
            </button></p>
          </details>}
          {check&&<GoalCheck scheme={scheme} id={check}/>}
          <div className="self-check">
            <b>停下来，自己核对</b><p>{lesson.check}</p>
            <button aria-pressed={done} onClick={()=>{write('done.'+id,!done);setDone(!done)}}>
              <Check/>{done?'已自检 · 撤销':'我已核对，标记完成'}
            </button>
          </div>
          {lesson.more&&<details><summary>想再深入一点？</summary>
            <a href={lesson.more[1]}>{lesson.more[0]} →</a></details>}
          <div className="nav-actions">
            {prev&&<a className="prev" aria-label="上一节" href={lessonUrl(prev)}><ArrowLeft/></a>}
            <a className="primary next-unit" href={lessonUrl(next)}>下一节 · {lessonNames[next]}<ArrowRight/></a>
          </div>
        </section>
      </div>
    </>}
  </main></>
}
