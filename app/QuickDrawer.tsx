import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Compass, Play, X } from 'lucide-react'
import { at, timeline, type Scheme } from './cube'
import { routeOf, startOf } from './course'
import { cmll } from './cmll'
import { axisCard, backSwap, frontSwap } from './lse'
import { shapes, type Shape } from './cornerStudy'
import { describeMove } from './setup'
import { CubeView, home, type Camera } from './CubeView'
import { Transport } from './CubeControls'
import { usePlayer } from './player'
import './quickDrawer.css'

export type DrawerTab='cmll'|'lse'|'notation'
type DrawerApi={open:(tab?:DrawerTab)=>void}
export const QuickDrawerContext=createContext<DrawerApi>({open:()=>{}})
export const useQuickDrawer=()=>useContext(QuickDrawerContext)

const notationRows=[
  ['U / D','顶层 / 底层','从正对那一面看：单字母顺时针转 90°，加 ′ 逆时针转 90°，加 2 转半圈（180°）。'],
  ['L / R','左层 / 右层','左层 (L) 与右层 (R) 分别控制左桥和右桥所在的一侧。'],
  ['F / B','前层 / 后层','正对着你的是前层 (F)，背对你的是后层 (B)。'],
  ["M / M' / M2",'中层 (M)','夹在左右两桥之间的中间竖层。口诀：M 前面往下滚，M′ 前面往上勾，M2 转半圈。'],
  ["r / r'",'右两层（宽转）','小写 r 表示右层连同中层一起转（等同于 R + M′），左桥不动。'],
  ["z / z'",'整颗魔方旋转','面对前面像转方向盘一样整体转 90°（z 顺时针，z′ 逆时针），不拆任何块。'],
] as const

const cardOrder:[string,Shape,string][]=[
  ['o-s','S','小鱼 (S)'],
  ['o-as','AS','反小鱼 (AS)'],
  ['o-h','H','双车灯 (H)'],
  ['o-pi','Pi','单车灯 (Pi)'],
  ['o-u','U','U 类（都朝左）'],
  ['o-t','T','T 类（一前一后）'],
  ['o-l','L','L 类（斜对角）'],
  ['j','J','邻角换 (J-perm)'],
  ['y','Y','对角换 (Y-perm)'],
]

function MiniDemo({scheme,cardId}:{scheme:Scheme;cardId:string}) {
  const cards=useMemo(()=>cmll(scheme).filter(u=>u.topic==='cards'),[scheme])
  const unit=cards.find(u=>u.id===cardId)??cards[0]
  const moves=useMemo(()=>routeOf(unit),[unit])
  const frames=useMemo(()=>timeline(startOf(unit),moves),[unit,moves])
  const p=usePlayer(moves,520)
  const [camera,setCamera]=useState<Camera>(home)
  const scene=at(frames,moves,p.time)
  return <div className="qd-demo">
    <div className="qd-stage">
      <CubeView small cube={scene.cube} move={scene.move} progress={scene.progress}
        scheme={scheme} camera={camera} onCamera={setCamera} callouts={false}
        targets={unit.targets} aids={{focus:true,trail:true,labels:false,xray:false}}/>
    </div>
    <p className="qd-caption">{scene.move?<><b>{scene.move}</b> · {describeMove(scene.move)}</>:'已播放完成，可点重播再看一遍'}</p>
    <Transport p={p} moves={moves} showMoves/>
  </div>
}

function QuickDrawerBody({scheme,tab,setTab,onClose}:{
  scheme:Scheme
  tab:DrawerTab
  setTab:(t:DrawerTab)=>void
  onClose:()=>void
}) {
  const [activeCard,setActiveCard]=useState<string>('o-s')
  const cards=useMemo(()=>cmll(scheme).filter(u=>u.topic==='cards'),[scheme])

  return <div className="qd-body">
    <div className="row qd-head">
      <div>
        <span className="qd-eyebrow">就地速查 · 不离开当前页面</span>
        <h2 id="qd-title">{tab==='notation'?'转动记号速查':'常用公式速查'}</h2>
      </div>
      <button className="icon" type="button" aria-label="关闭速查" onClick={onClose}><X/></button>
    </div>
    <div className="segment qd-tabs" role="tablist" aria-label="速查分类">
      <button type="button" role="tab" aria-selected={tab==='cmll'} aria-pressed={tab==='cmll'}
        onClick={()=>setTab('cmll')}><BookOpen/>顶角 7+2</button>
      <button type="button" role="tab" aria-selected={tab==='lse'} aria-pressed={tab==='lse'}
        onClick={()=>setTab('lse')}><Play/>最后六棱</button>
      <button type="button" role="tab" aria-selected={tab==='notation'} aria-pressed={tab==='notation'}
        onClick={()=>setTab('notation')}><Compass/>转动记号</button>
    </div>

    {tab==='cmll'&&<div className="qd-section">
      <p className="qd-hint">当前顶色为 <b>{scheme.U}</b>。点任意一张卡片，下方就能直接慢放手法，不用跳去公式页。</p>
      <div className="qd-cards">
        {cardOrder.map(([id,shape,label])=>{
          const unit=cards.find(u=>u.id===id)
          if(!unit)return null
          return <button type="button" key={id} className="qd-card" aria-pressed={activeCard===id}
            onClick={()=>setActiveCard(id)}>
            <b>{label}</b>
            <code>{routeOf(unit).join(' ')}</code>
            <small>{shapes[shape].look}</small>
          </button>
        })}
      </div>
      <MiniDemo key={activeCard+scheme.D+scheme.L} scheme={scheme} cardId={activeCard}/>
      <div className="qd-foot">
        <a href="#cards" onClick={onClose}>打开完整公式速查页 →</a>
        <a href="#full" onClick={onClose}>进阶 · 42 式 CMLL →</a>
      </div>
    </div>}

    {tab==='lse'&&<div className="qd-section">
      <p className="qd-hint">当前上下色为 <b>{scheme.U} / {scheme.D}</b>。六棱阶段只用顶层 (U) 和中层 (M)，不会破坏双桥。</p>
      <div className="qd-list">
        <article className="qd-item">
          <b>EO · 翻好 4 条坏棱（标准一步）</b>
          <code>M′ 或 M</code>
          <p>先把 4 条坏棱凑进中间一列（上前、上后、下前、下后），再转一次中层 90° 即可一次翻正。</p>
        </article>
        <article className="qd-item">
          <b>EO · 全是好棱，但顶中心不是 {scheme.U}/{scheme.D}</b>
          <code>{axisCard.join('　/　')}</code>
          <p>整组做完会把中心调回上下轴，同时保持六棱方向全好。</p>
        </article>
        <article className="qd-item">
          <b>UL/UR · 藏棱到空底位（借底交换）</b>
          <code>前列：{frontSwap}　｜　后列：{backSwap}</code>
          <p>先把一条左右顶棱调到上前或上后，用对应交换组藏到底下，不破坏已经翻正的方向。</p>
        </article>
        <article className="qd-item">
          <b>EP · 排好最后四棱（中心先用 M2 对齐）</b>
          <code>正上方：先换列再 U2　｜　斜上方：先 U2 再换列</code>
          <p>确认顶中心回到 {scheme.U} 后，先送下前 ({scheme.D}{scheme.F}) 棱，再送下后 ({scheme.D}{scheme.B}) 棱。</p>
        </article>
      </div>
    </div>}

    {tab==='notation'&&<div className="qd-section">
      <p className="qd-hint">当前持方：<b>{scheme.D}底 · {scheme.L}左 · {scheme.F}前</b>（顶色 {scheme.U}）。拖动魔方只换观察视角，不改变字母含义。</p>
      <div className="qd-list">
        {notationRows.map(([code,name,desc])=><article className="qd-item" key={code}>
          <div className="row"><b>{name}</b><code>{code}</code></div>
          <p>{desc}</p>
        </article>)}
      </div>
    </div>}
  </div>
}

export function QuickDrawer({scheme,open,tab,setTab,onClose}:{
  scheme:Scheme
  open:boolean
  tab:DrawerTab
  setTab:(t:DrawerTab)=>void
  onClose:()=>void
}) {
  const dialogRef=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=dialogRef.current
    if(!el)return
    if(open&&!el.open)el.showModal()
    if(!open&&el.open)el.close()
  },[open])

  return <dialog ref={dialogRef} className="quick-drawer" aria-labelledby="qd-title"
    onClose={onClose}
    onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    {open&&<QuickDrawerBody scheme={scheme} tab={tab} setTab={setTab} onClose={onClose}/>}
  </dialog>
}
