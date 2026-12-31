import { read } from './progress.ts'

export const lessonNames={
  pieces:'认识魔方：一块上有几种颜色？',hold:'拿稳魔方：确定底色与左桥色',turn:'基础转动：转一层，再转回来',
  map:'桥式全景：看一次完整四步流程',
  ld:'第一步：放好左底棱',lf:'左前配对：让角和棱成对',insert:'送入左前：把一对放进槽里',lb:'补好左后：完成左桥 (FB)',
  rd:'保住左桥：先放右底棱',rf:'右前配对与入槽',rb:'补好右后：完成双桥 (SB)',
  orient:'顶角定向：让四个顶角朝上',permute:'顶角换位：让四面都成对',
  eo:'六棱翻正 (EO)：把六条棱翻正',lr:'左右顶棱 (UL/UR)：送回两侧顶棱',ep:'最后四棱 (EP)：排好中间四条棱',
  follow:'完整跟练：从头到尾还原一颗魔方',solo:'独立还原：换一颗乱方自己完成',
}
export type LessonId=keyof typeof lessonNames
export const chapters:{title:string;lessons:LessonId[]}[]=[
  {title:'上手准备',lessons:['pieces','hold','turn']},
  {title:'认识桥式',lessons:['map']},
  {title:'搭建左桥 (FB)',lessons:['ld','lf','insert','lb']},
  {title:'搭建右桥 (SB)',lessons:['rd','rf','rb']},
  {title:'顶角入门 (CMLL)',lessons:['orient','permute']},
  {title:'最后六棱 (LSE)',lessons:['eo','lr','ep']},
  {title:'完整跟练',lessons:['follow']},
  {title:'独立还原',lessons:['solo']},
]
export const pathway=chapters.flatMap(c=>c.lessons)
export const lessonUrl=(id:LessonId)=>'#learn/'+id
export const finished=(id:LessonId)=>read('done.'+id)===true

export const stages=[
  ['#learn/pieces','新手入门','从零开始认识魔方，按固定步骤独立还原六面。'],
  ['#pair/intro','原理精通','按桥式四步顺序，搞懂每一步为什么这么选。'],
  ['#advanced','进阶提速','减少停顿，练习预判、手法与 42 式完整 CMLL。'],
] as const

export const insights=[
  ['pair','01 角棱配对'],
  ['fb','02 左桥选路 (FB)'],
  ['sb','03 右桥借位与保护 (SB)'],
  ['cmll','04 顶角规律 (CMLL)'],
  ['eo','05 六棱翻正 (EO)'],
  ['lr','06 左右顶棱 (UL/UR)'],
  ['ep','07 最后四棱 (EP)'],
] as const

export const advancedLinks=[
  ['advanced','进阶总览 · 按卡点选课'],
  ['advanced/blocks','01 搭桥预判 (FB → SB)'],
  ['full','02 完整 CMLL (42 式)'],
  ['advanced/corners','03 顶角手法与追棱'],
  ['advanced/eo','04 翻棱预看左右顶棱'],
  ['advanced/edges','05 进阶收尾与 EOLR'],
] as const

export const toolLinks=[
  ['cards','入门公式卡 (7+2)'],
  ['full','完整 CMLL (42 式)'],
  ['solve','整解路线对比'],
  ['examples','更多整解示例'],
  ['lab','原理实验室'],
] as const

export const practiceLinks=[
  ['drill','分步专项与错题'],
  ['learn/solo','独立还原 · 真魔方'],
  ['challenge','独立还原 · 网页魔方'],
] as const
