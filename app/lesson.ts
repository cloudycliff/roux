import { apply, blockDone, find, layerNames, paired, rotation, solved, type Cube, type Move, type Scheme } from './cube.ts'

export const chapters=['完整示范','拆开看','猜朝向','动手修','换题练']
export const alpha:Move[]=['D','F2','B','M']
export const beta:Move[]=['F2','U','D']
export type Step={ move:Move, title:string, why:string, track:'edge'|'corner' }
type Question={
  options:string[], answer:number, explain:string, hints:string[],
  feedback?:Record<number,string>, comparison?:{ids:string[],label:string,note:string},
  unaided?:boolean, referenceLabel?:string, nextLabel?:string
}
export type Lesson={
  id:string, chapter:number, name:string, title:string, intro:string, setup:Move[], steps:Step[],
  edge:'LD'|'LF', block?:boolean, camera?:[number,number],
  question?:Question, practiceFirst?:boolean, physicalSetup?:boolean,
  other?:Step[], otherCamera?:[number,number]
}
export function success(lesson:Lesson,c:Cube) {
  return lesson.block?blockDone(c):paired(c,lesson.edge)
}
const step=(move:Move,title:string,why:string,track:Step['track']='edge'):Step=>({move,title,why,track})
export const movesFor=(l:Lesson)=>l.steps.map(s=>s.move)
export const initial=(l:Lesson)=>apply(solved,l.setup)

// Bump when a setup, a solution path or the meaning of an answer changes.
export const pairVersion=1
export type PairPosition={step:number,alternative:boolean}
export const pairRules={free:'自由',corner:'一步固定角',edge:'一步固定棱'} as const
export type PairRule=keyof typeof pairRules
export type PairOrigin=PairPosition & {rule?:PairRule,undone?:boolean,recorded?:boolean}
export type PairProgress=PairPosition & {
  version:number, answer:number, hint:number, compare:boolean,
  physical:boolean, setupStep:number, practice:boolean,
  seen?:boolean, helped?:boolean, passed?:boolean,
  attempt?:PairOrigin & {history:Move[]}
}

export function assessPair(l:Lesson,cube:Cube,{step,rule='free',undone}:PairOrigin,history:Move[]) {
  const matched=success(l,cube)
  if(rule==='free')return {ok:matched}
  if(step!==0)return {ok:false,reason:'限定题须从题面起点重新开始。'}
  if(undone)return {ok:false,reason:'已撤销过操作，可以继续探索。点「重试」重新挑战一步配对。'}
  const corner=rule==='corner'
  // Until the first violation the protected piece is still at its original position.
  const pos=find(initial(l),corner?'LDF':l.edge).p
  const i=history.findIndex(m=>rotation(m).moving(pos))
  const moved=i<0?'':`第 ${i+1} 手 ${history[i]} 移动了要固定的${corner?'角':'棱'}块。`
  const over=history.length>1?`已用 ${history.length} 手，超过一步。`:''
  if(moved||over)return {ok:false,reason:(matched?'终点已配对，但过程未通过。':'')+moved+over}
  return {ok:matched}
}
const validMoves=new Set(layerNames.flatMap(layer=>[layer,`${layer}'`,`${layer}2`]))
const inRange=(n:number,max:number,min=0)=>Number.isInteger(n)&&n>=min&&n<=max

export function readPairProgress(l:Lesson,raw:string):PairProgress|undefined {
  try {
    const p:PairProgress=JSON.parse(raw)
    const q=l.question
    const validPosition=({step,alternative}:PairPosition)=>typeof alternative==='boolean' &&
      inRange(step,alternative?l.other?.length??-1:l.steps.length)
    if(p.version!==pairVersion || !validPosition(p) ||
      ![p.physical,p.practice,p.compare].every(v=>typeof v==='boolean') ||
      ![p.seen,p.helped,p.passed].every(v=>v===undefined||typeof v==='boolean') ||
      !inRange(p.setupStep,l.physicalSetup?l.setup.length:0) || (p.physical&&!l.physicalSetup) ||
      !inRange(p.answer,q?.options.length??-1,-1) || !inRange(p.hint,q?.hints.length??0) ||
      (p.compare&&!q?.comparison) || (q&&p.answer<0&&(p.step||p.compare||p.alternative)))return
    const a=p.attempt
    if(a!==undefined && (!validPosition(a) || !Array.isArray(a.history) ||
      ![a.undone,a.recorded].every(v=>v===undefined||typeof v==='boolean') ||
      (a.rule!==undefined && a.rule!=='free' && (!l.other||a.step!==0||!['corner','edge'].includes(a.rule))) ||
      a.history.length>4096 || !a.history.every(m=>validMoves.has(m))))return
    return p
  } catch {return undefined}
}

export function lessons({L,D,F}:Scheme):Lesson[] {
  const corner=L+D+F, base=L+D, front=L+F
  const pair=step("M'",'让棱去找角',`角的${L}贴朝前，棱的${L}贴却朝下。只把中层 (M′) 往上勾，角就不会动。棱到了上前，两张${L}贴都朝前，两张${D}贴都朝上。`)
  const bring=step('F2','把另一枚棱带到左边',`${front}棱在右前，要去正对面的左前，所以前面转半圈。刚配好的两块也都在前层，会一起走，不会散。`)
  const finish=step("D'",'一起送回左下',`从底面看逆时针转 90°。底层带着这对回到左边，却不会碰到已经就位的${front}棱。`)
  const repair=[
    step('M','绕到下后',`让中层前面往下滚 (M)。${L}贴从前面到底面，${D}贴朝后。先让棱离开角，给它找一条新路。`),
    step('B2','在背面掉头',`点「背面」看这一手：后面转半圈，${D}贴仍然朝后，${L}贴从底面到了顶面。角不在后层，不会被带走。`),
    step('M','回到角旁',`中层前面往下滚 (M)，把上后的棱带到上前。${L}转到前面，${D}转到顶面，现在两种颜色都对齐了。`),
  ]
  const guess=(isB:boolean):Lesson=>({
    id:isB?'beta':'alpha',chapter:2,name:isB?'局面乙':'局面甲',edge:'LD',setup:isB?beta:alpha,physicalSetup:true,
    title:`${L}贴会朝哪一面？`,
    intro:`角不动，仍把中层 (M′) 往上勾 90°。现在下前棱的${L}贴朝${isB?'前':'下'}。先预测，再验证。`,
    steps:[isB?step("M'",'到了同一格，却没配好',`棱的${L}贴到了顶面，角的${L}贴还朝前。两块虽然紧挨着，但共享色交叉了，一起搬也还是错的。`):pair],
    question:{
      options:['朝前','朝上','只知道它会到上前'],answer:isB?1:0,
      feedback:{2:'位置对了，再看朝向'},
      comparison:{ids:['alpha','beta'],label:'同步对照甲乙',note:`同一手，两种结果。只跟着棱上的${L}贴，看它最后朝前还是朝上。`},
      explain:isB?`两题的落格一样。乙的${L}贴朝上，甲的${L}贴朝前。要修好乙，得让一块相对另一块转动。`:`棱去上前，${L}贴从底面转到前面，${D}贴从前面转到顶面。和角的两张贴纸各自同向。`,
      hints:[`只看${base}棱。换到底面看，找它的${L}贴。`,`角的${L}贴一直朝前。`,`中层 (M) 转动时，左右两侧的角都不动。`,'往上勾时，底面到前面，前面到顶面。',`这次${L}贴从${isB?'前面转到顶面':'底面转到前面'}。`],
    }
  })
  const options=['已经配好','一步可配','平行但一步不行','不平行']
  function quiz(id:string,n:number,setup:Move[],answer:number,explain:string,steps:Step[],camera:[number,number],other?:Step[]):Lesson {
    return { id, chapter:4, name:`第 ${n} 题`,title:'换个搭档，能一步配好吗？',
      intro:`找${front}棱与${corner}角。目标是两种共享色分别同向，不要求入槽。半转也算一手。`,
      edge:'LF',setup,steps,camera,other,otherCamera:other?[-35,26]:undefined,
      question:{options,answer,explain,unaided:true,referenceLabel:'看判断依据',nextLabel:'下一道题',hints:[
        `先找${front}棱，再找${corner}角。可以拖动观察背面。`,
        `这两块共享${L}和${F}。角上多出来的${D}贴朝哪？`,
        '棱不接触哪两个相对的面？它所在的中层就与这两个面平行。',
        `已配好就停。否则先看${D}贴和棱所在中层是否平行，再追${L}贴。`,explain
      ]}}
  }
  return [
    {id:'intro',chapter:0,name:'完整示范',title:'拼出左桥的前半块',edge:'LD',block:true,setup:alpha,
      intro:`点播放，先只盯着${base}棱。它先去找${corner}角，再和角一起接上${front}棱。算上左中心，正好拼成 1 × 2 × 2 小块。`,
      steps:[pair,bring,finish]},
    {id:'keep-base',chapter:1,name:'留下底棱',title:'已经在家的棱，先别动',edge:'LF',block:true,setup:["F'"],camera:[-32,-28],
      intro:`${base}棱已在左下。看右前下的角：${L}朝下，${F}朝前。哪枚棱跟它一样？`,
      steps:[step('F',`留下${base}棱`,`角和${front}棱一起转入左前。${base}棱不在前面，整手都没动。`)]},
    {id:'swap-partner',chapter:1,name:'换个搭档',title:'同一枚角，这次带谁？',edge:'LD',block:true,setup:['D'],camera:[-32,-28],
      intro:`角还在右前下。换成${front}棱已经在左前了。现在让${base}棱和角一起走，不必先做底棱。`,steps:[finish]},
    {id:'track-sticker',chapter:1,name:'追一张贴纸',title:`跟住棱上的${L}贴`,edge:'LD',setup:alpha,camera:[-28,-22],
      intro:`上下拖动看底面。${base}棱在下前，角在左前上。先把时间轴拖到一半，看${L}贴是怎样从底面翻上来的。`,steps:[pair]},
    {id:'parallel',chapter:1,name:'倒过来看',title:'为什么要看平行？',edge:'LD',setup:['D','F2','B'],
      intro:`从已经配好的一对倒着看。角比棱多一张${F}贴，朝左。能一步拆开的局面，倒放就能一步配好。`,
      steps:[step('M','单独移走棱',`棱在中层里走，角上的${F}贴仍朝左，和中层平行。`),step("M'",'送回棱','两种颜色重新对齐。'),
        step('L','单独移走角',`转左面，${F}贴仍朝左，棱还在中层。两种拆法都保持平行，但平行不保证两色对齐。`,'corner'),
        step("L'",'送回角','回到起点。若两块一同转动，相对关系不会变，就无法拆开。','corner')]},
    guess(false),guess(true),
    {id:'repair',chapter:3,name:'修正错配',title:'让棱从背面绕回来',edge:'LD',setup:beta,practiceFirst:true,
      intro:`从乙转动前开始。${L}贴在前面，直接向上卷会错配。试着把棱送到下后，切到「背面」看它掉头，再送回角旁。`,
      steps:repair},
    quiz('two-solutions',1,['F2','U','B2'],1,`棱在前右，${D}贴朝上，和水平中层平行。可以让棱来找角，也可以让角来找棱。`,
      [step("E'",'固定角',`水平中层转动，棱来到左前，${L}朝前、${F}朝左。`)],[35,30],
      [step("U'",'固定棱',`顶层逆时针转动，角来到右前上，${L}朝右、${F}朝前。`,'corner')]),
    quiz('crossed',2,['F2','U','R2'],2,`棱在右后，角的${D}贴平行于水平中层。试着把棱送到左前，看看两种颜色。`,
      [step('E2','验证反例',`棱到了左前，${L}朝左、${F}朝前。和角正好交叉。换成固定棱，也不能一步配好。`)],[138,28]),
    quiz('already-paired',3,['F','R','U'],0,`看上左棱和左后上角：${L}都朝上、${F}都朝左。不必为了配对再转一次。`,[],[-142,32]),
    quiz('skew',4,['F2','U','R'],3,`棱在上右，所在中层平行于前后面，角的${D}贴却朝上。先调整，再配对。`,
      [step('R','先让棱进入水平中层',`棱来到右后。现在${D}贴平行于水平中层了，但这正是第 2 题，仍要检查颜色。`)],[36,29]),
  ]
}
