import { useState } from 'react'
import { ArrowRight, BookOpen, RefreshCcw, Target } from 'lucide-react'
import { Header } from './controls'
import type { Settings } from './Library'
import { drillKinds, drillFilters, type DrillKind } from './drills'
import { levels } from './progress'
import { nextDrill, parseDrill, skillNames, studyItems, type Skill } from './study'
import './training.css'

const prompts:Record<DrillKind,string>={
  pair:'同一枚角，能不能换个搭档？',fb:'先利用已有结构，再补另一半。',sb:'先保住左桥，再借位装入新对。',
  cmll:'先辨大类，再把四角接上双桥。',eo:'看坏棱分布，别跟着中心改标准。',lr:'追两枚目标棱，先找空的底位。',ep:'对齐中心后，再决定交换次序。',
}

export function Training({scheme,change,navigate}:Settings&{navigate:(url:string)=>void}) {
  const [filter,setFilter]=useState<Partial<Record<DrillKind,string>>>({})
  const [tab,setTab]=useState<'due'|'wrong'|'all'>('due')
  const [skill,setSkill]=useState<Skill>()
  const [limit,setLimit]=useState(8)
  const items=studyItems()
  const now=Date.now()
  const due=items.filter(i=>i.due<=now)
  const wrong=items.filter(i=>i.mistake)
  const queue=({due,wrong,all:items})[tab].filter(i=>!skill||i.skill===skill)
  const priority=wrong.at(-1)??due.at(-1)
  const next=items.filter(i=>i.due>now).sort((a,b)=>a.due-b.due)[0]
  function score(k:Skill) {
    const rows=items.filter(i=>i.skill===k)
    const mistakes=rows.filter(i=>i.mistake).length
    const ready=rows.filter(i=>i.stage>=2).length
    const count=rows.filter(i=>i.independent).length
    return <div className="skill-score">
      <span>{!rows.length?'尚未尝试':`首次独立 ${count}/${rows.length} · 跨日通过 ${ready}`}</span>
      {!!mistakes&&<button onClick={()=>{setSkill(k);setTab('wrong');setLimit(8)
        document.querySelector('.practice-log')?.scrollIntoView?.({block:'start'})}}>{mistakes} 道待纠错</button>}
    </div>
  }
  return <><Header scheme={scheme} change={change} title="专项训练" pause={()=>{}}/>
    <main className="wrap training">
      <div className="training-intro">
        <div><small>ROUX · 从一个判断开始</small><h1>今天想练哪一步？</h1>
          <p>先从题面自己做，卡住再看提示。拿真魔方时点「摆实物」，做好后按贴纸自检。</p></div>
        {priority?<a className="primary" href={'#'+priority.path}>
          {priority.mistake?'先纠错':'到期复习'} · {skillNames[priority.skill]} <ArrowRight/></a>:
          <a className="primary" href="#lab">先到实验室看原理 <ArrowRight/></a>}
      </div>
      <nav className="related" aria-label="完整还原">
        <a href="#learn/follow">跟练一次完整还原</a>
        <a href="#challenge">换打乱独立挑战</a>
        <a href="#learn/solo">用手里的乱方自检</a>
      </nav>
      <div className="training-grid">
        {drillKinds.map((k,i)=><section key={k} data-kind={k}>
          <small>0{i+1} / {k.toUpperCase()}</small>
          <h2>{skillNames[k]}</h2><p>{prompts[k]}</p>
          <select aria-label={`${skillNames[k]}出题条件`} value={filter[k]??''}
            onChange={e=>setFilter({...filter,[k]:e.target.value})}>
            <option value="">混合出题</option>
            {drillFilters[k].map((text,j)=><option value={j} key={text}>{k==='cmll'&&['零角朝上','一角朝上','两角相邻','两角斜对或四角朝上'][j]+' · '}{text}</option>)}
          </select>
          <div className="row"><a href={'#'+k}><BookOpen/>补课</a>
            <button className="primary" onClick={()=>navigate('#drill/'+nextDrill(k,scheme,filter[k]?Number(filter[k]):undefined))}>
              开始练习 <ArrowRight/></button></div>
          {score(k)}
        </section>)}
        <section data-kind="full">
          <small>08 / CMLL</small><h2>42 类辨认</h2><p>转一个角度，凭哪两张贴纸区分？</p>
          <a href="#full" className="secondary"><BookOpen/>看完整公式库与收藏</a>
          <a className="primary" href="#full/quiz">换角度识别 <Target/></a>
          {score('full')}
        </section>
      </div>
      <section className="practice-log">
        <h2><RefreshCcw/> 错题与间隔复习</h2>
        <p>每个专项局面或顶角小类只算一次。首次独立通过和跨日复习分开看，实物按自评记录。</p>
        <div className="queue-filters">
          <div className="segment">
            {([['due','待复习',due],['wrong','错题',wrong],['all','全部',items]] as const).map(([key,text,rows])=>
              <button key={key} aria-pressed={tab===key} onClick={()=>{setLimit(8);setTab(key)}}>{text} {rows.length}</button>)}
          </div>
          <select aria-label="按知识点筛选" value={skill??''} onChange={e=>{setLimit(8);setSkill(e.target.value as Skill||undefined)}}>
            <option value="">所有知识点</option>
            {Object.entries(skillNames).map(([key,name])=><option key={key} value={key}>{name}</option>)}
          </select>
        </div>
        {!queue.length&&<p className="practice-empty">{!items.length?'还没有专项记录。先选一个知识点，试一道新题。':
          `当前筛选下没有题目。${next&&!skill?'下次复习：'+new Date(next.due).toLocaleString('zh-CN'):''}`}</p>}
        {queue.slice(0,limit).map(r=>{
          const info=parseDrill(r.path.split('/')[1])
          return <a href={'#'+r.path} className="practice-entry" key={r.key}>
            <b>{skillNames[r.skill]} {info?`· ${info.seed}`:'· 换角度'}</b>
            <span>{r.last==='wrong'?'未通过':levels[r.last]} · {r.due<=now?'现在复习':new Date(r.due).toLocaleDateString('zh-CN')}</span>
            <ArrowRight/>
          </a>
        })}
        {queue.length>limit&&<button className="link" onClick={()=>setLimit(limit+12)}>显示更多</button>}
        <details><summary>怎样安排复习？</summary>
          <p>做错或看提示、跟示范的题优先重练，重新从题面无提示完成才能消除错题标记。按 1、3、7、14、30 天间隔复习，提前练习不会跳级。相同题面换个题号也是复练。最多保留本浏览器最近 1000 个专项局面与识别小类，不包含普通课程。</p>
        </details>
      </section>
    </main></>
}
