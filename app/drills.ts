import {
  apply, complete, direction, faceOf, find, layerNames, paired, position, rotation,
  solved, standard, turn, type Cube, type Face, type Move, type Scheme,
} from './cube.ts'
import { beat, seq, type Beat, type Unit } from './course.ts'
import { inverseMove } from './setup.ts'
import { bothDone, leftDone } from './bridges.ts'
import { cmll, suggestCard } from './cmll.ts'
import { backSwap, eoState, frontSwap, lse } from './lse.ts'

export const drillKinds=['pair','fb','sb','cmll','eo','lr','ep'] as const
export type DrillKind=typeof drillKinds[number]
const families=[['H','Pi'],['S','AS'],['U','T'],['L','O']]
export const drillFilters:Record<DrillKind,string[]>={
  pair:['配左底棱','配左前棱'],
  fb:['左底棱已归位','左底棱在外'],
  sb:['右底棱已归位','右底棱在外'],
  cmll:families.map(pair=>pair.join(' / ')),
  eo:['两坏','四坏','六坏','零坏 · 中心轴待调'],
  lr:['两枚都在顶层','一枚在底层','两枚都在底层'],
  ep:['中心已对齐','中心差半圈'],
}

type Task=Omit<Unit,'id'|'topic'|'blind'|'targets'>
type PickOne=<T>(choices:readonly T[])=>T
// Keep each draw local: colour changes, visiting other drills and replay do not advance it.
function picker(seed:number):PickOne {
  let state=seed>>>0
  return choices=>{
    state=(state+0x9e3779b9)>>>0
    let x=Math.imul(state^(state>>>16),0x21f0aaad)
    x=Math.imul(x^(x>>>15),0x735a2d97)
    return choices[((x^(x>>>15))>>>0)%choices.length]
  }
}
const inverse=(moves:Move[])=>moves.slice().reverse().map(inverseMove)
const top=['','U','U2',"U'"]
const name=(id:string,s:Scheme)=>Array.from(id,f=>s[f as Face]).join('')
function where(c:Cube,id:string) {
  const [x,y,z]=find(c,id).p
  const depth=z>0?'前':z<0?'后':'',height=y>0?'上':y<0?'下':''
  return x?(x>0?'右':'左')+depth+height:height+depth
}
// Cancel adjacent turns when composing physical setups; keep lesson beats intact.
function compact(moves:Move[]) {
  const out:Move[]=[]
  const power=(m:Move)=>m.endsWith('2')?2:m.endsWith("'")?3:1
  for(const m of moves){
    if(out.at(-1)?.[0]!==m[0])out.push(m)
    else {
      const n=(power(out.pop()!)+power(m))%4
      if(n)out.push((m[0]+['','','2',"'"][n]) as Move)
    }
  }
  return out
}

// With the corner fixed there are only 24 edge poses. Search the two actual pieces,
// not all 26 cubies, and stop as soon as both shared stickers match.
function pairRoute(c:Cube,edge:string) {
  const corner=find(c,'LDF')
  const moves=layerNames.filter(m=>!rotation(m).moving(corner.p))
    .flatMap(m=>seq(`${m} ${m}' ${m}2`))
  const queue:{cube:Cube;path:Move[]}[]=[{cube:[corner,find(c,edge)],path:[]}]
  const seen=new Set<string>()
  for(const {cube,path} of queue){
    if(paired(cube,edge))return path
    const key=cube[1].p.join()+faceOf(cube[1].stickers.L!)
    if(seen.has(key))continue
    seen.add(key)
    for(const m of moves)if(rotation(m).moving(cube[1].p))queue.push({cube:turn(cube,m),path:[...path,m]})
  }
  throw Error('未找到固定角的配对路线')
}

function pairTask(s:Scheme,pick:PickOne,filter:number):Task {
  const edge=filter?'LF':'LD', other=filter?'F':'D', single=filter?'D':'F'
  const partner=name(edge,s),corner=name('LDF',s)
  const setup:Move[]=[]
  for(let i=0;i<6;i++){
    const f=pick(['L','D','F','R','U','B','M'].filter(f=>f!==setup.at(-1)?.[0]))
    setup.push(...seq(f+pick(['',"'",'2'])))
  }
  let c=apply(solved,setup)
  if(paired(c,edge)){
    const slice=(['M','E','S'] as const)[find(c,edge).p.indexOf(0)]
    setup.push(slice)
    c=turn(c,slice)
  }
  const path=pairRoute(c,edge)
  const hints=[`找${corner}角多出的${s[single]}贴，再找${partner}棱所在的中层。`,
    `角在${where(c,'LDF')}，${s.L}朝${direction(c,'LDF','L')}；棱在${where(c,edge)}，${s.L}朝${direction(c,edge,'L')}。`,
    `试着固定角，先转 ${path[0]}。靠近后还要查${s[other]}贴。`]
  const beats=path.map((m,i)=>{
    c=turn(c,m)
    const last=i===path.length-1
    return beat(last?'核对两张共享贴':'只动棱，绕开角',m,
      `角不动，棱到${where(c,edge)}，${s.L}朝${direction(c,edge,'L')}、${s[other]}朝${direction(c,edge,other)}。`+
      (last?'两种颜色分别与角同向，不必入槽。':`还没两色同向。下一手用 ${path[i+1]} 单独转棱，避免两块一起走。`))
  })
  return {
    title:'角棱配对',intro:`把${corner}角和${partner}棱配成一对。可以移动任一块，不要求回到左桥。`,
    setup:compact(setup),hints,beats,check:`两张${s.L}贴同向，两张${s[other]}贴也同向。相邻但颜色交叉不算。`,
    assess:c=>paired(c,edge)?{ok:true,message:'两种共享色都对齐了。'}:
      {ok:false,message:`再比较${partner}棱和${corner}角的${s.L}贴与${s[other]}贴，分别看朝向。`},
  }
}

function bridgeTask(s:Scheme,pick:PickOne,filter:number,sb:boolean):Task {
  const side=sb?'R':'L',label=sb?'右':'左',base=side+'D',bottom=name(base,s)
  const beats:Beat[]=[]
  if(filter){
    const layer=sb?'R':pick(['L','D'])
    beats.push(beat('先找底棱',layer+pick(['',"'",'2']),
      `把${bottom}送到${label}下，${s[side]}朝${label}、${s.D}朝底。接下来分别检查前后两对。`))
  }
  const sides=pick(['FB','BF'])
  for(const f of sides){
    const front=f==='F',slot=front?'前':'后'
    const edge=side+f,corner=base+f
    const pair=`${name(edge,s)}棱和${name(corner,s)}角`
    // U/M keep an installed half intact. For SB, R or R' parks the old base
    // below U and outside M, so even the intermediate frames preserve the FB.
    const open=front?'R':"R'"
    const entry=sb?pick(['U',"U'",'U2',"U M U'","U' M2 U","U2 M' U"]):f+pick(['',"'",'2'])
    const insert=sb?`${open} ${entry} ${inverseMove(open)}`:entry
    // Work backwards from the slot. Only use preparation turns that actually
    // touch a target; an arbitrary U may miss both pieces below the top layer.
    const ready=apply([find(solved,edge),find(solved,corner)],inverse(seq(insert)))
    const prep=pick(['U',"U'",'U2','M',"M'",'M2','M U',"M' U'",'M2 U2',"U M U'",'U2 M U'].filter(text=>{
      let c=ready
      return inverse(seq(text)).every(m=>{
        if(!c.some(q=>rotation(m).moving(q.p)))return false
        c=turn(c,m)
        return true
      })
    }))
    beats.push(beat(`准备${label}${slot}一对`,prep,
      `把${name(edge,s)}棱调到${where(ready,edge)}、${name(corner,s)}角调到${where(ready,corner)}。${label}底棱不动。`))
    if(sb){
      beats.push(beat(`借到右${slot}`,open,`${bottom}的${s.D}贴转向${slot}面，等候位置既不在顶层也不在中层。`))
      beats.push(beat('从顶层接入',entry,
        `${pair}到右上棱位和右${slot}上角位。两块的${s.R}贴都朝右，旧底棱仍在右${slot}。`))
      beats.push(beat(`收回右${slot}`,inverseMove(open),`把新对送入右${slot}，同时带回${bottom}。整个过程没有借用左桥。`))
    }else{
      beats.push(beat(`装入左${slot}`,entry,
        `${pair}已经在${slot}层，两块的${s.L}贴同向。一起送入左${slot}，不碰左底棱${f===sides[1]?'和已完成的另一半':''}。`))
    }
  }
  const setup=compact([...seq("M U M'"),...inverse(beats.flatMap(b=>b.moves))])
  const start=apply(solved,setup)
  const check=`${label}面下两排都是${s[side]}，底沿${s.D}，前后两列分别是${s.F}、${s.B}。${sb?'左桥也要完整。':''}`
  return {
    title:sb?'搭右桥':'搭左桥',camera:[sb?36:-36,24],setup,beats,check,
    intro:sb?'从左桥出发，搭好右侧下两排，交卷时保留完整双桥。':'搭好左侧下两排，检查左中心、三枚棱和两个角。不限搭建次序。',
    strictLabel:sb?'每一步都要保持左桥完整':undefined,
    hints:[`先找${bottom}底棱，再把前后两个角分别和同侧的棱配对。`,
      `${bottom}在${where(start,base)}，${s.D}贴朝${direction(start,base,'D')}。${sb?'试着只用顶层、右层和中层 (M)。':'装前面时可以把后半块留在原地，反过来也行。'}`,
      `参考起手：${beats[0].moves.join(' ')}。${beats[0].why}`],
    assess:(c,history,strict)=>{
      if(sb&&strict){
        let frame=start
        for(const [i,m] of history.entries()){
          frame=turn(frame,m)
          if(!leftDone(frame))return {ok:false,message:`第 ${i+1} 手 ${m} 打开了左桥。恢复终点也不符合全程保护。`}
        }
      }
      if(sb&&!leftDone(c))return {ok:false,message:'左桥还没恢复，检查左侧下两排和相邻面的贴纸。'}
      if(sb?bothDone(c):leftDone(c))return {ok:true,message:sb?'双桥完整。':'左桥完整，侧面与底沿都已对齐。'}
      const missing=[side,base,side+'F',base+'F',side+'B',base+'B'].filter(id=>!complete(c,id))
      return {ok:false,message:`${label}桥还缺：${missing.map(id=>name(id,s)).join('、')}。检查位置和每张贴纸的朝向。`}
    },
  }
}

const classes=['O','H','Pi','U','T','L','S','AS']
const corners=['LUF','RUF','RUB','LUB']
const at=(c:Cube,id:string)=>c.find(q=>q.p.join()===position(id).join())!
const signature=(c:Cube)=>corners.map(id=>faceOf(at(c,id).stickers.U!)).join('')
const group=(c:Cube)=>suggestCard(signature(c))?.id??'o'
const classId=(label:string)=>label==='O'?'o':'o-'+label.toLowerCase()
function pairs(c:Cube) {
  return (['F','R','B','L'] as const).filter((side,i)=>{
    const sticker=(j:number)=>Object.entries(at(c,corners[j]).stickers).find(([,v])=>faceOf(v)===side)![0]
    return sticker(i)===sticker((i+1)%4)
  })
}
// Two short orientation cards can generate different permutations of the same
// signature. Index by the resulting stickers, not the last card in the setup.
function cornerSetups(){
  const units=cmll(standard),cards=units.filter(u=>u.id.startsWith('o-'))
  const groups:Record<string,Move[][]>={o:units.filter(u=>['j','y'].includes(u.id)).map(u=>u.setup)}
  for(const card of cards)groups[card.id]=[card.setup]
  for(const a of cards)for(const b of cards)for(const adj of top){
    const moves=compact([...a.setup,...seq(adj),...b.setup])
    if(moves.length>17)continue
    const c=apply(solved,moves),id=group(c)
    if(id!=='o'||pairs(c).length<4)groups[id].push(moves)
  }
  return groups
}
let cornerIndex:ReturnType<typeof cornerSetups>|undefined
function cmllTask(s:Scheme,pick:PickOne,filter:number):Task {
  const family=pick(families[filter])
  const cases=(cornerIndex??=cornerSetups())[classId(family)]
  const setup=compact([...seq(pick(['M','M2',"M'"])),...seq(pick(top)),...pick(cases),...seq(pick(top))])
  let c=apply(solved,setup)
  const units=cmll(s),base=units.find(u=>u.id==='read')!
  const sig=signature(c),suggestion=suggestCard(sig)
  const answer=classes.findIndex(label=>classId(label)===(suggestion?.id??'o'))
  const beats:Beat[]=[]
  function play(b:Beat){
    beats.push(b)
    c=apply(c,b.moves)
  }
  function useCard(id:string){
    const card=units.find(u=>u.id===id)!
    card.beats.forEach((b,i)=>play(i?b:{...b,title:`${card.title.split(' · ')[0]} · ${b.title}`,why:card.intro+b.why}))
  }
  if(suggestion){
    if(suggestion.adjust)play(beat('对准起手角度',suggestion.adjust,`原签名是 ${sig}。只转顶层，转到 ${classes[answer]} 卡的起手方向。`))
    useCard(suggestion.id)
  }
  const same=pairs(c)
  if(same.length===1){
    const align={L:'',F:'U',B:"U'",R:'U2'}[same[0]]
    if(align)play(beat('把同色对放左',align,'四角顶色都朝上，但只有一侧的两张角贴同色。让这一对到左边，准备邻换。'))
    useCard('j')
  }else if(!same.length)useCard('y')
  if(!complete(c,'LUF')){
    const align=top.find(m=>complete(apply(c,seq(m)),'LUF'))!
    play(beat('接上双桥',align,`四侧都已成对。把${s.F}色角贴带到前面，与桥的前侧对齐。`))
  }
  return {
    title:'顶角识别与复原',intro:`以${s.U}为顶色，先认顶角朝向，再复原四角并接上双桥。六棱位置不限。`,
    camera:[-32,35],setup,beats,check:base.check,assess:base.assess,
    question:{prompt:'转动视角看四角，哪种描述符合题面？',options:[...classes],answers:[answer],
      explain:`有 ${sig.split('U').length-1} 个角的${s.U}色朝上。`+({
        H:'前后或左右都有成对的顶色贴，共两组车灯，所以选 H。',
        Pi:'只有一侧有一对顶色贴，所以选 Pi。',
        S:'把唯一朝上的角放左前，右前角的顶色朝自己，所以选 S。',
        AS:'把唯一朝上的角放左前，右前角的顶色朝右，所以选 AS。',
        U:'把相邻两角摆在右边，左边两张顶色贴同朝左，所以选 U。',
        T:'把相邻两角摆在右边，左边两张顶色贴一前一后，所以选 T。',
        L:'两角在对角线上，所以选 L。',
        O:'四个都朝上，属于 O 类，跳过定向。'
      } as Record<string,string>)[classes[answer]]+
        (suggestion?`用专用公式时，${suggestion.adjust?'先转 '+suggestion.adjust+'，':''}做 ${classes[answer]}。也可以按“零左、一上、二前”复用小鱼。`:'再检查四侧的同色对。')},
    hints:[`先只数朝上的${s.U}色角贴。零张看双贴，一张辨镜像，两张看相邻还是对角，四张跳过定向。`,
      `左前上起，依次读到 ${sig}。字母是贴纸方向，不是手顺。`,
      `这是 ${classes[answer]} 类。${suggestion?.adjust?'先转 '+suggestion.adjust+'。':''}定向后${same.length===4?'四侧都成对，只需检查对齐。':same.length?'把唯一同色对放左，做邻换。':'零侧成对，做对角换。'}`],
  }
}

// Small, colour-independent quotients of the legal U/M subgroup. Keep one
// short physical setup per observation; vary the other pieces independently.
type Case={setup:Move[];filter:number}
function cases(actions:string[],key:(c:Cube)=>string,filter:(c:Cube)=>number) {
  const queue=[{cube:solved,setup:[] as Move[]}]
  const seen=new Set([key(solved)]),result:Case[]=[]
  for(const {cube,setup} of queue){
    const index=filter(cube)
    if(index>=0)result.push({setup,filter:index})
    for(const action of actions){
      const moves=seq(action),next=apply(cube,moves),k=key(next)
      if(seen.has(k))continue
      seen.add(k)
      queue.push({cube:next,setup:compact([...setup,...moves])})
    }
  }
  return result
}
let eoIndex:Case[]|undefined,lrIndex:Case[]|undefined
function eoCases(){
  return cases([...top.slice(1),'M',"M'",'M2'],c=>{
    const {bad,axis}=eoState(c)
    return bad.sort().join()+axis
  },c=>{
    const {bad,axis}=eoState(c)
    return bad.length?bad.length/2-1:axis?-1:3
  })
}
function eoTask(s:Scheme,pick:PickOne,filter:number):Task {
  const item=pick((eoIndex??=eoCases()).filter(x=>x.filter===filter))
  const prefix=seq(`${pick(top)} ${pick([frontSwap,backSwap,'M2'])} ${pick(top)}`)
  const setup=compact([...prefix,...item.setup])
  let c=apply(solved,setup)
  const start=eoState(c),axis=s.U+s.D
  const beats=inverse(item.setup).map(m=>{
    const before=eoState(c)
    // Either direction is valid if it gives the very same bad slots and axis.
    if(!m.endsWith('2')){
      const next=(move:Move)=>eoState(turn(c,move)).bad.sort().join()
      if(next(m)===next(inverseMove(m)))m=pick([m,inverseMove(m)])
    }
    c=turn(c,m)
    const after=eoState(c)
    if(m[0]==='U')return beat('换入下一批棱',m,
      `顶层不翻棱。中层里的坏棱从 ${before.middle.length} 枚变为 ${after.middle.length} 枚，底下两枚没动。`)
    if(m==='M2')return beat('沿对角调位',m,'中层半圈 (M2) 让上前与下后、上后与下前互换。每枚翻两次，好坏不变。')
    return beat('翻中层，重数方向',m,
      `中层 ${before.middle.length} 坏变好，${4-before.middle.length} 好变坏。现在全场 ${after.bad.length} 坏，顶中心是${s[after.top]}。`+
      (!after.bad.length?(after.axis?'中心也在上下轴。':'方向已好，中心轴还要调整。'):''))
  })
  const base=lse(s).find(u=>u.id==='direction')!
  return {
    title:'调整六棱方向',intro:`按${s.U}顶${s.D}底判断六棱方向并检查中心轴。保留双桥和顶角相对排列，不要求棱归位。`,
    setup,beats,check:base.check,assess:base.assess,
    hints:[`只读顶层四枚棱和底面前后两枚的上下贴，看到${s.U}或${s.D}都算好。`,
      `全场 ${start.bad.length} 坏，中层 ${start.middle.length} 坏。顶中心是${s[start.top]}，单独检查是否在${axis}轴。`,
      start.bad.length?`起手 ${beats[0].moves[0]}。${beats[0].why}`:'零坏但中心轴不符，按中心调整卡整组做完再检查。'],
  }
}

const targets=['LU','RU']
function lrCases(){
  return cases([...top.slice(1),'M2',frontSwap,backSwap],
    c=>[...targets,'LUF'].map(id=>where(c,id)).join('/'),c=>{
      // Do not include a pair already attached to its corners with only U left.
      if(targets.every(id=>find(c,id).p[1]===1&&faceOf(find(c,id).stickers[id[0] as Face]!)===
        faceOf(find(c,id==='LU'?'LUF':'RUF').stickers[id[0] as Face]!)))return -1
      return targets.filter(id=>find(c,id).p[1]<0).length
    })
}
function lrTask(s:Scheme,pick:PickOne,filter:number):Task {
  const item=pick((lrIndex??=lrCases()).filter(x=>x.filter===filter))
  const setup=compact([...seq(pick(epRoutes)),...item.setup])
  let c=apply(solved,setup)
  const label=(id:string)=>s.U+s[id[0] as Face]
  const places=targets.map(id=>`${label(id)}在${where(c,id)}`).join('，')
  const beats:Beat[]=[]
  function play(title:string,text:string,why:string){
    if(!text)return
    const b=beat(title,text,why)
    beats.push(b)
    c=apply(c,b.moves)
  }
  const adjust=(ok:(cube:Cube)=>boolean)=>top.find(m=>ok(apply(c,seq(m))))!
  for(const f of pick(['FB','BF'])){
    if(targets.includes(at(c,'D'+f).id))continue
    const col=f==='F'?'前':'后'
    const align=adjust(k=>targets.includes(at(k,'U'+f).id))
    play(`对准空的下${col}`,align,`下${col}不含目标，把一枚目标棱带到它正上方。顶层转动不会改变棱的好坏。`)
    const id=at(c,'U'+f).id
    play(`借${col}列存棱`,f==='F'?frontSwap:backSwap,
      `${label(id)}从上${col}到下${col}。另一列净位置不变，左右两棱对调，顶角偏半圈；整组结束方向恢复。`)
  }
  const front=at(c,'DF').id,back=at(c,'DB').id
  const role=front[0] as Face
  play('让角对接应',adjust(k=>find(k,role+'UF').stickers[role]![2]===-1),
    `下前的${label(front)}将去上后，先把${s[role]}色两角送到后面。`)
  play('沿对角提起','M2',`下前的${label(front)}到上后，下后的${label(back)}到上前。半转不改方向，两侧都应连成同色带。`)
  play('接回双桥',adjust(k=>complete(k,'LUF')),`两条色带一起回位，左${s.L}右${s.R}，再检查顶角。`)
  const base=lse(s).find(u=>u.id==='diagonal')!
  return {
    title:'左右顶棱归位',intro:`让${s.U+s.L}回上左、${s.U+s.R}回上右。顶角对齐双桥，六棱方向和中心轴保持正确。`,
    setup,beats,check:base.check,assess:base.assess,
    hints:['按颜色找目标，不要把现在占据上左、上右的棱当成目标。',places+'。只往没有目标的底位存棱。',
      '两枚都在底时，先把与下前目标同侧色的两角对到后面，再沿对角提起。下前去上后，下后去上前。'],
  }
}

// docs/14: the twelve even permutations after centre alignment, including skip.
const epRoutes=['','M2 U2 M2 U2',"M' U2 M2 U2 M'","U2 M' U2 M2 U2 M' U2",
  "M2 U2 M' U2 M'","M U2 M U2 M2","M' U2 M' U2 M2",'M2 U2 M U2 M',
  "M U2 M' U2","U2 M U2 M'","M' U2 M U2","U2 M' U2 M"]
function epTask(s:Scheme,seed:number,filter?:number):Task {
  // A full cycle of consecutive seeds visits every non-solved EP state once.
  const count=filter===undefined?23:filter?12:11
  const i=((seed%count+count)*7)%count+(filter===1?11:0)
  const offset=i>=11,index=(i+1)%12,route=epRoutes[index]
  const setup=compact([...inverse(seq(route)),...seq(offset?'M2':'')])
  const beats:Beat[]=[]
  if(offset)beats.push(beat('先对齐中心','M2',`顶中心是${s.D}。半转让${s.U}回顶，四棱也沿对角互换，必须重新看位置。`))
  const c=apply(solved,inverse(seq(route)))
  const four=['UF','UB','DF','DB']
  const fixed=four.find(id=>complete(c,id))
  const read=index===0?'中心调正后，四枚棱也都归位了。':
    fixed?`${name(fixed,s)}的两张贴纸都对。另三枚要循环，${name('DF',s)}在${where(c,'DF')}，${name('DB',s)}在${where(c,'DB')}。`:
    (['','前后两面两头同色、中心不同（眼睛），上下两面三格全同色（嘴巴）。','上下两面两头同色、中心不同（眼睛），前后两面三格全同色（嘴巴）。','四面都是两头同色、中心不同（眼睛）。'][index])
  if(route){
    const moves=seq(route),cut=moves[0]==='U2'?1:moves.length===4?3:2
    const first=moves.slice(0,cut),mid=apply(c,first)
    const track=four.find(id=>!complete(c,id)&&where(c,id)!==where(mid,id))!
    beats.push({title:fixed?'认清三循环方向':'区分两组对换',moves:first,
      why:read+`跟住${name(track,s)}：从${where(c,track)}到${where(mid,track)}。顶层半转也会带走左右顶棱和顶角。`})
    beats.push({title:'收回顶层，核对六面',moves:moves.slice(cut),
      why:`${name(track,s)}最终要回${where(solved,track)}。顶层半转成对出现，整组结束后左右棱与顶角复位。最后核对背面和底面。`})
  }
  const base=lse(s).find(u=>u.id==='back')!
  return {
    title:'最后四棱',intro:'从左右顶棱已归位的局面出发，复原整颗魔方。中心和每枚棱的两张贴纸都要对齐。',
    setup,beats,check:base.check,assess:base.assess,
    hints:[`先查顶中心是否为${s.U}。调中心后要重新认棱。`,'对齐中心后找两色都对的棱，不能只看上面和前面。',read],
  }
}

export function drill(kind:DrillKind,seed:number,s:Scheme,filter?:number):Unit {
  const choices=drillFilters[kind]
  if(filter!==undefined&&(!Number.isInteger(filter)||filter<0||filter>=choices.length))throw RangeError('无效的专项条件')
  const pick=picker(seed)
  const variant=filter??pick(choices.map((_,i)=>i))
  const task=kind==='pair'?pairTask(s,pick,variant):
    kind==='fb'||kind==='sb'?bridgeTask(s,pick,variant,kind==='sb'):
    kind==='cmll'?cmllTask(s,pick,variant):
    kind==='eo'?eoTask(s,pick,variant):
    kind==='lr'?lrTask(s,pick,variant):epTask(s,seed,filter)
  return {...task,topic:'drill',id:`${kind}-${seed}${filter===undefined?'':'-'+filter}`,blind:true,targets:[]}
}
