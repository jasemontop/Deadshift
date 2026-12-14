import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMovement } from '../movement.mjs'

function setup() {
  const session = createMovement()
  const meta = {wave: 1, w: 512, h: 400, play: true,
    players: [0, 1, 2].map(i => [i, 180, 125, 100, 100, 2450])}
  const peers = meta.players.map(() => ({
    messages: [], open: () => true, send(packet) { this.messages.push(packet.motion) }
  }))
  session.update(meta, 1000)
  const msg = (seq, steps = []) => ({world:'1/512/400', seq, t:seq*50, steps})
  for (const i of [0,1,2]) session.input(i, msg(1), 1000, peers[i])
  return { session, peers, meta, msg }
}

test('a guest turn reaches every client between host updates, once', () => {
  const {session, peers, msg} = setup()
  const walk = msg(2, [[50, 100, 0, 0], [50, 0, 100, 0]])
  session.input(1, walk, 1100, peers[1])
  session.input(1, walk, 1101, peers[1])
  session.input(1, msg(1), 1102, peers[1])
  for (const p of peers) {
    const updates = p.messages.filter(row => row[0]===1 && row[2]===2)
    assert.equal(updates.length, 1)
    assert.deepEqual(updates[0].slice(3,7), [185,130,0,100])
  }
})

test('the server limits speed, input time, dash duration and arena bounds', () => {
  const {session, peers, msg} = setup()
  const send = (seq,ms,v,dash,time) => {
    session.input(1,msg(seq,[[ms,v,0,dash]]),time,peers[1])
    return peers[0].messages.at(-1)[3]
  }
  assert.equal(send(2,10000,10000,0,1100),210)
  assert.equal(send(3,170,423,1,1270),281.91)
  assert.equal(send(4,170,423,2,1440),298.91)
  for(let i=5;i<18;i++)send(i,300,100,0,1440+(i-4)*300)
  assert.equal(peers[0].messages.at(-1)[3],490)
})

test('pausing, changing waves and leaving invalidate older movement', () => {
  const {session, meta, peers, msg} = setup()
  const step=msg(2,[[100,100,0,0]])
  session.update({...meta,play:false},1010)
  session.input(0,step,1100,peers[0])
  assert.equal(peers[1].messages.at(-1)[3],180)
  const count=peers[1].messages.length
  session.update({...meta,wave:2},1200)
  session.input(0,msg(3),1210,peers[0])
  assert.equal(peers[1].messages.length,count)
  session.remove(1)
  assert.equal(session.input(1,{...step,world:'2/512/400'},1250,null),undefined)
})

test('HTTP fallback receives the same confirmed coordinates as live peers', () => {
  const {session, peers, msg} = setup()
  const rows=session.input(2,msg(2,[[100,0,100,0]]),1100,null)
  assert.equal(rows.length,3)
  assert.deepEqual(rows.find(row=>row[0]===2),peers[1].messages.at(-1))
  assert.deepEqual(peers[0].messages.at(-1).slice(3,5),[180,135])
})
