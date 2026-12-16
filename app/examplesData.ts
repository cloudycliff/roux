import { seq } from './course.ts'
import type { Scheme } from './cube.ts'
import { solveNames } from './solve.ts'

const targets={
  setup:['UF','LUF'],fb:['LD','LF','LDF','LB','LDB'],sb:['RD','RF','RDF','RB','RDB'],
  cmll:['LUF','RUF','RUB','LUB'],eo:['UF','LU','UB','RU','DF','DB'],lr:['LU','RU'],ep:['UF','UB','DF','DB'],
}
type StageId=keyof typeof targets

// Slashes are teaching pauses, not turns. Every offset includes the physical scramble.
function stage(id:StageId,title:string,sequence:string,observe:string,decision:string,alternative:string,check:string) {
  return {id,name:solveNames[id],title,groups:sequence.split('/').map(seq),targets:targets[id],observe,decision,alternative,check}
}

function example(id:string,title:string,intro:string,plan:ReturnType<typeof stage>[]) {
  let offset=0
  const stages=plan.map(s=>{
    const begin=offset
    const groups=s.groups.map(moves=>{
      const from=offset
      offset+=moves.length
      return {from,to:offset,moves}
    })
    return {...s,begin,end:offset,groups,moves:groups.flatMap(g=>g.moves)}
  })
  return {id,title,intro,stages,moves:stages.flatMap(s=>s.moves)}
}
export type Example=ReturnType<typeof example>

// Hand-built cases. Each setup is a separate outer-face route to the inverse
// of its solve, so a learner cannot solve the first block by undoing the last turn.
export function examples({U,D,L,R,F,B}:Scheme) {
  const setup=(moves:string,check:string)=>stage('setup','从六面复原开始',moves,
    `拿好${D}底、${L}左、${F}前，确认顶中心是${U}。全程不翻整颗。`,
    '每组从左到右跟转。顺逆都从对应面正对着看，带 2 的半圈算一手。做完先核对上前棱和左前上角。',
    '只想看解法，可以点「左桥」跳过打乱。跳段只改变画面，实物跟练请从第 0 手开始。',check)
  const read=`从左前上开始，依次看右前上、右后上、左后上，读${U}贴朝向。`
  return [
    example('double-pair','一转配好前后两对','先找两枚停在底层的棱，再看右层如何同时带来两个角。收尾练习判断何时可以省去借底。',[
      setup("U B U2 R' U' / F' U D' F' U / L2 U' R2 D F2 / U D2 F2 D B2 D",
        `上前棱${B}朝上、${D}朝前；左前上角${R}朝上、${U}朝前、${B}朝左。`),
      stage('fb','让两个角来找棱',"U' L2 / R / B' F",
        `${L+D}在上后，${L}朝后。下前的${L+F}和下后的${L+B}都已把${L}贴朝底。`,
        `U' 把底棱送到上左，L2 落底。R 让两个角同时就位配棱：前一对${F}朝前，后一对${B}朝后。再各转一面装入。`,
        "也可先 F 再 B'，两层互不相交。若在 R 之前就装棱，两个角还没有跟上。",
        `左下两排全${L}，底沿全${D}，前后短边分别是${F}和${B}。右底棱${R+D}在上右。`),
      stage('sb','借出底棱，两次换边',"R2 / U2 R U R' / U2 R' U' R",
        `${R+D}的${R}贴已朝右，${D}贴却朝上。${R+F}在上前，${R+B}在右下。`,
        "先用 R2 放好底棱。第一组 U2 后，用 R 把底棱借到前右，顶层送来前对；第二组用 R' 把底棱借到后右，反向接回后对。",
        '借到前右后转 F 会卷走底棱，还会破坏左桥。用 U 调新对，等候位和左桥都安全。',
        `左右下两排完整。前面两枚顶角里，只有右前上角的${U}朝前。`),
      stage('cmll','先认 S，再看侧色',"U' / R U R' U R U2 R' / U",
        `${read}这里是 LFRU，只有左后上角朝上。`,
        `U' 摆成 UFRB，走 S 卡。做完四侧角贴都成对，但前面一对是${L}，再用 U 对准桥。`,
        '只数朝上的一角，分不出 S 和反 S。先核对另外三张贴纸；四侧成对就不必再套换角公式。',
        `四角${U}朝上，前侧两角同为${F}，双桥已恢复。六棱里只有上后和下后方向正确。`),
      stage('eo','四坏时，改追两好',"M' / U / M'",
        `检查顶面四棱和底面前后两棱，朝上或朝底是${U}或${D}就算好。两好同在后列。`,
        `M' 让后列两好到底并翻坏。U 把左右两坏换进中层，最后 M' 翻好四枚，把${U+L}和${U+R}留在底层。`,
        '最后用 M 也能翻好，但两枚目标会回到顶层。选方向前先看哪两枚要留给下一段。',
        `零坏，顶中心${D}仍在上下轴。下前${U+L}，下后${U+R}。`),
      stage('lr','两枚已在底，直接提起',"M2 / U'",
        `下前${U+L}斜对上后，恰好上后两角侧贴都是${L}。下后也对着${R}色角对。`,
        `M2 一次把两棱沿对角提起，不改变方向。再 U' 把两条同色带接回双桥。`,
        '不必先把顶角转正。若提早对齐，提上来的棱就夹在错误的角对之间，还要重新调整。',
        `左右两面各自同色，顶中心${U}。下后已是${D+B}，下前还不对。`),
      stage('ep','从斜上方送回下前',"U2 / M' U2 M",
        `下后的${D+B}不必动。找${D+F}，它在上后，隔着一条对角线。`,
        'U2 先把目标移到上前，再交换前列。交换自带一次顶层半转，正好把左右顶棱和角一起还原。',
        `如果先交换前列，送到下前的是${U+B}。先看目标在正上还是斜上，才能选对次序。`,
        `下前${D+F}、下后${D+B}。转动视角看背面和底面，确认六面都同色。`),
    ]),
    example('six-flips','六枚全坏，先留哪两枚？','先把左桥的底边暂存在右侧，留出空间装棱。顶角之后，从六坏拆到两坏，再借一个底位收尾。',[
      setup("D2 R L' U' D2 / F2 D B D' L' / D2 F2 R2 D' R2 / U L2 D' L2 U L2",
        `上前棱${R}朝上、${U}朝前；左前上角${B}朝上、${R}朝前、${U}朝左。`),
      stage('fb','把左桥底边暂存在右侧',"F R2 F2 U2 / L' U B / D2",
        `上右是${L+D}，左下却是${L+F}。先找左前下的${L+D+B}角，它要和底棱一起走。`,
        `前四手把底棱和后角配在右下、右前下。L' 装前棱，U B 装后棱，同时把前角带去右后下。D2 一次接回三块。`,
        '若先 D2，左下等着装入的前棱也会跟走。先让两枚侧棱离开底层，再转底层。',
        `左侧下两排和底沿正确。右下、右前和右前下也已对，只缺右后角棱。`),
      stage('sb','中层取棱，保住左桥',"U' M / R' / U' R",
        `${R+B}棱在上右，${R+D+B}角在右前上。右前小块已经做好。`,
        `U' M 把棱经上后送到上前。R' 把底棱借到后右，让角与新棱配好。U' R 把新对和旧块一起装回。`,
        "也能借后层做 B U' B'，只要三手，但会暂时拆开左桥，而且中心位置不同。这里多走两手，逐手保住左桥。",
        `双桥完整，顶中心变成${F}。仍认${U}为顶色，不要跟着中心换拿法。`),
      stage('cmll','顶中心换色，照样认 T',"U / R U R' U' / R' F R F' / U2",
        `${read}这里是 LRUU，前两张分别朝左和右。`,
        `U 后是 FUUB。用 T 卡，做完整组再看双桥。此时前面两角同为${B}，顶层半转即可对齐。`,
        '两角朝上且相邻也可能是 U 类。另两张若在同一侧才用 U 类；这里一前一后，选 T。',
        `双桥和四角全对。顶中心仍是${F}，六个棱位朝上或朝底的都不是${U}或${D}。`),
      stage('eo','六坏变两坏，再把两好排成列',"M' / U' M' / U M / U' M' / U' M",
        '六坏时中层一定有四坏。先翻这四枚，剩上左和上右两坏相对。',
        `U' M' 后两坏在上前和下前。U M 只让一坏参与翻转，变成四坏，两好在上右和下后。U' M' 把两好沿后列送底，U' M 集齐并翻好四坏。`,
        '第一手之后直接反转中层，会把六坏原样带回来。先转顶层，把留下的两坏换进来。',
        `零坏，顶中心回到${U}。${U+L}在上左，${U+R}已在下前。顶角还偏半圈。`),
      stage('lr','只借空着的后列',"U / M U2 M' / U2 / M2 U",
        `下前已经存好${U+R}，下后空着。${U+L}虽然在上左，却没夹在${L}色角对里。`,
        `U 把${U+L}送到上后，交换后列存入下后。U2 让${R}色角对接应下前，再 M2 U 提起并对齐。`,
        '换前列会把存好的右棱带走。换后列能保住它，但顶角也会偏半圈，提起前要重读侧色。',
        `左右两面完整，顶中心是${D}。上下色轴没错，位置还需半转。`),
      stage('ep','中心归位后，再换两排',"M2 / U2 M2 U2 M2",
        `顶中心${D}与目标${U}相对。先转 M2，重新读四棱：上前与上后互换，下前与下后也互换。`,
        'U2 交换顶排。用 M2 把底排送上来，同样做 U2，再 M2 送回。两次顶层半转让角和左右顶棱回到原位。',
        '也能逐枚送回底棱，但这里两排都只差前后互换，直接换整排更省手。只有中心对齐后才能这样判。',
        `确认顶${U}、底${D}、前${F}、后${B}，左右两面仍同色。`),
    ]),
  ]
}
