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
      goal:`找六个面正中的中心块：把${D}中心朝下、${L}中心朝左，${F}中心就会正对着你。习惯其他配色可以点右上角随时切换。`,
      why:`${L}${D}底棱的家就在${L}中心和${D}中心之间。它不仅要站对位置，${L}贴也要朝左——位置和朝向缺一不可。`,
      check:`在手里指出${L}${D}棱的家，再找到这枚棱。记住${U}是顶色：后面转中层 (M) 时顶中心会动，但约定的顶色不变。`,
      targets:['L','LD','D','F'],angle:[-39,-32],beats:[],
    },
    turn:{
      goal:'保持前面朝自己。先拖动屏幕（这只是换视角），再点播放看顶层 (U) 真正转动。手里是乱方也能跟着转。',
      why:'正对要转的那一面看：单字母顺时针转 90°，加 ′ 逆时针转 90°，加 2 转半圈（180°）。不用死背，遇到哪手学哪手。',
      check:'下面两层一直没动。四手做完，魔方会回到和开始一模一样的状态。转错了只要往反方向退回即可。',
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
      goal:`开始搭左桥 (FB)！第一步只盯${L}${D}底棱，别管其他${L}色。示例里它刚好在左中心正上方。`,
      why:'先放好底棱当支点，左侧剩下的四块就能拆成“左前一对 + 左后一对”来拼，完全不用先拼整个底十字。',
      check:`看左中心正下方是${L}，抬起底面看同一块底贴是${D}。两张贴纸必须在同一条棱上。`,
      angle:[-47,10],targets:['L','LD','D'],
      beats:[beat('从左上送到左下','L2',`L 是左层。左层转半圈 (L2)，${L}贴始终朝左，${D}贴顺势落到底面。`)],
      more:['什么时候可以不先放底棱？看原理精通 · 左桥选路','#fb/anchor'],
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
      goal:`左手摸稳左桥 (FB)，开始搭右桥 (SB)！先找${R}${D}底棱，示例里它在右上、${R}贴朝右。`,
      why:'左桥已经拼好了，不能再随便转左层或后层。接下来多用右层 (R)、顶层 (U) 和中层 (M)，它们都不会伤到左桥。',
      check:`右中心正下方是${R}，同一条棱底面是${D}；再回头确认左桥完整没散。`,
      targets:[...left,'R','RD'],angle:[41,10],
      beats:[beat('把右底棱放下','R2','R 是右层。右层转半圈 (R2) 把它送到右下，左桥纹丝不动。')],
      more:['暂时拆开和全程保护有什么区别？看原理精通 · 右桥保护','#sb/protect'],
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
      goal:`进入顶角复原 (CMLL) 第一步！先数四个顶角上有几张${U}色朝上。图里只有 1 个朝上，正好在左前。做一遍小鱼 (S)，看另三个角怎么翻正。`,
      why:fishRule+'每做完一遍小鱼 (S) 就重新数一次，四个顶角都朝上就停手。',
      check:`四个顶角的${U}色都朝上，左右双桥也都完整回位。顶角侧面颜色可以暂时不同。`,
      targets:corners,angle:[-43,38],beats:cards.find(c=>c.id==='o-s')!.beats,
      more:['想少做几轮？去原理精通 · 顶角规律看 7 种形状','#cmll'],
    },
    permute:{
      goal:'顶角复原第二步：看左面最上排两头，颜色一样就是“同色对”。图里只有这一对，已放在左手边。做一遍邻角换 (J-perm)，交换右边两角。',
      why:pairRule+'四面都成对后，只转顶层 (U) 把顶角和下面的双桥对齐即可。',
      check:`前后角贴分别是${F}和${B}，左右各自接上${L}桥和${R}桥。示例做完已经对齐。`,
      targets:corners,angle:[-45,24],beats:cards.find(c=>c.id==='j')!.beats,
      more:['想看更多顶角识别规律？看原理精通 · 顶角规律','#cmll/pairs'],
    },
    eo:{
      goal:`进入最后六棱 (LSE) 第一步——六棱翻正 (EO)！看顶面 4 条棱和底面靠前、靠后 2 条棱。图里只有上前和下前是${U}或${D}色（好棱 ✓），正好都靠前。`,
      why:'为什么盯住这两条好棱？它们都靠前，用中层 (M) 一起往下卷就能让底面两条变成坏棱 (×)，再拨顶层 (U) 把另两条坏棱送进中层，就能一口气翻正四条！',
      check:`六个棱位朝上/朝下的贴纸全都是${U}或${D}，顶中心也是这两色之一。棱的位置先不用对。`,
      targets:[...six,'U','D'],angle:[-26,48],
      beats:[beat('把前面两条好棱送到底','M','中层前面往下滚 (M)：现在底面两条都是坏棱，顶面左右也是坏棱。拨一下顶层就能把这四条坏棱凑进中层。'),
        beat('换进另外两条坏棱','U','顶层前排往左 (U)，把左右两条坏棱送进中层 (M)。'),
        beat('四条一起翻正',"M'",'中层前面往上勾 (M′)，中层里的四条坏棱一次全部翻正！'),
        beat('把顶角重新对齐',"U'",'顶层前排往右 (U′)，让顶角接回双桥。')],
      more:['为什么坏棱没变少也要转这一步？看原理精通 · 六棱翻正','#eo/compare'],
    },
    lr:{
      goal:`最后六棱第二步——送回左右顶棱 (UL/UR)！找${U}${L}和${U}${R}两条棱。先把它们藏到底层，转顶层时就不会带跑。图里已藏好，只要摆好同色角去接应。`,
      why:'中层转半圈 (M2) 时，下前会斜着去上后、下后会去上前。先转顶层 (U) 让同色角到对角位置，两条棱提上来就会刚好夹在同色角之间。',
      check:`顶层左右两条色带分别接上${L}桥和${R}桥，顶色朝上。顶中心可以暂时还没归位。`,
      targets:['LU','RU',...corners],angle:[-37,-31],
      beats:[beat('让同色角到后面接应','U',`顶层转一下 (U)，把${L}色两角送到后排，准备接应下前的${U}${L}棱。`),
        beat('沿对角一起提起','M2','中层转半圈 (M2)。看看两条左右顶棱是不是都被同色角稳稳夹住了。'),
        beat('整条色带接回双桥',"U'",'只转顶层 (U′)，把左右两面色带接回双桥。')],
      more:['目标棱还在顶层时怎样借底藏棱？看原理精通 · 左右顶棱','#lr/store'],
    },
    ep:{
      goal:`最后一步——最后四棱 (EP)！只剩中层 (M) 里的四条棱。先看顶中心：它是${D}色，和四个顶角的${U}色对不上，先转中层半圈 (M2) 对齐中心。`,
      why:`中心对齐后，先看下前的${D}${F}棱（已到位），再找下后的${D}${B}棱（在正上方）。用中层交换把后列两条上下互换，最后转顶层半圈 (U2) 收工！`,
      check:'转动魔方检查背面和底面，再看其余四面。六个面各自九格同色，恭喜你还原成功！',
      targets:['UF','UB','DF','DB','U','D','F','B'],angle:[-26,34],
      beats:[beat('先对齐顶中心','M2',`中层半圈 (M2) 让顶中心回到${U}色。中心对了再读四条棱。`),
        beat('交换后列两棱',"M U2 M'",'把后列两条棱借中层转到顶层交换再退回，此时底面已经完全复原。'),
        beat('最后半圈收尾','U2','顶层转半圈 (U2)，顶角和四条棱全部归位！')],
      more:['怎样少看一个面就判断下一手？看原理精通 · 最后四棱','#ep'],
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
    {end:'lb',targets:left,angle:[-49,-17],why:'在左手边下两排拼成左桥 (FB)。不用拼完整底十字，把中层 (M) 留出来。'},
    {end:'rb',targets:[...left,...right],angle:[40,-18],why:'在右手边搭好右桥 (SB)。顶层 (U) 和中层 (M) 依然可以自由转动，不会伤到双桥。'},
    {end:'permute',targets:[...left,...right,...corners],angle:[-28,36],why:'顶角复原 (CMLL)：先让四个顶角顶色朝上，再把侧面同色对排齐，暂时不管棱块。'},
    {end:'ep',targets:[],angle:[31,26],why:'最后六棱 (LSE)：先六棱翻正 (EO)，再送回左右顶棱 (UL/UR)，最后排好中层最后四棱 (EP) 收工。'},
  ] as const
  let start=0
  const overview=groups.map(({end,why,targets,angle},i)=>{
    const last=sequence.findIndex(step=>step.id===end)+1
    const chunk=sequence.slice(start,last).flatMap(p=>p.moves)
    start=last
    return {title:['搭左桥 (FB)','搭右桥 (SB)','顶角复原 (CMLL)','最后六棱 (LSE)'][i],why,moves:chunk,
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
