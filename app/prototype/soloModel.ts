import {bothDone,leftDone} from '../bridges.ts'
import {readCorners,fishRule,pairRule} from '../cmll.ts'
import {eoDone,epDone,lrDone} from '../lse.ts'
import type {Cube} from '../cube.ts'
import type {Unit} from './flow.ts'

export const goals=[
  {name:'左桥',check:'左面下面两排白，前蓝、后绿，底沿三格红。',hint:'从白红底棱开始。遇到配反，先检查角的红色有没有朝左或朝右。',units:['left']},
  {name:'右桥',check:'两座桥都完整，右面下面两排黄。',hint:'先找黄红底棱。只借顶层、中层、右层，右层打开后记得关回去。',units:['rd','rf','rb']},
  {name:'顶角',check:'四个角的橙色都朝上，四侧顶排两端各自同色，双桥完整。',hint:fishRule+'做一遍小鱼 S，再数。四角都朝上后看侧面。'+pairRule,units:['orient','permute']},
  {name:'六棱方向',check:'顶面四条棱、底面前后两条棱和顶中心，朝上或朝下的都是红或橙。',hint:'先看顶中心是不是橙色或红色。两条坏棱，就让它们一上一下、前后错开。四条坏棱，就找剩下两条好棱，让它们在同一列。',units:['eo']},
  {name:'左右顶棱',check:'左面九格白，右面九格黄。正面两个顶角和前桥对齐。',hint:'把橙白和橙黄藏到底下。下前会去上后，下后会去上前，先把同色的两个角转到对面等它。',units:['lr']},
  {name:'最后四棱',check:'把魔方翻到背面和底面，确认六个面各自九格同色。',hint:'先还原中心，再看下前红蓝、下后红绿的位置。用顶排和前后列交换把它们送回去。',units:['ep']}
] as const satisfies readonly {name:string,check:string,hint:string,units:readonly ('left'|Unit)[]}[]

export function reached(c:Cube){
  if(!leftDone(c))return 0
  if(!bothDone(c))return 1
  if(readCorners(c).pairs.length!==4)return 2
  if(!eoDone(c))return 3
  if(!lrDone(c))return 4
  return epDone(c)?6:5
}
export type Round={physical:boolean,seed:number,step:number,help:number[],external:boolean}
export function fresh(physical:boolean):Round{
  return {physical,seed:Date.now()>>>0,step:0,help:[],external:false}
}
export function withHelp(r:Round,i:number):Round{
  return r.help.includes(i)?r:{...r,help:[...r.help,i]}
}
export function levelOf(r:Round){return r.help.length||r.external?'helped':'alone'}
