(()=>{"use strict";
const $=id=>document.getElementById(id);let worker=null,timeout=null,running=false,completed=false;
const ORIGIN="https://uefn1.github.io";
function notify(type,data={}){if(parent!==window)parent.postMessage({type:"recaptcha-demo:"+type,...data},"*")}
function resize(){const h=Math.ceil(document.documentElement.scrollHeight);notify("resize",{height:h})}
function stop(){if(timeout)clearTimeout(timeout);timeout=null;if(worker){worker.terminate();worker=null}running=false}
function fail(message="検証に失敗しました。再試行してください"){stop();$("status").textContent=message;$("retry").hidden=false;notify("failed");resize()}
function launch(salt,nonce,useArgon){
 stop();running=true;const url=useArgon?"worker-argon2.bundle.js":"worker.js";
 try{worker=new Worker(url)}catch(e){if(useArgon){launch(salt,nonce,false);return}fail("計算Workerを起動できませんでした");return}
 worker.onerror=()=>{if(useArgon){launch(salt,nonce,false);return}fail("計算Workerを起動できませんでした")};
 timeout=setTimeout(()=>fail("計算がタイムアウトしました"),90000);
 worker.onmessage=e=>{
  const d=e.data||{};
  if(d.type==="progress"){const p=d.percent??0;$("progress").value=p;$("status").textContent=d.phase==="argon2id"?"端末内で認証計算中…":"端末内で計算中…";return}
  if(d.progress!==undefined){$("progress").value=Math.min(99,d.progress);return}
  if(d.type==="done"||d.ok){
   $("progress").value=100;$("status").textContent="確認が完了しました";$("result").hidden=false;$("retry").hidden=true;completed=true;
   const proof=d.proof||{algorithm:"prototype-sha256",counter:d.counter,digest:d.digest};
   notify("verified",{version:2,salt,nonce,proof});stop();resize();return;
  }
  if(d.type==="error"||d.error)fail();
 };
 worker.postMessage({type:"solve",salt,nonce});resize();
}
function start(){
 if(running||completed)return;$("work").hidden=false;$("retry").hidden=true;$("result").hidden=true;$("progress").value=0;$("status").textContent="自動確認を開始しています…";
 if(!crypto.subtle||!crypto.getRandomValues||!window.Worker){fail("この環境では実行できません");return}
 const bytes=crypto.getRandomValues(new Uint8Array(16));const salt=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
 const nonce=crypto.randomUUID?crypto.randomUUID():String(Date.now())+salt;
 launch(salt,nonce,true);
}
$("retry").addEventListener("click",start);
addEventListener("message",e=>{if(e.data?.type==="recaptcha-demo:reset"){stop();completed=false;$("work").hidden=true;$("result").hidden=true;$("retry").hidden=true;$("progress").value=0;start()}});
if("ResizeObserver"in window)new ResizeObserver(resize).observe(document.documentElement);
addEventListener("load",()=>{resize();start()},{once:true});
})();