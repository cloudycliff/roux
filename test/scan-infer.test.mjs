import assert from 'node:assert/strict'
import test from 'node:test'
import {apply,solved,colors,orientations,standard,faces} from '../app/cube.ts'
import {scramble} from '../app/catalog.ts'
import {snapshot,flip,reviewPair,CheckSticker,classify} from '../app/prototype/vision.ts'

function pair(cube,view=['U','F','R']){
  return [view,flip(view)].map(t=>snapshot(cube,t).map(color=>({
    color,rgb:colors[color].slice(1).match(/../g).map(s=>parseInt(s,16)),weak:false
  })))
}
function obscure(v,rgb=[10,10,10]){
  Object.assign(v,{rgb,weak:true,color:classify(rgb)})
}

test('双角推断：24 种拿法，把四个橙角读成红色后仍可用结构恢复，原采样不变',()=>{
  orientations().forEach((s,i)=>{
    const c=apply(solved,scramble(i+1))
    const shots=pair(c,[s.U,s.F,s.R].map(col=>faces.find(f=>standard[f]===col)))
    for(const shot of shots)shot.forEach((v,k)=>{
      if(v.color==='橙'&&[0,2,6,8].includes(k%9))obscure(v,[255,60,0])
    })
    const before=structuredClone(shots)
    const r=reviewPair(shots)
    assert.deepEqual(r.cube,c)
    assert.equal(r.changes.length,4)
    assert.deepEqual(shots,before)
  })
})

test('双角推断：缺一枚完整角和一枚完整棱，用剩余块及朝向推断，包括跨照片的块',()=>{
  for(let i=1;i<=24;i++){
    const c=apply(solved,scramble(i)),shots=pair(c)
    for(const k of [0,9,18,1,10])obscure(shots[0][k])
    assert.deepEqual(reviewPair(shots).cube,c)
    const cross=pair(c)
    for(const k of [8,7])obscure(cross[0][k])
    assert.deepEqual(reviewPair(cross).cube,c)
  }
})

test('双角推断：两棱同时看不清，奇偶性排除交换，仍可同时翻转。只问分歧格，回答后可继续',()=>{
  const c=apply(solved,scramble(9))
  for(const j of [0,1]){
    const shots=pair(c),before=structuredClone(shots)
    for(const k of [1,10,3,19])obscure(shots[j][k])
    assert.throws(()=>reviewPair(shots),e=>{
      assert.ok(e instanceof CheckSticker)
      assert.equal(e.j,j)
      assert.ok([1,10,3,19].includes(e.i))
      Object.assign(shots[j][e.i],{color:before[j][e.i].color,locked:true,weak:false})
      return true
    })
    assert.deepEqual(reviewPair(shots).cube,c)
  }
})

test('双角推断：原配色即使合法，低可信的两种朝向也须核对。过暗、错误中心和手动锁定不可强改',()=>{
  const shots=pair(solved)
  for(const k of [1,10,3,19])Object.assign(shots[0][k],{rgb:[0,0,0],weak:true})
  assert.throws(()=>reviewPair(shots),CheckSticker)
  for(const v of shots[1])obscure(v)
  assert.throws(()=>reviewPair(shots),/中心色重复/)
  const dark=pair(solved)
  dark[0].forEach((v,i)=>{if(i%9!==4)obscure(v)})
  assert.throws(()=>reviewPair(dark),/过暗/)
  const locked=pair(solved)
  Object.assign(locked[0][1],{color:locked[0][10].color,locked:true})
  assert.throws(()=>reviewPair(locked),/重复颜色/)
})
