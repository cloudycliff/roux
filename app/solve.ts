import { apply, faceOf, position, solved, standard, timeline, type Cube, type Face, type Move, type Scheme } from './cube.ts'
import { routeOf, seq } from './course.ts'
import { cmll } from './cmll.ts'

export const solveNames={
  setup:'打乱',fb:'左桥 (FB)',sb:'右桥 (SB)',cmll:'顶角 (CMLL)',eo:'六棱翻正 (EO)',lr:'左右顶棱 (UL/UR)',ep:'最后四棱 (EP)',
}
type StageId=keyof typeof solveNames
export const solveIds:string[]=Object.keys(solveNames)
export type Branch='A'|'B'

// This is a solved cube in the scramble grip, not four instructions for the learner.
const start=apply(solved,seq('R2 M2 L2 z'))
const cards=cmll(standard).filter(unit=>unit.topic==='cards')
const uMoves=routeOf(cards.find(card=>card.id==='o-u')!)
const jMoves=routeOf(cards.find(card=>card.id==='j')!)

function group(title:string,text:string|Move[],targets:string[],watch:string,why:string,check:string) {
  return {title,moves:typeof text==='string'?seq(text):text,targets,watch,why,check}
}

function plan({U,D,L,R,F,B}:Scheme,branch:Branch) {
  const left=U+L,right=U+R,rd=R+D
  const corners=['LUF','RUF','RUB','LUB']
  const six=['UF','LU','UB','RU','DF','DB']
  const a=branch==='A'
  const groups:Record<StageId,ReturnType<typeof group>[]>={
    setup:[
      group('从复原态拿起',"U2 L2 B' U2 L2",['UB'],
        `先拿成${L}顶、${B}前、${U}左。看中心，不看角。`,
        '这是原打乱的拿法，和解完时不同。半转算一手，背面要正对背面读顺逆。',
        `上前棱是${U+B}，${U}朝上。顶中心仍是${L}。`),
      group('连做三次半转',"U2 B2 R2 F' D2",['UF'],
        '先确认上、后、右三面，再看前排。',
        '前三手都转足半圈；只有前面是逆转四分之一圈。转底层不用翻整颗。',
        `上前棱换成${U+F}，${U}朝上、${F}朝前。`),
      group('分清两次右转',"R' D' R B2 U'",['RU'],
        '盯住右层前列，第一次向下，第二次向上。',
        '中间有一次底层转动，两次右转不能抵消。',
        `上前棱是${right}，${R}朝上、${U}朝前。`),
      group('停在换向前',"L D2 R' B2 F",['LD','LDB'],
        `保持${L}顶、${B}前。最后一手是前面顺转。`,
        '先核对打乱，再换持方。这里还不要转整颗。',
        `上前棱${L+D}的${D}朝上、${L}朝前；右前上角${L+D+B}的${B}朝右。`),
    ],
    fb:[
      group('整颗换向',"z'",['L','D','B'],
        `正对${B}色前中心，把整颗逆时针转 90°。`,
        `原来朝上的${L}要到左边。拖动画面只换镜头，不能代替这手。`,
        `左中心${L}、顶中心${D}、前中心${B}。目标仍是${D}底、${F}前，不要再翻面。`),
      group('先搭左后小块',"F' U B D'",['LD','LDB','LB'],
        `找左前的${L+D}棱和左前上的${L+D+B}角，两张${L}都朝前。`,
        `前面逆转把这对送到底，顶层让${L+B}棱去上后。先装后棱，再用底层接回这对。`,
        `左后小块已好，左底两张${D}朝底。${L+F}棱还在右后。`),
      group('补上前面一对',"R2 F U' R2 F",['LF','LDF'],
        `追${L+F}棱和${L+D+F}角，别再转左后小块。`,
        '右面半转取棱，前面把它存到下前。让角绕到右前下，最后一转一起送入。',
        `左下两排全${L}，底沿${D}、前沿${F}、后沿${B}。顶中心${D}，${rd}棱在上左。`),
    ],
    sb:[
      group('绕过左桥',"U' M' U'",['RD','RDF'],
        `看上左${rd}棱和右后上的${rd+F}角。`,
        '直接用 S 虽能合对，却会拆掉左桥。用顶层和中层换位置，再把这对让到左边。',
        `${rd}棱在上左，角在左前上，两张${R}都朝左。`),
      group('从右后取棱','R U2 R',['RF','RD','RDF'],
        `找藏在右后的${R+F}棱。`,
        '右转先取出这枚棱，顶层半转把刚存好的角棱送回右侧，让它们一起走。',
        `${rd}棱在右后，${rd+F}角在右后下。左桥保持完整。`),
      group('先接回右底','U R U2',['RD','RF','RB'],
        `看右底和右后，再找缺的${R+F}棱。`,
        '底棱归位不等于右桥完成。先让还缺的前棱到顶层，准备借位。',
        `${rd}在右下、${R+B}在右后，${R+F}还在上左。`),
      group('借出再一起归还',"R U M U' R'",['RD','RF','RDF'],
        `盯住借到前右的${rd}棱。最后一手前，找一枚左侧顶角。`,
        '顶面和中层都碰不到前右。把新棱送到上右配角，再用右面同时装回新旧两组。',
        `双桥完整。前面两角的${U}朝上，后面两角的${U}朝后，读作 UUBB。`),
    ],
    cmll:[
      group('摆成 U 类起手',"U'",corners,
        `只读${U}贴朝向：左前上 → 右前上 → 右后上 → 左后上。`,
        '现在是 UUBB。转顶层改变读图方向，摆到公式卡的起手角度。',
        `读到 LUUL，左侧两角的${U}贴都朝左。`),
      group('让四角朝上',uMoves,corners,
        `只看四张${U}角贴，不跟着中心换顶色。`,
        'U 类先定向。中途会打开桥，做完整组再看侧色是否成对。',
        `四角${U}都朝上，前面两角同为${F}。`),
      group('让同色对靠左','U',corners,
        `追前面两张${F}角贴。`,
        '顶色一致还可能要换位。做 J-perm 前，先把同色的一对转到左面。',
        `左面两角都是${F}，右面两角仍不同。`),
      group('用 J-perm 换位',jMoves,corners,
        '盯住右侧两角，整组做完再看桥。',
        '保留同色对，换好另外两角的相对位置。六棱还可以移动。',
        `每侧两角同色，但前面两角是${B}，与桥的${F}相对。`),
      group('把顶角对准双桥','U2',corners,
        '比较角的侧贴和桥边，不看顶中心。',
        '顶层还差半圈，先把四角一起对齐，才方便识别六棱。',
        `双桥和四角都对。顶中心${D}，上前${L}朝上、上左${R}朝上，仅 UF、UL 两坏。`),
    ],
    eo:[
      group('两坏先变四坏',"M U' M U2",six,
        `只按${U}、${D}判好坏。上前、上左两坏，只有上前在中层。`,
        "第一手翻好一枚、翻坏三枚。U' M 后两好在上后、下前，顶层半转让它们排在前列。",
        '两好在上前、下前；四坏在 UL、UB、UR、DB。'),
      group('让四坏都进中层','M U',six,
        `看前列两好，再追${right}棱。`,
        '先把两好卷到底、翻坏，再让顶层左右两坏进中间。这样最后一手两个方向都可以。',
        `中层四坏，左右两好。顶中心${B}，${right}在下后，${left}在上右。`),
      group(a?'分步路线 (M) · 翻好四枚':'省步路线 (M′) · 翻好四枚',a?'M':"M'",['RU','LU'],
        `预测下后的${right}会去上后，还是下前？`,
        a?'向下卷可以翻好全部，也会把目标带回顶层。接下来练两次借底。':
          '向上卷同样翻好全部，目标留在底层，下段少借一次。',
        `零坏。顶中心${a?D:U}，${left}在上右，${right}在${a?'上后':'下前'}。`),
    ],
    lr:[
      ...(a?[group('先存下前',"U2 M' U2 M",['RU','LU'],
        `上后的${right}要去下前。`,
        '顶层半转先对准前列，再用前列交换。整组结束时方向恢复。',
        `${right}在下前，${left}仍在上右。`)]:[]),
      group('再存下后',"U' M U2 M'",['LU','RU'],
        `下前已经有${right}，只动空的后列。`,
        `先把${left}调到上后，再交换后列，保住下前的目标。`,
        `下前${right}、下后${left}。上前两角侧色${L}、上后两角侧色${R}。`),
      group('沿对角提起','M2 U',['LU','RU'],
        '看下前对应上后，下后对应上前。',
        '两个接应的角对已就位，中层半转不改方向，最后转顶层让角棱一起接桥。',
        `${left}在上左，${right}在上右，两侧与桥连成整面。顶中心${a?U:D}。`),
    ],
    ep:[a?group('留下正确的下前',"M U2 M' U2",['DF','DB','UF','UB'],
      `顶中心${U}。按 UF、UB、DF、DB 读到${U+B}、${D+B}、${D+F}、${U+F}（BDCA）。`,
      `只有下前${D+F}正确。先换后列让${D+B}回家，再换顶排，抵消角的偏移。`,
      `下前仍是${D+F}、下后是${D+B}。翻看背面和底面，六面各自同色。`):
      group('先把中心转正','M2',['D','U','UF','UB','DF','DB'],
        `顶中心还是${D}，与目标${U}相对。`,
        '先转中层半圈。中心和四棱一起移动，转完再判断要不要三循环。',
        `顶中心${U}、前中心${F}，最后四棱也都对了。六面各自同色，不再加手。`)],
  }
  return groups
}

export function solveRoute(scheme:Scheme,branch:Branch) {
  const groups=plan(scheme,branch)
  const moves=Object.values(groups).flatMap(section=>section.flatMap(g=>g.moves))
  // Stage views share the actual boundary frame, including the displaced centres.
  const frames=timeline(start,moves)
  let offset=0
  const stages=(Object.keys(groups) as StageId[]).map(id=>{
    const begin=offset
    const beats=groups[id].map(g=>{
      const from=offset-begin
      offset+=g.moves.length
      return {...g,from,to:offset-begin}
    })
    return {id,name:solveNames[id],begin,beats,moves:moves.slice(begin,offset),frames:frames.slice(begin,offset+1)}
  })
  return {moves,frames,stages}
}

// A learner may stop between the authored checks. Read two visible pieces
// directly from the last whole frame, never from the rotating SVG.
export function solveLandmarks(cube:Cube,scheme:Scheme) {
  function stickers(slot:string) {
    const p=position(slot)
    const piece=cube.find(q=>q.p.every((v,j)=>v===p[j]))!
    return Object.fromEntries(Object.entries(piece.stickers).map(([f,n])=>[faceOf(n),scheme[f as Face]]))
  }
  const edge=stickers('UF'),corner=stickers('LUF')
  return `上前棱：${edge.U}朝上、${edge.F}朝前。左前上角：${corner.U}朝上、${corner.F}朝前、${corner.L}朝左。`
}

export const solveVersion=1
export type SolveProgress={version:number,step:number,branch:Branch,physical:boolean,grouped:boolean}

export function readSolveProgress(id:string,raw:string):SolveProgress|undefined {
  try {
    const p:SolveProgress=JSON.parse(raw)
    if(p.version!==solveVersion || !solveIds.includes(id) || !['A','B'].includes(p.branch) ||
      typeof p.physical!=='boolean'||typeof p.grouped!=='boolean'||!Number.isInteger(p.step))return
    const length=plan(standard,p.branch)[id as StageId].reduce((n,g)=>n+g.moves.length,0)
    if(p.step>=0 && p.step<=length)return p
  } catch { /* stale or corrupt local data */ }
}
