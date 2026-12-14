import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const motion = readFileSync(new URL('../src/motion.js', import.meta.url),'utf8')
function replay(hz) {
  const context = vm.createContext({prev:0, performance:{now:()=>context.prev}})
  vm.runInContext('const {min,max,hypot,abs}=Math, clamp=(v,a,b)=>min(b,max(a,v));'+motion,context)
  let packet, j=0
  const q={x:100,y:150}, samples=[]
  for(let t=0;t<=2200;t+=33){
    const x=100+Math.min(t,990)*.105
    const y=150-Math.min(660,Math.max(0,t-990))*.105
    samples.push({x,y,vx:t<990?105:0,vy:t>=990&&t<1650?-105:0,dir:1,t,
       // Packets arrive together after two stalls, just like an ordered socket.
       arrival:Math.max(Math.ceil(t/80)*80+90,t>=300&&t<580?680:0,t>=930&&t<1100?1220:0)})
  }
  let peak=0
  for(let now=1;now<2700;now+=1000/hz){
    context.prev=now
    while(j<samples.length&&samples[j].arrival<=now){
      const row=samples[j++]
      context.rememberPose(row,packet,now,row.t+8000)
      packet=row
    }
    if(!packet)continue
    const {x,y}=q
    context.followPose(q,packet,1/hz,50,0,600,0,400)
    peak=Math.max(peak,hz*Math.hypot(q.x-x,q.y-y))
  }
  assert(peak<200,'No frame should jump twice the walking speed')
  assert(Math.hypot(q.x-203.95,q.y-80.7)<.01)
}
for(const hz of [30,60,120])test('Walk, turn and stop during packet bursts at '+hz+' Hz',()=>replay(hz))

