import assert from 'node:assert/strict'
import test from 'node:test'
import { act } from 'react'
import { mountLesson } from './ui-harness.mjs'
import { apply, schemes, solved, turn } from '../app/cube.ts'
import { eoDone, eoState, epDone, lrDone } from '../app/lse.ts'
import { bothDone } from '../app/bridges.ts'
import { slot, pieceName } from '../app/labModel.ts'
import { checkPrediction, lessonsAhead } from '../app/eoAheadModel.ts'

test('衔接：七组不同局面、两路终态、反例与变式。落点与翻好 EO 是不同判断',()=>{
  const states=new Set()
  for(const q of lessonsAhead){
    const c=apply(solved,q.setup)
    states.add(JSON.stringify(c))
    const stop=apply(c,q.lead)
    assert.equal(eoState(stop).middle.length,4)
    for(const s of schemes){
      assert.equal(pieceName('RU',s),s.R+s.U+'棱')
      assert.equal(pieceName('LU',s),s.L+s.U+'棱')
    }
    const answers=[]
    for(const l of q.lanes){
      const end=turn(stop,l.direction)
      assert.ok(eoDone(end))
      assert.equal(slot(end,'RU'),l.right)
      assert.equal(slot(end,'LU'),l.left)
      answers.push(...q.targets.map(id=>slot(end,id)))
      assert.equal(l.correct,l.right[0]===(q.goal==='top'?'U':'D'))
      assert.ok(epDone(l.finish.reduce((c,m)=>{
        const next=turn(c,m)
        assert.ok(bothDone(next))
        return next
      },end)))
    }
    assert.equal(q.lanes.filter(l=>l.correct).length,1)
    for(const l of q.lanes) {
      assert.equal(!checkPrediction(q,{landings:answers,direction:l.direction}),l.correct)
      assert.match(checkPrediction(q,{landings:[],direction:l.direction}),/落点/)
    }
  }
  assert.equal(states.size,7)
  assert.deepEqual(lessonsAhead.slice(0,2).map(q=>q.lanes.find(l=>l.correct).direction),["M'",'M'])
  const top=lessonsAhead.find(q=>q.goal==='top')
  for(const l of top.lanes)assert.equal(lrDone(turn(l.end,'U')),l.correct)
})

function select(el,value){
  act(()=>{el.value=value;el.dispatchEvent(new window.Event('change',{bubbles:true}))})
}
function pick(el){
  act(()=>{for(const type of ['pointerdown','pointerup'])
    el.dispatchEvent(new window.PointerEvent(type,{bubbles:true,button:0,pointerId:1}))})
}

test('衔接：从进阶入口点选、错误反馈、双路动画、接管、返回、换题不泄漏',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#home')
  click('.home-help [href="#advanced"]')
  click('.advanced-chapters a[href="#advanced/eo"]')
  assert.equal($('.ahead .transport,.ahead-route'),null)
  click('.ahead .views button:nth-child(3)')
  pick($('.ahead [data-piece="RU"]'))
  click('.ahead .panel .primary')
  const inputs=document.querySelectorAll('.ahead-inputs select')
  select(inputs[0],'DF');select(inputs[1],'DF')
  click('.ahead-inputs .secondary:last-child')
  click('.ahead .panel .primary')
  assert.match($('.ahead [role=status]').textContent,/落点/)
  select(inputs[0],'UB')
  click('.ahead .panel .primary');tick(60)
  assert.equal(document.querySelectorAll('.ahead .duo').length,2)
  assert.match($('.ahead .eyebrow').textContent,/纠正/)
  click('.ahead-route')
  click('.take-over')
  assert.ok($('.checkpoint'))
  click('[aria-label="关闭接管"]')
  click('[aria-label="播放"]');tick(500)
  assert.match($('.ahead .readout').textContent,/复原/)
  click('.ahead .related a')
  click('.return-bar')
  assert.ok($('.ahead-route'))
  click('.ahead .panel .primary')
  assert.equal($('.ahead-route'),null)
  click('.ahead .still button')
  click('.physical [aria-label="下一手"]');tick(60)
  go('#home');go('#advanced/eo')
  assert.equal($('.physical').dataset.time,'1')
  assert.equal(localStorage.getItem('roux.submissions'),null)
})
