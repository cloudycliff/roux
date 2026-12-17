import { createContext, useContext, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { advancedLinks, chapters, finished, insights, lessonNames, lessonUrl, stages } from './learning'

export const CurrentPath=createContext('home')

export function CourseNav() {
  const path=useContext(CurrentPath)
  const [page,id]=path.split('/')
  const [open,setOpen]=useState(false)
  const chapter=chapters.findIndex(c=>c.lessons.some(lesson=>lesson===id))
  const level=page==='learn'?Number(chapter>0):page==='basics'?0:page==='advanced'?3:2
  const links=level===3?advancedLinks:insights
  const chosen=level===3?path:page
  const current=page==='learn'?chapters[chapter].title:page==='basics'?'持方与记号':
    links.find(([key])=>chosen===key)?.[1]
  if(!current)return null
  return <>
    <nav className="level-tabs" aria-label="学习阶段">
      {stages.map(([href,title],i)=><a key={href} href={href} aria-current={level===i?'page':undefined}>
        {title}</a>)}
    </nav>
    <aside className="course-rail">
      <button type="button" aria-expanded={open} aria-controls="course-outline" onClick={()=>setOpen(!open)}>
        <span>{chapter>0&&page==='learn'?`第 ${chapter} 章 · `:''}{current}</span>
        {open?'收起':'查看'}目录 <ChevronDown/>
      </button>
      <nav id="course-outline" className="stage-links" aria-label="课程目录" onClick={()=>setOpen(false)}>
        <b>{stages[level][1]}</b>
        {level<2?<>
          {chapters.map(({title,lessons},i)=>{
            if(Number(i>0)!==level)return null
            const active=page==='learn'&&i===chapter
            return <div key={title}>
              <a href={lessonUrl(lessons[0])} aria-current={active?'location':undefined}>
                {i>0&&`0${i}　`}{title}{lessons.every(finished)&&<Check aria-label="已完成"/>}
              </a>
              {active&&lessons.length>1&&lessons.map(l=><a className="sub-lesson" key={l} href={lessonUrl(l)}
                aria-current={l===id?'page':undefined}>{lessonNames[l]}{finished(l)&&<Check aria-label="已完成"/>}</a>)}
            </div>
          })}
          {level===0&&<a href="#basics" aria-current={page==='basics'?'page':undefined}>选修 · 持方与记号</a>}
        </>:links.map(([key,label])=><a key={key} href={'#'+key} aria-current={chosen===key?'page':undefined}>{label}</a>)}
        <a className="all-courses" href="#courses">查看全部课程 →</a>
      </nav>
    </aside>
  </>
}
