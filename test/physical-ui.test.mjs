import assert from 'node:assert/strict'
import test from 'node:test'
import { act } from 'react'
import { mountLesson } from './ui-harness.mjs'

const entry='button[aria-label="拿实物跟练"]'
const control=label=>`.physical button[aria-label="${label}"]`

async function guess(t) {
  const {$,click,tick}=await mountLesson(t)
  click('.chapters button:nth-child(3)')
  const time=()=>Number($('.physical').dataset.time)
  const press=label=>click(control(label))
  function check(expected,ready=false) {
    assert.ok($('.physical .cube'))
    assert.equal(time(),expected)
    assert.equal($(control('我摆好了')).disabled,!ready)
    assert.equal($('.answers, .feedback[aria-live], .compare'),null)
    assert.doesNotMatch($('main').textContent,/判断正确|棱去上前|两题的落格一样|让棱去找角|到了同一格，却没配好/)
  }
  return {$,click,tick,time,press,check}
}

function orientation(bottom,left,front) {
  const text=document.querySelector('.physical').textContent.replace(/[\s：:]/g,'')
  for(const [side,color] of [['底',bottom],['左',left],['前',front]]) {
    assert.match(text,new RegExp(`${side}[面桥色]*是?${color}|${color}色?[朝在]?${side}`))
  }
}

function selfCheck(direction) {
  const panel=document.querySelector('.physical').cloneNode(true)
  panel.querySelectorAll('details:not([open]), [hidden]').forEach(el=>el.remove())
  for(const text of ['左前上','下前',direction])assert.ok(panel.textContent.includes(text),`自检默认可见：${text}`)
}

// 末手动画和静止题面的 SVG 绘制顺序可能不同，只比较可见贴纸的块与颜色。
function stickers(cube) {
  return [...cube.querySelectorAll('[data-piece]')].map(p=>p.dataset.piece+p.getAttribute('fill')).sort()
}

test('实物摆题：逐手进退、甲乙自检、换色、切题重置，确认后仍需预测',async t=>{
  const {$,click,tick,press,check}=await guess(t)
  assert.equal($(`.answers ${entry}`),null)
  click(entry);check(0)
  orientation('红','白','蓝')
  const solved=stickers($('.physical .cube'))
  press('下一手');tick(60);check(1)
  assert.notDeepEqual(stickers($('.physical .cube')),solved)
  press('退一手');tick(60);check(0)
  assert.deepEqual(stickers($('.physical .cube')),solved)

  for(const end of [4,3]) {
    if(end===3) {
      click('.tabs button:last-child');click(entry);check(0)
      assert.deepEqual(stickers($('.physical .cube')),solved)
    }
    press('连续摆题');tick(400);check(end,true)
    selfCheck(end===4?'白朝底':'白朝前')
    if(end===3) {
      click('.config');click('.presets button:last-child');click('dialog .primary')
      assert.match($('main h1').textContent,/确认实物进度/)
      click('main .primary')
      check(3,true);orientation('白','绿','橙');selfCheck('绿朝前')
    }
    const setup=stickers($('.physical .cube'))
    press('我摆好了');tick(60)
    assert.ok($('.answers button'))
    assert.equal($('.physical, .feedback, .transport, .steps'),null)
    assert.deepEqual(stickers($('.cube')),setup)
  }
})

test('实物摆题：半手暂停、返回演示或自己试各自续接，重摆不覆盖虚拟尝试',async t=>{
  const {$,click,tick,time,press,check}=await guess(t)
  click('.answers button');tick(6);click('[aria-label="暂停"]')
  const demo=$('.scrub input').value
  assert.ok(+demo>0 && +demo<1)
  click(entry);check(0)
  press('连续摆题');tick(6)
  const paused=time()
  assert.ok(paused>.4 && paused<.5)
  check(paused)
  press('等我跟上');tick(400);check(paused)
  press('返回课程')
  assert.equal($('.scrub input').value,demo)
  assert.ok($('.feedback.ok'))

  click('.modes button:last-child');click('.keys button');tick(12)
  assert.equal($('.history span').textContent,'U')
  click(entry);tick(60);check(paused)
  press('重新摆题');tick(60);check(0)
  press('返回课程')
  assert.equal($('.history span').textContent,'U')
  click(entry);press('连续摆题');tick(400);check(4,true)
  press('我摆好了');tick(60)
  assert.ok($('.answers button'))
  assert.equal($('.physical, .manual, .feedback, .transport, .steps'),null)
})

test('实物纠错只解释实际错手的逆转；屏幕退转和重新摆题分别可控',async t=>{
  const {$,click,tick,press,check}=await guess(t)
  click(entry)
  press('连续摆题');tick(32)
  check(1) // 连续播放在 D 和 F2 之间留出跟转时间。
  click('.undo-guide summary');tick(100)
  check(1)
  const select=$('.undo-guide select')
  for(const [mistake,undo] of [["B'",'B'],['F2','F2'],['M',"M'"]]) {
    act(()=>{
      select.value=mistake
      select.dispatchEvent(new window.Event('change',{bubbles:true}))
    })
    assert.equal($('.undo-result b').textContent,undo)
    check(1)
  }
  press('重新摆题')
  assert.equal($('.undo-result'),null)
  press('连续摆题');tick(400)
  check(4,true)
  click('.setup-checks summary')
  assert.equal($('.setup-checks').open,false)
  click('.setup-play .primary')
  assert.equal($('.setup-checks').open,true)
  click('.check-piece:last-child button')
  assert.ok($('.cube > svg:first-child text'))
  press('退一手');tick(8)
  assert.equal($('.setup-caption strong').textContent,"M'")
  tick(60);check(3)
  assert.equal($('.setup-checks'),null)
  press('下一手');tick(60);check(4,true)
})
