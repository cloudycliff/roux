import { memo, useState } from 'react'
import { apply, colors, directions, dot, faceOf, position, solved, type Cube, type Face, type Scheme } from './cube'
import type { FullCase } from './fullCmll'
import { contrasts } from './cmllContrasts'

export type Card=FullCase & {start:Cube}
export const corners=['LUF','RUF','RUB','LUB']
const names=['左前','右前','右后','左后']
const slots=corners.map(position)

// Address the visible sticker by *slot* and outward face, never by the piece's home.
function stickers(cube:Cube) {
  return slots.flatMap((p,i)=>{
    const piece=cube.find(q=>dot(q.p,p)===3)!
    return [...corners[i]].map(side=>{
      const role=Object.entries(piece.stickers).find(([,v])=>faceOf(v)===side)![0] as Face
      return {key:i+side,role,side,label:names[i]+directions[side as Face],x:p[0],z:p[2]}
    })
  })
}

export const Diagram=memo(function Diagram({cube,scheme,mark,letters=false,topOnly=false}:{
  cube:Cube;scheme:Scheme;mark?:string[];letters?:boolean;topOnly?:boolean
}) {
  const tiles=stickers(cube)
  const alt=tiles.filter(t=>!topOnly||t.role==='U').map(t=>`${t.label}贴${scheme[t.role]}`).join('，')
  return <svg viewBox="0 0 160 160" className="fc-diagram" role="img" aria-label={`俯视，前面在下。${alt}`}>
    <rect x="21" y="21" width="118" height="118" rx="10" fill="#233c43"/>
    {[[80,42],[42,80],[80,80],[118,80],[80,118]].map(([x,y])=>
      <rect key={x+':'+y} x={x-17} y={y-17} width="34" height="34" rx="5" fill="#d7e2e1"/>)}
    {tiles.map(t=>{
      const h=t.side==='F'||t.side==='B',v=t.side==='L'||t.side==='R'
      const x=80+t.x*(v?70:38),y=80+t.z*(h?70:38)
      const w=v?15:34,b=h?15:34
      const color=scheme[t.role],selected=mark?.includes(t.key)||topOnly&&t.role==='U'
      return <g key={t.key} opacity={mark&&!selected ? 'var(--diagram-dim, .28)' : 1}>
        <rect x={x-w/2} y={y-b/2} width={w} height={b} rx={h||v?3:5}
          fill={topOnly&&!selected?'#d7e2e1':colors[color]} stroke={selected?'#122c33':h||v?'#52666b':'none'} strokeWidth={selected?3:1.5}/>
        {letters&&(!topOnly||selected)&&<text x={x} y={y} textAnchor="middle" dy=".34em" fontSize={h||v?10:14} fontWeight="700"
          fill={color==='蓝'?'white':'#122c33'}>{color}</text>}
      </g>
    })}
    <text x="80" y="155" textAnchor="middle" fontSize="12" fontWeight="700" fill="#426763">前</text>
  </svg>
})

function relation(cube:Cube,a:string,b:string,scheme:Scheme) {
  const tiles=stickers(cube)
  const [x,y]=[a,b].map(key=>tiles.find(t=>t.key===key)!.role)
  const kind=['同色','邻色','对色','邻色'][Math.abs('FRBL'.indexOf(x)-'FRBL'.indexOf(y))]
  return `${scheme[x]}、${scheme[y]} · ${kind}`
}

const otherGroup={O:null,H:'Pi',Pi:'H',U:'T',T:'U',L:'U',S:'AS',AS:'S'}
const difference={
  O:'四角都朝上还不够。四侧各有同色对才能跳过换角，最后按需转 U 接上双桥。',
  H:'都没有顶色朝上。绕侧面数顶色双贴：H 有两对，Pi 只有一对。',
  Pi:'都没有顶色朝上。绕侧面数顶色双贴：Pi 只有一对，H 有两对。',
  U:'把向上的两角放右边。另两张顶色贴都朝左是 U，分朝前后是 T。',
  T:'把向上的两角放右边。另两张顶色贴分朝前后是 T，都朝左是 U。',
  L:'都只有两角朝上。L 分居对角，U 的两角相邻，转顶层也不会改变这个关系。',
  S:'唯一朝上的角都放在左前。看右前角的顶色贴：朝前是 S，朝右是 AS。',
  AS:'唯一朝上的角都放在左前。看右前角的顶色贴：朝右是 AS，朝前是 S。',
}

export const Comparison=memo(function Comparison({item,items,scheme}:{item:Card;items:Card[];scheme:Scheme}) {
  const [cross,setCross]=useState(false)
  const [one,two,a,b,where]=contrasts.find(([x,y])=>x===item.id||y===item.id)!
  const group=otherGroup[item.group]
  const peer=cross?items.find(c=>c.group===group&&c.code===item.code)??items.find(c=>c.group===group)
    :items.find(c=>c.id===(one===item.id?two:one))
  return <section className="fc-compare">
    <div className="fc-row">
      <h2>易混对照</h2>
      <div className="segment">
        <button aria-pressed={!cross} onClick={()=>setCross(false)}>同组辨色</button>
        <button aria-pressed={cross} onClick={()=>setCross(true)}>{group?`对比 ${group}`:'对比跳过'}</button>
      </div>
    </div>
    <p>{cross?difference[item.group]:`按标准起手，只看描边的两贴：${where}。`}</p>
    <div className="fc-pair">
      {[item,peer].map((card,i)=>{
        // Normalize the two fish to the same single up-facing sticker.
        const flip=cross&&card?.group==='AS'
        const cube=flip?apply(card.start,['U2']):card?.start??solved
        return <div key={i}>
          <Diagram cube={cube} scheme={scheme} letters mark={cross?undefined:[a,b]}/>
          {!cross&&<strong>{relation(cube,a,b,scheme)}</strong>}
          {i?<a href={card?'#full/'+card.id:'#cmll/align'}>{card?.title??'跳过换角'} →</a>:<b>{item.title}</b>}
          {flip&&<small>标准图转 U2 后</small>}
        </div>
      })}
    </div>
  </section>
})
