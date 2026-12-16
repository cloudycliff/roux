import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronDown, CircleHelp, Pause, Play, Redo2, Repeat, Rewind, RotateCcw, StepBack, StepForward, Undo2, X } from 'lucide-react'
import { colors, directions, faces, layerNames, schemes, standard, type Scheme, type Color, type Move } from './cube.ts'
import type { Player } from './player.ts'

export function Dot({color}:{color:Color}) {
  return <span aria-hidden className="dot" style={{backgroundColor:colors[color]}}/>
}
export function Header({scheme,change,pause,midSetup=false,title='左桥 · 角棱配对'}:{
  scheme:Scheme,change:(s:Scheme)=>void,pause:()=>void,midSetup?:boolean,title?:string
}) {
  const [draft,setDraft]=useState(scheme)
  const [help,setHelp]=useState(false)
  const modal=useRef<HTMLDialogElement>(null)
  const page=window.location.hash.slice(1).split('/')[0]||'home'
  const active=page==='full'?'cards':
    ['home','solve','cards','challenge','lab','drill','examples','advanced'].includes(page)?page:'basics'
  function open(showHelp:boolean) {
    pause();setDraft(scheme);setHelp(showHelp);modal.current?.showModal()
  }
  return <>
    <header><div className="wrap bar">
      <a href="#home" className="brand"><img src={new URL('./cube.svg',import.meta.url).href} alt=""/>桥式自习室</a>
      <nav className="site-nav" aria-label="主导航">
        {[['home','学习地图'],['solve','完整复原'],['basics','入门课程'],['examples','整解示例'],['advanced','进阶教学'],['lab','原理实验室'],['drill','专项训练'],['cards','公式速查'],['challenge','独立挑战']].map(([key,text])=>
          <a key={key} href={'#'+key} aria-current={active===key?'page':undefined}>{text}</a>)}
      </nav>
      <span className="sr-only">{title}</span>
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
          <h3>拿实物跟练</h3><p>从复原态跟转，摆到题面就停。整解使用独立的打乱持方，请按画面提示拿好。切题后本机保留整步，回来时先核对实物再继续。</p>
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
  </>
}

export function Transport({p,moves}:{p:Player,moves:Move[]}) {
  const percent=100*p.time/p.end
  return <div className="transport">
    <div className="scrub">
      <div className="track"><div style={{width:`${percent}%`}}/>
        {moves.slice(1).map((_,i)=><i key={i} style={{left:`${100*(i+1)/p.end}%`}}/>)}
      </div>
      <input aria-label="转动时间轴" type="range" min="0" max={p.end} step=".001" value={p.time}
        onPointerDown={p.pause} onChange={e=>p.seek(Number(e.target.value))}/>
    </div>
    <div className="row playback">
      <button className="icon" title="上一手" aria-label="上一手" disabled={p.time===0} onClick={()=>p.step(-1)}><StepBack/></button>
      <button className="play" aria-label={p.playing?'暂停':'播放'} onClick={()=>p.playing?p.pause():p.play()}>
        {p.playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}
      </button>
      <button className="icon" title="下一手" aria-label="下一手" disabled={p.time===p.end} onClick={()=>p.step(1)}><StepForward/></button>
      <span className="count">{Math.max(1,Math.ceil(p.time))} / {p.end} 手</span>
      <button className="icon" title="从当前位置倒放" aria-label="倒放" aria-pressed={p.reverse} onClick={()=>p.reverse?p.pause():p.play(true)}><Rewind/></button>
      <button className="icon" title="循环播放" aria-label="循环播放" aria-pressed={p.loop} onClick={()=>p.setLoop(!p.loop)}><Repeat/></button>
      <label className="speed"><select aria-label="播放速度" value={p.speed} onChange={e=>p.setSpeed(Number(e.target.value))}>
        {[.1,.25,.5,.75,1].map(v=><option key={v} value={v}>{v}×</option>)}
      </select><ChevronDown/></label>
    </div>
  </div>
}

type ManualProps={
  history:Move[], busy:boolean, turn:(m:Move)=>void, undo:()=>void, redo?:()=>void, reset:()=>void,
  back:()=>void, drag:boolean,toggleDrag:()=>void,extended?:boolean,backLabel?:string
}
export function Manual({history,busy,turn,undo,redo,reset,back,drag,toggleDrag,extended,backLabel='回演示'}:ManualProps) {
  const [suffix,setSuffix]=useState<''|"'"|'2'>('')
  useEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]:not(.checkpoint)')||
        (e.target instanceof HTMLElement&&e.target.matches('select,input,textarea')))return
      const layer=layerNames.find(l=>l===e.key.toUpperCase())
      if(layer&&!busy)turn(`${layer}${e.shiftKey?"'":suffix}`)
    }
    window.addEventListener('keydown',handle)
    return ()=>window.removeEventListener('keydown',handle)
  },[busy,turn,suffix])
  return <div className="manual">
    <div className="row">
      <div className="segment">{(['',"'","2"] as const).map((s,i)=>
        <button key={s} aria-pressed={s===suffix} onClick={()=>setSuffix(s)}>{['顺转','逆转','半转'][i]}</button>)}</div>
      <button className="subtle" onClick={toggleDrag}>{drag?'改为转视角':'改为拖贴纸'}</button>
    </div>
    <div className="keys">{(extended?[...layerNames,'r','z'] as const:layerNames).map(l=>
      <button disabled={busy} key={l} onClick={()=>turn(`${l}${suffix}`)}>{l}{suffix}</button>)}</div>
    <div className="row history">
      <span title={history.join(' ')}>{history.length>8?'… ':''}{history.slice(-8).join(' ')||'还没有转动'}</span>
      <button disabled={busy||!history.length} onClick={undo} title="撤销"><Undo2/>撤销</button>
      <button onClick={reset}><RotateCcw/>重试</button>
      <button onClick={back}><ArrowLeft/>{backLabel}</button>
      {redo&&<button disabled={busy} onClick={redo} title="重做"><Redo2/>重做</button>}
    </div>
  </div>
}
