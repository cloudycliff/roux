import { apply, solved, timeline, type Move } from './cube.ts'
import { seq } from './course.ts'
import { slot } from './labModel.ts'
import { inverseMove } from './setup.ts'

export const choices=['M',"M'"] as const
export type Direction=typeof choices[number]
export const positions={UF:'上前',UB:'上后',UL:'上左',UR:'上右',DF:'下前',DB:'下后'}
export function place(pos:string) {
  return positions[pos as keyof typeof positions]+' '+pos
}

// The comparison starts one or two turns before EO. Keep the same two physical
// pieces in both lanes, even when a U turn changes which slots are occupied.
function lesson(title:string,base:string,finishM:string,finishPrime:string,
  goal:'bottom'|'pair'|'top',lead:Move[]=[]) {
  const setup=[...seq(base),...lead.map(inverseMove).reverse()]
  const start=apply(solved,setup)
  const targets=goal==='bottom'?['RU']:['RU','LU']
  const lanes=choices.map((direction,i)=>{
    const moves=[...lead,direction]
    const frames=timeline(start,moves)
    const end=frames.at(-1)!
    const right=slot(end,'RU'),left=slot(end,'LU')
    const finish=seq(i?finishPrime:finishM)
    const correct=goal==='top'?right.startsWith('U'):right.startsWith('D')
    return {direction,moves,frames,end,right,left,finish,correct}
  })
  return {title,setup,start,targets,goal,lead,lanes}
}

export const lessonsAhead=[
  lesson('甲 · 先找一枚棱',"U M' U2 M U M","M2 U' M' U2 M U'","U' M' U2 M U'",'bottom'),
  lesson('乙 · 换一处位置',"M2 U' M U2 M' U' M'","U M U2 M' U M2","M2 U M U2 M' U M2",'bottom'),
  lesson('同时追两枚目标',"U M U2 M U2 M'","U2 M' U2 M' U'","M2 U2 M' U2 M' U'",'pair'),
  lesson('反例 · 一定要留底吗？',"U' M'",'U','M2 U','top'),
  lesson('提前两手 · 变式一',"U M' U2 M U' M","M2 U M' U2 M U'","U M' U2 M U'",'pair',['U2']),
  lesson('提前两手 · 变式二',"U M U2 M U M'","U' M' U2 M' U'","M2 U' M' U2 M' U'",'pair',['U']),
  lesson('提前两手 · 变式三',"U M U2 M' U2 M'","U2 M U2 M' U'","M2 U2 M U2 M' U'",'pair',["U'"]),
]
export type Ahead=typeof lessonsAhead[number]
export type Prediction={landings:string[];direction:Direction}

export function checkPrediction(q:Ahead,answer:Prediction) {
  const expected=q.lanes.flatMap(l=>q.targets.map(id=>slot(l.end,id)))
  const miss=expected.findIndex((s,i)=>s!==answer.landings[i])
  if(miss>=0){
    const who=miss%q.targets.length?'左':'右'
    const move=choices[Math.floor(miss/q.targets.length)]
    return `${move} 后${who}目标的落点不对。${q.lead.length?'先想象顶层转动，再看它是否进入中层。':'从侧面看：M 让前列往下卷，背面则往上卷。'}`
  }
  if(!q.lanes.some(l=>l.direction===answer.direction&&l.correct))
    return `落点都对，也都能做好 EO。再看题意：这次要让右目标${q.goal==='top'?'回顶层':'留在底层'}。`
  return ''
}
