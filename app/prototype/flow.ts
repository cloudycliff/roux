import {cmll,readCorners,suggestCard,fishStart,orientationName} from '../cmll.ts'
import {four,epHelp,cornerColors,lrHelp,eoHelp,places,type Place} from '../edgeHelp.ts'
import {backSwap,frontSwap,eoState} from '../lse.ts'
import {corners,six,fromEnd,left} from '../beginner.ts'
import {routeOf,seq} from '../course.ts'
import {apply,standard,solved,directions,type Face,type Scheme,complete,faceOf,find,type Cube,type Move} from '../cube.ts'
import {plan,slot,locationMoves,type Beat} from './bridgePlan.ts'

export const units={
  rd:'右底棱',rf:'右前黄蓝对',rb:'右后黄绿对',
  orient:'顶角定向 (CMLL)',permute:'顶角换位 (CMLL)',eo:'六棱翻正 (EO)',lr:'左右顶棱 (UL/UR)',ep:'最后四棱 (EP)',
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
  const name=orient?'小鱼 S':'J-perm'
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
      const facing=start.target==='F'?'朝着自己':'朝'+directions[start.target]
      read=(start.count?'有 '+start.count+' 个角的橙色朝上。':'四个角的橙色都在侧面。')+'这是 '+orientationName(signature)+' 类，可以用小鱼 S 来翻角。'
      ready='看左前上角，要让它的橙色'+facing+'。'
      go='左前上角的橙色已经'+facing+'了。做一遍小鱼，再数一次朝上的角。'
    }else{
      adjust=pairs.length?pairTurns[pairs[0]]!:''
      read=adjust?'你找到的这一对在'+directions[pairs[0]]+'面。J-perm 会交换右边的两个角，所以先把这一对转到左手边。':''
      ready='看左面，顶排两头应该是同一种颜色。'
      go=pairs.length?'同色的两个角已经在左手边了。做一遍 J-perm，把右边两个角换过来。':
        '四面都找不到一对？保持现在的拿法，先做一遍 J-perm。做完只要能找到一对，这一步就成功了。'
    }
    if(adjust)add(orient?'只转顶层，摆好左前角':'只转顶层，把这一对放左边',read,ready,seq(adjust),ready)
    const formula=add(name+(round>1?' · 第 '+round+' 遍':''),(adjust?'':read)+go,chunks,routeOf(u),'')
    const after=readCorners(formula.end)
    if(orient){
      const wasOne=signature.split('U').length===2
      formula.aim=after.signature==='UUUU'?'四个橙角都朝上':
        wasOne?'还有一个角朝上。看看另外三张橙色贴纸，它们换方向了':'现在应该有一个角的橙色朝上'
    }else{
      formula.aim=after.pairs.length===4?'四个侧面，顶排两头都各自成对了':
        directions[after.pairs[0]]+'面出现了一对，接下来把它转到左面'
    }
    formula.cues=u.beats.flatMap(q=>q.moves.map(()=>q.title))
  }
  add(orient?'四个角的橙色都朝上了吗？':'四个侧面都能找到一对吗？',
    orient?'只看四个角。中间的十字还没拼好也没关系。':'看每一侧顶排最左和最右两格，中间的棱可以不同色。',
    orient?'看看左右两座桥，有没有都拼回来？接下来要看侧面，检查四个角有没有站对位置。':'四面都有一对，两座桥也都在，就可以继续了。顶层和下面的颜色还没对齐？我们稍后一起调。',[],'双桥完整，四角已核对',4)
  return beats
}
export function eoExample(bad:Place[],axis:boolean){
  const groups=eoHelp(bad,axis)
  if(groups)return apply(solved,fromEnd(groups.flatMap(g=>g.moves)))
}
const positions=Object.keys(places) as Place[]
export const badNames=(c:Cube)=>eoState(c).bad.map(p=>places[p as Place]).join('、')||'没有坏棱'
export function eoReady(c:Cube){
  const bad=eoState(c).bad
  if(bad.length!==2&&bad.length!==4)return false
  const track=positions.filter(p=>bad.includes(p)===(bad.length===2))
  const front=track.includes('UF'),back=track.includes('UB')
  if(bad.length===2)return front&&track.includes('DB')||back&&track.includes('DF')
  return front&&track.includes('DF')||back&&track.includes('DB')
}
// Top turns and the two column exchanges move the tracked edges without flipping them.
function arrange(c:Cube){
  const seen=new Map<string,[Cube,string[]]>([[badNames(c),[c,[]]]])
  for(const [current,path] of seen.values()){
    if(eoReady(current))return path
    for(const m of ['U',"U'",'U2',frontSwap,backSwap]){
      const next=apply(current,seq(m)),k=eoState(next).bad.sort().join()
      if(!seen.has(k))seen.set(k,[next,[...path,m]])
    }
  }
  throw Error('请重新核对六棱')
}
function eoRoute(c:Cube,s:Scheme){
  const up=s.U+'或'+s.D
  const beats:Beat[]=[]
  function add(title:string,why:string,m:string,cues?:string[]){
    const before=eoState(c)
    const b=group(c,six,title,why,before.bad.length?'找找这 '+before.bad.length+' 条坏棱。它们在'+badNames(c)+'。':'现在六条棱都朝对了，还要检查顶中心。',seq(m),'')
    const after=eoState(b.end)
    b.aim=after.bad.length?after.bad.length+' 条坏棱在'+badNames(b.end):'六格都打勾了，顶中心也是'+up
    b.cues=cues
    if(!before.axis)b.focus=[...six,'U','F','D','B']
    beats.push(b);c=b.end
  }
  if(!eoState(c).axis)add('先把上下两色转回来','顶中心是'+s.F+'或'+s.B+'。把中层 (M) 往下滚一格，让'+up+'回到顶面中心。四条棱也会跟着翻，转完再数。','M')
  if(eoState(c).bad.length===6)add('六条都坏，先翻好四条','先把中层四条翻过来。顶层拨一下，让左右两条坏棱进来，再把中层转回去。做完就只剩两条坏棱了。',"M U M'",['翻四条','让左右两条进来','中层转回来'])
  for(const n of [2,4]){
    if(eoState(c).bad.length!==n)continue
    const two=n===2
    const target=two?'两条坏棱':'仅剩的两条好棱'
    const goal=two?'一条在顶面，一条在底面，前后错开':'一条在顶面，一条在底面，都靠前或者都靠后'
    for(const m of arrange(c)){
      const swap=m.includes(' '),side=m===frontSwap?'前':'后'
      add(swap?'把'+side+'面上下两条棱互换':'只转顶层，移动'+(two?'坏棱':'好棱'),
        '盯住'+target+'，要让它们'+goal+'。'+(swap?'这次借中层把'+side+'面两条棱上下交换，左右也会互换，但好坏不变。':'顶层只改变位置，不会把棱翻过来。'),m)
    }
    const front=eoState(c).bad.includes('UF')===two
    add(two?'两条坏棱一前一后了':'两条好棱在同一列了',
      (two?'两条坏棱现在一上一下，前后错开。做完这一组会有四条坏棱，这是有意的。下一步只要盯着剩下的两条好棱。':
        '两条好棱都靠'+(front?'前':'后')+'。先把它们一起转到底下，再拨一下顶层，让四条坏棱都进中层 (M)。最后一转，四条一起翻好。')+
        (two?'看顶面那个叉。':'看顶面那个勾。')+(front?'它靠前，中层就先往下滚 (M)。':'它靠后，中层就先往上勾 (M′)。'),
      front?"M U M'":"M' U M",['翻中间四条','让左右两条进来','中层转回来'])
  }
  beats.push(group(c,six,'六条棱的方向都对了吗？','顶面十字的四个端点、底面靠前和靠后的两格，都应该是'+up+'。','顶中心也要是这两色之一。侧面颜色还没对齐没关系，下一步才给棱找位置。',[],'六棱全好，顶中心也是'+up,4))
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
function lrRoute(c:Cube,s:Scheme){
  const leftName=s.U+s.L,rightName=s.U+s.R
  const beats:Beat[]=[],{a,b,color}=lrRead(c)
  const focus=['LU','RU',...corners]
  const steps=lrHelp(s,a,b,color)!
  for(const step of steps){
    const lifting=step.title==='沿对角提起'
    const storing=step.title.startsWith('暂存')
    const why=lifting?'这就是常说的倒三角。底下的棱要斜着上来。下前去上后，下后去上前，正好夹进同色的两个角之间。':
      storing?'这一步叫藏棱。把要找的棱先放到底下，接下来就能放心转顶层，它会留在原地。':
      step.title==='对准空底位'?'先看看底下哪一格还能用。把要藏的棱转到它正上方，免得把已经藏好的另一条换出来。':
      step.title==='让同色角来接'?'两枚都藏到底下了。想想中层转半圈后，它们会各自到哪一排？':
      '两条目标棱已经夹在各自的同色角中间。连同四角一起转，让'+s.L+'回左边、'+s.R+'回右边。'
    const title=storing?step.title.replace('暂存到','藏棱到'):step.title==='对准空底位'?'先转到要藏的位置上方':step.title
    const g=group(c,focus,title,why,step.why,step.moves,'')
    const pos=lrRead(g.end)
    g.aim=leftName+'在'+places[pos.a]+'，'+rightName+'在'+places[pos.b]
    if(storing)g.cues=['打开中层','转顶半圈','关回中层']
    beats.push(g);c=g.end
  }
  beats.push(group(c,focus,'左右两面都接上了吗？','左面九格都是'+s.L+'色，右面九格都是'+s.R+'色。两条左右顶棱 (UL/UR) 的'+s.U+'色都朝上。','从正面看，顶排两头也应该和下面的双桥一样，都是'+s.F+'色。最后只剩中层 (M) 的四条棱了。',[],'左右顶棱与四角归位',4))
  return beats
}
export type End=typeof four[number]
export const epOrder=(c:Cube)=>four.map(pos=>four.find(id=>slot(c,id)===pos)!)
export function epExample(order:End[],red:boolean){
  const groups=epHelp(standard,red?[...order].reverse():order)
  if(groups)return apply(solved,fromEnd([...(red?seq('M2'):[]),...groups.flatMap(g=>g.moves)]))
}
function epRoute(c:Cube,s:Scheme){
  const beats:Beat[]=[],focus=[...four,'U','D','F','B']
  if(!complete(c,'U')){
    const b=group(c,focus,'先转回顶中心','顶面四个角是'+s.U+'色，中心却是'+s.D+'色。把中层转半圈 (M2)，让中心和四个角同色。','这一步会同时交换两组对角的棱。转完再看四条棱，别沿用刚才的位置。',['M2'],'顶中心是'+s.U+'色，前中心是'+s.F+'色')
    beats.push(b);c=b.end
  }
  const groups=epHelp(s,epOrder(c))
  if(!groups)throw Error('请核对四棱与中心')
  for(const g of groups){
    const row=g.moves[0]==='U2',front=g.title.includes('前列')
    const b=group(c,focus,g.title,g.why,
      '顶排用 U2 调换前后两棱。'+(front?'前':'后')+'列借中层上下换棱。两组连起来，顶角和左右棱就会回到原位。',
      g.moves,'')
    const order=epOrder(b.end)
    b.aim=order[2]!=='DF'?'现在'+s.D+s.F+'棱到了上前，下一步就能送到下前。':
      order[3]!=='DB'?'下前的'+s.D+s.F+'棱已经到家了。再找下后的'+s.D+s.B+'棱。':'下前是'+s.D+s.F+'，下后是'+s.D+s.B+'。再看顶面和左右两面。'
    b.cues=row?['顶排半圈','开中层','上下换棱','关中层']:['开中层','上下换棱','关中层','顶排半圈']
    beats.push(b);c=b.end
  }
  beats.push(group(c,[],'六面都同色了吗？','把实物转一圈，别漏掉背面和底面。','每个面的九格都要和中心同色。',[],'六面全部复原',4))
  return beats
}
export function route(unit:Unit,c:Cube,scheme:Scheme=standard):Beat[]{
  if(!left.every(id=>complete(c,id)))throw Error('先恢复左桥')
  if(unit==='rd')return base(c)
  if(unit==='orient'||unit==='permute')return cornerRoute(unit,c)
  if(unit==='eo')return eoRoute(c,scheme)
  if(unit==='lr')return lrRoute(c,scheme)
  if(unit==='ep')return epRoute(c,scheme)
  return plan(unit,c)
}
