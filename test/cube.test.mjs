import assert from 'node:assert/strict'
import test from 'node:test'
import {
  apply, at, blockDone, cross, direction, dot, faces, find, layerNames, normals,
  paired, schemeFor, schemes, solved, standard, timeline, turn,
} from '../app/cube.ts'
import { alpha, beta, initial, lessons, movesFor, success } from '../app/lesson.ts'

const moves=layerNames.flatMap(layer=>['',"'",'2'].map(s=>layer+s))
const scenes=lessons(standard)
const a=apply(solved,alpha),b=apply(solved,beta)

test('24 种持方只旋转、不镜像，同色或对色不能相邻',()=>{
  assert.equal(schemes.length,24)
  assert.equal(new Set(schemes.map(s=>s.D+s.L)).size,24)
  assert.deepEqual(schemeFor('红','白'),standard)
  assert.equal(schemeFor('白','黄'),standard)
  const axis=color=>normals[faces.find(f=>standard[f]===color)]
  for(const s of schemes) {
    assert.equal(dot(cross(axis(s.L),axis(s.D)),axis(s.F)),1)
    for(const [i,j] of ['LR','UD','FB'])assert.equal(dot(axis(s[i]),axis(s[j])),-1)
    assert.equal(new Set(Object.values(s)).size,6)
    const localized=lessons(s)
    assert.ok(localized[0].intro.includes(s.L+s.D+s.F))
    assert.ok(localized[5].title.includes(s.L+'贴'))
    assert.deepEqual(localized.map(movesFor),scenes.map(movesFor))
  }
})

test('27 种外层、中层转动可逆，54 枚贴纸各占一个合法位置',()=>{
  for(const m of moves) {
    const c=turn(a,m)
    const inverse=m.length===1?m+"'":m.endsWith('2')?m:m[0]
    assert.deepEqual(turn(c,inverse),a)
    assert.deepEqual(apply(a,[m,m,m,m]),a)
    assert.equal(new Set(c.map(q=>q.p.join())).size,27)
    const tiles=c.flatMap(q=>Object.values(q.stickers).map(n=>{
      assert.equal(dot(n,q.p),1)
      return `${q.p}:${n}`
    }))
    assert.equal(new Set(tiles).size,54)
  }
})

test('时间轴完整停帧保留刚转完的一手，半帧不修改原局面',()=>{
  const ms=movesFor(scenes[0]),frames=timeline(a,ms)
  assert.deepEqual(at(frames,ms,.5),{cube:a,move:"M'",progress:.5,index:0})
  assert.equal(at(frames,ms,1).index,0)
  assert.equal(at(frames,ms,1).progress,1)
  assert.equal(at(frames,ms,1.01).move,'F2')
  assert.equal(at(frames,ms,3).progress,1)
  assert.deepEqual(a,initial(scenes[0]))
  assert.deepEqual(frames.map(blockDone),[false,false,false,true])
  assert.deepEqual(frames.map(c=>paired(c,'LD')),[false,true,true,true])
})

test('甲、乙同格不同向，只接受两种共享色都一致；两条修正路径都能配好',()=>{
  const [x,y]=[a,b].map(c=>turn(c,"M'"))
  assert.deepEqual(find(a,'LD').p,[0,-1,1])
  assert.deepEqual(find(b,'LD').p,[0,-1,1])
  assert.deepEqual(find(x,'LD').p,[0,1,1])
  assert.deepEqual(find(x,'LD').p,find(y,'LD').p)
  assert.deepEqual([a,b,x,y].map(c=>direction(c,'LD','L')),['底','前','前','上'])
  assert.deepEqual([x,y].map(c=>paired(c,'LD')),[true,false])
  assert.equal(paired(apply(b,movesFor(scenes[7])),'LD'),true)
  assert.equal(paired(apply(y,['M2','B2','M']),'LD'),true)
  assert.equal(paired(turn(a,'L'),'LD'),true)
  assert.equal(blockDone(apply(a,['L','F2',"D'"])),false)
})

test('拆解例题及四道迁移题：穷举一步、检查平行条件和双解',()=>{
  for(const l of scenes.slice(0,5))assert.ok(success(l,apply(initial(l),movesFor(l))))
  const quiz=scenes.filter(l=>l.chapter===4)
  assert.equal(quiz.length,4)
  for(const l of quiz) {
    const c=initial(l)
    const parallel=dot(find(c,'LDF').stickers.D,find(c,'LF').p)===0
    const answer=success(l,c)?0:moves.some(m=>success(l,turn(c,m)))?1:parallel?2:3
    assert.equal(answer,l.question.answer,l.name)
    assert.equal(success(l,apply(c,movesFor(l))),answer<2)
    if(l.other) {
      const other=apply(c,l.other.map(s=>s.move))
      assert.ok(success(l,other))
      assert.deepEqual(find(other,'LF'),find(c,'LF'))
      assert.deepEqual(find(apply(c,movesFor(l)),'LDF'),find(c,'LDF'))
    }
  }
})
