import {useState} from 'react'
import {CubeView,type Camera} from './CubeView'
import {colors,directions,position,type Face,type Cube,type Scheme,type Move} from './cube'
import {faceSlots} from './checkpoints'
import {bridgeCube,reading} from './bridgeStudy'
import {slot} from './prototype/bridgePlan'
import {describeMove} from './setup'
import './firstFigures.css'

const aids={focus:true,labels:false,trail:false,xray:false}
const tile=(s:Scheme,f:Face)=>({background:colors[s[f]],color:s[f]==='蓝'?'white':'#163536'})
export function pieceCamera(id:string):Camera{
  const [x,y,z]=position(id)
  return [x||z?Math.atan2(x,z)*180/Math.PI:-35,y*(x||z?36:80)]
}
export function PieceFigure({scheme:s,face,piece,pick}:{scheme:Scheme,face:Face,piece:string,pick:(id:string)=>void}){
  return <section className="first-figure">
    <b>看{s[face]}色这一面，试着点一格</b>
    <p>中间是中心，四个拐角是角块。夹在两个角中间的就是棱块。</p>
    <div className="ff-grid">{faceSlots(face).map(id=>
      <button key={id} data-piece={id} aria-pressed={id===piece} onClick={()=>pick(id)}
        style={tile(s,face)}>{['','中心','棱','角'][id.length]}</button>)}</div>
    <div className="ff-chip">{[...piece].map(f=><span key={f} style={tile(s,f as Face)}>{s[f as Face]}</span>)}</div>
    <p aria-live="polite">{piece.length===1?'这个中心块只有一张贴纸。':'这'+piece.length+'张贴纸属于同一个'+(piece.length===2?'棱块':'角块')+'。'}{piece.length>1?'拖动模型看看，能找到所有这些颜色吗？':'拿它和旁边的棱比一比。'}</p>
  </section>
}
const poses=[bridgeCube('ld','LD:D'),bridgeCube('ld','LD:L')]
export function HoldFigure({scheme:s}:{scheme:Scheme}){
  const [answer,set]=useState<number>()
  return <section className="first-figure">
    <b>用三个中心确定拿法</b>
    <div className="ff-net">{(['U','L','F','R','B','D'] as Face[]).map(f=>
      <span key={f} style={{...tile(s,f),gridArea:f}}>{directions[f]} · {s[f]}</span>)}</div>
    <p>让{s.D}中心朝下，再把{s.L}中心转到左手边。现在朝着你的应该是{s.F}中心。</p>
    <b>两张图里，{s.L}{s.D}棱都在左中心下面。哪张图的朝向也对了？</b>
    <div className="ff-cards">{poses.map((cube,i)=>
      <button key={i} data-hold={i} aria-pressed={answer===i} onClick={()=>set(i)}>
        <CubeView small scheme={s} cube={cube} camera={[-62,-34]} progress={0} aids={aids} targets={['LD','L','D']} selected={['LD']}/>
        <small>{reading(cube,'LD',s)}</small></button>)}</div>
    <p role="status">{answer===undefined?'从左面看一眼，再从底下看一眼。':
      answer?'对了。两种颜色都朝向各自的中心，这条棱就到家了。':
      '位置找对了，可'+s.D+'色朝着左手。试试另一张，看看两种颜色分别和哪个中心连起来。'}</p>
  </section>
}
const topSlots=faceSlots('U')
const names:Record<string,string>={UF:'前',UB:'后',LU:'左',RU:'右'}
export function TurnFigure({frames,moves,active,play,scheme:s}:{frames:Cube[],moves:Move[],active:number,play:(i:number)=>void,scheme:Scheme}){
  const [answer,set]=useState('')
  const before=slot(frames[active],'UF'),after=slot(frames[active+1],'UF')
  const move=moves[active]
  return <section className="first-figure">
    <b>从上往下看，跟住{s.U}{s.F}棱</b>
    <p>图里画的是第 {active+1} 手开始前的顶面，下边靠近你。深色格是这条棱现在的位置。做一次 {move}，它会去哪一格？</p>
    <div className="ff-grid">{topSlots.map(id=>names[id]?
      <button key={id} data-dest={id} className={before===id?'ff-start':''} aria-pressed={answer===id}
        onClick={()=>set(id)}>{names[id]}{answer===id?(after===id?' ✓':' ×'):''}</button>:
      <span key={id}>{id==='U'?'顶面':''}</span>)}</div>
    <p aria-live="polite">{answer?answer===after?'对了，从'+names[before]+'边到'+names[after]+'边。'+describeMove(move)+'。':
      (move==='U2'?'半圈会去正对面。':move==='U'?'从上往下看，顺时针走四分之一圈。':'从上往下看，逆时针走四分之一圈。')+'再点一次试试。':'只看这条棱，不用跟着整面颜色一起想。'}</p>
    <div className="ff-moves">{moves.map((m,i)=><button key={i} aria-pressed={active===i} onClick={()=>play(i)}>▶ {m}</button>)}</div>
  </section>
}

export function OverviewFigure({scheme,steps,frames,active,show}:{scheme:Scheme,steps:{title:string,to:number,targets:string[],angle:Camera}[],frames:Cube[],active:number,show:(i:number)=>void}){
  return <section className="first-figure">
    <b>同一颗乱方，四个停点</b>
    <p>点一张图，让大魔方停到这一步。先找刚拼好的部分，再看哪些地方还可以动。</p>
    <div className="ff-cards">{steps.map(({title,to,targets,angle},i)=>
      <button key={title} data-stop={i} aria-pressed={active===i} onClick={()=>show(i)}>
        <CubeView small scheme={scheme} cube={frames[to]} camera={angle} progress={0} aids={{...aids,focus:!!targets.length}} targets={targets}/>
        <strong>{i+1}. {title}</strong>
        <small>{['左面下面两排','两座桥都保住','四个顶角归位','六面各自同色'][i]}</small>
      </button>)}</div>
  </section>
}
