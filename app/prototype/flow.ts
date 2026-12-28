import {cmll,readCorners,suggestCard} from '../cmll.ts'
import {corners,fromEnd} from '../beginner.ts'
import {routeOf} from '../course.ts'
import {apply,standard,solved,directions,type Face,complete,faceOf,find,type Cube,type Move} from '../cube.ts'
import {left} from '../beginner.ts'
import {seq} from '../course.ts'
import {plan,slot,locationMoves,type Beat} from './bridgePlan.ts'

export const units={
  rd:'右底棱',rf:'右前黄蓝对',rb:'右后黄绿对',
  orient:'顶角定向',permute:'顶角换位',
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
  const {signature,pairs}=readCorners(c),orient=unit==='orient'
  const count=signature.split('U').length-1
  const beats:Beat[]=[]
  function add(title:string,why:string,body:string,moves:Move[],aim:string,phase=1){
    const b=group(c,corners,title,why,body,moves,aim,phase)
    beats.push(b);c=b.end
    return b
  }
  if(!orient&&count!==4)throw Error('先让四角橙色朝上')
  const match=orient?suggestCard(signature):pairs.length===4?null:pairs.length===1?
    {id:'j',adjust:pairTurns[pairs[0]]!}:{id:'y',adjust:''}
  if(match){
    const u=card(match.id),name=u.title.split(' · ')[0]
    const read=orient?'数四个角，有 '+count+' 个橙色朝上。'+(count===2?(signature.includes('UU')||signature.startsWith('U')&&signature.endsWith('U')?'这两个角挨着。':'这两个角在对角。'):'再看侧面的橙色。'):
      pairs.length?'只有'+directions[pairs[0]]+'面顶排两端同色，先把这对放左边。':'四侧都找不到同色角对，用 Y 交换对角。'
    if(match.adjust)add('转顶层，摆成 '+name+' 的起手图',read,u.intro,seq(match.adjust),'只转顶层，核对角的位置')
    const formula=add(name+' · '+(orient?'让橙色朝上':'让同色角成对'),match.adjust?u.intro:read+u.intro,
      '按下方分段提示做完整组。中间可能暂时拆开桥，收尾再检查两侧。',routeOf(u),orient?'四角橙色都朝上':'四个侧面都出现同色角对')
    formula.cues=u.beats.flatMap(q=>q.moves.map(()=>q.title))
  }
  add(orient?'四个角的橙色都朝上了吗？':'四个侧面都有同色角对吗？',
    orient?'顶色是橙色。只看四个角，忽略中心和十字。':'看每一侧顶排最左和最右两格，中间的棱可以不同色。',
    orient?'绕一圈确认双桥都已恢复。下一步只调整四角之间的相对位置。':'四侧各有一对、两座桥完好就可以继续。顶层整排错开没关系，稍后一起对齐。',[],'双桥完整，四角已核对',4)
  return beats
}
export function route(unit:Unit,c:Cube):Beat[]{
  if(!left.every(id=>complete(c,id)))throw Error('先恢复左桥')
  if(unit==='rd')return base(c)
  if(unit==='orient'||unit==='permute')return cornerRoute(unit,c)
  return plan(unit,c)
}
