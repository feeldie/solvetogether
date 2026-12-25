import http from 'node:http'
import {createPrivateKey,createPublicKey,generateKeyPairSync,sign,verify,createHash,randomUUID} from 'node:crypto'
import {writeFileSync,appendFileSync,readFileSync,existsSync} from 'node:fs'
const [me,file]=process.argv.slice(2)
const path=file+'.pem'
if(!existsSync(path)){
 if(existsSync(file))throw Error('missing identity')
 const pair=generateKeyPairSync('ed25519')
 writeFileSync(path,pair.privateKey.export({format:'pem',type:'pkcs8'}),{flag:'wx',mode:0o600})
}
const privateKey=createPrivateKey(readFileSync(path)),publicKey=createPublicKey(privateKey)
const revoked=new Set()
let access
function decision(id){
 const votes=new Map(bots.map(n=>[n,new Set()]))
 for(const {body} of events.values()){
  const [,who,,kind,value,refs]=JSON.parse(body)
  if(kind==='vote'&&refs[0]===id)votes.get(who).add(value)
 }
 if([...votes.values()].some(v=>v.size>1))return 'conflict'
 if(revoked.size)return 'frozen'
 return bots.every(n=>votes.get(n).has('yes'))?'unanimous':'held'
}
const key=publicKey.export({format:'pem',type:'spki'})
const events=new Map(), bots=['A','B']
let keys,run
const hash=s=>createHash('sha256').update(s).digest('hex')
const bytes=s=>Buffer.from('youjie/0.1\n'+s)
function issue(kind,text,refs=[]){
 const body=JSON.stringify([run,me,randomUUID(),kind,text,refs])
 return ingest({body,sig:sign(null,bytes(body),privateKey).toString('base64')})
}
function ingest({body,sig},restore=false){
 if(typeof body!=='string'||typeof sig!=='string') throw Error()
 const [session,who,nonce,k,t,r]=JSON.parse(body)
 if((!restore&&revoked.has(who))||session!==run||!['U',...bots].includes(who)||typeof nonce!=='string'||
 typeof t!=='string'||!t.trim()||t.length>1000||!Array.isArray(r)||r.length>2||
 !verify(null,bytes(body),keys[who],Buffer.from(sig,'base64'))) throw Error()
 const id=hash(body)
 if(events.has(id))return id
 const parents=r.map(x=>JSON.parse(events.get(x).body))
 const kinds=parents.map(p=>p[3]).join(',')
 const owners=parents.map(p=>p[1])
 const pair=owners.join('')==='AB'
 const user=who==='U'
 const valid={
 demand:user&&!r.length,
 offer:!user&&kinds==='demand',
 discuss:parents.length===1&&['offer','discuss','joint'].includes(kinds),
 joint:user&&kinds==='offer,offer'&&pair,
 delivery:!user&&kinds==='joint',
 accept:user&&kinds==='delivery,delivery'&&pair,
 proposal:!user&&!r.length,
 vote:!user&&kinds==='proposal'&&['yes','reserve','no'].includes(t)
 }
 if(valid[k]!==true||k==='accept'&&parents[0][5][0]!==parents[1][5][0])throw Error()
 for(const e of events.values()){
  const p=JSON.parse(e.body)
  if(p[3]===k&&(k==='demand'||k==='joint'||k==='accept'||
   ['offer','delivery'].includes(k)&&p[1]===who&&p[5][0]===r[0]))throw Error()
 }
 const entry={body,sig}
 if(!restore)appendFileSync(file,JSON.stringify(entry)+'\n',{mode:0o600})
 events.set(id,entry)
 if(!restore&&k==='demand')issue('offer',me==='A'?'免费模拟：按日汇总，样例 2+3=5':'免费模拟：核对重复项，样例 同号只计一次',[id])
 return id
}
const server=http.createServer(async(req,res)=>{
 const reply=data=>res.end(JSON.stringify(data))
 try{
  if(req.headers.origin)throw Error()
  if(req.method==='GET'&&req.url==='/.well-known/youjie.json')return reply({me,key,run,api:'/events',skill:me==='A'?'sum':'dedup'})
  if(req.url!=='/events')throw Error()
  const authorized=()=>Object.hasOwn(access,req.headers['x-peer']||'')&&!revoked.has(req.headers['x-peer'])&&hash(req.headers.authorization||'')===access[req.headers['x-peer']]
  if(!authorized()){res.writeHead(403);return res.end()}
  if(req.method==='GET')return reply([...events.values()])
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')throw Error()
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>16384)throw Error()}
  if(!authorized()){res.writeHead(403);return res.end()}
  reply(ingest(JSON.parse(raw)))
 }catch{res.writeHead(400);res.end()}
})
const listen=()=>server.listen(0,'127.0.0.1',()=>process.send(server.address().port))
process.on('message',m=>{
 if(!keys&&Object.hasOwn(m,'keys')){keys=m.keys;run=m.run;access=m.access
 if(keys[me]!==key)throw Error('identity mismatch')
 if(existsSync(file+'.deny'))for(const n of JSON.parse(readFileSync(file+'.deny')))revoked.add(n)
 if(existsSync(file))for(const row of readFileSync(file,'utf8').trim().split('\n'))ingest(JSON.parse(row),true)
 listen()}
 else if(m.decision)process.send(decision(m.decision))
 else if(bots.includes(m.revoke)){
  revoked.add(m.revoke)
  writeFileSync(file+'.deny',JSON.stringify([...revoked]),{mode:0o600,flush:true})
  process.send('revoked')
 }
 else if(m==='stop'){server.close(()=>process.send('offline'));server.closeAllConnections()}
 else if(m==='start')listen()
 else process.send(issue(...m))
})
process.send(key)
