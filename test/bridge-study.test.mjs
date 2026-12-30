import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,complete,find,schemes,standard} from '../app/cube.ts'
import {observation,bridgesByStep,optionsFor} from '../app/bridgeLookup.ts'
import {bridgeCube,bridgePath,choices,classifyBridge} from '../app/bridgeStudy.ts'
import {left} from '../app/beginner.ts'

for(const stage of ['ld','lf','lb','rd','rf','rb'])test('按图选块、构建标准形态再归位 '+stage,()=>{
  const ids=bridgesByStep[stage]
  const keys=new Set()
  for(const edge of choices(stage).keys()){
    if(ids.length===1)keys.add(edge)
    else for(const corner of choices(stage,edge).keys())keys.add(edge+'/'+corner)
  }
  assert.deepEqual(keys,new Set(optionsFor(stage).keys()))
  for(const key of keys){
    let cube=bridgeCube(stage,key)
    assert.equal(ids.map(id=>observation(find(cube,id))).join('/'),key)
    assert.ok(classifyBridge(stage,cube,standard))
    for(const b of bridgePath(stage,cube)){
      cube=apply(cube,b.moves)
      assert.deepEqual(cube,b.end)
      if(stage[0]==='r')assert.ok(left.every(id=>complete(cube,id)))
    }
    assert.ok(ids.every(id=>complete(cube,id)))
  }
  for(const s of schemes)for(const b of bridgePath(stage,bridgeCube(stage,[...keys].at(-1)),s)){
    assert.doesNotMatch(b.title+b.why+b.body,/undefined/)
  }
})
