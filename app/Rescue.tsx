import {GoalCheck} from './GoalCheck'
import {BridgeMatch} from './BridgeMatch'
import { useMemo, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { beginnerCourse, solveSteps, type SolveStep } from './beginner.ts'
import { fishStart, readCorners } from './cmll'
import { Header } from './controls'
import { CornerMatch } from './CornerMatch'
import { route } from './prototype/flow'
import { directions, type Cube, type Scheme } from './cube'
import { lessonNames, lessonUrl, type LessonId } from './learning'
import type { Settings } from './Library'
import { read, record, write, levels, type Level } from './progress'
import { describeMove } from './setup'
import { isEdge } from './edgeStudy'
import { EdgeHelp } from './EdgeHelp.tsx'

function CornerHelp({scheme,unit}:{scheme:Scheme;unit:'orient'|'permute'}){
  const [cube,setCube]=useState<Cube>()
  if(!cube)return <div className="corner-lookup"><CornerMatch scheme={scheme} unit={unit} onPick={setCube}/></div>
  const orient=unit==='orient'
  const {signature,pairs}=readCorners(cube)
  const start=orient?fishStart(signature):null
  const [first,second]=route(unit,cube)
  const prep=first.moves.length===1
  const formula=prep?second:first
  return <div className="corner-lookup">
    <button className="corner-repick" onClick={()=>setCube(undefined)}>← 重新选图</button>
    {!formula.moves.length?<p>{orient?'四个角的'+scheme.U+'色都朝上了，可以看侧面了。':'四面都成对了。只转顶层，让两边的角和下面的桥对齐。'}</p>:<>
      {prep&&<b>先转 {first.moves[0]}，{describeMove(first.moves[0])}。</b>}
      <p>{start?(start.count?'有 '+start.count+' 个角的'+scheme.U+'色朝上。':'四张'+scheme.U+'色贴纸都在侧面。')+'看左前上角的'+scheme.U+'色贴纸，它应该朝'+directions[start.target]+'。现在做一遍小鱼 (S)。':
        pairs.length?'看左面，最上排两头应该是同一种颜色。做一遍邻角换 (J-perm)，把右边两个角换过来。':'保持现在的拿法，先做一遍 J-perm（邻角换）。做完只要能找到一对，就做对了。'}</p>
      <code>{formula.moves.join(' ')}</code>
      <p>{orient?'再数一遍，四个角的'+scheme.U+'色都朝上就可以停了。还有没翻好的角，就重新选图。':
        pairs.length?'再看一圈，四面应该都有一对了。最后只转顶层 (U)，让角和下面的双桥对齐。':'把新出现的一对转到左手边，再做一遍邻角换 (J-perm)，四面就都有一对了。'}</p>
      <a href={orient?'#cards/o-s':'#cards/j'}>慢放{orient?'小鱼 (S)':'邻角换 (J-perm)'} 的手法 →</a>
    </>}
  </div>
}

export function Help({scheme,id}:{scheme:Scheme;id:SolveStep}){
  if(isEdge(id))return <EdgeHelp scheme={scheme} stage={id}/>
  if(id==='orient'||id==='permute')return <CornerHelp scheme={scheme} unit={id} key={id}/>
  const side=id.startsWith('r')?scheme.R:scheme.L
  const depth=id.endsWith('b')?scheme.B:scheme.F
  return <>
    {id==='ld'||id==='rd'?
      <p>沿顶层、腰部、底层各找四个棱位。只找同时有{side}和{scheme.D}的那一枚。如果它已在正确位置，但{side}朝下，仍要取出再送回。</p>:
      <p>先找{side}{depth}棱，再找多了{scheme.D}色的那个角。两块贴在一起但共同颜色没有对齐时，要先分开。位置没错、方向错了也一样。</p>}
    {(id==='lf'||id==='insert')&&<p>这里会把「配对」和「送进去」一起做完。如果左前两块已经归位，直接接到左后。</p>}
    <BridgeMatch scheme={scheme} stage={id==='insert'?'lf':id}/>
  </>
}

export function Rescue({scheme,id,pause}:{scheme:Scheme;id:LessonId;pause:()=>void}){
  const [loaded,setLoaded]=useState(false)
  const stage=solveSteps.find(s=>s===id)
  return <details className="rescue">
    <summary onClick={()=>{pause();setLoaded(true)}}>我的实物不一样{isEdge(id)&&'，按图选择'}</summary>
    {!isEdge(id)&&<p>不用先复原。保持{scheme.D}底、{scheme.L}左、{scheme.F}前，按你手里的位置判断，不要照抄示例。</p>}
    {stage&&loaded?<Help scheme={scheme} id={stage}/>:!stage&&<a href="#learn/solo">从自己的乱方开始 →</a>}
  </details>
}

const tasks=solveSteps.filter(id=>id!=='lf')
const key='learn/solo'
export function Solo({scheme,change}:Settings){
  const course=useMemo(()=>beginnerCourse(scheme),[scheme])
  const [index,setIndex]=useState(()=>{
    const i=read<number>('own.step')
    return i!==undefined&&Number.isInteger(i)&&tasks[i]?i:0
  })
  const [result,setResult]=useState(()=>{
    const level=read<Level>('own.result')
    return level==='alone'||level==='helped'?level:undefined
  })
  const [helped,setHelped]=useState(()=>read('help.'+key)===true)
  const [outsideHelp,setOutsideHelp]=useState(()=>read('own.outside')===true)
  const id=tasks[index]
  const cards=read('cards.'+key)===true
  function markHelp(){
    setHelped(true)
    write('help.'+key,true)
  }
  function select(i:number){
    setIndex(i);write('own.step',i)
  }
  function submit(){
    if(result)return
    const level=helped||cards||outsideHelp?'helped':'alone'
    record({path:key,level,source:'physical',cards})
    setResult(level);write('own.result',level);write('done.solo',true)
  }
  function fresh(){
    select(0);setResult(undefined);setHelped(false);setOutsideHelp(false)
    for(const k of ['own.result','own.outside','help.'+key,'cards.'+key])write(k,undefined)
  }
  return <><Header scheme={scheme} change={change} title="独立还原" pause={()=>{}}/>
    <main className="wrap beginner" data-lesson="solo">
      <div className="lesson-heading">
        <small>新手入门　/　第 7 章 · 独立还原</small>
        <h1>{lessonNames.solo}</h1>
        <nav className="solo-mode-switch" aria-label="切换真魔方或网页魔方">
          <a href="#learn/solo" aria-current="page">手里的真魔方（分步自检）</a>
          <a href="#challenge">网页虚拟魔方（随机打乱）</a>
        </nav>
        <p>拿一颗没跟过示例的实物，按 {scheme.D}底、{scheme.L}左、{scheme.F}前 拿稳。先自己做，每完成一段再对照目标图核对。</p>
      </div>
      <section className="panel own-solve">
        {result?<>
          <h2>{levels[result]} · 实物自评</h2>
          <p>下次可以试试不看提示独立走完。哪一步最容易卡住？去「原理精通」或「分步专项」重点打通它。</p>
          <button className="primary" onClick={fresh}>换一颗新打乱，再来一局</button>
          <a href="#courses">回课程地图补原理 →</a><a href="#drill">按卡点专项练习 →</a>
        </>:<>
          <h2>第 {index+1} 步 · {lessonNames[id]}</h2>
          <details className="solo-jump">
            <summary>已经做了一部分？选择当前目标</summary>
            <div className="bd-tabs">{tasks.map((task,i)=>
              <button key={task} data-task={task} aria-pressed={i===index} onClick={()=>select(i)}>
                {i+1}. {task==='insert'?'配好左前并送入':lessonNames[task]}</button>)}</div>
          </details>
          <p>做完核对　{course.get(id).check}</p>
          <GoalCheck key={id} scheme={scheme} id={id} solo/>
          <SoloHelp key={id+scheme.D+scheme.L} scheme={scheme} id={id} markHelp={markHelp}/>
          <p>实物由你核对，网站看不到手里的状态。{helped||cards||outsideHelp?'本局用过辅助，将记录为提示后完成。':'查卡、查看处理办法或补课会记为用过辅助。'}</p>
          {!helped&&!cards&&<label className="strict-rule"><input type="checkbox" checked={outsideHelp}
            onChange={e=>{setOutsideHelp(e.target.checked);write('own.outside',e.target.checked)}}/>这局参考过其他提示或教程</label>}
          <div className="row">
            <button disabled={index===0} className="link" onClick={()=>select(index-1)}>上一步</button>
            <a href="#cards">打开公式速查页</a>
          </div>
          {index<tasks.length-1?<button className="primary" onClick={()=>select(index+1)}>已核对，下一步 <ArrowRight/></button>:
            <button className="primary" onClick={submit}><Check/>我已核对六面同色，记录自评</button>}
        </>}
      </section>
    </main>
  </>
}

function SoloHelp({scheme,id,markHelp}:{scheme:Scheme;id:SolveStep;markHelp:()=>void}){
  const [loaded,setLoaded]=useState(false)
  return <details className="rescue">
    <summary onClick={()=>{markHelp();setLoaded(true)}}>卡住了，按实物查这一步</summary>
    {loaded&&<Help scheme={scheme} id={id}/>}
    <a href={lessonUrl(id==='insert'?'lf':id)}>回这一节看完整演示 →</a>
  </details>
}
