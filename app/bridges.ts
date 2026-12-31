import { apply, complete, direction, solved, turn, type Cube, type Face, type Move, type Scheme } from './cube.ts'
import { beat, seq, type Result, type Unit } from './course.ts'

const left=['LD','LF','LDF','LB','LDB','L']
const right=['RD','RF','RDF','RB','RDB','R']
export function leftDone(c:Cube):boolean {
  return left.every(id=>complete(c,id))
}
export function bothDone(c:Cube):boolean {
  return leftDone(c) && right.every(id=>complete(c,id))
}

// P8 was scrambled with the lesson's left colour on top and back colour in front.
// Express the scramble in the fixed solving frame so physical setup starts like every other unit.
const fromP8:Record<string,Face>={U:'L',D:'R',L:'U',R:'D',F:'B',B:'F'}
const p8=(text:string)=>text.replace(/[UDLRFB]/g,f=>fromP8[f])
const exampleA=p8("U2 L2 B' U2 L2 U2 B2 R2 F' D2 R' D' R B2 U' L D2 R' B2 F")
const exampleB=p8("R2 D F2 U B2 D' U2 B2 R2 D B2 L' U' B2 L2 B D' L U2 B' R'")
const exampleC=p8("F2 L2 B L2 R2 B2 D2 L2 F L2 U' F' U2 F R2 F2 R U' B2 U")
// P9 keeps P8's left colour but swaps top/bottom and front/back before the filmed FB.
const exampleRight=exampleA+" R2 L2 M2 F' U B D' R2 F U' R2 F"
const backSetup="B U B'"

type Scene=Omit<Unit,'topic'|'setup'|'hints'|'assess'|'strictLabel'|'related'> & {
  topic:'fb'|'sb'
  setup:string
  hints:[string,string,string,string]
}

export function bridges(s:Scheme):Unit[] {
  const {L,R,D,F,B}=s
  const ld=L+D,lf=L+F,lb=L+B,ldf=ld+F,ldb=ld+B
  const rd=R+D,rf=R+F,rb=R+B,rdf=rd+F,rdb=rd+B
  const names:Record<string,string>={
    L:`左中心（${L}）`,LD:`左底棱（${ld}）`,LF:`左前棱（${lf}）`,LDF:`左前下角（${ldf}）`,
    LB:`左后棱（${lb}）`,LDB:`左后下角（${ldb}）`,R:`右中心（${R}）`,RD:`右底棱（${rd}）`,
    RF:`右前棱（${rf}）`,RDF:`右前下角（${rdf}）`,RB:`右后棱（${rb}）`,RDB:`右后下角（${rdb}）`,
  }
  const missing=(c:Cube,ids:string[])=>ids.filter(id=>!complete(c,id)).map(id=>names[id]).join('、')
  const baseStatus=(c:Cube)=>complete(c,'RD')?`${rd}右底棱已归位`:
    `${rd}右底棱还没回来：${R}朝${direction(c,'RD','R')}，${D}朝${direction(c,'RD','D')}`

  function unit({topic,setup,hints,...scene}:Scene):Unit {
    const sb=topic==='sb', moves=seq(setup)
    const route=scene.beats.map(b=>b.moves.join(' ')).join(' / ')
    function assess(c:Cube,history:Move[],strict:boolean):Result {
      if(sb && strict) {
        let frame=apply(solved,moves)
        for(const [i,m] of history.entries()) {
          frame=turn(frame,m)
          if(!leftDone(frame)) {
            const end=bothDone(c)?'终点双桥完整，但全程保护未通过。':''
            return {ok:false,message:`第 ${i+1} 手 ${m} 首次破坏左桥：${missing(frame,left)}离位。${end}`}
          }
        }
      }
      if(!leftDone(c)) {
        return {ok:false,message:`${sb?baseStatus(c)+'。':''}左桥未完成，请检查${missing(c,left)}的位置和朝向。`}
      }
      if(!sb)return {ok:true,message:`左桥完成。${L}面下两行连成一片，前、后、底三边的贴纸也对齐了。`}
      if(!bothDone(c)) {
        const rest=missing(c,right.slice(1))
        return {ok:false,message:`${baseStatus(c)}。${rest?`还要补齐${rest}。`:''}`}
      }
      return {ok:true,message:strict?'双桥完成，每一步都保住了左桥。':'双桥完成。这次只检查终点，允许中途挪开再恢复。'}
    }
    return {
      camera:sb?[36,24]:[-36,24],...scene,topic,setup:moves,assess,
      strictLabel:sb?'每一步都要保持左桥完整':undefined,
      hints:[...hints,`从题面重来，按斜线停顿：${route}。`],
      related:sb?[
        {label:'看整例的右桥',href:'#solve/sb'},{label:'下一步：顶角',href:'#cmll'},
      ]:[
        {label:'复习角棱配对',href:'#pair/intro'},{label:'看整例的左桥',href:'#solve/fb'},
      ],
    }
  }

  return [
    unit({
      topic:'fb',id:'anchor',title:'从一枚底棱搭起左桥',setup:"B F' R' L2",
      intro:`目标是左侧下两行的 1×2×3。先找${ld}棱，再找${lf}棱与${ldf}角。每次只追两三块。`,
      targets:['LD','LF','LDF'],camera:[-34,-24],
      question:{
        prompt:`${lf}棱在下前。把它和${ldf}角配好，必须先把棱提到顶层吗？`,
        options:['必须先提棱','可以让角来找棱'],answers:[1],
        explain:`角在右后下，棱不在右面。正对右面顺转一次，角到右前下，两块的${L}都朝底、${F}都朝前。`,
      },
      beats:[
        beat('先立底棱','L2',`${ld}棱在上左，${L}已朝左。左面半转让${D}朝底，前面等着的${lf}棱不动。`),
        beat('把角送到棱旁','R',`只转右面，两枚左桥棱都不动。看下前和右前下：${L}贴同朝底，${F}贴同朝前。背面也配成了一对。`),
        beat('装成前半块','F',`前面把这对一起送到左前。加上左中心和${ld}底棱，已成 1×2×2，后半还空着。`),
        beat('补另一对',"B'",`从背面看逆转，带着下后的${lb}棱和右后下的${ldb}角回左后。前半块不在这一层。`),
      ],
      hints:[`找上左的${ld}棱。`,`它的${L}贴已经对着左中心。`,'底棱到家后，转右面不会碰它。','先做 L2，再看右后下的角。'],
      check:`摆好时${ld}在上左、${lf}在下前。结束看左侧下两行全${L}，翻看底沿全${D}，前后短边各是${F}、${B}。`,
    }),
    unit({
      topic:'fb',id:'partners',title:'已有一对，下一枚找谁？',setup:exampleA,
      intro:`找${ld}棱和${ldb}角。这次底棱可以跟后角走。先说出它们共享的两色分别朝哪，再决定还缺谁。`,
      targets:['LD','LDB','LB'],
      question:{
        prompt:'这两块要和左中心拼成左后小块，还缺哪枚棱？',
        options:[`${lf}棱`,`${lb}棱`,`${D+B}棱`],answers:[1],
        explain:`后角三色是${ldb}。左桥上的两枚搭档都必须带${L}，已有${ld}，还缺${lb}。`,
      },
      beats:[
        beat('暂放到右下',"B D'",`${ld}棱与${ldb}角原先${L}都朝后、${D}都朝左。一起转到底层再送去右侧，空出左面。`),
        beat('趁左面空着找前角','L',`${lf}棱等在上前。把左后上的${ldf}角带到左前上，两张${L}都朝上。跳过这手，最后棱能到位，角却留在顶层。`),
        beat('先安后棱',"B'",`下后的${lb}棱回到左后。第二对留在前面，第一对在右下和右前下，都不会被拆。`),
        beat('带回原先的一对','D2',`底层半转，${ld}棱和${ldb}角一起回左边。左后小块完成，再看上前那一对。`),
        beat('把前面对送入',"F'",`${lf}和${ldf}现在同在前面，两种共享色各自同向。前面逆转一次，不碰左后小块。`),
      ],
      hints:[`同时找${ld}和${ldb}。`,`两块的${L}都朝后，${D}都朝左。`,'先找一层能让两块一起走，别拆这对。',"先做 B D'，眼睛转去找前角。"],
      check:`起点${ld}在左后、${lb}在左下。完成时除了三棱，还要看${ldf}角：左${L}、底${D}、前${F}，不能只看左面。`,
    }),
    unit({
      topic:'fb',id:'two-pairs',title:'两对就绪，先送哪一对？',setup:exampleB,
      intro:`看${ld}棱与左中心的关系。先判断“颜色对齐”和“已经到家”是不是一回事。`,
      targets:['LD','LF','LDF','LB','LDB'],
      question:{
        prompt:`${ld}棱的${L}贴与左中心同向。它已经就位了吗？`,
        options:['已经就位','还要看另一张贴纸'],answers:[1],
        explain:`${D}贴朝上，棱在上左。位置也要对，不能只凭一面同色。`,
      },
      beats:[
        beat('留住上左，调两角',"B' R' F'",`这三面都不碰上左。让${ldf}角到左前上、${ldb}角到右后下，下一手只需调两枚棱。`),
        beat('中层同时配两对','M',`中层往下滚 (M)，${lf}从上后去上前，${lb}从下前去下后。角都不动，分别核对共享色。`),
        beat('让开左面','F2',`把左前上的角连同它的棱一起转到底层右侧。现在转左面不会拆开两对。`),
        beat('让底棱归位','L2',`上左的${ld}棱到了左下。前后两对各自停在底层，翻到底面核对两对的${L}贴。`),
        beat('各送一对',"B' F",`后面和前面互不相交，也都不碰左底棱。这两手可以交换顺序。`),
      ],
      hints:[`先找${ld}棱。`,`它在上左，${L}朝左、${D}朝上。`,'调两角时，先避开左面与顶面。',"先试 B'，再找右后上的前角。"],
      check:`起点${ld}在上左、${lf}在左后。收尾看两角的${D}贴都朝底，前后各有一列同色；中层中心可暂时不同。`,
    }),
    // A short transfer adapted from the left-rear task in docs/21, extended to a full FB.
    unit({
      topic:'fb',id:'left-practice',blind:true,title:'左桥独立练习',setup:"F' D' B2 M'",
      intro:'从这个新局面完成整座左桥。只看终点，不限次序和手数。',targets:[],
      beats:[
        beat('让底棱找后角','M',`下后的${ld}棱去上后。左后上的${ldb}角不动，两块都是${L}朝后、${D}朝上。`),
        beat('把后棱送回','B2',`右后的${lb}棱进左后，刚配的两块一起沉到底层。`),
        beat('接上中心','D',`底层把这对送回左下，前面剩下的${lf}棱与${ldf}角也到了下前和右前下。`),
        beat('收前面','F',`前面一转，两块一起归位，不碰后半块。`),
      ],
      hints:[`找${ld}棱和${ldb}角。`,`角的${L}贴朝后，棱的却朝底。`,'中层 (M) 能动棱而不动角。','试一次 M，看上后。'],
      check:`摆好时${ld}在下后、${lb}在右后。完成要同时看左中心、左底棱及前后两对的所有贴纸。`,
    }),
    unit({
      topic:'fb',id:'left-mix',blind:true,title:'左桥陌生打乱',setup:exampleC,
      intro:'独立搭出左侧下两行，并检查相邻三面的颜色。允许另选路线。',targets:[],
      beats:[
        beat('只追底棱和前角','B R2 B2 U2',`${lb}棱还在左下。把${ld}和${ldf}送到右下、右后下，两块${L}朝右、${D}朝底。`),
        beat('让后棱到家','L',`已配的两块在右边。左面把${lb}送到左后，${lf}顺势到上左。`),
        beat('补上前棱',"U' F'",`先把${lf}带到上前，再转进左前。${ldb}角也到了右前下，留意它朝底的${D}贴。`),
        beat('一次带回三块','D2',`两枚侧棱都不在底层。右下的底棱和它两旁的角一起回左边。`),
      ],
      hints:[`先找${lb}棱。`,`它的${L}贴朝左，${B}贴朝底。`,'暂时让它等在左下，只追底棱和前角。','先试 B R2，找到右下的底棱。'],
      check:`起点${lb}在左下、${ld}在上右。完成看左底沿连续三张${D}，左前和左后两列分别朝${F}面和${B}面。`,
    }),
    // Storyboard B1–B4. The first beat is checkpoint P; the old edge and new pair score separately.
    unit({
      topic:'sb',id:'borrow',title:'右底棱回来了，就够了吗？',setup:"R U' R'",
      intro:`找已在右下的${rd}棱。右前还缺${rf}棱和${rdf}角。试着补齐双桥，分开检查旧棱和新对。`,
      targets:['RD','RF','RDF'],
      question:{
        prompt:`从右面看顺转一次，${rd}棱会停在哪里？`,
        options:['上右','后右','前右'],answers:[2],
        explain:`${R}仍朝右，${D}从底转到前。到顶要半圈，这一手只转了四分之一圈。`,
      },
      beats:[
        beat('借出底棱，停在等候位','R',`${rd}暂时停在前右等候。上后的${rf}棱和右后上的${rdf}角已相配。先想想：转顶面和转前面，哪一个会卷走旧棱？`),
        beat('把新对送到右面','U',`顶层碰不到前右。新棱到上右、角到右前上。若改用 U'，旧棱同样安全，新对却停在上左；用 U2 则棱停在上前。`),
        beat('一次接回三块',"R'",`右面带回旧棱，同时把新对装到右前。若在等候位误做了 F，旧棱会去下前，右面再转回来也接不到它。`),
      ],
      hints:[`只追${rd}。`,`转右面时，看${D}贴从底去了哪里。`,'等候处不在顶层。再找能让新对进入右面的方向。','试 R，在前右停下，找上后的新棱。'],
      check:`初态${rd}右${R}底${D}，${rf}在上后。最后除右底棱外，核对右前棱、右前下角和整座左桥。`,
    }),
    unit({
      topic:'sb',id:'reverse',title:'换到右后，哪一层安全？',setup:"R' U R",
      intro:`右前已好，缺的是右后。先预测${rd}棱的等候位置，再尝试完成双桥。`,
      targets:['RD','RB','RDB'],camera:[140,25],
      question:{
        prompt:`若先做 R'，中间转哪一层既不碰等候的${rd}棱，也不碰已完成的左桥？`,
        options:['前面 F','顶面 U','后面 B'],answers:[1],
        explain:`旧棱在后右。B 会卷走它；F 虽然保住了它，却会挪走${lf}棱。顶层两个方向都安全，还要选对装入方向。`,
      },
      beats:[
        beat('换边暂存',"R'",`${rd}停在后右，${D}贴朝后。顶层能动，后面不能动。`),
        beat('从上前接人',"U'",`${rb}从上前到上右，${rdb}到右后上。反过来转同样不碰旧棱，却把新棱送到了上左。`),
        beat('恢复两侧','R',`右面把新对送进右后，借出的底棱和右前结构也一起回来。`),
      ],
      hints:[`只找${rd}。`,`看${D}贴转去了前还是后。`,'先排除会碰暂存位或左桥的层。',"先做 R'，再把上前的一对送去上右。"],
      check:`初态${rb}在上前、${rd}在右下。最后看右后两块，再确认${lf}棱没有被卷上去。`,
    }),
    unit({
      topic:'sb',id:'protect',title:'同一段回放，两种规则',setup:backSetup,
      intro:'先只要求结束时双桥完整。完成后保留操作记录，改用全程保护重判，找出首次变化。',
      targets:['LB','LDB','RB','RDB'],camera:[144,22],
      question:{
        prompt:'只验终点时，如果中途左桥打开、最后双桥都恢复，算通过吗？',
        options:['算','不算'],answers:[0],
        explain:'终点题只看交卷时的块。全程保护题还会逐手检查左桥，后来恢复也不抹掉第一次离位。',
      },
      beats:[
        beat('暂借后层','B',`${lb}棱去下后，${ldb}角到右后下。此刻左桥打开了。停下来看看顶面能不能碰到这两块。`),
        beat('调整新对',"U'",`两枚旧块都在底层。顶层把${rb}棱送到上后，${rdb}角送到右后上，等后面接住。`),
        beat('后面归还',"B'",`后面复位，两座桥都完成。如果中间改用 U，左桥照样回来，右后却仍然空着。试试用全程保护重判。`),
      ],
      hints:[`找左后的${lb}棱和${ldb}角。`,'两枚旧块要一起借、一起还。','若它们都停到底层，转顶面就碰不到。','只验终点时先试 B；严格解见下一节。'],
      check:`摆好时${rb}在上右、${lb}在左后。只看终点能确认双桥，不能证明过程中左桥一直完整。`,
    }),
    unit({
      topic:'sb',id:'protect-alt',title:'同一局面，保住每一步',setup:backSetup,
      intro:'沿用上一题的摆法和视角。开启全程保护，找一条从头到尾都不挪动左桥的路。',
      targets:['LB','LDB','RB','RDB'],camera:[144,22],
      question:{
        prompt:'若顶层调好位置，哪一层能单独移动上后的棱，又不动左桥？',
        options:['后层 B','中层 M','底层 D'],answers:[1],
        explain:'上后棱在中层 (M) 里，左右两座桥的角都不在中层。后层则会碰到左后棱和左后下角。',
      },
      beats:[
        beat('借中层取棱',"U' M",`${rb}棱先到上后，中层再把它送去上前。${rdb}角仍在右后上，左桥一直不动。`),
        beat('把角送到棱旁',"R'",`右底棱暂存在后右。角到右前上，和上前的${rb}棱配好。`),
        beat('装入并归还',"U' R",`顶层把新对带到右面，右面带回底棱并装好右后。中层中心不同不扣分。`),
      ],
      hints:[`找${rb}棱和${rdb}角。`,'两块都在顶层，先把棱移到能单独转动的地方。','顶层、中层、右面都不会碰左桥。',"先做 U'，看上后棱能否进入中层。"],
      check:`起点${rb}仍在上右、${lb}仍在左后。每一手后看左桥下两行及侧边颜色，最后再看右桥。`,
    }),
    unit({
      topic:'sb',id:'workspace',title:'右底棱在外，怎么取块？',setup:exampleRight,
      intro:`左桥已好，${rd}棱还在上左。试着让它和${rdf}角配对，再补齐前后两组。观察哪一步需要先换位置。`,
      targets:['RD','RDF','RF','LD'],
      question:{
        prompt:`如果直接转平行前面的中层 S（方向同 F），${rd}和${rdf}会怎样？`,
        options:['没配好','配好，左桥完好','配好，但左桥打开'],answers:[2],
        explain:`棱到上右，确实和右后上的角对齐。但 S 也带走了${ld}棱和左中心。换工作位置，不必换搭档。`,
      },
      beats:[
        beat('换到中层',"U' M'",`顶层把${rd}移到上前，角到左后上。中层往上勾 (M′)，棱到上后，${R}同朝后、${D}同朝上。`),
        beat('暂时避开右面',"U'",`这对停在上左和左前上。转右面碰不到它，现在可以取出右后的${rf}棱。转顶面仍会动它。`),
        beat('取棱，再接回旧对','R U2 R',`右面先把${rf}送到右下。顶层半转把暂存的一对送回右侧，再转右面，这对落在右后和右后下。`),
        beat('先归底，不急着算完成','U R U2',`${rd}和${rdf}已经到家，${rb}也在右后。可${rf}仍在上左，右前小块还缺一棱。`),
        beat('借位绕过左桥',"R U M U'",`先把底棱借到前右。${rf}从上左经上后、上前到上右，最后与右前上的角合对，没碰前右的底棱。`),
        beat('右侧一起归位',"R'",`右面把新对和旧棱带回，右后也同时复位。检查三枚右桥棱，不要求顶中心还原。`),
      ],
      hints:[`找上左的${rd}和右后上的${rdf}。`,`它们共享${R}和${D}，还差${rf}棱。`,'先看 S 会碰哪枚左桥棱，再把工作位置换到中层 (M)。',"先转 U'，试试让上前的棱单独去上后。"],
      check:`摆好时顶中心${D}、前中心${B}，不要额外转整方。结束时右侧下两行全${R}，底沿全${D}，还要复查左桥。`,
    }),
    unit({
      topic:'sb',id:'right-practice',blind:true,title:'双桥独立练习',setup:"U2 R U2 R'",
      intro:'从这个新局面完成双桥。可自由选择路线，开启全程保护后还要逐手保住左桥。',targets:[],
      beats:[
        beat('借出底棱','R',`${rd}仍在前右等候，但这次${rf}棱和${rdf}角在上左和左后上。`),
        beat('改看距离','U2',`从上左到上右相隔半圈。只转四分之一圈，新棱到不了右面。`),
        beat('接回三块',"R'",`顶层没碰前右，旧棱和新对都在右面，一起装回。`),
      ],
      hints:[`找${rf}棱。`,`它与${rdf}角能一起走吗？`,'从它所在的一侧到右面隔了多少格？','先试 R，再量新棱到上右的距离。'],
      check:`摆好时${rd}在右下、${rf}在上左。最后分别核对两座桥的底棱和前后两对。`,
    }),
    unit({
      topic:'sb',id:'right-mix',blind:true,title:'双桥陌生打乱',setup:"R U' R2 U R U' R2",
      intro:'从已完成左桥的局面出发，独立完成双桥。自选是否加上全程保护条件。',targets:[],
      beats:[
        beat('先找右底棱','R2',`${rd}棱在上右，${R}已朝右。半转让它到底，左桥不受影响。`),
        beat('准备后对','U',`上右的${rb}棱去上前，角留在顶层。先看后右这个等候位。`),
        beat('补右后小块',"R' U' R",`右底棱去后右避开顶层。新对去上右和右后上，再一起回右后。`),
        beat('再从前面借',"R U R'",`这次底棱停在前右。顶层把上后的一对送来，右面还原时也会恢复刚做好的后半块。`),
      ],
      hints:[`只找${rd}棱。`,`它的${R}贴朝右、${D}贴朝上。`,'先在右面调整，再看两对分别在哪里。','先做 R2，转去看右后角。'],
      check:`起点${rd}在上右、${rb}在右下。结束看两侧各三棱两角及中心，不能只检查刚装入的一对。`,
    }),
  ]
}
