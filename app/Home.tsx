import { useState } from 'react'
import { ArrowRight, BookOpen, ChevronRight, Focus, Orbit, ScanEye, Target, Trophy } from 'lucide-react'
import { CubeView, type Camera } from './CubeView'
import { apply, colors, solved, type Scheme } from './cube.ts'
import { submissions, levels } from './progress'
import { titles } from './catalog'
import { studyItems } from './study'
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

const helpLinks=[
  ['忘记目标','回看六个阶段','#basics',Target],
  ['找不到块','跟踪一对角棱','#pair/intro',Focus],
  ['认不出情况','辨认顶角朝向','#cmll',ScanEye],
  ['忘了公式','翻看公式卡','#cards',BookOpen],
] as const

const phases=[
  ['准备', [['#basics','持方与记号'],['#pair/intro','角棱配对'],['#pair/alpha','甲乙对照']]],
  ['搭双桥', [['#fb','左桥','FB'],['#sb','右桥','SB']]],
  ['复原顶角', [['#cmll','顶角朝向与排列','CMLL'],['#cards','入门 7 + 2'],['#full','完整 42 式']]],
  ['最后六棱', [['#eo','六棱方向','EO'],['#lr','左右顶棱','LR'],['#ep','最后四棱','EP']]],
  ['理解与训练', [['#examples','整解示例'],['#lab','原理实验室'],['#drill','专项与错题']]],
  ['进阶教学', [['#advanced','选一个卡点'],['#advanced/eo','预看左右顶棱'],['#advanced/blocks','搭桥预判'],
    ['#advanced/corners','顶角与手法'],['#advanced/edges','进阶六棱','EOLR']]],
] as const

const outcomes=[['guided','跟做'],['helped','提示后'],['alone','独立'],['review','复练']] as const

export function Home({scheme,resume,stats,clear}:{
  scheme:Scheme
  resume?:{href:string;label:string}
  stats:{guided:number;helped:number;alone:number;review:number}
  clear:()=>void
}) {
  function confirmClear() {
    if(window.confirm('清除本机的进度、实验、收藏、错题记录和进阶笔记？此操作无法撤销，持方设置会保留。'))clear()
  }
  const recent=submissions().slice(0,5)
  const due=studyItems().filter(i=>i.due<=Date.now()).length
  return <main className="wrap roux-home">
    <div className="home-sheet">
      <section className="home-intro" aria-label="桥式入门">
        <div className="home-copy">
          <div className="home-method">ROUX <span>三阶魔方桥式解法</span></div>
          <h1>从<em>两座桥</em>，到六面复原</h1>
          <p>先在左右两侧各搭一座 1 × 2 × 3 的桥，<br/>再复原顶角，最后处理剩下的六条棱。</p>
          <div className="home-actions">
            <a href="#solve/setup">开始整解跟练 <ArrowRight/></a>
            {resume?<a href={resume.href}>继续学习 · {resume.label}<ChevronRight/></a>
              :<a href="#basics">从基础开始 <ChevronRight/></a>}
          </div>
        </div>
        <BlockModel scheme={scheme}/>
      </section>
      <nav className="home-help" aria-label="学习自诊断">
        <h2>卡在哪里？</h2>
        {helpLinks.map(([problem,action,href,Icon])=><a key={href} href={href}>
          <Icon/><span>{problem}<small>{action} <ChevronRight/></small></span>
        </a>)}
      </nav>
    </div>

    <div className="home-details">
      <section className="home-map">
        <h2>课程地图</h2>
        <ol>
          {phases.map(([phase,lessons],i)=><li key={phase}>
            <h3><span>0{i+1}</span>{phase}</h3>
            <div>{lessons.map(([href,label,code])=><a key={href} href={href}>
              {label}{code && <small>{code}</small>}<ChevronRight/>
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
        <a href="#drill"><Target/>{due?`${due} 道待复习`:'按知识点练习'}<ArrowRight/></a>
        <a href="#challenge"><Trophy/>独立挑战 <ArrowRight/></a>
        <button type="button" onClick={confirmClear}>清除学习记录</button>
      </section>
    </div>
  </main>
}
