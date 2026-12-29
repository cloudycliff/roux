import { beat, seq, type Beat } from './course.ts'
import { solved, turn, type Scheme } from './cube.ts'
import { axisCard, backSwap, eoState, frontSwap } from './lse.ts'
import { inverseMove } from './setup.ts'

export const places={UF:'上前',UL:'上左',UB:'上后',UR:'上右',DF:'下前',DB:'下后'}
export type Place=keyof typeof places
export const four=['UF','UB','DF','DB'] as const
type End=typeof four[number]
export const cornerColors=['F','R','B','L'] as const
export const edgeName=(s:Scheme,id:End)=>s[id[0] as 'U'|'D']+s[id[1] as 'F'|'B']

// An empty route means skip; a missing route means the observations conflict.
const eoKey=(bad:string[],axis:boolean)=>`${axis}:${[...bad].sort().join()}`

// U/M act on bad slots + centre axis independently of edge identities and
// corner offset. Search backwards once, keeping one sticker example per key.
function eoTable() {
  const start=eoKey([],true)
  const examples=new Map([[start,solved]])
  const routes=new Map<string,Beat[]>([[start,[]]])
  const moves=seq("M M' M2 U U' U2")
  for(const [key,cube] of examples){
    const after=eoState(cube)
    for(const move of moves){
      const next=turn(cube,move)
      const before=eoState(next)
      const from=eoKey(before.bad,before.axis)
      if(examples.has(from))continue
      examples.set(from,next)
      const rest=routes.get(key)!
      if(move.startsWith('U')){
        // A shortest route never has adjacent U turns or ends with a U.
        const [first,...tail]=rest
        routes.set(from,[beat(`调顶层，${first.title}`,`${inverseMove(move)} ${first.moves.join(' ')}`,
          `先转顶层换位置，不改好坏。${first.why}`),...tail])
        continue
      }
      const half=move==='M2'
      const check=after.bad.length
        ?`还剩 ${after.bad.length} 枚坏棱：${after.bad.map(p=>places[p as Place]).join('、')}。`
        :'六枚全好，顶中心也回到了上下色之一。'
      const why=half?'中层转半圈，只把上、下的棱沿对角互换。':
        `中层四枚里有 ${before.middle.length} 枚坏棱，转四分之一圈，好坏互换。`
      routes.set(from,[beat(half?'上下换位':'翻中间四枚',inverseMove(move),why+check),...rest])
    }
  }
  // Use the same three spoken groups as the direction lesson for zero bad.
  routes.set(eoKey([],false),[
    beat('先换一批棱',axisCard[0],'六棱虽好，顶中心却跑到前后色了。先翻四枚，转顶换人，再翻一次。'),
    beat('让中心再走一格',axisCard[1],'两次顶层半转夹着一次中层转动。坏棱位置和刚才一样，中心却动了。'),
    beat('把方向恢复',axisCard[2],'把后列两好送到底，转顶把四坏凑到中间，一起翻好。重新找左右顶棱。'),
  ])
  return routes
}
let routes:Map<string,Beat[]>|undefined
export function eoHelp(bad:Place[],axis:boolean) {
  routes??=eoTable()
  return routes.get(eoKey(bad,axis))
}

// U moves UF → UL → UB → UR. Seen from the front, the corner pair then
// shows F → R → B → L. The two observations use the same quarter-turn index.
const ring:Place[]=['UF','UL','UB','UR']
const topTurn=['','U','U2',"U'"]
export function lrHelp(s:Scheme,left:Place,right:Place,front:typeof cornerColors[number]) {
  if(left===right)return
  const steps:Beat[]=[]
  let offset=cornerColors.indexOf(front)
  const targets=[left,right]
  const names=[s.U+s.L,s.U+s.R]
  function adjust(to:number,title:string,why:string){
    const n=(to-offset+4)%4
    if(n)steps.push(beat(title,topTurn[n],why))
    offset=to
  }
  if(left===ring[(1+offset)%4]&&right===ring[(3+offset)%4]){
    adjust(0,'整排对齐','两枚棱已经夹在各自的同色角之间。只转顶层，接上两座桥。')
    return steps
  }
  for(const bottom of ['DF','DB'] as const){
    if(targets.includes(bottom))continue
    const i=targets.findIndex(p=>ring.includes(p))
    const j=1-i
    const isFront=bottom==='DF'
    const above=isFront?'UF':'UB'
    const n=(ring.indexOf(above)-ring.indexOf(targets[i])+4)%4
    adjust((offset+n)%4,'对准空底位',`把${names[i]}从${places[targets[i]]}转到${places[above]}，正对${places[bottom]}。`)
    // The exchange also trades UL/UR and turns the corners half a turn.
    const other=ring.indexOf(targets[j])
    if(other>=0){
      const pos=(other+n)%4
      targets[j]=ring[pos%2?(pos+2)%4:pos]
    }
    targets[i]=bottom
    offset=(offset+2)%4
    steps.push(beat(`暂存到${places[bottom]}`,isFront?frontSwap:backSwap,
      `把${places[above]}和${places[bottom]}的棱互换，${names[i]}就藏好了。左右两条棱也会互换。再找找${names[j]}，它现在在${places[targets[j]]}。`))
  }
  const leftFront=targets[0]==='DF'
  adjust(leftFront?1:3,'让同色角来接',
    `把两个${leftFront?s.L:s.R}色的角转到后面，等下前那条棱上来。前面两个角正好接住下后那条棱。`)
  steps.push(beat('沿对角提起','M2',`下前的${leftFront?names[0]:names[1]}到上后，下后的${leftFront?names[1]:names[0]}到上前。两边各自连成同色带。`))
  adjust(0,'接回双桥','顶角和左右顶棱一起归位。')
  return steps
}

// After centre alignment, sort DF then DB by exchanging a column and the
// top row in the right order. An unmatched top swap indicates odd parity.
export function epHelp(s:Scheme,order:End[]){
  if(order.length!==4||!four.every(p=>order.includes(p)))return
  const at=[...order]
  const steps:Beat[]=[]
  function cycle(bottom:'DF'|'DB',rowFirst:boolean,why:string){
    const front=bottom==='DF'
    const column=front?frontSwap:backSwap
    const label=front?'前列':'后列'
    const i=front?0:1
    function swap(a:number,b:number){[at[a],at[b]]=[at[b],at[a]]}
    if(rowFirst)swap(0,1)
    swap(i,i+2)
    if(!rowFirst)swap(0,1)
    steps.push(beat(rowFirst?`先换顶排，再换${label}`:`先换${label}，再换顶排`,
      rowFirst?`U2 ${column}`:`${column} U2`,why))
  }
  if(at[3]==='DF')cycle('DB',false,`${edgeName(s,'DF')}在下后。先沿后列提到上后，再转到上前。`)
  for(const bottom of ['DF','DB'] as const){
    const i=at.indexOf(bottom)
    if(four[i]===bottom)continue
    const rowFirst=i!==(bottom==='DF'?0:1)
    cycle(bottom,rowFirst,`${edgeName(s,bottom)}在${places[four[i]]}。`+(rowFirst
      ?`先转到${places[bottom]}正上方，再送下去。`
      :`正好在${places[bottom]}上方，直接送下去，再把顶排换回来。`))
  }
  if(at.every((p,i)=>p===four[i]))return steps
}
