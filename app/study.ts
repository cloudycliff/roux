import { drill, drillFilters, drillKinds, type DrillKind } from './drills.ts'
import { startOf, type Unit } from './course.ts'
import { faceOf, type Scheme } from './cube.ts'
import { read, write, type Level } from './progress.ts'

export const skillNames={
  pair:'角棱配对',fb:'左桥搭建 (FB)',sb:'右桥保护 (SB)',cmll:'顶角复原 (CMLL)',
  eo:'六棱翻正 (EO)',lr:'左右顶棱 (UL/UR)',ep:'最后四棱 (EP)',full:'42 式 CMLL 辨认',
}
export type Skill=keyof typeof skillNames
export type Grade=Level|'wrong'
type Item={
  key:string;path:string;skill:Skill;last:Grade;at:number;due:number
  stage:number;mistake:boolean;independent:boolean
}
const day=86_400_000
const intervals=[1,3,7,14,30]
const validPath=/^(drill\/[a-z]+-\d+(?:-\d+)?|full\/quiz-[a-z]+-\d+)$/

export function parseDrill(id:string) {
  const match=/^([a-z]+)-(0|[1-9]\d{0,9})(?:-(\d))?$/.exec(id)
  if(!match)return
  const kind=match[1] as DrillKind
  const filter=match[3]===undefined?undefined:Number(match[3])
  if(!drillKinds.includes(kind)||Number(match[2])>0xffffffff||
    (filter!==undefined&&filter>=drillFilters[kind].length))return
  return {kind,seed:Number(match[2]),filter}
}

// A seed is a permalink, not an identity. Two seeds may reach the same
// position. Piece order is fixed by solved; sticker normals ignore colour.
export function positionKey(u:Unit) {
  return u.id.split('-')[0]+':'+startOf(u).flatMap(q=>Object.values(q.stickers).map(faceOf)).join('')
}
export function studyItems():Item[] {
  const data=read<Item[]>('study.1')
  return Array.isArray(data)?data.filter(x=>x&&validPath.test(x.path)&&Object.hasOwn(skillNames,x.skill)&&
    typeof x.key==='string'&&Number.isFinite(x.due)&&Number.isFinite(x.at)&&
    Number.isInteger(x.stage)&&x.stage>=0&&x.stage<=intervals.length&&
    ['alone','review','helped','wrong','guided'].includes(x.last)):[]
}
export function grade(path:string,skill:Skill,result:Grade,key=path,now=Date.now()) {
  if(!validPath.test(path))return
  const items=studyItems()
  const prev=items.find(i=>i.key===key)
  // An assisted solution is worth revisiting, but cannot clear a mistake.
  // Repeating immediately cannot skip the next scheduled interval.
  const passed=result==='alone'||result==='review'
  const stage=!passed?0:prev&&prev.due>now?Math.max(1,prev.stage):
    Math.min(intervals.length,(prev?.stage??0)+1)
  const due=!passed?now:prev&&prev.due>now?prev.due:now+intervals[stage-1]*day
  const item:Item={path,key,skill,stage,due,at:now,last:result==='alone'&&prev?'review':result,
    independent:prev?.independent??(result==='alone'),mistake:result==='wrong'||(!passed&&!!prev?.mistake)}
  write('study.1',[item,...items.filter(i=>i.key!==key)].slice(0,1000))
}

export function nextDrill(kind:DrillKind,scheme:Scheme,filter?:number,current?:string) {
  const seen=new Set(studyItems().map(i=>i.key))
  const first=Math.floor(Math.random()*0x7fffffff)
  let fallback='',last=''
  // Some filtered pools have very few states. Prefer a different position
  // even after all have been attempted, and don't spin on a singleton.
  for(let i=0;i<24;i++){
    const u=drill(kind,first+i,scheme,filter)
    last=u.id
    const key=positionKey(u)
    if(!seen.has(key)&&key!==current)return u.id
    if(key!==current&&!fallback)fallback=u.id
  }
  return fallback||last
}
