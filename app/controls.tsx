import { useContext, useRef, useState } from 'react'
import { CourseNav, CurrentPath } from './CourseNav'
import { useQuickDrawer } from './QuickDrawer'
import { BookMarked, Check, ChevronDown, CircleHelp, X } from 'lucide-react'
import { colors, directions, faces, schemes, standard, type Scheme, type Color } from './cube.ts'
export {Transport,Manual} from './CubeControls'

export function Dot({color}:{color:Color}) {
  return <span aria-hidden className="dot" style={{backgroundColor:colors[color]}}/>
}
export function Header({scheme,change,pause,midSetup=false,title='左桥 · 角棱配对'}:{
  scheme:Scheme,change:(s:Scheme)=>void,pause:()=>void,midSetup?:boolean,title?:string
}) {
  const [draft,setDraft]=useState(scheme)
  const [help,setHelp]=useState(false)
  const modal=useRef<HTMLDialogElement>(null)
  const drawer=useQuickDrawer()
  const page=useContext(CurrentPath).split('/')[0]
  const active=page==='full'||page==='cards'||page==='solve'||page==='examples'||page==='lab'?'cards':
    page==='challenge'||page==='drill'||page==='solo'?'drill':
    page==='me'||page==='home'?page:'courses'
  function open(showHelp:boolean) {
    pause();setDraft(scheme);setHelp(showHelp);modal.current?.showModal()
  }
  function openQuick() {
    pause()
    drawer.open(page==='eo'||page==='lr'||page==='ep'?'lse':page==='basics'?'notation':'cmll')
  }
  return <>
    <header><div className="wrap bar">
      <a href="#home" className="brand"><img src={new URL('./cube.svg',import.meta.url).href} alt=""/>桥式自习室</a>
      <nav className="site-nav" aria-label="主导航">
        {[['courses','学习课程'],['drill','实战练习'],['cards','公式与工具'],['me','我的学习']].map(([key,text])=>
          <a key={key} href={'#'+key} aria-current={active===key?'page':undefined}>{text}</a>)}
      </nav>
      <span className="sr-only">{title}</span>
      <button type="button" className="quick-btn" onClick={openQuick} aria-label="公式与记号速查"><BookMarked/><span>速查</span></button>
      <button className="config" onClick={()=>open(false)} aria-label={`设置持方，当前${scheme.D}底、${scheme.L}左`}>
        <Dot color={scheme.D}/>{scheme.D}底 <Dot color={scheme.L}/>{scheme.L}左<ChevronDown/>
      </button>
      <button className="help" onClick={()=>open(true)} aria-label="使用说明"><CircleHelp/><span>使用说明</span></button>
    </div></header>
    <dialog ref={modal} aria-labelledby="dialog-title" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
      <div className="dialog-body">
        <div className="row"><h2 id="dialog-title">{help?'怎样上这节课':'设置持方'}</h2>
          <button className="icon" aria-label="关闭" onClick={()=>modal.current?.close()}><X/></button></div>
        {help?<div className="guide">
          <h3>看懂这一手</h3><p>点播放看完整示范，点动作卡可单看一手或一组；整解中点一组可回到组首。拖时间轴可以停在半路。虚线圈是起点，箭头表示转动方向。拖动魔方只改变视角，不改变持方。</p>
          <h3>拿实物跟练</h3><p>新手课可以用自己的乱方，展开「我的实物不一样」按位置判断。想和动画完全一致，从六面复原开始摆题。整解对比有独立的打乱持方，请按画面提示拿好。回来时先核对实物再继续。</p>
          <h3>自己试</h3><p>从题面独立练习，或接管演示的最近整步试一条新路。接管属于探索，不计入独立成绩。用按钮转层，或切换到「拖贴纸」。回演示后仍可继续本次尝试。</p>
          <h3>实验与训练</h3><p>在实验室点贴纸选择或追踪一枚块，拖动只改变镜头。想检验自己是否会了，到专项训练换一题。记录和收藏只保留在当前浏览器。</p>
          <h3>进阶教学</h3><p>先说出下一手会把目标带到哪里，再看动画核对。实物可口答，网页不读取手里的魔方。预测练习不计入独立整解。</p>
          <h3>记号速查</h3><p>U 顶、D 底、L 左、R 右、F 前、B 后。正对该面时，单字母是顺时针 90°，′ 是逆时针，2 是半圈。M 是左右之间的中层，跟 L 同向；E 跟 D，S 跟 F。</p>
          <p>r 表示右边两层同转，z 是面向正面转动整颗魔方。键盘：演示中空格播放或暂停，左右键逐手进退；练习中按单层名字母转动，Shift 加字母逆转。</p>
        </div>:<>
          <p>按你平常解魔方的拿法选两面。其他颜色自动确定，镜头和手顺不变。</p>
          {midSetup&&(draft.D!==scheme.D||draft.L!==scheme.L)&&
            <p className="feedback">换色会保留网页的摆题进度。已跟转的实物不能只换个拿法，请还原后按新持方重新摆题。</p>}
          <div className="presets">
            <button onClick={()=>setDraft(standard)}>原教程 · 红底白左</button>
            <button onClick={()=>setDraft(schemes.find(s=>s.D==='白'&&s.L==='绿')!)}>白底 · 绿左</button>
          </div>
          {(['D','L'] as const).map(role=><div key={role}>
            <h3>{role==='D'?'底面颜色':'左桥颜色'}</h3>
            <div className="palette">{(Object.keys(colors) as Color[]).map(c=>{
              const next=role==='D'?schemes.find(s=>s.D===c&&s.L===draft.L)??schemes.find(s=>s.D===c):schemes.find(s=>s.D===draft.D&&s.L===c)
              return <button key={c} disabled={!next} aria-pressed={draft[role]===c} onClick={()=>next&&setDraft(next)}><Dot color={c}/>{c}</button>
            })}</div>
          </div>)}
          <div className="face-list">{faces.map(f=><div key={f}>{directions[f]}<Dot color={draft[f]}/>{draft[f]}</div>)}</div>
          <button className="primary" onClick={()=>{change(draft);modal.current?.close()}}><Check/>应用持方</button>
        </>}
      </div>
    </dialog>
    <CourseNav/>
  </>
}
