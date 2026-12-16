import assert from 'node:assert/strict'
import test from 'node:test'
import { act } from 'react'
import { mountLesson } from './ui-harness.mjs'
import { blockTasks } from '../app/blockAheadModel.ts'
import { standard } from '../app/cube.ts'

test('搭桥预判：计划、遮题、逐段选择与实物进度分开',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#advanced/blocks')
  const q=blockTasks(standard)[0].questions[0]
  click('[aria-label="计划覆盖到哪里？"] button:nth-child(3)')
  click('.ba-board .stage-top button')
  assert.equal($('.ba-board,.ba-study'),null)
  click('.ba-hidden button')
  click('.ba-modes button:nth-child(2)')
  assert.equal($('.ba-board .transport'),null)
  click(`.ba-slots button:nth-child(${q.options.indexOf(q.answer)+1})`)
  click('.ba-study .primary')
  assert.match($('.ba-study').textContent,/预判一致/)
  assert.ok($('.ba-board .transport'))
  click('.ba-title .secondary')
  click('.physical [aria-label="下一手"]');tick(60)
  go('#home');go('#advanced/blocks')
  assert.equal($('.physical').dataset.time,'1')
  click('.physical [aria-label="返回课程"]')
  assert.match($('.ba-notes').textContent,/已计划三块/)
})

test('搭桥预判：从网页尝试带入个人对照，终态正确不等于全程保护',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#advanced/blocks')
  click('.ba-picker div:first-child button:last-child')
  click('.take-over')
  for(const key of ['B','U','B']){
    act(()=>window.dispatchEvent(new window.KeyboardEvent('keydown',{key,shiftKey:!!$('.checkpoint .history span').title})))
    tick(20)
  }
  assert.equal($('.checkpoint .history span').title,"B U' B'")
  click('.checkpoint .panel .secondary')
  assert.equal($('.ba-study textarea').value,"B U' B'")
  assert.match($('.ba-route').textContent,/我的路线.*符合本题条件/)
  click('.ba-check input')
  assert.match($('.ba-route').textContent,/尚未满足条件.*第 1 个动作/)
  click('.ba-lab')
  assert.equal($('#lab-A').value,"U' M R' U' R")
  assert.equal($('#lab-B').value,"B U' B'")
  click('.lab-track > button:last-child')
  assert.equal($('[data-lane=B]').dataset.step,'3')
  assert.equal(localStorage.getItem('roux.lab.free'),null)
  click('.lab-menu .secondary')
  assert.equal($('.ba-check input').checked,true)
  go('#home');go('#advanced/blocks')
  assert.equal($('.ba-check input').checked,true)
  assert.equal($('.ba-study textarea').value,"B U' B'")
  assert.equal(localStorage.getItem('roux.submissions'),null)
})
