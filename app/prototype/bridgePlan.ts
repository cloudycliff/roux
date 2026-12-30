import {apply,complete,faceOf,find,solved,type Cube,type Face,type Move} from '../cube.ts'
import {observation,optionsFor,bridgesByStep} from '../bridgeLookup.ts'
import {seq} from '../course.ts'
import {fromEnd,left as leftBlock,right as rightBlock} from '../beginner.ts'

export type Side='lf'|'lb'
export type Pair=Side|'rf'|'rb'
export const locationMoves:Record<string,string>={UF:'',LU:"U'",RU:'U',UB:'U2',LF:"L' U'",LB:"L U'",RF:'R U',RB:"R' U",LD:"L2 U'",RD:'R2 U',DF:"M'",DB:'M2'}
export const slot=(c:Cube,id:string)=>observation(find(c,id)).split(':')[0]
const facing=(c:Cube,id:string,f:Face)=>faceOf(find(c,id).stickers[f]!)
const top=['U',"U'",'U2']
const around=(a:string,b:string)=>top.map(m=>a+' '+m+' '+b)
const common=[...top,'R',"R'",'R2','M',"M'",'M2',...around("B'","B")]
export function targets(side:Pair){return bridgesByStep[side]}
export function example(side:Pair|'rd',picks:string[]){
  const options=optionsFor(side)
  const k=side==='rd'?picks[0]:picks.length===2?picks.join('/'):Array.from(options.keys()).find(k=>k.startsWith(picks[0]+'/'))
  const groups=k&&options.get(k)
  return groups?apply(solved,fromEnd(groups.flat())):undefined
}
function prepare(c:Cube,id:string,actions:string[],goal:(q:Cube)=>boolean){
  const start=[find(c,id)]
  const seen=new Map<string,[Cube,string[]]>([[observation(start[0]),[start,[]]]])
  for(const [piece,path] of seen.values()){
    if(goal(piece))return path
    for(const a of actions){
      const next=apply(piece,seq(a)),key=observation(next[0])
      if(!seen.has(key))seen.set(key,[next,[...path,a]])
    }
  }
  throw Error('当前块占用了已完成的位置')
}
export type Beat={
  phase:number,title:string,body:string,why:string,moves:Move[],cube:Cube,end:Cube,
  focus:string[],aim:string,question?:'match'|'cross',cues?:string[]
}
export function plan(side:Pair,start:Cube){
  const [edge,corner]=targets(side),front=side[1]==='f',color=front?'蓝':'绿',depth=front?'前':'后'
  const right=side[0]==='r',base=right?'黄':'白'
  const both=[edge,corner],reserved=right?[...leftBlock,'RD',...front?[]:['RF','RDF']]:front?['LD']:['LD','LF','LDF']
  const beats:Beat[]=[]
  let cube=start
  const joined=()=>[...edge].every(f=>facing(cube,edge,f as Face)===facing(cube,corner,f as Face))
  const onTop=()=>both.every(id=>slot(cube,id).includes('U'))&&joined()
  function add(phase:number,title:string,body:string,why:string,m:string,aim:string,focus=both,question?:Beat['question'],cues?:string[]){
    const moves=seq(m),end=apply(cube,moves)
    if(!reserved.every(id=>complete(end,id)))throw Error('先核对前一步')
    beats.push({phase,title,body,why,moves,aim,focus,question,cues,cube,end})
    cube=end
  }
  if(!both.every(id=>complete(cube,id))){
    if(!onTop()){
      const protectedTurns=[...top,'M',"M'",'M2',...around("R'",'R'),...(front?around('R',"R'"):[])]
      const groups=right?protectedTurns:front?[...common,...around('F',"F'")]:common
      const path=prepare(cube,edge,groups,c=>slot(c,edge)==='DF')
      if(path.length)add(1,'藏棱，把'+base+color+'棱藏到下前',
        '看正面最下面一排的中间格。把'+base+color+'棱放到这里，'+base+'色朝前、朝下都行。',
        right?'左桥已经搭好，这次只借右层、顶层和中层。右层借完要关回去，让黄红底棱回家。':'先把棱藏到底层。等会儿转顶层调角，棱就不会跟着跑。',path.join(' '),
        '棱已藏在下前',[edge])
      const safe=groups.filter(m=>complete(apply(solved,seq(m)),'DF'))
      const setup=prepare(cube,corner,safe,c=>slot(c,corner).includes('U')&&'LR'.includes(facing(c,corner,'D')))
      if(setup.length){
        const up=slot(cube,corner).includes('U'),red=facing(cube,corner,'D')
        const turn=setup.join(' ')
        const sideName=facing(apply(cube,seq(turn)),corner,'D')==='L'?'左':'右'
        add(1,'调角，让红色朝'+sideName,
          (!up?'把'+base+color+'红角从底层带到顶层。':red==='U'?'红色朝上，光转顶层还是朝上。跟着示范转动侧层，把红色转到侧面。':'红色朝'+(red==='F'?'前':'后')+'，转一下顶层就能调好。')+'最后看一眼，棱还藏在下前吗？',
          '角上比'+base+color+'棱多出来的那一面是红色，叫“单独面”。从中层提棱时，它得朝左或朝右，'+base+'和'+color+'才有机会对齐。',turn,'红色朝'+sideName+'，棱还在下前')
      }
      const near=slot(cube,corner).includes('F'),first=near?"M'":'M2'
      const lifted=apply(cube,seq(first))
      const correct=[...edge].every(f=>facing(lifted,edge,f as Face)===facing(cube,corner,f as Face))
      add(2,'提棱试配，先猜哪一色朝上',
        (near?'角在前排。把中层往上拨一下（M′），让棱到上前。':'角在后排。把中层转半圈（M2），让棱到上后。')+'看顶面挨着的两格，再看'+(near?'前':'后')+'面挨着的两格。',
        '棱藏在下前，角在顶层，红色朝'+(facing(cube,corner,'D')==='L'?'左':'右')+'。提棱时，棱上朝'+(near?'前':'下')+'的颜色会翻到顶面。看看角块，顶面这两格会同色吗？',first,'比较两种颜色',both,correct?'match':'cross')
      if(!joined()){
        add(2,'配反了？藏棱，换边，再提棱',
          '撤回刚才那一手，把棱藏回下前。顶层转半圈（U2），让角换到'+(near?'后':'前')+'排，再从那边提棱。',
          base+'挨着'+color+'，就是配反了。红色已经朝侧面，只需换边提棱。角朝上的颜色不变，棱却换了另一色朝上。',
          near?'M U2 M2':"M2 U2 M'",base+'挨'+base+'，'+color+'挨'+color+'，配好了',both,undefined,
          ['藏棱，退回下前','转顶，让角换边','提棱，再比两色'])
      }
    }
    if(!onTop())throw Error('未能构建角棱对')
    const to=['',...top].find(m=>slot(apply(cube,seq(m)),edge)==='U'+edge[1])!
    if(to)add(3,'整对转到'+depth+'排','只转顶层，把'+base+color+'棱带到顶面最'+depth+'一排的中间。停一下，看角上的红色朝左还是朝右。',base+'挨'+base+'，'+color+'挨'+color+'，这就是配好的棱角对。现在把它当成一整块，准备放进'+(right?'右':'左')+depth+'方。',to,'棱已到上'+depth+'，看红色朝哪边')
    const left=facing(cube,corner,'D')==='L'
    if(right){
      const moves=front?(left?"R U' R'":"M' R U R'"):(left?"R' U R":"M R' U' R")
      add(3,'红色朝'+(left?'左，直接开槽':'右，先让中层带棱'),
        (left?'这对已经对准槽口。':'先转中层让棱换位，角留在顶层。')+'借右层打开右'+depth+'槽，转顶层把角送进去，再把右层关回原位。',
        '左面不能拆。用右层开门再关门，黄红底棱会一起回来。'+(front?'':'做完也要检查右前四格。'),moves,'已关回右层，检查右桥',both,undefined,
        [...(left?[]:['中层带棱']),'打开右'+depth+'槽','转顶送角','关回右层'])
    }else{
    const moves=front?(left?"F'":"r' F"):(left?'B':"r B'")
    add(3,'红色朝'+(left?'左，直接入槽':'右，先转双层'),
      (left?'转一下'+depth+'层（'+(front?'F′':'B')+'），整对一起落下。':'先把右边两层一起转（'+(front?'r′':'r')+'），再转'+depth+'层（'+(front?'F':'B′')+'）入槽。')+'做完检查，'+(front?'白红底棱还在原位吗？':'左前四格还完整吗？'),
      '白'+color+'棱已经在上'+depth+'。把配好的一对放回左'+depth+'两个位置，叫“入槽”。红色要从'+(left?'左':'右')+'面转到底面。',
      moves,'已入槽，检查三面',both,undefined,left?undefined:['右边两层一起转','整对入槽，红色朝下'])
    }
  }
  if(right)add(4,front?'右前四格接好了吗？':'两座桥都搭好了！',
    front?'右面前半块是黄色的 2×2，前面两格蓝，底下两格红。':'左边下面两排白，右边下面两排黄。两座桥都要前蓝、后绿、底红。',
    front?'看右层有没有关好。检查黄红底棱和整座左桥。':'对照两侧短边，防止前后放反。中层中心可以暂时错开。','',front?'右前完成，做右后':'双桥已核对',
    front?[...leftBlock,'R','RD',...both]:[...leftBlock,...rightBlock])
  else add(4,front?'左前的小方块拼好了吗？':'左桥搭好了吗？',front?'左面有一个白色的 2×2 小方块。再看它的另外两面，前面两格蓝，底下两格红。':'左面下面两排全白，底下靠左三格全红。再看前后两端，前面两格蓝，后面两格绿。',
    front?'白蓝棱角对接上白中心和白红底棱，就搭好了左桥的前半部分。':'底棱加前后两对，正好搭成一座桥。只看左面的白色，还可能把前后两对装反。','',front?'已核对，继续左后':'整座左桥已核对',['L',...reserved,...both])
  return beats
}
