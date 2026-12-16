import { apply, complete, faceOf, find, solved, turn, type Cube, type Face, type Move, type Scheme } from './cube.ts'
import { seq } from './course.ts'
import { slot } from './labModel.ts'
import { backSwap, eoDone, eoState, epDone, frontSwap, lrDone } from './lse.ts'
import { inverseMove } from './setup.ts'

export const edgeSlots=['UF','UB','UL','UR','DF','DB']
const edges=['UF','UB','LU','RU','DF','DB']
export const edgeAt=(c:Cube,pos:string)=>edges.find(id=>slot(c,id)===pos)!
export const nameOf=(id:string,s:Scheme)=>[...id].map(f=>s[f as Face]).join('')

// The F sticker of a matched top corner, not the moving centre, measures AUF.
const offsets={F:'',L:'U',B:'U2',R:"U'"} as const
export function offset(c:Cube) {
  return offsets[faceOf(find(c,'LUF').stickers.F!) as keyof typeof offsets]
}
export function alignment(c:Cube):Move[] {
  const m=offset(c)
  return m?[inverseMove(m)]:[]
}
export const attached=(c:Cube)=>lrDone(apply(c,alignment(c)))

// docs/14: identities in UF, UB, DF, DB order *after* correcting the centres.
const four=['UF','UB','DF','DB']
const finishes:Record<string,string>={
  ABCD:'',BADC:'M2 U2 M2 U2',CDAB:"M' U2 M2 U2 M'",DCBA:"U2 M' U2 M2 U2 M' U2",
  ADBC:"M2 U2 M' U2 M'",ACDB:'M U2 M U2 M2',DBAC:"M' U2 M' U2 M2",CBDA:'M2 U2 M U2 M',
  BDCA:`${backSwap} U2`,DACB:`U2 ${backSwap}`,CABD:`${frontSwap} U2`,BCAD:`U2 ${frontSwap}`,
}
export function finish(c:Cube) {
  if(!lrDone(c))throw Error('进入 EP 前先完成 EO、左右顶棱和顶层对齐')
  const center=complete(c,'U')?[]:seq('M2')
  const aligned=apply(c,center)
  const code=four.map(p=>'ABCD'[four.indexOf(edgeAt(aligned,p))]).join('')
  return {center,code,ep:seq(finishes[code])}
}

type Kind='lift'|'split'|'joint'
export type EdgeRoute={
  kind:Kind; moves:Move[]; eo:number; lr:number; center:number; code:string
  stops:{to:number;label:string}[]
}
export type EdgeCase={
  id:string; name:string; part:'lift'|'pair'|'mix'; setup:Move[]
  hint:string; why:string; routes:EdgeRoute[]
}

// For joint routes EO is also the end of the combined segment. Only a common
// top offset is allowed there; the next boundary must satisfy strict LR.
function route(start:Cube,kind:Kind,core:string,lrPart:string):EdgeRoute {
  const moves=seq(core),eo=moves.length
  const stops:EdgeRoute['stops']=[]
  function add(label:string,part:Move[]) {
    if(!part.length)return
    moves.push(...part)
    stops.push({label,to:moves.length})
  }
  if(eo)stops.push({label:kind==='joint'?'联合段':'单做 EO',to:eo})
  if(kind==='lift')add('沿对角提棱',['M2'])
  if(kind==='split'){
    const part=seq(lrPart)
    add('借空底位',part.slice(0,-2))
    add('配角、提棱',part.slice(-2))
  }
  add('对齐顶层',alignment(apply(start,moves)))
  const lr=moves.length,tail=finish(apply(start,moves))
  add('调中心',tail.center)
  const center=moves.length
  add('排四棱',tail.ep)
  return {kind,moves,stops,eo,lr,center,code:tail.code}
}

function lift(code:string,half:boolean,auf:string,index:number):EdgeCase {
  const setup:Move[]=[]
  // Merge turns across the EP/centre boundary on the physical setup only.
  const power=(m:Move)=>m.endsWith('2')?2:m.endsWith("'")?3:1
  for(const m of seq(`M2 ${auf} ${half?'M2':''} ${finishes[code]}`).reverse().map(inverseMove)){
    if(setup.at(-1)?.[0]!==m[0])setup.push(m)
    else {
      const n=(power(setup.pop()!)+power(m))%4
      if(n)setup.push((m[0]+['','','2',"'"][n]) as Move)
    }
  }
  const guided=['对照甲 · 沿对角提起','对照乙 · 再看顶中心','对照丙 · 反向接应','对照丁 · 追下后棱']
  return {
    id:`lift-${code}-${+half}-${auf==='U'?1:0}`,name:guided[index]??`独立预测 ${index-3}`,part:'lift',
    setup,routes:[route(apply(solved,setup),'lift','','')],
    hint:'把 DF、DB 当成位置。下前和上后交换，下后和上前交换。再想想转顶层会不会动到底下。',
    why:code==='DCBA'&&half?(index===1?'与甲的六枚棱和顶角完全相同，只有中层中心不同。':'')+'提起并对齐后，所有棱都对，中心却反了！调中心又带走四棱，不能停。':
      code==='ABCD'&&half?'中心反了也不一定要另排四棱。这次调中心的一手恰好也把四棱送回了家。':
      '先按两张贴纸认块，再查中心。顶层对齐不动底排；若还要调中心，别把刚才的底排当成最终底排。',
  }
}

// Keep each physical position distinct. Interleave directions, centre states
// and EP cases so a new question isn't just a relabelled demonstration.
function liftCases() {
  const codes=Object.keys(finishes)
  const all=Array.from({length:48},(_,i)=>{
    const n=i*19%48
    return lift(codes[n%12],n>=24,Math.floor(n/12)%2?'U':"U'",4+i)
  })
  const first=[lift('ABCD',false,"U'",0),lift('DCBA',true,"U'",1),
    lift('ABCD',true,'U',2),lift('BDCA',false,'U',3)]
  const rest=all.filter(q=>!first.some(a=>a.id===q.id))
  rest.forEach((q,i)=>{q.name=`独立预测 ${i+1}`})
  return [...first,...rest]
}

function pair(id:string,name:string,setupText:string,eo:string,lr:string,joint:string,hint:string,why:string):EdgeCase {
  const setup=seq(setupText),start=apply(solved,setup)
  return {id,name,part:id.startsWith('pair-')?'pair':'mix',setup,hint,why,
    routes:[route(start,'split',eo,lr),route(start,'joint',joint,'')]}
}

export const edgeCases:EdgeCase[]=[
  ...liftCases(),
  pair('pair-left','甲 · 两好在前列',"U2 M U2 M' U M' U' M'","M U' M",`${backSwap} U2 M2`,'M U M',
    '第一手 M 后，左目标在 DB。最后 M 会把它带到 UB。右目标应该从哪一格跟来？',
    "左目标 DF → DB 等候。右目标在 UL，用 U 把它送到 UB。最后 M 同时把左、右送到 UB、UF，刚好夹在同色角之间。改用 U′，右目标会从 UF 沉到 DF。"),
  pair('pair-right','乙 · 相同四坏，换目标',"M U2 M' U M' U M'",'M U M',`${backSwap} U2 M2`,"M U' M",
    '坏棱、中心和顶角都与甲一样。这次从 DF 出发的是哪枚目标？另一枚在顶层哪一侧？',
    "这次右目标从 DF 到 DB，左目标在 UR，必须用 U′ 送到 UB。最后 M 让右到 UB、左到 UF；沿用甲的 U，左会沉底。"),
  pair('pair-front','丙 · 从后列换入',"U2 M U2 M2 U2 M U2 M2 U M U' M","M' U' M'",`${frontSwap} U2 M2`,"M' U M'",
    '两好在后列。M′ 先把右目标从 DB 带到 DF。再想最后 M′ 哪一列向上。',
    '左目标从 UR 到 UF，右目标已在 DF。最后 M′ 将它们送至 UB、UF。两条色带虽已接好，顶中心却是底色。本题分步的收尾反而更省。'),
  pair('mix-bottom','两坏 · 目标都在底',"M2 U2 M U2 M U M' U' M U M' U' M'","M U' M U M' U' M'",'U2 M2',"M U M U' M' U M",
    '先转 M，再决定哪枚送出中层。别只看底下有两枚目标就直接提起：色向还没好。',
    '前四手让左目标从 DB 经 UB、UR 回到 UB，右目标从 DF 经 DB 到 UL。此时两好在后列，用 M′ U M 让两枚同时接角。分步最后两枚都在底，配好角再提起反而直接复原。'),
  pair('mix-top','两坏 · 先拆成四坏',"U2 M' U2 M U M' U' M' U' M'","M U M U' M",`${backSwap} U2 M2`,'M U M U M',
    '起点只有两坏。先看 M 后两好在哪，再追从 UB 出发的右目标。',
    '第一手把一坏翻好却新增三坏。右目标经 UF 到 UL，左目标经 DF 到 DB，重新得到甲的接应条件。最后两手 U M 把两目标一起送上去。'),
  pair('mix-back','两坏 · 反向接应',"M U2 M' U2 M2 U' M' U' M U M","M' U' M' U' M",`${backSwap} U2 M2`,"M' U' M' U M",
    '先追前两手：左目标从 UF 经 UB 到 UL，右目标由 UR 到 UB。现在谁会到底？',
    '第三手 M′ 让右目标沉到 DB，左目标留在 UL。接 U M，左到 UF、右到 UB。不要根据起始顶中心猜结尾；三次中层转向决定最终是底色在顶。'),
  pair('mix-hold','四坏 · 保护两侧',"U2 M U2 M2 U' M U' M U' M","M2 U' M' U M",`U' ${frontSwap} U' M2`,"M' U M' U M' U M",
    '另一种联合方式：最后一翻之前就把目标送到两侧，再让中层绕开它们。',
    '倒数第二手 U 让左、右目标从 UF、UB 各自退出到 UL、UR。末手只翻中间四坏，角也已对准。这次没有额外的顶层对齐。'),
  pair('mix-six','六坏 · 先减到两坏',"M' U2 M U2 M2 U M' U' M' U' M U M' U' M'","M U M U M' U' M U' M'",'U2 M2',"M U M U' M' U M U M",
    '前三手相同。把六坏减到左右两坏，再让它们进入中间。此后别丢掉 DB 和 DF 中的目标。',
    '前三手后，左在 DB、右在 DF。用 U′ 先让上后坏棱退出；M′ 再把右目标提到 UF。随后 U 送右到 UL，左在 DF，已是甲的目标位置。末段 M U M 后还要核对中心。'),
]

export type Question={prompt:string;options:string[];correct:number}
export function questions(q:EdgeCase,s:Scheme):Question[] {
  const start=apply(solved,q.setup),path=q.routes.at(-1)!
  const lr=apply(start,path.moves.slice(0,path.lr))
  const center={prompt:(q.part==='lift'?'':'按联合路线，')+'左右顶棱与顶层对齐后，要先调中心吗？',
    options:[`不用 · ${s.U}在顶`,`要 M2 · ${s.D}在顶`],correct:+(path.center>path.lr)}
  if(q.part==='lift'){
    const pairs=['UB UF','UF UB','UL UR','UR UL'].map(p=>p.split(' ').map(pos=>edgeAt(start,pos)).join(' ')).sort()
    return [
      {prompt:'提起并对齐顶层后，DF / DB 依次是哪两枚？',correct:pairs.indexOf(`${edgeAt(lr,'DF')} ${edgeAt(lr,'DB')}`),
        options:pairs.map(p=>p.split(' ').map(id=>nameOf(id,s)).join(' / '))},
      center,
      {prompt:'中心正确后，还要另排四棱吗？',options:['跳过 · 六面已好','继续排四棱'],correct:+(path.center<path.moves.length)},
    ]
  }
  const plans=q.routes.map(r=>r.moves.slice(0,r.eo).join(' ')).sort()
  const adjust=['不转','U',"U'",'U2']
  return [
    {prompt:'两路都能做 EO。哪一路能让两枚目标同时接上同色角？',options:plans,correct:plans.indexOf(path.moves.slice(0,path.eo).join(' '))},
    {prompt:'联合段结束后，顶层还要怎么对齐？',options:adjust,correct:adjust.indexOf(path.lr>path.eo?path.moves[path.eo]:'不转')},
    center,
  ]
}

export function checkFlow(c:Cube,s:Scheme) {
  if(epDone(c))return '六面已复原。左右顶棱、背面、底面和中心都对。'
  const {bad,axis,top}=eoState(c)
  if(bad.length)return `还剩 ${bad.length} 坏：${bad.join('、')}。若在组内，先走完；否则回 EO 重新集齐中层四坏。`
  if(!axis)return `零坏，但${s[top]}不在${s.U}${s.D}轴。回 EO 用中心调整卡，重找目标。`
  if(!eoDone(c))return '先复查双桥与顶角。'
  if(['LU','RU'].every(id=>slot(c,id).startsWith('D'))){
    return attached(turn(c,'M2'))?'两枚目标都在底，角已配好。M2 沿对角提起。':
      '两枚目标都在底，先别提。用顶层把上后角对准下前目标，上前角对准下后目标。'
  }
  if(!attached(c))return 'EO 已完成，目标还没同时接角。按两色重新找目标，借空底位，配角再提起。'
  if(!lrDone(c))return `两枚目标都已接角。还差 ${alignment(c)[0]} 对齐顶层，先别进 EP。`
  if(top==='D')return `LR 已好，中心还差半圈。先 M2，再看四棱。${epDone(turn(c,'M2'))?'这手恰好能复原。':'调完仍要排四棱。'}`
  return `LR 和中心都对。还要排四棱：${four.filter(id=>!complete(c,id)).join('、')} 未归位。`
}
