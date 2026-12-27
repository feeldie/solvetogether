import {createPublicKey,createHash,generateKeyPairSync,sign,verify} from 'node:crypto'
export const version='0.2'
const bytes=b=>Buffer.from('SolveTogether/'+version+'\n'+b)
export const id=e=>createHash('sha256').update(e.body).digest('hex')
export function identity(author){
 const privateKey=generateKeyPairSync('ed25519').privateKey
 const publicKey=createPublicKey(privateKey)
 return {key:publicKey.export({format:'pem',type:'spki'}),seal(data){
  const body=JSON.stringify({...data,author})
  return {body,sig:sign(null,bytes(body),privateKey).toString('base64')}
 }}
}
export function read(e,keys,round){
 try{
  if(typeof e.body!=='string'||e.body.length>2048||typeof e.sig!=='string'||e.sig.length!==88)return
  if(Buffer.from(e.sig,'base64').toString('base64')!==e.sig)return
  const x=JSON.parse(e.body)
  if(x.round===round&&typeof x.author==='string'&&Object.hasOwn(keys,x.author)&&
   verify(null,bytes(e.body),keys[x.author],Buffer.from(e.sig,'base64')))return x
 }catch{}
}
