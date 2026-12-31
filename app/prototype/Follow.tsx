import {GoalCheck} from '../GoalCheck'
import {Locate,BridgeChange} from '../BridgeDiagram'
import {CornerGuide} from '../CornerGuide'
import {shapeOf} from '../cornerStudy'
import {ViewBar,ResetView,Transport} from '../CubeControls'
import {useEffect,useMemo,useState,type ReactNode} from 'react'
import {ArrowLeft,Check} from 'lucide-react'
import {CubeView,home,type Camera} from '../CubeView'
import {at,find,solved,standard,timeline,type Cube,type Face,type Scheme} from '../cube'
import {usePlayer} from '../player'
import {describeMove} from '../setup'
import {CornerMatch} from '../CornerMatch'
import {bridgesByStep,observation} from '../bridgeLookup'
import {example} from './bridgePlan'
import {EdgeGuide,GoalDiagram} from '../EdgeGuide'
import {EdgeChange} from '../EdgeDiagram'
import {EdgeHelp} from '../EdgeHelp.tsx'
import {isEdge} from '../edgeStudy'
import {route,stages,units,type Flow,type Unit} from './flow'

const plain={focus:false,labels:false,xray:false,trail:false}

export function adaptColors(text:string,s:Scheme){
  if(s===standard)return text
  const map=new Map((Object.keys(standard) as Face[]).map(f=>[standard[f] as string,s[f]]))
  return text.replace(/[白黄蓝绿红橙]/g,color=>map.get(color)!)
}

type Props={
  scheme?:Scheme,
  flow:Flow,full:boolean,go:(flow:Flow,known:boolean)=>void,back:()=>void,reset:()=>void,
  camera:Camera,setCamera:(c:Camera)=>void,paused:boolean,show:boolean,setShow:(v:boolean)=>void,exit?:()=>void
}
export function Follow({scheme=standard,flow,full,go,back,reset,camera,setCamera,paused,show,setShow,exit}:Props){
  const {unit,beats,cursor=0}=flow
  const t=(s?:string)=>s?adaptColors(s,scheme):s
  const b=beats?.[cursor],next=stages[stages.indexOf(unit)+1]
  const [guess,setGuess]=useState('')
  const [help,setHelp]=useState(false)
  const [picks,setPicks]=useState<string[]>([])
  const [msg,setMsg]=useState('')
  const moves=useMemo(()=>b?.moves??[],[b])
  const p=usePlayer(moves,450)
  useEffect(()=>{if(paused)p.pause()},[paused])
  useEffect(()=>{window.scrollTo({top:0})},[])
  const frames=useMemo(()=>timeline(b?.cube??solved,moves),[b,moves])
  const scene=at(frames,moves,p.time)
  const action=moves[Math.floor(p.time)]
  const proceed=(c:Cube)=>go({unit,beats:route(unit,c)},false)
  let model=scene.cube,focus=b?.focus??[],pick:((id:string,f:Face)=>void)|undefined
  let title=t(b?.title),why=t(b?.why),body=t(b?.body),controls:ReactNode
  if(!b&&(unit==='rd'||unit==='rf'||unit==='rb')){
    const ids=bridgesByStep[unit],corner=picks.length===1&&ids.length===2
    const ready=picks.length===ids.length
    const chosen=picks.length?example(unit,picks):undefined
    model=chosen??solved;focus=picks.length?ids.slice(0,picks.length):['L','U','D','R','B','F']
    const col=unit==='rf'?scheme.F:scheme.B
    title=ready?'亮起的块和实物一致吗？':'找'+scheme.R+(unit==='rd'?scheme.D+'棱':col+(corner?scheme.D+'角':'棱'))
    why=unit==='rd'?`保住左桥 (FB)，先找右桥 (SB) 的底棱。保持${scheme.D}底、${scheme.L}左、${scheme.F}前的拿法不变。`:`先找棱块，再找角块。两块都有${scheme.R}${col}两色，角块上还多一个${scheme.D}色。`
    body=ready?'只核对描边亮起的块，其他颜色可以不一样。':`在图上点这${corner?'个角':'条棱'}的${scheme.R}色贴纸所在的位置，可以先拖动换视角。`
    pick=(id,f)=>{
      if(ready)return
      const pos=observation(find(model,id)).split(':')[0]
      const updated=[...picks,pos+':'+f]
      if(!example(unit,updated)){setMsg('请点'+(corner?'三色角':'双色棱')+'，避开已经拼好的位置。');return}
      setPicks(updated);setMsg('')
    }
    controls=<>
      {ready&&<button className="vmain" onClick={()=>proceed(chosen!)}>一致，开始跟练</button>}
      {picks.length>0&&<button onClick={()=>{setPicks(picks.slice(0,-1));setMsg('')}}>撤销点选</button>}
      <button className="voutline" onClick={()=>proceed(solved)}>这一步已做好，直接核对</button>
    </>
  }else if(b){
    const advance=()=>{
      if(cursor+1<beats!.length)go({...flow,cursor:cursor+1},full)
      else if(next)go({unit:next,beats:full?route(next,b.end):undefined},full)
    }
    controls=<>
      {b.phase===4&&<GoalCheck id={unit} scheme={scheme}/>}
      {b.question&&<><p>先猜一猜，提棱后两块能配好吗？</p>
        <div className="fchoices">{['match','cross'].map((v,i)=><button key={v} aria-pressed={guess===v} onClick={()=>setGuess(v)}>{i?'会交叉':'能配好'}</button>)}</div>
        {guess&&<p className="vtip">{guess===b.question?'判断正确。':'再想想棱块的哪一面会翻到上方。'}{b.question==='match'?'提棱后同色相邻，可以直接入槽。':'两色会交叉，下一组换边再提就能配上。'}</p>}</>}
      {b.phase!==4&&<div className="vgoal"><CubeView small cube={b.end} scheme={scheme} progress={0} camera={camera} targets={focus} aids={{...plain,focus:true}} selected={focus}/><div><small>做完核对 · 同一视角</small><strong>{t(b.aim)}</strong></div></div>}
      {(b.phase!==4||next)?<button className="vmain" disabled={p.playing} onClick={advance}><Check/>{b.phase===4?'已核对，继续'+units[next]:b.question?'已经提棱，看结果':'完成这组，继续'}</button>:
        <>{exit?<button className="vmain" onClick={exit}>已核对六面，返回本局</button>:
          <a className="vcontinue" href="#learn/solo">已核对六面！换一颗打乱，挑战独立还原 →</a>}
        <button onClick={reset}>再跟练一次</button></>}
      <button onClick={()=>{p.pause();setHelp(!help)}}>对不上，重新观察</button>
      {help&&<div className="vtip">先停在一组结束的地方，按手里的实际情况重选当前步骤；切换后只跟踪这一段，不用从头再来。
        <div className="fchoices">{stages.slice(0,stages.indexOf(unit)+1).map(u=><button key={u} onClick={()=>go({unit:u},false)}>{units[u]}</button>)}</div></div>}
    </>
  }
  const choosing=!b&&(unit==='orient'||unit==='permute')
  return <div className="vlesson follow">
    <div className="vline vprogress"><button onClick={back}><ArrowLeft/>上一步</button><strong>{units[unit]} {beats&&' · '+(cursor+1)+' / '+beats.length}</strong><button onClick={reset}>重新开始</button></div>
    {!b&&(unit==='rd'||unit==='rf'||unit==='rb')&&picks.length<bridgesByStep[unit].length&&
      <details className="bd-guide" open><summary>按图选位置和朝向，或直接点下方的 3D 魔方</summary>
        <Locate key={picks.length} stage={unit} first={picks[0]} scheme={scheme} onChoose={v=>{setPicks([...picks,v]);setMsg('')}}/>
      </details>}
    {b&&(unit==='rd'||unit==='rf'||unit==='rb')&&b.moves.length>0&&!b.question&&<details className="bd-guide">
      <summary>看这组动作前后的三层图</summary>
      <BridgeChange stage={unit} scheme={scheme} before={b.cube} after={b.end}/>
    </details>}
    {(unit==='orient'||unit==='permute')&&<CornerGuide scheme={scheme} section={'live-'+unit}
      initial={b?shapeOf(b.cube):unit==='permute'?'J':'U'} collapsed={choosing||!!cursor||!!beats&&!full}/>}
    {isEdge(unit)&&<EdgeGuide key={unit} stage={unit} scheme={scheme} section="live"/>}
    {!b&&isEdge(unit)?<EdgeHelp stage={unit} scheme={scheme} onPick={proceed}/>:choosing?<CornerMatch unit={unit} scheme={scheme} onPick={proceed}/>:<div className="vwork">
      <section className="vvisual">
        <div className="vline"><span>{unit==='orient'||unit==='permute'?`顶角 · 只看${scheme.U}色与同色对`:full?'实物推算':'局部示意'} · {scheme.D}底{scheme.L}左</span><ResetView reset={()=>setCamera(home)}/></div>
        <div className={'vmodel'+(pick&&!picks.length?' selecting':'')}>
          <CubeView small cube={model} camera={camera} onCamera={setCamera} scheme={scheme} progress={scene.progress} move={scene.move}
            targets={focus} selected={b||picks.length?focus:[]} onPick={pick} aids={{...plain,eo:unit==='eo',focus:!full||!show,trail:!!action&&focus.length<4}}/>
        </div>
        <ViewBar camera={camera} setCamera={setCamera}>
          <small>{unit==='eo'?'✓ 好棱　× 坏棱 · 切到底面再看两条':'拖动换视角'}</small>
          {full&&<button onClick={()=>setShow(!show)}>{show?'突出目标':'显示原色'}</button>}
        </ViewBar>
        {!!moves.length&&<Transport p={p} moves={moves} showMoves>
          {action?<>{b?.cues?.[Math.floor(p.time)]&&adaptColors(b.cues[Math.floor(p.time)],scheme)} {describeMove(action)}</>:'已播完 · 请核对实物'}
        </Transport>}
      </section>
      <section className="vquestion"><small>{full?'同一颗魔方 · 实物跟练':'看图跟练'}　/　{units[unit]}</small><h1>{title}</h1><p className="vwhy">{why}</p><p>{body}</p>
        {isEdge(unit)&&beats&&<GoalDiagram stage={unit} scheme={scheme} steps={beats} index={cursor}/>}
        {isEdge(unit)&&b&&b.moves.length>0&&<EdgeChange stage={unit} s={scheme} before={b.cube} after={b.end}/>}
      </section>
      <section className="voptions">{controls}{msg&&<p role="alert" className="verror">{msg}</p>}</section>
    </div>}
  </div>
}

export function Entry({scheme=standard,enter}:{scheme?:Scheme,enter:(unit:Unit)=>void}){
  return <details className="fentry"><summary>左桥 (FB) 已经做好了？从后面的阶段开始</summary>
    <p>保持{scheme.D}底、{scheme.L}左、{scheme.F}前，确认前面的步骤已完成，直接点选下一步。</p>
    <div className="fchoices">{stages.map(u=><button key={u} onClick={()=>enter(u)}>{units[u]}</button>)}</div></details>
}
