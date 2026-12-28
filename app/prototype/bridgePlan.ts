import {apply,complete,faceOf,find,solved,type Cube,type Face,type Move} from '../cube.ts'
import {observation,optionsFor,bridgesByStep} from '../bridgeLookup.ts'
import {seq} from '../course.ts'
import {fromEnd} from '../beginner.ts'

export type Side='lf'|'lb'
export const locationMoves:Record<string,string>={UF:'',LU:"U'",RU:'U',UB:'U2',LF:"L' U'",LB:"L U'",RF:'R U',RB:"R' U",LD:"L2 U'",RD:'R2 U',DF:"M'",DB:'M2'}
export const slot=(c:Cube,id:string)=>observation(find(c,id)).split(':')[0]
const facing=(c:Cube,id:string,f:Face)=>faceOf(find(c,id).stickers[f]!)
const top=['U',"U'",'U2']
const around=(a:string,b:string)=>top.map(m=>a+' '+m+' '+b)
const common=[...top,'R',"R'",'R2','M',"M'",'M2',...around("B'","B")]
export function targets(side:Side){return bridgesByStep[side]}
export function example(side:Side,picks:string[]){
  const options=optionsFor(side)
  const k=picks.length===2?picks.join('/'):Array.from(options.keys()).find(k=>k.startsWith(picks[0]+'/'))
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
  focus:string[],aim:string,question?:'match'|'cross'
}
export function plan(side:Side,start:Cube){
  const [edge,corner]=targets(side),front=side==='lf',color=front?'蓝':'绿',depth=front?'前':'后'
  const both=[edge,corner],reserved=front?['LD']:['LD','LF','LDF']
  const beats:Beat[]=[]
  let cube=start
  const joined=()=>[...edge].every(f=>facing(cube,edge,f as Face)===facing(cube,corner,f as Face))
  const onTop=()=>both.every(id=>slot(cube,id).includes('U'))&&joined()
  function add(phase:number,title:string,body:string,why:string,m:string,aim:string,focus=both,question?:Beat['question']){
    const moves=seq(m),end=apply(cube,moves)
    if(!reserved.every(id=>complete(end,id)))throw Error('先核对前一步')
    beats.push({phase,title,body,why,moves,aim,focus,question,cube,end})
    cube=end
  }
  if(!both.every(id=>complete(cube,id))){
    if(!onTop()){
      const groups=front?[...common,...around('F',"F'")]:common
      const path=prepare(cube,edge,groups,c=>slot(c,edge)==='DF')
      for(const [i,m] of path.entries()){
        const last=i===path.length-1
        add(1,last?'把白'+color+'棱停在下前':'先把棱带到方便的位置',
          last?'将这枚棱放在底层靠你的中间。暂时不用管哪一贴朝下。':'只跟踪白'+color+'棱。先把它带到顶层，或在顶层调到中间一列。',
          '下前的棱不会被顶层带走。等它停好，就能单独调整角。',m,
          last?'棱已在下前':'核对亮起的棱',[edge])
      }
      const safe=groups.filter(m=>complete(apply(solved,seq(m)),'DF'))
      for(const m of prepare(cube,corner,safe,c=>slot(c,corner).includes('U')&&'LR'.includes(facing(c,corner,'D')))){
        const up=slot(cube,corner).includes('U'),red=facing(cube,corner,'D')
        add(1,up?'让角的红贴朝侧面':'把白红'+color+'角提到顶层',
          !up?'看角如何离开底层。这组结束后，检查白'+color+'棱还在下前。':red==='U'?'红贴朝上，光转顶层无法改变它。借侧层把角重新提起。':'红贴朝前或后，转顶层就能让它朝左或右。',
          '红色是角上多出的一贴。相遇时它要让出顶面和前后面，留给两种共享色。',m,'核对红贴和下前棱')
      }
      const lift=()=>slot(cube,corner).includes('F')?"M'":'M2'
      const first=lift(),correct=[...edge].every(f=>facing(apply(cube,seq(first)),edge,f as Face)===facing(cube,corner,f as Face))
      add(2,'提棱后，两块能配好吗？','红贴已经朝侧。角在'+(first==='M2'?'后面，转中层半圈，把棱送到上后。':'前面，把中列向上卷，让棱到上前。')+'看清两组颜色再判断。',
        '角和棱上，白贴要同向，两张'+color+'贴也要同向。仅仅挨在一起还不够。',first,'比较两种颜色',both,correct?'match':'cross')
      if(!joined()){
        add(2,'白贴错开了，先退回','只撤回刚才的提棱，让白'+color+'棱回到下前。保留角的摆位。','先把棱藏回去，下一次转顶就只会带走角。',first==='M2'?'M2':'M','棱已回到下前')
        add(2,'让角换到对面','把顶层转半圈。角换到另一侧，红贴仍朝侧面。','同一枚棱从下前到上前和上后，朝上的贴纸不同。换个位置相遇，就能把交叉的颜色对齐。','U2','角已到对面')
        add(2,'再提一次，比较两色','这次改从'+(lift()==='M2'?'后面':'前面')+'相遇。看两张白和两张'+color+'是否分别同向。','底色朝侧、棱在下前、角在顶层，这三个条件都满足时才能这样重试。',lift(),'两种颜色都对齐了')
      }
    }
    if(!onTop())throw Error('未能构建角棱对')
    const to=['',...top].find(m=>slot(apply(cube,seq(m)),edge)==='U'+edge[1])!
    if(to)add(3,'把配好的一对带到'+depth+'面','只转动顶层，让白'+color+'棱到上'+depth+'。两块一起移动。','先对准要去的槽位，再看红贴朝哪边。',to,'位置已对准')
    const left=facing(cube,corner,'D')==='L'
    const moves=front?(left?"F'":"r' F"):(left?'B':"r B'")
    add(3,'红贴朝'+(left?'左':'右')+'，送入左'+depth,
      left?'直接转'+depth+'层，把这一对一起落入槽位。':'把右边两层一起转，让这一对换个方向。再转'+depth+'层送进去。',
      '红贴最后要朝下。'+(left?'这一侧可以直接落下。':'这里的小写 r 指右边两层一起转。')+(front?'白红棱要留在原位。':'白蓝四格要保持完整。'),
      moves,'已入槽，检查侧面')
  }
  add(4,front?'左前四格拼好了吗？':'左桥完成了吗？',front?'左面四格白色，前面短边两格蓝色，底沿两格红色。':'左侧下两排都是白色。底沿三格红色，前面短边蓝色，后面短边绿色。',
    '同色的一面有时也会放错块。检查前后短边和底沿，才能确定搭对了。','',front?'已核对，继续左后':'整座左桥已核对',['L',...reserved,...both])
  return beats
}
