import {apply,complete,faceOf,find,type Cube,type Move} from '../cube.ts'
import {left} from '../beginner.ts'
import {seq} from '../course.ts'
import {plan,slot,locationMoves,type Beat} from './bridgePlan.ts'

export const units={
  rd:'右底棱',rf:'右前黄蓝对',rb:'右后黄绿对',
}
export type Unit=keyof typeof units
export const stages=Object.keys(units) as Unit[]
export type Flow={unit:Unit,beats?:Beat[],cursor?:number}
export function group(cube:Cube,focus:string[],title:string,why:string,body:string,moves:Move[],aim:string,phase=1):Beat{
  return {cube,focus,title,why,body,moves,aim,phase,end:apply(cube,moves)}
}
function base(c:Cube){
  const beats:Beat[]=[]
  function add(title:string,why:string,body:string,m:string,aim:string,phase=1){
    const b=group(c,['RD','R'],title,why,body,seq(m),aim,phase)
    beats.push(b);c=b.end
  }
  if(!complete(c,'RD')){
    const path=locationMoves[slot(c,'RD')]
    if(path)add('先把黄红棱带到上前','和左底棱一样，先统一位置，再看朝向。这次要保住整个左桥。','只转右层、中层或顶层，把黄红棱带到顶面前排中间。',path,'已到上前，看红色')
    if(faceOf(find(c,'RD').stickers.D!)!=='U')add('红色朝前，先翻棱','黄色朝上时直接往右拨，红色会撞上黄中心。','中层往上拨，顶层再转半圈。回到上前，红色就朝上了。',"M' U2",'红色已朝上')
    add('对上黄中心，落下右底棱','红色朝上、黄色朝前，这是熟悉的标准形态。','顶层前排往右拨，黄色接上黄中心。右层转半圈，让红色落到底面。',"U' R2",'已放好，检查两边')
  }
  add('右底棱放好了吗？','接下来做右桥，右层可以暂时打开，每组结束要关回来。','黄中心下方是黄色，同一条棱底下是红色。左桥还完整吗？','','底棱已对，做黄蓝对',4)
  return beats
}
export function route(unit:Unit,c:Cube):Beat[]{
  if(!left.every(id=>complete(c,id)))throw Error('先恢复左桥')
  if(unit==='rd')return base(c)
  return plan(unit,c)
}
