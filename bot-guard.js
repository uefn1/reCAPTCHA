(()=>{"use strict";
const $=id=>document.getElementById(id);let worker=null,timeout=null,running=false,completed=false,startAt=0,clock=null,finishTimer=null;
const MIN_VISIBLE_MS=3000;
const COOKIE="bg_direct_block";
function setBlockCookie(){document.cookie=COOKIE+"=1; Max-Age=259200; Path=/; SameSite=None; Secure"}
function notify(type,data={}){if(parent!==window)parent.postMessage({type:"recaptcha-demo:"+type,...data},"*")}
function directBlock(){setBlockCookie();document.body.innerHTML='<main style="box-sizing:border-box;min-height:100vh;display:grid;place-content:center;padding:24px;background:#111827;color:white;font:14px Arial,sans-serif;text-align:center"><h2>アクセスできません</h2><p>直接アクセスは制限されています。埋め込み元のページからアクセスしてください。</p><p>この制限は3日間有効です。</p></main>'}
function elapsed(){$("elapsed").textContent=((performance.now()-startAt)/1000).toFixed(1)+" 秒"}
function setProgress(percent,phase,detail){const p=Math.max(0,Math.min(100,Number(percent)||0));$("progress-fill").style.width=p+"%";$("percent").textContent=Math.floor(p)+"%";$("phase").textContent=phase||"処理中";$("detail").textContent=detail||"処理中"}
function stopWorker(){if(timeout)clearTimeout(timeout);timeout=null;if(worker){worker.terminate();worker=null}running=false}
function stop(){stopWorker();if(clock)clearInterval(clock);clock=null}
function notifyAfterMinimum(type,data={}){const remaining=Math.max(0,MIN_VISIBLE_MS-(performance.now()-startAt));if(finishTimer)clearTimeout(finishTimer);finishTimer=setTimeout(()=>{finishTimer=null;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(type==="verified"&&clock){clearInterval(clock);clock=null}notify(type,data)}))},remaining)}
function fail(message="検証に失敗しました。再試行してください"){stop();$("status").textContent=message;$("retry").hidden=false;notifyAfterMinimum("failed")}
function launch(salt,nonce,useArgon){stopWorker();running=true;const url=useArgon?"argon2id-worker.bundle.js":"pow-worker.js";try{worker=new Worker(url)}catch(e){if(useArgon){launch(salt,nonce,false);return}fail("計算Workerを起動できませんでした");return}
 worker.onerror=()=>{if(useArgon){launch(salt,nonce,false);return}fail("計算Workerを起動できませんでした")};timeout=setTimeout(()=>fail("計算がタイムアウトしました"),180000);
 worker.onmessage=e=>{const d=e.data||{};if(d.type==="progress"){$("status").textContent=d.phase==="memory-init"?"計算領域を初期化しています":d.phase==="memory-mix"?"メモリ計算を実行しています":d.phase==="argon2id"?"Argon2idを実行しています":d.phase==="hash-chain"?"ハッシュを検証しています":d.phase==="search"?"認証条件を探索しています":"認証処理を実行しています";setProgress(d.percent,d.phase==="memory-init"?"メモリ初期化":d.phase==="memory-mix"?"メモリ演算":d.phase==="search"?"ハッシュ探索":d.phase==="argon2id"?"Argon2id":d.phase==="hash-chain"?"検証":"初期化",d.detail||"処理中");return}
 if(d.progress!==undefined){setProgress(d.progress,"計算中","処理を継続しています");return}
 if(d.type==="done"||d.ok){setProgress(100,"完了","認証成功");$("status").textContent="確認が完了しました";$("result").hidden=false;$("retry").hidden=true;completed=true;const proof=d.proof||{algorithm:"prototype-sha256",counter:d.counter,digest:d.digest};stopWorker();notifyAfterMinimum("verified",{version:2,salt,nonce,proof});return}
 if(d.type==="error"||d.error)fail(d.message||"計算に失敗しました")};worker.postMessage({type:"solve",salt,nonce})}
function start(){if(running||completed)return;if(finishTimer){clearTimeout(finishTimer);finishTimer=null}stop();$("retry").hidden=true;$("result").hidden=true;$("status").textContent="認証処理を準備しています…";startAt=performance.now();elapsed();setProgress(0,"初期化","Worker起動");clock=setInterval(elapsed,100);if(!crypto.subtle||!crypto.getRandomValues||!window.Worker){fail("この環境では実行できません");return}
 const bytes=crypto.getRandomValues(new Uint8Array(16));const salt=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");const nonce=crypto.randomUUID?crypto.randomUUID():String(Date.now())+salt;launch(salt,nonce,true)}
if(window.top===window.self){directBlock();return}
$("retry").addEventListener("click",start);addEventListener("message",e=>{if(e.data?.type==="recaptcha-demo:reset"){stop();completed=false;start()}});start();
})();