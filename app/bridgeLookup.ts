import { apply, dot, faceOf, faces, normals, solved, type Face, type Move, type Piece } from './cube.ts'
import { seq } from './course.ts'
import { inverseMove } from './setup.ts'

// The first letter of every target is its bridge colour. A slot and the
// direction of that one sticker uniquely determine the orientation.
export const bridgesByStep={
  ld:['LD'],lf:['LF','LDF'],lb:['LB','LDB'],
  rd:['RD'],rf:['RF','RDF'],rb:['RB','RDB'],
}
export type BridgeStep=keyof typeof bridgesByStep
export function observation(q:Piece){
  const slot=faces.filter(f=>dot(q.p,normals[f])===1).join('')
  return slot+':'+faceOf(q.stickers[q.id[0] as Face]!)
}
// Each "open / turn / close" is indivisible: the opening may move a
// completed piece but the whole group must restore it. Never open the
// finished left block while working on the right.
const allowed={
  ld:['U','L','R','B','F','D'],
  lf:['U','R','M',"F U F'","B' U B"],
  lb:['U','R','M',"B' U B"],
  rd:['U','R','M'],
  rf:['U','M',"R U R'","R' U R"],
  rb:['U','M',"R' U R"],
}
const cache=new Map<BridgeStep,Map<string,Move[][]>>()
export function optionsFor(step:BridgeStep){
  const existing=cache.get(step)
  if(existing)return existing
  const groups=allowed[step].flatMap(group=>['',"'",'2'].map(suffix=>
    seq(group.includes(' ')?group.replace('U','U'+suffix):group+suffix)))
  const goal=bridgesByStep[step].map(id=>solved.find(q=>q.id===id)!)
  const routes=new Map<string,Move[][]>()
  const key=(pieces:Piece[])=>pieces.map(observation).join('/')
  const queue=[goal]
  routes.set(key(goal),[])
  for(const current of queue){
    const rest=routes.get(key(current))!
    for(const moves of groups){
      const next=apply(current,moves)
      const k=key(next)
      if(routes.has(k))continue
      routes.set(k,[[...moves].reverse().map(inverseMove),...rest])
      queue.push(next)
    }
  }
  cache.set(step,routes)
  return routes
}
