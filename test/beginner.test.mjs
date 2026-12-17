import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, complete, paired, schemes, solved, standard } from '../app/cube.ts'
import { beginnerCourse, left, right, corners, solveSteps } from '../app/beginner.ts'
import { chapters, lessonNames, pathway } from '../app/learning.ts'
import { eoDone, lrDone, epDone } from '../app/lse.ts'

test('新手主线目录唯一，准备课可直接拿乱方跟转，左桥每一拍都对得上',()=>{
  assert.deepEqual(pathway,Object.keys(lessonNames))
  assert.equal(chapters.length,8)
  for(const s of schemes){
    const {get}=beginnerCourse(s)
    const mixed=apply(solved,['U','F','L2','B'])
    assert.deepEqual(apply(mixed,get('turn').moves),mixed)
    assert.ok(get('hold').goal.includes(s.D+'中心'))
    const start=apply(solved,get('ld').setup)
    assert.ok(!complete(start,'LD'))
    const anchor=apply(start,get('ld').moves)
    assert.ok(complete(anchor,'LD')&&!paired(anchor,'LF'))
    const together=apply(anchor,get('lf').moves)
    assert.ok(paired(together,'LF')&&!complete(together,'LF'))
    const front=apply(together,get('insert').moves)
    assert.ok(left.slice(0,4).every(id=>complete(front,id)))
    assert.ok(left.every(id=>complete(apply(front,get('lb').moves),id)))
  }
})

test('同一颗魔方：总览、分课、完整跟练连续且逐段达到目标',()=>{
  const {get,overview}=beginnerCourse(standard)
  const follow=get('follow')
  assert.deepEqual(overview.flatMap(b=>b.moves),follow.moves)
  assert.deepEqual(get('map').setup,follow.setup)
  let cube=apply(solved,follow.setup)
  for(const [i,id] of solveSteps.entries()){
    const unit=get(id)
    assert.deepEqual(cube,apply(solved,unit.setup),id)
    assert.deepEqual(follow.beats[i].moves,unit.moves)
    if(['rd','rf','rb'].includes(id)){
      for(const m of unit.moves){
        cube=apply(cube,[m])
        assert.ok(left.every(piece=>complete(cube,piece)))
      }
    }else cube=apply(cube,unit.moves)
    if(id==='rb')assert.ok(right.every(piece=>complete(cube,piece)))
    if(id==='orient')assert.ok(corners.every(piece=>cube.find(p=>p.id===piece).stickers.U[1]===1))
    if(id==='permute')assert.ok(corners.every(piece=>complete(cube,piece)))
    if(id==='eo')assert.ok(eoDone(cube))
    if(id==='lr')assert.ok(lrDone(cube))
    if(id==='ep')assert.ok(epDone(cube))
  }
})
