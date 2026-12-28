import assert from 'node:assert/strict'
import test from 'node:test'
import {left,right} from '../app/beginner.ts'
import {apply,solved,turn,complete} from '../app/cube.ts'
import {optionsFor,bridgesByStep} from '../app/bridgeLookup.ts'
import {example} from '../app/prototype/bridgePlan.ts'
import {route} from '../app/prototype/flow.ts'
import {scramble} from '../app/catalog.ts'
import {plan,locationMoves,slot} from '../app/prototype/bridgePlan.ts'
import {find,faceOf} from '../app/cube.ts'
import {seq} from '../app/course.ts'
function anchor(c){
  if(complete(c,'LD'))return c
  c=apply(c,seq(locationMoves[slot(c,'LD')]))
  if(faceOf(find(c,'LD').stickers.L)==='U')c=apply(c,seq("M' U2"))
  return apply(c,seq('U L2'))
}

export function run(c,unit){
  const beats=route(unit,c)
  for(const b of beats){
    assert.deepEqual(c,b.cube)
    if(b.cues)assert.equal(b.cues.length,b.moves.length)
    for(const m of b.moves){
      c=turn(c,m)
      if(['rd','rf','rb'].includes(unit))assert.ok(left.every(id=>complete(c,id)))
    }
    assert.deepEqual(c,b.end)
  }
  assert.equal(beats.at(-1).phase,4)
  return c
}
for(const unit of ['rd','rf','rb'])test('实物右桥逐手保护左桥 '+unit,()=>{
  const options=optionsFor(unit)
  assert.equal(options.size,{rd:18,rf:288,rb:210}[unit])
  for(const k of options.keys()){
    const c=run(example(unit,k.split('/')),unit)
    assert.ok(bridgesByStep[unit].every(id=>complete(c,id)),k)
  }
})
export function bridges(seed){
  let c=anchor(apply(solved,scramble(seed)))
  for(const unit of ['lf','lb'])c=plan(unit,c).at(-1).end
  for(const unit of ['rd','rf','rb'])c=run(c,unit)
  assert.ok([...left,...right].every(id=>complete(c,id)))
  return c
}
test('任意打乱连续完成双桥',()=>{for(let i=1;i<=60;i++)bridges(i)})
