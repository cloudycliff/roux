import {apply,solved,standard,type Cube,type Move} from './cube.ts'
import {routeOf,startOf} from './course.ts'
import {cmll,readCorners,orientationName} from './cmll.ts'
import {route} from './prototype/flow.ts'

export const shapes={
  H:{tag:'两对车灯',look:'看前面，顶排两头都是顶色。再看看背面，也有一对。两对隔着魔方，像两排车灯。'},
  Pi:{tag:'一对车灯',look:'只有一面有两张顶色贴。把这对放左边，右边的两张就会一张朝前、一张朝后。Pi 读作“派”，也写作 π。'},
  S:{tag:'小鱼',look:'把唯一朝上的那一角放在左前。看右前角，顶色朝着你，就是小鱼。S 是 Sune 的简称，Sune 原是个瑞典人名。'},
  AS:{tag:'反小鱼',look:'还是把朝上的那一角放在左前。这次右前角的顶色朝右，和小鱼拧的方向相反，所以叫反小鱼（Anti-Sune）。'},
  U:{tag:'都朝左',look:'右边两个角都朝上。看左面，顶排两头都是顶色，像一对车灯。这就是 U 类。'},
  T:{tag:'一前一后',look:'右边两个角也都朝上。可你从左面找不到那对车灯了。两张顶色贴一张朝着你，一张在背面。'},
  L:{tag:'斜对角',look:'朝上的两个角斜着相对，正中间隔着中心块。认出 L 就够了，等选好走法再摆方向。'},
  J:{tag:'一面成对',look:'只找到一对？把这对转到左面。它可以是任意颜色。接下来用 J-perm 把右边两个角交换，四个侧面就都有一对了。'},
  Y:{tag:'没有一对',look:'四个侧面都看过了，找不到一对。会 Y-perm 就直接交换对角。只记得 J-perm 也能做，先用一次 J-perm 变出一对。'},
  done:{tag:'四面成对',look:'四个角已经排好了。看看正面顶排两头和下面的桥是不是同色。没对齐的话，只转顶层把它们对齐就好。'}
}
export type Shape=keyof typeof shapes
export const families=[
  {count:0,examples:['H','Pi'],tip:'绕着看一圈。哪一面顶排两头都是顶色？这样的两张像一对车灯，数数有几对。'},
  {count:1,examples:['S','AS'],tip:'对照下面两张图。朝上的那一角都在左前，区别藏在右前角。'},
  {count:2,examples:['U','T','L'],tip:'两个角斜着相对就是 L。要是挨着，想象把它们放到右边，再看左边的两张顶色贴。'},
  {count:4,examples:['J','Y','done'],tip:'四个角都朝上了，这叫 O 类。现在改看每个侧面，顶排最左和最右两格同色就算一对，中间那格不用管。'}
] as const

// Match the actual sticker layout without asking the learner to turn a layer.
// H repeats after a half turn. For permutation, only the matched sides matter.
export function positionsFor(name:Shape){
  const states=new Map<string,Cube>()
  let cube=exampleFor(name)
  for(let n=0;n<4;n++){
    const {signature,pairs}=readCorners(cube)
    const key=signature==='UUUU'?pairs.join('')||'none':signature
    if(!states.has(key))states.set(key,cube)
    cube=apply(cube,['U'])
  }
  return [...states].map(([key,cube])=>({key,cube}))
}

export function shapeLabel(name:string){
  if(name==='O')return '四角朝上'
  return Object.hasOwn(shapes,name)?shapes[name as Shape].tag:''
}
export function shapeOf(c:Cube):Shape{
  const {signature,pairs}=readCorners(c)
  if(signature==='UUUU')return pairs.length===4?'done':pairs.length?'J':'Y'
  return orientationName(signature)!
}

const cards=cmll(standard).filter(u=>u.topic==='cards')
const byShape=(name:Shape)=>cards.find(u=>u.id===name.toLowerCase()||u.id==='o-'+name.toLowerCase())!
export function exampleFor(name:Shape){
  if(name==='done')return solved
  const start=startOf(byShape(name))
  // Keep both fish in the same viewing frame for comparison.
  return name==='AS'?apply(start,['U2']):start
}

export type DemoStep={title:string,moves:Move[],end:Cube}
export function studyPath(name:Shape,reuse:boolean):DemoStep[]{
  if(name==='done')return []
  const start=exampleFor(name),swap=name==='J'||name==='Y'
  if(reuse)return route(swap?'permute':'orient',start).filter(b=>b.moves.length).map(b=>({
    title:b.moves.length===1?(swap?'把这一对转到左边':'摆好左前角'):swap?'做一遍 J-perm':'做一遍小鱼 S',moves:b.moves,end:b.end
  }))
  const steps:DemoStep[]=[]
  let c=start
  if(name==='AS'){
    c=apply(c,['U2'])
    steps.push({title:'朝上角移到右后',moves:['U2'],end:c})
  }
  const moves=routeOf(byShape(name))
  steps.push({title:swap?name+'-perm':name+' 公式',moves,end:apply(c,moves)})
  return steps
}
