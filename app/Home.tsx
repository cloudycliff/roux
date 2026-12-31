import { useState } from 'react'
import { ArrowRight, ChevronRight, Orbit, Target, Trophy, ScanLine } from 'lucide-react'
import { CubeView, type Camera } from './CubeView'
import { apply, colors, solved, type Scheme } from './cube.ts'
import { submissions, levels } from './progress'
import { titles } from './catalog'
import { studyItems } from './study'
import { advancedLinks, chapters, finished, insights, lessonNames, lessonUrl, pathway, practiceLinks, stages, toolLinks } from './learning'
import { TermTip } from './TermTip'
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
        {side==='L'?'看左桥 (FB)':'看右桥 (SB)'}
      </button>)}
    </figcaption>
  </figure>
}

const entries=[
  ['从零开始，第一次玩魔方','从认块、拿稳魔方和转第一手开始','#learn/pieces'],
  ['会层先或 CFOP，想转学桥式','跳过零基础准备，先看桥式四步全景','#learn/map'],
  ['已经会桥式，想减少停顿提速','按自己的卡点练习预判、手法与 42 式','#advanced'],
] as const

export function Courses(){
  return <main className="wrap roux-home">
    <h1>学习课程</h1>
    <p className="courses-lead">桥式解法按 <TermTip term="fb"/> → <TermTip term="sb"/> → <TermTip term="cmll"/> → <TermTip term="lse"/> 四步完成。按当前水平选一条主线往后学即可，点虚线术语可随时看白话解释。</p>
    <div className="course-index">
      {stages.map(([href,title,desc],i)=><section className="home-map" key={href}>
        <h2><a href={href}>L{i+1} · {title}<ArrowRight/></a></h2>
        <p>{desc}</p>
        {i===0?<>
          {chapters.map((c,ci)=>
            <a href={lessonUrl(c.lessons[0])} key={c.title}>0{ci}　{c.title}
              <small>{c.lessons.filter(finished).length} / {c.lessons.length}</small></a>)}
          <a href="#guided">实物跟练 · 按手里的乱方一步步来 <ScanLine/></a>
          <a href="#basics">选修 · 持方与转动记号</a>
        </>:i===1?insights.map(([path,label])=><a key={path} href={'#'+path}>{label}</a>):
          advancedLinks.map(([path,label])=><a key={path} href={'#'+path}>{label}</a>)}
      </section>)}
    </div>
    <div className="course-extras">
      <section className="home-map">
        <h2><a href="#drill">实战练习<ArrowRight/></a></h2>
        <p>检验自己是否真的会了，支持分步专项、错题复习和整颗独立还原。</p>
        {practiceLinks.map(([path,label])=><a key={path} href={'#'+path}>{label}</a>)}
      </section>
      <section className="home-map">
        <h2><a href="#cards">公式与参考工具<ArrowRight/></a></h2>
        <p>随时查阅公式卡、完整整解案例，或进实验室对照两条走法。</p>
        {toolLinks.map(([path,label])=><a key={path} href={'#'+path}>{label}</a>)}
      </section>
    </div>
  </main>
}

const outcomes=[['guided','跟做完成'],['helped','提示后完成'],['alone','独立解出'],['review','巩固重练']] as const

export function Home({scheme,resume,stats,clear,personal}:{
  scheme:Scheme
  personal:boolean
  resume?:{href:string;label:string}
  stats:{guided:number;helped:number;alone:number;review:number}
  clear:()=>void
}) {
  function confirmClear() {
    if(window.confirm('确定清除本机的学习进度、实验记录、公式收藏、错题与笔记吗？此操作无法撤销，你的持方配色会保留。'))clear()
  }
  if(!personal)return <main className="wrap roux-home">
    <div className="home-sheet">
      <section className="home-intro" aria-label="桥式入门">
        <div className="home-copy">
          <div className="home-method">ROUX <span>三阶魔方桥式解法</span></div>
          <h1>从<em>两座桥</em>，到六面复原</h1>
          <p>零基础也能直接学桥式：先搭左右<TermTip term="fb">两座桥</TermTip>，再还原<TermTip term="cmll">顶角</TermTip>、收好<TermTip term="lse">最后六棱</TermTip>。<br/>按「新手入门 → 原理精通 → 进阶提速」一步步来，不用到处跳转。</p>
          <div className="home-actions">
            <a href={resume?.href??'#learn/pieces'}>{resume?`继续学习 · ${resume.label}`:'开始新手第一课'}<ArrowRight/></a>
            <a href="#guided"><ScanLine/>实物跟练 · 六面还原</a>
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
    <a className="text-link" href="#courses">查看三阶完整课程地图与配套工具 →</a>
  </main>
  const recent=submissions().slice(0,5)
  const due=studyItems().filter(i=>i.due<=Date.now()).length
  return <main className="wrap roux-home">
    <h1>我的学习</h1>
    <p>当前持方：{scheme.D}底、{scheme.L}左、{scheme.F}前（点右上角可随时切换）。学习记录仅保存在当前浏览器。</p>
    {resume&&<div className="home-actions"><a href={resume.href}>继续学习 · {resume.label}<ArrowRight/></a></div>}
    <div className="home-details">
      <section className="home-map">
        <h2>新手入门 · 已完成 {pathway.filter(finished).length} / {pathway.length} 节</h2>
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
        <p>进度自动保存在当前浏览器，实物练习由你自行核对</p>
        <dl>{outcomes.map(([key,label])=><div key={key}>
          <dt>{label}</dt><dd>{stats[key]}</dd>
        </div>)}</dl>
        {recent.length>0&&<details className="recent">
          <summary>最近提交 · 点选回到原题</summary>
          {recent.map((r,i)=><a key={i} href={'#'+r.path}>
            <b>{titles[r.path.split('/')[0] as keyof typeof titles]} · {levels[r.level]}</b>
            <span>{r.source==='physical'?'实物自评':'网页验证'}{r.cards?' · 查过公式':''}{r.strict?' · 全程保护':''}</span>
          </a>)}
        </details>}
        <a href="#drill"><Target/>{due?`${due} 道待复习`:'分步专项与错题'}<ArrowRight/></a>
        <a href="#full">我的 42 式 CMLL 收藏<ArrowRight/></a>
        <a href="#challenge"><Trophy/>网页独立还原挑战 <ArrowRight/></a>
        <button type="button" onClick={confirmClear}>清除学习记录</button>
      </section>
    </div>
  </main>
}
