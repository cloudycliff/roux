import { apply, solved, timeline, type Cube, type Move } from './cube.ts'
import { identifyCmll, type FullCase } from './fullCmll.ts'
import { eoState } from './lse.ts'
import { six, slot } from './labModel.ts'
import { inverseMove } from './setup.ts'
import { contrasts } from './cmllContrasts.ts'

// The same 21 pairs as FullDiagram's same-group comparison. Always present
// the options in catalog order, not with the answer first.
export const pairs=contrasts.map(([first,second])=>[first,second])
export const pairOf=(id:string)=>pairs.find(ids=>ids.includes(id))!
export const lanes=['main','alt'] as const
export type Lane=typeof lanes[number]
export const laneName={main:'主手顺',alt:'备选手顺'}
export const other=(lane:Lane):Lane=>lane==='main'?'alt':'main'

// Each seed leaves all corners aligned but changes the six edges. Apply
// BEFORE the inverse algorithm; a final U is the question's view offset.
export const backgrounds:Move[][]=[['M','U',"M'","U'"],['M2'],['M','U','M','U','M','U2']]
const angles:Move[][]=[[],['U'],['U2'],["U'"]]

// Teaching breaks in the alternate sequences, counting from the standard
// diagram. The alignment added by fullCmll stays in the last beat.
const breaks:Record<string,number[]>={
  'o-1':[4,8],'o-2':[5,9,13],'h-1':[4,8],'h-2':[4,8],'h-3':[4,8],'h-4':[3,8],
  'pi-1':[1,5,9],'pi-2':[4,7],'pi-3':[4,8],'pi-4':[4,8],'pi-5':[4,8],'pi-6':[1,5,9],
  'u-1':[4,8],'u-2':[4,7],'u-3':[4,7],'u-4':[4,7],'u-5':[4,8],'u-6':[1,5],
  't-1':[4,7,10],'t-2':[4,7],'t-3':[1,6],'t-4':[4,7],'t-5':[4],'t-6':[4,7],
  'l-1':[4,8],'l-2':[2,6,8],'l-3':[1,5,8],'l-4':[1,5],'l-5':[4],'l-6':[4,8],
  's-1':[4],'s-2':[5],'s-3':[2,6],'s-4':[3],'s-5':[3,7,10],'s-6':[4,8],
  'as-1':[4],'as-2':[1,5],'as-3':[4,8],'as-4':[4,8],'as-5':[5,8],'as-6':[1,4,8],
}

function route(card:FullCase,start:Cube,pre:Move[],lane:Lane) {
  const cuts=breaks[card.id]
  const parts=lane==='main'?card.beats.map(b=>b.moves):
    [0,...cuts].map((from,i)=>card.alternate.slice(from,cuts[i]))
  const moves=[...pre]
  const beats=parts.map((part,i)=>{
    const from=moves.length
    moves.push(...part)
    return {moves:part,from,to:moves.length,why:lane==='main'?card.beats[i].why:undefined}
  })
  const stop=beats.at(-1)!.from
  const frames=timeline(start,moves)
  const end=frames.at(-1)!
  return {moves,beats,stop,frames,end,eo:eoState(end)}
}
export function exercise(card:FullCase,angle:number,background:number) {
  const setup=[...backgrounds[background],...card.setup,...angles[angle]]
  const pre=angles[angle].map(inverseMove)
  const start=apply(solved,setup)
  const main=route(card,start,pre,'main'),alt=route(card,start,pre,'alt')
  return {setup,start,pre,main,alt}
}
export type Exercise=ReturnType<typeof exercise>

// Follow a physical piece, not the slot. Prefer a moving edge whose final
// position differs between the routes; never choose a stationary example.
export function tracking(ex:Exercise,lane:Lane) {
  const path=ex[lane]
  const before=path.frames[path.stop]
  const moving=six.filter(id=>slot(before,id)!==slot(path.end,id))
  const id=moving.find(id=>slot(ex.main.end,id)!==slot(ex.alt.end,id))??moving[0]
  const finish=slot(path.end,id)
  return {id,before,finish,good:!path.eo.bad.includes(finish),axis:path.eo.axis,count:path.eo.bad.length}
}
export type Guess={good:boolean;axis:boolean;count:number}
export function checkCorners(cube:Cube) {
  const match=identifyCmll(cube)
  if(!match)return {ok:false,message:'先恢复左右两桥，尤其检查后面的底角和底棱。'}
  if(match.id!=='skip')return {ok:false,message:'双桥已好，四角还没好。先看顶色，再逐侧检查两端角贴是否同色。'}
  if(match.post.length)return {ok:false,message:`四角彼此已对，只差 ${match.post[0]} 接上双桥。`}
  return {ok:true,message:'双桥完整，四角朝上且与桥对齐。六棱和中心可以未解。'}
}

export const phases={read:'辨易混对',hands:'主备练手',mix:'换角度综合'}
export type Phase=keyof typeof phases
type Recognition='new'|'retry'|'right'|'fixed'|'given'
export type Round={
  phase:Phase; id:string; angle:number; background:number; lane:Lane; answer:Recognition
  mode:'demo'|'web'|'setup'; step:number; setupStep:number; history:Move[]; guess?:Guess
}
export function resetPractice(q:Round,lane:Lane,background=q.background):Round {
  return {...q,background,lane,mode:'demo',step:0,setupStep:0,history:[],guess:undefined}
}
export function newRound(phase:Phase,id:string,first:Lane,previousAngle=0,given=false):Round {
  const choices=[1,2,3].filter(i=>i!==previousAngle)
  const angle=phase==='mix'?choices[Math.floor(Math.random()*choices.length)]:0
  return {phase,id,angle,background:0,lane:first,answer:phase==='hands'||given?'given':'new',
    mode:'demo',step:0,setupStep:0,history:[]}
}
export function recognize(q:Round,choice:string):Recognition {
  if(!['new','retry'].includes(q.answer)||!pairOf(q.id).includes(choice))return q.answer
  if(choice!==q.id)return 'retry'
  return q.answer==='retry'?'fixed':'right'
}

export const feelings=['顺手','要换手','会卡住','还没做完']
type Notes={grip:string; regrip:number[]; stuck:number[]; feel:string}
export type Hands={main:Notes;alt:Notes;first:Lane;preferred:Lane|'either';mistake:boolean}
export type Book=Record<string,Hands>
const laneOrMain=(lane?:Lane)=>lane==='alt'?'alt':'main'
export function handsFor(h?:Hands):Hands {
  function notes(n?:Notes):Notes {
    const marks=(a?:number[])=>Array.isArray(a)?a.filter(i=>Number.isInteger(i)&&i>=0&&i<10):[]
    return {grip:typeof n?.grip==='string'?n.grip.slice(0,120):'',
      regrip:marks(n?.regrip),stuck:marks(n?.stuck),feel:n&&feelings.includes(n.feel)?n.feel:''}
  }
  return {main:notes(h?.main),alt:notes(h?.alt),first:laneOrMain(h?.first),
    preferred:h?.preferred==='main'||h?.preferred==='alt'?h.preferred:'either',mistake:h?.mistake===true}
}

// Keep the first attempt on refresh. Reject unrelated or obsolete cursors;
// a prediction gate must still hold even if a saved step is out of bounds.
export function resume(q:Round|undefined,cards:FullCase[]):Round|undefined {
  const card=cards.find(c=>c.id===q?.id)
  if(!q||!card||!Object.hasOwn(phases,q.phase)||!lanes.includes(q.lane)||
    !['new','retry','right','fixed','given'].includes(q.answer)||
    !['demo','web','setup'].includes(q.mode)||![0,1,2].includes(q.background)||
    !(q.phase==='mix'?[1,2,3]:[0]).includes(q.angle))return
  const ex=exercise(card,q.angle,q.background),path=ex[q.lane]
  const g=q.guess
  const guess=q.phase==='mix'&&g&&typeof g.good==='boolean'&&typeof g.axis==='boolean'&&
    [0,2,4,6].includes(g.count)?g:undefined
  const locked=q.phase==='mix'&&!guess
  const cursor=(n:number,max:number)=>Number.isInteger(n)&&n>0?Math.min(n,max):0
  const history=Array.isArray(q.history)&&q.history.length<=4096&&
    q.history.every(m=>typeof m==='string'&&/^[UDLRFBMESrz]['2]?$/.test(m))?q.history:[]
  return {...q,mode:locked&&q.mode==='web'?'demo':q.mode,step:cursor(q.step,locked?path.stop:path.moves.length),
    setupStep:cursor(q.setupStep,ex.setup.length),history,guess}
}
