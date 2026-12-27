import {read,id} from './wire.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=f=>JSON.parse(readFileSync(f))
const {rows}=load('sample.json')
const samples=load('evidence.json')
assert.deepEqual(Object.keys(samples).sort(),["pair","solo","tool"])
for(const [mode,{keys,round,events}] of Object.entries(samples)){
 const chain=events.map(e=>read(e,keys,round))
 const expected={tool:'Ugrant Tfacts Uautomated-check Urevoke',solo:'Ugrant Achoice Tfacts Aadvice Uautomated-check Urevoke',pair:'Ugrant Bchoice Uautomated-check Urevoke'}
 assert.equal(chain.map(x=>x.author+x.kind).join(' '),expected[mode])
 for(let i=0;i<events.length;i++){
  assert.equal(chain[i].parent,i?id(events[i-1]):null)
  assert.equal(read({...events[i],body:events[i].body+' '},keys,round),undefined)
 }
 assert.equal(chain.at(-1).data.grant,id(events[0]))
 const grant=chain[0].data,report=chain.at(-2).data
 assert.equal(grant.mode,mode);assert.equal(grant.limit,1);assert.equal(grant.paid,0)
 assert.deepEqual(grant.rows,rows)
 assert.equal(report.accepted,mode!=='pair')
 if(mode==='pair')assert.deepEqual(chain[1].data,{tool:'skip'})
 else {
  const facts=chain.find(x=>x.kind==='facts').data
  assert.equal(facts.length,2)
  for(const [i,indices] of [[0,[0,2]],[1,[1]]]){
   const {sources,...fields}=facts[i]
   assert.deepEqual(sources,indices.map(j=>rows[j][1]))
   for(const j of indices)assert.deepEqual(fields,rows[j][0])
  }
  if(mode==='solo'){
   assert.deepEqual(chain[1].data,{tool:'verify'})
   assert.deepEqual(chain[3].data,{P:'watch',X:'check'})
  }
 }
 console.log(mode,events.length,report.accepted,report.ms.toFixed(2))
}
