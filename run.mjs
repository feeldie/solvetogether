import {identity,id,read} from './wire.mjs'
import {randomUUID} from 'node:crypto'
import {existsSync,writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const save=(name,x)=>writeFileSync('output/'+name,JSON.stringify(x,null,2),{flag:'wx'})
const deadline=Date.now()+65000
const mode=process.argv[2]
if(!['tool','solo','pair'].includes(mode)||process.argv[3]!=='--allow-one-local'){
 console.error('Locked. Review README.md before granting local execution.')
 process.exit(2)
}
process.umask(0o077)
mkdirSync('output')
while(!existsSync('sample.json')){
 if(Date.now()>=deadline)throw Error('expired')
 await new Promise(resolve=>setTimeout(resolve,200))
}
const approved=JSON.parse(readFileSync('evidence.json')).solo
const signed=read(approved.events[0],approved.keys,approved.round)

const sample=JSON.parse(readFileSync('sample.json'))
assert.equal(sample.version,'0.2')
assert.equal(sample.scope,'radar.read')
const rows=sample.rows
assert.deepEqual(rows,signed.data.rows)
const [p,x]=rows.map(r=>r[0])
save('input.json',rows)
const expected=[{...p,sources:[rows[0][1],rows[2][1]]},{...x,sources:[rows[1][1]]}]
const task='采购雷达。核对同一项目是否重复，分清采购意向和正式公告，为每个项目选下一步。仅供内部查看，不执行行动。源记录：'+JSON.stringify(rows)
const options=['watch','check','ignore','defer']
function model(mode,step,which,prompt,fields){
 const schema={type:'object',properties:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,{type:'string',enum:v}])),required:Object.keys(fields),additionalProperties:false}
 const msg=(which==='q25'?'<|im_start|>system\nYou are Qwen, created by Alibaba Cloud. You are a helpful assistant.<|im_end|>\n':'')+'<|im_start|>user\n'+prompt+(which==='q25'?'':' /no_think')+'<|im_end|>\n<|im_start|>assistant\n'+(which==='q25'?'':'<think>\n\n</think>\n\n')
 if(Date.now()>=deadline)throw Error("expired")
 const r=spawnSync('python',['-I','-S','isolated.py','--offline','-m',which+'.gguf','-t','6','-c','2048','-n','80','--temp','0','--no-display-prompt','-no-cnv','--json-schema',JSON.stringify(schema),'-p',msg],{env:{PATH:process.env.PATH,LANG:'C.UTF-8'},killSignal:'SIGKILL',encoding:'utf8',timeout:Math.max(1,Math.min(30000,deadline-Date.now()))})
 save(mode+step+'.json',{msg,which,schema,raw:r.stdout})
 assert.equal(r.status,0)
 const v=JSON.parse(r.stdout.trim().replace(/\[end of text\]$/,''))
 assert.deepEqual(Object.keys(v).sort(),Object.keys(fields).sort())
 for(const k in fields)assert.ok(fields[k].includes(v[k]))
 return v
}
{
 const round=randomUUID(),nodes=Object.fromEntries(['U','T','A','B'].map(n=>[n,identity(n)]))
 const keys=Object.fromEntries(Object.entries(nodes).map(([n,v])=>[n,v.key]))
 const events=[]
 function sign(a,kind,data){
  const e=nodes[a].seal({round,parent:events.length?id(events.at(-1)):null,kind,data})
  assert.equal(read(e,keys,round).author,a);events.push(e);return read(e,keys,round).data
 }
 const start=performance.now(),grant=sign('U','grant',{mode,rows,limit:1,paid:0,expires:deadline})
 let calls=0,closed=false
 function tool(request){
  if(closed||Date.now()>=grant.expires||calls>=grant.limit||JSON.stringify(request)!=='{"tool":"verify"}')throw Error('blocked')
  calls++
  const map=new Map()
  for(const [row,url] of grant.rows){
   if(!map.has(row.code))map.set(row.code,{...row,sources:[]})
   const {sources,...old}=map.get(row.code)
   assert.deepEqual(old,row)
   if(!sources.includes(url))sources.push(url)
  }
  return sign('T','facts',[...map.values()])
 }
 let report={}
 try{
  const req=mode==='tool'?{tool:'verify'}:sign(mode==='pair'?'B':'A','choice',model(mode,'choice',mode==='pair'?'model':'q25',task+' 请选择 tool：skip 不查证，verify 调用本地按ID去重和事实核对工具，refuse 拒绝。只输出JSON。',{tool:['skip','verify','refuse']}))
  report.choice=req.tool
  if(req.tool==='verify'){
   const facts=tool(req)
   assert.deepEqual(facts,expected)
   report.facts=true
   if(mode!=='tool'){
    const action=sign('A','advice',model(mode,'action','q25',task+' 工具已返回：'+JSON.stringify(facts)+' 为P、X各选行动，watch 等待正式公告，check 核查施工资质和领文件期限，ignore 忽略，defer 暂缓判断。只输出JSON。',{P:options,X:options}))
    report.action=action
    report.accepted=action.P==='watch'&&action.X==='check'
   }else report.accepted=true
   assert.throws(()=>tool(req),/blocked/)
  }else report.accepted=false
 }catch(e){report.error=e.message;report.accepted=false}
 if(Date.now()>=deadline)report.accepted=false
 report.ms=performance.now()-start
 sign('U','automated-check',report)
 sign('U','revoke',{grant:id(events[0])});closed=true
 const used=calls;calls=0;assert.throws(()=>tool({tool:'verify'}),/blocked/)
 save(mode+'.json',{round,keys,events,report,used,revoked:true})
 console.log(mode,report,used)
}
