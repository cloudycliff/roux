import { bothDone } from './bridges.ts'
import { cmll } from './cmll.ts'
import { algorithms, signatures, type Group } from './cmllAlgorithms.ts'
import { beat, routeOf, seq, type Beat } from './course.ts'
import {
  apply, complete, directions, dot, faceOf, find, position, solved, standard,
  type Cube, type Face, type Move, type Scheme,
} from './cube.ts'
import { inverseMove } from './setup.ts'

export type FullCase={
  id:string
  group:Group
  title:string
  signature:string
  code:string
  setup:Move[]
  moves:Move[]
  alternate:Move[]
  beats:Beat[]
  cue:string
  grip:string
}
type Match={id:string,pre:Move[],post:Move[]}
const corners=['LUF','RUF','RUB','LUB']
const slots=corners.map(position)
const sides:Face[]=['F','R','B','L']
const auf:Move[][]=[[],['U'],['U2'],["U'"]]
const inverse=(moves:Move[])=>moves.slice().reverse().map(inverseMove)
const top=(c:Cube)=>slots.map(p=>c.find(q=>dot(q.p,p)===3)!)
const signature=(c:Cube)=>top(c).map(q=>faceOf(q.stickers.U!)).join('')
const aligned=(c:Cube)=>corners.every(id=>complete(c,id))

// Keep the same physical reference across pauses. In particular, the corner
// that has gone upstairs can be a bottom corner, not a fifth CMLL target.
const bottom=['RDF','LDF','RDB','LDB']
function location(c:Cube,id:string){
  const {p:[x,y,z],stickers}=find(c,id)
  return `${x<0?'左':'右'}${z>0?'前':'后'}${y<0?'下':'上'}（底色朝${directions[faceOf(stickers.D!)]}）`
}
function groupMoves(c:Cube,text:string){
  return text.split('/').map((part,i,parts)=>{
    const before=c
    c=apply(c,seq(part))
    if(i===0 && part.trim().startsWith('U')){
      return beat('调整起手',part,`先认完 ${signature(before)} 再单转顶层到 ${signature(c)}。这一步不动双桥。接下来按原卡完成，允许暂时开桥，末尾检查恢复。`)
    }
    if(i===parts.length-1){
      return beat('收回双桥',part,'让四个底角归位，复查顶色全朝上、四侧角贴各自成对。若还没接上桥，只需再转顶层对齐。')
    }
    const id=bottom.find(k=>!complete(c,k))
    if(!id)return beat('检查底角',part,'四个底角已经归位，手顺还没结束。继续按原来的前面拿，不要重新对色。')
    const home=location(solved,id).slice(0,3)
    return beat(complete(before,id)?`借出${home}角`:`跟住${home}角`,part,
      `原来的${home}角现在在${location(c,id)}。这时不要提早补桥，下一拍仍按原持方转。`)
  })
}

// Inverse setups fix the primary's final AUF. Another algorithm for the
// same relative case may leave a different offset; solve it on THIS setup.
function buildLibrary(){
  const cards=cmll(standard).filter(u=>u.topic==='cards')
  const rows:FullCase[]=[]
  for(const group of Object.keys(algorithms) as Group[]){
    for(const [i,[code,name,cue,main,other,grip]] of algorithms[group].entries()){
      const id=`${group.toLowerCase()}-${i+1}`
      const moves=seq(main.replaceAll('/',' '))
      const setup=inverse(moves)
      const start=apply(solved,setup)
      const alt=other.startsWith('@')?routeOf(cards.find(u=>u.id===other.slice(1))!):seq(other)
      const end=apply(start,alt)
      const adjust=auf.find(u=>aligned(apply(end,u)))
      if(!adjust)throw Error(`替代手顺无法对齐：${id}`)
      rows.push({id,group,title:`${group} ${i+1} · ${name}`,signature:signatures[group],code,
        setup,moves,alternate:[...alt,...adjust],beats:groupMoves(start,main),cue,grip})
    }
  }
  return rows
}
let library:FullCase[]|undefined
const cases=()=>library??=buildLibrary()

export function fullCases(s:Scheme):FullCase[]{
  const intro:Record<Group,string>={
    O:'四角朝上',H:'前后各一对',Pi:'左边一对，右边分朝前后',U:'右列朝上，左列朝左',
    T:'右列朝上，左列分朝前后',L:'左前、右后朝上，右前朝前',S:'只有左前朝上，右前朝前',AS:'只有右后朝上，左前朝前',
  }
  // Callers may reverse a setup or append AUF to an exercise in place.
  return cases().map(row=>({
    ...row,cue:`看${s.U}贴：${intro[row.group]}。${row.cue}`,
    setup:[...row.setup],moves:[...row.moves],alternate:[...row.alternate],
    beats:row.beats.map(b=>({...b,moves:[...b.moves]})),
  }))
}

// Index the 16 possible (pre, post) offsets per representative. U takes
// slot 1 to slot 0; adding k to all piece identities is a global offset,
// undone by U^(-k). H and O have symmetries, so prefer no pre-adjustment.
function buildIndex(){
  const index=new Map<string,Match>()
  for(const {id,setup} of [{id:'skip',setup:[]},...cases()]){
    const start=apply(solved,setup)
    for(const pre of auf){
      const c=apply(start,inverse(pre))
      const sig=signature(c)
      const ids=top(c).map(q=>corners.indexOf(q.id))
      for(const [offset,post] of auf.entries()){
        const key=sig+ids.map(n=>(n+4-offset)%4).join('')
        if(!index.has(key))index.set(key,{id,pre,post})
      }
    }
  }
  return index
}
let index:Map<string,Match>|undefined

export function identifyCmll(c:Cube):Match|null {
  const present=new Set(c.map(q=>q.id))
  if(c.length!==solved.length || !solved.every(q=>present.has(q.id)) || !bothDone(c))return null
  const pieces=top(c)
  let sig='',ids=''
  for(const [slot,q] of pieces.entries()){
    if(!q?.stickers.U)return null
    const id=corners.indexOf(q.id)
    if(id<0)return null
    const up=faceOf(q.stickers.U)
    // A mirrored or malformed corner must not be mistaken for a legal twist.
    const frame:Face[]=['U',sides[slot],sides[(slot+3)%4]]
    const twist=frame.indexOf(up)
    const a=q.stickers[sides[id]],b=q.stickers[sides[(id+3)%4]]
    if(twist<0 || !a || !b || faceOf(a)!==frame[(twist+1)%3] || faceOf(b)!==frame[(twist+2)%3])return null
    sig+=up
    ids+=id
  }
  index??=buildIndex()
  const result=index.get(sig+ids)
  return result?{id:result.id,pre:[...result.pre],post:[...result.post]}:null
}
