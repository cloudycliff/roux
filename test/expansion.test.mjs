import assert from 'node:assert/strict'
import test from 'node:test'
import { act } from 'react'
import { mountLesson } from './ui-harness.mjs'
import { drill, drillKinds } from '../app/drills.ts'
import { standard, schemes } from '../app/cube.ts'
import { routeOf } from '../app/course.ts'
import { fullCases } from '../app/fullCmll.ts'
import { grade, nextDrill, parseDrill, positionKey, studyItems } from '../app/study.ts'

const read=k=>JSON.parse(localStorage.getItem('roux.'+k))
const play='[aria-label="播放"]'
function input(el,value) {
  act(()=>{
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value)
    el.dispatchEvent(new window.Event('input',{bubbles:true}))
    el.dispatchEvent(new window.Event('change',{bubbles:true}))
  })
}
function moves(list,click,tick,prefix='') {
  for(const m of list){
    const index=m.endsWith('2')?3:m.endsWith("'")?2:1
    click(`${prefix}.manual .segment button:nth-child(${index})`)
    const i=[...document.querySelectorAll(prefix+'.keys button')].findIndex(b=>b.textContent===m)
    click(`${prefix}.keys button:nth-child(${i+1})`);tick(18)
  }
}
function touch(target,dx=0) {
  const send=(type,x)=>target.dispatchEvent(new window.PointerEvent(type,{
    bubbles:true,button:0,pointerId:1,clientX:x,clientY:15,
  }))
  act(()=>{send('pointerdown',0);send('pointermove',dx);send('pointerup',dx)})
}

test('停点接管：对齐到整步，撤销重做和换路，保留示范，不计为独立提交',async t=>{
  const {$,click,tick,go}=await mountLesson(t,'#eo/compare')
  click('.answers button:nth-of-type(2)')
  click(play);tick(19)
  click('.take-over')
  assert.equal($('.scrub input').value,'1')
  click('.checkpoint .panel .primary')
  assert.match($('.checkpoint .feedback.ok').textContent,/四坏都进了中层/)
  moves(['U2'],click,tick,'.checkpoint ')
  click('.checkpoint [title="撤销"]');tick(15)
  click('.checkpoint [title="重做"]');tick(15)
  assert.equal($('.checkpoint .history span').textContent,'U2')
  click('.checkpoint [title="撤销"]');tick(15)
  moves(["U'"],click,tick,'.checkpoint ')
  assert.equal($('.checkpoint [title="重做"]').disabled,true)
  click('[aria-label="关闭接管"]')
  go('#home');go('#eo/compare')
  click('.take-over')
  assert.equal($('.checkpoint .history span').textContent,"U'")
  assert.equal(read('submissions'),null)
})

test('整解示例：两组打乱独立续学，接管时实物摆到指定手',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#examples')
  click('a[href="#examples/double-pair"]')
  click(play);tick(1600)
  assert.equal($('.example-play').dataset.time,'21')
  click('.take-over');click('.checkpoint .secondary')
  assert.match($('.checkpoint .setup-caption').textContent,/1\/21/)
  click('[aria-label="关闭接管"]')
  go('#examples/six-flips')
  assert.equal($('.example-play').dataset.time,'0')
  go('#examples/double-pair')
  assert.equal($('.example-play').dataset.time,'21')
})

test('实验室：点选与转镜头分离，输入错误保留原路线，短路线停住不重报好坏变化',async t=>{
  const {$,click,tick}=await mountLesson(t,'#lab')
  touch($('[data-piece="LD"]'),24)
  assert.equal($('[data-picked]'),null)
  for(const id of ['LD','LDF'])touch($(`[data-piece="${id}"]`))
  assert.match($('.lab-selection').textContent,/已选 2/)
  click('.lab .panel .primary')
  assert.ok($('.lab .feedback.ok'))
  click('.lab .panel .primary')
  assert.equal(document.querySelectorAll('.lab-cube').length,2)
  click('.lab-menu button:nth-child(5)')
  assert.equal($('.lab').dataset.experiment,'eo')
  click('.lab .hint-row button:last-child')
  input($('#lab-B'),'U2 X')
  click('.lab-apply .primary')
  assert.ok($('.lab-editor [role=alert]'))
  assert.deepEqual(read('lab.eo').program.B,['U2','M'])
  input($('#lab-B'),'U2 M U')
  click('.lab .tools button:last-child')
  click('.lab .hint-row button:last-child')
  assert.equal($('#lab-B').value,'U2 M U')
  click('.lab-apply .primary')
  click(play);tick(240)
  assert.equal($('[data-lane=A]').dataset.step,'2')
  assert.equal($('[data-lane=B]').dataset.step,'3')
  assert.match($('.lab-readout').textContent,/等待/)
  assert.doesNotMatch($('.lab-readout').textContent,/这一手/)
})

test('题号不是题面：去重与换色，错题在无提示重练后消除，提前重练不跳过间隔',async t=>{
  await mountLesson(t,'#drill')
  const key=positionKey(drill('ep',0,standard))
  for(const s of schemes)assert.equal(positionKey(drill('ep',23,s)),key)
  const day=86400000
  grade('drill/ep-0','ep','wrong',key,0)
  grade('drill/ep-23','ep','helped',key,200)
  assert.equal(studyItems().length,1)
  assert.equal(studyItems()[0].mistake,true)
  grade('drill/ep-0','ep','review',key,500)
  grade('drill/ep-23','ep','alone',key,800)
  const [first]=studyItems()
  assert.equal(first.mistake,false)
  assert.equal(first.independent,false)
  assert.equal(first.last,'review')
  assert.equal(first.due,day+500)
  grade('drill/ep-0','ep','review',key,first.due)
  assert.equal(studyItems()[0].due,4*day+500)
  for(const bad of ['eo-7-9','ep--1','abc-1','eo-4294967296','cmll-1-x'])assert.equal(parseDrill(bad),undefined)
  const {seed,filter}=parseDrill(nextDrill('ep',standard,0,key))
  assert.equal(filter,0)
  assert.notEqual(positionKey(drill('ep',seed,standard,filter)),key)
})

test('专项：选择条件、按实际状态通过、同局复练不算独立，错误可回题',async t=>{
  const {$,go,click,tick}=await mountLesson(t,'#drill')
  input($('[data-kind=eo] select'),'1')
  click('[data-kind=eo] button.primary')
  assert.match($('.lesson').dataset.unit,/^drill\/eo-\d+-1$/)
  click('.unit-head .secondary')
  assert.match($('.lesson').dataset.unit,/^drill\/eo-\d+-1$/)
  go('#drill/ep-0')
  moves(routeOf(drill('ep',0,standard)),click,tick)
  click('.submit-unit')
  assert.equal(read('submissions')[0].level,'alone')
  go('#drill/ep-23')
  moves(routeOf(drill('ep',23,standard)),click,tick)
  click('.submit-unit')
  assert.equal(read('submissions')[0].level,'review')
  assert.equal(studyItems().length,1)
  go('#drill/fb-999')
  click('.submit-unit')
  assert.ok(studyItems()[0].mistake)
  go('#drill')
  click('.queue-filters button:nth-child(2)')
  click('.practice-entry')
  assert.equal($('.lesson').dataset.unit,'drill/fb-999')
  click('.drill-actions button')
  moves(routeOf(drill('fb',999,standard)),click,tick)
  click('.submit-unit')
  assert.equal(studyItems()[0].mistake,false)
  assert.equal(studyItems()[0].stage,1)
  assert.equal(read('submissions')[0].level,'review')
})

test('专项：全部类型可示范，不在盲题泄漏；顶角先辨认，查完整卡后记录求助',async t=>{
  const {$,go,click,tick}=await mountLesson(t,'#drill')
  for(const kind of drillKinds){
    go('#drill/'+kind+'-22')
    assert.equal($('.lesson .beats,.lesson .tools,.lesson .transport'),null)
    if(kind==='cmll'){
      assert.equal($('.manual'),null)
      const correct=drill(kind,22,standard).question.answers[0]
      click(`.answers button:nth-of-type(${correct+1})`)
      assert.ok($('.manual'))
      click('.related [href="#full"]')
      click('.return-bar')
      assert.equal(read('cards.drill/cmll-22'),true)
    }
    click('.hint-row button:last-child');tick(1200)
    assert.ok($('.lesson .feedback.ok'))
  }
  go('#drill/eo-1-9')
  assert.ok($('.training'))
  assert.ok($('.site-notice'))
})

test('错题回看：默认不显示上次的参考解，重练清空操作不清成绩',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#drill/eo-13')
  click('.hint-row button:last-child');tick(700)
  assert.ok($('.beats'))
  go('#drill')
  click('.practice-entry')
  assert.equal($('.beats,.answers,.manual'),null)
  click('.resume-real .primary')
  assert.equal($('.history span').textContent,'还没有转动')
  assert.equal($('.beats,.transport'),null)
  assert.equal(studyItems()[0].last,'guided')
})

test('42 式接入实验室：标准题面对比主备终态，回卡续看，原顶角实验不受影响',async t=>{
  const {$,click,go,tick}=await mountLesson(t,'#full/pi-3')
  const item=fullCases(standard).find(c=>c.id==='pi-3')
  click('[aria-label="下一手"]');tick(90)
  click('.fc-more a[href="#lab/pi-3"]')
  assert.equal($('#lab-setup').value,item.setup.join(' '))
  assert.equal($('#lab-A').value,item.moves.join(' '))
  assert.equal($('#lab-B').value,item.alternate.join(' '))
  assert.equal($('.lab-readout a').getAttribute('href'),'#full/pi-3')
  click(play);tick(1100)
  assert.equal(document.querySelectorAll('.lab-readout').length,2)
  assert.match($('.lab-difference').textContent,/位置不同：.+好坏不同：/)
  assert.deepEqual([...document.querySelectorAll('.lab-readout')].map(el=>el.textContent.match(/全场 (\d+) 坏/)[1]),['0','4'])
  for(const el of document.querySelectorAll('.lab-readout')) {
    assert.match(el.textContent,/双桥完整/)
    assert.match(el.textContent,/4 侧成对，已对齐/)
    assert.match(el.textContent,/全场 \d+ 坏/)
  }
  click('.lab .panel h2 a')
  assert.equal($('.scrub input').value,'1')
  go('#lab')
  click('.lab-menu button:nth-child(4)')
  assert.ok($('.lab-selection'))
})
