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
          <h3>三步看懂示范</h3><p>点播放看整段动画，点动作卡可单步细看；拖动时间轴能停在半手之间。虚线圈是块的起点，箭头是转动方向。在屏幕上拖动魔方只换观察视角，不会改变字母含义。</p>
          <h3>拿手里的真魔方跟练</h3><p>新手课可以直接拿任意打乱的真魔方，展开「我的实物不一样」按你手里的位置一步步走；也可以点「实物跟练」全流程跟转。如果想和屏幕示例完全同步，从六面复原态按摆题动画摆出来即可。</p>
          <h3>自己动手练</h3><p>点「自己练」可以在网页魔方上亲自拧（支持点按钮或直接拖贴纸），也可以在演示停点接管并尝试新路线。想检验掌握程度，去「实战练习」做分步专项或独立还原。</p>
          <h3>就地速查与进阶</h3><p>忘记公式或转动字母时，直接点顶栏右上角的「速查」抽屉，不用离开当前页面。学到进阶阶段，先在脑中预判下一手会把目标带去哪，再点播放核对。</p>
          <h3>转动记号口诀</h3><p>U 顶、D 底、L 左、R 右、F 前、B 后。正对那一面看：单字母顺时针 90°，加 ′ 逆时针 90°，加 2 转半圈（180°）。</p>
          <p><b>中层 (M)</b>：夹在左右两桥之间，口诀是「<b>M 前面往下滚，M′ 前面往上勾</b>」。<b>右两层 (r)</b>：右层连同中层一起转。<b>整颗旋转 (z)</b>：正对前面像转方向盘一样整体转 90°。快捷键：空格播放/暂停，左右键逐手进退；练习时按字母键转层，Shift + 字母逆转。</p>
        </div>:<>
          <p>按你习惯的底色和左面颜色选好持方，全站 3D 模型、图解、公式和提示都会自动换色。</p>
          {midSetup&&(draft.D!==scheme.D||draft.L!==scheme.L)&&
            <p className="feedback">换色会保留网页的摆题进度。如果手里已经跟转了一半，请先复原再按新持方重新摆题。</p>}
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
