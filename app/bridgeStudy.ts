import {apply,complete,directions,faceOf,find,solved,standard,type Cube,type Face,type Scheme} from './cube.ts'
import {bridgesByStep,observation,optionsFor,type BridgeStep} from './bridgeLookup.ts'
import {locationMoves,plan,slot,type Beat} from './prototype/bridgePlan.ts'
import {fromEnd} from './beginner.ts'
import {route} from './prototype/flow.ts'
import {seq} from './course.ts'

export const bridgeStage=(id:string):BridgeStep|undefined=>id==='insert'?'lf':Object.hasOwn(bridgesByStep,id)?id as BridgeStep:undefined
export const placeName=(id:string)=>[...'LRFBUD'].filter(f=>id.includes(f)).map(f=>directions[f as Face]).join('')
export const pieceName=(id:string,s:Scheme)=>[...id].map(f=>s[f as Face]).join('')+(id.length===2?'棱':'角')
export const layerOfSlot=(key:string)=>key.includes('U')?'U':key.includes('D')?'D':'M'
export function choices(stage:BridgeStep,first?:string){
  const map=new Map<string,string>()
  for(const key of optionsFor(stage).keys()){
    const [edge,corner]=key.split('/')
    if(first&&edge!==first)continue
    const pick=first?corner:edge
    if(pick&&!map.has(pick))map.set(pick,key)
  }
  return map
}
export function bridgeCube(stage:BridgeStep,key:string){
  const groups=optionsFor(stage).get(key)!
  return apply(solved,fromEnd(groups.flat()))
}
export function reading(c:Cube,id:string,s:Scheme){
  const q=find(c,id)
  return [...id].map(f=>s[f as Face]+'朝'+directions[faceOf(q.stickers[f as Face]!)]).join('，')
}
export function classifyBridge(stage:BridgeStep,c:Cube,s:Scheme){
  const [edge,corner]=bridgesByStep[stage]
  const side=s[edge[0] as Face],base=s.D
  if(bridgesByStep[stage].every(id=>complete(c,id)))return '已经归位，直接核对。'
  if(!corner){
    if(slot(c,edge)===edge)return '位置对了，颜色反了。先把它带出来翻正。'
    if(slot(c,edge)!=='UF')return '先把'+side+base+'棱带到上前。到那里再看哪一色朝上。'
    return find(c,edge).stickers.D![1]===1?'已经摆好了。'+base+'朝上，'+side+'朝前。':'位置到了，'+side+'却朝上。先翻棱，让'+base+'朝上。'
  }
  const e=find(c,edge),k=find(c,corner)
  const adjacent=e.p.reduce((sum,v,i)=>sum+Math.abs(v-k.p[i]),0)===1
  const aligned=[...edge].every(f=>faceOf(e.stickers[f as Face]!)===faceOf(k.stickers[f as Face]!))
  if(aligned)return e.p[1]===1&&k.p[1]===1?'两面都同色，已经配好了。在顶层把它们当作一整块。':'两面都同色，但这对还没到目标位置。先把它们带到能操作的地方。'
  if(adjacent)return '两块挨着，颜色还没对齐。先把棱藏起来，给角腾出位置。'
  if(slot(c,edge)==='DF')return '棱已经藏在下前。看角上多出来的'+base+'色，调整到朝左或朝右。'
  return '两块分开了。先把棱藏在下前，再转顶层找角。'
}

function anchor(c:Cube,s:Scheme){
  const steps:Beat[]=[]
  function add(title:string,why:string,notation:string,aim:string){
    const moves=seq(notation),end=apply(c,moves)
    steps.push({cube:c,end,moves,phase:1,focus:['LD'],body:aim,why,title,aim})
    c=end
  }
  if(complete(c,'LD'))return steps
  const path=locationMoves[slot(c,'LD')]
  if(path)add('把底棱带到上前','先统一位置。找到顶面最靠近你的那一排，把棱带到中间。',path,'只看这条棱上的两种颜色。')
  if(find(c,'LD').stickers.D![1]!==1)add('回到同一个位置，翻个面','把中间一列往上拨，再把顶层转半圈。这条棱又回到了上前，但朝上的颜色换了。',"M' U2",s.D+'朝上，'+s.L+'朝前。')
  add('对上左中心，落到底下','顶层往左拨，让两格'+s.L+'色连起来。左层再转半圈，'+s.D+'色就落到底下了。','U L2','检查左中心的正下方。')
  return steps
}

export function bridgePath(stage:BridgeStep,c:Cube,s:Scheme=standard){
  if(stage==='ld')return anchor(c,s)
  const steps=(stage==='rd'?route('rd',c):plan(stage,c)).filter(b=>b.moves.length)
  if(s===standard)return steps
  const colors=new Map((Object.keys(standard) as Face[]).map(f=>[standard[f] as string,s[f]]))
  const adapt=(text:string)=>text.replace(/[白黄蓝绿红橙]/g,color=>colors.get(color)!)
  return steps.map(b=>({...b,title:adapt(b.title),why:adapt(b.why),aim:adapt(b.aim),body:adapt(b.body),cues:b.cues?.map(adapt)}))
}
