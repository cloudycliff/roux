import {
  apply, blockDone, complete, directions, faceOf, find, paired, solved, timeline,
  type Cube, type Face, type Move, type Scheme,
} from './cube.ts'
import { bothDone, leftDone } from './bridges.ts'
import { seq } from './course.ts'
import { eoState, epDone, lrDone } from './lse.ts'

export const fields=['setup','A','B'] as const
export type Field=typeof fields[number]
export type Lane='A'|'B'
export type View=Lane|'both'
export type Program=Record<Field,Move[]>
export const fieldNames={setup:'起点打乱',A:'路线 A',B:'路线 B'}
export const limit=256

export function parseProgram(text:Record<Field,string>):{program:Program;error?:never}|{error:string;program?:never} {
  const program:Program={setup:[],A:[],B:[]}
  for(const key of fields) {
    const line=text[key].trim().replace(/[’′]/g,"'")
    if(!line)continue
    const tokens=line.split(/\s+/)
    if(tokens.length>limit)return {error:`${fieldNames[key]} 最多 ${limit} 手。`}
    const i=tokens.findIndex(t=>!/^[UDRLFBMESrz]['2]?$/.test(t))
    if(i>=0)return {error:`${fieldNames[key]} 第 ${i+1} 手「${tokens[i].slice(0,20)}」无法识别，请检查大小写和空格。`}
    program[key]=seq(line)
  }
  return {program}
}

export const six=['UF','LU','UB','RU','DF','DB']
export const corners=['LUF','RUF','RUB','LUB']
const presets={
  pair:{
    name:'角棱配对',title:'角不动，棱往哪边卷？',link:'#pair/intro',
    setup:'D F2 B M',A:"M' F2 D'",B:"M F2 D'",targets:['LD','LDF'],
    prompt:'先看第一手，再看整对能否一起搬进左前下。相邻就算配好了吗？',
    why:'A 的 M′ 让底棱到上前，两张共享色都与角同向。B 的 M 把它送到下后，接着的 F2 只带走角。后两手相同，最后只有 A 接成左前小块。',
  },
  borrow:{
    name:'右桥借位',title:'旧棱回来了，新对呢？',link:'#sb/borrow',
    setup:"R U' R'",A:"R U R'",B:"R U' R'",targets:['RD','RF','RDF'],
    prompt:'先看右底棱借去了哪里。中间一手改方向，会影响谁回家？',
    why:'第一手后，旧棱停在前右，两个方向的顶转都碰不到它。A 把新棱送到上右，B 送到上左。最后 R′ 都接回旧棱，但只有 A 连新对也装好。',
  },
  protect:{
    name:'全程保护',title:'同样搭完，过程也一样吗？',link:'#sb/protect',
    setup:"B U B'",A:"B U' B'",B:"U' M R' U' R",targets:['LB','LDB','RB','RDB'],
    prompt:'逐手核对左后两块。若要求每一手后左桥都完整，该选哪条路？',
    why:'A 第一手就打开左后，第三手才还原。B 多用两手，改借中层 (M) 去取棱，整段不碰左桥。只检查终点两条都行；全程保护只有 B 符合。',
  },
  cmll:{
    name:'顶角',title:'同一组公式，起手角度重要吗？',link:'#cmll',
    setup:"F U R U' R' F'",A:"F R U R' U' F'",B:"U F R U R' U' F'",targets:corners,
    prompt:'先找四张顶色角贴。B 先转一次顶层，再做同一组动作。等双桥恢复再数朝上的角贴。',
    why:'A 把同侧的两张顶色贴放在左边再做，四角都朝上。B 预转后这两张贴纸换了面，照搬同一组动作并不能完成定向。读角时不用管顶棱。',
  },
  eo:{
    name:'EO 色向',title:'转中层之前，谁在圈内？',link:'#eo/compare',
    setup:"M' U'",A:'U M',B:'U2 M',targets:six,
    prompt:'比较第一手后的全场坏棱和中层坏棱。接一次 M，能翻好几枚，又会翻坏几枚？',
    why:'U 和 U2 都不改好坏。A 用 U 把左右两坏送进中层，四坏一次翻好。B 用 U2 让左右互换、前后互换，左右两坏仍在圈外，中层仍是两好两坏，M 后全场还是四坏。中心轴要另查。',
  },
  lr:{
    name:'左右顶棱',title:'接应的两角该去哪边？',link:'#lr/diagonal',
    setup:"U M2 U'",A:"U M2 U'",B:"U' M2 U",targets:['LU','RU'],
    prompt:'M2 把两枚目标送到对角。两条路线都把角调回去，哪一条能让棱的侧色也接上桥？',
    why:'下前的左目标走到上后。A 先把左侧两角送去后面接它，B 送去的是右侧两角。两边方向都对、角也归位，但 B 把两枚目标装反了。',
  },
  free:{
    name:'自由实验',title:'只改一手，会发生什么？',link:'#basics',
    setup:'',A:'',B:'',targets:[],
    prompt:'用打乱或手动转层设定共同起点，再写两条路线。轻点任意贴纸，就能在两边追同一枚块。',
    why:'',
  },
}
export type Experiment=keyof typeof presets
export const experiments=presets
export const experimentIds=Object.keys(presets) as Experiment[]
export function example(id:Experiment):Program {
  const {setup,A,B}=presets[id]
  return {setup:seq(setup),A:seq(A),B:seq(B)}
}
export function isExample(id:Experiment,program:Program) {
  return fields.every(key=>program[key].join(' ')===presets[id][key])
}

// Only durations are shared. Each lane still animates its own move, or holds its final cube.
export function sharedClock({A,B}:Program,view:View='both') {
  if(view!=='both')return view==='A'?A:B
  return Array.from({length:Math.max(A.length,B.length)},(_,i)=>
    B[i]?.endsWith('2')?B[i]:A[i]??B[i])
}
export function run({setup,A,B}:Program) {
  const start=apply(solved,setup)
  return {start,A:timeline(start,A),B:timeline(start,B)}
}
export function sample(frames:Cube[],moves:Move[],time:number) {
  const t=Math.min(Math.max(0,time),moves.length)
  const step=Math.floor(t),progress=t-step
  return {cube:frames[step],step,progress,move:progress?moves[step]:undefined}
}

export const pieceName=(id:string,s:Scheme)=>[...id].map(f=>s[f as Face]).join('')+
  (id.length===1?'中心':id.length===2?'棱':'角')
export function slot(c:Cube,id:string) {
  const [x,y,z]=find(c,id).p
  return (y>0?'U':y<0?'D':'')+(x<0?'L':x>0?'R':'')+(z>0?'F':z<0?'B':'')
}
export function facing(c:Cube,id:string,s:Scheme) {
  return Object.entries(find(c,id).stickers).map(([role,n])=>
    `${s[role as Face]}朝${directions[faceOf(n)]}`).join('、')
}

// Through EO a common U offset is fine. Don't read the six fixed slots if a bridge
// edge is still among them, or if the four top corners aren't matched yet.
function readCorners(c:Cube) {
  const top=corners.map(id=>find(c,id).stickers)
  const up=top.filter(t=>t.U![1]===1).length
  const sides:Face[]=['F','R','B','L']
  const pairs=up===4?sides.filter(f=>{
    const stickers=top.flatMap(t=>Object.entries(t).filter(([,n])=>faceOf(n)===f).map(([role])=>role))
    return stickers[0]===stickers[1]
  }).length:undefined
  return {up,pairs,aligned:corners.every(id=>complete(c,id))}
}
export function observe(frames:Cube[],step:number) {
  const c=frames[step]
  const firstBreak=leftDone(frames[0])?
    frames.findIndex((frame,i)=>i<=step&&!leftDone(frame)):undefined
  const both=bothDone(c)
  const top=both?readCorners(c):undefined
  const eo=top?.pairs===4?eoState(c):undefined
  const bad=eo?six.filter(id=>eo.bad.includes(slot(c,id))):undefined
  return {
    pair:paired(c,'LD'),block:blockDone(c),base:complete(c,'RD'),
    front:complete(c,'RF')&&complete(c,'RDF'),back:complete(c,'RB')&&complete(c,'RDB'),
    left:leftDone(c),firstBreak,both,top,eo,bad,
    lr:eo?.axis&&!bad?.length?lrDone(c):undefined,solved:epDone(c),
    centers:Object.fromEntries(c.filter(q=>q.id.length===1).map(q=>[slot(c,q.id),q.id])) as Record<Face,Face>,
  }
}

// Counting changed slots would mistake a U turn for flips. Follow the actual edge IDs.
export function eoChange(before?:string[],after?:string[]) {
  if(!before||!after)return
  return {
    fixed:before.filter(id=>!after.includes(id)).length,
    flipped:after.filter(id=>!before.includes(id)).length,
  }
}

export function selectionCorrect(answer:string[],selected:string[]) {
  return answer.length===selected.length&&answer.every(id=>selected.includes(id))
}

export function question(id:Experiment,c:Cube,s:Scheme) {
  const {bad,top}=observe([c],0)
  if((id==='eo'||id==='free')&&bad)return {
    prompt:'点出全部坏棱。如果没有，直接核对。',
    hint:`查顶面四棱、底面前后两棱。朝上或朝下的贴纸不是${s.U}也不是${s.D}，这枚才是坏棱。`,
    answer:bad,
  }
  if(id==='cmll'&&top)return {
    prompt:`点出所有${s.U}贴没有朝上的顶角。全朝上就直接核对。`,
    hint:'只看三色角，别把顶层的双色棱算进来。',
    answer:corners.filter(k=>find(c,k).stickers.U![1]!==1),
  }
  const answer=id==='borrow'?['RD']:id==='protect'?['LB','LDB']:
    id==='lr'?['LU','RU']:id==='cmll'?['LUF']:['LD','LDF']
  return {
    prompt:`找出${answer.map(k=>pieceName(k,s)).join('和')}，每块点一张贴纸。`,
    hint:'按整枚块的颜色组合找，位置可能变了。拖动查看被挡住的另一张贴纸。',
    answer,
  }
}

export type Session={
  version:1;program:Program;step:number;view:View;asking:boolean;tracked:string[];selected:string[]
}
function validSelection(ids:string[],max:number) {
  return Array.isArray(ids)&&ids.length<=max&&new Set(ids).size===ids.length&&ids.every(k=>k&&find(solved,k))
}
export function restore(id:Experiment,data?:Session,preset=example(id),fromCard=false):Session {
  if(data?.version===1&&fields.every(k=>{
    const moves=data.program?.[k]
    return Array.isArray(moves)&&moves.length<=limit&&moves.every(m=>typeof m==='string'&&/^[UDRLFBMESrz]['2]?$/.test(m))
  })&&['both','A','B'].includes(data.view)&&Number.isInteger(data.step)&&data.step>=0&&
    data.step<=sharedClock(data.program,data.view).length&&typeof data.asking==='boolean'&&
    validSelection(data.tracked,4)&&validSelection(data.selected,26))return data
  return {version:1,program:preset,step:0,view:'both',asking:id!=='free'&&!fromCard,tracked:[],selected:[]}
}
