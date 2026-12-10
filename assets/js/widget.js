import { createChallenge, checkAnswer } from "./challenge.js";
import { STATES, transition } from "./state.js";
import { createMessenger } from "./messaging.js";
const root=document.querySelector("#botguard"),$=s=>document.querySelector(s),params=new URLSearchParams(location.search);
const allowed=(v,list,fallback)=>list.includes(v)?v:fallback;
const settings={theme:allowed(params.get("theme"),["light","dark","auto"],"auto"),lang:allowed(params.get("lang"),["ja","en"],"ja"),size:allowed(params.get("size"),["compact","normal"],"normal")};
const text={
 ja:{checkbox:"私はロボットではありません",title:"画像を選択してください",instruction:t=>`「${t}」が写っている画像をすべて選択してください。`,verify:"確認",refresh:"新しい問題",success:"確認が完了しました。",failed:"選択が正しくありません。もう一度お試しください。",expired:"時間切れです。新しい問題を開始してください。",attempts:"試行回数の上限に達しました。新しい問題を開始してください。",idle:"確認が必要です。"},
 en:{checkbox:"I'm not a robot",title:"Select matching images",instruction:t=>`Select all images containing: ${t}.`,verify:"Verify",refresh:"New challenge",success:"Verification complete.",failed:"That selection was not correct. Please try again.",expired:"Challenge expired. Start a new one.",attempts:"Attempt limit reached. Start a new challenge.",idle:"Verification required."}
};
const messenger=createMessenger();let state=STATES.INITIALIZING,challenge=null,selected=new Set(),attempts=0,verifiedTimer=null,expiryTimer=null;
const t=()=>text[settings.lang];function setState(next){state=transition(state,next)}function status(message){$("#status").textContent=message}
function notifySize(){
  requestAnimationFrame(()=>{
    const rect=root.getBoundingClientRect();
    const width=Math.ceil(Math.max(rect.width,root.scrollWidth));
    const height=Math.ceil(Math.max(rect.height,root.scrollHeight));
    if(width>0&&height>0)messenger.send("resize",{width,height});
  });
}
if("ResizeObserver" in window){
  const sizeObserver=new ResizeObserver(notifySize);
  sizeObserver.observe(root);
  sizeObserver.observe($("#challenge-dialog"));
}
window.addEventListener("load",notifySize,{once:true});
function clearTimers(){clearTimeout(verifiedTimer);clearTimeout(expiryTimer);verifiedTimer=expiryTimer=null}
function reset(){clearTimers();challenge=null;selected.clear();attempts=0;$("#challenge").hidden=true;$("#start").disabled=false;$("#start .checkbox").classList.remove("checked","loading");if(state!==STATES.IDLE)setState(STATES.IDLE);status(t().idle);root.classList.remove("is-challenging");root.style.minHeight="74px";notifySize()}
function buildTiles(){const tiles=$("#tiles");tiles.replaceChildren();selected.clear();for(const tile of challenge.tiles){const button=document.createElement("button");button.type="button";button.className="tile";button.setAttribute("aria-label",`画像 ${tile.id+1}`);button.setAttribute("aria-pressed","false");const img=document.createElement("img");img.src="../"+tile.src;img.alt="";img.draggable=false;button.append(img);button.addEventListener("click",()=>{if(state!==STATES.CHALLENGE)return;if(selected.has(tile.id))selected.delete(tile.id);else selected.add(tile.id);button.setAttribute("aria-pressed",String(selected.has(tile.id)))});tiles.append(button)}}
function begin(){if(state===STATES.VERIFIED)return;if(state!==STATES.IDLE&&state!==STATES.FAILED&&state!==STATES.EXPIRED)return;if(state!==STATES.IDLE)setState(STATES.IDLE);setState(STATES.CHALLENGE);challenge=createChallenge();attempts=0;$("#challenge-title").textContent=t().title;$("#instruction").textContent=t().instruction(challenge.target);$("#feedback").textContent="";buildTiles();$("#challenge").hidden=false;root.classList.add("is-challenging");root.style.minHeight="0";$("#start").disabled=true;requestAnimationFrame(()=>{const panel=$(".challenge-dialog").getBoundingClientRect();root.style.minHeight=Math.ceil(panel.height+24)+"px";notifySize()});expiryTimer=setTimeout(expire,Math.max(0,challenge.expiresAt-Date.now()))}
function expire(){if(state!==STATES.CHALLENGE&&state!==STATES.VERIFIED)return;clearTimers();setState(STATES.EXPIRED);$("#feedback").textContent=t().expired;$("#start").disabled=false;$("#start .checkbox").classList.remove("checked");messenger.send("expired");status(t().expired);root.classList.remove("is-challenging");root.style.minHeight="74px";notifySize()}
function verify(){if(state!==STATES.CHALLENGE||!challenge)return;const result=checkAnswer(challenge,[...selected]);if(result.ok){clearTimeout(expiryTimer);setState(STATES.VERIFIED);$("#challenge").hidden=true;root.classList.remove("is-challenging");root.style.minHeight="74px";notifySize();$("#start .checkbox").classList.add("checked");status(t().success);const verificationId=globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random()}`;messenger.send("verified",{verificationId,timestamp:Date.now()});verifiedTimer=setTimeout(expire,5*60*1000);return}attempts++;if(result.reason==="expired")return expire();if(attempts>=3){setState(STATES.FAILED);$("#feedback").textContent=t().attempts;$("#start").disabled=false;messenger.send("failed",{reason:"attempt_limit"});status(t().attempts)}else{$("#feedback").textContent=t().failed;messenger.send("failed",{reason:"incorrect"})}}
function applySettings(next){if(["light","dark","auto"].includes(next.theme))settings.theme=next.theme;if(["ja","en"].includes(next.lang))settings.lang=next.lang;if(["compact","normal"].includes(next.size))settings.size=next.size;root.dataset.theme=settings.theme;root.dataset.size=settings.size;document.documentElement.lang=settings.lang;$("#description").textContent=t().checkbox;$("#verify").textContent=t().verify;$("#refresh").setAttribute("aria-label",t().refresh);$("#challenge-title").textContent=t().title;if(challenge&&state===STATES.CHALLENGE)$("#instruction").textContent=t().instruction(challenge.target)}
$("#start").addEventListener("click",begin);$("#verify").addEventListener("click",verify);
$("#refresh").addEventListener("click",()=>{if(state===STATES.CHALLENGE){clearTimeout(expiryTimer);setState(STATES.IDLE);begin()}else if(state===STATES.FAILED||state===STATES.EXPIRED)begin()});
messenger.listen(message=>{if(message.type==="bg:init")applySettings(message);if(message.type==="bg:reset")reset();if(message.type==="bg:resize")root.style.maxWidth="100%"});
applySettings(settings);setState(STATES.IDLE);status(t().idle);messenger.send("ready",{version:"0.4.0"});notifySize();if(params.get("mode")==="challenge")begin();
