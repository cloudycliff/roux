import { bridges, bothDone, leftDone } from './bridges.ts'
import { cmll, suggestCard } from './cmll.ts'
import { signatures } from './cmllAlgorithms.ts'
import { routeOf, seq } from './course.ts'
import {
  apply, blockDone, complete, directions, faceOf, find, solved, timeline,
  type Cube, type Face, type Move, type Scheme,
} from './cube.ts'
import { corners, facing, parseProgram, pieceName, slot } from './labModel.ts'
import { inverseMove } from './setup.ts'

export const chapters=['三块到五块','左桥 → 右桥','右桥 → 顶角','同题少走几手']
export const goals={small:'左前小块',left:'完整左桥',both:'完整双桥'}
const front=['LD','LF','LDF'],left=['L',...front,'LB','LDB'],right=['R','RD','RF','RDF','RB','RDB']
type Goal=keyof typeof goals
export const positionLabel=(key:string)=>[...key].map(f=>directions[f as Face]).join('')+' '+key
export const edgeSlots=['UF','UR','UB','UL','LF','RF','RB','LB','DF','DR','DB','DL']
export const cornerSlots=['ULF','URF','URB','ULB','DLF','DRF','DRB','DLB']
export type Question={
  from:number;to:number;prompt:string;options:string[];answer:string;why:string;targets:string[]
  locate?:string
  chooseMoves?:boolean
}
type Exercise={
  id:string;chapter:number;name:string;intro:string;setup:Move[];goal:Goal
  moves:Move[];example:Move[];contrast:string;targets:string[]
}
export type BlockTask=Exercise & {frames:Cube[];questions:Question[]}

// Only the four corner stickers count. M turns can make the centre misleading.
export function topPattern(c:Cube) {
  if(!bothDone(c))return
  const signature=cornerSlots.slice(0,4).map(key=>faceOf(c.find(q=>slot(c,q.id)===key)!.stickers.U!)).join('')
  const group=signature==='UUUU'?'O':suggestCard(signature)!.id.slice(2)
  const family=Object.keys(signatures).find(k=>k.toLowerCase()===group.toLowerCase())!
  return {signature,family,up:signature.split('U').length-1}
}

export function pairedWith(c:Cube,edge:string,corner:string) {
  return [...edge].every(f=>corner.includes(f)&&
    faceOf(find(c,edge).stickers[f as Face]!)===faceOf(find(c,corner).stickers[f as Face]!))
}

export function blockTasks(s:Scheme):BlockTask[] {
  const units=bridges(s)
  const unit=(id:string)=>units.find(u=>u.id===id)!
  const name=(id:string)=>pieceName(id,s)
  const c=unit('left-mix'),five=routeOf(c),three=five.filter(m=>m!=='U2')
  const p9=unit('workspace'),mix=unit('right-mix'),mixed=routeOf(mix)
  const exercises:BlockTask[]=[]
  function task(data:Exercise) {
    const frames=timeline(apply(solved,data.setup),data.moves)
    const questions:Question[]=[]
    exercises.push({...data,frames,questions})
    function locate(from:number,to:number,id:string,why:string) {
      questions.push({from,to,prompt:`这段之后，${name(id)}会在哪个位置？`,locate:id,
        targets:[id],options:id.length===2?edgeSlots:cornerSlots,answer:slot(frames[to],id),why})
    }
    function choice(from:number,to:number,prompt:string,options:string[],answer:string,why:string,targets=data.targets,chooseMoves=false) {
      questions.push({from,to,prompt,options,answer,why,targets,chooseMoves})
    }
    function spotPair() {
      const options=['右前棱和右前下角','右后棱和右后下角','右底棱和右前下角','顶层没有现成对']
      const pair=[['RF','RDF'],['RB','RDB'],['RD','RDF']].findIndex(([e,k])=>
        slot(frames[2],e).startsWith('U')&&pairedWith(frames[2],e,k))
      choice(0,2,'左桥完成时，顶层哪一组已经配好？',options,options[pair<0?3:pair],
        `对照右前棱（${name('RF')}）和前角（${name('RDF')}）的两种共享色。`+
        (pair<0?'这两块虽然挨着，两色却没有各自同向。':'两色各自同向，指出这对即可，不用先放右底棱。'))
    }
    function join(from:number,options:string[],why:string) {
      const answer=options.find(text=>bothDone(apply(frames[from],seq(text))))!
      choice(from,data.moves.length,'哪条路线能接上双桥？',options,answer,why,['RD','RF','RDF'],true)
    }
    function readTop(from:number) {
      const to=data.moves.length
      const {up,family,signature}=topPattern(frames[to])!
      choice(from,to,`收好双桥后，四角中有几张${s.U}贴朝上？`,['0','1','2','4'],String(up),
        `只追带${s.U}的三色角。顶层里可能暂时混着底角，M 也会移动中心，别拿中心当顶色。`,corners)
      choice(from,to,'再看朝侧面的顶色贴，预判定向大类。',Object.keys(signatures),family,
        `按左前上、右前上、右后上、左后上读出 ${signature}。转顶层对齐观察角度后是 ${signatures[family as keyof typeof signatures]}，属于 ${family} 类；还没判断排列。`,corners)
    }
    return {locate,choice,spotPair,join,readTop}
  }

  const small=task({
    id:'three',chapter:0,name:'例 C · 只计划三块',goal:'small',setup:c.setup,moves:three,
    intro:`先找${name('LD')}、${name('LDF')}和${name('LF')}。两张共享色各自同向，角棱才能一起搬。先想好怎么接上左中心，后半可以留空。`,
    targets:front,example:three.filter(m=>m!=='L'),
    contrast:'省掉 L，底棱和前角还能一起回来，前棱却错过了上左这个中转位。只看底边会误判完成。',
  })
  small.locate(0,3,'LD',`B 挪角，R2 送底棱到右下，B2 再把前角送到右后下。两块都${s.L}朝右、${s.D}朝底。`)
  small.locate(3,6,'LF','配好的两块留在右下、右后下。L 提棱，U′ 横送，F′ 装入左前，不动那一对。')
  small.locate(6,7,'LDF','底层半转，底棱和前角一起回家。左前棱不在底层，所以不必再调。')

  const whole=task({
    id:'five',chapter:0,name:'例 C · 多看一枚后角',goal:'left',setup:c.setup,moves:five,targets:left.slice(1),
    intro:`从同一打乱重来。保留三块路线，再把${name('LB')}和${name('LDB')}放进计划。寻找一手能同时为两对让路的动作。`,
    example:three,contrast:'去掉 U2 就是上一轮的三块解。后棱到家了，后角却留在上层。少一手的代价要看目标。',
  })
  whole.locate(0,4,'LDB','前三手让底棱与前角成对。它们已经离开顶层，正好用 U2 把后角送进 L 的工作区。')
  whole.locate(4,7,'LDB','L 既放好后棱又带下后角，还把前棱提到上左。U′ F′ 装前棱时，后角也到了底层右侧。')
  whole.locate(7,8,'LD','左前和左后两枚棱都不在底层，D2 带回底棱和两角。别每次都等到第一对归位才找下一块。')

  const rear=task({
    id:'rear',chapter:1,name:'例 C · 追到背面',goal:'left',
    setup:[...c.setup,...five.slice(0,6)],moves:five.slice(6),targets:['RD','RF','RDF'],
    intro:`左桥只剩两手。先在题面找${name('RD')}。手上收左桥，眼睛跟右边；不要看见右下有一枚${s.R}色棱就当成底棱。`,
    example:seq("D2 F'"),contrast:'如果先做 D2，后角还没进右前下，最后 F′ 就接不上了。收桥次序也改变了右底棱的落点。',
  })
  rear.locate(0,2,'RD','F′ 把它从左前带到底前，D2 再送到底后。换到背面看两色，不要只凭消失的位置猜。')
  rear.spotPair()
  rear.locate(0,2,'RDF',`下一组可以看${name('RF')}与${name('RDF')}。上右和右前上的两块虽相邻，但共享色没有同向，先想怎样调整。`)

  const pair=task({
    id:'pair',chapter:1,name:'变式 · 已经有对',goal:'left',setup:seq("R U2 R' U F D2"),moves:seq("D2 F'"),
    targets:['RD','RF','RDF'],intro:'只看左桥最后两手。顶层藏着一对能一起走的角棱。先认出它们，再决定收桥后看哪里。',
    example:seq("D2 F' U' R U2 R'"),contrast:'这是接着做完右桥的一条路线。U′ 先把现成对送至上左，R 借走底棱，U2 接人，R′ 归还。它比单收左桥多做了一件事。',
  })
  pair.locate(0,2,'RD','D2 让两枚底棱交换左右。之后 F′ 不碰右下，可以提前把目光移回上后。')
  pair.spotPair()
  pair.locate(0,2,'RF',`上后的${name('RF')}和右后上的${name('RDF')}共享色各自同向。这两手都不碰它们，直接利用这对。`)

  const trap=task({
    id:'split',chapter:1,name:'变式 · 要不要先归底？',goal:'both',setup:seq("R U' F D2"),moves:seq("D2 F' U R'"),
    targets:['RD','RF','RDF'],intro:`追着${name('RD')}收桥。指得出下一对就有进展，不必抢先把底棱送回家。后两手再试着接完右桥。`,
    example:seq("D2 F' R'"),contrast:'收左桥后立刻 R′，底棱确实回来了，却只带走右后上的角，把上后的搭档留下。左桥仍合格，右桥没有接上。',
  })
  trap.locate(0,2,'RD','先从底后转到底前，再随 F′ 到前右。下一步看上后一对，不必先动右层。')
  trap.spotPair()
  trap.locate(0,2,'RDF',`这枚角和上后的${name('RF')}已配好。它们有一块在右面、另一块不在。`)
  trap.join(2,["R'","U R'","U' R'"],
    'U 不动前右的底棱，把整对送入右层；R′ 一次接回三块。试比较另一条只归底的路线。')

  const workspace=task({
    id:'borrow',chapter:2,name:'借位装第一对，追第二对',goal:'both',setup:p9.setup,moves:routeOf(p9),
    targets:['RD','RDF','RB','RDB'],intro:`先接好双桥，再预判顶角。先让${name('RD')}和${name('RDF')}在顶层合对，腾出右层时，目光转去找右后那一组。`,
    example:seq('S'),contrast:'S 能把右底棱送去配角，却同时卷走左中心和左底棱。换工作区，用 U′ M′ 就能避开左桥。',
  })
  workspace.locate(0,3,'RD','U′ 使棱进入中层，M′ 单移棱与角配好，U′ 把这对停在左边。它们对下一手 R 安全，对 U 并不安全。')
  workspace.locate(3,8,'RB','第一对移动时，另一枚棱从上前经上后到上右，和角相遇，最后 R 一起送进右后。')
  workspace.locate(3,8,'RDB','右前下的角先被 R 提起，U2 让它去左后上。随后 U 送回到右后上，最后跟棱一起装入。')
  workspace.locate(8,9,'RF','右底棱和前角已经到家，右前棱却还在顶层。想办法借出底棱，再用中层运棱。')
  workspace.join(9,["R U M' U' R'","R U M U R'","R U M U' R'"],
    'R 把底棱借到前右，U M U′ 运棱，R′ 收回底棱并安好新对。中间若换成 M′，目标棱会被卷到底层。')
  workspace.readTop(9)

  const transfer=task({
    id:'transfer',chapter:2,name:'迁移 · 换一个顶角图案',goal:'both',
    setup:[...cmll(s).find(u=>u.id==='o-s')!.setup,...mix.setup],moves:mixed,targets:['RF','RDF'],
    intro:`这次先装右后，追${name('RF')}和${name('RDF')}。最后三手开始前，把注意力换到${s.U}色角贴。`,
    example:[...mixed.slice(0,6),"U'","R'"],contrast:'换成 U′ 仍然避开了借出的底棱，但新对去了上左。旧棱回来不等于新对也装好了。',
  })
  transfer.locate(0,5,'RF','R2 把右前棱带到右后，R′ 将它提到上右。U′ 送到上后等候，最后 R 不碰它。')
  transfer.locate(0,5,'RDF','前角在右前上，方向还没和棱对齐。借出底棱的 R 正好把角送到右后上配棱。')
  transfer.join(5,["R U R'","R U' R'","R U2 R'"],'上后到上右只需 U。逆向会送到上左，半转会送到上前。')
  transfer.readTop(5)

  const protection=task({
    id:'protect',chapter:3,name:'借后层还是借中层 (M)？',goal:'both',setup:unit('protect').setup,
    moves:routeOf(unit('protect-alt')),example:routeOf(unit('protect')),targets:['LB','LDB','RB','RDB'],
    intro:'同题尝试两种规则。可以输入自己的解，或比较两条示范。先确认终点，再回到第一手左桥离位的地方。',
    contrast:'B U′ B′ 的确少两手，但 B 借走左后两块。若要求全程保护，改用 U′ M 先取棱，角留在顶层。',
  })
  protection.choice(0,5,'只验终点时，另一条 B U′ B′ 算完成吗？',['算','不算'],'算',
    'B 把左后两块暂存到底层，U′ 不碰它们，B′ 能原样送回。参考解绕开后层，两条路线的终点都合格。')

  const merge=task({
    id:'merge',chapter:3,name:'迁移 · 合并交界的两手',goal:'both',setup:mix.setup,moves:seq("R2 U R' U' R2 U R'"),
    example:mixed,targets:['RD','RF','RDF'],intro:`把两次借位连起来。试把自己记得的路线输入下方，检查${name('RD')}中途在哪停、能否少转一手。`,
    contrast:'分段解把 R 和 R 写在两段的交界，合并成 R2 后，分段停点消失。先在前一个 U′ 就找上后的右前棱。',
  })
  merge.choice(0,7,`分段解 ${mixed.slice(0,5).join(' ')} / ${mixed.slice(5).join(' ')}，交界怎样合并？`,
    ['直接抵消','合成 R2','合成 R′'],'合成 R2','同层同向两个四分之一圈才是半圈。逆向才抵消。合并后还要验证保护条件。')
  return exercises
}

export function parseRoute(text:string) {
  const parsed=parseProgram({setup:'',A:text,B:''})
  return parsed.program?{moves:parsed.program.A}:{error:parsed.error.replace('路线 A','个人路线')}
}

const quarter=(m:Move)=>m.endsWith('2')?2:m.endsWith("'")?3:1
export function shortcut(moves:Move[]) {
  for(let i=1;i<moves.length;i++) {
    const a=moves[i-1],b=moves[i]
    if(a[0]!==b[0])continue
    const sum=(quarter(a)+quarter(b))%4
    const replace=sum?[`${a[0]}${['','','2',"'"][sum]}` as Move]:[]
    return {at:i,old:`${a} ${b}`,replace:replace.join(' '),moves:[...moves.slice(0,i-1),...replace,...moves.slice(i+1)]}
  }
}

// z changes the grip, not the solved roles. Undo the net grip only for checking;
// actual moves after z still act on the face the learner is currently holding.
export function assessRoute(task:BlockTask,moves:Move[]) {
  const frames=timeline(task.frames[0],moves)
  let offset=0,rotations=0
  const normalized=frames.map((c,i)=>{
    if(i&&moves[i-1][0]==='z') {
      offset=(offset+quarter(moves[i-1]))%4
      rotations++
    }
    const grip:Move=offset===1?'z':offset===2?'z2':"z'"
    return offset?apply(c,[inverseMove(grip)]):c
  })
  const last=normalized.at(-1)!
  const intact=normalized.map(leftDone)
  const broken=intact[0]?intact.indexOf(false):undefined
  const goal=task.goal==='small'?blockDone:task.goal==='left'?leftDone:bothDone
  const ids=task.goal==='small'?['L',...front]:task.goal==='left'?left:[...left,...right]
  const firstBreak=broken!==undefined&&broken>0?broken:undefined
  return {
    frames,last,rotations,turns:moves.length-rotations,firstBreak,intact,
    displaced:firstBreak?left.filter(k=>!complete(normalized[firstBreak],k)):[],
    missing:ids.filter(k=>!complete(last,k)),finished:goal(last),
    protected:broken===undefined?undefined:broken===-1,top:topPattern(last),
  }
}

export function nextLook(c:Cube,s:Scheme) {
  const describe=(id:string)=>`${pieceName(id,s)}在${positionLabel(slot(c,id))}，${facing(c,id,s)}`
  const pattern=topPattern(c)
  if(pattern)return `双桥已接上。看${s.U}角贴：${pattern.signature}，${pattern.up} 张朝上，${pattern.family} 类。`
  if(!leftDone(c))return '先补左桥：'+describe(left.find(k=>!complete(c,k))!)+'。'
  for(const [edge,corner] of [['RF','RDF'],['RB','RDB'],['RD','RDF'],['RD','RDB']]) {
    if(pairedWith(c,edge,corner)&&!complete(c,edge))
      return `先看现成对：${describe(edge)}；${describe(corner)}。找能让它们一起走的层。`
  }
  return `下一眼：${describe(right.find(k=>!complete(c,k))!)}。`
}

export const coverage=['只找到搭档','已计划一对','已计划三块','已计划完整左桥','已看到下一组']
export const changed=['照计划走','中途改线','还没想好路线']
export const reported=['实物已完成','还有块没到位','不确定，想核对']
export type Session={
  mode:'plan'|'quiz'|'compare';settingUp:boolean;setupStep:number
  plan:string;note:string;change:string;reason:string;physical:string
  index:number;answers:string[];revealed:boolean;strict:boolean
  draft:string;submitted:string;lane:'reference'|'example'|'mine';personal:boolean;step:number
}
export function restoreBlock(task:BlockTask,value?:Session):Session {
  const empty:Session={
    mode:'plan',settingUp:false,setupStep:0,plan:'',note:'',change:'',reason:'',physical:'',
    index:0,answers:task.questions.map(()=>''),revealed:false,strict:false,
    draft:'',submitted:'',lane:'example',personal:false,step:task.example.length,
  }
  const inRange=(n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max
  if(!value||!['plan','quiz','compare'].includes(value.mode)||
    !['example','mine','reference'].includes(value.lane)||
    !inRange(value.index,task.questions.length-1)||!inRange(value.setupStep,task.setup.length)||
    !inRange(value.step,256)||![value.settingUp,value.revealed,value.strict,value.personal].every(v=>typeof v==='boolean')||
    ![value.note,value.reason,value.draft,value.submitted].every(v=>typeof v==='string'&&v.length<=2048)||
    !['',...coverage].includes(value.plan)||!['',...changed].includes(value.change)||!['',...reported].includes(value.physical)||
    !Array.isArray(value.answers)||value.answers.length!==task.questions.length||
    !value.answers.every((a,i)=>a===''||task.questions[i].options.includes(a))||
    !parseRoute(value.submitted).moves||(value.personal||value.lane==='mine')&&!value.submitted.trim())return empty
  return value
}
