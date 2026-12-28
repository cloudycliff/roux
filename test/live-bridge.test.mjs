import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,complete,find,solved,standard,schemes,faces} from '../app/cube.ts'
import {observation,optionsFor} from '../app/bridgeLookup.ts'
import {example,locationMoves,plan,targets} from '../app/prototype/bridgePlan.ts'
import {flip,snapshot,reconstruct} from '../app/prototype/vision.ts'
import {fromEnd,left} from '../app/beginner.ts'
import {scramble} from '../app/catalog.ts'
import {seq} from '../app/course.ts'

function anchor(c){
  if(complete(c,'LD'))return c
  const key=observation(find(c,'LD')).split(':')[0]
  c=apply(c,seq(locationMoves[key]))
  const pos=observation(find(c,'LD'))
  assert.ok(['UF:F','UF:U'].includes(pos))
  if(pos==='UF:U')c=apply(c,seq("M' U2"))
  c=apply(c,seq('U L2'))
  assert.ok(complete(c,'LD'))
  return c
}

test('实物课：点选底棱 24 种状态都能归位',()=>{
  for(const groups of optionsFor('ld').values())anchor(apply(solved,fromEnd(groups.flat())))
})
for(const side of ['lf','lb'])test('实物课：'+side+' 所有角棱位置、错配与保护',()=>{
  let retries=0
  assert.equal(example(side,['LD:L']),undefined)
  assert.equal(optionsFor(side).size,side==='lf'?528:420)
  for(const key of optionsFor(side).keys()){
    const inputs=key.split('/')
    const start=example(side,inputs)
    assert.equal(observation(find(example(side,[inputs[0]]),targets(side)[0])),inputs[0])
    assert.deepEqual(targets(side).map(id=>observation(find(start,id))),inputs)
    const steps=plan(side,start)
    let c=start
    for(const beat of steps){
      if(beat.question==='cross')retries++
      assert.strictEqual(c,beat.cube)
      c=beat.end
      for(const id of side==='lf'?['LD']:['LD','LF','LDF'])assert.ok(complete(c,id))
    }
    assert.equal(steps.at(-1).phase,4)
    assert.ok(targets(side).every(id=>complete(c,id)))
  }
  assert.equal(retries,side==='lf'?264:210)
  assert.equal(plan(side,solved).length,1)
})
test('双角识别 → 底棱 → 左前 → 左后：同一颗魔方连续走到底',()=>{
  for(let seed=0;seed<120;seed++){
    const c=apply(solved,scramble(seed+1))
    const s=schemes[seed%24]
    const t=[s.U,s.F,s.R].map(col=>faces.find(f=>standard[f]===col))
    const imported=reconstruct([snapshot(c,t),snapshot(c,flip(t))])
    assert.deepEqual(c,imported)
    const after=plan('lf',anchor(imported)).at(-1).end
    const end=plan('lb',after).at(-1).end
    assert.ok(left.every(id=>complete(end,id)))
  }
})
