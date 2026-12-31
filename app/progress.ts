import type { Move } from './cube.ts'
import { routeOf, type Unit } from './course.ts'

export type Level='guided'|'helped'|'alone'|'review'
export const levels={guided:'跟做完成',helped:'提示后完成',alone:'独立完成',review:'巩固重练'}
export type AttemptRecord={path:string;source:'virtual'|'physical';level:Level;cards:boolean;strict?:boolean}
export type Bookmark={href:string;label:string}

// Never require persistent storage in order to study.
export function read<T>(key:string):T|undefined {
  try {const raw=localStorage.getItem('roux.'+key);return raw?JSON.parse(raw):undefined}
  catch {return undefined}
}
export function write(key:string,value:unknown) {
  try {
    if(value===undefined)localStorage.removeItem('roux.'+key)
    else localStorage.setItem('roux.'+key,JSON.stringify(value))
  } catch { /* storage disabled or full */ }
}
export function clearLearning() {
  try {
    for(const key of Object.keys(localStorage)) {
      if(key.startsWith('roux.')&&key!=='roux.orientation')localStorage.removeItem(key)
    }
  } catch { /* storage disabled */ }
}
export function submissions() {
  const log=read<AttemptRecord[]>('submissions')
  return Array.isArray(log)?log.filter(r=>r&&typeof r.path==='string'&&Object.hasOwn(levels,r.level)):[]
}
export function record(result:AttemptRecord) {
  write('submissions',[{...result,at:Date.now()},...submissions()].slice(0,500))
}
export function counts() {
  const totals={guided:0,helped:0,alone:0,review:0}
  for(const entry of submissions())totals[entry.level]++
  return totals
}

export type UnitProgress={
  version:number;step:number;setupStep:number
  mode:'observe'|'manual'|'real';settingUp:boolean
  history:Move[];strict:boolean;hint:number;answer:number
  shown:boolean;assisted:boolean;seen:boolean;submitted:boolean;undone:boolean
}
export const pathOf=(u:Unit)=>`${u.topic}/${u.id}`
export function loadProgress(unit:Unit) {
  const data=read<UnitProgress>('unit.'+pathOf(unit))
  const empty:UnitProgress={
    version:2,step:0,setupStep:0,mode:unit.blind?'manual':'observe',settingUp:false,history:[],
    strict:false,hint:0,answer:-1,shown:false,assisted:false,seen:false,submitted:false,undone:false
  }
  if(data===undefined)return {value:empty,invalid:false}
  const inRange=(v:number,max:number,min=0)=>Number.isInteger(v)&&v>=min&&v<=max
  const valid=data&&data.version===empty.version&&['observe','manual','real'].includes(data.mode)
    &&inRange(data.step,routeOf(unit).length)&&inRange(data.setupStep,unit.setup.length)
    &&inRange(data.hint,unit.hints.length)&&inRange(data.answer,(unit.question?.options.length??0)-1,-1)
    &&[data.strict,data.settingUp,data.shown,data.assisted,data.seen,data.submitted,data.undone].every(v=>typeof v==='boolean')
    &&Array.isArray(data.history)&&data.history.length<=4096
    &&data.history.every(m=>typeof m==='string'&&/^[UDRLFBMESrz]['2]?$/.test(m))
  return {value:valid?data:empty,invalid:!valid}
}

export function classify(p:UnitProgress,blind:boolean,usedCards:boolean):Level {
  if(p.seen)return 'review'
  if(p.shown||!blind)return 'guided'
  if(p.assisted||p.hint||usedCards)return 'helped'
  return 'alone'
}
