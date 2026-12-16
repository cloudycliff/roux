import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, blockDone, complete, faceOf, find, schemes, solved, standard, timeline, turn } from '../app/cube.ts'
import { routeOf, seq, startOf } from '../app/course.ts'
import { bothDone, bridges, leftDone } from '../app/bridges.ts'

const units=bridges(standard)
const byId=id=>units.find(u=>u.id===id)
const run=(u,text)=>apply(startOf(u),seq(text))
const grade=(u,text,strict=false)=>u.assess(run(u,text),seq(text),strict)
// Letters are the current directions of the stickers, read in piece-id order.
const facing=(c,id)=>[...id].map(f=>faceOf(find(c,id).stickers[f])).join('')
function check(c,expected) {
  for(const [id,dirs] of Object.entries(expected))assert.equal(facing(c,id),dirs,id)
}

test('每章有独立盲题、分组理由、可复现提示和无泄题题面',()=>{
  assert.equal(units.find(u=>u.topic==='sb').id,'borrow')
  assert.equal(new Set(units.map(u=>u.id)).size,units.length)
  for(const topic of ['fb','sb']) {
    const chapter=units.filter(u=>u.topic===topic)
    assert.ok(chapter.some(u=>u.question))
    assert.ok(chapter.some(u=>u.blind))
    for(const u of chapter) {
      assert.match(u.id,/^[a-z][a-z-]*$/)
      assert.ok(u.check && u.beats.length && u.beats.every(b=>b.title && b.why && b.moves.length))
      assert.equal(u.hints.length,5)
      assert.ok(u.hints[4].includes(u.beats.map(b=>b.moves.join(' ')).join(' / ')))
      assert.ok(u.targets.every(id=>find(solved,id)))
      assert.ok(u.related.some(link=>link.href===`#solve/${topic}`))
      if(topic==='sb')assert.ok(u.strictLabel)
      if(u.blind) {
        assert.deepEqual(u.targets,[])
        assert.equal(u.question,undefined)
        assert.doesNotMatch(u.title+u.intro,/[UDRFLBMES]|上右|上左|右前|右后|左前|左后/)
        for(const other of units)if(u!==other)assert.notDeepEqual(startOf(u),startOf(other))
      } else {
        const {prompt,options,answers,explain}=u.question
        assert.ok(prompt && explain && answers.length && answers.every(i=>options[i]))
        assert.ok(![u.title,u.intro,prompt].some(text=>text.includes(routeOf(u).join(' '))))
      }
    }
  }
})

test('24 种持方逐场核对换色、起点、参考路线、终点和过程反馈',()=>{
  assert.equal(schemes.length,24)
  for(const s of schemes) {
    const localized=bridges(s)
    const map=Object.fromEntries(Object.entries(standard).map(([f,color])=>[color,s[f]]))
    const recolor=text=>text.replace(/[白黄红橙蓝绿]/g,color=>map[color])
    assert.equal(JSON.stringify(localized),recolor(JSON.stringify(units)))
    for(const u of localized) {
      const start=startOf(u),route=routeOf(u),end=apply(start,route)
      assert.equal(leftDone(start),u.topic==='sb',u.id)
      assert.equal(u.assess(start,[],false).ok,false,u.id)
      assert.equal(u.assess(end,route,false).ok,true,u.id)
      assert.ok((u.topic==='sb'?bothDone:leftDone)(end),u.id)
      const result=u.assess(end,route,true)
      assert.equal(result.ok,u.id!=='protect',u.id)
      if(u.id==='protect')assert.ok(result.message.includes(s.L+s.B))
      if(u.id==='borrow')assert.ok(grade(u,"R U' R'").message.includes(s.R+s.F))
    }
  }
})

test('整桥要求中心、三棱、两角同时归位；单面同色不足，中列中心无关',()=>{
  const l=turn(solved,'L'),r=turn(solved,'R')
  for(const q of l.filter(q=>q.id.includes('L')))assert.equal(faceOf(q.stickers.L),'L')
  assert.equal(leftDone(l),false)
  assert.equal(leftDone(r),true)
  assert.equal(bothDone(r),false)
  assert.equal(bothDone(apply(solved,seq('M U2'))),true)
  for(const id of ['L','LD','LF','LB','LDF','LDB','R','RD','RF','RB','RDF','RDB']) {
    const moved=turn(solved,id.length===1?'E':id[0])
    const c=solved.map(q=>q.id===id?find(moved,id):q)
    assert.equal(leftDone(c),id[0]==='R',id)
    assert.equal(bothDone(c),false,id)
  }
})

test('左桥入门：底棱、两对、前半块不是同一项成绩',()=>{
  const u=byId('anchor'),frames=timeline(startOf(u),routeOf(u))
  check(frames[0],{LD:'LU',LF:'DF',LDF:'BRD'})
  check(frames[1],{LD:'LD',LF:'DF',LDF:'BRD'})
  check(frames[2],{LF:'DF',LDF:'DRF',LB:'DB',LDB:'DRB'})
  assert.ok(blockDone(frames[3]))
  assert.equal(u.assess(frames[3],routeOf(u).slice(0,3),false).ok,false)
  assert.ok(leftDone(frames[4]))
  assert.ok(grade(u,"L2 R B' F").ok)
})

test('P8：利用已有搭档，漏掉准备前角的一手不能过；前后可互换',()=>{
  const a=byId('partners'),b=byId('two-pairs'),c=byId('left-mix')
  check(startOf(a),{LD:'BL',LDB:'BLD',LB:'DL'})
  check(run(a,"B D' L"),{LD:'RD',LDB:'RDF',LF:'UF',LDF:'ULF'})
  const skip=grade(a,"B D' B' D2 F'")
  assert.equal(skip.ok,false)
  assert.match(skip.message,/左前下角/)
  check(startOf(b),{LD:'LU',LF:'BL'})
  check(run(b,"B' R' F' M F2 L2"),{LD:'LD',LF:'DF',LDF:'DRF',LB:'DB',LDB:'DRB'})
  assert.ok(grade(b,"B' R' F' M F2 L2 F B'").ok)
  check(startOf(c),{LB:'LD',LD:'RU'})
  check(run(c,"B R2 B2 U2 L U' F'"),{LD:'RD',LDF:'RDB',LDB:'RDF',LF:'LF',LB:'LB'})
  const short=byId('left-practice')
  check(run(short,'M'),{LD:'BU',LDB:'BUL'})
  check(run(short,'M B2 D'),{LD:'LD',LB:'LB',LDB:'LDB',LF:'DF',LDF:'DRF'})
})

test('B2–B4：回到 P；旧棱被卷走与旧棱归位但新对留在上层分别反馈',()=>{
  const u=byId('borrow'),p=run(u,'R')
  assert.deepEqual(u.setup,seq("R U' R'"))
  assert.deepEqual(p,apply(solved,seq("R U'")))
  check(p,{RD:'RF',RF:'BU',RDF:'BRU'})
  check(turn(p,'U'),{RD:'RF',RF:'RU',RDF:'RFU'})
  check(turn(p,'F'),{RD:'DF',LF:'UF'})
  const lost=grade(u,"R F R'")
  assert.equal(lost.ok,false)
  assert.match(lost.message,/右底棱还没回来.*左前棱/)
  assert.deepEqual(p,run(u,'R'))
  for(const [middle,dirs] of [["U'",'LU'],['U2','FU']]) {
    const text=`R ${middle} R'`
    check(run(u,text),{RD:'RD',RF:dirs})
    const result=grade(u,text)
    assert.equal(result.ok,false)
    assert.match(result.message,/右底棱已归位.*右前棱.*右前下角/)
  }
  assert.ok(grade(u,"R U R'",true).ok)
  assert.ok(grade(u,"R U' U2 R' M",true).ok)
})

test('B5 与换距离题：后右暂存、保住旧棱却丢左桥、半转一次送到',()=>{
  const u=byId('reverse'),blind=byId('right-practice')
  check(run(u,"R'"),{RD:'RB',RB:'FU',RDB:'FRU'})
  check(run(u,"R' F R"),{RD:'RD',LF:'UF'})
  assert.match(grade(u,"R' F R").message,/已归位.*左桥未完成/)
  assert.equal(grade(u,"R' B R").ok,false)
  assert.equal(grade(u,"R' U R").ok,false)
  assert.ok(grade(u,"R' U' R",true).ok)
  check(run(blind,'R'),{RD:'RF',RF:'LU',RDF:'LBU'})
  assert.equal(grade(blind,"R U R'").ok,false)
  assert.ok(grade(blind,"R U2 R'",true).ok)
  const mix=byId('right-mix')
  check(startOf(mix),{RD:'RU',RB:'RD'})
  check(run(mix,"R2 U R' U' R"),{RD:'RD',RB:'RB',RDB:'RDB',RF:'BU'})
  assert.ok(grade(mix,"R2 U R' U' R2 U R'",true).ok)
})

test('B6：不换题重判三手与五手，严格模式报告最早的手数和受影响块',()=>{
  const u=byId('protect'),alt=byId('protect-alt')
  assert.deepEqual(u.setup,seq("B U B'"))
  assert.deepEqual(u.setup,alt.setup)
  assert.deepEqual(u.camera,alt.camera)
  const three=seq("B U' B'"),five=seq("U' M R' U' R")
  assert.deepEqual(routeOf(u),three)
  assert.deepEqual(routeOf(alt),five)
  const start=startOf(u),short=timeline(start,three),long=timeline(start,five)
  check(short[1],{LB:'DB',LDB:'DRB'})
  assert.deepEqual(short.map(leftDone),[true,false,false,true])
  assert.ok(long.every(leftDone))
  check(long[2],{RB:'FU',RDB:'URB'})
  check(long[3],{RD:'RB',RB:'FU',RDB:'FRU'})
  for(const lesson of [u,alt]) {
    const end=short.at(-1)
    assert.ok(lesson.assess(end,three,false).ok)
    const strict=lesson.assess(end,three,true)
    assert.equal(strict.ok,false)
    assert.match(strict.message,/第 1 手 B.*左后棱.*白绿.*左后下角.*终点双桥完整/)
    for(const rule of [true,false])assert.ok(lesson.assess(long.at(-1),five,rule).ok)
  }
  assert.equal(grade(u,"B U B'").ok,false)
  const delayed="U U' F F' B U' B'"
  assert.ok(grade(u,delayed).ok)
  assert.match(grade(u,delayed,true).message,/第 3 手 F.*左前棱/)
})

test('P9：直接 S 能配对却破坏左桥；换工作位置后 14 手全程保护',()=>{
  const u=byId('workspace'),start=startOf(u)
  check(start,{U:'D',F:'B',RD:'UL',RDF:'RUB',RF:'BR'})
  check(turn(start,'S'),{RD:'RU',RDF:'RUB',LD:'UL',L:'U'})
  assert.match(grade(u,'S',true).message,/第 1 手 S.*左底棱.*左中心/)
  const route=routeOf(u),frames=timeline(start,route)
  assert.equal(route.length,14)
  assert.ok(frames.every(leftDone))
  check(frames[2],{RD:'BU',RDF:'BUL'})
  check(frames[3],{RD:'LU',RDF:'LUF'})
  check(frames[6],{RD:'RB',RDF:'RBD'})
  check(frames[9],{RD:'RD',RDF:'RDF',RF:'UL',RB:'RB'})
  assert.equal(complete(frames[9],'RF'),false)
  check(frames[13],{RD:'RF',RF:'RU',RDF:'RFU'})
  assert.ok(bothDone(frames[14]))
})
