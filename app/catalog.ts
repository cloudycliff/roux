import { basics } from './basics.ts'
import { bridges, leftDone, bothDone } from './bridges.ts'
import { cmll } from './cmll.ts'
import { lse, eoDone, lrDone } from './lse.ts'
import { complete, dot, faces, normals, type Cube, type Move, type Scheme } from './cube.ts'
import type { Topic, Unit } from './course.ts'

export const titles={
  learn:'新手入门',guided:'实物跟练 · 六面还原',solo:'独立还原',courses:'学习课程',me:'我的学习',
  basics:'持方与记号',fb:'左桥 (FB)',sb:'右桥 (SB)',cmll:'顶角 (CMLL)',eo:'六棱翻正 (EO)',
  lr:'左右顶棱 (UL/UR)',ep:'最后四棱 (EP)',cards:'公式速查',challenge:'独立还原 · 网页魔方',
  pair:'角棱配对',solve:'整解路线对比',home:'首页',
  examples:'整解示例',lab:'原理实验室',drill:'实战练习',full:'完整 CMLL (42 式)',advanced:'进阶提速',
}
// Unified Roux progression order for principles chapters: pair -> fb -> sb -> cmll -> eo -> lr -> ep -> advanced.
const nextChapter={basics:'learn',pair:'fb',fb:'sb',sb:'cmll',cmll:'eo',eo:'lr',lr:'ep',ep:'advanced'} as const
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
    id:String(seed),topic:'challenge',title:'随机打乱 · 网页独立还原',blind:true,
    intro:`起始拿法：${s.D}底、${s.L}左、${s.F}前。不计时，不限手数。按桥式四步独立还原六面。`,
    setup:scramble(seed),targets:[],beats:[],
    check:'逐面确认九格同色，别忘了翻看背面、底面和中心块。整颗魔方的最终朝向不影响六面同色判定。',
    hints:['左桥 (FB)：先找一对能一起走的角棱拼成小块，再补齐另一对。','右桥 (SB) 与顶角 (CMLL)：检查左右两侧和底沿完整后，再处理顶层四个角。',
      '最后六棱 (LSE)：先只看上下色翻正六棱 (EO)，再送回左右顶棱 (UL/UR)，最后对齐中心排好中间四棱 (EP)。'],
    assess(c) {
      if(uniform(c))return {ok:true,message:'六面全部同色！试着回想一下，刚才哪一步你是靠自己判断出来的？'}
      const stage=!leftDone(c)?'左桥 (FB)':!bothDone(c)?'右桥 (SB)':
        !['LUF','LUB','RUF','RUB'].every(id=>complete(c,id))?'顶角 (CMLL) 与顶层对齐':
        !eoDone(c)?'六棱翻正 (EO) 与中心轴':!lrDone(c)?'左右顶棱 (UL/UR)':'最后四棱 (EP) 与中心'
      return {ok:false,message:`还没有完全还原。按起始持方检查，建议先看看${stage}。`}
    },
    related:solveOrder.map(topic=>({href:'#'+topic,label:titles[topic]}))
  }
}
