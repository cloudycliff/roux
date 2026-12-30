import {useMemo,useState} from 'react'
import {colors,faceOf,find,position,solved,type Cube,type Face,type Scheme} from './cube'
import {bridgesByStep,type BridgeStep} from './bridgeLookup'
import {bridgeCube,bridgePath,choices,layerOfSlot,pieceName,placeName,reading} from './bridgeStudy'
import {CubeView} from './CubeView'
import './bridgeDiagram.css'

export type BlockProps={stage:BridgeStep,scheme:Scheme}
const levels=['U','M','D'] as const
const labels={U:'顶层',M:'腰部',D:'底层'}
const aids={focus:true,labels:false,trail:false,xray:false}

// Fixed projections. Never rotate the lower floor or mirror the rear row.
export function Floors({cube,ids,scheme:s}:{cube:Cube,ids:string[],scheme:Scheme}){
  const pieces=ids.map(id=>find(cube,id))
  return <div className="bd-floors">{levels.map((level,i)=>
    <div key={level}><small>{labels[level]}</small>
      <svg viewBox="0 0 112 112" role="img" aria-label={labels[level]+pieces.filter(q=>q.p[1]===1-i)
        .map(q=>pieceName(q.id,s)+reading(cube,q.id,s)).join('，')}>
        {Array.from({length:9},(_,j)=><rect key={j} x={21+24*(j%3)} y={21+24*Math.floor(j/3)} width="22" height="22" rx="4" fill={j===4?'#c4d5d3':'#e2ebe9'}/>)}
        {pieces.filter(q=>q.p[1]===1-i).map(q=>{
          const [x,,z]=q.p
          return <g key={q.id}>
            <rect x={45+x*24} y={45+z*24} width="22" height="22" rx="4" fill="#bcd9cf" stroke="#347066"/>
            {Object.entries(q.stickers).map(([f,v])=>{
              const face=faceOf(v!),color=s[f as Face]
              const cx=56+x*(v![0]?45:24),cy=56+z*(v![2]?45:24)
              return <g key={face}><rect x={cx-10} y={cy-10} width="20" height="20" rx="4" fill={colors[color]} stroke="#274c4b" strokeWidth="1.4"/>
                <text x={cx} y={cy+4.2} fontSize="12" fontWeight="700" textAnchor="middle" fill={color==='蓝'?'white':'#193030'}>{color}</text>
              </g>
            })}
          </g>
        })}
      </svg>
    </div>)}</div>
}
export function BridgeChange({stage,scheme,before,after}:{before:Cube,after:Cube}&BlockProps){
  return <div className="bd-change">
    <b>转之前</b><Floors cube={before} ids={bridgesByStep[stage]} scheme={scheme}/>
    <b>↓ 转完核对</b><Floors cube={after} ids={bridgesByStep[stage]} scheme={scheme}/>
    <small>三张图都从上往下看，下边靠近你。外圈是侧面的贴纸，空白处不用管。</small>
  </div>
}

export function Locate({stage,scheme,first,onChoose,initial}:BlockProps&{
  first?:string,onChoose:(key:string)=>void,initial?:number
}){
  const [layer,setLayer]=useState(levels[initial??0])
  const [slot,setSlot]=useState('')
  const id=bridgesByStep[stage][first?1:0]
  const map=useMemo(()=>choices(stage,first),[stage,first])
  const positions=solved.filter(q=>q.id.length===id.length&&layerOfSlot(q.id)===layer)
  const variants=slot?[...map].filter(([key])=>key.startsWith(slot+':')):[]
  return <div className="bd-locate">
    <b>找到{pieceName(id,scheme)}，它在哪一层？</b>
    <div className="bd-tabs">{levels.map(k=><button key={k} data-layer={k} disabled={k==='M'&&!!first}
      aria-pressed={layer===k} onClick={()=>{setLayer(k);setSlot('')}}>{labels[k]}</button>)}</div>
    <p>从上往下看，靠近你的一排在图的下边。点它所在的格子。{stage!=='ld'&&'带锁的格子要留给之前拼好的块。'}</p>
    <div className="bd-grid">{Array.from({length:9},(_,j)=>{
      const q=positions.find(q=>q.p[0]===j%3-1&&q.p[2]===Math.floor(j/3)-1)
      if(!q)return <span key={j}>{j===4?'↓ 前':''}</span>
      const enabled=[...map.keys()].some(p=>p.startsWith(q.id+':'))
      return <button key={j} data-slot={q.id} aria-pressed={slot===q.id} disabled={!enabled}
        onClick={()=>setSlot(q.id)}>{enabled?placeName(q.id):'已锁'}</button>
    })}</div>
    {slot&&<><b>看{placeName(slot)}这块，哪张图的颜色朝向一样？</b>
      <div className="bd-poses">{variants.map(([key,whole])=>{
        const cube=bridgeCube(stage,whole)
        const [x,y,z]=position(slot)
        const angle=Math.atan2(x,z)*180/Math.PI
        return <button key={key} data-pose={key} onClick={()=>onChoose(key)}>
          <CubeView small cube={cube} camera={[angle,y*38]} progress={0} scheme={scheme} targets={[id]} selected={[id]} aids={aids}/>
          <small>{reading(cube,id,scheme)}</small>
        </button>
      })}</div></>}
  </div>
}

// Looking straight at each side, the front edge is on opposite ends.
export function BridgeGuard({stage,scheme:s}:BlockProps){
  const order:BridgeStep[]=['ld','lf','lb','rd','rf','rb']
  const now=order.indexOf(stage)
  return <div className="bd-guard-map">
    {(['L','R'] as const).map(face=>{
      const row:BridgeStep[]=face==='L'?['lb','ld','lf']:['rf','rd','rb']
      return <div key={face}>
        <small>{face==='L'?'后 ← 左面 → 前':'前 ← 右面 → 后'}</small>
        <div>{[...row,...row].map((id,i)=>{
          const center=i===1,locked=order.indexOf(id)<now,target=!center&&stage===id
          return <span key={i} className={target?'bd-now':''}
            style={center||locked?{background:colors[s[face]],color:s[face]==='蓝'?'white':'#123'}:undefined}>
            {center?s[face]:target?'本步':locked?'保留':''}</span>
        })}</div>
      </div>
    })}
  </div>
}

const cases={
  rd:['UF:U','UF:F','RD:D'],
  rf:['UB:B/RDB:D','DF:D/LUF:F','DF:D/RUB:B','UF:F/LUF:F','UF:U/RUF:U'],
  rb:['UB:B/RUF:U','DF:D/RUB:U','DF:D/LUF:U','UB:B/LUB:B','UB:U/RUB:U'],
  ld:['UF:U','UF:F','LD:D'],
  lf:['LB:L/RUF:F','DF:D/RUB:U','DF:D/LUF:U','UF:U/LUF:U','UF:F/RUF:F'],
  lb:['UF:U/RDF:F','DF:F/RUF:U','DF:F/LUB:U','UB:U/LUB:U','UB:B/RUB:B'],
}
export function BridgeGuide({stage,scheme:s,lesson,insert=false}:{stage:keyof typeof cases,scheme:Scheme,lesson:Cube,insert?:boolean}){
  const [index,set]=useState(-1)
  const [part,step]=useState(0)
  const right=stage[0]==='r',base=stage[1]==='d',ids=bridgesByStep[stage]
  const labels=base?['需要翻棱','直接归位','原位翻反']:['藏棱调角','提起能配','交叉换边',s.D+'朝左入槽',s.D+'朝右入槽']
  const cube=useMemo(()=>index===-1?lesson:bridgeCube(stage,cases[stage][index]),[lesson,index,stage])
  const path=useMemo(()=>index===-1?[]:bridgePath(stage,cube,s),[stage,cube,s,index])
  const b=path[part]
  return <section className="bd-guide" aria-label="搭桥图解">
    <strong>{base?'先把底棱摆到上前':insert?'配好的两块怎样一起入槽？':'先认一对，再决定怎么配'}</strong>
    <p>{base?'先找'+pieceName(ids[0],s)+'。如果它就在中心正上方，侧色也对齐了，转半圈就能送回去。其他位置可以先带到上前，摆成'+s.D+'朝上、'+(right?s.R:s.L)+'朝前。':
      '看'+pieceName(ids[0],s)+'和'+pieceName(ids[1],s)+'。两块挨在一起，还要两种共同颜色各自朝同一面，才叫配好。角上多出的'+s.D+'色决定怎么入槽。'}</p>
    {right&&<BridgeGuard stage={stage} scheme={s}/>}
    {right&&<p className="bd-guard"><strong>这次要保住左桥。</strong> 顶层和中层可以用。{base?'右层也能自由转，先把底棱放到右中心下面。':stage==='rf'?'右层借来开槽，送进这一对，再把右层转回去。最后检查右底棱。':'打开右后槽时，右前那一对会暂时离开。把右层转回来，再检查前后两对。'}</p>}
    <div className="bd-tabs">{['本课',...labels].map((label,i)=><button key={label} aria-pressed={index===i-1} onClick={()=>{set(i-1);step(0)}}>{label}</button>)}</div>
    {b?<><b>{part+1} / {path.length}　{b.title}</b><p>{b.why}</p>
      <p><code>{b.moves.join(' ')}</code> {b.body}</p>
      <BridgeChange stage={stage} scheme={s} before={b.cube} after={b.end}/>
      <div className="bd-tabs"><button disabled={!part} onClick={()=>step(part-1)}>上一步</button>
      <button onClick={()=>step(part+1<path.length?part+1:0)}>{part+1<path.length?'下一步':'从头看'}</button></div></>:
      <><Floors cube={lesson} ids={ids} scheme={s}/><p>这是本课的起点。图的下边靠近你，外圈表示侧面。选上面的其他例子，可以一步步看怎样摆。</p></>}
  </section>
}
