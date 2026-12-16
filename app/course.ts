import { apply, solved, type Cube, type Move } from './cube.ts'

export type Topic='basics'|'fb'|'sb'|'cmll'|'eo'|'lr'|'ep'|'cards'|'challenge'|'drill'
export type Result={ok:boolean;message:string}
export type Beat={title:string;why:string;moves:Move[]}
export type Unit={
  id:string
  topic:Topic
  title:string
  intro:string
  setup:Move[]
  targets:string[]
  camera?:[number,number]
  beats:Beat[]
  check:string
  hints:string[]
  // A blind exercise starts without a route, markings or a revealed explanation.
  blind?:boolean
  question?:{prompt:string;options:string[];answers:number[];explain:string}
  strictLabel?:string
  assess:(cube:Cube,history:Move[],strict:boolean)=>Result
  observe?:(cube:Cube)=>string
  related?:{label:string;href:string}[]
}

export function seq(text:string):Move[] {
  if(!text.trim())return []
  const tokens=text.trim().split(/\s+/)
  for(const m of tokens)if(!/^[UDRLFBMESrz]['2]?$/.test(m))throw Error(`无法识别的动作：${m}`)
  return tokens as Move[]
}
export const beat=(title:string,text:string,why:string):Beat=>({title,why,moves:seq(text)})
export const startOf=(u:Unit)=>apply(solved,u.setup)
export const routeOf=(u:Unit)=>u.beats.flatMap(b=>b.moves)
