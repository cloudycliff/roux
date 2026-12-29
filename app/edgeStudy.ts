import {four,places,type Place} from './edgeHelp.ts'
import {eoState} from './lse.ts'
import {eoExample,epExample,epOrder,lrExample,lrRead,eoReady,type End} from './prototype/flow.ts'
import {apply,type Cube,type Scheme} from './cube.ts'
import type {Beat} from './prototype/bridgePlan.ts'

export type EdgeStage='eo'|'lr'|'ep'
export const isEdge=(id?:string):id is EdgeStage=>id==='eo'||id==='lr'||id==='ep'
export const slots=Object.keys(places) as Place[]
export const patterns=Array.from({length:64},(_,i)=>slots.filter((_,j)=>i&(1<<j)))
  .filter(bad=>bad.length%2===0)
export function layouts(top:number){
  return patterns.filter(bad=>bad.filter(p=>p[0]==='U').length===top)
}

// With the sides solved, two visible edges uniquely determine the rear pair.
// Build candidates from legal permutations, including the M2 centre offset.
export function finishes(upper:End,flipped:boolean){
  const options:{order:End[],cube:Cube}[]=[]
  for(const lower of four){
    if(lower===upper)continue
    for(const rear of four){
      if(rear===upper||rear===lower)continue
      const last=four.find(x=>x!==upper&&x!==lower&&x!==rear)!
      const order=[upper,rear,lower,last]
      const cube=epExample(order,flipped)
      if(cube)options.push({order,cube})
    }
  }
  return options
}

export function samples(stage:EdgeStage){
  if(stage==='eo')return [
    {label:'两坏',cube:eoExample(['UL','UR'],true)!},
    {label:'四坏',cube:eoExample(['UL','UR','UB','DF'],true)!},
    {label:'六坏',cube:eoExample(slots,true)!},
    {label:'中心偏了',cube:eoExample([],false)!},
  ]
  if(stage==='lr')return [
    {label:'都在顶面',cube:lrExample('UF','UR','F')!},
    {label:'藏好一条',cube:lrExample('DF','UL','F')!},
    {label:'都在底面',cube:lrExample('DF','DB','F')!},
    {label:'已经夹好',cube:lrExample('UB','UF','R')!},
  ]
  return [
    {label:'正上方',cube:epExample(['DF','UF','UB','DB'],false)!},
    {label:'斜上方',cube:epExample(['UB','DF','UF','DB'],false)!},
    {label:'错在底下',cube:epExample(['UB','UF','DB','DF'],false)!},
    {label:'中心颠倒',cube:epExample(['DB','UF','DF','UB'],true)!},
  ]
}

export function recognize(stage:EdgeStage,c:Cube,s:Scheme){
  const {axis,bad,top}=eoState(c)
  if(stage==='eo'){
    if(!axis)return '先看中心。它还没回到上下两色，转好以后要重新数坏棱。'
    if(!bad.length)return '六条棱方向都对了，接下来找左右两条顶棱。'
    if(bad.length===6)return '六条都是坏棱，先把它变成只剩两条坏棱的情况。'
    const two=bad.length===2
    const pair=slots.filter(p=>bad.includes(p)===two)
    const which=two?'两条坏棱':'有四条坏棱，换个看法。剩下的两条好棱'
    const where=pair.map(p=>places[p]).join('和')
    const ready=eoReady(c)
    return which+'在'+where+'。'+(ready?'已经摆好了，可以直接翻棱。':two?'把它们摆成一上一下、前后错开。':'把它们摆在同一列，一上一下。')
  }
  if(stage==='lr'){
    const {a,b,color}=lrRead(c)
    const count=[a,b].filter(p=>p[0]==='D').length
    const matched=({F:'UL',R:'UB',B:'UR',L:'UF'})[color]===a&&({F:'UR',R:'UF',B:'UL',L:'UB'})[color]===b
    if(matched)return color==='F'?'两条棱都已经接上桥了。':'两条棱都夹好了，只差把顶层转回去。'
    return count===2?'两条都藏好了。下前的棱会去上后，所以先看后面两个角能不能接住它。':
      count===1?'已经藏好一条。只用另一列，把还在顶面的那条也藏下去。':'两条都在顶面。先选一条，把它藏到底下。'
  }
  if(top==='D')return '中心上下颠倒了。先转中层半圈，再看四条棱的新位置。'
  const order=epOrder(c)
  const target=order[2]!=='DF'?'DF':'DB'
  const i=order.indexOf(target)
  if(four[i]===target)return '四条棱都在自己的位置了，检查六面即可。'
  return '找'+s.D+(target==='DF'?s.F:s.B)+'棱，它在'+places[four[i]]+'。'+
    (i===3?'它在底下放反了，先从后面提上来。':i===(target==='DF'?0:1)?'正好在目标上方，先上下交换。':'它在斜上方，先转顶层半圈，让它来到目标正上方。')
}

// Always derive the milestone from this route, including its exact front/back pose.
export function milestone(stage:EdgeStage,steps:Beat[],index:number){
  const step=steps[index]
  if(!step.moves.length)return
  if(stage==='eo'){
    const {axis,bad}=eoState(step.cube)
    if(!axis||bad.length===6)return
    if(eoReady(step.cube)){
      if(bad.length===4)return {cube:apply(step.cube,step.moves.slice(0,-1)),text:'最后一转之前，四条坏棱都在中间一列。左右两格都是勾。'}
      return
    }
    const next=steps.slice(index).find(b=>eoReady(b.cube))
    if(next)return {cube:next.cube,text:bad.length===2?'找两个叉。上面一个，下面一个，前后错开。':'找两个勾。它们要上下对齐，在同一列。'}
  }
  if(stage==='lr'){
    const lift=steps.slice(index).find(b=>b.moves.length===1&&b.moves[0]==='M2')
    if(lift&&lift!==step)return {cube:lift.cube,text:'两条棱都藏在底下。下前这条棱的侧色要和后面两个角同色，下后那条看前面两个角。'}
  }
  if(stage==='ep'&&step.moves[0]==='U2')
    return {cube:apply(step.cube,['U2']),text:'顶层半圈以后，准备送到底下的棱就在目标正上方。这时左右暂时错开了。'}
}
