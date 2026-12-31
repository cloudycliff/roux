import { createContext, useContext, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { advancedLinks, chapters, finished, insights, lessonNames, lessonUrl, practiceLinks, stages, toolLinks } from './learning'

export const CurrentPath=createContext('home')

const toolPages=new Set(['cards','full','solve','examples','lab'])
const practicePages=new Set(['drill','challenge'])
const principlePages=new Set(['pair','fb','sb','cmll','eo','lr','ep'])

export function CourseNav() {
  const path=useContext(CurrentPath)
  const [page,id]=path.split('/')
  const [open,setOpen]=useState(false)

  if(page==='home'||page==='me'||page==='courses')return null

  if(toolPages.has(page)){
    return <nav className="level-tabs sub-nav" aria-label="公式与工具">
      {toolLinks.map(([key,label])=><a key={key} href={'#'+key} aria-current={page===key?'page':undefined}>{label}</a>)}
    </nav>
  }

  if(practicePages.has(page)){
    return <nav className="level-tabs sub-nav" aria-label="实战练习">
      {practiceLinks.map(([key,label])=>{
        const active=key===page||key===path
        return <a key={key} href={'#'+key} aria-current={active?'page':undefined}>{label}</a>
      })}
    </nav>
  }

  const chapter=chapters.findIndex(c=>c.lessons.some(lesson=>lesson===id))
  const level:0|1|2|undefined=page==='learn'||page==='basics'||page==='guided'?0:principlePages.has(page)?1:page==='advanced'?2:undefined
  if(level===undefined)return null

  const links=level===2?advancedLinks:insights
  const chosen=level===2?path:page
  const current=page==='guided'?'实物跟练 · 六面还原':page==='learn'&&chapter>=0?chapters[chapter].title:page==='basics'?'选修 · 持方与记号':
    links.find(([key])=>chosen===key)?.[1]
  if(!current)return null

  return <>
    <nav className="level-tabs" aria-label="学习阶段">
      {stages.map(([href,title],i)=><a key={href} href={href} aria-current={level===i?'page':undefined}>
        {title}</a>)}
    </nav>
    <aside className="course-rail">
      <button type="button" aria-expanded={open} aria-controls="course-outline" onClick={()=>setOpen(!open)}>
        <span>{page==='learn'&&chapter>=0?`第 ${chapter} 章 · `:''}{current}</span>
        {open?'收起':'查看'}目录 <ChevronDown/>
      </button>
      <nav id="course-outline" className="stage-links" aria-label="课程目录" onClick={()=>setOpen(false)}>
        <b>{stages[level][1]}</b>
        {level===0?<>
          {chapters.map(({title,lessons},i)=>{
            const active=page==='learn'&&i===chapter
            return <div key={title}>
              <a href={lessonUrl(lessons[0])} aria-current={active?'location':undefined}>
                0{i}　{title}{lessons.every(finished)&&<Check aria-label="已完成"/>}
              </a>
              {active&&lessons.length>1&&lessons.map(l=><a className="sub-lesson" key={l} href={lessonUrl(l)}
                aria-current={l===id?'page':undefined}>{lessonNames[l]}{finished(l)&&<Check aria-label="已完成"/>}</a>)}
            </div>
          })}
          <a href="#guided" aria-current={page==='guided'?'page':undefined}>实物跟练 · 按手里的乱方还原</a>
          <a href="#basics" aria-current={page==='basics'?'page':undefined}>选修 · 持方与转动记号</a>
        </>:<>
          {level===1&&<small className="rail-tip">按桥式四步顺序编排，也可先从简单的 EO 入手。</small>}
          {links.map(([key,label])=><a key={key} href={'#'+key} aria-current={chosen===key?'page':undefined}>{label}</a>)}
        </>}
        <a className="all-courses" href="#courses">查看全部课程总览 →</a>
      </nav>
    </aside>
  </>
}
