import { StrictMode, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft } from 'lucide-react'
import './style.css'
import { Courses, Home } from './Home'
import { CurrentPath } from './CourseNav'
import { lessonNames, pathway } from './learning'
import { Beginner } from './Beginner.tsx'
import { PairLesson } from './main'
import { Solve, solveIds } from './Solve.tsx'
import { solveNames } from './solve.ts'
import { Header } from './controls'
import { Cards } from './Library'
import { LessonPage } from './LessonPage'
import { Examples, examples } from './Examples'
import { Lab } from './Lab'
import { Training } from './Training'
import { Advanced, advanced } from './Advanced'
import { FullLibrary } from './FullLibrary'
import { fullCases } from './fullCmll'
import { drill } from './drills'
import { parseDrill } from './study'
import { afterChapter, challenge, curriculum, titles } from './catalog'
import { lessons } from './lesson'
import { schemeFor, standard, type Scheme } from './cube'
import { clearLearning, counts, pathOf, read, write, type Bookmark } from './progress'
import './site.css'

function preferred() {
  try {
    const [bottom,left]=localStorage.getItem('roux.orientation')?.split('')??[]
    return schemeFor(bottom,left)
  } catch {return standard}
}
function safeBookmark(key:string) {
  const b=read<Bookmark>(key)
  if(b&&typeof b.label==='string'&&typeof b.href==='string'&&/^#[a-z]+(\/[\w-]+)?$/.test(b.href))return b
}
function newSeed(){return 1+Math.floor(Math.random()*0x7ffffffe)}
function Site() {
  const [scheme,setScheme]=useState(preferred)
  const [hash,setHash]=useState(window.location.hash)
  const [origin,setOrigin]=useState(()=>safeBookmark('return'))
  const previous=useRef<Bookmark|undefined>(undefined)
  const [seed,setSeed]=useState(()=>{
    const stored=read<number>('seed')
    return stored&&Number.isSafeInteger(stored)?stored:newSeed()
  })
  const [notice,setNotice]=useState('')
  const all=useMemo(()=>curriculum(scheme),[scheme])
  const pairs=useMemo(()=>lessons(scheme),[scheme])
  const [section,id]=hash.slice(1).split('/')
  const topic=Object.hasOwn(titles,section)?section as keyof typeof titles:'home'
  const hub=topic==='home'||topic==='me'||topic==='courses'
  const lesson=pathway.find(l=>l===id)??'pieces'
  const activeSeed=topic==='challenge'&&/^\d{1,10}$/.test(id)&&Number(id)<=0x7fffffff?Number(id):seed
  const solo=useMemo(()=>challenge(activeSeed,scheme),[activeSeed,scheme])
  const exercise=useMemo(()=>{
    const d=topic==='drill'&&parseDrill(id)
    return d?drill(d.kind,d.seed,scheme,d.filter):undefined
  },[topic,id,scheme])
  const extra=useMemo(()=>{
    if(topic==='advanced')return advanced.find(c=>c.id===id)
    if(topic==='examples')return examples(scheme).find(e=>e.id===id)
    if(topic==='lab'&&id)return fullCases(scheme).find(e=>e.id===id)
    if(topic==='full'){
      const quiz=id==='quiz'||id?.startsWith('quiz-')
      const item=fullCases(scheme).find(e=>e.id===(quiz?id.slice(5):id))
      if(quiz&&(id==='quiz'||item))return {id,title:'顶角识别训练'}
      return item
    }
  },[topic,id,scheme])
  const group=exercise?[exercise]:topic==='challenge'?[solo]:all.filter(u=>u.topic===topic)
  const unit=group.find(u=>u.id===id)??group[0]
  const pair=pairs.find(u=>u.id===id)??pairs[0]
  const stage=solveIds.includes(id)?id:'setup'
  const shelf=topic==='cards'&&!id
  const path=topic==='learn'?`learn/${lesson}`:topic==='solve'?`solve/${stage}`:topic==='pair'?`pair/${pair.id}`:shelf?'cards':
    extra?`${topic}/${extra.id}`:unit?pathOf(unit):topic
  const label=topic==='learn'?lessonNames[lesson]:topic==='solve'?`整解 · ${solveNames[stage as keyof typeof solveNames]}`:
    topic==='pair'?`配对 · ${pair.name}`:shelf?titles.cards:extra?.title??unit?.title??titles[topic]
  const missing=!!id&&path!==`${section}/${id}`||!!section&&section!==topic

  function change(s:Scheme) {
    setScheme(s)
    try {localStorage.setItem('roux.orientation',s.D+s.L)} catch { /* session only */ }
  }
  function navigate(to:string) {
    if(to===window.location.hash)return
    window.history.pushState(null,'',to)
    setHash(to)
  }
  function click(e:MouseEvent<HTMLDivElement>) {
    if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    const link=(e.target as Element).closest('a')?.getAttribute('href')
    if(link?.startsWith('#')){
      e.preventDefault()
      navigate(link==='#challenge'&&(topic==='solve'||topic==='advanced'||topic==='learn')?`#challenge/${newSeed()}`:link)
    }
  }
  useEffect(()=>{
    const sync=()=>setHash(window.location.hash)
    window.addEventListener('hashchange',sync)
    window.addEventListener('popstate',sync)
    return ()=>{
      window.removeEventListener('hashchange',sync)
      window.removeEventListener('popstate',sync)
    }
  },[])
  useEffect(()=>{
    document.title=`${label} · 桥式自习室`
    window.scrollTo({top:0})
    setNotice('')
    const here={href:'#'+path,label}
    // The home page retains a resume link but starts a new navigation chain.
    const prev=previous.current
    previous.current=hub?undefined:here
    let back=safeBookmark('return')
    if(hub||topic==='challenge'||topic==='drill'||here.href===back?.href||
      (topic==='learn'&&back?.href.startsWith('#learn/')&&back.href!=='#learn/solo')||
      (topic==='solve'&&back?.href.startsWith('#solve/')))back=undefined
    else if(!back&&prev&&prev.href!==here.href) {
      const before=prev.href.slice(1).split('/')[0]
      const exercise=all.find(u=>u.blind&&prev.href==='#'+pathOf(u))
      const nextTopic=exercise&&afterChapter(exercise.topic)
      const reviewing=exercise&&(before===topic?!unit.blind:topic!==nextTopic)
      const fromPair=before==='pair'&&topic!=='fb'&&pairs.some(l=>l.question?.unaided&&prev.href==='#pair/'+l.id)
      const leavingTask=before==='learn'||before==='challenge'||before==='solve'||fromPair||/^#(drill|examples|advanced)\//.test(prev.href)
      const toCard=(topic==='cards'||topic==='full')&&before!=='cards'&&before!=='full'&&before!=='drill'
      if(reviewing||prev.href==='#learn/solo'||(before!==topic&&(leavingTask||toCard)))back=prev
    }
    if(back&&back.href!==here.href) {
      const key=back.href.slice(1)
      if(topic==='cards'||topic==='full')write('cards.'+key,true)
      else write('help.'+key,true)
    }
    write('return',back)
    setOrigin(back)
    if(!hub)write('resume',back?.href.startsWith('#learn/')?back:here)
    if(topic==='challenge') {setSeed(activeSeed);write('seed',activeSeed)}
  },[path,label,topic,activeSeed,all,pairs,hub])

  function clear() {
    clearLearning()
    setSeed(newSeed());setOrigin(undefined)
    setNotice('本机学习记录已清除，持方设置已保留。')
  }
  const settings={scheme,change}
  return <CurrentPath.Provider value={path}><div className="site" onClick={click}>
    {origin&&!hub&&origin.href!=='#'+path&&<a className="return-bar" href={origin.href}>
      <ArrowLeft/>回到 {origin.label} · 保留原进度
    </a>}
    {(missing||notice)&&<p className="site-notice" role="status">{notice||'原来的节点不存在，已打开可用入口。'}</p>}
    {hub?<><Header {...settings} title={label} pause={()=>{}}/>
      {topic==='courses'?<Courses/>:
        <Home personal={topic==='me'} scheme={scheme} stats={counts()} resume={safeBookmark('resume')} clear={clear}/>}</>:
      topic==='learn'?<Beginner key={lesson} {...settings} id={lesson}/>:
      topic==='pair'?<PairLesson {...settings} id={pair.id} navigate={v=>navigate('#pair/'+v)}/>:
      topic==='solve'?<Solve {...settings} key={path} id={stage} navigate={v=>navigate('#solve/'+v)}/>:
      topic==='examples'?<Examples {...settings} id={extra?.id}/>:
      topic==='advanced'?<Advanced {...settings} id={extra?.id}/>:
      topic==='lab'?<Lab key={path} {...settings} cardId={extra?.id} navigate={navigate}/>:
      topic==='full'?<FullLibrary {...settings} id={extra?.id}/>:
      topic==='drill'&&!exercise?<Training {...settings} navigate={navigate}/>:
      shelf?<Cards {...settings} units={group}/>:
      <LessonPage {...settings} key={path} unit={unit} group={group} navigate={navigate} fromTraining={previous.current?.href==='#drill'}
        fresh={()=>navigate('#challenge/'+newSeed())}/>}
  </div></CurrentPath.Provider>
}
createRoot(document.getElementById('root')!).render(<StrictMode><Site/></StrictMode>)
