import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createHash,randomUUID,generateKeyPairSync,sign} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=mkdtempSync(tmpdir()+'/yj-'),run=randomUUID()
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const keys={U:publicKey.export({format:'pem',type:'spki'})}
const access={A:randomUUID(),B:randomUUID(),U:randomUUID()}
const verifiers=Object.fromEntries(Object.entries(access).map(([n,t])=>
 [n,createHash('sha256').update('Bearer '+t).digest('hex')]))
const peers={},urls={}
async function call(n,msg){
 const p=peers[n],answer=once(p,'message',{signal:AbortSignal.timeout(5000)})
 if(msg)p.send(msg)
 return (await answer)[0]
}
async function start(n,msg){
 urls[n]='http://127.0.0.1:'+await call(n,msg.keys?{...msg,access:verifiers}:msg)
 const card=await (await fetch(urls[n]+'/.well-known/youjie.json')).json()
 assert.equal(card.key,keys[n]);assert.equal(card.run,run);assert.equal(card.me,n)
 urls[n]+=card.api
 console.log(n,peers[n].pid,card.skill,urls[n])
}
function user(k,t,r=[]){
 const body=JSON.stringify([run,'U',randomUUID(),k,t,r])
 return {body,sig:sign(null,Buffer.from('youjie/0.1\n'+body),privateKey).toString('base64')}
}
async function api(n,e,status=200,who="U"){
 const headers={'content-type':'application/json','x-peer':who,authorization:'Bearer '+access[who]}
 const res=await fetch(urls[n],{headers,...(e?{method:'POST',body:JSON.stringify(e)}:{})})
 assert.equal(res.status,status)
 if(status===200)return res.json()
}
async function sync(a,b){for(const e of await api(a,null,200,b))await api(b,e,200,a)}
async function same(){
 await sync('A','B');await sync('B','A')
 const list=async n=>(await api(n)).map(e=>JSON.stringify(e)).sort()
 const x=await list('A');assert.deepEqual(x,await list('B'));console.log('equal',x.length)
 return x.map(s=>JSON.parse(JSON.parse(s).body))
}
try{
 for(const n of ['A','B']){
 peers[n]=fork('./node.mjs',[n,dir+'/'+n]);keys[n]=await call(n)
 }
 assert.notEqual(keys.A,keys.B)
 for(const n of ['A','B'])await start(n,{keys,run})
 const d=user('demand','请按日汇总，单号 1 金额 2，单号 2 金额 3，单号 2 重复一次。')
 await Promise.all(['A','B'].map(n=>api(n,d)))
 const offers=[]
 for(const n of ['A','B']){
 const rows=await api(n);assert.equal(rows.length,2)
 offers.push(await api(n,rows[1]))
 }
 await api('A',{...d,body:d.body.replace('金额','数量')},400)
 await api('B',user('vote','yes'),400)
 await api('A',user('accept','提前验收',offers),400)
 await same()
 const q=await api('A',user('discuss','重复如何处理？ How to deduplicate? مرحبا 🌐',[offers[1]]))
 await sync('A','B')
 await call('B',['discuss','先按单号去重，再让 A 汇总',[q]])
 await same()
 const j=await api('A',user('joint','B 去重，A 汇总',offers))
 await sync('A','B')
 await call('B','stop')
 await assert.rejects(fetch(urls.B),TypeError)
 const a=await call('A',['delivery','按唯一单号汇总为 5',[j]])
 const b=await call('B',['delivery','保留 1、2 两单',[j]])
 await start('B','start')
 await same()
 await api('B',user('accept','模拟核对通过',[a,b]))
 const p=await call('A',['proposal','v2 增加耗时字段'])
 await sync('A','B')
 await call('A',['vote','yes',[p]])
 await call('B',['vote','reserve',[p]])
 const rows=await same()
 assert.equal(rows.length,12)
 const check=async(id,state)=>{
  for(const n of ['A','B'])assert.equal(await call(n,{decision:id}),state)
 }
 await check(p,'held')
 const v=await call('B',['proposal','v3 耗时字段可选'])
 await sync('B','A')
 for(const n of ['A','B'])await call(n,['vote','yes',[v]])
 const final=await same()
 assert.equal(final.length,15);await check(v,'unanimous')
 console.log('PASS tamper, role, early acceptance rejected; partition healed; v2 held, v3 unanimous')
 async function restart(n){
  const before=await api(n),old=peers[n]
  const ended=once(old,'exit')
  old.kill('SIGKILL')
  assert.equal((await ended)[1],'SIGKILL')
  peers[n]=fork('./node.mjs',[n,dir+'/'+n])
  assert.equal(await call(n),keys[n])
  await start(n,{keys,run})
  assert.deepEqual(await api(n),before)
  console.log('restart',old.pid,'->',peers[n].pid,'verified',before.length)
 }
 await restart('B')
 const w=await call('B',['proposal','conflict fixture'])
 await sync('B','A')
 await call('A',['vote','yes',[w]])
 await sync('A','B')
 await call('B',['vote','yes',[w]])
 await call('B',['vote','no',[w]])
 const [yes,no]=(await api('B')).slice(-2)
 await api('A',no);await api('A',yes)
 assert.equal((await same()).length,19)
 await check(w,'conflict');await check(v,'unanimous')
 await restart('A')
 await check(w,'conflict')
 await call('B','stop')
 await call('B',['proposal','offline queued'])
 assert.equal(await call('A',{revoke:'B'}),'revoked')
 await start('B','start')
 const queued=(await api('B')).at(-1)
 for(let i=0;i<2;i++){
  if(i)await restart('A')
  await api('A',null,403,'B')
  await api('A',queued,403,'B')
  await api('A',queued,400,'U')
  assert.equal((await api('A')).length,19)
  assert.equal(await call('A',{decision:v}),'frozen')
 }
 console.log('PASS restart, opposite votes quarantined, revoked read/write/relay denied before and after restart')
}finally{
 for(const p of Object.values(peers))p.kill()
 rmSync(dir,{recursive:true,force:true})
}
