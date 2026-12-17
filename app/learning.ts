import { read } from './progress.ts'

export const lessonNames={
  pieces:'一块上有几种颜色？',hold:'拿稳魔方，找到它的家',turn:'转一层，再转回来',
  map:'看一次完整流程',
  ld:'放好左底棱',lf:'角棱配对 · 左前',insert:'把这一对送进去',lb:'补好左后，检查左桥',
  rd:'保住左桥，放右底棱',rf:'完成右前角棱对',rb:'补好右后，核对双桥',
  orient:'让四个顶角朝上',permute:'让四个角各就各位',
  eo:'把六条棱翻正',lr:'送回左右顶棱',ep:'排好最后四条棱',
  follow:'从头跟完一颗魔方',solo:'换一颗打乱，自己试',
}
export type LessonId=keyof typeof lessonNames
export const chapters:{title:string;lessons:LessonId[]}[]=[
  {title:'认识魔方',lessons:['pieces','hold','turn']},
  {title:'认识桥式',lessons:['map']},
  {title:'搭建左桥',lessons:['ld','lf','insert','lb']},
  {title:'搭建右桥',lessons:['rd','rf','rb']},
  {title:'还原顶角',lessons:['orient','permute']},
  {title:'最后六棱',lessons:['eo','lr','ep']},
  {title:'完整跟练',lessons:['follow']},
  {title:'独立还原',lessons:['solo']},
]
export const pathway=chapters.flatMap(c=>c.lessons)
export const lessonUrl=(id:LessonId)=>'#learn/'+id
export const finished=(id:LessonId)=>read('done.'+id)===true
export const stages=[
  ['#learn/pieces','零基础准备','认块、持方，跟着动画转第一手。'],
  ['#learn/map','入门还原','先看全程，再按一种固定顺序走完七章。'],
  ['#eo','原理精讲','先看六棱怎样变化，再回头研究搭桥的选择。'],
  ['#advanced','进阶提升','减少停顿，练习预判、手法与衔接。'],
] as const
export const insights=[
  ['eo','六棱方向'],['lr','左右顶棱'],['ep','最后四棱'],['cmll','顶角辨认'],
  ['pair','角棱配对'],['fb','左桥选路'],['sb','右桥借位'],
  ['lab','原理实验室'],['solve','整解路线对比'],['examples','更多整解示例'],
]
export const advancedLinks=[
  ['advanced','从卡点选课'],['advanced/eo','预看左右顶棱'],['advanced/blocks','搭桥预判'],
  ['advanced/corners','顶角与手法'],['advanced/edges','末四棱与衔接'],
]
