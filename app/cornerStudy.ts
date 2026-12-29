import {apply,solved,standard,type Cube,type Move} from './cube.ts'
import {routeOf,startOf} from './course.ts'
import {cmll,readCorners,orientationName} from './cmll.ts'
import {route} from './prototype/flow.ts'

export const shapes={
  H:{tag:'两组双灯',look:'前后各有两张顶色贴在同一面，像两对车灯。两组灯相对，横着看到时转顶层把它们摆到前后。'},
  Pi:{tag:'一组双灯',look:'Pi 读作“派”，也写作 π。只有一面亮起双灯。双灯摆左，右前那张朝前，右后那张朝后。'},
  S:{tag:'小鱼',look:'S 是 Sune 的简称。Sune 原是瑞典人名，Lars Petrus 用它给这组手法命名。唯一朝上的角摆左前，右前角的顶色朝自己。'},
  AS:{tag:'反小鱼',look:'AS 是 Anti-Sune 的简称，三个角的扭向和小鱼相反。同样把唯一朝上的角放左前，右前角的顶色这次朝右。'},
  U:{tag:'相邻同向',look:'右边两角朝上，左边两张顶色贴都朝左，形成一对车灯。看到这对灯就能和 T 分开。'},
  T:{tag:'相邻分开',look:'右边两角朝上，左前那张朝自己，左后那张朝后。左面没有一对车灯。'},
  L:{tag:'两角斜对',look:'朝上的两角隔着一条对角线。图中它们在左前和右后。用专用公式还要核对右前朝前、左后朝左。'},
  J:{tag:'一对 · 邻换',look:'同色对放在左侧。只看角的位置，右侧两角需要相邻交换。J 是这组换位手法的名称。'},
  Y:{tag:'零对 · 对角换',look:'四面都找不到同色对。Y 是对角换位手法的名称。也可以先做一次 J 造出一对，再按一对处理。'},
  done:{tag:'四对 · 跳过',look:'四个侧面各有一对。即使整层与桥错开，也只要转顶层对齐，无须再换角。'}
}
export type Shape=keyof typeof shapes
export const families=[
  {count:0,examples:['H','Pi'],tip:'四张都在侧面。看哪几面顶排两端都是顶色。这样的两张叫一对车灯。'},
  {count:1,examples:['S','AS'],tip:'把唯一朝上的角摆在左前。看图中右下角旁的亮条，在下边还是右边？'},
  {count:2,examples:['U','T','L'],tip:'先看两角挨着还是斜对。挨着就把它们摆到右边，再看左边两张顶色贴。'},
  {count:4,examples:['J','Y','done'],tip:'这叫 O 类，定向已完成。改看四侧窄条，同一边两端同色就算一对，颜色不限。只会有零、一、四对。'}
] as const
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
    title:b.moves.length===1?'摆起手':swap?'邻换 J':'小鱼 S',moves:b.moves,end:b.end
  }))
  const steps:DemoStep[]=[]
  let c=start
  if(name==='AS'){
    c=apply(c,['U2'])
    steps.push({title:'朝上角移到右后',moves:['U2'],end:c})
  }
  const moves=routeOf(byShape(name))
  steps.push({title:name+' 公式',moves,end:apply(c,moves)})
  return steps
}
