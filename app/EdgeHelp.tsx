import {useState} from 'react'
import type {Cube,Scheme} from './cube'
import {cornerColors,edgeName,four,places,type Place} from './edgeHelp'
import {eoExample,lrExample,type End} from './prototype/flow'
import {layouts,finishes,type EdgeStage} from './edgeStudy'
import {EdgeMap,Paint} from './EdgeDiagram'
import {EdgePlan,Look,MoveKey} from './EdgeGuide'

type PickProps={s:Scheme,select:(c:Cube)=>void}

function Direction({s,select}:PickProps){
  const [axis,setAxis]=useState<boolean>()
  const [count,setCount]=useState<number>()
  return <>
    <b>顶中心是哪一组里的颜色？</b>
    <div className="ed-options">{[true,false].map(a=><button key={String(a)} aria-pressed={a===axis}
      data-axis={a?'ud':'fb'} onClick={()=>setAxis(a)}><Paint s={s} faces={a?'UD':'FB'}/>{a?s.U+'或'+s.D:s.F+'或'+s.B}</button>)}</div>
    {axis!==undefined&&<>
      <b>只数顶面，有几条坏棱？</b>
      <div className="ed-options">{[0,1,2,3,4].map(n=><button key={n} data-top={n} aria-pressed={count===n} onClick={()=>setCount(n)}>{n} 条</button>)}</div>
      {count!==undefined&&<>
        <p>再看底面。{count%2?'底下应该只有一条坏棱，注意它靠前还是靠后。':'底下两条应该都好，或者都坏。'}把两面放在一起，点和手里一样的图。</p>
        <div className="ed-gallery">{layouts(count).map(bad=><button key={bad.join()} data-bad={bad.join(',')||'none'}
          onClick={()=>select(eoExample(bad,axis)!)}>
          <EdgeMap s={s} bad={bad}/>
          <span>{bad.length?'共 '+bad.length+' 条坏棱':'六条都好'}</span>
        </button>)}</div>
        <p>找不到一样的图？坏棱总数应该是偶数。先确认没数中心，再看看底下朝地面的两格。</p>
      </>}
    </>}
  </>
}

function Sides({s,select}:PickProps){
  const [points,set]=useState<Place[]>([])
  const [front,choose]=useState<typeof cornerColors[number]>()
  const [a,b]=points
  const pick=(p:Place)=>{
    if(p===a)set([])
    else if(p===b)set([a])
    else set(a?[a,p]:[p])
    choose(undefined)
  }
  return <>
    <b>{!a?'先点'+s.U+s.L+'棱的位置':!b?'再点'+s.U+s.R+'棱的位置':'核对两条棱，再看正面两个角'}</b>
    <EdgeMap s={s} targets={points} front={front} pick={pick}/>
    <div className="ed-targets"><Paint s={s} faces="UL"/>{a?places[a]:'待选'}　<Paint s={s} faces="UR"/>{b?places[b]:'待选'}</div>
    <p>点已选的格子可以退回去。图中“下前”就在“上前”的正下方。</p>
    {b&&<>
      <b>正面最上排，两头朝你的贴纸是什么颜色？</b>
      <div className="ed-options">{cornerColors.map(f=><button key={f} data-front={f} aria-label={s[f]+'色的一对'}
        aria-pressed={front===f} onClick={()=>choose(f)}><Paint s={s} faces={f}/><span>·</span><Paint s={s} faces={f}/></button>)}</div>
      <p>中间那格不用管。如果两头颜色不同，先回到顶角换位。</p>
      <button className="ed-main" disabled={!front} onClick={()=>front&&select(lrExample(a,b,front)!)}>看两条棱怎样归位</button>
    </>}
  </>
}

function Finish({s,select}:PickProps){
  const [center,choose]=useState<'U'|'D'|'other'>()
  const [upper,set]=useState<End>()
  return <>
    <b>现在的顶中心是什么颜色？</b>
    <div className="ed-options">{(['U','D','other'] as const).map(f=><button key={f} data-center={f}
      aria-pressed={center===f} onClick={()=>{choose(f);set(undefined)}}>
      <Paint s={s} faces={f==='other'?'FB':f}/>{f==='other'?s.F+'或'+s.B:s[f]+'色'}</button>)}</div>
    {center==='other'?<p role="status">先回到六棱方向，把顶中心转回{s.U}色或{s.D}色，再检查左右两面。</p>:center&&<>
      {center==='D'&&<p className="ed-note">先别转。按现在的位置选图，第一步会带你做 M2，图里的四条棱也会跟着移动。</p>}
      <b>正面最上排中间那条棱，有哪两种颜色？</b>
      <div className="ed-options">{four.map(id=><button key={id} data-upper={id}
        aria-label={edgeName(s,id)} aria-pressed={upper===id} onClick={()=>set(id)}><Paint s={s} faces={id}/></button>)}</div>
      {upper&&<>
        <p>再看正面最下排中间那条棱。找下前颜色相同的图，顺便核对后面两条。四条都对得上再点图。</p>
        <div className="ed-gallery ed-end">{finishes(upper,center==='D').map(({order,cube})=>
          <button key={order[2]} data-lower={order[2]} onClick={()=>select(cube)}>
            <EdgeMap s={s} order={order} center={center}/>
            <span>下前 · {edgeName(s,order[2])}</span>
          </button>)}</div>
        <p>背面对不上？先检查左右两面是不是各自九格同色，再确认顶中心和正面的两条棱。</p>
      </>}
    </>}
  </>
}

type Props={scheme:Scheme,stage:EdgeStage,onPick?:(c:Cube)=>void}
function Match({scheme:s,stage,onPick}:Props){
  const [cube,set]=useState<Cube>()
  const [reset,restart]=useState(0)
  const Picker={eo:Direction,lr:Sides,ep:Finish}[stage]
  return <section className="edge-help ed-match" aria-label="按实物选图">
    <div className="ed-body">
      <div className="ed-line"><strong>{cube?'按你选的图来做':'对照手里的魔方选图'}</strong>
        <button className="ed-back" onClick={()=>{set(undefined);restart(reset+1)}}>{cube?'重新选图':'重新观察'}</button></div>
      {cube?<><EdgePlan cube={cube} scheme={s} stage={stage}/><MoveKey/></>:<>
        <Look scheme={s} stage={stage}/>
        <Picker key={reset} s={s} select={onPick??set}/>
      </>}
    </div>
  </section>
}
export function EdgeHelp(props:Props){
  return <Match key={props.stage+props.scheme.D+props.scheme.L} {...props}/>
}
