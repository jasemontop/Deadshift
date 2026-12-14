import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomBytes, createHash } from 'node:crypto'
import { handle } from '../service.mjs'
const token=()=>randomBytes(24).toString('hex')
function server(){
 const sql=new DatabaseSync(':memory:')
 sql.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'))
 const db={pin:token(),sessions:new Map(),prepare(query){
   const stmt=sql.prepare(query)
   return {bind(...a){return {run:()=>({meta:stmt.run(...a)}),first:()=>stmt.get(...a),all:()=>({results:stmt.all(...a)})}}}
 }}
 return {sql,ownerCode:db.pin,send:(key,op,fields={})=>handle(db,{op,key,...fields})}
}
test('A returning player can protect the same save, sign in elsewhere and sign out independently',async()=>{
 const {send,sql}=server()
 const a=token(),b=token(),name='Old_Name',pin='0632'
 const id=createHash('sha256').update(a).digest('hex')
 sql.prepare('INSERT INTO survivors(id,handle,name,balance,earned,wave,updated) VALUES(?,?,?,5000,5000,45,0)').run(id,name.toLowerCase(),name)
 assert.equal((await send(a,'resume')).bind,true)
 assert((await send(b,'claim',{name,pin})).error)
 const progress={collection:{found:['aura1'],aura:1},drills:[2,0,0,1,0]}
 assert.equal((await send(a,'claim',{name,pin,progress})).name,name)
 assert((await send(a,'claim',{name:'Renamed',pin})).error)
 assert((await send(b,'claim',{name,pin:'7780',mode:'login'})).error)
 assert.equal((await send(b,'claim',{name:name.toUpperCase(),pin,mode:'login'})).name,name)
 let result=await send(b,'resume')
 assert.equal(result.stats.balance,5000)
 assert.equal(result.stats.wave,45)
 assert.deepEqual(result.progress,progress)
 assert.equal((await send(a,'sync',{progress:{...progress,stars:6},revision:0,earned:5000})).revision,1)
 assert.equal((await send(b,'sync',{progress,revision:0,earned:5000})).conflict,true)
 assert((await send(b,'logout')).ok)
 assert((await send(b,'sync')).error)
 assert.equal((await send(a,'resume')).progress.stars,6)
 assert.equal((await send(a,'board')).list.length,1)
})
test('Only the owner can inspect, mute and unmute online players',async()=>{
 const {send,ownerCode}=server()
 const a=token(),b=token(),name='Pear',pin='9013'
 assert((await send(a,'claim',{name:'jasem',pin})).error)
 assert((await send(a,'claim',{name:'jasem',pin,code:ownerCode})).admin)
 await send(b,'claim',{name,pin})
 await send(b,'sync',{wave:21,kills:13})
 assert((await send(b,'admin',{action:'online'})).error)
 assert.equal((await send(a,'admin',{action:'online'})).people[0].name,name)
 const admin=(action)=>send(a,'admin',{action,target:name,amount:1})
 assert.equal((await admin('inspect')).wave,21)
 await send(b,'presence',{zone:'lobby'})
 assert((await admin('mute')).ok)
 assert.match((await send(b,'say',{text:'test'})).error,/muted/)
 assert.match((await send(b,'chat',{text:'test'})).error,/muted/)
 assert((await admin('unmute')).ok)
 assert.equal((await send(b,'say',{text:'test'})).body,'test')
})

test('Lobby peers see both rooftop extensions and the shop keeps separate boundaries',async()=>{
 const {send}=server()
 const a=token(),b=token()
 for(const [name,key] of [['Poppy',a],['Nova',b]]){
  await send(key,'claim',{name,pin:'7142'})
  await send(key,'sync',{})
 }
 for(const [zone,x,y,expected] of [
  ['lobby',-175,397,[-175,397]],
  ['lobby',775,207,[775,207]],
  ['lobby',900,100,[775,207]],
  ['shop',-175,397,[48,303]],
  ['shop',775,207,[552,207]],
 ]){
  await send(a,'presence',{zone,x,y})
  const visible=await send(b,'presence',{zone,x:300,y:218})
  assert.equal(visible.people[0].name,'Poppy')
  assert.deepEqual(JSON.parse(visible.people[0].pose).slice(0,2),expected)
 }
})
