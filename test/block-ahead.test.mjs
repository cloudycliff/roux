import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assessRoute, blockTasks, nextLook, pairedWith, parseRoute, restoreBlock, shortcut, topPattern,
} from '../app/blockAheadModel.ts'
import { bothDone, bridges, leftDone } from '../app/bridges.ts'
import { routeOf, seq } from '../app/course.ts'
import { apply, blockDone, complete, schemes, solved, standard, turn } from '../app/cube.ts'
import { identifyCmll } from '../app/fullCmll.ts'
import { slot } from '../app/labModel.ts'

const tasks=blockTasks(standard)
const get=id=>tasks.find(t=>t.id===id)

test('every physical setup and segment runs in the same holding frame, across all 24 colour choices',()=>{
  assert.equal(tasks.length,9)
  assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length)
  for(const scheme of schemes) {
    for(const t of blockTasks(scheme)) {
      assert.deepEqual(t.setup,get(t.id).setup)
      assert.deepEqual(t.frames[0],apply(solved,t.setup))
      assert.equal(assessRoute(t,t.moves).finished,true,t.id)
      assert.deepEqual(t.questions.map(q=>q.answer),get(t.id).questions.map(q=>q.answer))
      let previous=0
      for(const q of t.questions) {
        assert.ok(q.to>q.from&&q.to<=t.moves.length)
        assert.ok(previous===q.from||previous===q.to)
        previous=q.to
        assert.ok(q.options.includes(q.answer))
        if(q.locate)assert.equal(slot(t.frames[q.to],q.locate),q.answer)
      }
      assert.equal(previous,t.moves.length)
      assert.match(nextLook(t.frames.at(-1),scheme),new RegExp(`[${scheme.U}${scheme.L}${scheme.R}]`))
    }
  }
})

test('example C: a solid three-piece unit is not necessarily a complete five-piece block',()=>{
  const small=get('three'),full=get('five')
  const original=bridges(standard).find(u=>u.id==='left-mix')
  assert.deepEqual(full.moves,routeOf(original))
  assert.deepEqual(small.setup,full.setup)
  assert.deepEqual(full.setup,original.setup)
  assert.ok(blockDone(small.frames.at(-1)))
  assert.ok(!leftDone(small.frames.at(-1)))
  assert.deepEqual(assessRoute(full,small.moves).missing,['LDB'])
  assert.deepEqual(assessRoute(small,small.example).missing,['LF'])
  assert.ok(assessRoute(small,full.moves).finished)
  assert.deepEqual(get('rear').frames[0],full.frames[6])
})

test('FB → SB: two final turns, three distinct edge landings; track a pair before forcing the base',()=>{
  for(const [id,expected] of [['rear','DB'],['pair','DR'],['split','RF']]) {
    const t=get(id)
    assert.equal(leftDone(t.frames[0]),false)
    assert.equal(leftDone(t.frames[1]),false)
    assert.equal(leftDone(t.frames[2]),true)
    assert.equal(t.questions[0].answer,expected)
    assert.equal(pairedWith(t.frames[2],'RF','RDF'),id!=='rear')
    assert.equal(t.questions[1].answer,id==='rear'?'顶层没有现成对':'右前棱和右前下角')
  }
  const trap=get('split')
  const early=assessRoute(trap,trap.example)
  assert.ok(complete(early.last,'RD'))
  assert.ok(!pairedWith(early.last,'RF','RDF'))
  assert.equal(early.finished,false)
  assert.ok(bothDone(trap.frames.at(-1)))
  assert.ok(bothDone(assessRoute(get('pair'),get('pair').example).last))
})

test('SB → CMLL: choose an insertion before predicting orientation; no read while a bridge is open',()=>{
  for(const [id,up,family] of [['borrow',2,'U'],['transfer',1,'S']]) {
    const t=get(id)
    assert.ok(t.frames.every(leftDone))
    const last=t.frames.at(-1)
    assert.equal(topPattern(t.frames.at(-2)),undefined)
    assert.equal(topPattern(last).up,up)
    assert.equal(t.questions.at(-2).answer,String(up))
    assert.equal(t.questions.at(-1).answer,family)
    assert.equal(identifyCmll(last).id.split('-')[0],family.toLowerCase())
    for(const u of ['U','U2',"U'",'M'])assert.equal(topPattern(turn(last,u)).family,family)
    assert.equal(assessRoute(t,t.example).finished,false)
  }
  for(const t of tasks)for(const q of t.questions.filter(x=>x.chooseMoves)) {
    assert.deepEqual(q.options.filter(s=>bothDone(apply(t.frames[q.from],seq(s)))),[q.answer])
    assert.equal(q.answer,t.moves.slice(q.from,q.to).join(' '))
  }
  const t=get('borrow'),bad=assessRoute(t,t.example)
  assert.ok(pairedWith(bad.last,'RD','RDF'))
  assert.ok(!leftDone(bad.last))
  assert.equal(bad.firstBreak,1)
})

test('same puzzle accepts several routes, distinguishes an early break from a wrong ending',()=>{
  const t=get('protect')
  const borrowed=assessRoute(t,t.example)
  assert.equal(borrowed.finished,true)
  assert.equal(borrowed.protected,false)
  assert.equal(borrowed.firstBreak,1)
  assert.deepEqual(borrowed.displaced,['LB','LDB'])
  for(const moves of [t.moves,[...t.moves,'U'],seq("z R' z' M R' U' R z")]) {
    const r=assessRoute(t,moves)
    assert.ok(r.protected&&r.finished)
    assert.equal(r.firstBreak,undefined)
  }
  const wrong=assessRoute(t,seq("B U B'"))
  assert.ok(leftDone(wrong.last)&&!wrong.finished)
  assert.equal(assessRoute(t,[]).finished,false)
  assert.equal(assessRoute(get('five'),[]).protected,undefined)
})

test('only recorded turns count; wide and half turns count once, z is a separate grip change',()=>{
  const t=get('protect')
  const result=assessRoute(t,[...t.moves,'r2','r2','z2'])
  assert.equal(result.turns,7)
  assert.equal(result.rotations,1)
  assert.ok(result.finished&&result.protected)
  assert.deepEqual(parseRoute('R  U′\nR’').moves,seq("R U' R'"))
  assert.match(parseRoute('R X').error,/第 2 手/)
  assert.match(parseRoute('R '.repeat(257)).error,/256/)
})

test('local reductions preserve the whole cube; the shorter path may have different protection',()=>{
  const t=get('merge')
  assert.deepEqual(shortcut(t.example),{at:5,old:'R R',replace:'R2',moves:t.moves})
  assert.ok(assessRoute(t,t.example).protected)
  assert.ok(assessRoute(t,t.moves).protected)
  for(const text of ["U U'","R2 R2","M M2","B' B'","r r2","z z2",t.example.join(' ')]) {
    const moves=seq(text)
    assert.deepEqual(apply(solved,moves),apply(solved,shortcut(moves).moves))
  }
  assert.equal(shortcut(seq("R U R'")),undefined)
  const detour=['F',"F'",...t.moves]
  assert.equal(assessRoute(t,detour).protected,false)
  assert.equal(assessRoute(t,shortcut(detour).moves).protected,true)
})

test('restore keeps wrong prediction, route change and successful execution independent',()=>{
  const task=get('three')
  const empty=restoreBlock(task)
  const saved={...empty,mode:'compare',plan:'已计划三块',answers:['UL','',''],change:'中途改线',
    reason:'看到新搭档',physical:'实物已完成',draft:'R ?',submitted:task.moves.join(' '),step:3,lane:'mine',personal:true}
  assert.notEqual(saved.answers[0],task.questions[0].answer)
  assert.deepEqual(restoreBlock(task,saved),saved)
  assert.ok(assessRoute(task,parseRoute(saved.submitted).moves).finished)
  for(const invalid of [{index:99},{step:-1},{setupStep:999},{answers:['?','','']},{submitted:'not moves'},{lane:'__proto__'},{strict:'false'}])
    assert.deepEqual(restoreBlock(task,{...saved,...invalid}),empty)
})
