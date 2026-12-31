import { complete, dot, find, solved, type Cube, type Face, type Piece, type Scheme } from './cube.ts'
import { beat, seq, type Beat, type Result, type Unit } from './course.ts'

export const axisCard=['M U M','U2 M U2',"M' U M"]
export const frontSwap="M' U2 M"
export const backSwap="M U2 M'"

// Piece IDs follow cube.ts (LU, RU); slot names follow the worksheets (UL, UR).
const six=['UF','LU','UB','RU','DF','DB']
const four=['UF','UB','DF','DB']
const corners=['LUF','LUB','RUF','RUB']
const bridges=solved.filter(q=>q.p[0] && q.p[1]<=0).map(q=>q.id)
function slot({p:[x,y,z]}:Piece) {
  return (y>0?'U':y<0?'D':'')+(x<0?'L':x>0?'R':'')+(z>0?'F':z<0?'B':'')
}

export function eoState(c:Cube) {
  // Even when M moves a centre, the original U/D stickers are still the reference.
  const flipped=six.map(id=>find(c,id)).filter(q=>(q.stickers.U??q.stickers.D)![1]===0)
  const top=c.find(q=>q.id.length===1 && q.p[1]===1)!.id as Face
  return {
    bad:flipped.map(slot),
    middle:flipped.filter(q=>q.p[0]===0).map(slot),
    top,axis:top==='U'||top==='D',
  }
}

// Free practice can leave the U/M subgroup. A common U offset is legal through EO.
function prerequisite(c:Cube) {
  if(!bridges.every(id=>complete(c,id)))return '双桥还没复原。先检查左右两侧的下两排。'
  const front=find(c,'LUF').stickers.F!
  if(!corners.every(id=>{
    const t=find(c,id).stickers
    return t.U![1]===1 && (t.F?dot(t.F,front)===1:dot(t.B!,front)===-1)
  }))return '顶角的相对关系变了。先让四角顶色朝上、每侧两角同色。'
}

const fail=(message:string):Result=>({ok:false,message})
const pass=(message:string):Result=>({ok:true,message})
function counts({bad,middle}:ReturnType<typeof eoState>) {
  return `全场 ${bad.length} 坏 · 中层 ${middle.length} 坏`
}
function checkEO(c:Cube):Result {
  const problem=prerequisite(c)
  if(problem)return fail(problem)
  const state=eoState(c)
  const {bad,middle,axis}=state
  if(bad.length)return fail(`${counts(state)}。${bad.length===4 && middle.length===4
    ?'四坏已经集齐，看看中层转四分之一圈会怎样。'
    :`坏棱在 ${bad.join('、')}。先核对哪些在中层外。`}`)
  if(!axis)return fail('六棱方向全好。只差中心轴：用中心调整卡让上下中心回到上下色轴，再找左右顶棱。')
  return pass('六棱方向全好，中心轴正确。棱的位置留到下一步。')
}
function checkLR(c:Cube):Result {
  const eo=checkEO(c)
  if(!eo.ok)return eo
  if(!corners.every(id=>complete(c,id)))return fail('顶层还没对齐。用顶角的侧色对准双桥，再检查两枚棱。')
  if(!complete(c,'LU')||!complete(c,'RU'))return fail('方向和顶角都对，但左右顶棱还没归位。看两枚棱的侧色是否各自接上桥。')
  return pass('左右顶棱和顶角都已归位，六棱方向保持正确。')
}
export const eoDone=(c:Cube)=>checkEO(c).ok
export const lrDone=(c:Cube)=>checkLR(c).ok
export const epDone=(c:Cube)=>solved.every(q=>complete(c,q.id))

function checkEP(c:Cube):Result {
  if(epDone(c))return pass('六面全部复原，包括中心和背面的棱。')
  const lr=checkLR(c)
  if(!lr.ok)return lr
  if(!complete(c,'U'))return fail('中心仍差半圈。先用 M2 对齐中心，再重新读四棱，它们也会移动。')
  return fail(`中心和顶层两侧已对齐。${four.filter(id=>!complete(c,id)).join('、')} 的棱还没归位，两张贴纸都要对。`)
}

function directionLessons(s:Scheme):Unit[] {
  const axis=`${s.U}${s.D}`
  const observe=(c:Cube)=>{
    const state=eoState(c)
    return `${counts(state)} · 顶中心${s[state.top]}（${state.axis?'在':'不在'}${axis}轴）`
  }
  const eo={
    topic:'eo' as const,targets:six,observe,assess:checkEO,
    check:`顶面四枚和底面前后两枚朝外的上下贴都是${s.U}或${s.D}；顶中心也在${axis}轴。位置不限。`,
    related:[{label:'整例的方向岔路',href:'#solve/eo'},{label:'左右顶棱',href:'#lr'}],
  }
  const gather=beat('让左右两坏进中层','U','顶面只换位置。上前、上后两好退出，左右两坏进来，底下两坏不动。现在全场四坏，中层也有四坏。')
  const flip=beat('一次翻好四枚','M','中层转 90° 让这四枚的上下贴和侧贴互换，左右两好留在原处。再单独看顶中心。')
  const rear=beat('把后面两好送到底',"M'",'上后去下后，下后去下前。它们变坏，前面两坏变好。总数没降，但现在底下两格都是坏棱。')
  return [
    {
      ...eo,id:'direction',title:'位置变了，方向就坏了吗？',setup:seq("M' U' M"),
      intro:`认定${s.U}顶${s.D}底。只查顶面四个棱位和底面前后两个棱位：看到${s.U}或${s.D}都算好，即使${s.D}朝上。中心移动也不换标准。试着找出两枚好棱。`,
      question:{
        prompt:'现在直接转一次中层 90°，能把四坏全修好吗？',
        options:['能，中层有四个棱位','不能，有两坏在外面'],answers:[1],
        explain:'坏棱在上前、上左、上右、下前。左右两枚不会随中层动。看谁在里面，不能只看总数。',
      },
      beats:[rear,gather,flip],
      hints:['找上后、下后朝外的上下贴。','把两好一起卷到底，再把左右两坏送进中间。','M 转一次让中层四枚好坏互换；M2 翻两次，只换位置。'],
    },
    {
      ...eo,id:'compare',title:'第二拍：让谁离开中层？',setup:seq("M' U'"),
      intro:'回到第一拍结束。中层框固定在上前、上后、下前、下后。这次只要把四坏集齐就停，不做最后一拍。',
      question:{
        prompt:'从这里任选一手，让四坏都进中层。',options:['不转','U',"U'",'U2'],answers:[1,2],
        explain:`两个方向转 90° 都能把左右的${s.F}贴换进来。U2 只让左右互换、前后互换；接 M 后仍有四坏。`,
      },
      beats:[gather],check:'全场四坏，中层四坏。左右两格现在都应该是好棱。',
      assess:c=>{
        const problem=prerequisite(c)
        if(problem)return fail(problem)
        const state=eoState(c)
        const {bad,middle}=state
        if(bad.length===4 && middle.length===4)return pass('四坏都进了中层。两个方向的顶层四分之一转都可以。')
        if(!bad.length)return fail('已经没有坏棱了。本题要看翻好之前的停点，请退回四坏集齐时。')
        return fail(`${counts(state)}。${bad.length===4 && middle.length===2?'左右互换仍在框外，试着把它们送到前后。':'先回到两坏在底下的停点。'}`)
      },
      hints:['只找顶层的两枚坏棱。','它们在框里还是框外？','底下两坏不动，让上前、上后两好离开。','顶面转 90° 后停住。',"从本题起点做 U 或 U'，先不转中层。"],
    },
    {
      ...eo,id:'two',title:'两坏先变四坏，值得吗？',setup:seq('M U M U M'),
      intro:'上左、上后两坏，中层只占一枚。转中层会修好一枚、翻坏三枚。先预测：还剩的两好能不能排成一列？',
      beats:[
        beat('让两好分居上下',"M'",'上后那枚修好了，但全场变四坏。此时只找好棱：上右和下后。'),
        beat('把两好排到后列',"U'",'上右到上后，与下后同列。现在好坏的分布和第一课相同，具体棱块未必相同。'),
        rear,gather,flip,
      ],
      hints:['两坏时，先争取让中层只有一坏。顶层相邻的两坏天然满足。','一上一下时，把上面那坏调到左右。两坏若都在底或在顶层相对，先让它们都进中层，转 M 变成一上一下。',`最后顶中心是${s.D}也合格，不要求左右顶棱归位。`],
    },
    {
      ...eo,id:'six',title:'六坏也能变成熟悉的两坏',setup:seq("M U M U' M' U M U M"),
      intro:'六枚都坏时，中层一定有四坏。先缩到两坏，再看它们是否相邻。每次转中层之前都重新数。',
      beats:[
        beat('留下左右两坏',"M'",'中层四坏都被修好，左右两枚还在顶层相对。'),
        beat('把相对变成一上一下',"U' M'",'先把两坏都放进中层，再翻这一圈。原来底下两好变坏，落在上前和下前。'),
        beat('只留一坏在圈内','U M','上前退出到左边，只有下前一坏还在圈内。翻完剩四坏，两好在上右和下后。'),
        beat('对齐后列再送底',"U' M'",'上右好棱挪到上后，和下后一起送底。此时左右和底下共四坏。'),
        beat('换人，再翻好',"U' M'",'顶面反转 90° 也能把左右两坏换进来。中层四坏一次翻好，最后核对中心轴。'),
      ],
      hints:['先翻好中间四枚。','留下两坏相对时，先把它们换到前后。','每次翻四枚：中层有一坏，总数加二；有两坏，总数不变；有四坏，总数减四。'],
    },
    {
      ...eo,id:'adjacent',title:'四坏不变，两好却在顶层相邻',setup:seq("M U M' U' M2"),
      intro:'四坏时改追两好。若两好都在底，M2 把它们送到顶层相对；若都在顶且相对，直接调到左右。这次相邻，该怎样只送一枚到底？',
      beats:[
        beat('只移动中间那枚好棱','M2','上后好棱去下前，上右不动。半转不改好坏，两好变成一上一下。'),
        beat('把两好放到前列','U','上右到上前，正对下前。这次要往前卷，不能照抄后列的方向。'),
        beat('两好一起下去','M','前列两好到底并变坏，后列两坏到顶并变好。'),
        beat('集齐再翻',"U' M'",'两好先退出到左右，中层四坏再一起翻好。'),
      ],
      hints:['相邻的两枚顶棱，只有一枚在中层。','用半转把这一枚送到底，另一枚留在顶层。','上下两好同列后，前列用 M 送底，后列反过来。'],
    },
    {
      ...eo,id:'axis',title:'零坏，可以直接找左右顶棱吗？',setup:seq(axisCard.join(' ')),
      intro:`先按${axis}读六棱，再看顶中心。两项检查分开做。中心调整卡只在零坏且轴不符时用，不必背。`,
      question:{
        prompt:'六枚方向全好，现在还缺什么？',options:['什么也不缺','还要调整中心轴','必须先还原棱的位置'],answers:[1],
        explain:`顶中心是${s.F}，不在${axis}轴。只需要调整中心轴；这组动作会改变位置，结束后重新找目标。`,
      },
      beats:[
        beat('让中层换一批棱',axisCard[0],'第一手暂时改变四枚方向。顶面把其中两枚换出去，再转中层，留下上前、左右和下前四坏。'),
        beat('让中心再走一格',axisCard[1],'顶层半转保持前后两格在圈内，夹住一次中层转动，再把顶层转回。四坏的分布回到上一拍，中心却动了。'),
        beat('恢复方向，复查中心',axisCard[2],`先把后列两好送底，再换入左右两坏并翻好。整组中层净转三个四分之一圈，顶中心变${s.D}，方向仍全好。`),
      ],
      hints:[`看顶中心是不是${s.U}或${s.D}。`,'中心轴不对时用整组调整卡，不在中途判方向。',axisCard.join(' / ')],
      related:[{label:'公式卡',href:'#cards'},{label:'左右顶棱',href:'#lr'}],
    },
    {
      ...eo,id:'eo-practice',blind:true,title:'独立练习 · 六棱方向',setup:seq("M U' M'"),targets:[],observe:undefined,
      intro:'找出方向正确的棱。自己决定如何完成本段，结束时说明为什么可以继续。',
      beats:[
        beat('前列两好送底','M','上前和下前两好一起到底，反过来会送到顶层。'),
        gather,beat('翻好再检查',"M'",'中层四坏全部翻好，中心也回到上下轴。顶面换人的方向可以不同。'),
      ],
      hints:['两好在前还是在后？','让它们一起到底，别把它们送上去。',"参考：M / U / M'。"],
    },
  ]
}

function sideLessons(s:Scheme):Unit[] {
  const left=s.U+s.L,right=s.U+s.R
  const lr={
    topic:'lr' as const,targets:['LU','RU'],assess:checkLR,
    observe:(c:Cube)=>`${left}在 ${slot(find(c,'LU'))} · ${right}在 ${slot(find(c,'RU'))} · ${counts(eoState(c))}`,
    check:`${left}回上左，${right}回上右，顶角对准双桥。六棱方向全好，中心仍在上下轴。`,
    related:[{label:'整例的两条路线',href:'#solve/lr'},{label:'最后四棱',href:'#ep'}],
  }
  return [
    {
      ...lr,id:'diagonal',title:'底下的棱会直上吗？',setup:seq("U M2 U'"),
      intro:`找${left}和${right}，别认成现在占着上左、上右的两枚。它们都在底下。先追下前的${left}，预测中层半转的落点。`,
      question:{
        prompt:`做 M2，${left}会到哪里？`,options:['上前','上后','上左'],answers:[1],
        explain:`半转走对角：下前去上后，下后去上前。若做 U' M2 U，方向和角都对，两枚目标却恰好对调。`,
      },
      beats:[
        beat('把接应的两角送到后面','U',`${left}会到上后，所以先让${s.L}色两角去后面。前面两角是${s.R}，正好与下前的${s.L}相对。`),
        beat('沿对角提起两棱','M2',`下前的${left}到上后，下后的${right}到上前。半转不改方向，检查两边都和角连成同色带。`),
        beat('让整条色带回家',"U'",'两组棱角一起转，直到侧色接上左右桥。若顶角本来有偏移，以颜色为准。'),
      ],
      hints:['只追下前的目标，看看它的侧色。','上后的两角要先与下前目标同色。','再看上前和下后是否也相配，提起后才对齐顶层。'],
    },
    {
      ...lr,id:'store',title:'两枚都在顶层，怎样借底？',setup:seq("U' M' U2 M' U M' U2 M U2"),
      intro:`先看是否已经完成。否则只往没有目标的底位存一枚，最多两轮；若已有一枚在底，就跳过一轮。这里${right}在上后，${left}在上右。`,
      beats:[
        beat('选空的下前位','U2',`把${right}调到上前，这一步是对准空位，不是最后的顶角对齐。`),
        beat('交换前列',frontSwap,`中层先转出，顶面半转让前后两格互换，再转回。${right}到了下前，后列净位置不变。左右棱也会对换，顶角偏半圈，色向恢复。`),
        beat('给另一枚找空位',"U'",`前面已经存了${right}。把${left}从上右送上后，对准空的下后。`),
        beat('交换后列',backSwap,`反过来转中层，交换上后与下后。${right}仍在下前，${left}到了下后。两次翻动作用在同一批棱，方向恢复。`),
        beat('先看角再提起','M2',`此时上后两角已经是${s.R}、上前两角是${s.L}，不用再调顶层。两棱沿对角进入各自的角对。`),
        beat('对齐顶层','U','把两条同色带一起接回双桥。若只看两枚棱，不看角，就可能在上一拍误停。'),
      ],
      hints:['每次只选一个没有目标的底位。',`前列用 ${frontSwap}，后列用 ${backSwap}。`,'两枚都在底时，用顶层调整角对；下前对应上后，下后对应上前。'],
    },
    {
      ...lr,id:'one-stored',title:'只借一格，怎么还差半圈？',setup:seq("U M' U2 M U"),
      intro:`${right}已经在下前，${left}却在上右。只剩下后可借。跟完后看顶中心：左右顶棱完成，不保证整方也完成。`,
      beats:[
        beat('对准空的后列',"U'",`${left}从上右到上后。下前的${right}不用动。`),
        beat('存第二枚',backSwap,`把${left}送到下后。交换组也带走了顶角，先别急着提起。`),
        beat('按实际角贴重新配对','U2',`让${s.R}色两角到后面接下前的${right}，${s.L}色两角到前面接下后的${left}。`),
        beat('提起并对齐','M2 U',`沿对角提起两枚，再调正顶层。顶中心仍是${s.D}，左右顶棱已经过关。中心半转留给下一章。`),
      ],
      hints:['先找不含目标的底位。','交换后复查顶角侧色，不能照抄上一题的角度。',`也可走 U' / ${frontSwap} / U'：让下前的${right}上去，暂留上后的${left}。这条路线恰好整方复原。`],
    },
    {
      ...lr,id:'lr-practice',title:'独立练习 · 左右顶棱',blind:true,targets:[],observe:undefined,setup:seq("U' M2 U"),
      intro:`找到${left}和${right}，把它们送回各自的位置。检查顶角和六棱方向。`,
      beats:[
        beat('先认下前再配角',"U'",`这次下前是${right}，让${s.R}色两角到上后，照抄第一题会把左右颠倒。`),
        beat('两枚同时上去','M2','下前去上后，下后去上前，角对夹住正确的棱。'),
        beat('接回双桥','U','同色带整体回位，角和棱一起接受检查。'),
      ],
      hints:['两枚各自在什么位置？','看下前侧色，哪对角应该接它？',"参考：U' / M2 / U。"],
    },
  ]
}

// Each cycle exchanges one column and the upper row. Their order selects the donor.
function cycle(column:'front'|'back',rowFirst:boolean,why:string):Beat {
  const swap=column==='front'?frontSwap:backSwap
  const label=column==='front'?'前列':'后列'
  return rowFirst?beat(`先顶排，再${label}`,`U2 ${swap}`,why):beat(`先${label}，再顶排`,`${swap} U2`,why)
}

function permutationLessons(s:Scheme):Unit[] {
  const df=s.D+s.F,db=s.D+s.B
  const ep={
    topic:'ep' as const,targets:four,assess:checkEP,
    observe:(c:Cube)=>{
      const edges=four.map(pos=>{
        const id=c.find(q=>slot(q)===pos)!.id
        return `${pos} ${Array.from(id,f=>s[f as Face]).join('')}`
      })
      return `顶中心${s[eoState(c).top]} · ${edges.join(' · ')}`
    },
    check:'对齐中心后逐枚核对两色，尤其是后面和底面。六面全部同色才结束。',
    related:[{label:'整例的最后四棱',href:'#solve/ep'},{label:'返回左右顶棱',href:'#lr'}],
  }
  return [
    {
      ...ep,id:'back',title:'只看上面和前面，够吗？',setup:seq("U2 M U2 M'"),
      intro:`先确认顶中心是${s.U}，再看中层的四条棱（上前、上后、下前、下后）。同一面三格全同色（棱-中心-棱）俗称“嘴巴”，两头同色而中心不同叫“眼睛”，只有一头与中心同色叫“鼻子”。这题四面都是“鼻子”。`,
      question:{
        prompt:`上前、上后朝上是${s.U}、${s.D}，上前、下前朝前是${s.B}、${s.F}。只凭这四贴，哪枚不动？`,
        options:['下前','下后','还不能确定'],answers:[2],
        explain:`再看上后的背贴。这里是${s.B}，上后是${db}，下前两色都对。若背贴是${s.F}，那就是下一题。`,
      },
      beats:[
        beat('下前不动，先换后列',backSwap,`${df}已经在下前。后列交换把上后的${db}送回下后，不碰下前。左右棱和顶角暂时偏半圈。`),
        beat('换回顶排','U2','上前与上后互换，左右棱与角同时归位。若先换顶排，送下去的就不是刚才那枚了。'),
      ],
      hints:['不要只看棱的一面。','先找已经两色都对的下棱。','下后目标在上后，直接换后列，再还原顶层。'],
    },
    {
      ...ep,id:'front',title:'四张贴纸一样，换哪一列？',setup:seq("M' U2 M U2"),
      intro:`与上一题的上面、前面完全相同。现在看上后背贴：是${s.F}。这枚${df}要回下前，已经在下后的${db}不动。`,
      beats:[
        beat('先换顶排','U2',`目标${df}不在下前的正上方，先从上后送到上前。左右棱和顶角暂时跟走。`),
        beat('再换前列',frontSwap,`上前和下前交换，${df}回家。交换组自带的顶层半转正好抵消上一拍，后列位置不变。`),
      ],
      hints:['先认目标是在正上方，还是斜上方。','正上方：先换该列，再 U2。斜上方：先 U2，再换该列。',`前列交换 ${frontSwap}；后列交换 ${backSwap}。每组再配一次顶排交换，才不破坏左右顶棱。`],
    },
    {
      ...ep,id:'centres',title:'中心有偏移，先别认图案',setup:seq('M2 U2 M2 U2 M2'),
      intro:`顶中心若是${s.D}，先用半转调正再读四棱；若是${s.F}或${s.B}，回到方向课调整轴并重查左右顶棱。保底顺序：先下前，再下后，已对的跳过。`,
      beats:[
        beat('把中心调正','M2',`顶中心回${s.U}，前中心回${s.F}，四枚棱也跟着移动。此时上下三格全同色（嘴巴），前后两头同色而中心不同（眼睛），两排各有一对互换。`),
        cycle('back',false,`${df}在下后，先借后列提到上后，顶排半转再把它送到上前。`),
        cycle('front',false,`${df}已经在正上方。前列交换送它回下前，再还顶排。下后仍待处理。`),
        cycle('back',false,`上后正是${db}，送到底再还顶排。这组不动下前，两枚底棱都对后检查顶排与六面。`),
      ],
      hints:['对齐顶中心后再看四棱：四面三格全同色（嘴巴）说明已复原；看到“眼睛”或“鼻子”都可以按保底法逐枚送回。',`先找${df}。若在下后，用后列交换接 U2 把它提到上前。`,'目标在正上方就先换该列再换顶排，斜上方则反过来。下前完成后只用后列和顶排。'],
      related:[{label:'六棱方向',href:'#eo'},{label:'整例收尾',href:'#solve/ep'}],
    },
    {
      ...ep,id:'ep-practice-a',title:'独立练习 · 收尾甲',blind:true,targets:[],observe:undefined,setup:seq('M U2 M U2 M2'),
      intro:'先找出已经归位的棱，说出凭哪两张贴纸确定，再独立完成整方。',
      beats:[
        cycle('back',false,`${df}在下后。后列交换把它提到上后，顶排半转送到上前。${db}也恰好回家。`),
        cycle('front',false,`上前的${df}直达下前，最后换回顶排。下后不再动。`),
      ],
      hints:['先查下前目标现在在哪里。','它在下后，先借后列把它提上来。',`参考：${backSwap} U2 / ${frontSwap} U2。`],
    },
    {
      ...ep,id:'ep-practice-b',title:'独立练习 · 收尾乙',blind:true,targets:[],observe:undefined,setup:seq("M2 U2 M' U2 M'"),
      intro:'独立复原六面。想一想，哪张贴纸能让你区分甲、乙？',
      beats:[
        cycle('front',true,`上后背贴是${s.F}，这枚${df}要去下前。换顶排让它到上前，再换前列。`),
        cycle('back',true,`现在${db}在上前，先到上后再入下后。下前已经复原，不再动。`),
      ],
      hints:['核对上后背贴。','下前目标在斜上方，先换顶排。',`参考：U2 ${frontSwap} / U2 ${backSwap}。`],
    },
  ]
}

export function lse(s:Scheme):Unit[] {
  return [...directionLessons(s),...sideLessons(s),...permutationLessons(s)]
}
