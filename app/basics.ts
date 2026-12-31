import { complete, direction, faces, turn, type Cube, type Scheme } from './cube.ts'
import { beat, seq, type Result, type Unit } from './course.ts'
import { bothDone, leftDone } from './bridges.ts'
import { eoDone, epDone, lrDone } from './lse.ts'

const pass=(message:string):Result=>({ok:true,message})
const fail=(message:string):Result=>({ok:false,message})

// CMLL allows a common U offset. Only test the four corners, never the top edges.
function cornersReady(c:Cube) {
  for(let i=0;i<4;i++) {
    if(['LUF','RUF','RUB','LUB'].every(id=>complete(c,id)))return true
    c=turn(c,'U')
  }
  return false
}

function nextGoal(c:Cube) {
  if(!leftDone(c))return '左桥 FB：核对左底棱和前后两组角棱。'
  if(!bothDone(c))return '右桥 SB：保住左桥，再检查右侧下两排。'
  if(!cornersReady(c))return '顶角 CMLL：先数顶色朝上的角，再看每侧两角是否同色。'
  if(!eoDone(c))return '六棱方向 EO：看上下色贴纸，再查顶中心是否在上下色轴。'
  if(!lrDone(c))return '左右顶棱：找两枚目标棱，让它们与顶角一起对齐双桥。'
  if(!epDone(c))return '最后四棱：检查中心、前后四棱和顶层对齐。'
  return '六面复原，所有贴纸都回到了起始方向。'
}

export function basics(s:Scheme):Unit[] {
  const {L,R,U,D,F,B}=s
  const ld=L+D,ldf=ld+F,uf=U+F,rd=R+D
  const hold=`${D}底、${L}左、${F}前`
  const centres=(c:Cube)=>`${D}中心朝${direction(c,'D','D')} · ${L}中心朝${direction(c,'L','L')} · ${F}中心朝${direction(c,'F','F')}`
  const aligned=(c:Cube)=>faces.every(f=>complete(c,f))
  return [
    {
      topic:'basics',id:'pieces',title:'数贴纸，找到同一块',camera:[-36,-28],
      intro:`三阶有 6 个单色中心、12 枚双色棱、8 枚三色角。先沿缝看清哪几张贴纸连在一起。把${ld}棱和${ldf}角送回${L}中心的下沿，其他块不限。`,
      setup:seq("L' F'"),targets:['L','LD','LDF'],
      question:{
        prompt:`左前下已经有${ldf}角，为什么还不能停？`,
        options:['三色齐了就能停',`${D}贴没朝底`,`${L}中心跑到了前面`],answers:[1],
        explain:`这枚角的位置对，方向却错了：${L}朝底、${D}朝前、${F}朝左。旁边的${ld}只有两张贴纸，是另一块。`,
      },
      beats:[
        beat('正对前面，顺转一格','F',`${L}中心不动。下前的${ld}棱到了左前，角到了左前上。两块的${L}都朝左了，可${D}仍朝前。`),
        beat('正对左面，顺转一格','L',`从原来的正面看，左列往下卷。两张${D}一起到底；角上多出的${F}贴朝前，正好区分前后两角。`),
      ],
      observe:c=>`${ld}棱：${D}朝${direction(c,'LD','D')} · ${ldf}角：${D}朝${direction(c,'LDF','D')}`,
      assess:c=>{
        if(!complete(c,'L'))return fail(`${L}中心不在左边，先找回左面的参照。`)
        if(!complete(c,'LD'))return fail(`${ld}棱还没到家：${L}朝${direction(c,'LD','L')}、${D}朝${direction(c,'LD','D')}。`)
        if(!complete(c,'LDF'))return fail(`棱已对。再查${ldf}角，${F}贴现在朝${direction(c,'LDF','F')}。`)
        return pass('中心、棱、角都对了。三种块分别按一、二、三张贴纸核对。')
      },
      hints:[`先在底面找两张${L}贴。`,`它们分属一棱一角。让两张${L}都转向左边。`,'正对前面做 F，再看左面的前列。'],
      check:`摆好时${ld}棱在下前，${ldf}角在左前下，两块的${D}都朝前。完成时两张${D}都朝底、两张${L}都与左中心同向，角的${F}朝前。`,
      related:[{label:'找不到搭档？练角棱配对',href:'#pair/intro'}],
    },
    {
      topic:'basics',id:'frame',title:"转镜头，还是整方 z'？",camera:[-28,24],
      intro:`复原时按${hold}起手。摆题后先换个角度看底面，再回原视角。目标是让六个中心恢复起始拿法，并把${uf}棱送回上前。`,
      setup:seq("U' z"),targets:['D','L','F','UF'],
      question:{
        prompt:`现在${L}中心朝上。只转镜头，让它出现在画面左边，下一手 U 会转哪一层？`,
        options:[`${L}中心所在层`,`${U}中心所在层`],answers:[0],
        explain:`镜头只换观察位置。U 指此刻朝上的层，不是固定的${U}色层。改配色也只是换颜色名称，不会替你执行整方动作。`,
      },
      beats:[
        beat('正对前面，整方逆转',"z'",`像转方向盘一样逆时针转 90°，三层一起走。${F}中心仍朝前，原先朝上的${L}中心到了左面。只转前层 F' 做不到。`),
        beat('辨认新的上层','U',`此刻顶中心才是${U}。从上往下看顺时针转 90°，上右的${uf}棱去上前；六个中心不换位置。`),
      ],
      observe:centres,
      assess:c=>{
        if(!aligned(c))return fail(`中心还没对齐：${centres(c)}。目标是${hold}。`)
        if(!complete(c,'UF'))return fail(`持方对了。${uf}棱的${F}贴朝${direction(c,'UF','F')}，还要让${U}朝上、${F}朝前。`)
        return pass('中心和上前棱都对。换镜头不记作一次转动。')
      },
      hints:[`先找${F}中心，保持它朝前。`,`把上面的${L}中心移到左面，三层要一起走。`,"试 z'。没有整方键时，F' S' B 的终态相同。"],
      check:`摆好时顶中心${L}、左中心${D}，${uf}棱在右下。最后按${hold}检查中心，再摸上前棱的两张贴纸。`,
      related:[{label:'看整例如何换向',href:'#solve/setup'}],
    },
    {
      topic:'basics',id:'notation',title:'读方向：顶层 (U)、中层 (M) 与右两层 (r)',camera:[34,28],
      intro:`U 顶、D 底、L 左、R 右、F 前、B 后。正对所转的面，单字母顺转 90°，加 ' 逆转，加 2 转半圈。用这题把六面复原，留意${U}中心和${uf}棱会不会一起走。`,
      setup:seq("r' U' M' U'"),targets:['UF','U','RD','LD'],
      question:{
        prompt:'面对前面，中层 (M) 向下滚一次，再只想把中层勾回来并同时顺转右面，用哪一手？',
        options:['R','M','r'],answers:[2],
        explain:"M 前面往下滚（跟左面同向）；r 表示右两层一起往上转（相当于 R + M′）。只转 R 会把中层留在原处。",
      },
      beats:[
        beat('拨顶层','U',`拇指稳住下面两层，右食指把顶层前排往左拨。${uf}棱从上右到上前，${U}中心仍朝上。`),
        beat('单转中层','M',`扶住左右两侧，让中层前面往下滚 (M)。${uf}棱去下前，${U}中心转到前面，左右底棱不动。`),
        beat('再拨顶层','U',`顶中心已是${B}，仍按空间里的上层转。${U+L}棱从上前去上左；下前那枚${uf}不动。`),
        beat('连中层一起带回','r',`左层保持不动，正对右面把右两层一起顺转 (r)。${U}中心回顶，${rd}棱从右后回右下。试把这手换成 R，看看中层是不是没跟上。`),
      ],
      observe:c=>`${U}中心朝${direction(c,'U','U')} · ${uf}棱的${U}贴朝${direction(c,'UF','U')} · ${rd}棱的${D}贴朝${direction(c,'RD','D')}`,
      assess:c=>{
        if(epDone(c))return pass('六面复原。右两层 (r) 也可以拆成右层和中层分别转。')
        if(!aligned(c))return fail(`${U}中心朝${direction(c,'U','U')}。检查中层 (M) 有没有跟着右层一起回去。`)
        if(!complete(c,'RD'))return fail(`检查右面：${rd}棱的${D}贴朝${direction(c,'RD','D')}，应朝底。`)
        return fail('中心和右底棱对了，但还有贴纸没归位。检查顶层前排每次往哪边走。')
      },
      hints:[`先看上右的${uf}棱。`,'让它先到上前，再到下前。中层 (M) 与右层转向相反。',"前两手 U M。再拨顶层，最后用 r 或 R M'。"],
      check:`摆好时${uf}在上右，${rd}在右后。结束时顶中心${U}、底中心${D}，六面各自同色且与起始拿法一致。`,
      related:[{label:'用中层练六棱翻正 (EO)',href:'#eo'}],
    },
    {
      topic:'basics',id:'cross',title:'底十字和左桥 (FB)，谁先算完成？',camera:[-42,-22],
      intro:`CFOP 通常先让四枚底棱对齐中心，再配角棱填前两层（F2L）。桥式先围绕${L}中心搭左侧下两排的 1×2×3 左桥 (FB)。本题只验左桥，把右边和中层留到以后。`,
      setup:seq("M R L' B'"),targets:['L','LD','LF','LB','LDF','LDB'],
      question:{
        prompt:'如果底十字已对齐，但左前下角还在顶层，能开始右桥吗？',
        options:['能，底层已有支点','不能，左桥少一角'],answers:[1],
        explain:`十字只查四枚底棱。左桥要查${ld}底棱、${L+F}和${L+B}侧棱、两枚底角和左中心；反过来，左桥完成时其他三枚底棱可以都没好。`,
      },
      beats:[
        beat('造一个容易误停的局面','B',`正对后面顺转。左面九张全是${L}，但${ld}棱在左前，${D}贴朝前。把魔方稍稍抬起，看左侧底沿是否真是${D}。`),
        beat('让整条底沿对齐','L',`${ld}棱带着两角一起到底。核对左前短边${F}和左后短边${B}；中层中心没对齐不妨碍这座桥。`),
      ],
      observe:c=>`${ld}棱的${D}贴朝${direction(c,'LD','D')} · 左桥${leftDone(c)?'完整':'未完成'}`,
      assess:c=>{
        if(leftDone(c))return pass('左桥完整，可以转去右侧搭桥。底十字不是前提。')
        if(['LD','RD','DF','DB'].every(id=>complete(c,id)))return fail('四枚底棱都对了，左桥仍缺块。检查左侧前后两对和左中心。')
        if(!complete(c,'LD'))return fail(`不能只看左面。${ld}棱的${D}贴朝${direction(c,'LD','D')}，要回到左下并对齐。`)
        return fail('底棱对了，再查左中心及前后两组角棱。')
      },
      hints:[`先看后层，找${L}贴没朝左的块。`,'让后层转回左面同色后，先别停。',`做 B，检查${ld}棱另一张贴纸。`],
      check:`起点${ld}在左前、${L+B}在左下。终点左侧下两排全${L}，相邻的底沿三张${D}，前后短边分别是${F}和${B}。`,
      related:[{label:'完整搭一次左桥',href:'#fb'},{label:'看角棱怎样合对',href:'#pair/intro'}],
    },
    {
      topic:'basics',id:'stages',title:'六次停顿，走完一次桥式',camera:[-32,25],
      intro:`这是一道刻意缩短的整解。每组末尾停下，先说出刚完成的结构，再找下一组目标。最后六棱（LSE）是顶层四棱和底层前后两棱，${U}、${D}始终是本题的上下色。`,
      setup:seq("M2 U M2 U' M' F U R U' R' F' R2 L'"),targets:[],
      question:{
        prompt:'双桥完成，顶角的顶色都朝上，但只有一侧的两张角贴同色。下一步做什么？',
        options:['直接翻六棱','先处理顶角排列','只转顶层对齐'],answers:[1],
        explain:'顶角要同时满足朝向和相对排列。转顶层只能让同色对换一侧，不能把一对变成四对。四侧都配好后，即使棱还很乱也可以进六棱。',
      },
      beats:[
        beat('左桥 FB','L',`${ld}在左前，顺转左面让它落到底。前后两组跟着就位，右边仍缺一座桥。`),
        beat('右桥 SB','R2',`${rd}在上右，半圈到右下，左桥不动。双桥都有了，先跳过夹在角之间的棱。`),
        beat('顶角 CMLL',"F R U R' U' F'",`从左前上起，按前排从左到右、后排从右到左读${U}贴：左、上、上、左，选 U 类卡。这例做完四侧两角也都同色，双桥恢复。`),
        beat('六棱翻正 (EO)','M',`上前、上后、下前、下后的上下色都朝侧面，四枚都在中层 (M)。往下滚一次后上下色全朝上或底，顶中心回${U}；位置还没好。`),
        beat('左右顶棱 (UL/UR)',"U M2 U'",`${U+L}在下前、${U+R}在下后。先把同色角对调到对角线上方，再用中层半圈提棱，转回顶层。顶中心仍是${D}。`),
        beat('最后四棱 (EP)','M2',`中层半转不碰左右顶棱。这一例中心和最后四棱刚好一起归位。别只看正面，翻看后面和底面。`),
      ],
      observe:nextGoal,
      assess:c=>epDone(c)?pass(nextGoal(c)):fail(nextGoal(c)),
      hints:['忘了目标？依次查两座桥、顶角、六棱。',`找不到块？先找${ld}和${rd}两枚底棱。`,'认不出顶角？先遮住棱，按左前、右前、右后、左后读顶色方向。','认出情况却忘了手顺？这例双桥后可查顶角 U 类卡。'],
      check:`摆好时顶中心${F}、${rd}在上右。每组停点依次看左桥、双桥、四角、六棱方向和中心轴、两侧顶棱、六面复原。`,
      related:[{label:'认不出情况？练顶角',href:'#cmll'},{label:'忘了手顺？查公式卡',href:'#cards'},{label:'跟完整实例',href:'#solve/setup'}],
    },
    {
      topic:'basics',id:'basics-practice',title:'独立挑战：两座桥都好了吗？',blind:true,
      intro:`按${hold}从复原态摆题。独立完成双桥，自己决定先做哪边。只看终点，不限手数。`,
      setup:seq("M' R2 L F'"),targets:[],
      beats:[
        beat('先把两侧接回来','F',`上前的${R+B}棱回到右前，右面同色却还没对齐。${rd}仍在上右，先留在那里。`),
        beat('找回左底沿',"L'",`${ld}棱在左后，反转左面把它带到底。看左前、左后两角的底色，右侧不动。`),
        beat('再接右底沿','R2',`右面半圈，${rd}落到底，前后两组同时到家。${F}中心仍在顶面，但它不属于任何一座桥。`),
      ],
      assess:c=>{
        if(bothDone(c))return pass('双桥完整。接下来只看顶角 (CMLL)，不要求中层已经复原。')
        if(!leftDone(c))return fail(`先核对左侧：${ld}底棱、前后两对和${L}中心是否都对齐？`)
        return fail(`左桥已好。右侧要检查${rd}底棱和前后两对，不能只看${R}面。`)
      },
      hints:['分别指出两枚底棱，再看前后角棱。',`${ld}在左后，${rd}在上右。先看前面还有哪枚右桥棱。`,'先试 F，再按两枚底棱各自离家的距离选择转角。'],
      check:`摆好时顶中心${F}、前中心${D}。完成后两侧下两排各自同色，底沿各三张${D}，前后两边也要与起始持方相符。`,
      related:[{label:'回看块的判断',href:'#basics/cross'},{label:'补左桥',href:'#fb'},{label:'补右桥',href:'#sb'}],
    },
  ]
}
