import {useEffect,useMemo,useState,type ReactNode} from 'react'
import {ArrowLeft,Check,Pause,Play,RotateCcw,StepForward,Undo2} from 'lucide-react'
import {CubeView,type Camera} from '../CubeView'
import {at,find,solved,standard,timeline,type Cube,type Face} from '../cube'
import {usePlayer} from '../player'
import {describeMove} from '../setup'
import {fishRule,pairRule} from '../cmll'
import {bridgesByStep,observation} from '../bridgeLookup'
import {example} from './bridgePlan'
import {CornerRead,EoRead,LrRead,EpRead} from './Observe'
import {route,stages,units,type Flow,type Unit} from './flow'

const views:Record<string,Camera>={前上:[38,32],后上:[142,32],前底:[38,-34],后底:[142,-34],顶面:[0,88],底面:[0,-88]}
const plain={focus:false,labels:false,xray:false,trail:false}
type Props={
  flow:Flow,full:boolean,go:(flow:Flow,known:boolean)=>void,back:()=>void,reset:()=>void,
  camera:Camera,setCamera:(c:Camera)=>void,paused:boolean,show:boolean,setShow:(v:boolean)=>void,exit?:()=>void
}
export function Follow({flow,full,go,back,reset,camera,setCamera,paused,show,setShow,exit}:Props){
  const {unit,beats,cursor=0}=flow
  const b=beats?.[cursor],next=stages[stages.indexOf(unit)+1]
  const [guess,setGuess]=useState('')
  const [help,setHelp]=useState(false)
  const [picks,setPicks]=useState<string[]>([])
  const [msg,setMsg]=useState('')
  const moves=useMemo(()=>b?.moves??[],[b])
  const p=usePlayer(moves,450)
  useEffect(()=>{if(paused)p.pause()},[paused])
  useEffect(()=>{document.querySelector('.vapp')?.scrollTo(0,0)},[])
  const frames=useMemo(()=>timeline(b?.cube??solved,moves),[b,moves])
  const scene=at(frames,moves,p.time)
  const action=moves[Math.floor(p.time)]
  const proceed=(c:Cube)=>go({unit,beats:route(unit,c)},false)
  let model=scene.cube,focus=b?.focus??[],pick:((id:string,f:Face)=>void)|undefined
  let title=b?.title,why=b?.why,body=b?.body,controls:ReactNode
  let reader:ReactNode
  if(!b&&unit==='ep'){
    reader=<EpRead proceed={proceed}/>
    title='剩下四棱，先别急着转'
    why='确认两侧九格已同色、顶角归位。只读中层四条棱，顶面前后各一条，底面前后各一条。'
    body='按原来的前后来读。先记顶中心，再点上前、上后、下前的两色。下后会自动补出。'
  }else if(!b&&unit==='lr'){
    reader=<LrRead proceed={proceed}/>
    title='找橙白、橙黄两条顶棱'
    why='它们分别要回到左、右两个同色角中间。看颜色找棱，别跟着中心改变拿法。'
    body='先点橙白棱，再点橙黄棱。最后读正面顶排两端角块朝前的颜色。图示只跟踪这两棱和四角。'
  }else if(!b&&unit==='eo'){
    reader=<EoRead proceed={proceed}/>
    title='六棱方向，先数坏棱'
    why='看顶面四条棱和底面前后两条棱。朝上或朝下的格子是红或橙，就是好棱。其余是坏棱。'
    body='不看棱的侧面。翻看底面时记住原来的前后方向。下前紧挨蓝色那一端。'
  }else if(!b&&(unit==='orient'||unit==='permute')){
    reader=<CornerRead unit={unit} proceed={proceed}/>
    title=unit==='orient'?'只看四个顶角，找橙色':'方向好了，再看位置'
    why=unit==='orient'?'定向只用小鱼 S。'+fishRule:'顶排两端同色就算一对。'+pairRule
    body=unit==='orient'?'顶色是橙色。只转顶层，把左前上角摆好。做完一轮再数，四角都朝上就停。':'零对时，第一遍是为了造出一对。第二遍再让四侧都成对。'
  }else if(!b&&(unit==='rd'||unit==='rf'||unit==='rb')){
    const ids=bridgesByStep[unit],corner=picks.length===1&&ids.length===2
    const ready=picks.length===ids.length
    const chosen=picks.length?example(unit,picks):undefined
    model=chosen??solved;focus=picks.length?ids.slice(0,picks.length):['L','U','D','R','B','F']
    const col=unit==='rf'?'蓝':'绿'
    title=ready?'亮起的块和实物一致吗？':'找黄'+(unit==='rd'?'红棱':col+(corner?'红角':'棱'))
    why=unit==='rd'?'保住左桥，先找右桥的底棱。红底、白左、蓝前的拿法保持不变。':'先找棱，再找角。黄'+col+'两色都要有，角上还多一个红色。'
    body=ready?'只核对描边的块，其他颜色可以不同。':'在图上点这'+(corner?'个角':'条棱')+'的黄色贴纸所在的位置。可以先转视角。'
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
      {b.question&&<><p>先猜一猜，提棱后两块能配好吗？</p>
        <div className="fchoices">{['match','cross'].map((v,i)=><button key={v} aria-pressed={guess===v} onClick={()=>setGuess(v)}>{i?'会交叉':'能配好'}</button>)}</div>
        {guess&&<p className="vtip">{guess===b.question?'判断正确。':'再想想棱的哪一面会翻到上方。'}{b.question==='match'?'提棱后同色相邻，可以入槽。':'两色会交叉，下一组换边再提。'}</p>}</>}
      {b.phase!==4&&<div className="vgoal"><CubeView small cube={b.end} scheme={standard} progress={0} camera={camera} targets={focus} aids={{...plain,focus:true}} selected={focus}/><div><small>做完核对 · 同一视角</small><strong>{b.aim}</strong></div></div>}
      {(b.phase!==4||next)?<button className="vmain" disabled={p.playing} onClick={advance}><Check/>{b.phase===4?'已核对，继续'+units[next]:b.question?'已经提棱，看结果':'完成这组，继续'}</button>:
        <>{exit?<button className="vmain" onClick={exit}>已核对六面，返回本局</button>:
          <a className="vcontinue" href="?solo=1">已核对六面，换一颗打乱独立还原 →</a>}
        <button onClick={reset}>再跟练一次</button></>}
      <button onClick={()=>{p.pause();setHelp(!help)}}>对不上，重新观察</button>
      {help&&<div className="vtip">先停在一组结束的地方。按手中实际情况重选起点，切换后只跟踪局部，不用退回整颗魔方。
        <div className="fchoices">{stages.slice(0,stages.indexOf(unit)+1).map(u=><button key={u} onClick={()=>go({unit:u},false)}>{units[u]}</button>)}</div></div>}
    </>
  }
  return <main className="vlesson follow">
    <div className="vline vprogress"><button onClick={back}><ArrowLeft/>上一步</button><strong>{units[unit]} {beats&&' · '+(cursor+1)+' / '+beats.length}</strong><button onClick={reset}>重新开始</button></div>
    <div className="vwork">
      <section className="vvisual">{reader??<>
        <div className="vline"><span>{unit==='orient'||unit==='permute'?'顶角 · 只看橙色与同色对':full?'实物推算':'局部示意'} · 红底白左</span><button onClick={()=>setCamera([-38,30])}><RotateCcw/>回正</button></div>
        <div className={'vmodel'+(pick&&!picks.length?' selecting':'')}>
          <CubeView small cube={model} camera={camera} onCamera={setCamera} scheme={standard} progress={scene.progress} move={scene.move}
            targets={focus} selected={b||picks.length?focus:[]} onPick={pick} aids={{...plain,eo:unit==='eo',focus:!full||!show,trail:!!action&&focus.length<4}}/>
        </div>
        <div className="vangles">{Object.entries(views).map(([label,c])=><button key={label} onClick={()=>setCamera(c)}>{label}</button>)}</div>
        <small>{unit==='eo'?'✓ 好棱　× 坏棱 · 切到底面再看两条':'拖动换视角，不用转动实物'}{full&&<button onClick={()=>setShow(!show)}>{show?'突出目标':'显示原色'}</button>}</small>
        {!!moves.length&&<div className="vplayer">
          <div className="vline"><button aria-label="退一手" disabled={!p.time} onClick={()=>p.step(-1)}><Undo2/></button>
          <button className="vmain" onClick={()=>p.playing?p.pause():p.play()}>{p.playing?<Pause/>:<Play/>}{p.playing?'暂停':action?'播放示范':'重播'}</button>
          <button aria-label="下一手" disabled={!action} onClick={()=>p.step(1)}><StepForward/></button></div>
          <div>{moves.map((m,i)=><button key={i} onClick={()=>p.one(i)} aria-current={Math.floor(p.time)===i}>{m}</button>)}</div>
          <small>{action?<>{b?.cues?.[Math.floor(p.time)]} {describeMove(action)}</>:'整组播完，请核对实物'}</small>
        </div>}
      </>}</section>
      <section className="vquestion"><small>{full?'同一颗魔方 · 跟练':'看图跟练'}　/　{units[unit]}</small><h1>{title}</h1><p className="vwhy">{why}</p><p>{body}</p></section>
      <section className="voptions">{controls}{msg&&<p role="alert" className="verror">{msg}</p>}</section>
    </div>
  </main>
}

export function Entry({enter}:{enter:(unit:Unit)=>void}){
  return <details className="fentry"><summary>左桥已做好？从中途开始</summary>
    <p>保持红底、白左、蓝前，确认之前的部分已完成。按实物选择下一步。</p>
    <div className="fchoices">{stages.map(u=><button key={u} onClick={()=>enter(u)}>{units[u]}</button>)}</div></details>
}
