import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, complete, find, schemes, solved, standard } from '../app/cube.ts'
import { seq } from '../app/course.ts'
import { eoDone, lrDone, axisCard } from '../app/lse.ts'
import {
  eoChange, example, experimentIds, facing, isExample, limit, observe, parseProgram, pieceName,
  question, restore, run, sample, selectionCorrect, sharedClock, slot,
} from '../app/labModel.ts'

test('parse all three fields atomically, accepting typographic primes and empty routes',()=>{
  const text={setup:'  U\nM2 r’  z′',A:'',B:"E S' B L F D2"}
  assert.deepEqual(parseProgram(text).program,{setup:['U','M2',"r'","z'"],A:[],B:seq(text.B)})
  assert.deepEqual(parseProgram({setup:'',A:'',B:'  '}).program,example('free'))
  for(const bad of ['U3','u','m','U2x','M2′',"U''",'x','Rw','R,U','(U)','/','？']) {
    const result=parseProgram({...text,B:'R '+bad})
    assert.equal(result.program,undefined)
    assert.match(result.error,/路线 B 第 2 手/)
  }
  assert.match(parseProgram({...text,setup:'U '.repeat(limit+1)}).error,/起点打乱/)
  assert.equal(parseProgram({...text,A:'M '.repeat(limit)}).program.A.length,limit)
})

test('shared clock holds a short or empty lane through forward and reverse scrubbing',()=>{
  const program={setup:['M'],A:['R2'],B:['U','M2','D']}
  const frames=run(program)
  assert.equal(frames.A[0],frames.B[0])
  assert.deepEqual(frames.start,apply(solved,program.setup))
  assert.deepEqual(sharedClock(program),['R2','M2','D'])
  assert.equal(sharedClock(program,'B'),program.B)
  for(const t of [0,.2,.9,1,1.01,2,2.3,3,10,2.8,1.5,1,.2,0]) {
    for(const key of ['A','B']) {
      const m=program[key],scene=sample(frames[key],m,t)
      const time=Math.min(t,m.length)
      assert.equal(scene.step,Math.floor(time))
      assert.deepEqual(scene.cube,apply(frames.start,m.slice(0,scene.step)))
      assert.equal(scene.progress,time-Math.floor(time))
      assert.equal(scene.move,scene.progress?m[scene.step]:undefined)
    }
  }
  assert.deepEqual(sample([solved],[],.4),{cube:solved,progress:0,step:0,move:undefined})
  assert.deepEqual(sharedClock(example('free')),[])
})

test('pairing precedes insertion; the control route misses the shared edge',()=>{
  const {A,B}=run(example('pair'))
  assert.equal(observe(A,0).pair,false)
  assert.equal(observe(A,1).pair,true)
  assert.equal(observe(A,1).block,false)
  assert.equal(slot(A[1],'LD'),'UF')
  assert.equal(slot(B[1],'LD'),'DB')
  assert.equal(observe(A,3).block,true)
  assert.equal(observe(B,3).pair,false)
  assert.equal(observe(A,3).firstBreak,undefined)
})

test('returning a borrowed edge and protecting FB throughout are independent checks',()=>{
  const loan=run(example('borrow'))
  for(const lane of [loan.A,loan.B]){
    assert.equal(slot(lane[1],'RD'),'RF')
    assert.equal(slot(lane[2],'RD'),'RF')
    assert.equal(observe(lane,3).base,true)
    assert.equal(observe(lane,3).firstBreak,-1)
  }
  assert.equal(observe(loan.A,3).front,true)
  assert.equal(observe(loan.B,3).front,false)
  const {A,B}=run(example('protect'))
  assert.equal(observe(A,0).firstBreak,-1)
  assert.equal(observe(A,1).left,false)
  assert.equal(observe(A,3).firstBreak,1)
  assert.equal(observe(A,3).both,true)
  assert.equal(observe(B,5).both,true)
  assert.equal(observe(B,5).firstBreak,-1)
})

test('EO is gated by bridges, relative corners and axis; a common U offset is legal',()=>{
  const {A,B}=run(example('cmll'))
  assert.equal(observe(A,1).top,undefined)
  assert.equal(observe(A,1).eo,undefined)
  assert.equal(observe(A,6).top.up,4)
  assert.equal(observe(B,7).top.up,1)
  assert.equal(observe(B,7).eo,undefined)
  const axis=observe([apply(solved,seq(axisCard.join(' ')))],0)
  assert.equal(axis.eo.axis,false)
  assert.deepEqual(axis.bad,[])
  assert.equal(axis.lr,undefined)
  const offset=observe([apply(solved,['U'])],0)
  assert.equal(offset.top.pairs,4)
  assert.equal(offset.top.aligned,false)
  assert.equal(offset.lr,false)
  const {A:a,B:b}=run(example('eo'))
  assert.equal(observe(a,1).eo.middle.length,4)
  assert.equal(observe(b,1).eo.middle.length,2)
  assert.equal(observe(a,2).bad.length,0)
  assert.equal(observe(b,2).bad.length,4)
})

test('EO changes distinguish moving bad edges from replacing two bad edges with two others',()=>{
  const {A,B}=run(example('eo'))
  const change=(route,i)=>eoChange(observe(route,i-1).bad,observe(route,i).bad)
  assert.deepEqual(change(A,1),{fixed:0,flipped:0})
  assert.deepEqual(change(A,2),{fixed:4,flipped:0})
  assert.deepEqual(change(B,2),{fixed:2,flipped:2})
  assert.equal(eoChange(undefined,[]),undefined)
})

test('sticker answers follow IDs rather than current slots and are independent of colour choice',()=>{
  const {start,A}=run(example('eo'))
  for(const s of schemes) {
    const {answer,hint}=question('eo',start,s)
    assert.equal(answer.length,4)
    assert.ok(hint.includes(s.U)&&hint.includes(s.D))
    assert.ok(answer.every(id=>(find(start,id).stickers.U??find(start,id).stickers.D)[1]===0))
    assert.ok(answer.some(id=>slot(start,id)!==id))
    assert.ok(selectionCorrect(answer,answer.slice().reverse()))
    assert.ok(!selectionCorrect(answer,answer.slice(1)))
    assert.ok(!selectionCorrect(answer,[...answer,'R']))
    assert.ok(selectionCorrect(question('eo',A[2],s).answer,[]))
    assert.equal(pieceName('LDF',s),s.L+s.D+s.F+'角')
    assert.equal(facing(solved,'LD',s),s.L+'朝左、'+s.D+'朝底')
  }
  const lr=run(example('lr'))
  assert.equal(slot(lr.start,'LU'),'DF')
  assert.equal(slot(lr.B[3],'LU'),'UR')
  assert.equal(observe(lr.B,3).lr,false)
  assert.ok(complete(lr.A[3],'LU')&&complete(lr.A[3],'RU'))
})

test('experiment readouts agree with lesson checks at every stop, including off-group moves',()=>{
  for(const id of experimentIds) {
    const program=example(id)
    assert.ok(isExample(id,program))
    const {A,B,start}=run(program)
    const answer=question(id,start,standard).answer
    assert.ok(answer.every(k=>find(solved,k)))
    for(const c of [...A,...B,...seq("M E S U D L R F B r z").map(m=>apply(start,[m]))]){
      const {eo,lr}=observe([c],0)
      assert.equal(!!eo&&eo.axis&&!eo.bad.length,eoDone(c))
      assert.equal(!!lr,lrDone(c))
    }
    program.A.push('F')
    assert.equal(isExample(id,program),false)
  }
})

test('storage rejects malformed turns, invalid tracked pieces and unreachable steps',()=>{
  const empty=restore('protect')
  const saved={...empty,asking:false,step:4,tracked:['LD','LDF','U']}
  assert.deepEqual(restore('protect',JSON.parse(JSON.stringify(saved))),saved)
  for(const patch of [{version:2},{view:'A'},{view:'other'},{step:1.25},{step:6},{step:-1},
    {asking:'false'},{tracked:['UD']},{selected:['LU','LU']},{program:null},{program:{...saved.program,A:['U3']}}])
    assert.deepEqual(restore('protect',{...saved,...patch}),empty)
})
