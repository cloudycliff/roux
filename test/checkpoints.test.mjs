import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,faceOf,find,solved,standard,faces} from '../app/cube.ts'
import {beginnerCourse,solveSteps} from '../app/beginner.ts'
import {checkpoint,faceSlots} from '../app/checkpoints.ts'
import {mountLesson} from './ui-harness.mjs'

test('核对图中的每个格子都与入门课实际停点一致',()=>{
  const course=beginnerCourse(standard)
  for(const f of faces)assert.equal(new Set(faceSlots(f)).size,9)
  for(const id of solveSteps){
    const lesson=course.get(id)
    const end=apply(solved,[...lesson.setup,...lesson.moves])
    const {panels,next,miss}=checkpoint(id)
    assert.ok(next&&miss)
    for(const {face,cells} of panels){
      const pairs=[]
      for(const [i,role] of cells.entries()){
        if(role===null)continue
        const pos=find(solved,faceSlots(face)[i]).p
        const piece=end.find(q=>q.p.every((x,j)=>x===pos[j]))
        const color=Object.keys(piece.stickers).find(f=>faceOf(piece.stickers[f])===face)
        if(role==='either')assert.ok(['U','D'].includes(color))
        else if(role==='pair')pairs.push(color)
        else assert.equal(color,role,id+' '+face+i)
      }
      if(pairs.length)assert.equal(pairs[0],pairs[1])
    }
  }
  assert.equal(checkpoint('eo').panels.flatMap(p=>p.cells).filter(Boolean).length,7)
  assert.equal(checkpoint('ep').panels.flatMap(p=>p.cells).filter(Boolean).length,54)
})

test('章节切换时目标图同步变化，独立模式不直接给出解法',async t=>{
  const {$,go,click}=await mountLesson(t,'#learn/map')
  for(const [i,id] of ['lb','rb','permute','ep'].entries()){
    click('.beat-list button:nth-child('+(i+1)+')')
    assert.ok($('[data-check="'+id+'"]'))
  }
  go('#learn/solo')
  assert.ok($('[data-check="ld"]'))
  assert.ok(!$('.check-map details'))
})
