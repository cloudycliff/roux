import { bothDone } from './bridges.ts'
import { complete, directions, dot, faceOf, position, type Cube, type Face, type Scheme } from './cube.ts'
import { beat, routeOf, seq, type Beat, type Result, type Unit } from './course.ts'
import { inverseMove } from './setup.ts'

// docs/15-cmll.md: the letters name sticker directions at fixed slots, not piece IDs.
const corners=['LUF','RUF','RUB','LUB']
const slots=corners.map(position)
const signatures={
  'o-h':'FFBB','o-pi':'LFBL','o-u':'LUUL','o-t':'FUUB','o-l':'UFUL','o-s':'UFRB','o-as':'FRUL',
}
type Orientation=keyof typeof signatures
const names={'o-h':'H','o-pi':'Pi','o-u':'U','o-t':'T','o-l':'L','o-s':'S','o-as':'AS'} as const
export function orientationName(signature:string){
  const match=suggestCard(signature)
  return match?names[match.id as Orientation]:null
}
const cardBySignature=new Map(Object.entries(signatures).map(([id,text])=>[text,id]))
const afterU:Record<string,string>={F:'L',L:'B',B:'R',R:'F'}
const rotateSignature=(text:string)=>(text.slice(1)+text[0]).replace(/[FRBL]/g,f=>afterU[f])
export const signatureHelp='固定前面朝自己，按左前上 → 右前上 → 右后上 → 左后上，依次读四角顶色贴纸的朝向：上 U、前 F、右 R、后 B、左 L。只读角，不读棱或中心。'

// Empty adjust means ready to start. UUUU needs the side-pair check, not an orientation card.
export function suggestCard(signature:string):{id:string;adjust:string}|null {
  let text=signature.trim().toUpperCase()
  if(!/^[UFRBL]{4}$/.test(text))return null
  for(const adjust of ['','U','U2',"U'"]){
    const id=cardBySignature.get(text)
    if(id)return {id,adjust}
    // U takes the front-right corner to front-left and its front sticker to the left.
    text=rotateSignature(text)
  }
  return null
}

// Reuse the same S in every round. The reference is the upper front-left
// position, not a particular physical corner. U does not change the count.
export const fishRule='每次做小鱼之前，先数有几个角的顶色朝上。一个都没有，就转动顶层，让左前角的顶色朝左。只有一个，就把朝上的那个角转到左前方。有两个，就让左前角的顶色朝着你。'
export const pairRule='只找到一对，就把它转到左面，做一遍 J-perm。一对也找不到，就先做一遍 J-perm 变出一对，再按刚才的方法做。四面都成对就可以停了。'
export function fishStart(signature:string){
  if(!suggestCard(signature))return null
  const count=signature.split('U').length-1
  const target=(['L','U','F'] as const)[count]
  let text=signature
  for(const adjust of ['','U','U2',"U'"]){
    if(text[0]===target)return {count,target,adjust}
    text=rotateSignature(text)
  }
  throw Error('找不到小鱼的起手位置')
}

// Only read the top slots once the two blocks (including all four bottom corners) are back.
export function readCorners(c:Cube){
  const top=slots.map(p=>c.find(q=>dot(p,q.p)===3)!)
  const signature=top.map(q=>faceOf(q.stickers.U!)).join('')
  const pairs:Face[]=[]
  if(signature==='UUUU'){
    const sides:Face[]=['F','R','B','L']
    for(const [i,side] of sides.entries()){
      const sticker=(j:number)=>Object.entries(top[j].stickers).find(([,n])=>faceOf(n)===side)![0]
      if(sticker(i)===sticker((i+1)%4))pairs.push(side)
    }
  }
  return {signature,pairs}
}

const inverse=(u:Unit)=>routeOf(u).reverse().map(inverseMove)
const fail=(message:string):Result=>({ok:false,message})
const pass=(message:string):Result=>({ok:true,message})

export function cmll(s:Scheme):Unit[] {
  const {U,L,F,R,B}=s
  const orientCheck=`看看顶面，四个角都是${U}色吗？再看左右两座桥，下面两排都应该拼好了。`
  const pairCheck=`确认四个角的${U}色都朝上，两座桥也都拼好了。绕着看一圈，每个侧面顶排两头都应该同色。如果和下面的桥错开了，只转顶层就能对齐。`
  const check=`四角${U}朝上，每侧两张角贴接上同色桥面：前${F}、后${B}、左${L}、右${R}。左右下两排完整。六棱和中层中心可未解。`
  const observe=(c:Cube)=>{
    if(!bothDone(c))return '两座桥还没拼回来。先做完这一组，再看四个角。'
    const {signature,pairs}=readCorners(c)
    if(signature!=='UUUU')return `${signature} · ${signature.split('U').length-1} 枚${U}朝上`
    const where=pairs.length===1?`（${directions[pairs[0]]}侧）`:''
    return `四角${U}朝上 · ${pairs.length} 侧同色对${where}`
  }
  function assess(c:Cube,goal:'orient'|'pair'|'finish'):Result {
    if(!bothDone(c))return fail('双桥还没回来。检查左右两边下两排，尤其是后角和底棱。')
    const {signature,pairs}=readCorners(c)
    if(signature!=='UUUU')return fail(`还有${U}色贴纸在侧面。先数一数，有几个角的${U}色朝上？再对照图解找下一步。`)
    if(goal==='orient')return pass(`四个角都翻好了，两座桥也都在。再看每面顶排的两头，${pairs.length===4?'四面都成对了，只要检查有没有和桥对齐。':pairs.length?'只有'+directions[pairs[0]]+'面成对，接下来把这对放在左边。':'一对也没有，可以先做一遍 J-perm 变出一对。'}`)
    if(pairs.length!==4)return fail(pairs.length
      ?`只有${directions[pairs[0]]}面有一对。${pairs[0]==='L'?'它已经在左边了，直接做 J-perm。':'把它转到左边，再做 J-perm。'}`
      :'四面都没有一对。可以用 Y-perm 做对角换，也可以先做一遍 J-perm，等出现一对再把它转到左边，做第二遍 J-perm。')
    if(goal==='pair')return pass('四面都成对了。看看每一对的颜色，和下面的桥对齐了吗？')
    if(!corners.every(id=>complete(c,id)))return fail('四面都成对了。现在只要转动顶层，让两边的角和下面的桥对齐。')
    return pass('四个角都回到自己的位置了。接下来看看剩下的六条棱。')
  }

  const common={camera:[-32,35] as [number,number],targets:corners,observe}
  const lessonLink={label:'回到顶角课',href:'#cmll'}
  const lookup={label:'查入门卡',href:'#cards'}
  const link=(id:string,label:string)=>({label,href:`#cards/${id}`})
  function card(id:Orientation|'j'|'y',name:string,intro:string,beats:Beat[],hint:string):Unit {
    const orient=id!=='j' && id!=='y'
    const title=orient?`${name} · ${signatures[id]}`:name
    const unit:Unit={
      ...common,topic:'cards',id,title,intro,beats,setup:[],
      check:orient?orientCheck:pairCheck,
      hints:[hint,orient?`开始前对照图里的四张${U}色贴纸。做完后，它们应该都在顶面。`:'只比较每侧最外两角，夹在中间的棱可以不同色。',
        '跟着慢放一组一组做。中途桥散开了没关系，做完再看两边的下两排。'],
      related:orient?[lessonLink,link('j','一侧成对'),link('y','没有同色对')]:[lessonLink,lookup],
      assess:c=>assess(c,orient?'orient':'pair'),
    }
    unit.setup=inverse(unit)
    return unit
  }

  const open=beat('借前层','F','左前下角暂时到左前上。后半桥不动，记住最后要退回前层。')
  const cycle=beat('转动工作区',"R U R' U'",'右面提起，顶层让位，再收右面和顶层。左前上的借角留在原处。')
  const close=beat('还前层',"F'",`把借角放回左前下，双桥恢复。此时再数四张${U}贴。`)
  const tEnd=[
    beat('提起右前角',"R U R' U'",'左桥保持完整，右前上暂时换入底角。别在这里停手判错。'),
    beat('从前面收回',"R' F R F'",`反提右面，用前层接回底角。最后退回前层，复查双桥和四张${U}贴。`),
  ]
  const h=card('o-h','双车灯 (H)',`0 个角朝上，前后两面各有 1 对${U}色车灯。把两对放在前后，不要放左右。`,[
    beat('半转拉开两对',"R U2 R' U'",'第一拍的顶层是半圈。右前下角暂到左前上，整座左桥不动。'),
    beat('换另一组角',"R U R' U'",'这一拍只用四分之一圈，借出的底角仍在左前上。'),
    beat('送底角回家',"R U' R'",'顶层改为逆转，再收右面。双桥应恢复，前后两对都转向上。'),
  ],'若只有一侧有顶色车灯，改查单车灯 (Pi)。转半圈后仍是同一个双车灯 (H) 起手。')
  const pi=card('o-pi','单车灯 (Pi)',`0 个角朝上，只有一侧有 1 对${U}色车灯。把车灯放左边，右边两贴一前一后。`,[
    open,beat('第一轮',"R U R' U'",'右侧一提一收，左前上仍是借角。前层先别退。'),cycle,close,
  ],'前层只开关一次，中间同一组四手做两轮。若两侧都有车灯，改查双车灯 (H)。')
  const u=card('o-u','U 类（双贴朝左）',`2 个相邻角朝上。转顶层把它们放右边，左边另两张${U}贴都朝左。`,[
    open,cycle,close,
  ],'左边两张要在同一面。如果一张朝前、一张朝后，改查 T 类。')
  const t=card('o-t','T 类（一前一后）',`2 个相邻角朝上，先把它们放右边。左边两张${U}贴分别朝前和朝后，不是同朝左。`,
    tEnd,'两组交界是连续两次右面逆转。做完再检查左右双桥。')
  const l=card('o-l','L 类（斜对角）',`2 个斜对角朝上。放到左前和右后，再确认右前朝前、左后朝左。`,[
    beat('反开前层',"F'",'把右前下角带到右前上。注意起手方向与 U 类相反。'),
    beat('宽提，窄收',"r U R' U'",'小写 r 表示右两层（右层+中层）同转，大写 R 只转右外层。中层暂时错开，左后半桥不动。'),
    beat('宽退，还前右',"r' F R",'用右两层退回中层，再还前面和右面。检查左右双桥。'),
  ],'两张对角朝上仍有两种摆法。右前那张要朝前；小写 r 不能换成 R。')
  const sun=card('o-s','小鱼 (S)',`只有 1 个角的${U}色朝上，把它放左前方，右前角${U}色正朝向你。做一遍小鱼 (S)，另三个角一起翻正。`,[
    beat('顶层拨两次',"R U R' U",'抬起右面，把顶层往左拨一下。放回右面，顶层再往左拨一下。右桥暂时少了一块，下一段会接回来。'),
    beat('半转送回',"R U2 R'",'再抬起右面。这次把顶层转半圈，然后放下右面。看看右桥，是不是又拼好了？'),
  ],'把唯一朝上的角放到左前。如果右前的顶色贴朝右，就要查反小鱼 (AS)。')
  const anti=card('o-as','反小鱼 (AS)',`只有 1 个角的${U}色朝上，放在右后方。左前${U}贴朝自己，右前朝右，左后朝左。`,[
    beat('先用半转',"R U2 R' U'",'先转半圈再逆转四分之一圈。左桥不动，右前下角暂到左前上。'),
    beat('短转收回',"R U' R'",'顶层再逆转，右前下角回桥。对比小鱼 (S)：半转在前，不在末尾。'),
  ],'唯一朝上角放到右后仍不够，确认左前贴朝前。小鱼 (S) 与反小鱼 (AS) 是镜像，不能靠转顶层互换。')
  const j=card('j','邻角换 (J-perm) · 一对放左',`四个侧面里找到唯一一对同色角，把它放在左手边（什么颜色都行）。做完这遍邻角换 (J-perm)，右侧两角互换，四面就都成对了。`,[
    beat('先动右面',"R U R' F'",'抬起右面，把顶层往左拨一下，再放回右面。接着把前面逆时针转一下。刚才那一对暂时分开了，继续做就好。'),
    beat('让角换位',"R U R' U'",'右面抬起，顶层往左拨。右面放下，顶层再往右拨。右前方现在露出来的是底角，先别急着检查顶色。'),
    beat('收回两桥',"R' F R2 U' R'",'把前面转回来以后，右面要转半圈。做完最后两手，再看四个侧面，顶排两头是不是都成对了？'),
  ],'只有一对时认的是位置，不是颜色；先放左手边，做完再按需转顶层对齐。')
  const y=card('y','对角换 (Y-perm) · 四面无对',`四个角的${U}色都朝上，但绕一圈也找不到同色对。直接做对角换 (Y-perm)，把斜对角两角互换即可。`,[
    beat('先换出 T 形',"F R U' R' U' R U R' F'",'前面一开一合，双桥已经回来，但顶色变成 T 类形态。这里再接一遍 T 类手顺即可。'),
    ...tEnd,
  ],'前、右都没有同色对还不够，左、后也要检查。若找到一对，改用邻角换 (J-perm)。')

  const base={
    ...common,topic:'cmll' as const,check,assess:(c:Cube)=>assess(c,'finish'),
    related:[lookup,{label:'下一步：六棱方向',href:'#eo'}],
  }
  const align=beat('接上双桥',"U'",`前面这对是${R}，要移到右侧。只动顶层，前面会换成${F}。`)
  const blind={
    ...base,blind:true,targets:[],observe:undefined,
    intro:`从双桥出发，独立复原四个顶角。以${U}为顶色，忽略中层中心和六棱。`,
  }
  return [
    {
      ...base,id:'read',title:'先认四角，再读朝向',setup:u.setup,
      intro:`双桥已好。只看顶层四个三色角上的${U}贴。把相邻两张朝上的摆到右边。接下来要看的是左边两角的侧贴。`,
      question:{
        prompt:`两枚${U}朝上的角已在右边。左边两张${U}贴朝哪？`,
        options:['都朝左','一前一后','两枚在对角'],answers:[0],
        explain:'两张都朝左，所以是 U 类。一前一后才是 T 类。按左前、右前、右后、左后读作 LUUL。定向后仍要看两侧及前后，这题恰好四侧都接好了。',
      },
      beats:u.beats,hints:[
        `只数朝上的${U}角贴，可能有零、一、二、四张。数到三张请重查。`,
        '零张看 H 或 Pi，一张看 S 或 AS，两张看 U、T 或 L，四张跳过定向。',
        '两张在对角选 L。相邻先放右，再看另外两张是否同面。',
      ],
      related:[link(u.id,u.title),link(t.id,t.title)],
    },
    {
      ...base,id:'contrast',title:'同样两枚朝上，能照搬吗？',setup:[...inverse(t),"U'"],
      intro:`还用${U}认角。这次两枚朝上的角在后排。固定前面，想象只转顶层，让这两枚移到右边。`,
      question:{
        prompt:'把它们移到右边后，另外两张会落在哪？',
        options:['同在左侧','一前一后'],answers:[1],
        explain:'顶层顺转时，左贴转到后，右贴转到前。签名从 LRUU 变为 FUUB，选 T。',
      },
      beats:[beat('先对起手','U','从顶面看顺转，后排移到右边。左前朝前、左后朝后，双桥不动。'),...t.beats],
      hints:['转动镜头不会改变字母。真正转顶层，位置和侧贴方向都会变。','对齐到 FUUB 后再开始 T。'],
      related:[link(t.id,t.title),link(u.id,u.title)],
    },
    {
      ...base,id:'pairs',title:'同一张定向卡，不同的下一步',setup:[...routeOf(j),...inverse(u)],
      intro:`再看一次 LUUL。先让四角${U}朝上，在第一张卡末尾停下。看完前、右，还要转动镜头看左、后。`,
      question:{
        prompt:'第一张卡结束后，前、右两面都没有同色角贴对。可以直接选 Y-perm 吗？',
        options:['可以','不行，还要看另两面'],answers:[1],
        explain:`后面藏着一对${L}贴。只一侧有同色对，放到左边做 J-perm。四角朝上不等于角已经排对。`,
      },
      beats:[...u.beats,beat('把唯一一对放左',"U'",`后面两角都是${L}。顶层逆转带它们到左侧，双桥不动。`),...j.beats,align],
      hints:['先重用 LUUL 那张卡，再绕四侧看每侧最外两角。','一侧有对用 J-perm，零侧用 Y-perm，四侧直接检查对齐。','做完 J-perm 再看前面的角贴是否和桥相接。'],
      related:[link(u.id,u.title),link(j.id,j.title),link(y.id,y.title)],
    },
    {
      ...base,id:'diagonal-swap',title:'跳过定向以后',setup:['U2',...routeOf(y)],
      intro:`四角${U}已经朝上。忽略每侧中间那枚棱，逐侧比较两端角贴。`,
      question:{
        prompt:'四侧共有几侧成对？',options:['零侧','一侧','四侧'],answers:[0],
        explain:'没有任何一侧成对，做对角换。换完四侧都成对了，但还要对准桥。',
      },
      beats:[...y.beats,beat('把后色送回后面','U2',`两张${B}现在朝前，顶层半转让前后、左右同时接上桥。`)],
      hints:['只需跳过定向。前、右、后、左都看过才能决定换法。','零对用 Y-perm。中途再现 T 形是正常的。'],
      related:[link(y.id,y.title),link(j.id,j.title)],
    },
    {
      ...base,id:'align',title:'四侧都有同色对，还差什么？',setup:seq("M U'"),
      intro:`找前面两张${L}角贴，看看它们是否接上下面的桥。顶中心可能移过，不拿它定顶色。`,
      question:{
        prompt:'四角顶色朝上，四侧各自成对。还需要哪一步？',
        options:['做邻换','只对齐顶层','已经对齐'],answers:[1],
        explain:`前面这对属于左侧。四角彼此已经排对，只要一起移到对应的桥上。`,
      },
      beats:[beat('整圈一起对齐','U',`${L}从前移到左，${F}从右移到前。双桥不动，中心和六棱留到后面。`)],
      hints:['先比较角与角，再比较角和桥。','四侧都成对就跳过换位，找到前色该去的位置。'],
    },
    {
      ...blind,id:'practice-a',title:'独立练习 · 甲',setup:['M',...routeOf(j),'U2',...inverse(sun),"U'"],
      beats:[beat('核对镜像','U','顶层顺转后，左前朝上、右前朝前，读到 UFRB。'),...sun.beats,
        beat('看前面的一对','U',`两张${L}贴在前。只转顶层，放到左边。`),...j.beats,align],
      hints:['先找唯一朝上的角，注意镜像。','预转 U 得到 UFRB，做 S 后重新找同色对。','前面一对放左，用 J-perm，再把侧色对齐。'],
    },
    {
      ...blind,id:'practice-b',title:'独立练习 · 乙',setup:["M'","U'",...routeOf(y),...inverse(l),'U2'],
      beats:[beat('认准两个对角','U2','两枚朝上的角仍在原来的对角线上，右前的顶色贴现在朝前。'),...l.beats,...y.beats,
        beat('对齐两桥','U',`前面两张${L}接回左侧，六棱和中心暂不处理。`)],
      hints:['两枚朝上时，先看是否相邻。','半转顶层得到 UFUL。宽转后检查双桥。','四侧都没有同色对，用 Y-perm，再对齐顶层。'],
    },
    h,pi,u,t,l,sun,anti,j,y,
  ]
}
