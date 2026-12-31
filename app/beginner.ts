import { beat, type Beat } from './course.ts'
import type { Move, Scheme } from './cube.ts'
import { cmll, fishRule, pairRule } from './cmll.ts'
import { inverseMove } from './setup.ts'
import { lessonNames, type LessonId } from './learning.ts'

export type LessonPart={
  goal:string
  why:string
  check:string
  targets:string[]
  beats:Beat[]
  angle:[number,number]
  more?:[string,string]
}
export const left=['L','LD','LDF','LF','LDB','LB']
export const right=['R','RD','RDF','RF','RDB','RB']
export const corners=['LUF','RUF','RUB','LUB']
export const six=['LU','RU','UF','UB','DF','DB']
export const fromEnd=(moves:Move[])=>[...moves].reverse().map(inverseMove)

function preparation({D,L,F,U}:Scheme):Record<'pieces'|'hold'|'turn',LessonPart>{
  return {
    pieces:{
      goal:'沿着缝看，不要数整面。点一张贴纸，再拖动魔方，看看同一小块还有几种颜色。',
      why:'一张贴纸的是中心块，两张的是棱块，三张的是角块。转动一层时，同一块上的颜色总是一起走，不会分家。',
      check:`在手里找一个中心、一条棱和一个角。即使魔方已经打乱，也能找到同时带${L}和${D}的棱。`,
      targets:['LDF'],angle:[-37,-26],beats:[],
    },
    hold:{
      goal:`找六个面正中的小块。把${D}中心朝下、${L}中心朝左，${F}中心就会朝向你。习惯其他拿法，可点右上角改颜色。`,
      why:`${L}${D}棱的家就在这两个中心之间。它不但要到那里，${L}贴也要朝左。位置和方向缺一不可。`,
      check:`拿着实物指出它的家，再找出那枚棱。没在家也没关系。先记住${U}是顶色，后面中间一列会动，约定的顶色不变。`,
      targets:['L','LD','D','F'],angle:[-39,-32],beats:[],
    },
    turn:{
      goal:'保持前面朝自己。先拖动屏幕，只换观察角度；再点播放，看顶层真的转动。手里的魔方是乱的也可以一起转。',
      why:'正对要转的那一面看，字母本身表示顺时针四分之一圈，加 ′ 表示逆转，加 2 表示转半圈。每次只学眼前这一手。',
      check:'下面两层一直不动。四手做完，整颗魔方应该和开始时一模一样。手里转错了，按刚才相反的方向退回来。',
      targets:['UF','U','F'],angle:[-26,33],
      beats:[beat('顺转一次','U','从上往下看，顺时针。留意最上排向左走。'),
        beat('逆转回来',"U'",'往相反方向转一格。刚才离开的棱又回来了。'),
        beat('半圈','U2','上前的棱绕到上后。半圈不分顺逆。'),beat('再来半圈','U2','转两次半圈，正好一整圈。')],
      more:['换个角度看，转动方向会变吗？','#basics/frame'],
    },
  }
}

function firstBlock({D,L,F,B}:Scheme):Record<'ld'|'lf'|'insert'|'lb',LessonPart>{
  return {
    ld:{
      goal:`先做左侧下两排。第一手只找${L}${D}棱，别管其他${L}贴。示例里它在左中心正上方。`,
      why:'先固定一根支点，左侧剩下的四块就可以分成前后两对来做。现在不用拼满整个底面。',
      check:`左中心下面是${L}，抬起来看，紧挨着的底贴是${D}。两张必须属于同一块。`,
      angle:[-47,10],targets:['L','LD','D'],
      beats:[beat('从左上送到左下','L2',`L 是左边一层。左层转半圈，${L}贴仍朝左，${D}贴从上转到了底下。`)],
      more:['什么时候可以不先放底棱？','#fb/anchor'],
    },
    lf:{
      goal:`找${L}${D}${F}角，再找${L}${F}棱。示例里角在右后上，棱在左上。拖到后面看清这两块。`,
      why:`角和棱将来都要露在左面和前面。让两张${L}朝同一边，两张${F}也朝同一边，它们就是一对。仅仅挨着不算。`,
      check:`看左后上角和左上棱：两张${L}都朝上，两张${F}都朝左。左底棱没动。`,
      angle:[-145,32],targets:['LF','LDF'],
      beats:[beat('让角来找棱','B','B 是最后面一层。从正面看，把后层的顶排往左送。左上棱不在后层，所以只带走目标角。')],
      more:['为什么有时挨着却没配上？','#pair/intro'],
    },
    insert:{
      goal:'刚才配好的一对在左上。让两块保持在一起，送到左前下角和左前棱的位置。',
      why:'先把空位转到上面，顶层就能把配好的两块一起送进去。再把刚才转开的那一层退回。',
      check:`左中心、左底棱和刚才的一对在左面组成四格${L}。前面短边两格${F}，下沿两格${D}。`,
      angle:[-45,26],targets:['L','LD','LF','LDF'],
      beats:[beat('打开前面','F','F 是正对你的这一层。顺转一次，把左前的空位带上来。'),
        beat('一起送来',"U'",'顶层前排往右。两块一起走，两个共同颜色仍然对齐。'),
        beat('关上前面',"F'",'把前面原路退回。两块一起落到左前，左底棱留在原位。')],
      more:['换一个局面，还是同一个搭档吗？','#pair/alpha'],
    },
    lb:{
      goal:`把前色换成后色。这次要找${L}${B}棱和${L}${D}${B}角。示例里它们恰好已配好，在左上靠前的位置。`,
      why:'和前面一样，先开、再送、最后关。换到后面时，左右方向相反。后层和顶层都碰不到已经做好的左前四格。',
      check:`左面下两排都是${L}，底沿三格都是${D}，前后两条短边各是${F}和${B}。只看左面同色还不够。`,
      angle:[-129,15],targets:left,
      beats:[beat('打开后面',"B'",'从正面看，把最后一层的顶排往右送。'),
        beat('把这一对送到后面','U','顶层前排往左，两块一起到后面。'),
        beat('送回左后','B','把后层退回。拖到左侧和底部，检查整座左桥。')],
      more:['想了解左桥怎样灵活选搭档？看原理精通 · 左桥选路','#fb/partners'],
    },
  }
}

function remaining(s:Scheme):Record<'rd'|'rf'|'rb'|'orient'|'permute'|'eo'|'lr'|'ep',LessonPart>{
  const {D,R,F,U,L,B}=s
  const cards=cmll(s).filter(u=>u.topic==='cards')
  return {
    rd:{
      goal:`先摸摸左桥，再找${R}${D}棱。示例里它在右上，${R}贴朝右。`,
      why:'不能再像搭左桥时那样随便转后面。右层、顶层和中间一列都不会碰到左桥下两排，先用这三个地方。',
      check:`右中心正下方是${R}，同一枚棱向下的一贴是${D}。左桥仍完整。`,
      targets:[...left,'R','RD'],angle:[41,10],
      beats:[beat('把右底棱放下','R2','R 是右边一层。半圈把右上带到右下，左边不动。')],
      more:['暂时拆开，和一直保护有什么区别？','#sb/protect'],
    },
    rf:{
      goal:`找${R}${F}棱和${R}${D}${F}角。示例里棱在上后，角在右前上。`,
      why:'先转右层把角送到棱旁边，再一起转到右侧。右底棱会暂时离开，只要最后一手把右层退回，它就回来了。',
      check:`${R}中心周围的右前四格同色。前短边是${F}，底沿是${D}。再看左桥。`,
      targets:['R','RD','RF','RDF'],angle:[53,32],
      beats:[beat('角去找棱','R','右层前列往上，角到右后上。两个共享色已经同向。'),
        beat('一起过来','U','两块同时到右侧。'),beat('还回支点',"R'",'打开的右层退回，连同右底棱一起归位。')],
      more:['怎样给另一块腾地方？','#sb'],
    },
    rb:{
      goal:`最后一对是${R}${B}棱和${R}${D}${B}角。示例里棱在上前，角在右后上。`,
      why:'右后和右前用的是同一个思路，但让角向前去找棱。上一对暂时离位，整组还原后再判断。',
      check:`左右两侧下两排各自同色，底面两侧各一条${D}色带。检查后方两条短边都是${B}。`,
      targets:[...left,...right],angle:[120,22],
      beats:[beat('把后角提上来',"R'",'右层前列向下，后角转到右前上，和上前棱接好。'),
        beat('一对一起走',"U'",'顶层前排往右。'),beat('收回右层','R','刚才离位的右前对也跟着回来。')],
      more:['想了解右桥怎样借位又不拆左桥？看原理精通 · 右桥借位','#sb/borrow'],
    },
    orient:{
      goal:`先找四个角上的${U}色。图里只有一个朝上，正好在左前方。做一遍小鱼 S，看看另外三个角会怎么翻。`,
      why:fishRule+'每做完一遍小鱼就重新数。四个都朝上，就可以停了。',
      check:`四角都有${U}朝上，双桥都回来了。侧面还可以不同色。`,
      targets:corners,angle:[-43,38],beats:cards.find(c=>c.id==='o-s')!.beats,
      more:['想少做几轮？再学按形状选公式','#cmll'],
    },
    permute:{
      goal:'看左面最上面一排，两头的颜色一样吗？这就是一对。图里只有这一对，已经放在左边了。做一次 J-perm，把右边两个角换过来。',
      why:pairRule+'最后只转顶层，让角和下面的桥对齐。',
      check:`前后角贴分别是${F}和${B}，左右各自接上${L}桥和${R}桥。示例做完已对齐。`,
      targets:corners,angle:[-45,24],beats:cards.find(c=>c.id==='j')!.beats,
      more:['想看更多顶角识别规律？看原理精通 · 顶角规律','#cmll/pairs'],
    },
    eo:{
      goal:`先看顶面十字的四个端点，再看底面靠前、靠后的两格。只有上前和下前是${U}色或${D}色。这两条好棱正好都靠前。`,
      why:'为什么盯住两条好棱？它们都靠前，一起往下卷就能让底面两条都变成坏棱。再用顶层把另两条坏棱送进中间一列，就能一次翻好四条。',
      check:`六个位置向上或向下的贴纸都是${U}或${D}，顶中心也是这两色之一。位置不一定对。`,
      targets:[...six,'U','D'],angle:[-26,48],
      beats:[beat('把前面两条好棱送到底','M','现在底面两条都是叉，顶面左右也是叉。坏棱数量没变，但只要拨一下顶层，就能把这四个叉凑到中间了。'),
        beat('换进另外两条坏棱','U','顶层前排往左，左右两条坏棱进入中列。'),
        beat('四条一起翻正',"M'",'中列往上卷，四条都翻好。'),
        beat('把顶角重新对齐',"U'",'顶层前排往右，让顶角接回双桥。')],
      more:['为什么坏棱没变少，也要转？','#eo/compare'],
    },
    lr:{
      goal:`找${U}${L}和${U}${R}两条棱。先把它们藏到底下，转顶层时就不会带跑。这一步叫藏棱。图里两条已经藏好了，接下来只要摆好接它们的角。`,
      why:'中间一列转半圈，下前会去上后，下后会去上前。先移动顶角，让两条棱到达时，刚好夹在同色角之间。',
      check:`顶层左右两条色带分别对着${L}桥、${R}桥。顶色棱贴朝上。顶中心可以还没到位。`,
      targets:['LU','RU',...corners],angle:[-37,-31],
      beats:[beat('让角到后面接应','U',`把${L}色两角送到后面，接下前的${U}${L}棱。`),
        beat('沿对角一起上来','M2','中列转半圈。看两条棱是否都被同色的角夹住。'),
        beat('整条色带接回桥',"U'",'只转顶层，直到角贴接上左右桥。')],
      more:['目标还在顶层时怎样借底？','#lr/store'],
    },
    ep:{
      goal:`只剩中间一列的四条棱。看看顶中心。它是${D}色，和四个顶角的${U}色对不上，先把中间一列转半圈。`,
      why:`中心转回来以后，先找下前的${D}${F}棱，它已经到家了。再找下后的${D}${B}棱，它就在正上方。先把后面两条上下交换，再转顶层半圈。`,
      check:'检查背面和底面，再看其余四面。每面九张贴纸都同色，就还原了。',
      targets:['UF','UB','DF','DB','U','D','F','B'],angle:[-26,34],
      beats:[beat('先对齐中心','M2',`顶中心回到${U}。这时再读四棱。`),
        beat('交换后列',"M U2 M'",'把后列两条棱转到顶层交换，再把中列退回。此时底面已经好了。'),
        beat('最后半圈','U2','把顶层转半圈，顶角和棱一起对齐。')],
      more:['怎样少看一个面就判断下一手？','#ep'],
    },
  }
}

export const bridgeSteps=['ld','lf','insert','lb','rd','rf','rb'] as const
export const solveSteps=[...bridgeSteps,'orient','permute','eo','lr','ep'] as const
export type SolveStep=typeof solveSteps[number]

// Derive every setup from the remaining solution. A section can be opened
// directly or reached from the previous section without changing the cube.
export function beginnerCourse(s:Scheme){
  const parts={...preparation(s),...firstBlock(s),...remaining(s)}
  const sequence=solveSteps.map(id=>{
    const part=parts[id]
    return {id,...part,moves:part.beats.flatMap(b=>b.moves)}
  })
  const moves=sequence.flatMap(p=>p.moves)
  const groups=[
    {end:'lb',targets:left,angle:[-49,-17],why:'左侧下两排拼成第一座桥。不做完整底面，把中间一列留出来。'},
    {end:'rb',targets:[...left,...right],angle:[40,-18],why:'在右侧再搭一座桥。顶层和中间一列仍能自由转动，不会拆散双桥。'},
    {end:'permute',targets:[...left,...right,...corners],angle:[-28,36],why:'只处理上面四个角。先让它们的顶色朝上，再让侧色对齐，暂时不管中间夹的棱。'},
    {end:'ep',targets:[],angle:[31,26],why:'剩下六条棱。先翻正，再送回左右两条，最后排好中间四条。顶层可以暂时错开，收尾时再对齐。'},
  ] as const
  let start=0
  const overview=groups.map(({end,why,targets,angle},i)=>{
    const last=sequence.findIndex(step=>step.id===end)+1
    const chunk=sequence.slice(start,last).flatMap(p=>p.moves)
    start=last
    return {title:['搭左桥','搭右桥','还原四角','收好六棱'][i],why,moves:chunk,
      targets:[...targets],angle:[...angle] as [number,number]}
  })
  const full:LessonPart={
    angle:[-37,25],targets:[],goal:'从同一颗打乱开始。按段跟转，每一段停下来核对，再继续下一段。不追求快。',
    why:'动作和前面各节完全一样。摆题只做一次；中途不要换拿法，也不要把手里的魔方重新打乱。',
    check:'转动整颗魔方，看背面和底面。六面各自同色，才算跟完。下一章换一颗打乱，看看自己能否选对步骤。',
    beats:sequence.map(p=>({title:lessonNames[p.id],moves:p.moves,why:p.check})),
    more:['同一颗打乱还有别的解法吗？看整解对比','#solve/setup'],
  }
  const map:LessonPart={
    ...full,beats:overview,goal:'先看，不用跟着拧。依次点四个目标，看看哪些块已经完成、哪些可以暂时不管。',
    why:'桥式从左右两侧开始，留出顶部和中间。先看每段做完的样子，再播放看看它是怎么变化的。',
    check:'能指出两座桥吗？想一想：做完四个顶角后，顶面和底面上还各有几条棱要处理？顶面四条，底面两条。',
    more:undefined,
  }
  function get(id:Exclude<LessonId,'solo'>){
    const part=id==='map'?map:id==='follow'?full:parts[id]
    const index=sequence.findIndex(p=>p.id===id)
    const setup=index>=0?fromEnd(sequence.slice(index).flatMap(p=>p.moves)):
      id==='map'||id==='follow'?fromEnd(moves):[]
    return {...part,setup,moves:part.beats.flatMap(b=>b.moves)}
  }
  return {sequence,get,overview}
}
