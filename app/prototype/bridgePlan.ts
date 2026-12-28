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
      if(path.length)add(1,'把白'+color+'棱停在下前',
        '跟着亮起的棱，把它送到底层靠你的中间。白贴朝前或朝下都行。',
        '先让棱停在顶层转不到的地方，等会儿就能单独调角。',path.join(' '),
        '棱已在下前',[edge])
      const safe=groups.filter(m=>complete(apply(solved,seq(m)),'DF'))
      const setup=prepare(cube,corner,safe,c=>slot(c,corner).includes('U')&&'LR'.includes(facing(c,corner,'D')))
      if(setup.length){
        const up=slot(cube,corner).includes('U'),red=facing(cube,corner,'D')
        add(1,'让顶层的角红贴朝侧',
          !up?'把白红'+color+'角从底层提上来，让红贴朝左或朝右。':red==='U'?'红贴朝上，光转顶层无法改变它。借侧层把角重新提起。':'红贴朝前或后，转顶层就能让它朝左或右。',
          '棱只有白和'+color+'。把角上多出的红贴让到侧面，白和'+color+'才能跟棱对齐。',setup.join(' '),'角在顶层，棱仍在下前')
      }
      const lift=()=>slot(cube,corner).includes('F')?"M'":'M2'
      const first=lift(),correct=[...edge].every(f=>facing(apply(cube,seq(first)),edge,f as Face)===facing(cube,corner,f as Face))
      add(2,'提棱后，两块能配好吗？','红贴已经朝侧。角在'+(first==='M2'?'后面，转中层半圈，把棱送到上后。':'前面，把中列向上卷，让棱到上前。')+'看清两组颜色再判断。',
        '角和棱上，白贴要同向，两张'+color+'贴也要同向。仅仅挨在一起还不够。',first,'比较两种颜色',both,correct?'match':'cross')
      if(!joined()){
        add(2,'两色交叉，换一边相遇',
          '先退回刚才提棱的一手。顶层转半圈，只带走角。再把棱提到上'+(first==='M2'?'前':'后')+'。',
          '从另一边提起，棱朝上的颜色就换了。角的顶色没变，这次两种颜色都能对上。',
          first==='M2'?"M2 U2 M'":'M U2 M2','两种颜色都对齐了')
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
