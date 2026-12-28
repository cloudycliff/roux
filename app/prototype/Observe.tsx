import {useState} from 'react'
import {standard,directions,type Cube,type Face} from '../cube'
import {corners} from '../beginner'
import {edgeName,four,cornerColors,places,type Place} from '../edgeHelp'
import {epExample,type End,lrExample,eoExample,cornerExample} from './flow'

export type ObserveProps={proceed:(c:Cube)=>void}
export function EdgePad({chosen,toggle}:{chosen:Place[],toggle:(p:Place)=>void}){
  return <div className="fpad">{(['UB','UL','UR','UF','DB','DF'] as Place[]).map(pos=>
    <button key={pos} style={{gridArea:pos}} aria-pressed={chosen.includes(pos)} onClick={()=>toggle(pos)}>{places[pos]}</button>)}
    <span style={{gridArea:'top'}}>顶</span><span style={{gridArea:'bottom'}}>底</span>
  </div>
}
export function EpRead({proceed}:ObserveProps){
  const [order,set]=useState<End[]>([]),[red,choose]=useState<boolean>()
  const left=four.filter(id=>!order.includes(id))
  const all=[...order,...left]
  const c=order.length===3&&red!==undefined?epExample(all,red):undefined
  return <div className="fread"><strong>还没转中层时，顶中心是？</strong>
    <div className="fchoices">{[false,true].map(v=><button key={String(v)} aria-pressed={red===v} onClick={()=>choose(v)}>{v?'红色':'橙色'}</button>)}</div>
    <h2>{order.length<3?'看'+places[four[order.length]]+'这条棱的两色':'下后这条棱对吗？'}</h2>
    <div className="fnet">{four.map((pos,i)=><div key={pos}><strong>{places[pos]}</strong>{i<order.length||order.length===3?edgeName(standard,all[i]):'—'}</div>)}</div>
    {order.length<3&&<div className="fchoices">{left.map(id=><button key={id} onClick={()=>set([...order,id])}>{edgeName(standard,id)}</button>)}</div>}
    {order.length===3&&red!==undefined&&!c&&<p className="verror">只交换两条棱无法收尾。请复查中心、前后位置和左右两面。</p>}
    <button className="vmain" disabled={!c} onClick={()=>c&&proceed(c)}>一致，看收尾步骤</button>
    <button disabled={!order.length} onClick={()=>set(order.slice(0,-1))}>退回一格</button></div>
}
export function LrRead({proceed}:ObserveProps){
  const [positions,set]=useState<Place[]>([])
  const [color,choose]=useState<typeof cornerColors[number]>()
  const c=positions.length===2&&color?lrExample(positions[0],positions[1],color):undefined
  return <div className="fread"><h2>{['橙白棱在哪儿？','橙黄棱在哪儿？','正面两个顶角是什么颜色？'][positions.length]}</h2>
    <EdgePad chosen={positions} toggle={pos=>set(positions.includes(pos)?positions.filter(q=>q!==pos):[...positions.slice(0,1),pos])}/>
    <p>橙白 · {positions[0]?places[positions[0]]:'待选'}　橙黄 · {positions[1]?places[positions[1]]:'待选'}</p>
    {positions.length===2&&<div className="fchoices">{cornerColors.map(f=><button key={f} aria-pressed={color===f} onClick={()=>choose(f)}>{standard[f]}</button>)}</div>}
    <button className="vmain" disabled={!c} onClick={()=>c&&proceed(c)}>看两条棱怎样归位</button>
    <button onClick={()=>{set([]);choose(undefined)}}>重新点选</button></div>
}
export function EoRead({proceed}:ObserveProps){
  const [bad,set]=useState<Place[]>([]),[axis,choose]=useState<boolean>()
  const c=axis===undefined?undefined:eoExample(bad,axis)
  return <div className="fread"><strong>顶面中心是什么颜色？</strong>
    <div className="fchoices">{[true,false].map(a=><button key={String(a)} aria-pressed={axis===a} onClick={()=>choose(a)}>{a?'橙或红':'蓝或绿'}</button>)}</div>
    <EdgePad chosen={bad} toggle={pos=>set(bad.includes(pos)?bad.filter(q=>q!==pos):[...bad,pos])}/>
    <p>点出坏棱，已选 {bad.length} 枚。{bad.length%2?'坏棱应成双，检查底面有没有漏掉。':'重复点选可取消。'}</p>
    <button className="vmain" disabled={!c} onClick={()=>c&&proceed(c)}>看怎样整理六棱</button></div>
}
export function CornerRead({unit,proceed}:ObserveProps&{unit:'orient'|'permute'}){
  const [picks,set]=useState<Record<string,string>>({})
  const sig=corners.map(id=>picks[id]??'-').join('')
  const ready=!sig.includes('-'),match=ready?cornerExample('orient',sig):undefined
  if(unit==='permute')return <div className="fread">
    <h2>绕四面找“同色对”</h2>
    <div className="fbar"><i/>忽略中间<i/></div>
    <p>只看顶排两端的角。如果只有一个面两端同色，点那个面。颜色本身不限。</p>
    <div className="fchoices">{(['F','R','B','L'] as const).map(f=><button key={f} onClick={()=>proceed(cornerExample(unit,f)!)}>{directions[f]}面</button>)}</div>
    <button className="voutline" onClick={()=>proceed(cornerExample(unit,'none')!)}>四侧都没有</button>
    <button className="voutline" onClick={()=>proceed(cornerExample(unit,'all')!)}>四侧都有，直接核对</button>
    <small>如果数到两面或三面，先检查四角的橙色是否都朝上，再重数。</small>
  </div>
  return <div className="fread">
    <h2>俯视顶层 · 后面在上</h2>
    <div className="fnet">{[3,2,0,1].map(i=>{
      const id=corners[i]
      return <div key={id}><strong>{['左前','右前','右后','左后'][i]}角</strong>
        {['U',id[0],id[2]].map(f=><button key={f} aria-pressed={picks[id]===f} onClick={()=>set({...picks,[id]:f})}>{directions[f as Face]}</button>)}
      </div>
    })}</div>
    <small>前面靠自己。每个角点一次橙色朝向，点其他方向可以修改。</small>
    {ready&&!match&&<p className="verror">这四个方向不能同时出现。确认左白、右黄，别把顶棱算进去。</p>}
    <button className="vmain" disabled={!match} onClick={()=>match&&proceed(match)}>看怎样把橙色转上来</button>
    <button onClick={()=>proceed(cornerExample(unit,'UUUU')!)}>四角橙色已经朝上</button>
  </div>
}
