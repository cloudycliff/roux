import { useState } from 'react'
import { ArrowRight, ChevronRight, Orbit, Target, Trophy, ScanLine } from 'lucide-react'
import { CubeView, type Camera } from './CubeView'
import { apply, colors, solved, type Scheme } from './cube.ts'
import { submissions, levels } from './progress'
import { titles } from './catalog'
import { studyItems } from './study'
import { advancedLinks, chapters, finished, insights, lessonNames, lessonUrl, pathway, stages } from './learning'
import './home.css'

// The short solve in the basics course, paused just after both blocks.
const doubleBlock=apply(solved,['M2','U','M2',"U'","M'",'F','U','R',"U'","R'","F'"])
const blocks=solved.filter(({p:[x,y]})=>x!==0 && y<=0).map(piece=>piece.id)
const angles={L:[-38,-26],R:[38,-26]} satisfies Record<'L'|'R',Camera>

function BlockModel({scheme}:{scheme:Scheme}) {
  const [camera,setCamera]=useState<Camera>(angles.L)
  return <figure className="home-model">
    <CubeView cube={doubleBlock} scheme={scheme} progress={0} small callouts={false}
      targets={blocks} aids={{focus:true,xray:false,labels:false,trail:false}}
      camera={camera} onCamera={setCamera}/>
    <figcaption>
      <span><Orbit/>拖动换视角</span>
      {(['L','R'] as const).map(side=><button key={side} type="button"
        aria-pressed={camera===angles[side]} onClick={()=>setCamera(angles[side])}>
        <i aria-hidden style={{backgroundColor:colors[scheme[side]]}}/>
        {side==='L'?'看左桥':'看右桥'}
      </button>)}
    </figcaption>
  </figure>
}

const entries=[
  ['从没还原过魔方','从认块和转第一手开始','#learn/pieces'],
  ['会其他解法，想学桥式','跳过准备，先看完整流程','#learn/map'],
  ['已经会桥式，想提速','练习预判与衔接','#advanced'],
] as const

export function Courses(){
  return <main className="wrap roux-home">
    <h1>学习课程</h1>
    <div className="course-index">
      {stages.map(([href,title,desc],i)=><section className="home-map" key={href}>
        <h2><a href={href}>0{i+1}　{title}<ArrowRight/></a></h2>
        <p>{desc}</p>
        {i<2?(i===0?chapters.slice(0,1):chapters.slice(1)).map(c=>
          <a href={lessonUrl(c.lessons[0])} key={c.title}>{c.title}
            <small>{c.lessons.filter(finished).length} / {c.lessons.length}</small></a>):
          (i===2?insights:advancedLinks).map(([path,label])=><a key={path} href={'#'+path}>{label}</a>)}
        {i===0&&<a href="#basics">选修 · 持方与记号</a>}
        {i===1&&<a href="/prototype.html?solo=1">独立还原 · 实物或网页乱方</a>}
        {i===1&&<a href="/prototype.html">新课试用 · 实物跟练 · 六面还原 <ScanLine/></a>}
      </section>)}
    </div>
  </main>
}

const outcomes=[['guided','跟做'],['helped','提示后'],['alone','独立'],['review','复练']] as const

export function Home({scheme,resume,stats,clear,personal}:{
  scheme:Scheme
  personal:boolean
  resume?:{href:string;label:string}
  stats:{guided:number;helped:number;alone:number;review:number}
  clear:()=>void
}) {
  function confirmClear() {
    if(window.confirm('清除本机的进度、实验、收藏、错题记录和进阶笔记？此操作无法撤销，持方设置会保留。'))clear()
  }
  if(!personal)return <main className="wrap roux-home">
    <div className="home-sheet">
      <section className="home-intro" aria-label="桥式入门">
        <div className="home-copy">
          <div className="home-method">ROUX <span>三阶魔方桥式解法</span></div>
          <h1>从<em>两座桥</em>，到六面复原</h1>
          <p>第一次玩魔方，也可以直接学桥式。<br/>跟着动画转，用手里的魔方一步步核对。</p>
          <div className="home-actions">
            <a href={resume?.href??'#learn/pieces'}>{resume?`继续学习 · ${resume.label}`:'开始第一课'}<ArrowRight/></a>
            <a href="/prototype.html"><ScanLine/>实物跟练 · 六面还原</a>
          </div>
        </div>
        <BlockModel scheme={scheme}/>
      </section>
      <nav className="home-help" aria-label="选择起点">
        {entries.map(([problem,action,href])=><a key={href} href={href}>
          <span>{problem}<small>{action} <ChevronRight/></small></span>
        </a>)}
      </nav>
    </div>
    <a className="text-link" href="#courses">浏览全部课程与原理精讲 →</a>
  </main>
  const recent=submissions().slice(0,5)
  const due=studyItems().filter(i=>i.due<=Date.now()).length
  return <main className="wrap roux-home">
    <h1>我的学习</h1>
    <p>当前持方：{scheme.D}底、{scheme.L}左、{scheme.F}前。可在右上角调整。记录仅保留在这个浏览器。</p>
    {resume&&<div className="home-actions"><a href={resume.href}>继续学习 · {resume.label}<ArrowRight/></a></div>}
    <div className="home-details">
      <section className="home-map">
        <h2>新手课程 · 已自检 {pathway.filter(finished).length} / {pathway.length} 节</h2>
        <ol>
          {chapters.map(({title,lessons},i)=><li key={title}>
            <h3><span>0{i}</span>{title}</h3>
            <div>{lessons.map(id=><a key={id} href={lessonUrl(id)}>
              {lessonNames[id]}{finished(id)&&<small>✓</small>}<ChevronRight/>
            </a>)}</div>
          </li>)}
        </ol>
      </section>
      <section className="home-stats">
        <h2>练习记录</h2>
        <p>本机最近 500 次成功提交，实物由本人核对</p>
        <dl>{outcomes.map(([key,label])=><div key={key}>
          <dt>{label}</dt><dd>{stats[key]}</dd>
        </div>)}</dl>
        {recent.length>0&&<details className="recent">
          <summary>最近提交 · 点选回到原题</summary>
          {recent.map((r,i)=><a key={i} href={'#'+r.path}>
            <b>{titles[r.path.split('/')[0] as keyof typeof titles]} · {levels[r.level]}</b>
            <span>{r.source==='physical'?'实物自评':'网页验证'}{r.cards?' · 查卡':''}{r.strict?' · 全程保护':''}</span>
          </a>)}
        </details>}
        <a href="#drill"><Target/>{due?`${due} 道待复习`:'专项练习与错题'}<ArrowRight/></a>
        <a href="#full">我的顶角公式收藏<ArrowRight/></a>
        <a href="#challenge"><Trophy/>独立挑战 <ArrowRight/></a>
        <button type="button" onClick={confirmClear}>清除学习记录</button>
      </section>
    </div>
  </main>
}
