import { useId, useRef, type PointerEvent } from 'react'
import {
  axisVector, colors, cross, directions, dot, faces, find, layerNames, layers, normals, plus, rotate,
  rotation, scale, type Cube, type Face, type Move, type Scheme, type Vec
} from './cube.ts'

export type Camera = [number,number]
export const home:Camera=[-34,27]
export type Aids={ focus:boolean, xray:boolean, trail:boolean, labels:boolean, eo?:boolean }
type Point=[number,number]
type Props={
  cube:Cube,move?:Move,progress:number,scheme:Scheme,targets:string[],aids:Aids,
  camera:Camera,onCamera?:(cam:Camera)=>void,onTurn?:(m:Move)=>void,small?:boolean,callouts?:boolean
  onPick?:(id:string,face:Face)=>void,selected?:string[]
}
type Drag={pointer:number,x:number,y:number,cam:Camera,sticker?:{p:Vec,f:Face},pick?:{id:string,face:Face}}
const rad=Math.PI/180
const round=(n:number)=>Math.round(n*10)/10
const asPoint=(v:Point)=>`${round(v[0])},${round(v[1])}`
const mix=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]

// Projected squares retain their bevel and rounded corners at any camera angle.
function tile(pts:Point[],radius:number) {
  let d=`M${asPoint(mix(pts[0],pts[3],radius))}`
  pts.forEach((p,i)=>{
    const b=pts[(i+1)%4]
    d+=`Q${asPoint(p)} ${asPoint(mix(p,b,radius))}L${asPoint(mix(b,p,radius))}`
  })
  return d+'Z'
}
function projection([yaw,pitch]:Camera) {
  const a=yaw*rad,b=pitch*rad
  const eye:Vec=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)]
  const right:Vec=[Math.cos(a),0,-Math.sin(a)]
  const up=cross(eye,right)
  const xy=(p:Vec):Point=>[310+dot(p,right)*72,216-dot(p,up)*72]
  return {eye,right,up,xy}
}

// Use the same basis as the stickers. A face seen head-on projects to the hub.
// At an exact side view, break ties consistently despite sin(π) rounding.
function viewAxes({eye,right,up}:ReturnType<typeof projection>) {
  const near:Face[]=[eye[1]<-1e-8?'D':'U',eye[0]>1e-8?'R':'L',eye[2]<-1e-8?'B':'F']
  return near.map(face=>({
    face,label:face==='D'?'下':directions[face],
    x:round(30*dot(normals[face],right)),y:round(-30*dot(normals[face],up))
  }))
}

function Compass({axes}: {axes:ReturnType<typeof viewAxes>}) {
  return <svg className="cube-axes" viewBox="-44 -44 88 88" preserveAspectRatio="xMinYMin meet"
    pointerEvents="none" aria-hidden="true">
    {axes.map(({face,x,y})=><line key={face} x2={x} y2={y} stroke="#39796f" strokeWidth="2.6"/>)}
    <circle r="4" fill="#215b54"/>
    {axes.map(({face,label,x,y})=><g key={face} data-axis={face} transform={`translate(${x} ${y})`}>
      <circle r="12" fill="#fff" stroke="#39796f" strokeWidth="1.6"/>
      <text textAnchor="middle" y="5.4" fontSize="15" fontWeight="700" fill="#154e47">{label}</text>
    </g>)}
  </svg>
}

export function CubeView({cube,move,progress,scheme,targets,aids,camera,onCamera,onTurn,small,callouts=true,onPick,selected}:Props) {
  const view=projection(camera)
  const {eye,xy,right,up}=view
  const axes=onCamera?viewAxes(view):null
  const drag=useRef<Drag|null>(null)
  const id=useId()
  const {axis,moving:inTurn,angle}=rotation(move??'M')
  const moving=(p:Vec)=>!!move && inTurn(p)
  const spin=(v:Vec,t:number)=>rotate(v,axis,angle*t)
  const projected=(p:Vec)=>moving(p)?spin(p,progress):p
  const indexTargets=new Set(targets)
  const seeThrough=aids.xray && targets.length>0
  // A turn creates three parallel slabs. Draw the far slab first, then sort
  // cubies within each slab. No WebGL or network assets are required.
  const sorted=cube.map(q=>({q,p:projected(q.p)})).sort((a,b)=>
    (seeThrough?Number(indexTargets.has(a.q.id))-Number(indexTargets.has(b.q.id)):0)
    || (move?(a.p[axis]-b.p[axis])*eye[axis]:0)
    || dot(a.p,eye)-dot(b.p,eye))
  const turnable=onTurn && (!move || progress===0)
  function down(e:PointerEvent<SVGSVGElement>) {
    if (drag.current || e.button!==0 || !onCamera&&!onTurn&&!onPick) return
    const el=e.target as SVGElement
    const p=turnable && el.dataset.piece ? find(cube,el.dataset.piece).p : null
    drag.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,cam:camera,
      pick:onPick&&el.dataset.piece?{id:el.dataset.piece,face:el.dataset.face as Face}:undefined,
      sticker:p?{p,f:el.dataset.face as Face}:undefined}
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  function track(e:PointerEvent<SVGSVGElement>) {
    const d=drag.current
    if (!d || e.pointerId!==d.pointer) return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(d.pick) {
      if(Math.hypot(dx,dy)<7)return
      d.pick=undefined
    }
    if (d.sticker && onTurn) {
      if(Math.hypot(dx,dy)<18)return
      const {p,f}=d.sticker
      const n=normals[f], touch=plus(p,scale(n,.5))
      // Compare the finger's direction to the projected tangent on the touched face.
      const options=layerNames.flatMap(layer=>{
        const [axis,row,sign]=layers[layer]
        if(n[axis] || p[axis]!==row)return []
        const tangent=cross(axisVector(axis),touch)
        const u=dot(tangent,right),v=-dot(tangent,up)
        const score=(dx*u+dy*v)*sign/(Math.hypot(u,v)||1)
        return [{move:(score>0?layer:layer+"'") as Move,score:Math.abs(score)}]
      })
      const choice=options.sort((a,b)=>b.score-a.score)[0]
      if(choice)onTurn(choice.move)
      drag.current=null
    } else onCamera?.([d.cam[0]-dx*.5,Math.max(-89,Math.min(89,d.cam[1]+dy*.5))])
  }
  const trajectory = move && aids.trail && targets.length
    ? targets.map(t=>find(cube,t)).find(q=>moving(q.p)&&q.id.length>1) : undefined
  function arc(p:Vec) {
    const center=scale(p,1.4)
    const points=Array.from({length:33},(_,i)=>xy(spin(center,i/32)))
    const path='M'+points.map(asPoint).join('L')
    const start=points[0]
    return <g pointerEvents="none">
      <circle cx={start[0]} cy={start[1]} r="17" fill="#fff" fillOpacity=".22" stroke="#fff" strokeWidth="2" strokeDasharray="4 4"/>
      <path d={path} fill="none" stroke="white" strokeWidth="7" opacity=".85"/>
      <path d={path} fill="none" stroke="#08786c" strokeWidth="3.2" markerEnd={`url(#arrow${id})`} strokeLinecap="round"/>
    </g>
  }
  const labeled=aids.labels && callouts && !small ? targets.filter(t=>t.length===2||t.length===3) : []
  const labels=labeled.slice(0,2).map(t=>{
    const pos=projected(find(cube,t).p)
    const [x,y]=xy(scale(pos,1.34))
    const side=x<310?-1:1
    const minY=axes&&side<0?165:49
    return {t,x,y,side,minY,cx:310+side*246,cy:Math.max(minY,Math.min(390,y+(y<216?-32:32))),
      visible:dot(pos,eye)>=-.32||seeThrough}
  }).filter(l=>l.visible)
  if(labels.length===2&&labels[0].side===labels[1].side&&Math.abs(labels[0].cy-labels[1].cy)<42) {
    const [top,bottom]=labels.sort((a,b)=>a.y-b.y)
    top.cy=Math.max(top.minY,(top.cy+bottom.cy)/2-21)
    bottom.cy=top.cy+42
  }
  return <div className={'cube'+(small?' small':'')} role="img"
    aria-label={axes?'三阶魔方，拖动观察角度。方向轴：'+axes.map(a=>a.label).join('、'):'三阶魔方示意图'}>
  <svg viewBox={small?'76 3 468 432':'0 0 620 440'} overflow="visible"
    onPointerDown={down} onPointerMove={track}
    onPointerUp={e=>{
      const d=drag.current
      if(d?.pointer!==e.pointerId)return
      if(d.pick&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)onPick?.(d.pick.id,d.pick.face)
      drag.current=null
    }} onPointerCancel={()=>drag.current=null}>
    <defs>
      <marker id={`arrow${id}`} markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
        <path d="M0 0L6 3.5L0 7L1.4 3.5Z" fill="#08786c" stroke="white" strokeWidth=".4"/>
      </marker>
      <radialGradient id={`shade${id}`}><stop stopColor="#163c39" stopOpacity=".22"/><stop offset="1" stopColor="#163c39" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="310" cy="394" rx="160" ry="23" fill={`url(#shade${id})`}/>
    {sorted.map(({q,p})=>{
      const active=indexTargets.has(q.id)
      const muted=aids.focus && targets.length>0 && !active
      const motion=moving(q.p)
      const orient=(v:Vec)=>motion?spin(v,progress):v
      const stickers=Object.entries(q.stickers) as [Face,Vec][]
      return <g key={q.id||'core'} opacity={seeThrough&&!active ? .1 : 1}>
        {faces.map(f=>{
          const normal=normals[f],n=orient(normal)
          if(dot(n,eye)<.001)return null
          const u=orient(axisVector((normal.findIndex(Boolean)+1)%3)),v=cross(n,u)
          const center=plus(p,scale(n,.5))
          const square=(size:number,r:number)=>tile([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
            xy(plus(center,plus(scale(u,a*size),scale(v,b*size))))),r)
          const sticker=stickers.find(([,s])=>dot(s,normal)===1)
          const color=sticker && scheme[sticker[0]]
          const [x,y]=xy(center)
          const edge=motion && aids.trail
          // EO is defined on the outward top/bottom sticker at a whole turn,
          // never by the current centre. The outlined middle slots stay fixed.
          const eo=aids.eo&&active&&q.id.length===2&&Math.abs(n[1])>.999
          const good=sticker?.[0]==='U'||sticker?.[0]==='D'
          return <g key={f}>
            <path d={square(.5,.08)} fill="#202c32" stroke="#18262d" strokeWidth="1.1"/>
            {color && <>
              <path d={square(.457,.14)} fill={colors[color]} data-piece={q.id} data-face={f}
                stroke={active&&aids.focus?'#fff':edge?'#78fae4':'#ffffff40'} strokeWidth={edge||active&&aids.focus?2:1}/>
              <path d={square(.45,.14)} fill={muted?'#dde7e6':'#102e45'} className={muted?'sticker-veil':undefined}
                opacity={muted ? .77 : .10*(1-n[1])} pointerEvents="none"/>
              {selected?.includes(q.id)&&<g pointerEvents="none" data-picked={q.id}>
                <path d={square(.395,.14)} fill="none" stroke="white" strokeWidth="7"/>
                <path d={square(.395,.14)} fill="none" stroke="#063e38" strokeWidth="4"/>
              </g>}
              {eo&&Math.abs(p[0])<.01&&<path d={square(.422,.14)} stroke="#0e2437" strokeWidth="3" fill="none" strokeDasharray="6 3" pointerEvents="none"/>}
              {eo&&dot(n,eye)>.19?<g pointerEvents="none" data-eo={good?'good':'bad'}>
                <circle cx={x} cy={y} r="11" fill={good?'#095f56':'#702b32'} stroke="white" strokeWidth="1.6"/>
                <text x={x} y={y+6} textAnchor="middle" fontSize="18" fill="white">{good?'✓':'×'}</text>
              </g>:aids.labels && active && dot(n,eye)>.32 && <text pointerEvents="none" x={x} y={y+5.5} textAnchor="middle" fontSize="16" fontWeight="700"
                fill={['白','黄','橙'].includes(color)?'#162b3c':'white'}>{color}</text>}
            </>}
          </g>
        })}
      </g>
    })}
    {trajectory && arc(trajectory.p)}
    {labels.map(({t,x,y,side,cx,cy})=>{
      return <g key={t} pointerEvents="none">
        <path d={`M${cx} ${cy}H${cx-side*46}L${x} ${y}`} stroke="white" strokeWidth="4" fill="none"/>
        <path d={`M${cx} ${cy}H${cx-side*46}L${x} ${y}`} stroke="#257b72" strokeWidth="1.6" fill="none"/>
        <circle cx={x} cy={y} r="4.5" fill="#008676" stroke="white" strokeWidth="2"/>
        <rect x={cx-32} y={cy-17} width="64" height="34" rx="17" fill="white" stroke="#c5dcd7"/>
        <text x={cx} y={cy+5.5} textAnchor="middle" fill="#146558" fontWeight="600" fontSize="16">{t.length===2?'棱块':'角块'}</text>
      </g>
    })}
  </svg>
  {axes&&<Compass axes={axes}/>}
  </div>
}
