import {cmll,readCorners,suggestCard,fishStart,fishRule,pairRule,orientationName} from '../cmll.ts'
import {four,epHelp,cornerColors,lrHelp,eoHelp,places,type Place} from '../edgeHelp.ts'
import {backSwap,frontSwap,eoState} from '../lse.ts'
import {corners,six,fromEnd,left} from '../beginner.ts'
import {routeOf,seq} from '../course.ts'
import {apply,standard,solved,directions,type Face,complete,faceOf,find,type Cube,type Move} from '../cube.ts'
import {plan,slot,locationMoves,type Beat} from './bridgePlan.ts'

export const units={
  rd:'右底棱',rf:'右前黄蓝对',rb:'右后黄绿对',
  orient:'顶角定向',permute:'顶角换位',eo:'六棱方向',lr:'左右顶棱',ep:'最后四棱',
}
export type Unit=keyof typeof units
export const stages=Object.keys(units) as Unit[]
export type Flow={unit:Unit,beats?:Beat[],cursor?:number}
export function group(cube:Cube,focus:string[],title:string,why:string,body:string,moves:Move[],aim:string,phase=1):Beat{
  return {cube,focus,title,why,body,moves,aim,phase,end:apply(cube,moves)}
}
function base(c:Cube){
  const beats:Beat[]=[]
  function add(title:string,why:string,body:string,m:string,aim:string,phase=1){
    const b=group(c,['RD','R'],title,why,body,seq(m),aim,phase)
    beats.push(b);c=b.end
  }
  if(!complete(c,'RD')){
    const path=locationMoves[slot(c,'RD')]
    if(path)add('先把黄红棱带到上前','和左底棱一样，先统一位置，再看朝向。这次要保住整个左桥。','只转右层、中层或顶层，把黄红棱带到顶面前排中间。',path,'已到上前，看红色')
    if(faceOf(find(c,'RD').stickers.D!)!=='U')add('红色朝前，先翻棱','黄色朝上时直接往右拨，红色会撞上黄中心。','中层往上拨，顶层再转半圈。回到上前，红色就朝上了。',"M' U2",'红色已朝上')
    add('对上黄中心，落下右底棱','红色朝上、黄色朝前，这是熟悉的标准形态。','顶层前排往右拨，黄色接上黄中心。右层转半圈，让红色落到底面。',"U' R2",'已放好，检查两边')
  }
  add('右底棱放好了吗？','接下来做右桥，右层可以暂时打开，每组结束要关回来。','黄中心下方是黄色，同一条棱底下是红色。左桥还完整吗？','','底棱已对，做黄蓝对',4)
  return beats
}
const cards=cmll(standard).filter(c=>c.topic==='cards')
const card=(id:string)=>cards.find(q=>q.id===id)!
const pairTurns:Partial<Record<Face,string>>={F:'U',R:'U2',B:"U'",L:''}
export function cornerExample(stage:'orient'|'permute',key:string){
  if(stage==='orient'&&key==='UUUU'||stage==='permute'&&key==='all')return solved
  const match=stage==='orient'?suggestCard(key):key==='none'?{id:'y',adjust:''}:
    key in pairTurns?{id:'j',adjust:pairTurns[key as Face]!}:null
  if(!match)return
  return apply(solved,fromEnd([...seq(match.adjust),...routeOf(card(match.id))]))
}
function cornerRoute(unit:'orient'|'permute',c:Cube){
  const orient=unit==='orient'
  const beats:Beat[]=[]
  function add(title:string,why:string,body:string,moves:Move[],aim:string,phase=1){
    const b=group(c,corners,title,why,body,moves,aim,phase)
    beats.push(b);c=b.end
    return b
  }
  const u=card(orient?'o-s':'j')
  const name=orient?'小鱼 S':'邻换 J'
  const chunks=u.beats.map(b=>b.moves.join(' ')).join('  ·  ')
  for(let round=1;;round++){
    const {signature,pairs}=readCorners(c)
    if(!orient&&signature!=='UUUU')throw Error('先让四角橙色朝上')
    if(orient?signature==='UUUU':pairs.length===4)break
    if(round>(orient?3:2))throw Error('请重新核对顶角')
    let adjust:string,read:string,ready:string,go:string
    if(orient){
      const start=fishStart(signature)!
      adjust=start.adjust
      read='有 '+start.count+' 个角的橙色朝上。'+fishRule
      ready='让左前上角的橙色朝'+directions[start.target]+(start.target==='F'?'，也就是朝自己。':'。')
      go='左前上角的橙色已经朝'+directions[start.target]+'。做完整组，再数一次。'
    }else{
      adjust=pairs.length?pairTurns[pairs[0]]!:''
      read=pairs.length?'只有'+directions[pairs[0]]+'面顶排两端同色，忽略夹在中间的棱。':'四侧都找不到同色对。先做一次 J，造出一对。'
      ready=pairs.length?'把这对摆到左面，什么颜色都行。':'保持拿法，不用预转顶层。'
      go=adjust?pairRule:pairs.length?'这对已经在左面，直接做 J。':ready
    }
    if(round===1){
      const shape=orient?orientationName(signature)+' 类，这里复用小鱼 S':
        pairs.length?'一对，用 J 邻换':'零对，这里用两次 J 代替 Y'
      read=shape+'。'+read
    }
    if(adjust)add('只转顶层，准备做'+name,read,ready,seq(adjust),ready)
    const formula=add(name+' · 第 '+round+' 轮',(adjust?'':read)+go,chunks,routeOf(u),'')
    const after=readCorners(formula.end)
    if(orient){
      const wasOne=signature.split('U').length===2
      formula.aim=after.signature==='UUUU'?'四个橙角都朝上':
        wasOne?'仍有一个橙角朝上，但侧贴方向变了':'现在应有一个橙角朝上'
    }else{
      formula.aim=after.pairs.length===4?'四侧顶排两端各自同色':
        directions[after.pairs[0]]+'面出现一对，下一轮把它放左边'
    }
    formula.cues=u.beats.flatMap(q=>q.moves.map(()=>q.title))
  }
  add(orient?'四个角的橙色都朝上了吗？':'四个侧面都有同色角对吗？',
    orient?'顶色是橙色。只看四个角，忽略中心和十字。':'看每一侧顶排最左和最右两格，中间的棱可以不同色。',
    orient?'绕一圈确认双桥都已恢复。下一步只调整四角之间的相对位置。':'四侧各有一对、两座桥完好就可以继续。顶层整排错开没关系，稍后一起对齐。',[],'双桥完整，四角已核对',4)
  return beats
}
export function eoExample(bad:Place[],axis:boolean){
  const groups=eoHelp(bad,axis)
  if(groups)return apply(solved,fromEnd(groups.flatMap(g=>g.moves)))
}
const positions=Object.keys(places) as Place[]
export const badNames=(c:Cube)=>eoState(c).bad.map(p=>places[p as Place]).join('、')||'没有坏棱'
function shape(c:Cube){
  const bad=eoState(c).bad
  const track=positions.filter(p=>bad.includes(p)===(bad.length===2))
  const front=track.includes('UF'),back=track.includes('UB')
  if(bad.length===2)return front&&track.includes('DB')||back&&track.includes('DF')
  return front&&track.includes('DF')||back&&track.includes('DB')
}
// Top turns and the two column exchanges move the tracked edges without flipping them.
function arrange(c:Cube){
  const seen=new Map<string,[Cube,string[]]>([[badNames(c),[c,[]]]])
  for(const [current,path] of seen.values()){
    if(shape(current))return path
    for(const m of ['U',"U'",'U2',frontSwap,backSwap]){
      const next=apply(current,seq(m)),k=eoState(next).bad.sort().join()
      if(!seen.has(k))seen.set(k,[next,[...path,m]])
    }
  }
  throw Error('请重新核对六棱')
}
function eoRoute(c:Cube){
  const beats:Beat[]=[]
  function add(title:string,why:string,m:string,cues?:string[]){
    const before=eoState(c),b=group(c,six,title,why,'坏棱位置 · '+badNames(c)+'。只读上面四格和底面前后两格，看到红或橙就是好棱。',seq(m),'')
    b.aim='转完有 '+eoState(b.end).bad.length+' 枚坏棱 · '+badNames(b.end)
    b.cues=cues
    if(!before.axis)b.focus=[...six,'U','F','D','B']
    beats.push(b);c=b.end
  }
  if(!eoState(c).axis)add('先把红橙中心转回上下','顶中心是蓝或绿。中层转四分之一圈，让红或橙回到上面，再重新数坏棱。','M')
  if(eoState(c).bad.length===6)add('六坏先变两坏','六枚都坏，先翻中层四枚，再转顶层换两枚进来，最后把中层转回来。',"M U M'",['翻四枚','转顶换人','中层退回'])
  for(const n of [2,4]){
    if(eoState(c).bad.length!==n)continue
    const why=n===2?'两坏看坏棱。把一枚放上面，一枚放下面，前后一远一近。':'四坏反过来找两枚好棱。把它们摆到同一列，一上一下。'
    for(const m of arrange(c)){
      const swap=m.includes(' ')
      add(swap?'借'+(m===frontSwap?'前':'后')+'列上下换棱':'转顶层，'+(n===2?'把两坏分远':'把两好对齐'),
        why+(swap?'中层打开、顶层半圈、中层关回。左右也会互换。':'只转顶层不改变好坏。'),m)
    }
    const frontBad=eoState(c).bad.includes('UF')
    add(n===2?'两坏分远了，转成四坏':'两好同列了，翻好四坏',
      why+(n===2?'先让坏棱变多，换成容易收尾的形态。':'看最后一次转中层时，四枚坏棱是不是全在里面。'),
      (n===2?frontBad:!frontBad)?"M U M'":"M' U M",['翻中层四枚','转顶换人','中层退回'])
  }
  beats.push(group(c,six,'六条棱的方向都对了吗？','好棱可以还没归位。只要朝上或朝下的是橙色或红色，它的方向就对了。','核对顶面四个棱位、底面前后两个棱位，以及顶中心。七处都应是红或橙。',[],'六棱全好，中心轴正确',4))
  return beats
}
type Front=typeof cornerColors[number]
export function lrExample(a:Place,b:Place,f:Front){
  const steps=lrHelp(standard,a,b,f)
  if(steps)return apply(solved,fromEnd(steps.flatMap(q=>q.moves)))
}
export function lrRead(c:Cube){
  const place=(id:string)=>slot(c,id).replace('LU','UL').replace('RU','UR') as Place
  const front=c.find(q=>q.id.length===3&&q.p[0]===-1&&q.p[1]===1&&q.p[2]===1)!
  const color=cornerColors.find(f=>front.stickers[f]&&faceOf(front.stickers[f]!)==='F')!
  return {a:place('LU'),b:place('RU'),color}
}
function lrRoute(c:Cube){
  const beats:Beat[]=[],{a,b,color}=lrRead(c)
  const focus=['LU','RU',...corners]
  const steps=lrHelp(standard,a,b,color)!
  for(const step of steps){
    const lifting=step.title==='沿对角提起'
    const storing=step.title.startsWith('暂存')
    const why=lifting?'倒三角的关键是交叉接应。前面的棱去后面，后面的棱去前面。':
      storing?'借底，给两枚目标各留一个底层位置。中层打开，顶层半圈，关回中层，六棱方向不变。':
      step.title==='对准空底位'?'先认橙白和橙黄。把顶上的目标对准空底位，别把藏好的另一条换出来。':
      step.title==='让同色角来接'?'两枚都藏到底下了。想想中层转半圈后，它们会各自到哪一排？':
      '两条目标棱已经夹在各自的同色角中间。连同四角一起转，让白回左边、黄回右边。'
    const g=group(c,focus,step.title,why,step.why,step.moves,'')
    const pos=lrRead(g.end)
    g.aim='橙白在'+places[pos.a]+'，橙黄在'+places[pos.b]
    if(storing)g.cues=['打开中层','转顶半圈','关回中层']
    beats.push(g);c=g.end
  }
  beats.push(group(c,focus,'左右两面都接上了吗？','左面九格白，右面九格黄。两条顶棱的橙色都朝上。','看正面顶排的两个角是否都朝蓝，前后两座桥的短边是否对齐。最后只剩中层和中心。',[],'左右顶棱与四角归位',4))
  return beats
}
export type End=typeof four[number]
export const epOrder=(c:Cube)=>four.map(pos=>four.find(id=>slot(c,id)===pos)!)
export function epExample(order:End[],red:boolean){
  const groups=epHelp(standard,red?[...order].reverse():order)
  if(groups)return apply(solved,fromEnd([...(red?seq('M2'):[]),...groups.flatMap(g=>g.moves)]))
}
function epRoute(c:Cube){
  const beats:Beat[]=[],focus=[...four,'U','D','F','B']
  if(!complete(c,'U')){
    const b=group(c,focus,'先转回中心','现在顶中心是红色。转中层半圈，六棱的好坏不变，中心就能回家。','这一步会同时交换两组对角的棱。转完再看四棱，别沿用刚才的位置。',['M2'],'顶橙底红，前蓝后绿')
    beats.push(b);c=b.end
  }
  const groups=epHelp(standard,epOrder(c))
  if(!groups)throw Error('请核对四棱与中心')
  for(const g of groups){
    const row=g.moves[0]==='U2',front=g.title.includes('前列')
    const b=group(c,focus,g.title,g.why,
      '顶排用 U2 调换前后两棱。'+(front?'前':'后')+'列借中层上下换棱。两组连起来，顶角和左右棱就会回到原位。',
      g.moves,'核对下前红蓝、下后红绿，找还没归位的棱')
    b.cues=row?['顶排半圈','开中层','上下换棱','关中层']:['开中层','上下换棱','关中层','顶排半圈']
    beats.push(b);c=b.end
  }
  beats.push(group(c,[],'六面都同色了吗？','把实物转一圈，别漏掉背面和底面。','左白右黄、上橙下红、前蓝后绿。每个面的九格都要和中心同色。',[],'六面全部复原',4))
  return beats
}
export function route(unit:Unit,c:Cube):Beat[]{
  if(!left.every(id=>complete(c,id)))throw Error('先恢复左桥')
  if(unit==='rd')return base(c)
  if(unit==='orient'||unit==='permute')return cornerRoute(unit,c)
  if(unit==='eo')return eoRoute(c)
  if(unit==='lr')return lrRoute(c)
  if(unit==='ep')return epRoute(c)
  return plan(unit,c)
}
