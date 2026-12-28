import { useMemo, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { beginnerCourse, solveSteps, type SolveStep } from './beginner.ts'
import { cmll, fishStart, fishRule, pairRule } from './cmll'
import { Header } from './controls'
import { routeOf, seq } from './course'
import { directions, type Face, type Scheme } from './cube'
import { lessonNames, lessonUrl, type LessonId } from './learning'
import type { Settings } from './Library'
import { read, record, write, levels, type Level } from './progress'
import { describeMove } from './setup'
import { EdgeHelp } from './EdgeHelp.tsx'
import { BridgeLookupView } from './BridgeLookupView'

const cornerSlots=[
  ['左前上','ULF'],['右前上','URF'],['右后上','URB'],['左后上','ULB'],
]

function CornerHelp({scheme,orient}:{scheme:Scheme;orient:boolean}){
  const [values,setValues]=useState(['','','',''])
  const [pairs,setPairs]=useState('')
  const signature=values.join('')
  const match=fishStart(signature)
  const id=orient?(match?'o-s':undefined):pairs==='1'||pairs==='0'?'j':undefined
  const card=cmll(scheme).find(c=>c.id===id&&c.topic==='cards')
  return <div className="corner-lookup">
    {orient?<><p>确认双桥完整。保持原来的前面朝自己，找每个角的{scheme.U}色贴纸。它朝哪里？</p>
      {cornerSlots.map(([name,options],i)=><label key={name}>{name}
        <select value={values[i]} onChange={e=>setValues(values.map((v,j)=>j===i?e.target.value:v))}>
          <option value="">请选择</option>
          {Array.from(options,f=><option key={f} value={f}>朝{directions[f as Face]}</option>)}
        </select>
      </label>)}
      {signature==='UUUU'?<p>四角都朝上，跳过本步。</p>:signature.length===4&&!match?
        <p>方向不成立。检查后面两个角的顺序，确认没有读到棱贴。</p>:null}
      {match&&<><p>{fishRule}现在有 {match.count} 个朝上，左前上角的{scheme.U}贴要朝{directions[match.target]}。</p>
        <p>{match.adjust?<b>先转 {match.adjust}，{describeMove(seq(match.adjust)[0])}。</b>:'起手已摆好。'}做一遍小鱼 S，再数一次。四角都朝上就停。</p></>}
    </>:<>
      <p>先确认四角都是{scheme.U}朝上。绕四面，跳过中间那格，数顶排两端同色的面。</p>
      <label>同色的面有几个？
        <select value={pairs} onChange={e=>setPairs(e.target.value)}>
          <option value="">请选择</option>
          {[0,1,2,3,4].map(n=><option key={n}>{n}</option>)}
        </select>
      </label>
      {pairs==='0'&&<p>先做一次 J 造出一对，再把这对转到左面，重复一次 J。</p>}
      {pairs==='1'&&<p>{pairRule}</p>}
      {pairs==='4'&&<p>四对都有，跳过换位。</p>}
      {(pairs==='2'||pairs==='3')&&<p>这种情况不成立，请检查四个顶角是否都朝上，再忽略棱重新数。</p>}
    </>}
    {card&&<><p>{orient?'小鱼 S':'邻换 J'}</p><code>{routeOf(card).join(' ')}</code>
      <a href={'#cards/'+card.id}>慢放手法，示例起始颜色可能不同 →</a></>}
    {!orient&&(card||pairs==='4')&&<p>最后只转顶层，让左侧两角接上{scheme.L}桥，同时核对右侧。中间的棱可以不对。</p>}
  </div>
}

function Help({scheme,id}:{scheme:Scheme;id:SolveStep}){
  if(id==='eo'||id==='lr'||id==='ep')return <EdgeHelp scheme={scheme} stage={id}/>
  if(id==='orient'||id==='permute')return <CornerHelp scheme={scheme} orient={id==='orient'}/>
  const side=id.startsWith('r')?scheme.R:scheme.L
  const depth=id.endsWith('b')?scheme.B:scheme.F
  return <>
    {id==='ld'||id==='rd'?
      <p>沿顶层、腰部、底层各找四个棱位。只找同时有{side}和{scheme.D}的那一枚。如果它已在正确位置，但{side}朝下，仍要取出再送回。</p>:
      <p>先指着{side}{scheme.D}{depth}角，再找{side}{depth}棱。两块贴在一起但共同颜色没有对齐时，要先分开。位置没错、方向错了也一样。</p>}
    {(id==='lf'||id==='insert')&&<p>这里会把「配对」和「送进去」一起做完。如果左前两块已经归位，直接接到左后。</p>}
    <BridgeLookupView scheme={scheme} stage={id==='insert'?'lf':id}/>
  </>
}

export function Rescue({scheme,id,pause}:{scheme:Scheme;id:LessonId;pause:()=>void}){
  const [loaded,setLoaded]=useState(false)
  const stage=solveSteps.find(s=>s===id)
  return <details className="rescue">
    <summary onClick={()=>{pause();setLoaded(true)}}>我的实物不一样</summary>
    <p>不用先复原。保持{scheme.D}底、{scheme.L}左、{scheme.F}前，按你手里的位置判断，不要照抄示例。</p>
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
        <small>入门还原　/　第 7 章 · 独立还原</small>
        <h1>换一颗打乱，自己试</h1>
        <p>拿一颗没跟过示例的实物，{scheme.D}底、{scheme.L}左、{scheme.F}前。先自己做，做完一个目标再核对。手里没有魔方？
          <a href="#challenge">换一道网页挑战 →</a></p>
      </div>
      <section className="panel own-solve">
        {result?<>
          <h2>{levels[result]} · 实物自评</h2>
          <p>下一次可以先试试不看提示。最犹豫的是哪一步？回到原理课找出原因。</p>
          <button className="primary" onClick={fresh}>换一颗新打乱，重新开始</button>
          <a href="#eo">从六棱开始理解原理 →</a><a href="#drill">按卡点专项练习 →</a>
        </>:<>
          <label>当前目标　<select value={index} onChange={e=>select(Number(e.target.value))}>
            {tasks.map((task,i)=><option key={task} value={i}>{i+1}. {task==='insert'?'配好左前并送入':lessonNames[task]}</option>)}
          </select></label>
          <p>检查：{course.get(id).check}</p>
          <SoloHelp key={id+scheme.D+scheme.L} scheme={scheme} id={id} markHelp={markHelp}/>
          <p>实物由你核对，网站看不到手里的状态。{helped||cards||outsideHelp?'本局用过辅助，将记录为提示后完成。':'查卡、查看处理办法或补课会记为用过辅助。'}</p>
          {!helped&&!cards&&<label className="strict-rule"><input type="checkbox" checked={outsideHelp}
            onChange={e=>{setOutsideHelp(e.target.checked);write('own.outside',e.target.checked)}}/>这局参考过其他提示或教程</label>}
          <div className="row">
            <button disabled={index===0} className="link" onClick={()=>select(index-1)}>上一步</button>
            <a href="#cards">查公式卡</a>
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
