const enc=new TextEncoder();
async function sha(data){return new Uint8Array(await crypto.subtle.digest("SHA-256",data))}
function leadingZeroBits(a,n){for(let i=0;i<n;i++)if(a[i>>3]&(1<<(7-(i&7))))return false;return true}
const yieldUI=()=>new Promise(r=>setTimeout(r,12));
async function memoryMix(seed){
 const a=new Uint32Array(8*1024*1024);let x=seed>>>0;const chunk=65536;
 self.postMessage({type:"progress",phase:"memory-init",percent:2,detail:"32 MiBメモリ領域を確保"});
 for(let base=0;base<a.length;base+=chunk){const end=Math.min(base+chunk,a.length);for(let i=base;i<end;i++){x^=x<<13;x^=x>>>17;x^=x<<5;a[i]=x>>>0}self.postMessage({type:"progress",phase:"memory-init",percent:2+Math.floor(end/a.length*13),detail:(end/a.length*100).toFixed(0)+"% 初期化"});await yieldUI()}
 for(let p=0;p<3;p++)for(let base=0;base<a.length;base+=chunk){const end=Math.min(base+chunk,a.length);for(let i=base;i<end;i++){const j=((a[i]^x^i)>>>0)%a.length;x=(Math.imul(a[i]^a[j],0x5bd1e995)+i+p)>>>0;a[i]=(a[i]^x^a[j])>>>0}self.postMessage({type:"progress",phase:"memory-mix",percent:15+Math.floor(((p*a.length+end)/(3*a.length))*25),detail:"パス "+(p+1)+"/3 · "+(end/a.length*100).toFixed(0)+"%"});await yieldUI()}
 const out=new Uint8Array(4096),v=new DataView(out.buffer);for(let i=0;i<1024;i++)v.setUint32(i*4,a[(i*7919)%a.length],true);a.fill(0);return out
}
self.onmessage=async e=>{const {salt,nonce}=e.data;try{
 self.postMessage({type:"progress",phase:"seed",percent:1,detail:"乱数シード生成"});
 const seedHash=await sha(enc.encode(salt+":"+nonce));const seed=new DataView(seedHash.buffer).getUint32(0,true);
 const mem=await memoryMix(seed);self.postMessage({type:"progress",phase:"search",percent:40,detail:"ハッシュ探索を開始"});
 const prefix=enc.encode("bot-guard-v1|"+salt+"|"+nonce+"|");const input=new Uint8Array(prefix.length+mem.length+4);input.set(prefix);input.set(mem,prefix.length);const view=new DataView(input.buffer);
 for(let c=0;c<0xffffffff;c++){view.setUint32(prefix.length+mem.length,c,true);const h=await sha(input);if(leadingZeroBits(h,16)){self.postMessage({type:"done",counter:c,digest:Array.from(h,b=>b.toString(16).padStart(2,"0")).join("")});return}
 if((c&127)===0){const pct=Math.min(95,40+Math.floor(c/65536*55));self.postMessage({type:"progress",phase:"search",percent:pct,detail:"試行 "+c.toLocaleString()+" 回"});await yieldUI()}}
 throw Error("limit")
 }catch(err){self.postMessage({type:"error",message:String(err)})}};