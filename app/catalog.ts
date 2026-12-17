import { basics } from './basics.ts'
import { bridges, leftDone, bothDone } from './bridges.ts'
import { cmll } from './cmll.ts'
import { lse, eoDone, lrDone } from './lse.ts'
import { complete, dot, faces, normals, type Cube, type Move, type Scheme } from './cube.ts'
import type { Topic, Unit } from './course.ts'

export const titles={
  learn:'新手课程',courses:'学习课程',me:'我的学习',
  basics:'持方与记号',fb:'左桥 FB',sb:'右桥 SB',cmll:'顶角 CMLL',eo:'六棱方向 EO',
  lr:'左右顶棱',ep:'最后四棱',cards:'入门公式卡',challenge:'独立挑战',
  pair:'角棱配对',solve:'完整复原',home:'学习地图',
  examples:'整解示例',lab:'原理实验室',drill:'专项训练',full:'完整 CMLL',advanced:'进阶教学',
}
// Chapter links follow the principles syllabus. Challenge help follows the solve.
const nextChapter={basics:'learn',eo:'lr',lr:'ep',ep:'cmll',cmll:'pair',fb:'sb',sb:'advanced'} as const
export function afterChapter(topic:Topic){
  return Object.hasOwn(nextChapter,topic)?nextChapter[topic as keyof typeof nextChapter]:'courses'
}
const solveOrder:Topic[]=['fb','sb','cmll','eo','lr','ep']
export function curriculum(s:Scheme) {
  return [...basics(s),...bridges(s),...cmll(s),...lse(s)]
}

// Stable across refresh and changes of colour. No consecutive turns on the same axis.
export function scramble(seed:number):Move[] {
  let state=seed>>>0
  const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state>>>8}
  let axis=-1
  return Array.from({length:20},()=>{
    axis=axis<0?next()%3:(axis+1+next()%2)%3
    return ('UDRLFB'[axis*2+next()%2]+['',"'",'2'][next()%3]) as Move
  })
}
function uniform(c:Cube) {
  return faces.every(f=>{
    const side=normals[f]
    const colors=new Set(c.flatMap(q=>Object.entries(q.stickers)
      .filter(([,n])=>dot(n,side)===1).map(([color])=>color)))
    return colors.size===1
  })
}
export function challenge(seed:number,s:Scheme):Unit {
  return {
    id:String(seed),topic:'challenge',title:'换一个打乱，独立复原',blind:true,
    intro:`起始拿法：${s.D}底、${s.L}左、${s.F}前。不计时，不限手数。试着说出这次和示范不同的一个选择。`,
    setup:scramble(seed),targets:[],beats:[],
    check:'逐面确认九张贴纸同色，尤其检查背面、底面和中心。整颗魔方的拿法不影响六面同色。',
    hints:['先找两枚能一起走的角棱，补成小块，再扩成左桥。','检查两座桥的侧面和底沿，再看顶角的朝向与排列。',
      '最后六棱先只看上下色，再找左右顶棱，收尾前别漏掉中心。'],
    assess(c) {
      if(uniform(c))return {ok:true,message:'六面都已同色。回想一下，这次哪一步没有照着示例走？'}
      const stage=!leftDone(c)?'左桥':!bothDone(c)?'右桥':
        !['LUF','LUB','RUF','RUB'].every(id=>complete(c,id))?'顶角和顶层对齐':
        !eoDone(c)?'六棱方向与中心轴':!lrDone(c)?'左右顶棱':'最后四棱与中心'
      return {ok:false,message:`还未六面同色。按初始持方检查，先看${stage}。`}
    },
    related:solveOrder.map(topic=>({href:'#'+topic,label:titles[topic]}))
  }
}
