import test from 'node:test'
import assert from 'node:assert/strict'
import {chapterAt,smooth,clamp,sampleDates} from '../src/timeline.js'

test('scroll chapters remain deterministic when read in both directions',()=>{
  const offsets=[0,100,240,420]
  const forward=[0,35,100,170,240,300,420].map(y=>chapterAt(y,offsets))
  const backward=[420,300,240,170,100,35,0].map(y=>chapterAt(y,offsets))
  assert.deepEqual(backward,forward.slice().reverse())
  assert.equal(chapterAt(170,offsets),1.5)
})
test('easing and clamping stay within their intended bounds',()=>{
  assert.equal(smooth(-2),0)
  assert.equal(smooth(2),1)
  assert.equal(clamp(3,0,10),3)
  assert.equal(clamp(-3,0,10),0)
})
test('demo dates are stable local calendar keys',()=>{
  const dates=sampleDates(new Date(2026,11,31))
  assert.equal(dates[0].key,'2026-12-31')
  assert.equal(dates[1].key,'2027-01-01')
})
