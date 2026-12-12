/* Health Tracker v1.0.0 · all data stays on this device (encrypted IndexedDB) */
(()=>{
'use strict';
const VERSION='1.9.1';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const nf=n=>Math.round(n).toLocaleString('en-IN');
const H=3600e3,D=24*H;let VH=innerHeight;
const hour=()=>new Date().getHours();
const greetWord=()=>{const h=hour();return h<5?'Good night':h<12?'Good morning':h<17?'Good afternoon':'Good evening'};
function dur(ms){ms=Math.max(0,ms);const h=Math.floor(ms/H),d=Math.floor(h/24);if(h<1)return Math.floor(ms/60000)+'m';if(h<48)return h+'h '+Math.floor(ms%H/60000)+'m';if(d<60)return d+'d '+(h%24)+'h';return nf(d)+' days'}

/* ================= encrypted vault ================= */
const idb={db:null,
 open(){return new Promise((res,rej)=>{const r=indexedDB.open('health-tracker',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{this.db=r.result;res()};r.onerror=()=>rej(r.error)})},
 tx(mode,fn){return new Promise((res,rej)=>{const t=this.db.transaction('kv',mode),s=t.objectStore('kv'),q=fn(s);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})},
 get(k){return this.tx('readonly',s=>s.get(k))},put(k,v){return this.tx('readwrite',s=>s.put(v,k))},del(k){return this.tx('readwrite',s=>s.delete(k))}};
const te=new TextEncoder(),td=new TextDecoder();
let KEY=null,mem=false;
async function deviceKey(){let k=await idb.get('key');if(!k){k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await idb.put('key',k)}return k}
async function seal(key,obj){const iv=crypto.getRandomValues(new Uint8Array(12));return {iv,ct:new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(obj))))}}
async function open_(key,b){return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.iv},key,b.ct)))}
const DEF=()=>({v:1,name:'Sahil',age:33,quit:null,smokes:[],cravings:[],health:{days:{},last:0},intake:{water:{},caf:[]},journal:{},body:{},duties:[],heart:{bp:[],labs:[]},foods:null,mods:{},
 workouts:{rotation:['Push','Pull','Legs'],target:4,plans:null,sessions:[],draft:null},habits:null,seen:[],
 settings:{night:'auto',worker:'',token:'',waterGoal:3000,proteinGoal:130,bar:20,wakeBuf:90,dutyUtc:true,nudges:false},outbox:[],lastOpen:''});
let st=DEF();
let undoSnap=null,undoTimer=0;
function undo(label){const snap=JSON.stringify(st),t0=Date.now(),start=performance.now();setTimeout(()=>{const txt=toastAt>=start?toastEl.textContent:label;undoSnap={snap,t0};
 toastEl.innerHTML='';const sp=document.createElement('span');sp.textContent=txt;const b=document.createElement('button');b.textContent='Undo';b.onclick=e=>{e.stopPropagation();doUndo()};toastEl.append(sp,b);
 toastEl.classList.add('on','undo');refreshGlass();clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.classList.remove('on');undoSnap=null;setTimeout(()=>{if(!toastEl.classList.contains('on'))toastEl.classList.remove('undo')},350)},5000)},0)}
function doUndo(){if(!undoSnap)return;const cur=st.outbox||[],u=undoSnap;undoSnap=null;st=JSON.parse(u.snap);st.outbox=cur.filter(i=>i.t<u.t0);save();
 toastEl.classList.remove('undo');toastEl.textContent='Undone';clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),1400);tone(420,.04);
 closeSheet();sceneFromData();renderHome();if(typeof mkPlan==='function'&&st.workouts.plans){mkPlan();renderTrain()}}
let saveT=0;function save(){clearTimeout(saveT);saveT=setTimeout(saveNow,250)}
async function saveNow(){if(mem||!KEY)return;try{await idb.put('vault',await seal(KEY,st))}catch(e){console.error(e)}}
addEventListener('visibilitychange',()=>{if(document.hidden)saveNow();else{sync(false);tickHome();if(typeof S!=='undefined'&&S.view==='train')wake(true)}});
let WL=null;async function wake(on){try{if(on&&!WL&&'wakeLock' in navigator){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>{WL=null})}else if(!on&&WL){const w=WL;WL=null;await w.release()}}catch(e){}}
addEventListener('pagehide',saveNow);
async function loadVault(){try{await idb.open();KEY=await deviceKey();const v=await idb.get('vault');if(v){const d=await open_(KEY,v);st=Object.assign(DEF(),d);st.settings=Object.assign(DEF().settings,d.settings||{});st.workouts=Object.assign(DEF().workouts,d.workouts||{})}
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}catch(e){console.warn('Storage unavailable, running in memory',e);mem=true}}

/* ================= helpers ================= */
const toastEl=$('toast');let toastT=0;
let toastAt=0,undoT=0;
function toast(t){toastAt=performance.now();toastEl.classList.remove('undo');toastEl.textContent=t;toastEl.classList.add('on');refreshGlass();clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.classList.remove('on')},2600)}
const MV={"a/clear.jpg":"42747e4f","a/dawn.mp4":"37c50ef5","a/depth.jpg":"1cac5dcb","a/exercises.json":"3f860695","a/fly-lake-back.mp4":"93d89392","a/fly-lake.mp4":"cae6d476","a/fly-trail-back.mp4":"e3c94f98","a/fly-trail.mp4":"0dd0e3e2","a/haze.jpg":"16cfb2e7","a/home.mp4":"f87434e7","a/j01.jpg":"f3a0b762","a/j02.jpg":"abe17b23","a/j03.jpg":"7cf7fbf0","a/j04.jpg":"399643e0","a/j05.jpg":"814b7cc6","a/j06.jpg":"ae6fb8dd","a/j07.jpg":"2d34ea2d","a/j08.jpg":"7175c4b9","a/j09.jpg":"5e9ca7db","a/j10.jpg":"e941be2c","a/j11.jpg":"74bbe505","a/j12.jpg":"97e16d64","a/j13.jpg":"86fec365","a/j14.jpg":"9f4cef7f","a/j15.jpg":"167e396f","a/j16.jpg":"03e5bf37","a/j17.jpg":"f6a87982","a/j18.jpg":"dae135e0","a/j19.jpg":"e279cdfb","a/j20.jpg":"1012257f","a/j21.jpg":"319c0d06","a/j22.jpg":"d3ce07e2","a/j23.jpg":"d4b68ef7","a/j24.jpg":"f425dc14","a/j25.jpg":"cb6c74be","a/j26.jpg":"bdf1ce0a","a/j27.jpg":"8cad8dee","a/j28.jpg":"c685b2f8","a/j29.jpg":"0f634e5b","a/j30.jpg":"7303ff99","a/j31.jpg":"2126e111","a/j32.jpg":"5ca7f940","a/j33.jpg":"8fc65737","a/j34.jpg":"b8ea530f","a/j35.jpg":"438a331f","a/j36.jpg":"98167b64","a/lake.jpg":"8130c8fc","a/lake.mp4":"7ed54f02","a/lakeD.jpg":"845996f5","a/mid.jpg":"11c4f3ab","a/night.jpg":"5aa1f5d0","a/trail.jpg":"4b29071c","a/trail.mp4":"c88213c4","a/trailD.jpg":"795c717a","js/pdf/pdf.min.js":"96de3233","js/pdf/pdf.worker.min.js":"a53a71a2"};const mu=p=>p+(MV[p]?'?v='+MV[p]:'');
let ac=null,mg=null;function tone(f,v=.06){try{const vol=st&&st.settings&&st.settings.vol!=null?st.settings.vol:80;if(!vol)return;
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();const cp=ac.createDynamicsCompressor();cp.threshold.value=-14;cp.knee.value=10;cp.ratio.value=6;mg=ac.createGain();mg.connect(cp).connect(ac.destination)}
 if(ac.state==='suspended')ac.resume();mg.gain.value=vol/100*4.5;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(0,ac.currentTime);g.gain.linearRampToValueAtTime(v,ac.currentTime+.08);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+1.6);o.connect(g).connect(mg);o.start();o.stop(ac.currentTime+1.7)}catch(e){}}
function chord(){tone(392);setTimeout(()=>tone(494),130);setTimeout(()=>tone(587),260);setTimeout(()=>tone(784),420)}
function hold(el,ms,done,okText){if(!el)return;let t0=0,raf=0;const sp=el.querySelector('span'),txt=sp.textContent;
 const step=()=>{const k=Math.min((performance.now()-t0)/ms,1);el.style.setProperty('--p',k);if(k<1){raf=requestAnimationFrame(step);return}
  el.classList.add('ok');sp.textContent=okText||'Done';tone(660);setTimeout(()=>{el.classList.remove('ok');el.style.setProperty('--p',0);sp.textContent=txt},1500);done()};
 el.addEventListener('pointerdown',e=>{if(el.classList.contains('ok'))return;t0=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(step)});
 const stop=()=>{if(el.classList.contains('ok'))return;cancelAnimationFrame(raf);el.style.setProperty('--p',0)};
 ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,stop))}
function slider(el,done){const k=el.querySelector('.k'),fill=el.querySelector('i');let sx=0,on=false,max=0,x=0,fin=false;
 const start=cx=>{if(fin)return;on=true;sx=cx-x;max=el.clientWidth-60;k.style.transition='none';fill.style.transition='none'};
 const move=cx=>{if(!on)return;x=Math.min(Math.max(cx-sx,0),max);k.style.transform=`translateX(${x}px)`;fill.style.width=(x+55)+'px'};
 const end=()=>{if(!on)return;on=false;
  if(x>max*.85){fin=true;k.style.transition='transform .2s';k.style.transform=`translateX(${max}px)`;el.classList.add('ok');el.querySelector('span').textContent='Committed';chord();setTimeout(done,450)}
  else{x=0;k.style.transition='transform .35s cubic-bezier(.34,1.56,.64,1)';fill.style.transition='width .3s';k.style.transform='';fill.style.width=0}};
 el.addEventListener('touchstart',e=>start(e.touches[0].clientX),{passive:true});
 el.addEventListener('touchmove',e=>{if(on){e.preventDefault();move(e.touches[0].clientX)}},{passive:false});
 el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
 el.addEventListener('mousedown',e=>{start(e.clientX);const mm=ev=>move(ev.clientX),mu=()=>{end();removeEventListener('mousemove',mm);removeEventListener('mouseup',mu)};addEventListener('mousemove',mm);addEventListener('mouseup',mu)})}
function lens(c,mode){if(!c)return;let L=c.querySelector('.lens');if(!L){L=document.createElement('i');L.className='lens';if(c.classList.contains('dsel')){L.style.background='var(--gold)'}else if(!c.classList.contains('sol')){L.classList.add('glass');L.dataset.fix='2';L.dataset.r=c.classList.contains('seg')?'14':'21'}c.prepend(L)}
 const on=c.querySelector('button.on');if(!on)return;L.style.width=on.offsetWidth+'px';L.style.transform=`translateX(${on.offsetLeft}px)`;if(mode)L.className='lens '+mode;refreshGlass()}
function ranges(root){root.querySelectorAll('input[type=range]').forEach(r=>{const f=()=>r.style.setProperty('--v',(r.value-r.min)/(r.max-r.min)*100+'%');f();r.addEventListener('input',f)})}
function stepperHTML(id,val,unit){return `<div class="stepper" id="${id}"><button data-d="-1" aria-label="Less">−</button><b class="num"><span class="rv">${val}</span><small>${unit}</small></b><button data-d="1" aria-label="More">+</button></div>`}
function bindStepper(id,get,set,step=1,min=0,max=999,fmt){const el=$(id);if(!el)return;const rv=el.querySelector('.rv');
 const change=(dir,mult,fast)=>{const old=get();const v=Math.min(max,Math.max(min,+(old+step*mult*dir).toFixed(2)));if(v===old)return false;set(v);
  if(fast){rv.getAnimations&&rv.getAnimations().forEach(a=>a.cancel());rv.textContent=fmt?fmt(v):v;return true}
  tone(dir>0?560:480,.025);const out=rv.animate?rv.animate([{transform:'translateY(0)',opacity:1},{transform:`translateY(${-dir*70}%)`,opacity:0}],{duration:110,easing:'ease-in'}):null;
  const swapT=()=>{rv.textContent=fmt?fmt(v):v;rv.animate&&rv.animate([{transform:`translateY(${dir*70}%)`,opacity:0},{transform:'translateY(0)',opacity:1}],{duration:240,easing:'cubic-bezier(.34,1.56,.64,1)'})};out?out.onfinish=swapT:swapT();return true};
 el.querySelectorAll('button').forEach(b=>{const dir=+b.dataset.d;let t=0,iv=0,n=0,held=false;
  const stop=()=>{clearTimeout(t);clearTimeout(iv)};
  const tick=()=>{n++;const mult=n>28?5:n>14?2:1;if(!change(dir,mult,true)){stop();return}if(n%2===0)tone(dir>0?560:480,.012);iv=setTimeout(tick,Math.max(40,180-n*10))};
  b.addEventListener('pointerdown',()=>{held=false;n=0;stop();t=setTimeout(()=>{held=true;tick()},380)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,stop));
  b.addEventListener('contextmenu',e=>e.preventDefault());
  b.onclick=()=>{if(held){held=false;return}change(dir,1,false)}})}
const RO=new Map();function figure(svg,draw){if(!svg)return;const f=()=>{const W=svg.clientWidth,Hh=svg.clientHeight;if(W)svg.innerHTML=draw(W,Hh)};const ro=new ResizeObserver(f);ro.observe(svg);RO.set(svg,ro);f()}

/* ================= world: scroller ================= */
const scroller=$('scroller'),content=$('content');
const SC={y:0,v:0,drag:false,max:0,lock:'',sx:0,sy:0,y0:0,samples:[]};
const clampY=y=>Math.min(Math.max(y,0),SC.max);
function measure(){SC.max=Math.max(0,content.scrollHeight-(scroller.clientHeight||VH))}
new ResizeObserver(measure).observe(content);
function setScroll(y){scroller.scrollTop=y;SC.y=scroller.scrollTop}
function stepScroll(dt){if(SC.drag)return;const ms=dt*1000;
 if(SC.v){SC.y+=SC.v*ms;SC.v*=Math.pow(.9975,ms);if(Math.abs(SC.v)<.008)SC.v=0}
 if(SC.y<0||SC.y>SC.max){const tg=clampY(SC.y);SC.v*=Math.pow(.98,ms);SC.y+=(tg-SC.y)*Math.min(1,ms*.012);if(Math.abs(tg-SC.y)<.3){SC.y=tg;SC.v=0}}}

/* ================= world: WebGL scene with liquid glass ================= */
const S={clar:.4,warm:.7,t0:performance.now(),tx:0,ty:0,px:0,py:0,ph:0,vel:0,lastY:0,lastT:0,view:'home',cam:{z:1.32,fx:.5,fy:.16},wm:0,mode:'breathe',
 ov:{clar:null,warm:null,nt:null},night:0,ntv:0,pv:0,pT:0,pName:'',tz:0,legs:[],flv:0,flT:-1,fa:16,fc:0,dprCap:1.5,lastUp:0,lastPV:-1};
const cv=$('gl'),gl=cv.getContext('webgl',{antialias:false,powerPreference:'high-performance'});
const VS=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const FS=`precision highp float;varying vec2 v;
uniform sampler2D tC,tM,tH,tD,tJ,tW,tB,tBD,tN,tF;uniform vec2 uR,uTilt,uF;
uniform float uIA,uClar,uWarm,uT,uPh,uS,uZ,uJ,uDp,uN,uWm,uP,uNt,uFl;uniform vec4 uRc[16];uniform vec4 uRx[16];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
vec2 base(vec2 s){vec2 u=s;float sa=uR.x/uR.y;if(sa<uIA)u.x=(u.x-.5)*(sa/uIA)+.5;else u.y=(u.y-.5)*(uIA/sa)+.5;return (u-uF)/uZ+uF;}
vec2 par(vec2 u,float d){return u+uTilt*(d-.3)*.026-vec2(0.,uS*(d-.25)*.07);}
vec4 home(vec2 s,float cl,out vec2 uo){vec2 u=base(s);u=par(u,texture2D(tD,u).r);uo=u;
 vec3 C=texture2D(tC,u).rgb,M=texture2D(tM,u).rgb,H=texture2D(tH,u).rgb;
 vec3 c=cl<.5?mix(H,M,cl*2.):mix(M,C,cl*2.-1.);c=mix(c,texture2D(tN,u).rgb,uNt*(1.-uJ));c=mix(c,texture2D(tJ,u).rgb,uJ);
 return vec4(c,texture2D(tD,u).r);}
vec4 place(vec2 s,out vec2 uo){vec2 u=base(s);u=par(u,texture2D(tBD,u).r);uo=u;return vec4(texture2D(tB,u).rgb,texture2D(tBD,u).r);}
vec4 world0(vec2 s,float cl,out vec2 uo){if(uP<.002)return home(s,cl,uo);if(uP>.998)return place(s,uo);
 vec2 a,b;vec4 x=home(s,cl,a),y=place(s,b);uo=mix(a,b,uP);return mix(x,y,uP);}
vec4 world(vec2 s,float cl,out vec2 uo){vec2 b=base(s);vec4 f=vec4(texture2D(tF,b).rgb,.15);if(uFl>.998){uo=b;return f;}
 vec4 r=world0(s,cl,uo);if(uFl>.002){r=mix(r,f,uFl);uo=mix(uo,b,uFl);}return r;}
vec3 grade(vec3 c,vec2 u,float d,float cl){float far=1.-d;
 float f=fbm(u*vec2(2.2,5.)+vec2(uPh,uPh*.22)),f2=fbm(u*vec2(4.,9.)-vec2(uPh*1.6,0.));
 float smog=(1.-cl)*mix(far,1.,uWm*.6)*smoothstep(.25,.85,f)*.4*(1.+uWm*.9)*(1.-uJ*.7)*(1.-uFl*.6);
 float mist=smoothstep(.45,.95,f2)*far*smoothstep(.35,.6,1.-u.y)*.14;
 vec3 fc=mix(mix(vec3(.62,.58,.52),vec3(.93,.9,.84),cl),vec3(.2,.24,.32),uNt*(1.-uP));
 c=mix(c,fc,clamp(smog+mist,0.,.8));c=mix(c,fc*.92,(1.-cl)*uWm*.7);
 float day=1.-uNt*(1.-uP)*.8;
 float l=dot(c,vec3(.299,.587,.114));c=mix(c,mix(vec3(l),c,.62+.38*uWarm),day);
 c*=mix(vec3(1.),mix(vec3(.82,.88,.98),vec3(1.07,1.,.9),uWarm)*(.86+.18*uWarm),day);
 vec2 sp=u-vec2(.08,.63);sp.x*=uR.x/uR.y*1.4;
 return c+vec3(1.,.78,.5)*.2*uWarm*(.3+.7*cl)*day*(1.-uP*.6)*(1.-uFl)*exp(-length(sp)*3.2);}
float clr(vec2 s){return mix(uClar,texture2D(tW,s).r,uWm);}
float sdr(vec2 p,vec4 r,float rad){vec2 q=abs(p-r.xy)-r.zw+rad;return length(max(q,0.))+min(max(q.x,q.y),0.)-rad;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);
 float best=1e5,bk=1e5;vec4 R=vec4(0),X=vec4(0);
 for(int i=0;i<16;i++){if(float(i)>=uN)break;float s=sdr(p,uRc[i],uRx[i].x);float k=s<0.?s-uRx[i].w*1e4:s;if(k<bk){bk=k;best=s;R=uRc[i];X=uRx[i];}}
 vec3 c;vec2 u;
 if(best<0.&&X.y>.01){
  float rad=X.x;
  vec2 nr=normalize(vec2(sdr(p+vec2(1,0),R,rad)-sdr(p-vec2(1,0),R,rad),sdr(p+vec2(0,1),R,rad)-sdr(p-vec2(0,1),R,rad))+1e-5);
  float w=min(22.*uDp,min(R.z,R.w)),e=1.-clamp(-best/w,0.,1.),bend=e*e*e;
  vec2 q=p+nr*bend*w*1.1*X.y;q=mix(q,R.xy,.035*X.y);
  vec2 sv=vec2(q.x,uR.y-q.y)/uR,o=vec2(5.*uDp/uR.x,0.)*(.35+e);float cl=clr(sv);vec2 u2;
  vec4 g=world(sv,cl,u);c=vec3(world(sv+o,cl,u2).r,g.g,world(sv-o,cl,u2).b);
  c=grade(c,u,g.a,cl);
  c=mix(c,X.z>.5&&X.z<1.5?vec3(.32,.07,.05):vec3(.05,.06,.07),(X.z>1.5?.12:.44)*X.y);
  float lit=max(dot(nr,normalize(vec2(-.55,-.85))),0.);
  c+=vec3(1.)*(smoothstep(-2.5*uDp,0.,best)*(.18+.55*lit)+e*e*.05)*X.y;
  c+=vec3(1.)*smoothstep(-1.5*uDp,0.,best)*.06*X.y;
 }else{float cl=clr(v);vec4 g=world(v,cl,u);c=grade(g.rgb,u,g.a,cl);}
 c*=1.-uS*.18;
 vec2 qq=v-.5;c*=1.-dot(qq,qq)*.5;
 c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.028;
 gl_FragColor=vec4(c,1.);}`;
const U={},TEX={},IMG={},VID={};let dpr=1;
const RC=new Float32Array(64),RX=new Float32Array(64);
const wc=document.createElement('canvas');wc.width=180;wc.height=320;const wx=wc.getContext('2d');wx.fillStyle='#000';wx.fillRect(0,0,180,320);let wDirty=true;
function up(k,src){if(!gl)return;const [t,i]=TEX[k];gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)}catch(e){}}
function fallbackImg(name){const c=document.createElement('canvas');c.width=64;c.height=112;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,112);
 if(/D$|depth/.test(name)){g.addColorStop(0,'#000');g.addColorStop(1,'#fff')}else{g.addColorStop(0,'#3d5a78');g.addColorStop(.45,'#9aa7b0');g.addColorStop(.6,'#5d6658');g.addColorStop(1,'#2a2f27')}x.fillStyle=g;x.fillRect(0,0,64,112);c.naturalWidth=64;c.naturalHeight=112;return c}
function loadImg(name,cb){const im=new Image();let tries=0;im.onload=()=>{IMG[name]=im;cb&&cb(im)};
 im.onerror=()=>{if(++tries===1){im.src='a/'+name+'.jpg'}else{const f=fallbackImg(name);IMG[name]=f;cb&&cb(f)}};im.src=mu('a/'+name+'.jpg')}
function mkVideo(name,loop){const v=document.createElement('video');v.muted=true;v.loop=loop;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto';
 fetch(mu('a/'+name+'.mp4')).then(r=>{if(!r.ok)throw 0;return r}).catch(()=>fetch('a/'+name+'.mp4')).then(r=>r.blob()).then(b=>{v.src=URL.createObjectURL(b);v._ok=true;v.load()}).catch(()=>{});VID[name]=v;return v}
let homeLoaded=0,onHomeReady=null;
function initGL(){
 if(!gl){$('loader').remove();setTimeout(()=>onHomeReady&&onHomeReady(),50);return}
 document.documentElement.classList.add('gl');
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 ['tC','tM','tH','tD','tJ','tW','tB','tBD','tN','tF','uFl','uR','uTilt','uF','uIA','uClar','uWarm','uT','uPh','uS','uZ','uJ','uDp','uN','uWm','uP','uNt','uRc','uRx'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 ['tC','tM','tH','tD','tJ','tW','tB','tBD','tN','tF'].forEach((k,i)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([20,22,24,255]));
  [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(w=>gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(U[k],i);TEX[k]=[t,i]});
 gl.uniform1f(U.uIA,1080/1920);size();
 [['tC','clear'],['tM','mid'],['tH','haze'],['tD','depth']].forEach(([k,f])=>loadImg(f,im=>{up(k,im);homeLoaded++;$('lbar').style.width=(homeLoaded*25)+'%';
  if(homeLoaded===4){const L=$('loader');L.style.opacity=0;setTimeout(()=>L.remove(),900);afterHome();onHomeReady&&onHomeReady()}}));
}
const JN=36,jf=[];let jCur=-1;
function afterHome(){
 loadImg('night',im=>up('tN',im));['trail','trailD','lake','lakeD'].forEach(n=>loadImg(n));
 mkVideo('dawn',false);mkVideo('home',true).addEventListener('canplay',function(){this.play().catch(()=>{})},{once:true});
 ['fly-trail','fly-trail-back','fly-lake','fly-lake-back'].forEach(n=>mkVideo(n,false));mkVideo('trail',true);mkVideo('lake',true);
 addEventListener('touchstart',()=>{VID.home&&VID.home.play().catch(()=>{})},{once:true});
 setTimeout(()=>{for(let i=1;i<=JN;i++){const im=new Image();im.decoding='async';im.src=mu('a/j'+pad(i)+'.jpg');jf.push(im)}},1500)}
function size(){VH=cv.clientHeight||innerHeight;dpr=Math.min(devicePixelRatio||1,S.dprCap);cv.width=Math.round(innerWidth*dpr);cv.height=Math.round(VH*dpr);if(gl){gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(U.uR,cv.width,cv.height);gl.uniform1f(U.uDp,dpr)}measure()}
let glassEls=[];
function refreshGlass(){const sos=S.view==='sos';glassEls=[...document.querySelectorAll('.glass[data-fix]'),...document.querySelectorAll('.glass:not([data-fix])')].filter(el=>!el.closest('#content')&&(sos||!el.closest('#v-sos')));glassEls.forEach(el=>el._inC=!!el.closest('#content'))}
function glassRects(){let n=0;const ca=+getComputedStyle(content).opacity;
 for(const el of glassEls){if(n>=16)break;if(el.dataset.ifon&&!el.classList.contains('on'))continue;const a=(el._a===undefined?1:el._a)*(el._inC?ca:1);if(a<.02)continue;const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>VH)continue;
  const rad=el.dataset.r==='full'?Math.min(r.width,r.height)/2:(+el.dataset.r||20);
  RC.set([(r.left+r.width/2)*dpr,(r.top+r.height/2)*dpr,r.width/2*dpr,r.height/2*dpr],n*4);
  RX.set([rad*dpr,a,el.dataset.tint==='sos'?1:el.dataset.r==='full'?2:0,+(el.dataset.fix||0)],n*4);n++}
 return n}
let cards=[];const revealed=new Set();
function stepReveal(){for(const c of cards){if(c._a>=1||c.offsetParent===null)continue;const r=c.getBoundingClientRect();if(!c._go&&r.top<VH*.94)c._go=1;
 if(c._go){c._a=Math.min(1,c._a+.035);const k=1-Math.pow(1-c._a,3);c.style.opacity=k;c.style.transform=k<1?`translateY(${(1-k)*34}px) scale(${.97+.03*k})`:'';if(c._a>=1&&c.dataset.id)revealed.add(c.dataset.id)}}}
const TW=[];function tween(o,k,a,b,d,cb){for(let i=TW.length-1;i>=0;i--)if(TW[i].o===o&&TW[i].k===k)TW.splice(i,1);TW.push({o,k,a,b,d,t:0,cb})}
function stepTween(dt){for(let i=TW.length-1;i>=0;i--){const w=TW[i];w.t+=dt;const k=Math.min(w.t/w.d,1),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;w.o[w.k]=w.a+(w.b-w.a)*e;if(k>=1){TW.splice(i,1);w.cb&&w.cb()}}}
const PLACE={home:'',train:'trail',sos:''};
const VIEWS={home:{z:1,fx:.5,fy:.36},train:{z:1.03,fx:.5,fy:.5},sos:{z:1.02,fx:.5,fy:.5}};
const LEG={trail:['fly-trail-back','fly-trail'],lake:['fly-lake-back','fly-lake']};
function legsFor(f,t){const L=[];if(f)L.push(LEG[f][0]);if(t)L.push(LEG[t][1]);return L}
function landAt(name){if(name&&IMG[name]&&IMG[name+'D']){up('tB',IMG[name]);up('tBD',IMG[name+'D']);S.pName=name;S.pv=1;S.pT=1}else{S.pName='';S.pv=0;S.pT=0}
 ['trail','lake'].forEach(n=>{const v=VID[n];if(!v)return;if(n===name)v.play().catch(()=>{});else v.pause()});
 setTimeout(()=>{if(!$('mo').classList.contains('on'))content.style.opacity=1},120)}
function fly(legs){S.legs=legs.map(k=>({k}));S.flT=-1}
const J=$('journey'),pin=$('pin');let lastV=-1,msEls=[];
function frame(now){
 const t=(now-S.t0)/1000,dt=Math.min((now-(S.lastT||now))/1000,.05);S.lastT=now;
 SC.y=scroller.scrollTop;stepTween(dt);
 S.fa=S.fa*.95+dt*1000*.05;if(++S.fc>90&&S.fa>21&&S.dprCap>1){S.fc=0;S.dprCap=1;size()}
 const y=SC.y,dy=Math.abs(y-S.lastY);S.lastY=y;S.vel+=(Math.min(dy,80)-S.vel)*.15;
 S.ph+=dt*.018+S.vel*.0006;
 S.tx+=(Math.sin(t*.21)*.6+S.px*.9-S.tx)*.04;S.ty+=(Math.cos(t*.17)*.4+S.py*.6-S.ty)*.04;
 const home=S.view==='home',a=Math.min(Math.max(y,0)/VH,1);
 let e=0,p=0;
 if(home){const jr=J.getBoundingClientRect(),jh=jr.height,rel=-jr.top;
  e=Math.min(Math.max(1+rel/VH,0),1);p=Math.min(Math.max(rel/(jh-VH),0),1);
  $('pg').style.width=(p*100)+'%';const k=Math.min(msEls.length-1,Math.floor(p*msEls.length*.999));
  msEls.forEach((el,i)=>{const on=i===k&&rel>-VH*.4?1:0;el._a+=(on-el._a)*.12;if(el._a<.01)el._a=0;el.style.opacity=el._a;el.style.transform=`translateY(${(1-el._a)*18}px)`})}
 stepReveal();if(home){const cue=document.querySelector('.cue');if(cue)cue.style.opacity=Math.max(0,1-y/80)}
 const want=PLACE[S.view];
 if(S.legs.length){const L=S.legs[0],v=VID[L.k];
  if(!L.st){L.st=now;try{v.currentTime=0}catch(er){}v.play().catch(()=>{})}
  if(v.readyState>=2&&v.currentTime>0&&v.currentTime!==S.flT){S.flT=v.currentTime;up('tF',v);L.got=1}
  if(L.got)S.flv=Math.min(1,S.flv+dt*4);
  const end=(v.ended||(v.duration&&v.currentTime>=v.duration-.06))&&L.got;
  if(end||now-L.st>7000){v.pause();S.legs.shift();if(!S.legs.length)landAt(want)}}
 else{S.flv=Math.max(0,S.flv-dt*1.6);
  if(want!==S.pName){S.pT=0;if(S.pv<.01){if(want){if(IMG[want]&&IMG[want+'D'])landAt(want)}else S.pName=''}}else S.pT=want?1:0;
  S.pv+=(S.pT-S.pv)*.028*(dt*60);if(Math.abs(S.pT-S.pv)<.002)S.pv=S.pT}
 const still=S.vel<1&&!S.legs.length,upOk=still&&now-S.lastUp>70;
 if(gl&&upOk){const hv=VID.home;if(S.pv<.5&&hv&&hv.readyState>=2&&!hv.paused&&hv.currentTime!==lastV&&homeLoaded>=4){S.lastUp=now;lastV=hv.currentTime;up('tC',hv)}
  else if(S.pName&&S.pv>.5){const pv=VID[S.pName];if(pv&&pv.readyState>=2&&!pv.paused&&pv.currentTime!==S.lastPV){S.lastUp=now;S.lastPV=pv.currentTime;up('tB',pv)}}}
 const nt=st.settings.night==='auto'?S.night:st.settings.night==='night'?1:0;S.ntv+=(nt-S.ntv)*.05;
 const tg=VIEWS[S.view],cm=S.cam,kz=.05;cm.z+=(tg.z-cm.z)*kz;cm.fx+=(tg.fx-cm.fx)*kz;cm.fy+=(tg.fy-cm.fy)*kz;
 S.wm+=((S.view==='sos'&&S.mode==='wipe'?1:0)-S.wm)*.08;
 const push=1+.22*Math.sin(Math.PI*Math.min(S.pv,1-S.pv)),fl=S.flv;
 const zoom=(cm.z*push*(1+(home?.17*a*(1-e)+.06*p*e:.05*a)))*(1-fl)+fl;
 const clar=S.clar+(Math.max(p,.45)-S.clar)*e,warm=S.warm+((.4+.6*p)-S.warm)*e;
 if(gl){
  if(e>0&&jf.length){const k=Math.round(p*(JN-1)),im=jf[k];if(k!==jCur&&im.complete&&im.naturalWidth){jCur=k;up('tJ',im)}}
  if(wDirty&&S.wm>.01){up('tW',wc);wDirty=false}
  gl.uniform1f(U.uT,t);gl.uniform1f(U.uPh,S.ph);gl.uniform1f(U.uS,home?a*(1-e):a*.4);gl.uniform1f(U.uZ,zoom);gl.uniform2f(U.uF,cm.fx,cm.fy);
  gl.uniform1f(U.uJ,jCur<0?0:e);gl.uniform1f(U.uClar,S.ov.clar??clar);gl.uniform1f(U.uWarm,S.ov.warm??warm);gl.uniform1f(U.uWm,S.wm);gl.uniform2f(U.uTilt,S.tx,S.ty);
  gl.uniform1f(U.uP,S.pv);gl.uniform1f(U.uFl,fl);gl.uniform1f(U.uNt,(S.ov.nt??S.ntv)*(1-e));
  const n=glassRects();gl.uniform1f(U.uN,n);gl.uniform4fv(U.uRc,RC);gl.uniform4fv(U.uRx,RX);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }
 if(S.view==='sos')sosTick(now);
 requestAnimationFrame(frame);
}
addEventListener('pointermove',e=>{S.px=e.clientX/innerWidth*2-1;S.py=e.clientY/VH*2-1},{passive:true});

/* ================= navigation and sheet ================= */
const scrollMem={home:0,train:0};
function go(v){if(v===S.view)return;const old=S.view;if(S.view!=='sos')scrollMem[S.view]=SC.y;closeSheet();S.vel=60;
 if(v==='sos')S.prev=S.view;
 if(v!=='sos')document.querySelectorAll('#content .view').forEach(el=>el.classList.toggle('on',el.id==='v-'+v));
 $('v-sos').classList.toggle('on',v==='sos');scroller.style.visibility=v==='sos'?'hidden':'';
 wake(v==='train');const from=S.pName,to=PLACE[v];document.body.classList.toggle('hide-nav',v==='sos');S.view=v;
 if(from!==to&&gl&&v!=='sos'&&old!=='sos'){const legs=legsFor(from,to);if(legs.length&&legs.every(k=>VID[k]&&VID[k]._ok)&&(!to||(IMG[to]&&IMG[to+'D']))){fly(legs);if(v!=='sos')content.style.opacity=0}}
 if(v==='sos'){sosReset();refreshGlass();return}
 document.querySelectorAll('.tab button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));lens(document.querySelector('.tab'));
 if(v==='train')renderTrain();if(v==='home')renderHome();refreshGlass();setScroll(scrollMem[v]||0)}
document.querySelectorAll('.tab button').forEach(b=>b.onclick=()=>go(b.dataset.v));
let sosHold=0,radialOpen=false;
$('sos').addEventListener('pointerdown',()=>{clearTimeout(sosHold);sosHold=setTimeout(openRadial,420)});
['pointerup','pointerleave','pointercancel'].forEach(ev=>$('sos').addEventListener(ev,()=>clearTimeout(sosHold)));
$('sos').onclick=()=>{if(radialOpen)return;go('sos')};
$('sos').addEventListener('contextmenu',e=>e.preventDefault());
const sheet=$('sheet');
function openSheet(html){sheet.innerHTML=html;sheet.classList.add('open');if(!$('mo').classList.contains('on'))content.style.opacity=.2;sheet.scrollTop=0;ranges(sheet);refreshGlass()}
function closeSheet(){if(!sheet.classList.contains('open'))return;sheet.classList.remove('open');if(!$('mo').classList.contains('on')&&!S.legs.length)content.style.opacity=1}
document.addEventListener('pointerdown',e=>{if(sheet.classList.contains('open')&&!sheet.contains(e.target)&&!e.target.closest('[data-keep]'))closeSheet()});

/* ================= moments ================= */
function moment(o){const m=$('mo');$('mok').textContent=o.kicker||'';$('mob').innerHTML=esc(o.big)+(o.small?`<small>${esc(o.small)}</small>`:'');$('mos').textContent=o.sub||'';$('mod').textContent=o.detail||'';$('moc').textContent=o.btn||'Continue';
 closeSheet();m.className='mo on '+(o.type||'');void m.offsetWidth;m.classList.add('play');document.body.classList.add('hide-nav');content.style.opacity=0;refreshGlass();chord();o.scene&&o.scene();
 $('moc').onclick=()=>{m.className='mo';document.body.classList.toggle('hide-nav',S.view==='sos');content.style.opacity=1;refreshGlass();o.end&&o.end();o.onClose&&o.onClose()}}
const MSL=[[1,'1','day','Carbon monoxide has cleared from your blood.'],[3,'3','days','Nicotine is out of your system. Cravings often peak around now, then ease.'],[7,'1','week','Taste and smell are sharpening.'],[14,'2','weeks','Circulation is improving.'],[30,'1','month','Lung function is rising and exercise is getting easier.'],[90,'3','months','Your lungs are working noticeably better.'],[180,'6','months','Coughing and breathlessness keep easing.'],[365,'1','year',"Excess risk of heart disease is about half a smoker's."]];
function milestone(m){const q=st.quit,cig=m[0]*q.cpd,sv=cig*q.price/q.pack;
 moment({kicker:'You are smoke-free for',big:m[1],small:m[2],sub:m[3],detail:`${nf(cig)} cigarettes not smoked · ${inr(sv)} saved`,
  scene:()=>{tween(S.ov,'clar',Math.max(S.clar-.35,0),1,2.2);tween(S.ov,'warm',S.warm,1,2.2)},
  end:()=>{tween(S.ov,'clar',1,S.clar,1.2,()=>S.ov.clar=null);tween(S.ov,'warm',1,S.warm,1.2,()=>S.ov.warm=null)}})}
function checkMilestones(){const q=quitStats();if(!q||q.pre||$('mo').classList.contains('on'))return;const reached=MSL.filter(m=>q.freeDays>=m[0]&&!st.seen.includes(m[0]));if(!reached.length)return;
 reached.forEach(m=>st.seen.push(m[0]));save();milestone(reached[reached.length-1])}
function morning(){const sc=scores(),nt=st.settings.night==='auto'?S.night:st.settings.night==='night'?1:0;S.cam={z:1.32,fx:.5,fy:.16};
 const dawn=!nt&&S.view==='home'&&VID.dawn&&VID.dawn._ok;if(dawn)fly(['dawn']);
 const q=quitStats();let o;
 if(sc&&sc.recovery!=null){const r=sc.recovery,vd=verdict(r);o={big:r,small:'%',sub:vd[0],detail:vd[1]}}
 else if(q&&!q.pre)o={big:Math.floor(q.freeDays),small:Math.floor(q.freeDays)===1?'day':'days',sub:'smoke-free',detail:'Connect Apple Health in Settings to add your recovery score.'};
 else if(q&&q.pre)o={big:Math.max(0,Math.ceil(q.countdown/D)),small:'days',sub:'until your quit day',detail:`Today's target: ${q.target} cigarettes or fewer.`};
 else return;
 moment(Object.assign(o,{kicker:greetWord()+', '+st.name,btn:'Start the day',onClose:checkMilestones,scene:()=>{if(!dawn)tween(S.ov,'nt',1,nt,3.2,()=>S.ov.nt=null)}}))}

/* ================= quit plan ================= */
function quitStats(now=Date.now()){const q=st.quit;if(!q)return null;const per=q.price/q.pack;
 if(now<q.date){const td=dayKey(),n=st.smokes.filter(s=>dayKey(new Date(s.t))===td).length;const total=Math.max(1,(q.date-(q.start||now))/D),left=(q.date-now)/D;
  return {pre:true,countdown:q.date-now,today:n,target:Math.max(0,Math.round(q.cpd*Math.min(1,left/total)))}}
 const slips=st.smokes.filter(s=>s.t>=q.date),span=now-q.date,last=slips.length?slips[slips.length-1].t:q.date;
 const expected=span/D*q.cpd,avoided=Math.max(0,expected-slips.length),slipDays=new Set(slips.map(s=>dayKey(new Date(s.t)))).size;
 return {pre:false,span,streak:now-last,avoided,saved:avoided*per,slips:slips.length,pct:expected>0?avoided/expected:1,freeDays:Math.max(0,span/D-slipDays*.5),recentSlip:now-last<D&&slips.length>0}}
function sceneFromData(){const q=quitStats();let c=.4;
 if(q&&q.pre)c=.22;else if(q){c=.25+.75*Math.cbrt(Math.min(q.freeDays,365)/365);if(q.recentSlip)c*=.85}
 S.clar=c;const sc=scores();S.warm=sc&&sc.recovery!=null?.25+.75*sc.recovery/100:.7}
function openQuit(){const q=st.quit||{date:Date.now(),cpd:10,pack:20,price:340};const loc=new Date(q.date-new Date(q.date).getTimezoneOffset()*60000).toISOString().slice(0,16);
 let cpd=q.cpd,pk=q.pack;
 $('onbp').innerHTML=`<h2>${st.quit?'Your quit plan':'Pick your quit day'}</h2><p>Choose the moment you stop. Still cutting down? Pick a day ahead and the app tapers you to it, one day at a time.</p>
 <label class="note" style="display:block;margin-top:16px">Quit date and time</label><input type="datetime-local" class="field" id="qd" value="${loc}">
 <div class="frow" style="margin-top:12px"><div><label class="note">Cigarettes a day now</label>${stepperHTML('s-cpd',cpd,'a day')}</div><div><label class="note">Per pack</label>${stepperHTML('s-pk',pk,'per pack')}</div></div>
 <label class="note" style="display:block;margin-top:12px">Pack price (₹)</label><input class="field" id="qp" inputmode="decimal" value="${q.price}">
 <div class="slide" id="qslide"><i></i><div class="k">→</div><span>Slide to commit</span></div><button class="sbtn" id="qcancel">${st.quit?'Cancel':'Set up later'}</button>`;
 $('onb').classList.add('on');refreshGlass();
 bindStepper('s-cpd',()=>cpd,v=>cpd=v,1,1,80);bindStepper('s-pk',()=>pk,v=>pk=v,1,5,40);
 $('qcancel').onclick=()=>{$('onb').classList.remove('on');refreshGlass();if(!st.quit)toast('You can set your quit day from Home anytime')};
 slider($('qslide'),()=>{const d=new Date($('qd').value).getTime()||Date.now();const price=Math.max(1,+$('qp').value||340);
  const keepStart=st.quit&&st.quit.start||Date.now();if(!st.quit||st.quit.date!==d)st.seen=[];st.quit={date:d,cpd,pack:pk,price,start:keepStart};save();
  $('onb').classList.remove('on');refreshGlass();renderHome();toast(d>Date.now()?'Quit day set. Tapering starts now.':'Your smoke-free clock is running.')})}
function logSmoke(){undo('Cigarette logged');const q=quitStats();st.smokes.push({t:Date.now()});save();const n=st.smokes.filter(x=>dayKey(new Date(x.t))===dayKey()).length;
 if(q&&!q.pre)toast(`Logged. One slip doesn't undo ${Math.floor(q.freeDays)} days.`);else toast(`Logged · ${n} today`);renderHome();openTrigger(st.smokes[st.smokes.length-1])}
function logEarlier(){const loc=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16);let n=1;
 openSheet(`<h3>Log earlier cigarettes</h3><p>When</p><input class="field" type="datetime-local" id="et" value="${loc(Date.now()-3600000)}" max="${loc(Date.now())}"><div class="frow"><div><p>How many</p>${stepperHTML('en',1,'')}</div><div></div></div><p>What set it off (optional)</p><div class="chips" id="trig">${TRIG.map(t=>`<button>${t}</button>`).join('')}</div><button class="sbtn pri" id="esave">Save</button><button class="sbtn" id="stc">Cancel</button>`);
 bindStepper('en',()=>n,v=>{n=v},1,1,30);sheet.querySelectorAll('#trig button').forEach(b=>b.onclick=()=>b.classList.toggle('on'));$('stc').onclick=closeSheet;
 $('esave').onclick=()=>{const t=new Date($('et').value).getTime();if(!t||t>Date.now()){toast('Pick a time in the past');return}undo('Logged');const trig=[...sheet.querySelectorAll('#trig .on')].map(b=>b.textContent);
  for(let i=0;i<n;i++)st.smokes.push(Object.assign({t:t-i*60000},trig.length?{trig}:{}));st.smokes.sort((a,b)=>a.t-b.t);save();closeSheet();toast(`Logged ${n} earlier`);sceneFromData();renderHome()}}
function openTrigger(entry){openSheet(`<h3>What set it off?</h3><p>Knowing your triggers shows your danger hours.</p><div class="chips" id="trig">${TRIG.map(t=>`<button>${t}</button>`).join('')}</div><button class="sbtn pri" id="tsave">Save</button>`);
 sheet.querySelectorAll('#trig button').forEach(b=>b.onclick=()=>b.classList.toggle('on'));$('tsave').onclick=()=>{undo('Trigger saved');entry.trig=[...sheet.querySelectorAll('#trig .on')].map(b=>b.textContent);save();closeSheet();renderHome()}}
const TRIG=['Coffee','Stress','Driving','Social','Boredom','After a meal','Layover','Alcohol'];

/* ================= Apple Health: scores and sync ================= */
function badNight(d){return !d||(d.sleep_min!=null&&d.sleep_min<90)||(d.hrv!=null&&(d.hrv<8||d.hrv>220))||(d.rhr!=null&&(d.rhr<32||d.rhr>110))}
function scores(){const ks=Object.keys(st.health.days).sort();if(!ks.length)return null;for(let i=ks.length-1,n=0;i>=0&&n<3;i--,n++){const sd=scoreDay(ks[i]);if(sd){sd.skipped=n;return sd}}return null}
function scoreDay(last){const ks=Object.keys(st.health.days).sort(),d=st.health.days[last];if(!d||badNight(d))return null;
 const dis=disrupted(),base=ks.filter(k=>k<last&&!dis.has(k)&&!badNight(st.health.days[k])).slice(-30).map(k=>st.health.days[k]);
 const med=a=>{const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
 const z=(key,val)=>{const xs=base.map(b=>b[key]).filter(x=>x!=null&&!isNaN(x));if(xs.length<3||val==null)return 0;const m=med(xs),mad=med(xs.map(x=>Math.abs(x-m)))*1.4826||Math.max(1,Math.abs(m)*.05);return Math.max(-2.5,Math.min(2.5,(val-m)/mad))};
 const need=480,slp=d.sleep_min!=null?Math.min(1,d.sleep_min/need):null,stg=d.sleep_min&&d.deep_min!=null&&d.rem_min!=null?Math.min(1,(d.deep_min+d.rem_min)/d.sleep_min/.4):null;
 const sleepScore=slp==null?null:Math.round(100*(.8*slp+.2*(stg??slp)));
 const comp=.45*z('hrv',d.hrv)-.35*z('rhr',d.rhr)-.1*z('resp',d.resp)+.2*((sleepScore??80)-80)/20;
 const recovery=(d.hrv==null&&d.rhr==null)||base.length<3?null:Math.round(Math.max(1,Math.min(99,100/(1+Math.exp(-1.7*comp)))));
 const {load,z2}=loadOf(d);
 const avg=key=>{const xs=base.map(b=>b[key]).filter(x=>x!=null);return xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null};
 return {date:last,isToday:last===dayKey(),dis:dis.has(last),d,recovery,sleepScore,load,z2,base:base.length,avgHrv:avg('hrv'),avgRhr:avg('rhr')}}
let RB={k:'',rhr:60,mx:0};function restBase(){const ks=Object.keys(st.health.days).sort(),key=ks.length+(ks[ks.length-1]||'');if(RB.k===key)return RB;
 const r=ks.slice(-30).map(k=>st.health.days[k]).filter(d=>!badNight(d)&&d.rhr).map(d=>d.rhr).sort((a,b)=>a-b),mh=Math.max(0,...ks.slice(-90).flatMap(k=>(st.health.days[k].workouts||[]).map(w=>w.max_hr||0)));
 RB={k:key,rhr:r.length?r[r.length>>1]:60,mx:Math.max(208-.7*st.age,Math.min(mh,220))};return RB}
function loadOf(d){const B=restBase(),rhr=B.rhr,mx=B.mx;let trimp=0,z2=0;
 (d.workouts||[]).forEach(w=>{if(!w.min)return;const hr=w.avg_hr||rhr+(mx-rhr)*.55,r=Math.max(0,Math.min(1,(hr-rhr)/(mx-rhr)));trimp+=w.min*r*.64*Math.exp(1.92*r);if(hr>=mx*.6&&hr<=mx*.72)z2+=w.min});
 if(!trimp&&d.energy)trimp=d.energy/8;return {load:Math.round(21*(1-Math.exp(-trimp/110))*10)/10,z2}}
function verdict(r){return r>66?['Recovered. Good day to push.','Load target today 12 to 16.']:r>33?['Steady. Train, but keep it moderate.','Load target today 9 to 12.']:['Run down. Make today a recovery day.','Load target today 5 to 8. Walk, mobility, sleep.']}
async function api(path,opt={}){const s=st.settings;const r=await fetch(s.worker.replace(/\/$/,'')+path,Object.assign({},opt,{headers:{'Authorization':'Bearer '+s.token,'Content-Type':'application/json'}}));if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
let syncing=false;
async function sync(manual){if(!st.settings.worker||!st.settings.token){if(manual)toast('Add your Worker URL and token first');return}if(syncing)return;syncing=true;
 try{const r=await api('/in');let n=0;const keys=[];for(const it of (r.items||[])){try{n+=mergeHealth(typeof it.body==='string'?JSON.parse(it.body):it.body)}catch(e){}keys.push(it.key)}
  if(keys.length)await api('/ack',{method:'POST',body:JSON.stringify({keys})});
  await flushOutbox();pushNudges();st.health.last=Date.now();save();if(manual)toast(n?`Synced ${n} day${n>1?'s':''} from Apple Health`:'Up to date');if(n){sceneFromData();renderHome()}}
 catch(e){if(manual)toast('Sync failed · '+e.message)}finally{syncing=false}}
async function flushOutbox(){if(!st.outbox.length||!st.settings.worker||!st.settings.token)return;try{await api('/out',{method:'POST',body:JSON.stringify({items:st.outbox})});st.outbox=[];save()}catch(e){}}
function outbox(item){st.outbox.push(Object.assign({t:Date.now()},item));save();flushOutbox()}
function mergeHealth(body){const days=normalize(body);let n=0;days.forEach(d=>{if(!d||!d.date)return;const k=String(d.date).slice(0,10);const o={};
 for(const [key,val] of Object.entries(d)){if(key==='date')continue;if(key==='workouts'){o.workouts=val;continue}const x=+val;if(!isNaN(x)&&val!==''&&val!=null)o[key]=Math.round(x*10)/10}
 st.health.days[k]=Object.assign(st.health.days[k]||{},o);n++});return n}
function normalize(b){if(!b)return [];if(Array.isArray(b))return b.flatMap(normalize);if(b.days)return b.days;if(b.date&&!b.data)return [b];
 const out={},get=k=>out[k]=out[k]||{date:k};
 for(const m of ((b.data&&b.data.metrics)||b.metrics||[])){const nm=String(m.name||'').toLowerCase();
  for(const p of (m.data||[])){const k=String(p.date||p.startDate||'').slice(0,10);if(!k)continue;const o=get(k),q=+p.qty;
   if(nm.includes('resting_heart'))o.rhr=q;else if(nm.includes('vo2'))o.vo2=q;else if(nm.includes('variability'))o.hrv=q;else if(nm.includes('respiratory'))o.resp=q;
   else if(nm.includes('step'))o.steps=(o.steps||0)+q;else if(nm.includes('active_energy'))o.energy=(o.energy||0)+(String(m.units).toLowerCase()==='kj'?q/4.184:q);
   else if(nm.includes('sleep')){const hm=x=>x==null?undefined:+x*60;o.sleep_min=hm(p.totalSleep??p.asleep??p.qty);if(p.deep!=null)o.deep_min=hm(p.deep);if(p.rem!=null)o.rem_min=hm(p.rem)}}}
 for(const w of ((b.data&&b.data.workouts)||b.workouts||[])){const k=String(w.start||w.date||'').slice(0,10);if(!k)continue;const o=get(k);o.workouts=o.workouts||[];
  const du=+(w.duration||w.min||0);o.workouts.push({type:w.name||w.type||'Workout',min:Math.round(du>600?du/60:du),avg_hr:+((w.avgHeartRate&&w.avgHeartRate.qty)||w.avg_hr||0)||null,kcal:+((w.activeEnergyBurned&&w.activeEnergyBurned.qty)||w.kcal||0)||null})}
 return Object.values(out)}

/* ================= fuel ================= */
function cafNow(){const h=st.quit&&Date.now()>st.quit.date?5:3.5,now=Date.now();return st.intake.caf.filter(c=>now-c.t<48*H).reduce((a,c)=>a+c.mg*Math.pow(.5,(now-c.t)/(h*H)),0)}
function cafLine(){const mg=cafNow(),h=st.quit&&Date.now()>st.quit.date?5:3.5;if(mg<5)return 'No caffeine in your system.';
 let s=`About ${nf(mg)} mg in your system now.`;if(mg>50){const t=new Date(Date.now()+h*Math.log2(mg/50)*H);s+=` Below 50 mg around ${t.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}.`}
 if(st.quit&&Date.now()>st.quit.date)s+=' After quitting, caffeine lingers longer than it used to.';return s}
function waterToday(){return st.intake.water[dayKey()]||0}
function bindWater(){const el=$('liq');if(!el)return;let iv=0,add=0;const fill=el.querySelector('i'),lab=el.querySelector('b');
 const show=()=>{const v=waterToday()+add;fill.style.width=Math.min(100,v/st.settings.waterGoal*100)+'%';lab.textContent=nf(v)+' ml'};show();
 el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);add=0;clearInterval(iv);iv=setInterval(()=>{add+=50;show();if(add%250===0)tone(500+add/5,.03)},110)});
 const stop=()=>{clearInterval(iv);if(!add)return;undo('Water logged');const k=dayKey();st.intake.water[k]=(st.intake.water[k]||0)+add;outbox({type:'water',ml:add});toast(`+${add} ml water`);add=0;save();show()};
 ['pointerup','pointercancel'].forEach(ev=>el.addEventListener(ev,stop))}


/* ================= protein and daily stack ================= */
function ensureHabits(){if(!st.habits)st.habits={items:[{id:'multi',n:'Multivitamin'},{id:'vitd',n:'Vitamin D'},{id:'omega',n:'Omega-3'},{id:'creatine',n:'Creatine 5 g'},{id:'stretch',n:'Stretch 10 min'},{id:'steps',n:'8,000 steps'}],log:{}};return st.habits}
const proteinToday=()=>(st.intake.protein||{})[dayKey()]||0;
function addProtein(g){undo(g>0?`+${g} g protein`:'Protein removed');st.intake.protein=st.intake.protein||{};const k=dayKey(),v=Math.max(0,(st.intake.protein[k]||0)+g);const real=v-(st.intake.protein[k]||0);st.intake.protein[k]=v;if(real>0)outbox({type:'protein',g:real});save()}
function habitStreak(id){const L=ensureHabits().log;let n=0,d=new Date();if(!(L[dayKey(d)]||[]).includes(id))d=new Date(+d-D);while((L[dayKey(d)]||[]).includes(id)){n++;d=new Date(+d-D)}return n}
function toggleHabit(id){undo('Stack updated');const H=ensureHabits(),k=dayKey(),a=H.log[k]=H.log[k]||[];const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);save();
 if(i<0){tone(620,.04);if(H.items.every(it=>a.includes(it.id))){let n=0,d=new Date();while(H.items.every(it=>(H.log[dayKey(d)]||[]).includes(it.id))){n++;d=new Date(+d-D)}setTimeout(()=>{chord();toast(`Full stack · ${n} day${n>1?'s':''} in a row`)},200)}}}
function habitWeek(){const H=st.habits;if(!H||!Object.keys(H.log).length)return null;let tot=0,done=0;const miss={};
 for(let i=0;i<7;i++){const k=dayKey(new Date(Date.now()-i*D)),a=H.log[k]||[];H.items.forEach(it=>{tot++;if(a.includes(it.id))done++;else miss[it.n]=(miss[it.n]||0)+1})}
 const top=Object.entries(miss).sort((a,b)=>b[1]-a[1])[0];return `Daily stack: ${Math.round(done/tot*100)}% done this week.`+(top&&top[1]>=3?` Most missed: ${top[0]}.`:'')}
function editHabits(){const H=ensureHabits();const draw=()=>{openSheet(`<h3>Daily stack</h3><p>Supplements and habits you want to tick off each day.</p>${H.items.map((it,i)=>`<div class="opt"><span style="color:var(--ink);font-size:15px">${esc(it.n)}</span><button class="chips" data-i="${i}" style="margin:0;color:var(--bad)">Remove</button></div>`).join('')}
  <input class="field" id="hn" placeholder="Add, e.g. Magnesium or 20 min walk"><button class="sbtn pri" id="hadd">Add</button><button class="sbtn" id="hdone">Done</button>`);
  sheet.querySelectorAll('.opt button').forEach(b=>b.onclick=()=>{H.items.splice(+b.dataset.i,1);save();draw()});
  $('hadd').onclick=()=>{const n=$('hn').value.trim();if(!n)return;H.items.push({id:'h'+Date.now(),n});save();draw()};$('hdone').onclick=()=>{closeSheet();renderHome()}};draw()}


/* ================= plates, past sessions ================= */
function plateText(w){const bar=st.settings.bar||20;let side=(w-bar)/2;if(side<=0)return `Empty ${bar} kg bar`;const out=[];for(const p of [25,20,15,10,5,2.5,1.25]){while(side>=p-1e-6){out.push(p);side-=p}}return 'Each side: '+out.join(' + ')+(side>0.01?` (+${side.toFixed(2)} kg off)`:'')}
const fmtDay=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
function dayDetail(d){const ss=st.workouts.sessions.filter(x=>x.d===d);if(d>dayKey())return;
 if(!ss.length){openSheet(`<h3>${fmtDay(d)}</h3><p>No session logged. Trained and forgot to log? Add it here.</p><div class="chips" id="pt">${['Push','Pull','Legs','Cardio'].map(t=>`<button data-t="${t}">${t}</button>`).join('')}</div><button class="sbtn" id="stc">Close</button>`);
  sheet.querySelectorAll('#pt button').forEach(b=>b.onclick=()=>editSession(d,null,b.dataset.t));$('stc').onclick=closeSheet;return}
 const s=ss[0];openSheet(`<h3>${s.day} · ${fmtDay(d)}</h3>`+s.ex.map(e=>`<h4>${esc(e.nm)}</h4><p class="num">${e.sets.map(([w,r,rir])=>(w?w+' kg × ':'')+r+(rir!=null?` (${rir} left)`:'')).join(' · ')}</p>`).join('')+`<button class="sbtn" id="sed">Edit session</button><button class="hold" id="sdel"><span>Hold to delete session</span></button><button class="sbtn" id="stc">Close</button>`);
 $('sed').onclick=()=>editSession(d,s,s.day);$('stc').onclick=closeSheet;
 hold($('sdel'),1000,()=>{undo('Session deleted');st.workouts.sessions=st.workouts.sessions.filter(x=>x!==s);save();setTimeout(()=>{closeSheet();renderTrain()},600)},'Deleted')}
function editSession(d,sess,type){let rows=sess?sess.ex.map(e=>({id:e.id,nm:e.nm,w:e.sets[0]?e.sets[0][0]:0,r:e.sets[0]?e.sets[0][1]:8,n:e.sets.length})):(st.workouts.plans[type]||[]).map(p=>{const it=mkItem(p);return {id:p.id,nm:p.nm,w:it.w0,r:it.reps,n:p.sets}});
 const draw=()=>{openSheet(`<h3>${sess?'Edit':'Log'} ${type} · ${fmtDay(d)}</h3><p>Weight × reps × sets. Set sets to 0 to leave an exercise out.</p>${rows.map((x,i)=>`<div class="pe"><b>${esc(x.nm)}</b><div class="pe3"><label>kg<input class="field" inputmode="decimal" data-i="${i}" data-k="w" value="${x.w}"></label><label>reps<input class="field" inputmode="numeric" data-i="${i}" data-k="r" value="${x.r}"></label><label>sets<input class="field" inputmode="numeric" data-i="${i}" data-k="n" value="${x.n}"></label></div></div>`).join('')}
  <button class="sbtn" id="padd">+ Add exercise</button><button class="sbtn pri" id="psave">Save session</button>`);
  sheet.querySelectorAll('.pe input').forEach(inp=>inp.oninput=()=>{rows[+inp.dataset.i][inp.dataset.k]=+inp.value||0});
  $('padd').onclick=()=>{closeSheet();spotlight(p=>{rows.push({id:p.id,nm:p.nm,w:0,r:10,n:3});draw()})};
  $('psave').onclick=()=>{undo('Session saved');const ex=rows.filter(x=>x.n>0).map(x=>({id:x.id,nm:x.nm,sets:Array.from({length:x.n},()=>[x.w,x.r,null])}));if(!ex.length){toast('Add at least one set');return}
   if(sess){sess.ex=ex}else st.workouts.sessions.push({d,day:type,ex});st.workouts.sessions.sort((a,b)=>a.d<b.d?-1:1);save();closeSheet();toast('Session saved');renderTrain()}};draw()}

/* ================= check-in: weight and mood ================= */
const MOODS=['Rough','Low','Okay','Good','Great'];
function lastWeight(){const ks=Object.keys(st.body).sort();for(let i=ks.length-1;i>=0;i--)if(st.body[ks[i]].kg)return st.body[ks[i]].kg;return 75}
let ckW=null,ckM=null,ckX=null;
function checkinCard(){const t=st.body[dayKey()]||{};ckW=t.kg||lastWeight();ckM=t.mood??null;ckX=t.waist||lastWaist();const ks=Object.keys(st.body).sort().filter(k=>st.body[k].kg);
 return card('body',`<h2>Check-in <span>${t.kg||t.mood!=null?'saved today ✓':'today'}</span></h2><div class="frow" style="margin-top:10px"><div>${stepperHTML('ckw',ckW.toFixed(1),'kg')}</div><div class="cknote">${ks.length>=2?weightTrend(ks):'Weigh in the morning, after the bathroom, for a steady trend.'}</div></div>
 <div class="frow" style="margin-top:10px"><div>${stepperHTML('ckx',ckX.toFixed(1),'cm waist')}</div><div class="cknote">Waist at the navel, relaxed. A shrinking waist matters more for the heart than weight.</div></div><p class="note">Mood</p><div class="dsel" id="ckm">${MOODS.map((m,i)=>`<button data-i="${i}" class="${ckM===i?'on':''}">${m}</button>`).join('')}</div>
 ${ks.length>=2?'<svg class="fig" id="wfig"></svg>':''}<button class="cta" id="cksave">Save check-in</button>`)}
function weightTrend(ks){const a=st.body[ks[Math.max(0,ks.length-8)]].kg,b=st.body[ks[ks.length-1]].kg,dlt=b-a;return `${dlt>0?'+':''}${dlt.toFixed(1)} kg over ${Math.min(7,ks.length-1)} weigh-ins`}
function drawLine(svg,ks,vs,unit,col){if(!svg||ks.length<2)return;const mn=Math.min(...vs)-.5,mx=Math.max(...vs)+.5,t0=new Date(ks[0]).getTime(),t1=Math.max(new Date(ks[ks.length-1]).getTime(),t0+D);
 figure(svg,(W,Hh)=>{const X=k=>4+(new Date(k).getTime()-t0)/(t1-t0)*(W-8),Y=v=>(1-(v-mn)/(mx-mn))*(Hh-18)+6;let qd='';
  if(st.quit){const qx=4+(st.quit.date-t0)/(t1-t0)*(W-8);if(qx>4&&qx<W-4)qd=`<line x1="${qx}" x2="${qx}" y1="0" y2="${Hh-14}" stroke="#f2c27b" stroke-dasharray="3 3"/><text x="${qx+4}" y="10" fill="#f2c27b" font-size="10">quit day</text>`}
  return qd+`<path d="${ks.map((k,i)=>(i?'L':'M')+X(k).toFixed(1)+' '+Y(vs[i]).toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="2"/><text x="4" y="${Hh-2}" fill="rgba(246,243,236,.6)" font-size="10">${vs[0]} ${unit}</text><text x="${W-4}" y="${Hh-2}" text-anchor="end" fill="#f6f3ec" font-size="10">${vs[vs.length-1]} ${unit}</text>`})}
function drawWeight(){const ks=Object.keys(st.body).sort().filter(k=>st.body[k].kg).slice(-60);drawLine($('wfig'),ks,ks.map(k=>st.body[k].kg),'kg','#a6dcb6')}
function drawVo2(){const ks=Object.keys(st.health.days).sort().filter(k=>st.health.days[k].vo2).slice(-120);drawLine($('vfig'),ks,ks.map(k=>st.health.days[k].vo2),'','#8fc7e8')}

/* ================= journal and what moves your numbers ================= */
const TAGS=['Late coffee','Alcohol','Night flight','Early report','Long duty','Ate late','Stressed','Screens in bed','Meditated','Sauna or stretch'];
function journalCard(){const td=st.journal[dayKey()]||[];return card('jr',`<h2>Journal <span>tag today, see what changes tomorrow</span></h2><div class="chips" id="jr">${TAGS.map(t=>`<button class="${td.includes(t)?'on':''}">${t}</button>`).join('')}</div>`)}
function autoTags(k){const t=[];if(st.smokes.some(x=>dayKey(new Date(x.t))===k))t.push('Smoked');if(st.intake.caf.some(c=>dayKey(new Date(c.t))===k&&new Date(c.t).getHours()>=14))t.push('Coffee after 2 pm');if(st.workouts.sessions.some(s=>s.d===k))t.push('Trained');(st.duties||[]).forEach(d=>{if(isNight(d)&&dayKey(new Date(d.rep))===k)t.push('Night flight');if(lh(d.rep,dz(d).o0)<6&&dayKey(new Date(d.rep))===nextKey(k))t.push('Early report')});if(((st.intake.protein||{})[k]||0)>=st.settings.proteinGoal)t.push('Hit protein');return t}
function nextKey(k){return dayKey(new Date(new Date(k+'T12:00').getTime()+D))}
function insights(){const out=[];const days=Object.keys(st.health.days).sort();if(days.length<6)return out;
 const val=k=>{const sd=scoreDay(k);if(sd&&sd.recovery!=null)return ['recovery',sd.recovery];const d=st.health.days[k];return d&&d.hrv!=null?['HRV',d.hrv]:null};
 const rows=days.map(k=>{const prev=dayKey(new Date(new Date(k+'T12:00').getTime()-D));return {k,v:val(k),tags:[...(st.journal[prev]||[]),...autoTags(prev)]}}).filter(r=>r.v);
 const allTags=new Set(rows.flatMap(r=>r.tags));
 for(const t of allTags){const A=rows.filter(r=>r.tags.includes(t)),B=rows.filter(r=>!r.tags.includes(t));if(A.length<3||B.length<3)continue;const unit=A[0].v[0];
  const m=a=>a.reduce((x,r)=>x+r.v[1],0)/a.length,dlt=m(A)-m(B);if(Math.abs(dlt)<(unit==='HRV'?2:4))continue;
  out.push({t,dlt,n:A.length,txt:`After ${t.toLowerCase()}, your ${unit} averages ${Math.abs(Math.round(dlt))}${unit==='HRV'?' ms':' points'} ${dlt<0?'lower':'higher'} the next morning (${A.length} days).`})}
 out.sort((a,b)=>Math.abs(b.dlt)-Math.abs(a.dlt));
 if(st.quit&&Date.now()>st.quit.date){const pre=days.filter(k=>new Date(k).getTime()<st.quit.date).map(k=>st.health.days[k].rhr).filter(Boolean),post=days.filter(k=>new Date(k).getTime()>=st.quit.date).map(k=>st.health.days[k].rhr).filter(Boolean);
  if(pre.length>=3&&post.length>=3){const a=pre.reduce((x,y)=>x+y,0)/pre.length,b=post.reduce((x,y)=>x+y,0)/post.length;out.unshift({txt:`Resting heart rate is ${Math.abs(a-b).toFixed(1)} bpm ${b<a?'lower':'higher'} since your quit day.`})}}
 return out.slice(0,4)}
function whyCard(){const ins=insights();return card('why',`<h2>What moves your numbers</h2>${ins.length?ins.map(x=>`<div class="tip">${esc(x.txt)}</div>`).join(''):'<p class="note">Tag your days in the journal. Once there are a few tagged and untagged days with Health data, this shows what actually changes your recovery. Smoking, late coffee, training and protein are tagged for you.</p>'}`)}

/* ================= weekly recap ================= */
function weekStats(){const ws=weekStart(),we=new Date(+ws+7*D),inW=t=>t>=+ws&&t<+we;const ss=sessIn(ws,we),q=quitStats();
 const rec=[];for(let i=0;i<7;i++){const sd=scoreDay(dayKey(new Date(+ws+i*D)));if(sd&&sd.recovery!=null)rec.push(sd.recovery)}
 let pdays=0,sdone=0,stot=0;const H=ensureHabits();for(let i=0;i<7;i++){const k=dayKey(new Date(+ws+i*D));if(k>dayKey())break;if(((st.intake.protein||{})[k]||0)>=st.settings.proteinGoal)pdays++;H.items.forEach(it=>{stot++;if((H.log[k]||[]).includes(it.id))sdone++})}
 return {from:ws,sessions:ss.length,target:st.workouts.target,vol:ss.reduce((a,s)=>a+s.ex.reduce((b,e)=>b+e.sets.reduce((c,[w,r])=>c+w*r,0),0),0),rec:rec.length?Math.round(rec.reduce((a,b)=>a+b,0)/rec.length):null,
  cig:st.smokes.filter(x=>inW(x.t)).length,beaten:st.cravings.filter(x=>inW(x.t)&&x.beaten).length,free:q&&!q.pre?Math.floor(q.freeDays):null,pdays,stack:stot?Math.round(sdone/stot*100):0}}
function recapCard(){const w=weekStats();return card('recap',`<h2>This week <span>from ${w.from.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</span></h2><div class="stats num" style="margin-top:6px">
 <div>Sessions<b>${w.sessions} / ${w.target}</b></div><div>Avg recovery<b>${w.rec??'–'}${w.rec!=null?'%':''}</b></div><div>${w.free!=null?'Smoke-free':'Cigarettes'}<b>${w.free!=null?w.free+' days':w.cig}</b></div><div>Cravings beaten<b>${w.beaten}</b></div><div>Protein days<b>${w.pdays}</b></div><div>Daily stack<b>${w.stack}%</b></div></div><button class="cta" id="share">Share recap</button>`)}
async function shareRecap(){const w=weekStats(),c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),im=IMG.clear;
 if(im){const s=Math.max(1080/im.naturalWidth,1350/im.naturalHeight);x.drawImage(im,(1080-im.naturalWidth*s)/2,(1350-im.naturalHeight*s)/2,im.naturalWidth*s,im.naturalHeight*s)}else{x.fillStyle='#1b2024';x.fillRect(0,0,1080,1350)}
 const g=x.createLinearGradient(0,0,0,1350);g.addColorStop(0,'rgba(0,0,0,.15)');g.addColorStop(.45,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,.8)');x.fillStyle=g;x.fillRect(0,0,1080,1350);
 x.fillStyle='#f6f3ec';x.font='500 44px -apple-system,"SF Pro Display",system-ui,sans-serif';x.fillText('My week',80,640);x.font='300 30px -apple-system,"SF Pro Display",system-ui,sans-serif';x.fillStyle='rgba(246,243,236,.75)';x.fillText('from '+w.from.toLocaleDateString('en-GB',{day:'numeric',month:'long'}),80,690);
 const items=[[w.free!=null?w.free+'':w.cig+'',w.free!=null?'days smoke-free':'cigarettes'],[w.sessions+' / '+w.target,'sessions'],[w.rec!=null?w.rec+'%':'–','avg recovery'],[w.beaten+'','cravings beaten']];
 items.forEach(([v,l],i)=>{const cx=80+(i%2)*470,cy=830+Math.floor(i/2)*230;x.fillStyle=i===0?'#f2c27b':'#f6f3ec';x.font='300 120px -apple-system,"SF Pro Display",system-ui,sans-serif';x.fillText(v,cx,cy);x.fillStyle='rgba(246,243,236,.75)';x.font='400 32px -apple-system,"SF Pro Display",system-ui,sans-serif';x.fillText(l,cx,cy+50)});
 const blob=await new Promise(r=>c.toBlob(r,'image/png')),file=new File([blob],`week-${dayKey(w.from)}.png`,{type:'image/png'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.appendChild(a);a.click();a.remove()}

function bindHomeExtras(){
 bindStepper('ckw',()=>ckW,v=>{ckW=v},.1,30,250);bindStepper('ckx',()=>ckX,v=>{ckX=v},.5,50,180);
 const m=$('ckm');if(m){setTimeout(()=>lens(m),0);m.querySelectorAll('button').forEach(b=>b.onclick=()=>{ckM=+b.dataset.i;m.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===b));lens(m);tone(500+ckM*40,.03)})}
 if($('cksave'))$('cksave').onclick=e=>{undo('Check-in saved');const k=dayKey(),prev=st.body[k]||{};st.body[k]={kg:+(+ckW).toFixed(1),mood:ckM,waist:+(+ckX).toFixed(1)};save();if(prev.kg!==st.body[k].kg)outbox({type:'weight',kg:st.body[k].kg});e.target.classList.add('ok');e.target.textContent='Saved';tone(660);setTimeout(renderHome,700)};
 drawWeight();drawVo2();
 if($('dadd'))$('dadd').onclick=()=>dutyForm();if($('dlist'))$('dlist').onclick=dutyList;
 const jr=$('jr');if(jr)jr.querySelectorAll('button').forEach(b=>b.onclick=()=>{undo('Journal updated');const k=dayKey(),a=st.journal[k]=st.journal[k]||[],t=b.textContent,i=a.indexOf(t);if(i>=0)a.splice(i,1);else a.push(t);b.classList.toggle('on');tone(540,.03);save()});
 if($('share'))$('share').onclick=shareRecap}


/* ================= pilot mode ================= */
const fmtT=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const fmtDT=t=>new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+' · '+fmtT(t);
const fmtZ=t=>new Date(t).toISOString().slice(11,16)+' UTC';
const tzTxt=h=>h?(h>0?'+':'−')+Math.abs(h)+' h':'None';
const STZ={DXB:4,AUH:4,SHJ:4,MCT:4,RKT:4,DWC:4,DOH:3,BAH:3,KWI:3,DMM:3,RUH:3,JED:3,MED:3,SIN:8,KUL:8,BKK:7,DMK:7,DAC:6,KTM:5.75};
const HR=3600000,lh=(t,o)=>(((t/HR+o)%24)+24)%24,atH=(t,o,h)=>t-lh(t,o)*HR+h*HR;
const fmtL=(t,o)=>{const x=new Date(t+o*HR);return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x.getUTCDay()]+' '+String(x.getUTCHours()).padStart(2,'0')+':'+String(x.getUTCMinutes()).padStart(2,'0')};
function dz(d){const sts=(d.lbl||'').split(/\s+/).filter(x=>/^[A-Z]{3}$/.test(x)),ph=-new Date(d.rep).getTimezoneOffset()/60;
 if(sts.length){const a=sts[0],b=sts[sts.length-1];return {a,b,o0:STZ[a]??5.5,o1:STZ[b]??5.5,roster:true}}return {a:'',b:'',o0:ph,o1:d.tz?5.5+d.tz:ph}}
function isNight(d){const o=dz(d).o0,end=Math.min(d.rel,d.rep+14*HR);for(let t=d.rep;t<end;t+=15*60000){const h=lh(t,o);if(h>=2&&h<5)return true}return false}
function disrupted(){const out=new Set();(st.duties||[]).forEach(d=>{if(isNight(d)){out.add(dayKey(new Date(d.rel)));out.add(dayKey(new Date(d.rel+D)))}
 if(lh(d.rep,dz(d).o0)<6)out.add(dayKey(new Date(d.rep)));
 if(d.lay&&Math.abs(d.tz)>=3)for(let t=d.rep;t<=d.rel+D;t+=D)out.add(dayKey(new Date(t)))});return out}
function nextDuty(){const now=Date.now();return (st.duties||[]).filter(d=>d.rel>now).sort((a,b)=>a.rep-b.rep)[0]}
function dutyPlan(d){const z=dz(d),buf=(st.settings.wakeBuf||90)*60000,R=d.rep,E=d.rel,rh=lh(R,z.o0),eh=lh(E,z.o1),night=isNight(d),S=[],tips=[];
 const add=(t,o,x,k)=>S.push({t,o,x,k:k||''});
 add(R,z.o0,'Report'+(z.a?' at '+z.a:''),'key');add(E,z.o1,'Release'+(z.b?' at '+z.b:''),'key');
 if(night&&rh>=14){add(R-4*HR,z.o0,'Nap for 90 minutes');add(R-buf,z.o0,'Alarm');tips.push('Night duty. Sleep normally the night before. Keep the nap to 90 minutes so you wake up clear.')}
 else if(rh>=14){tips.push('Afternoon report. Sleep in if you can, and a 20 minute nap before you leave helps.')}
 else{const wake=R-buf;let bed=wake-7.5*HR;const bh=lh(bed,z.o0);if(bh>=12&&bh<19)bed=atH(bed,z.o0,19);const got=(wake-bed)/HR;
  add(bed-8*HR,z.o0,'Last coffee before sleep');add(bed,z.o0,'In bed, lights out');add(wake,z.o0,'Alarm');
  if(got<6.5){add(atH(bed,z.o0,14),z.o0,'Nap, up to 90 minutes');tips.push(`Only ${got.toFixed(1)} hours of sleep fit before this report, so the afternoon nap matters.`)}
  if(rh<7)tips.push('Very early report. Dim the lights and put the phone away an hour before bed.')}
 if((eh>=21||eh<10)&&E-4*HR>R)add(E-4*HR,z.o1,'Last coffee on duty, so you can sleep after release');
 if(night&&eh<12)tips.push('After release, sleep 3 to 4 hours only, then stay up until the evening.');
 S.sort((a,b)=>a.t-b.t);return {z,steps:S,tips:tips.concat(lightTips(d))}}
function lightTips(d){const a=Math.abs(d.tz||0);if(a<3)return a?['Small time change. Keep your normal routine.']:[];
 if((d.lay||0)<=2)return [`Short layover across ${a} h. Stay on home time: sleep when it is night at home if you can, and wear sunglasses in bright light at the wrong times.`];
 return [d.tz>0?'Going east. Get bright light in the destination morning, avoid it late in the evening, and move bedtime about an hour earlier each day.':'Going west. Get light in the destination late afternoon and evening, avoid it early in the morning, and move bedtime later each day.']}
function dutyCard(){const d=nextDuty();if(!d)return card('duty',`<h2>Pilot mode</h2><p class="note">Add your next duty for a sleep window, caffeine cutoff and time-zone plan.</p><button class="cta" id="dadd">Add a duty</button>`);
 const p=dutyPlan(d),z=p.z,on=Date.now()>=d.rep,now=Date.now(),dif=z.o1-z.o0;
 const sub=z.roster?(dif?`Local time at each airport. ${z.b} is ${Math.abs(dif)} h ${dif>0?'ahead of':'behind'} ${z.a}.`:'Local time at each airport'):"Your phone's time";
 return card('duty',`<h2>${on?'On duty':'Next duty'}${z.a?` · ${z.a}${z.b&&z.b!==z.a?' → '+z.b:''}`:''}<span>${sub}</span></h2><div class="tline">${p.steps.map(r=>`<div class="${r.k}${r.t<now?' past':''}"><b class="num">${fmtL(r.t,r.o)}</b><span>${r.x}${z.roster&&r.o!==z.o0?` <em>${z.b} time</em>`:''}</span></div>`).join('')}</div>${p.tips.map(t=>`<div class="tip">${t}</div>`).join('')}<button class="cta" id="dlist">Duties</button>`)}
function dutyList(){const ds=(st.duties||[]).filter(d=>d.rel>Date.now()-2*D).sort((a,b)=>a.rep-b.rep);
 openSheet(`<h3>Duties</h3><p>Shown in local time at each airport, with UTC for checking against the roster. Duty nights stay out of your recovery baseline.</p>${ds.length?ds.map(d=>`<div class="drow"><div><b>${fmtL(d.rep,dz(d).o0)}${dz(d).a?' '+dz(d).a:''}</b> <span>${new Date(d.rep).getDate()} ${new Date(d.rep).toLocaleDateString('en-GB',{month:'short'})} · ${fmtZ(d.rep)}</span><br><span>${d.lbl?esc(d.lbl)+' · ':''}release ${fmtL(d.rel,dz(d).o1)}${dz(d).b?' '+dz(d).b:''} · ${tzTxt(d.tz)}${d.lay?' · '+d.lay+' night layover':''}${isNight(d)?' · night':''}</span></div><button data-id="${d.id}" aria-label="Delete duty">✕</button></div>`).join(''):'<p class="note">No upcoming duties.</p>'}<button class="sbtn pri" id="dimp">Import roster PDF</button><input type="file" id="dimf" accept="application/pdf,.pdf" hidden><button class="sbtn" id="dnew">Add a duty by hand</button><button class="sbtn" id="stc">Close</button>`);
 sheet.querySelectorAll('.drow button').forEach(b=>b.onclick=()=>{undo('Duty deleted');st.duties=st.duties.filter(d=>d.id!==b.dataset.id);save();dutyList();renderHome()});$('dnew').onclick=()=>dutyForm();$('stc').onclick=closeSheet;$('dimp').onclick=()=>$('dimf').click();$('dimf').onchange=e=>{const f=e.target.files[0];if(f)importRoster(f)}}
const loadScript=src=>new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const sc=document.createElement('script');sc.src=src;sc.onload=res;sc.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(sc)});
async function importRoster(file){toast('Reading roster…');try{await loadScript('js/pdf/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='js/pdf/pdf.worker.min.js';await loadScript('js/roster.js');
 const ds=await Roster.read(new Uint8Array(await file.arrayBuffer()),'BOM');if(!ds.length){toast('No duties found in that PDF');return}
 const up=ds.filter(d=>d.rel>Date.now()-2*D);
 openSheet(`<h3>Roster</h3><p>Found ${ds.length} duties${up.length<ds.length?`, ${up.length} still ahead`:''}. Times read as UTC and shown in local time at each airport.</p>${ds.map(d=>{const z=dz(d);return `<div class="drow"><div><b>${fmtL(d.rep,z.o0)} ${z.a}</b> <span>${new Date(d.rep).getUTCDate()} ${new Date(d.rep).toLocaleDateString('en-GB',{month:'short'})} · ${fmtZ(d.rep)}</span><br><span>${esc(d.lbl)} · release ${fmtL(d.rel,z.o1)} ${z.b}</span></div></div>`}).join('')}<button class="sbtn pri" id="rsave">Add these duties</button><button class="sbtn" id="stc">Cancel</button>`);
 $('stc').onclick=closeSheet;$('rsave').onclick=()=>{undo('Roster added');const a=Math.min(...ds.map(d=>d.rep))-3600000,b=Math.max(...ds.map(d=>d.rel))+3600000;
  st.duties=(st.duties||[]).filter(d=>!(d.rep>=a&&d.rep<=b&&(d.src==='roster'||ds.some(x=>Math.abs(x.rep-d.rep)<3600000)))).filter(d=>d.rel>Date.now()-30*D);
  ds.forEach(d=>st.duties.push(Object.assign({id:Math.random().toString(36).slice(2,9)},d)));save();closeSheet();toast(`Added ${ds.length} duties`);renderHome()}}
 catch(e){toast('Could not read roster · '+e.message)}}
function dutyForm(){let utc=st.settings.dutyUtc!==false;const loc=t=>(utc?new Date(t):new Date(t-new Date(t).getTimezoneOffset()*60000)).toISOString().slice(0,16),parse=v=>v?new Date(v+(utc?':00Z':'')).getTime():NaN;const t0=new Date();t0.setDate(t0.getDate()+1);t0.setHours(6,0,0,0);let tz=0,lay=0;
 openSheet(`<h3>Add a duty</h3><div class="swrow"><span>Times in UTC, as on the roster</span><button class="sw ${utc?'on':''}" id="dutc" aria-label="Times in UTC"><i></i></button></div><p>Report</p><input class="field" type="datetime-local" id="drep" value="${loc(+t0)}"><p>Release (end of the whole trip, back home)</p><input class="field" type="datetime-local" id="drel" value="${loc(+t0+9*3600000)}">
 <div class="frow"><div><p>Time change at destination</p>${stepperHTML('dtz','None','')}</div><div><p>Layover nights</p>${stepperHTML('dlay',0,'')}</div></div><button class="sbtn pri" id="dsave">Save duty</button><button class="sbtn" id="stc">Cancel</button>`);
 bindStepper('dtz',()=>tz,v=>{tz=v},.5,-12,14,tzTxt);bindStepper('dlay',()=>lay,v=>{lay=v},1,0,10);
 $('dutc').onclick=e=>{const a=parse($('drep').value),b=parse($('drel').value);utc=!utc;st.settings.dutyUtc=utc;save();e.currentTarget.classList.toggle('on',utc);if(a)$('drep').value=loc(a);if(b)$('drel').value=loc(b)};
 $('stc').onclick=closeSheet;$('dsave').onclick=()=>{const rep=parse($('drep').value),rel=parse($('drel').value);if(!rep||!rel||rel<=rep){toast('Release must be after report');return}
  undo('Duty saved');st.duties=(st.duties||[]).filter(d=>d.rel>Date.now()-30*D);st.duties.push({id:Math.random().toString(36).slice(2,9),rep,rel,tz,lay});save();toast('Duty saved');closeSheet();renderHome()}}

/* ================= recovery-aware training ================= */
function liteMode(){const W=st.workouts;if(W.deload&&W.deload>Date.now())return 'deload';const sc=scores();if(sc&&sc.isToday&&sc.recovery!=null&&sc.recovery<34&&W.full!==dayKey())return 'red';return ''}
function applyLite(){const m=liteMode();if(!m)return;plan=plan.map(x=>x.id==='zone2'?x:Object.assign(x,m==='deload'?{sets:Math.max(2,x.sets-1),w:Math.round(x.w0*.85/2.5)*2.5,sug:'Deload week · about 85% of your weight, one set fewer'}:{sets:Math.max(2,x.sets-1),w:x.w0,sug:'Low recovery · one set fewer, no weight increase'}))}
function needDeload(){const W=st.workouts;if(liteMode()==='deload'||(W.deloadOff||0)>Date.now())return false;const dis=disrupted(),rec=[];
 for(let i=0;i<7;i++){const k=dayKey(new Date(Date.now()-i*D));if(dis.has(k))continue;const sd=scoreDay(k);if(sd&&sd.recovery!=null)rec.push(sd.recovery)}
 return rec.length>=4&&rec.filter(r=>r<45).length>=4&&W.sessions.filter(s=>Date.now()-new Date(s.d+'T12:00')<10*D).length>=3}
function renderLite(){const el=$('lite');if(!el)return;const W=st.workouts,m=liteMode();let h='';
 if(m==='deload')h=`<div class="tip">Deload week until ${new Date(W.deload).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}. Lighter loads let your body catch up so strength comes back higher.<button class="sbtn" id="lend">End deload</button></div>`;
 else if(m==='red')h=`<div class="tip">Recovery is ${scores().recovery}% today. Today's session is one set lighter with no weight increases.<button class="sbtn" id="lfull">Train full anyway</button></div>`;
 else if(needDeload())h=`<div class="tip">Recovery has been low most of this week while you kept training. A lighter week now usually brings strength back up.<div class="frow"><button class="sbtn pri" id="ldl">Start deload week</button><button class="sbtn" id="lno">Not now</button></div></div>`;
 el.innerHTML=h;const re=()=>{W.draft=null;save();mkPlan();renderTrain()};
 if($('lend'))$('lend').onclick=()=>{W.deload=0;re()};if($('lfull'))$('lfull').onclick=()=>{W.full=dayKey();re()};if($('ldl'))$('ldl').onclick=()=>{W.deload=Date.now()+7*D;re()};if($('lno'))$('lno').onclick=()=>{W.deloadOff=Date.now()+3*D;save();renderLite()}}

/* ================= craving nudges (web push via the Worker) ================= */
function nudgeHours(){const ev=[...st.cravings,...st.smokes].filter(x=>Date.now()-x.t<30*D),hrs=Array(24).fill(0);ev.forEach(x=>hrs[new Date(x.t).getHours()]++);
 return hrs.map((n,h)=>[n,h]).filter(a=>a[0]>=2).sort((a,b)=>b[0]-a[0]).slice(0,3).map(a=>a[1]).sort((a,b)=>a-b)}
function nudgeText(){const h=nudgeHours();return h.length?'Danger hours: '+h.map(x=>String(x).padStart(2,'0')+':00').join(', '):'Needs at least two cravings or cigarettes logged in the same hour.'}
const u8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const r=atob(s+'==='.slice((s.length+3)%4));return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function enableNudges(){if(!st.settings.worker||!st.settings.token){toast('Set up Health sync first, nudges use the same Worker');return false}
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){toast('Open the app from your Home Screen to allow notifications');return false}
 const perm=await Notification.requestPermission();if(perm!=='granted'){toast('Notifications are off for this app');return false}
 try{const reg=await navigator.serviceWorker.ready,{key}=await api('/push/key');let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(key)});
  st.settings.nudges=true;save();await pushNudges(sub);return true}catch(e){toast('Could not turn on · '+e.message);return false}}
async function pushNudges(sub){if(!st.settings.nudges||!st.settings.worker||!('serviceWorker' in navigator))return;try{if(!sub){const reg=await navigator.serviceWorker.ready;sub=await reg.pushManager.getSubscription();if(!sub)return}
 const off=new Date().getTimezoneOffset();await api('/push/sub',{method:'POST',body:JSON.stringify({sub:sub.toJSON(),mins:nudgeHours().map(h=>((h*60-15+off)%1440+1440)%1440)})})}catch(e){}}
async function disableNudges(){st.settings.nudges=false;save();try{await api('/push/sub',{method:'POST',body:JSON.stringify({sub:null})});const reg=await navigator.serviceWorker.ready,x=await reg.pushManager.getSubscription();if(x)await x.unsubscribe()}catch(e){}}

/* ================= body timeline, cardio ================= */
const TL=[[20/1440,'20','minutes','Heart rate and blood pressure start to drop.'],...MSL];
function bodyCard(){const q=quitStats();if(!q)return '';const per=st.quit.price/st.quit.pack;
 if(q.pre){const wk=st.smokes.filter(x=>Date.now()-x.t<7*D).length;return card('tl',`<h2>What quitting gives back</h2><div class="stats num" style="margin-top:6px"><div>Spent this week<b>${inr(wk*per)}</b></div><div>A year at this pace<b>${inr(wk*per*52)}</b></div></div><p class="note">From your quit day, this tracks money saved and what your body repairs, step by step.</p>`)}
 const fd=q.streak/D,next=TL.find(m=>m[0]>fd),done=TL.filter(m=>m[0]<=fd);
 return card('tl',`<h2>Your body since the last cigarette <span>${done.length} of ${TL.length}</span></h2>${next?`<div class="tip"><b>Next · ${next[1]} ${next[2]}</b><br>${next[3]}<div class="bar"><i style="width:${Math.min(100,fd/next[0]*100)}%"></i></div><p class="note">${dur((next[0]-fd)*D)} to go</p></div>`:''}<div class="tl">${done.slice().reverse().map(m=>`<p><b>✓ ${m[1]} ${m[2]}</b> · ${m[3]}</p>`).join('')}</div><div class="stats num" style="margin-top:10px"><div>Saved so far<b>${inr(q.saved)}</b></div><div>Every year<b>${inr(st.quit.cpd*per*365)}</b></div></div>`)}
function cardioCard(){const ks=Object.keys(st.health.days).sort(),vk=ks.filter(k=>st.health.days[k].vo2),ws=dayKey(weekStart());let z2=0;ks.filter(k=>k>=ws).forEach(k=>z2+=loadOf(st.health.days[k]).z2);
 return card('cardio',`<h2>Cardio fitness <span>VO2 max from your Watch</span></h2><div class="big num">${vk.length?st.health.days[vk[vk.length-1]].vo2:'–'}<small> ml/kg/min</small></div>${vk.length>=2?'<svg class="fig" id="vfig"></svg>':'<p class="note">Your Watch estimates VO2 max on outdoor walks and runs with GPS. It appears here once Health sync sends it, charted against your quit day.</p>'}
 <p class="note" style="margin-top:12px">Zone 2 this week · ${Math.round(z2)} of 150 min</p><div class="bar"><i style="width:${Math.min(100,z2/150*100)}%;background:#8fc7e8"></i></div>`)}


/* ================= offline files ================= */
let OFF={have:0,total:0,busy:false};
async function offlineCheck(fetchMissing){if(!('caches' in window))return OFF;const urls=Object.keys(MV).map(mu),c=await caches.open('ht-media');let have=0;const miss=[];
 for(const u of urls){if(await c.match(u))have++;else miss.push(u)}OFF.have=have;OFF.total=urls.length;
 if(fetchMissing&&miss.length&&navigator.onLine&&!OFF.busy){OFF.busy=true;for(const u of miss){try{const r=await fetch(u,{cache:'no-store'});if(r.ok){await c.put(u,r);OFF.have++;const el=$('soff');if(el)el.textContent=offText()}}catch(e){}}OFF.busy=false}
 return OFF}
const offText=()=>OFF.total?(OFF.have>=OFF.total?`All ${OFF.total} scenery files saved. Works fully offline.`:`${OFF.have} of ${OFF.total} scenery files saved${OFF.busy?', downloading…':'. Connect to Wi-Fi and tap Download.'}`):'Checking…';

/* ================= modules ================= */
const MODS=[['smoking','Quit smoking'],['training','Training'],['fuel','Water, protein and caffeine'],['stack','Daily stack'],['journal','Journal and insights'],['heart','Heart panel'],['pilot','Pilot mode'],['checkin','Check-in'],['recap','Weekly recap'],['cardio','Cardio fitness'],['streaks','Streaks']];
const MODCARDS={smoking:['quit','tl','ins'],fuel:['fuel'],stack:['stack'],journal:['jr','why'],heart:['heart','hr'],pilot:['duty'],checkin:['body'],recap:['recap'],cardio:['cardio'],streaks:['streaks']};
const modOn=k=>!st.mods||st.mods[k]!==false;
function modOff(id){return Object.entries(MODCARDS).some(([k,ids])=>!modOn(k)&&ids.includes(id))}
function applyMods(){const t=document.querySelector('.tab button[data-v=train]');if(t)t.style.display=modOn('training')?'':'none';if(!modOn('training')&&S.view==='train')go('home')}

/* ================= heart panel ================= */
function bpCat(s,d){return s>=140||d>=90?['Stage 2 high','hk-b']:s>=130||d>=80?['Stage 1 high','hk-w']:s>=120?['Elevated','hk-w']:['Normal','hk-g']}
const LABS=[['tc','Total cholesterol','mg/dL',v=>v<200?'hk-g':v<240?'hk-w':'hk-b'],['ldl','LDL','mg/dL',v=>v<100?'hk-g':v<160?'hk-w':'hk-b'],['hdl','HDL','mg/dL',v=>v>=40?'hk-g':'hk-b'],['tg','Triglycerides','mg/dL',v=>v<150?'hk-g':v<200?'hk-w':'hk-b'],['a1c','HbA1c','%',v=>v<5.7?'hk-g':v<6.5?'hk-w':'hk-b']];
const fmtShort=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' '+fmtT(t);
function avgBp(){const b=st.heart.bp.slice(-7);return Math.round(b.reduce((a,x)=>a+x.sys,0)/b.length)+'/'+Math.round(b.reduce((a,x)=>a+x.dia,0)/b.length)}
function heartCard(){const H=st.heart,bp=H.bp[H.bp.length-1],lab=H.labs[H.labs.length-1];let top='';
 if(bp){const [c,k]=bpCat(bp.sys,bp.dia);top=`<div class="big num">${bp.sys}/${bp.dia}<small> mmHg</small></div><p class="note"><b class="${k}">${c}</b> · ${fmtShort(bp.t)}${bp.hr?' · pulse '+bp.hr:''}${H.bp.length>1?' · last '+Math.min(7,H.bp.length)+' average '+avgBp():''}</p>`}
 else top='<p class="note">Log blood pressure in the morning, seated, after five quiet minutes. Two readings a minute apart, then log the second.</p>';
 return card('heart',`<h2>Heart <span>blood pressure and blood tests</span></h2>${top}${H.bp.length>=2?'<svg class="fig" id="bpfig"></svg>':''}
 ${lab?`<div class="labs">${LABS.filter(L=>lab[L[0]]!=null).map(L=>`<div><span>${L[1]}</span><b class="num ${L[3](lab[L[0]])}">${lab[L[0]]} ${L[2]}</b></div>`).join('')}</div><p class="note">Blood tests from ${new Date(lab.d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}. Colours use general adult reference ranges; your doctor's targets come first.</p>`:''}
 <div class="frow"><button class="cta" id="bpadd">+ Blood pressure</button><button class="cta" id="labadd">+ Blood test</button></div>`)}
function drawBp(){const b=st.heart.bp.slice(-40);if(b.length<2||!$('bpfig'))return;const t0=b[0].t,t1=Math.max(b[b.length-1].t,t0+D),mn=Math.min(60,...b.map(x=>x.dia))-5,mx=Math.max(150,...b.map(x=>x.sys))+5;
 figure($('bpfig'),(W,Hh)=>{const X=t=>4+(t-t0)/(t1-t0)*(W-8),Y=v=>(1-(v-mn)/(mx-mn))*(Hh-16)+4;let q='';if(st.quit){const qx=X(st.quit.date);if(qx>4&&qx<W-4)q=`<line x1="${qx}" x2="${qx}" y1="0" y2="${Hh-12}" stroke="#f2c27b" stroke-dasharray="3 3"/><text x="${qx+4}" y="10" fill="#f2c27b" font-size="10">quit day</text>`}
  const ln=(k,c)=>`<path d="${b.map((x,i)=>(i?'L':'M')+X(x.t).toFixed(1)+' '+Y(x[k]).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2"/>`;
  return q+[120,80].map(v=>`<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(255,255,255,.18)" stroke-dasharray="2 4"/><text x="${W-2}" y="${Y(v)-3}" text-anchor="end" fill="rgba(246,243,236,.5)" font-size="9">${v}</text>`).join('')+ln('sys','#e89a86')+ln('dia','#8fc7e8')})}
function bpForm(){const L=st.heart.bp[st.heart.bp.length-1]||{sys:120,dia:80,hr:70};let s=L.sys,d=L.dia,h=L.hr||70;
 openSheet(`<h3>Blood pressure</h3><div class="frow"><div><p>Systolic (top)</p>${stepperHTML('bps',s,'mmHg')}</div><div><p>Diastolic (bottom)</p>${stepperHTML('bpd',d,'mmHg')}</div></div><p>Pulse</p>${stepperHTML('bph',h,'bpm')}<button class="sbtn pri" id="bpsave">Save reading</button><button class="sbtn" id="stc">Cancel</button>`);
 bindStepper('bps',()=>s,v=>{s=v},1,70,250);bindStepper('bpd',()=>d,v=>{d=v},1,40,150);bindStepper('bph',()=>h,v=>{h=v},1,30,200);$('stc').onclick=closeSheet;
 $('bpsave').onclick=()=>{undo('Blood pressure saved');st.heart.bp.push({t:Date.now(),sys:s,dia:d,hr:h});outbox({type:'bp',sys:s,dia:d});save();closeSheet();renderHome()}}
function labForm(){openSheet(`<h3>Blood test results</h3><p>Fill in what your report has. Leave the rest blank.</p><p>Date of test</p><input class="field" type="date" id="lbd" value="${dayKey()}">${LABS.map(L=>`<p>${L[1]} (${L[2]})</p><input class="field" inputmode="decimal" id="lb-${L[0]}">`).join('')}<button class="sbtn pri" id="lbsave">Save results</button><button class="sbtn" id="stc">Cancel</button>`);
 $('stc').onclick=closeSheet;$('lbsave').onclick=()=>{const r={d:$('lbd').value||dayKey()};let n=0;LABS.forEach(L=>{const v=parseFloat($('lb-'+L[0]).value);if(!isNaN(v)){r[L[0]]=v;n++}});if(!n){toast('Enter at least one result');return}
  undo('Blood test saved');st.heart.labs.push(r);st.heart.labs.sort((a,b)=>a.d<b.d?-1:1);save();closeSheet();renderHome()}}
function lastWaist(){const ks=Object.keys(st.body).sort();for(let i=ks.length-1;i>=0;i--)if(st.body[ks[i]].waist)return st.body[ks[i]].waist;return 85}

/* ================= foods ================= */
const FOODS0=[{nm:'Whey scoop',p:24,kcal:120},{nm:'3 eggs',p:18,kcal:210},{nm:'Chicken 150 g',p:45,kcal:250},{nm:'Paneer 100 g',p:18,kcal:265},{nm:'Greek yogurt',p:15,kcal:130},{nm:'Dal bowl',p:9,kcal:180}];
function ensureFoods(){if(!st.foods)st.foods=FOODS0.map(f=>Object.assign({},f));return st.foods}
function foodDay(k=dayKey()){const L=((st.intake.food||{})[k])||[];return {list:L,kcal:L.reduce((a,f)=>a+(f.kcal||0),0)}}
function addFood(f){undo(`${f.nm}${f.p?' · +'+f.p+' g protein':''}`);const k=dayKey();st.intake.food=st.intake.food||{};(st.intake.food[k]=st.intake.food[k]||[]).push({t:Date.now(),nm:f.nm,p:f.p||0,kcal:f.kcal||0,c:f.c||0,f:f.f||0});
 if(f.p){st.intake.protein=st.intake.protein||{};st.intake.protein[k]=(st.intake.protein[k]||0)+f.p;outbox({type:'protein',g:f.p})}save();tone(620,.03);renderHome()}
function quickAdd(){const F=ensureFoods();openSheet(`<h3>Quick add</h3><p>Name</p><input class="field" id="qn" placeholder="e.g. Chicken wrap"><div class="frow"><div><p>Calories</p><input class="field" inputmode="numeric" id="qk"></div><div><p>Protein g</p><input class="field" inputmode="decimal" id="qp"></div></div><div class="frow"><div><p>Carbs g</p><input class="field" inputmode="decimal" id="qc"></div><div><p>Fat g</p><input class="field" inputmode="decimal" id="qf"></div></div>
 <div class="swrow"><span>Save to my foods</span><button class="sw" id="qsv" aria-label="Save to my foods"><i></i></button></div><button class="sbtn pri" id="qgo">Log it</button>
 <h4>My foods</h4>${F.map((f,k)=>`<div class="drow"><div><b>${esc(f.nm)}</b><br><span>${f.p} g protein${f.kcal?' · '+f.kcal+' kcal':''}</span></div><button data-k="${k}" aria-label="Remove">✕</button></div>`).join('')}<button class="sbtn" id="stc">Close</button>`);
 $('qsv').onclick=e=>e.currentTarget.classList.toggle('on');$('stc').onclick=closeSheet;
 sheet.querySelectorAll('.drow button').forEach(b=>b.onclick=()=>{F.splice(+b.dataset.k,1);save();quickAdd()});
 $('qgo').onclick=()=>{const f={nm:$('qn').value.trim()||'Meal',kcal:+$('qk').value||0,p:+$('qp').value||0,c:+$('qc').value||0,f:+$('qf').value||0};if(!f.kcal&&!f.p){toast('Add calories or protein');return}
  if($('qsv').classList.contains('on'))F.push({nm:f.nm,p:f.p,kcal:f.kcal,c:f.c,f:f.f});closeSheet();addFood(f)}}

/* ================= streaks ================= */
function dayStreak(ok,startKey){let run=0,best=0;const today=dayKey();let t=Math.max(new Date(startKey+'T12:00').getTime(),Date.now()-400*D);
 for(;dayKey(new Date(t))<=today;t+=D){const k=dayKey(new Date(t));if(ok(k)){run++;if(run>best)best=run}else if(k!==today)run=0}return {cur:run,best}}
function streaks(){const out=[];const sm=st.smokes.map(x=>x.t).sort((a,b)=>a-b);
 if(sm.length||(st.quit&&Date.now()>st.quit.date)){const last=sm.length?sm[sm.length-1]:st.quit.date;let best=0;for(let i=1;i<sm.length;i++)best=Math.max(best,(sm[i]-sm[i-1])/D);const cur=Math.max(0,(Date.now()-last)/D);out.push(['Smoke-free',Math.floor(cur),Math.floor(Math.max(best,cur)),'days'])}
 const P=st.intake.protein||{},pk=Object.keys(P).sort();if(pk.length){const r=dayStreak(k=>(P[k]||0)>=st.settings.proteinGoal,pk[0]);out.push(['Protein target',r.cur,r.best,'days'])}
 const H=ensureHabits(),hk=Object.keys(H.log).filter(k=>H.log[k].length).sort();if(hk.length&&H.items.length){const r=dayStreak(k=>H.items.every(i=>(H.log[k]||[]).includes(i.id)),hk[0]);out.push(['Full daily stack',r.cur,r.best,'days'])}
 const ss=st.workouts.sessions;if(ss.length){let run=0,best=0,w=weekStart(new Date(ss[0].d+'T12:00'));const now=weekStart();for(;+w<=+now;w=new Date(+w+7*D)){const ok=sessIn(w,new Date(+w+7*D)).length>=st.workouts.target;if(ok){run++;best=Math.max(best,run)}else if(+w!==+now)run=0}out.push(['Training target',run,best,'weeks'])}
 return out}
function streakCard(){const S_=streaks();if(!S_.length)return '';return card('streaks',`<h2>Streaks <span>current and best</span></h2><div class="strk">${S_.map(([l,c,b,u])=>`<div><span>${l}</span><b class="num">${c}<small> ${u}</small></b><em>best ${b}</em></div>`).join('')}</div>`)}

/* ================= backup reminder ================= */
function backupDue(){const has=st.workouts.sessions.length||st.smokes.length||Object.keys(st.health.days).length;return !!has&&Date.now()-(st.settings.lastBackup||0)>7*D&&Date.now()>(st.settings.bkSnooze||0)}
function backupCard(){if(!backupDue())return '';const lb=st.settings.lastBackup;return card('bk',`<h2>Weekly backup <span>${lb?'last one '+Math.floor((Date.now()-lb)/D)+' days ago':'never backed up'}</span></h2><p class="note">Everything lives only on this phone. Save an encrypted copy to iCloud Drive or Files so a reset never loses it.</p><div class="frow"><button class="cta" id="bknow">Back up now</button><button class="cta" id="bklater">Later</button></div>`)}

function bindNew(){if($('bpadd'))$('bpadd').onclick=bpForm;if($('labadd'))$('labadd').onclick=labForm;drawBp();
 const fd=$('fds');if(fd)fd.querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>addFood(ensureFoods()[+b.dataset.k]));if($('qadd'))$('qadd').onclick=quickAdd;
 if($('bknow'))$('bknow').onclick=exportBackup;if($('bklater'))$('bklater').onclick=()=>{st.settings.bkSnooze=Date.now()+2*D;save();renderHome()};applyMods()}

/* ================= muscle map ================= */
const MM={front:[['Shoulders','<ellipse cx="37" cy="45" rx="9" ry="8"/><ellipse cx="73" cy="45" rx="9" ry="8"/>'],['Chest','<rect x="42" y="42" width="12.5" height="18" rx="5"/><rect x="55.5" y="42" width="12.5" height="18" rx="5"/>'],['Biceps','<ellipse cx="31" cy="68" rx="5.5" ry="12"/><ellipse cx="79" cy="68" rx="5.5" ry="12"/>'],['Core','<rect x="45" y="62" width="20" height="36" rx="7"/>'],['Quads','<ellipse cx="47" cy="135" rx="8.5" ry="25"/><ellipse cx="63" cy="135" rx="8.5" ry="25"/>'],['Calves','<ellipse cx="47" cy="186" rx="5.5" ry="16"/><ellipse cx="63" cy="186" rx="5.5" ry="16"/>']],
 back:[['Shoulders','<ellipse cx="147" cy="45" rx="9" ry="8"/><ellipse cx="183" cy="45" rx="9" ry="8"/>'],['Back','<path d="M151 40 Q165 36 179 40 L176 92 Q165 97 154 92 Z"/>'],['Triceps','<ellipse cx="141" cy="68" rx="5.5" ry="12"/><ellipse cx="189" cy="68" rx="5.5" ry="12"/>'],['Glutes','<ellipse cx="158" cy="106" rx="8.5" ry="9"/><ellipse cx="172" cy="106" rx="8.5" ry="9"/>'],['Hamstrings','<ellipse cx="157" cy="138" rx="7.5" ry="22"/><ellipse cx="173" cy="138" rx="7.5" ry="22"/>'],['Calves','<ellipse cx="157" cy="186" rx="6" ry="16"/><ellipse cx="173" cy="186" rx="6" ry="16"/>']]};
const MMBASE=['<circle cx="55" cy="18" r="11"/><rect x="50" y="28" width="10" height="8" rx="3"/><ellipse cx="29" cy="94" rx="4.5" ry="13"/><ellipse cx="81" cy="94" rx="4.5" ry="13"/><rect x="43" y="98" width="24" height="12" rx="5"/>','<circle cx="165" cy="18" r="11"/><rect x="160" y="28" width="10" height="8" rx="3"/><ellipse cx="139" cy="94" rx="4.5" ry="13"/><ellipse cx="191" cy="94" rx="4.5" ry="13"/>'];
function daysSinceGroups(){const gs={};Object.keys(GROUPS).forEach(k=>{let dd=99;const ss=st.workouts.sessions;for(let i=ss.length-1;i>=0;i--){if(ss[i].ex.some(e=>{const L=LIB[e.id];return L&&L.primary_muscles.some(m=>M2G[m]===k)})){dd=Math.round((new Date(dayKey())-new Date(ss[i].d))/D);break}}gs[k]=dd});return gs}
function openMuscles(mode){mode=mode||'vol';const ws=weekStart(),vol=setsByGroup(sessIn(ws,new Date(+ws+7*D))),gs=daysSinceGroups();
 const col=g=>{if(mode==='vol'){const n=vol[g]||0;return n?(n>=10?`rgba(166,220,182,${.45+.4*Math.min(n/14,1)})`:`rgba(242,194,123,${.3+.6*Math.min(n/10,1)})`):'rgba(255,255,255,.08)'}const d=gs[g];return d>=99?'rgba(255,255,255,.08)':d<2?'rgba(232,154,134,.85)':d<7?'rgba(166,220,182,.75)':'rgba(143,199,232,.8)'};
 const svg=`<svg viewBox="0 0 220 214" class="mmap"><g fill="rgba(255,255,255,.07)">${MMBASE.join('')}</g>${['front','back'].map(sd=>MM[sd].map(([g,sh])=>`<g fill="${col(g)}" stroke="rgba(0,0,0,.25)" stroke-width=".6"><title>${g}</title>${sh}</g>`).join('')).join('')}<text x="55" y="212" text-anchor="middle" fill="rgba(246,243,236,.55)" font-size="9">Front</text><text x="165" y="212" text-anchor="middle" fill="rgba(246,243,236,.55)" font-size="9">Back</text></svg>`;
 const legend=mode==='vol'?`<div class="mlg"><span><i style="background:rgba(255,255,255,.12)"></i>None</span><span><i style="background:rgba(242,194,123,.8)"></i>Some</span><span><i style="background:rgba(166,220,182,.85)"></i>10+ sets</span></div>`:`<div class="mlg"><span><i style="background:rgba(232,154,134,.85)"></i>Recovering</span><span><i style="background:rgba(166,220,182,.75)"></i>Ready</span><span><i style="background:rgba(143,199,232,.8)"></i>Waiting 7+ days</span></div>`;
 const neg=Object.keys(gs).filter(g=>gs[g]>=7&&gs[g]<99).sort((a,b)=>gs[b]-gs[a]),never=Object.keys(gs).filter(g=>gs[g]>=99);
 const list=mode==='vol'?Object.keys(GROUPS).map(g=>`<div class="hrow"><span>${g}</span><b class="num">${vol[g]||0} sets</b><span>${(vol[g]||0)>=10?'on target':(vol[g]||0)?'building':'none yet'}</span></div>`).join(''):Object.keys(GROUPS).map(g=>`<div class="hrow"><span>${g}</span><b class="num">${gs[g]>=99?'never':gs[g]===0?'today':gs[g]+' days ago'}</b><span>${gs[g]>=99?'':gs[g]<2?'recovering':gs[g]<7?'ready':'waiting'}</span></div>`).join('');
 openSheet(`<h3>Muscle map</h3><div class="dsel" id="mmode"><button data-m="vol" class="${mode==='vol'?'on':''}">This week's sets</button><button data-m="rec" class="${mode==='rec'?'on':''}">Recovery</button></div>${svg}${legend}${st.workouts.sessions.length&&(neg.length||never.length)?`<div class="tip">${neg.length?`Waiting a week or more: ${neg.map(g=>g+' ('+gs[g]+' d)').join(', ')}.`:''}${neg.length&&never.length?'<br>':''}${never.length?`Not trained yet: ${never.join(', ')}.`:''}</div>`:''}${list}<button class="sbtn" id="stc">Close</button>`);
 setTimeout(()=>lens($('mmode')),0);$('mmode').querySelectorAll('button').forEach(b=>b.onclick=()=>openMuscles(b.dataset.m));$('stc').onclick=closeSheet}

/* ================= strength balance, lifetime, import ================= */
function balanceHTML(L){const by=pred=>{let b=null;L.forEach(l=>{const X=LIB[l.id];if(!X||l.bw||!pred(X))return;const v=l.pr*(X.equipment==='barbell'?1:X.equipment==='dumbbell'?1.6:.85);if(!b||v>b.v)b={v,nm:l.nm}});return b};
 const sq=by(X=>X.movement_pattern==='squat'&&!/goblet/.test(X.id)),dl=by(X=>X.movement_pattern==='hinge'&&/deadlift/.test(X.id)&&!/romanian|rdl/.test(X.id)),bp=by(X=>X.movement_pattern==='horizontal_push'),oh=by(X=>X.movement_pattern==='vertical_push'&&!/pike/.test(X.id)),rw=by(X=>X.movement_pattern==='horizontal_pull'&&!/face_pull/.test(X.id));
 const pairs=[[bp,sq,.75,'Bench','your squat'],[sq,dl,.8,'Squat','your deadlift'],[oh,bp,.65,'Overhead press','your bench'],[rw,bp,.8,'Rows','your bench']].filter(p=>p[0]&&p[1]);
 const bw=lastWeight(),bws=[['Bench',bp,1],['Squat',sq,1.25],['Deadlift',dl,1.5]].filter(x=>x[1]);
 if(!pairs.length&&!bws.length)return '<h4>Strength balance</h4><p class="note">Appears once you have logged at least two of: bench, squat, deadlift, overhead press and a row.</p>';
 return `<h4>Strength balance</h4>${pairs.map(([a,b,t,A,B])=>{const r=a.v/b.v/t,pc=Math.round(r*100),msg=r<.85?`${A} is lagging behind ${B}`:r>1.15?`${A} is strong for ${B}`:`${A} is in balance with ${B}`;return `<div class="bal"><div><b>${msg}</b><span>${Math.round(a.v)} vs ${Math.round(b.v)} kg, ${pc}% of the usual ratio</span></div><div class="bbar"><i style="left:${Math.max(2,Math.min(98,50+(r-1)*100))}%" class="${r<.85||r>1.15?'off':''}"></i></div></div>`}).join('')}
 ${bws.length?`<div class="labs">${bws.map(([n,x,g])=>`<div><span>${n}</span><b class="num ${x.v/bw>=g?'hk-g':''}">${(x.v/bw).toFixed(2)}× body weight</b></div>`).join('')}</div><p class="note">Estimated one-rep max against your latest weigh-in (${bw} kg). Common intermediate marks: bench 1×, squat 1.25×, deadlift 1.5×. Dumbbell lifts are converted roughly.</p>`:''}`}
const lifetime=()=>st.workouts.sessions.reduce((a,s)=>a+s.ex.reduce((b,e)=>b+e.sets.reduce((c,x)=>c+x[0]*x[1],0),0),0);
function parseCSV(t){const first=t.split('\n')[0],sep=first.split(';').length>first.split(',').length?';':',',rows=[];let row=[],f='',q=false;
 for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===sep){row.push(f);f=''}else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}else if(c!=='\r')f+=c}
 if(f||row.length){row.push(f);rows.push(row)}return rows}
function parseD(s){s=(s||'').trim();let d=new Date(s.replace(' ','T'));if(!isNaN(d))return d;const m=s.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})(?:,?\s+(\d{1,2}):(\d{2}))?/);if(m){d=new Date(+m[3],['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(m[2].toLowerCase()),+m[1],+(m[4]||12),+(m[5]||0));if(!isNaN(d))return d}return null}
function guessDay(ex,name){const t=(name||'').toLowerCase();for(const k of ['push','pull','legs','cardio'])if(t.includes(k))return k[0].toUpperCase()+k.slice(1);
 const c={Push:0,Pull:0,Legs:0};ex.forEach(e=>{const L=LIB[e.id];if(!L)return;L.primary_muscles.forEach(m=>{const g=M2G[m];if(['Chest','Shoulders','Triceps'].includes(g))c.Push++;else if(['Back','Biceps'].includes(g))c.Pull++;else if(['Quads','Hamstrings','Glutes','Calves'].includes(g))c.Legs++})});
 const b=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return b[1]?b[0]:'Push'}
function importLog(text){const R=parseCSV(text);if(R.length<2)throw new Error('File is empty');const H=R[0].map(h=>h.trim().toLowerCase().replace(/^﻿/,''));
 const ix=n=>H.findIndex(h=>n.includes(h)),iD=ix(['date','start_time']),iE=ix(['exercise name','exercise_title']),iW=H.findIndex(h=>h.startsWith('weight')),iR=ix(['reps']),iT=ix(['set_type']),iN=ix(['workout name','title']),iS=ix(['seconds','duration_seconds']);
 if(iD<0||iE<0||iR<0)throw new Error('This does not look like a Strong or Hevy export');const lbs=iW>=0&&/lb/.test(H[iW]);
 const norm=s=>s.toLowerCase().replace(/[^a-z]/g,''),byName={};Object.values(LIB).forEach(L=>byName[norm(L.name)]=L.id);
 const AL={squat:'barbell_back_squat',barbellsquat:'barbell_back_squat',backsquat:'barbell_back_squat',frontsquat:'barbell_front_squat',deadlift:'conventional_deadlift',barbelldeadlift:'conventional_deadlift',sumodeadlift:'sumo_deadlift',romaniandeadlift:'romanian_deadlift',benchpress:'barbell_bench_press',barbellbenchpress:'barbell_bench_press',inclinebenchpress:'incline_barbell_bench_press',overheadpress:'barbell_overhead_press',barbelloverheadpress:'barbell_overhead_press',militarypress:'barbell_overhead_press',bentoverrow:'barbell_bent_over_row',barbellrow:'barbell_bent_over_row',pullup:'pull_up',chinup:'chin_up',latpulldown:'lat_pulldown',legpress:'leg_press',hipthrust:'barbell_hip_thrust',bicepcurl:'barbell_bicep_curl',tricepspushdown:'cable_tricep_pushdown',triceppushdown:'cable_tricep_pushdown',lateralraise:'dumbbell_lateral_raise',legextension:'leg_extension',lyinglegcurl:'lying_leg_curl',seatedlegcurl:'seated_leg_curl',facepull:'cable_face_pull',plank:'plank'};
 Object.entries(AL).forEach(([k,v])=>{if(LIB[v]&&!byName[k])byName[k]=v});
 const resolve=name=>{const m=name.match(/^(.*?)\s*\((.*?)\)\s*$/),cs=[name,m?m[2]+' '+m[1]:null,m?m[1]:null].filter(Boolean);for(const c of cs){const id=byName[norm(c)];if(id)return id}
  const id='imp_'+norm(name).slice(0,40);st.custom=st.custom||{};if(!st.custom[id])st.custom[id]={id,name,primary_muscles:[],secondary_muscles:[],equipment:'other',type:'isolation',movement_pattern:'other'};return id};
 const S={};for(const r of R.slice(1)){if(!r[iE])continue;const dt=parseD(r[iD]);if(!dt)continue;const k=dayKey(dt),key=k+'|'+(iN>=0?r[iN]:''),typ=iT>=0?(r[iT]||'').toLowerCase():'';
  let w=parseFloat(r[iW])||0;if(lbs)w=Math.round(w*.4536*4)/4;const rep=parseFloat(r[iR])||(iS>=0?parseFloat(r[iS])||0:0);if(!rep)continue;
  const s=S[key]=S[key]||{d:k,name:iN>=0?r[iN]:'',ex:{}},id=resolve(r[iE].trim()),e=s.ex[id]=s.ex[id]||{id,nm:LIB[id]?LIB[id].name:r[iE].trim(),sets:[]};
  if(typ==='warmup')(e.warm=e.warm||[]).push([w,rep]);else e.sets.push(typ==='dropset'?[w,rep,null,'d']:[w,rep,null])}
 const have=new Set(st.workouts.sessions.map(s=>s.d+'|'+s.ex.map(e=>e.id).sort().join()));let n=0;
 Object.values(S).forEach(s=>{const ex=Object.values(s.ex).filter(e=>e.sets.length);if(!ex.length)return;const sig=s.d+'|'+ex.map(e=>e.id).sort().join();if(have.has(sig))return;st.workouts.sessions.push({d:s.d,day:guessDay(ex,s.name),ex,src:'import'});n++});
 st.workouts.sessions.sort((a,b)=>a.d<b.d?-1:1);return n}
function pickImport(){const inp=document.createElement('input');inp.type='file';inp.accept='.csv,text/csv';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;try{const txt=await f.text();undo('Workouts imported');const n=importLog(txt);save();toast(n?`Imported ${n} workouts`:'Nothing new to import');closeSheet();renderTrain()}catch(e){toast(e.message)}};inp.click()}

/* ================= home ================= */
function card(id,html,cls=''){return `<div class="card glass ${cls}" data-r="24" data-id="${id}">${html}</div>`}
function renderHome(){sceneFromData();const q=quitStats(),sc=scores();
 $('day').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});$('greet').textContent=greetWord()+', '+st.name;
 tickHome();
 const arc=$('arc');
 if(sc&&sc.recovery!=null){const r=sc.recovery,vd=verdict(r);countTo($('rec'),r);arc.style.strokeDashoffset=283*(1-r/100);arc.style.stroke=r>66?'#f2c27b':r>33?'#d9b98c':'#c98c7a';$('verdict').textContent=vd[0];$('why').textContent=(sc.isToday?'':'From '+sc.date+'. ')+vd[1]}
 else if(sc&&sc.base<3){$('rec').textContent='–';arc.style.strokeDashoffset=283*(1-(sc.base+1)/3);arc.style.stroke='#a6dcb6';$('verdict').textContent='Learning your baseline';$('why').textContent=`${sc.base+1} of 3 nights so far. Recovery appears once it knows your normal.`}
 else{$('rec').textContent='–';arc.style.strokeDashoffset=283;$('verdict').textContent=st.settings.worker?'Waiting for Apple Health':'Connect Apple Health';$('why').textContent='Your recovery score appears after the first sync.'}
 let h='';
 if(sc){const d=sc.d,arrow=(v,b,inv)=>v==null||b==null?'':((inv?v<b:v>b)?' ↑':' ↓');const cls=(v,b,inv)=>v==null||b==null?'':((inv?v<b:v>b)?'up':'dn');
  h+=card('rec',`<h2>Recovery <span>vs your ${sc.base}-day baseline</span></h2>${sc.skipped?`<p class="note">Watch data from the last ${sc.skipped>1?sc.skipped+' nights':'night'} looked off (very short sleep or odd readings), so this shows the last good night instead.</p>`:''}${sc.dis?'<p class="note">Duty night. A lower score is expected, and this night stays out of your baseline.</p>':''}<div class="big num">${sc.recovery??'–'}<small>%</small></div>
  <div class="stats num"><div>HRV<b class="${cls(d.hrv,sc.avgHrv)}">${d.hrv!=null?d.hrv+' ms'+arrow(d.hrv,sc.avgHrv):'–'}</b></div><div>Resting HR<b class="${cls(d.rhr,sc.avgRhr,1)}">${d.rhr!=null?d.rhr+' bpm'+(arrow(d.rhr,sc.avgRhr,1)?(d.rhr<sc.avgRhr?' ↓':' ↑'):''):'–'}</b></div>
  <div>Sleep<b>${d.sleep_min!=null?Math.floor(d.sleep_min/60)+'h '+pad(Math.round(d.sleep_min%60))+'m':'–'}</b></div><div>Resp. rate<b>${d.resp??'–'}</b></div></div>`);
  h+=`<div class="row2">${card('load',`<h2>Load</h2><div class="big num">${sc.load}<small> /21</small></div><div class="bar"><i style="width:${sc.load/21*100}%"></i></div><p class="note">${sc.recovery!=null?verdict(sc.recovery)[1].replace('Load target today','Target'):'From workouts and energy'}</p>`)}
  ${card('sleep',`<h2>Sleep</h2><div class="big num">${sc.sleepScore??'–'}<small>%</small></div><div class="bar"><i style="width:${sc.sleepScore||0}%;background:var(--good)"></i></div><p class="note">Need about 8h</p>`)}</div>`}
 else h+=card('connect',`<h2>Apple Health</h2><p style="margin-top:6px">Sync resting heart rate, HRV, sleep and workouts to unlock recovery, load and sleep scores.</p><button class="cta" id="gohealth" data-keep>Set up sync</button>`);
 h+=dutyCard()+recapCard();
 if(!q){const td=dayKey(),n=st.smokes.filter(x=>dayKey(new Date(x.t))===td).length,wk=Array.from({length:7},(_,i)=>{const k=dayKey(new Date(Date.now()-(6-i)*D));return st.smokes.filter(x=>dayKey(new Date(x.t))===k).length}),mx=Math.max(1,...wk);
  h+=card('quit',`<h2>Smoking <span>no quit day yet</span></h2><div class="big num">${n}<small> today</small></div><div class="wkb">${wk.map((v,i)=>`<i style="height:${Math.max(3,v/mx*36)}px" class="${i===6?'t':''}"></i>`).join('')}</div><p class="note">Last 7 days · ${wk.reduce((a,b)=>a+b,0)} cigarettes</p><button class="hold" id="hsmoke"><span>Hold to log a cigarette</span></button><button class="lnk" id="esmoke">Log earlier cigarettes</button><button class="cta" id="goquit">Set quit day</button>`)}
 else if(q.pre)h+=card('quit',`<h2>Cutting down <span>quit day in ${dur(q.countdown)}</span></h2><div class="big num">${q.today}<small> / ${q.target} today</small></div><div class="bar"><i style="width:${Math.min(100,q.target?q.today/q.target*100:100)}%;background:${q.today>q.target?'var(--bad)':'var(--gold)'}"></i></div>
  <button class="hold" id="hsmoke"><span>Hold to log a cigarette</span></button><button class="lnk" id="esmoke">Log earlier cigarettes</button>`);
 else h+=card('quit',`<h2>Smoke-free <span>${Math.round(q.pct*100)}% not smoked</span></h2><div class="stats num" style="margin-top:6px"><div>Streak<b>${dur(q.streak)}</b></div><div>Not smoked<b>${nf(q.avoided)}</b></div><div>Saved<b>${inr(q.saved)}</b></div><div>Cravings beaten<b>${st.cravings.filter(c=>c.beaten).length}</b></div></div>
  <button class="hold" id="hsmoke"><span>Hold to log a slip</span></button><button class="lnk" id="esmoke">Log an earlier slip</button>`);
 const cafDay=st.intake.caf.filter(c=>dayKey(new Date(c.t))===dayKey()).reduce((a,c)=>a+c.mg,0);
 h+=card('fuel',`<h2>Fuel <span>${nf(cafDay)} mg caffeine today</span></h2><div class="liq" id="liq"><i></i><span><span>Hold to pour water</span><b class="num">0 ml</b></span></div>
  <div class="mrow" style="margin-top:14px"><span>Protein</span><div class="bar"><i style="width:${Math.min(100,proteinToday()/st.settings.proteinGoal*100)}%;background:#e3a86b"></i></div><b class="num" style="width:auto">${nf(proteinToday())}/${st.settings.proteinGoal} g</b></div><div class="chips" id="pro">${[10,20,30].map(g=>`<button data-g="${g}">+${g} g</button>`).join('')}<button data-g="-10">−10</button></div><p class="note" style="margin-top:12px">Foods${foodDay().kcal?` · ${nf(foodDay().kcal)} kcal today`:''}</p><div class="chips" id="fds" style="margin-top:6px">${ensureFoods().map((f,k)=>`<button data-k="${k}">${esc(f.nm)} · ${f.p} g</button>`).join('')}<button id="qadd">+ Quick add</button></div><p class="note" style="margin-top:12px">Caffeine</p><div class="chips" id="caf" style="margin-top:6px">${[['Espresso',64],['Coffee',95],['Tea',47],['Cola',34]].map(([n,mg])=>`<button data-mg="${mg}">${n} · ${mg}</button>`).join('')}</div><p class="note">${esc(cafLine())}</p>`);
 {const H=ensureHabits(),td=H.log[dayKey()]=H.log[dayKey()]||[];const sd=st.health.days[dayKey()];if(sd&&sd.steps>=8000&&H.items.some(i=>i.id==='steps')&&!td.includes('steps'))td.push('steps');
  h+=card('stack',`<h2>Daily stack <span>${H.items.filter(i=>td.includes(i.id)).length} of ${H.items.length} today</span></h2><div class="hab">${H.items.map(it=>{const k=habitStreak(it.id);return `<button class="hb ${td.includes(it.id)?'on':''}" data-id="${esc(it.id)}"><i></i><span>${esc(it.n)}</span><em>${k>1?k+' day streak':''}</em></button>`}).join('')}</div><button class="cta" id="habedit">Edit stack</button>`)}
 h+=bodyCard()+cardioCard()+checkinCard()+heartCard()+streakCard()+backupCard()+journalCard()+whyCard();
 const ev=[...st.cravings,...st.smokes].filter(x=>Date.now()-x.t<30*D);
 h+=card('ins',`<h2>Danger hours <span>last 30 days</span></h2>${ev.length>=1?`<svg class="fig" id="dh"></svg><p class="note" id="dhs"></p>`:'<p class="note">Log cravings with SOS, and any cigarettes, to see when they hit hardest.</p>'}`);
 const ks=Object.keys(st.health.days).sort().slice(-14).filter(k=>st.health.days[k].rhr);
 if(ks.length>=3)h+=card('hr',`<h2>Resting heart rate <span>${ks.length} days</span></h2><svg class="fig" id="hrfig"></svg>`);
 h+=`<p class="note" style="text-align:center">Everything stays encrypted on this phone</p>`;
 RO.forEach(r=>r.disconnect());RO.clear();
 $('dash').innerHTML=h;arrangeHome();
 cards=[...$('dash').querySelectorAll('.card')];cards.forEach(c=>{if(revealed.has(c.dataset.id)){c._a=1;c.style.opacity=1}else c._a=0});
 if($('gohealth'))$('gohealth').onclick=openHealth;if($('goquit'))$('goquit').onclick=openQuit;
 hold($('hsmoke'),900,logSmoke,'Logged');if($('esmoke'))$('esmoke').onclick=logEarlier;bindWater();
 $('caf').querySelectorAll('button').forEach(b=>b.onclick=()=>{const mg=+b.dataset.mg;undo(`+${mg} mg caffeine`);st.intake.caf.push({t:Date.now(),mg});outbox({type:'caffeine',mg});save();b.classList.add('on');tone(600,.04);setTimeout(()=>renderHome(),350)});
 $('pro').querySelectorAll('button').forEach(b=>b.onclick=()=>{addProtein(+b.dataset.g);tone(560,.03);renderHome()});
 $('dash').querySelectorAll('.hb').forEach(b=>b.onclick=()=>{toggleHabit(b.dataset.id);b.classList.toggle('on');setTimeout(renderHome,450)});$('habedit').onclick=editHabits;
 bindHomeExtras();bindNew();
 if(ev.length>=1)drawDanger(ev);if(ks.length>=3)drawHr(ks);
 renderJourney();refreshGlass();measure()}
function countTo(el,v){const from=+el.dataset.v||0,t0=performance.now();el.dataset.v=v;const tick=()=>{const k=Math.min((performance.now()-t0)/1200,1),e=1-Math.pow(1-k,3);el.textContent=Math.round(from+(v-from)*e);if(k<1)requestAnimationFrame(tick)};tick()}
let showMore=false,lastCtx='';
function homeCtx(){const now=Date.now(),h=new Date().getHours(),nd=nextDuty(),duty=!!nd&&(nd.rep-now<20*3600000);
 const ph=h>=4&&h<11?'morning':h<17?'day':h<22?'evening':'night',dow=new Date().getDay();
 const ord={morning:['rec','load','body','quit','fuel','stack'],day:['quit','fuel','stack','rec','load'],evening:['quit','stack','jr','fuel','why','rec'],night:['jr','quit','stack','rec']}[ph].slice();
 if(duty)ord.unshift('duty');if(backupDue())ord.unshift('bk');if(ph==='morning')ord.push('heart','streaks');if(dow===0||dow===1)ord.push('recap');ord.push('connect');return {ph,key:ph+duty+dow,ord}}
function arrangeHome(){const dash=$('dash'),c=homeCtx();lastCtx=c.key;const els=[...dash.children],id=e=>e.dataset.id||(e.querySelector('.card')||{dataset:{}}).dataset.id;
 els.forEach(e=>{if(modOff(id(e))){e.remove()}});const live=[...dash.children];els.length=0;live.forEach(e=>els.push(e));
 const top=[],rest=[];c.ord.forEach(k=>{const e=els.find(x=>id(x)===k);if(e&&!top.includes(e))top.push(e)});els.forEach(e=>{if(!top.includes(e))rest.push(e)});
 const lab={morning:'This morning',day:'Today',evening:'This evening',night:'Tonight'}[c.ph];
 dash.innerHTML='';const hd=document.createElement('p');hd.className='ctxh';hd.textContent=lab;dash.appendChild(hd);top.forEach(e=>dash.appendChild(e));
 if(rest.length){const b=document.createElement('button');b.className='morebtn glass';b.dataset.r='20';const paint=()=>b.textContent=showMore?'Show less':`Everything else · ${rest.length} more`;paint();
  const box=document.createElement('div');box.className='more'+(showMore?' on':'');rest.forEach(e=>box.appendChild(e));dash.appendChild(b);dash.appendChild(box);
  b.onclick=()=>{showMore=!showMore;box.classList.toggle('on',showMore);paint();tone(showMore?540:460,.03);setTimeout(()=>{if(typeof refreshGlass==='function')refreshGlass()},50)}}}
function checkCtx(){if(lastCtx&&S.view==='home'&&!sheet.classList.contains('open')&&homeCtx().key!==lastCtx)renderHome()}
function tickHome(){const q=quitStats();if(!q){$('sfl').textContent='Quit day';$('sf').textContent='Not set';return}
 if(q.pre){$('sfl').textContent='Quit day in';$('sf').textContent=dur(q.countdown)}else{$('sfl').textContent='Smoke-free';$('sf').textContent=dur(q.span)}}
function drawDanger(ev){const hrs=Array(24).fill(0),tr={};ev.forEach(x=>{hrs[new Date(x.t).getHours()]++;(x.trig||[]).forEach(t=>tr[t]=(tr[t]||0)+1)});const mx=Math.max(...hrs),hi=hrs.indexOf(mx);
 figure($('dh'),(W,Hh)=>{const bw=W/24;return hrs.map((v,i)=>{const bh=Math.max(2,(Hh-18)*v/mx);return `<rect x="${i*bw+1}" y="${Hh-16-bh}" width="${bw-2}" height="${bh}" rx="2" fill="${i===hi?'#f2c27b':'rgba(246,243,236,.35)'}"/>`}).join('')+[0,6,12,18].map(i=>`<text x="${i*bw+1}" y="${Hh-2}" fill="rgba(246,243,236,.6)" font-size="11">${pad(i)}</text>`).join('')});
 const top=Object.entries(tr).sort((a,b)=>b[1]-a[1])[0];$('dhs').textContent=`Hardest hour: ${pad(hi)}:00 to ${pad((hi+1)%24)}:00.`+(top?` Top trigger: ${top[0]}.`:'')}
function drawHr(ks){const vs=ks.map(k=>st.health.days[k].rhr),mn=Math.min(...vs)-2,mx=Math.max(...vs)+2;
 figure($('hrfig'),(W,Hh)=>{const pts=vs.map((v,i)=>[i/(vs.length-1)*(W-8)+4,(1-(v-mn)/(mx-mn))*(Hh-20)+8]);const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' '),L=pts[pts.length-1];
  return `<path d="${d}" fill="none" stroke="#a6dcb6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${L[0]}" cy="${L[1]}" r="4" fill="#a6dcb6"/><text x="4" y="${Hh-2}" fill="rgba(246,243,236,.6)" font-size="11">${vs[0]} bpm</text><text x="${W-4}" y="12" text-anchor="end" fill="#f6f3ec" font-size="12">${vs[vs.length-1]} bpm</text>`})}
const JM=[[20/1440,'20 minutes','Heart rate settles','Pulse and blood pressure begin to drop toward normal.'],[.5,'12 hours','Carbon monoxide clears','Blood oxygen returns to a normal level.'],[14,'2 weeks to 3 months','Circulation improves','Lung function rises and exercise starts to feel easier.'],[30,'1 to 9 months','Breathing eases','Coughing and shortness of breath decrease.'],[365,'1 year','Heart risk halves','Excess risk of coronary heart disease is about half that of a smoker.']];
function renderJourney(){const q=quitStats(),fd=q&&!q.pre?q.freeDays:-1;$('ms').innerHTML=JM.map(([d,t,h,p])=>`<div class="glass" data-r="24"><div class="t">${t}${fd>=d?' · reached ✓':''}</div><h3>${h}</h3><p>${p}</p></div>`).join('');msEls=[...$('ms').children];msEls.forEach(el=>el._a=0)}

/* ================= train ================= */
let LIB={};const libReady=fetch(mu('a/exercises.json')).catch(()=>fetch('a/exercises.json')).then(r=>r.json()).then(d=>{d.forEach(x=>LIB[x.id]=x)}).catch(()=>{});
const TPL={Push:[['barbell_bench_press','Barbell Bench Press',4,'6-8'],['incline_dumbbell_bench_press','Incline Dumbbell Bench Press',3,'8-12'],['seated_dumbbell_shoulder_press','Seated Dumbbell Shoulder Press',3,'8-12'],['dumbbell_lateral_raise','Dumbbell Lateral Raise',3,'12-20'],['cable_tricep_pushdown','Cable Tricep Pushdown',3,'10-15'],['overhead_dumbbell_tricep_extension','Overhead Dumbbell Tricep Extension',2,'10-15']],
 Pull:[['lat_pulldown','Lat Pulldown',4,'8-12'],['barbell_bent_over_row','Barbell Bent-Over Row',3,'6-10'],['seated_cable_row','Seated Cable Row',3,'8-12'],['cable_face_pull','Cable Face Pull',3,'12-20'],['dumbbell_bicep_curl','Dumbbell Bicep Curl',3,'8-12'],['hammer_curl','Hammer Curl',2,'10-15']],
 Legs:[['barbell_back_squat','Barbell Back Squat',4,'5-10'],['romanian_deadlift','Barbell Romanian Deadlift',3,'6-10'],['leg_press','Leg Press',3,'8-15'],['lying_leg_curl','Lying Leg Curl',3,'10-15'],['standing_machine_calf_raise','Standing Machine Calf Raise',4,'10-15'],['zone2','Zone 2 cardio',1,'20-30']],
 Cardio:[['zone2','Zone 2 cardio',1,'30-45'],['plank','Plank',3,'30-60'],['dead_bug','Dead Bug',3,'10-16']],Rest:[]};
const SEED={barbell_bench_press:[60,[8,8,8,8]],incline_dumbbell_bench_press:[22.5,[11,10,9]],seated_dumbbell_shoulder_press:[20,[10,9,8]],dumbbell_lateral_raise:[8,[16,15,14]],cable_tricep_pushdown:[25,[15,15,15]],overhead_dumbbell_tricep_extension:[20,[12,11]],lat_pulldown:[55,[12,11,10,10]],barbell_bent_over_row:[50,[10,9,8]],seated_cable_row:[50,[12,12,12]],cable_face_pull:[20,[18,16,15]],dumbbell_bicep_curl:[12.5,[12,10,9]],hammer_curl:[12.5,[13,12]],barbell_back_squat:[80,[8,8,7,6]],romanian_deadlift:[70,[10,10,10]],leg_press:[140,[12,12,11]],lying_leg_curl:[35,[14,13,12]],standing_machine_calf_raise:[60,[15,14,13,12]]};
const DAYS=['Push','Pull','Legs','Cardio','Rest'];
function ensurePlans(){const W=st.workouts;if(!W.plans){W.plans={};for(const [k,v] of Object.entries(TPL))W.plans[k]=v.map(([id,nm,sets,rg])=>({id,nm,sets,rg}))}}
let selType=null,hotel=false,plan=[],openIdx=-1;
const daysSince=t=>{const ss=st.workouts.sessions;for(let i=ss.length-1;i>=0;i--)if(ss[i].day===t)return Math.round((new Date(dayKey())-new Date(ss[i].d))/D);return 99};
function suggestType(){const W=st.workouts,rot=(W.rotation&&W.rotation.length?W.rotation:['Push','Pull','Legs']);const doneToday=W.sessions.filter(s=>s.d===dayKey()).map(s=>s.day);
 if(W.draft&&W.draft.v===3&&W.draft.d===dayKey())return W.draft.day;
 let best=rot[0],bd=-1;rot.forEach(t=>{const d=daysSince(t);if(!doneToday.includes(t)&&d>bd){bd=d;best=t}});return best}
function lastFor(id){const ss=st.workouts.sessions;for(let i=ss.length-1;i>=0;i--){if(ss[i].dl)continue;const e=ss[i].ex.find(x=>x.id===id);if(e&&e.sets.length)return e}return null}
const START={barbell:20,dumbbell:10,cable:20,machine:20,kettlebell:12,band:0,bodyweight:0,other:10};
function mkItem(p){const L=lastFor(p.id),eq=LIB[p.id]?LIB[p.id].equipment:'other';
 const lw=L?Math.max(...L.sets.map(s=>s[0])):p.id==='zone2'?0:(START[eq]??10);const ls=L?L.sets.filter(s=>s[0]===lw):[],last=ls.map(s=>s[1]),rirs=ls.map(s=>s[2]).filter(v=>v!=null);
 const [lo,hi]=String(p.rg||'8-12').split('-').map(Number);const top=hi&&p.id!=='zone2'&&last.length>=p.sets&&last.every(r=>r>=hi),grind=top&&rirs.length&&rirs.every(v=>v===0),hit=top&&!grind,miss=lo&&p.id!=='zone2'&&last.filter(r=>r<lo).length>=2;
 return {id:p.id,nm:p.nm,sets:p.sets,rg:p.rg,w0:lw,w:hit?lw+2.5:lw,last,reps:lo||last[0]||10,done:[],sug:hit?`All sets hit ${hi} last time · weight up 2.5 kg`:grind?`Hit ${hi} but at your limit · same weight, keep a rep in reserve`:miss?`Missed ${lo} reps last time · same weight, own the reps`:(!L&&p.id!=='zone2'?'First time · set your working weight, then log':'')}}
function mkPlan(){ensurePlans();const W=st.workouts;if(!selType)selType=suggestType();const day=selType;
 if(W.draft&&W.draft.v===3&&W.draft.d===dayKey()&&W.draft.day===day){plan=W.draft.plan;hotel=!!W.draft.hotel;return}
 plan=(W.plans[day]||[]).map(mkItem);if(hotel)applyHotel();applyLite()}
function saveDraft(){if(selType&&selType!=='Rest'){st.workouts.draft={v:3,d:dayKey(),day:selType,plan,hotel};save()}}
function applyHotel(){plan=plan.map(x=>{const L=LIB[x.id];if(!L||['dumbbell','bodyweight'].includes(L.equipment))return x;const alt=LIB[L.alternatives[0]];
 return alt?Object.assign({},mkItem({id:alt.id,nm:alt.name,sets:x.sets,rg:alt.suggested_rep_range}),{sug:'Swapped for hotel gym'}):x})}
const wt=x=>x.id==='zone2'?'':x.w?x.w+' kg':'Bodyweight';
function weekDays(){const ws=weekStart();return Array.from({length:7},(_,i)=>{const d=dayKey(new Date(+ws+i*D));return {d,s:st.workouts.sessions.filter(x=>x.d===d)}})}
function renderTrain(){ensurePlans();const W=st.workouts;if(!selType)selType=suggestType();const d=selType,sug=suggestType();
 $('tdate').textContent=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
 $('ttitle').textContent=d==='Rest'?'Rest day':d;
 $('tsub').textContent=d==='Rest'?'Recovery counts as training. Walk, stretch, sleep.':`${plan.length} exercises · about ${Math.round(plan.reduce((a,x)=>a+(x.id==='zone2'?25:x.sets*2.6),0)/5)*5} min`+(d===sug?' · next in your rotation':'')+(planVol()?` · ${nf(planVol())} kg lifted`:'');
 renderLite();const wd=weekDays(),done=wd.filter(x=>x.s.length).length;
 $('week').innerHTML=wd.map((x,i)=>`<button class="${x.d===dayKey()?'on':''} ${x.s.length?'dn':''}" data-i="${i}">${'MTWTFSS'[i]}<b>${x.s.length?x.s[0].day:x.d>dayKey()?'·':x.d===dayKey()?'Today':'Rest'}</b></button>`).join('');
 $('week').querySelectorAll('button').forEach(b=>b.onclick=()=>dayDetail(wd[+b.dataset.i].d));
 $('pick').innerHTML=['Push','Pull','Legs','Cardio','Rest'].map(t=>`<button class="${t===d?'on':''}" data-t="${t}">${t}${t===sug&&t!==d?' ·':''}</button>`).join('');lens($('pick'));
 $('pick').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.t===selType)return;selType=b.dataset.t;openIdx=-1;if(st.workouts.draft&&st.workouts.draft.d===dayKey()&&!plan.some(x=>x.done.length))st.workouts.draft=null;mkPlan();tone(520,.03);renderTrain()});
 const gs={};Object.keys(GROUPS).forEach(k=>{let dd=99;const ss=W.sessions;for(let i=ss.length-1;i>=0;i--){if(ss[i].ex.some(e=>{const L=LIB[e.id];return L&&L.primary_muscles.some(m=>M2G[m]===k)})){dd=Math.round((new Date(dayKey())-new Date(ss[i].d))/D);break}}gs[k]=dd});
 const rec=Object.keys(gs).filter(k=>gs[k]<2),od=Object.keys(gs).filter(k=>gs[k]>=7&&gs[k]<99);
 $('wk').innerHTML=`${done} of ${W.target} sessions this week`+(W.sessions.length?`<span class="mus">${rec.length?`<b class="r">Recovering</b> ${rec.join(', ')}`:''}${od.length?` <b class="o">Waiting</b> ${od.join(', ')}`:''}${!rec.length&&!od.length?' <b class="g">All muscle groups ready</b>':''}</span>`:'');
 $('hotel').classList.toggle('on',hotel);$('finish').style.display=d==='Rest'?'none':'';document.querySelector('#v-train .hint').style.display=d==='Rest'?'none':'';$('addex').style.display=d==='Rest'?'none':'';
 $('exl').innerHTML=d==='Rest'?`<div class="exr"><div class="sl glass" data-r="22"><div class="nm">Not training today. That's fine, the plan moves with you: your next session is ${esc(sug==='Rest'?'Push':sug)} whenever you're ready.</div></div></div>`:plan.length?plan.map((x,i)=>`<div class="exr" data-i="${i}"><div class="under"><span class="l">Log set ✓</span><span class="r">Swap ⇄</span></div>
  <div class="sl glass" data-r="22"><div class="exh"><div class="nm">${esc(x.nm)}<small class="num">${x.ss?'<em class="ssb">Superset ↓</em> ':''}${i>0&&plan[i-1].ss?'<em class="ssb">↑ Superset</em> ':''}${x.sets} × ${esc(x.rg)}${x.id==='zone2'?' min':isTimed(x)?' sec':''}${perSide(x)?' each side':''}${wt(x)?' · '+wt(x):''}${x.last.length?' · last '+x.last.join(', '):''}</small></div><div class="hdl" aria-label="Reorder">≡</div></div>
  <div class="dots">${Array.from({length:x.sets},(_,k)=>`<i class="${k<x.done.length?'d':''}"></i>`).join('')}</div>${x.sug?`<div class="sug">${esc(x.sug)}</div>`:''}
  <div class="edit"><div class="stp">${x.id==='zone2'?'<div class="stepper"><b class="num">Zone 2<small>heart rate easy</small></b></div>':stepperHTML('sw'+i,x.w,'kg')}${stepperHTML('sr'+i,x.reps,unitOf(x))}</div>${x.id==='zone2'?'':`<div class="dsel stype" id="stp${i}">${[['s','Working'],['w','Warm-up'],['d','Drop set']].map(([v,l])=>`<button data-v="${v}" class="${(x.mode||'s')===v?'on':''}">${l}</button>`).join('')}</div>`}
  ${x.id==='zone2'?'':`<p class="note">Reps left in the tank</p><div class="dsel rir" id="rir${i}">${[0,1,2,3,4].map(v=>`<button data-v="${v}" class="${(x.rir??2)===v?'on':''}">${v===4?'4+':v}</button>`).join('')}</div>`}${LIB[x.id]&&LIB[x.id].equipment==='barbell'?`<p class="note" id="pl${i}">${plateText(x.w)}</p>`:''}<button class="logb" data-a="log">${(x.mode||'s')==='w'?'Log warm-up set':(x.mode||'s')==='d'?'Log drop set':`Log set ${Math.min(x.done.length+1,x.sets)} of ${x.sets}`}</button>${setList(x)}<svg class="mini" id="hist${i}"></svg><div class="chips"><button data-a="set+">+ set</button><button data-a="set-">− set</button>${i<plan.length-1?`<button data-a="ss" class="${x.ss?'on':''}">${x.ss?'Superset on':'Superset with next'}</button>`:''}<button data-a="del">Remove</button></div></div></div></div>`).join('')
  :`<div class="exr"><div class="sl glass" data-r="22"><div class="nm">Rest day. Keep load low today. A 30-minute walk counts.</div></div></div>`;
 $('exl').querySelectorAll('.exr[data-i]').forEach(bindRow);renderStack();
 if(openIdx>=0){const r=$('exl').children[openIdx];if(r){r.classList.add('open');drawHist(openIdx)}}
 refreshGlass();measure()}
function drawHist(i){const x=plan[i],ss=st.workouts.sessions.map(s=>s.ex.find(e=>e.id===x.id)).filter(Boolean).slice(-10);const svg=$('hist'+i);if(!svg)return;
 if(ss.length<2){svg.outerHTML='<p class="note">History appears after two sessions.</p>';return}
 const vs=ss.map(e=>Math.max(...e.sets.map(([w,r])=>w*(1+r/30))));const mn=Math.min(...vs),mx=Math.max(...vs)+.01;
 figure(svg,(W,Hh)=>{const pts=vs.map((v,k)=>[k/(vs.length-1)*(W-8)+4,(1-(v-mn)/(mx-mn))*(Hh-16)+6]);return `<path d="${pts.map((p,k)=>(k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ')}" fill="none" stroke="#f2c27b" stroke-width="2"/><text x="4" y="${Hh-1}" fill="rgba(246,243,236,.6)" font-size="10">Estimated 1-rep max · ${Math.round(vs[0])} → ${Math.round(vs[vs.length-1])} kg</text>`})}
function logSet(i){const x=plan[i],m=x.mode||'s';
 if(m==='w'){undo('Warm-up logged');(x.warm=x.warm||[]).push({w:x.w,r:x.reps});tone(480,.03);saveDraft();renderTrain();return}
 if(m==='d'){undo('Drop set logged');(x.drop=x.drop||[]).push({w:x.w,r:x.reps});tone(600,.03);saveDraft();renderTrain();return}
 if(x.done.length<x.sets){undo(`Set ${x.done.length+1} logged`);x.done.push({w:x.w,r:x.reps,rir:x.rir??2});tone(520+x.done.length*60,.04);
  const nx=plan[i+1],pv=plan[i-1];
  if(x.ss&&nx&&nx.done.length<nx.sets){openIdx=i+1;toast('Superset · straight to '+nx.nm)}
  else if(pv&&pv.ss&&pv.done.length<pv.sets){openIdx=i-1;startRest(90)}
  else if(x.id!=='zone2'){const L=LIB[x.id];startRest(L&&L.type==='compound'?120:75)}}saveDraft();renderTrain()}
const isTimed=x=>/plank|hold|hang|carry|wall sit|dead bug/i.test(x.nm),perSide=x=>/lunge|single|one.arm|split squat|step.up|bulgarian|side plank|suitcase/i.test(x.nm);
const unitOf=x=>x.id==='zone2'?'min':isTimed(x)?'sec':'reps';
const planVol=()=>plan.reduce((a,x)=>a+x.done.reduce((b,s)=>b+s.w*s.r,0)+(x.drop||[]).reduce((b,s)=>b+s.w*s.r,0),0);
function setList(x){const rows=[...(x.warm||[]).map((s,k)=>['w',k,'W',s]),...x.done.map((s,k)=>['s',k,k+1,s]),...(x.drop||[]).map((s,k)=>['d',k,'D',s])];
 return rows.length?`<div class="setl">${rows.map(([t,k,lab,s])=>`<div class="setr" data-t="${t}" data-k="${k}"><div class="sbg"><span>Copy</span><span>Delete</span></div><div class="sfg"><b>${lab}</b><span>${s.w?s.w+' kg × ':''}${s.r} ${unitOf(x)}${perSide(x)?' each side':''}${s.rir!=null&&t==='s'?' · '+s.rir+' left':''}${t==='w'?' · warm-up':t==='d'?' · drop':''}</span></div></div>`).join('')}<p class="note">Swipe a set left to delete it, right to copy it.</p></div>`:''}
function bindSets(row,i){const x=plan[i];row.querySelectorAll('.setr').forEach(r=>{const fg=r.querySelector('.sfg');let sx=0,dx=0,on=false;
 r.addEventListener('pointerdown',e=>{e.stopPropagation();sx=e.clientX;dx=0;on=true;try{r.setPointerCapture(e.pointerId)}catch(_){}});
 r.addEventListener('pointermove',e=>{if(!on)return;dx=e.clientX-sx;if(Math.abs(dx)>6){fg.style.transition='none';fg.style.transform=`translateX(${dx}px)`;r.classList.toggle('cp',dx>0);r.classList.toggle('dl',dx<0)}});
 const end=e=>{if(!on)return;on=false;e.stopPropagation();fg.style.transition='';fg.style.transform='';const arr=r.dataset.t==='w'?x.warm:r.dataset.t==='d'?x.drop:x.done,k=+r.dataset.k;
  if(dx<-70){undo('Set deleted');arr.splice(k,1);saveDraft();renderTrain()}else if(dx>70){undo('Set copied');arr.splice(k+1,0,Object.assign({},arr[k]));if(r.dataset.t==='s'&&x.done.length>x.sets)x.sets=x.done.length;saveDraft();renderTrain()}};
 r.addEventListener('pointerup',end);r.addEventListener('pointercancel',()=>{on=false;fg.style.transform=''})})}
let RT={end:0,iv:0};
function startRest(sec){RT.end=Date.now()+sec*1000;const el=$('rest');el.classList.add('on');refreshGlass();clearInterval(RT.iv);RT.iv=setInterval(tickRest,250);tickRest()}
function tickRest(){const left=Math.ceil((RT.end-Date.now())/1000),el=$('rest');if(left<=0){clearInterval(RT.iv);el.classList.remove('on');refreshGlass();chord();toast('Rest done · next set');return}$('rt').textContent=Math.floor(left/60)+':'+pad(left%60)}
function bindRow(row){const i=+row.dataset.i,sl=row.querySelector('.sl'),un=row.querySelector('.under');let sx=0,sy=0,dx=0,mode='';const x=plan[i];
 bindStepper('sw'+i,()=>x.w,v=>{x.w=v;saveDraft();const pl=$('pl'+i);if(pl)pl.textContent=plateText(v)},2.5,0,500);
 const rg=$('rir'+i);if(rg){setTimeout(()=>lens(rg),0);rg.querySelectorAll('button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();x.rir=+b.dataset.v;rg.querySelectorAll('button').forEach(y=>y.classList.toggle('on',y===b));lens(rg);saveDraft()})}bindStepper('sr'+i,()=>x.reps,v=>{x.reps=v;saveDraft()},isTimed(x)?5:1,1,600);
 const sg=$('stp'+i);if(sg){setTimeout(()=>lens(sg),0);sg.querySelectorAll('button').forEach(b=>b.onclick=ev=>{ev.stopPropagation();x.mode=b.dataset.v;saveDraft();renderTrain()})}bindSets(row,i);
 row.querySelectorAll('[data-a]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const a=b.dataset.a;
  if(a==='log')logSet(i);else if(a==='set+'){x.sets++;saveDraft();renderTrain()}else if(a==='set-'){x.sets=Math.max(1,x.sets-1);saveDraft();renderTrain()}else if(a==='ss'){x.ss=!x.ss;saveDraft();renderTrain()}else if(a==='del'){plan.splice(i,1);openIdx=-1;saveDraft();renderTrain()}});
 let st0=0;sl.addEventListener('pointerdown',ev=>{if(ev.target.closest('.hdl,button,.stepper,.setl'))return;sx=ev.clientX;sy=ev.clientY;dx=0;mode='p';st0=scroller.scrollTop});
 sl.addEventListener('pointermove',ev=>{if(!mode)return;const mx=ev.clientX-sx,my=ev.clientY-sy;
  if(mode==='p'){if(Math.abs(my)>8&&Math.abs(my)>Math.abs(mx)){mode='';return}if(Math.abs(mx)>8){mode='s';try{sl.setPointerCapture(ev.pointerId)}catch(e){}}}
  if(mode==='s'){dx=mx;sl.style.transition='none';sl.style.transform=`translateX(${dx}px)`;un.style.opacity=Math.min(Math.abs(dx)/90,1);
   un.querySelector('.l').style.visibility=dx>0?'visible':'hidden';un.querySelector('.r').style.visibility=dx<0?'visible':'hidden'}});
 sl.addEventListener('pointerup',()=>{if(mode==='s'){sl.style.transition='';sl.style.transform='';un.style.opacity=0;if(dx>90)logSet(i);else if(dx<-90)swap(i)}
  else if(mode==='p'&&Math.abs(scroller.scrollTop-st0)<4){openIdx=openIdx===i?-1:i;renderTrain()}mode=''});
 sl.addEventListener('pointercancel',()=>{mode='';sl.style.transform='';un.style.opacity=0});
 const hd=row.querySelector('.hdl');hd.addEventListener('pointerdown',ev=>{ev.preventDefault();hd.setPointerCapture(ev.pointerId);row.classList.add('drag');
  const mv=e2=>{const y=e2.clientY;for(const r of [...$('exl').children]){if(r===row)continue;const b=r.getBoundingClientRect();if(y>b.top&&y<b.bottom){$('exl').insertBefore(row,y>b.top+b.height/2?r.nextSibling:r);break}}};
  const upF=()=>{hd.removeEventListener('pointermove',mv);row.classList.remove('drag');plan=[...$('exl').children].map(r=>plan[+r.dataset.i]);openIdx=-1;saveDraft();renderTrain()};
  hd.addEventListener('pointermove',mv);hd.addEventListener('pointerup',upF,{once:true})})}
function swap(i){const x=plan[i],L=LIB[x.id];const same=Object.values(LIB).filter(e=>L&&e.id!==x.id&&e.movement_pattern===L.movement_pattern&&e.primary_muscles.some(m=>L.primary_muscles.includes(m)));
 const ids=[...new Set([...(L?L.alternatives:[]),...same.map(e=>e.id)])].filter(id=>LIB[id]).slice(0,8);
 openSheet(`<h3>Swap ${esc(x.nm)}</h3><p>Same muscles and movement. Hotel-gym options first.</p>`+(ids.length?ids.map(id=>`<button class="opt" data-id="${esc(id)}">${esc(LIB[id].name)}<span>${esc(LIB[id].equipment)}</span></button>`).join(''):'<p>No alternatives found.</p>'));
 sheet.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const e=LIB[b.dataset.id];plan[i]=Object.assign(mkItem({id:e.id,nm:e.name,sets:x.sets,rg:e.suggested_rep_range}),{sug:'Swapped in'});closeSheet();saveDraft();renderTrain()})}
function pickExercise(onPick){openSheet(`<h3>Add exercise</h3><input type="search" class="field" id="q" placeholder="Search 120 exercises or a muscle"><div id="ql"></div><button class="sbtn" id="cust">Create custom exercise</button>`);
 const draw=()=>{const q=$('q').value.toLowerCase().trim();const res=Object.values(LIB).filter(e=>!q||e.name.toLowerCase().includes(q)||e.primary_muscles.join(' ').replace(/_/g,' ').includes(q)).slice(0,12);
  $('ql').innerHTML=res.map(e=>`<button class="opt" data-id="${esc(e.id)}">${esc(e.name)}<span>${esc(e.primary_muscles.join(', ').replace(/_/g,' '))}</span></button>`).join('');
  $('ql').querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const e=LIB[b.dataset.id];onPick({id:e.id,nm:e.name,sets:3,rg:e.suggested_rep_range})})};
 $('q').oninput=draw;draw();
 $('cust').onclick=()=>{openSheet(`<h3>Custom exercise</h3><input class="field" id="cn" placeholder="Name, e.g. Landmine press"><select class="field" id="cm">${Object.keys(GROUPS).map(g=>`<option>${g}</option>`).join('')}</select><button class="sbtn pri" id="cadd">Add</button>`);
  $('cadd').onclick=()=>{const n=$('cn').value.trim();if(!n)return;const id='custom_'+n.toLowerCase().replace(/[^a-z0-9]+/g,'_');LIB[id]={id,name:n,primary_muscles:GROUPS[$('cm').value].slice(0,1),equipment:'other',movement_pattern:'custom',alternatives:[],suggested_rep_range:'8-12'};
   st.custom=st.custom||{};st.custom[id]=LIB[id];save();onPick({id,nm:n,sets:3,rg:'8-12'})}}}
$('addex').onclick=()=>spotlight(p=>{plan.push(mkItem(p));closeSheet();saveDraft();renderTrain();toast('Added '+p.nm)});
$('rskip').onclick=()=>{RT.end=Date.now()-1;clearInterval(RT.iv);$('rest').classList.remove('on');refreshGlass()};$('radd').onclick=()=>{RT.end+=30000;tickRest()};
$('hotel').onclick=()=>{hotel=!hotel;if(hotel)applyHotel();else{st.workouts.draft=null;mkPlan()}saveDraft();renderTrain()};
$('tpl').onclick=()=>{const W=st.workouts,day=selType;let tg=W.target;
 openSheet(`<h3>Your plan</h3><p>No fixed days. Train when you can and the app picks the session that's been waiting longest. Days you don't train count as rest.</p>
 <h4>Rotation</h4><div class="chips" id="rot">${['Push','Pull','Legs','Cardio'].map(t=>`<button class="${W.rotation.includes(t)?'on':''}" data-t="${t}">${t}</button>`).join('')}</div>
 <h4>Sessions per week</h4>${stepperHTML('s-tg',tg,'a week')}
 ${day&&day!=='Rest'?`<h4>${day} exercises</h4><p>Edit today's list (add, swap, remove, reorder), then save it as your ${day} session.</p><button class="sbtn pri" id="savetpl">Save today's list as ${day}</button>`:''}<button class="sbtn" id="resettpl">Restore the default sessions</button><button class="sbtn" id="tdone">Done</button>`);
 sheet.querySelectorAll('#rot button').forEach(b=>b.onclick=()=>{const t=b.dataset.t;if(W.rotation.includes(t)){if(W.rotation.length>1)W.rotation=W.rotation.filter(x=>x!==t)}else W.rotation=['Push','Pull','Legs','Cardio'].filter(x=>x===t||W.rotation.includes(x));sheet.querySelectorAll('#rot button').forEach(x=>x.classList.toggle('on',W.rotation.includes(x.dataset.t)));save();renderTrain()});
 bindStepper('s-tg',()=>tg,v=>{tg=v;W.target=v;save();renderTrain()},1,1,7);
 if($('savetpl'))$('savetpl').onclick=e=>{W.plans[day]=plan.map(x=>({id:x.id,nm:x.nm,sets:x.sets,rg:x.rg}));save();e.target.classList.add('ok');e.target.textContent='Saved';tone(660)};
 $('resettpl').onclick=e=>{W.plans=null;ensurePlans();save();e.target.classList.add('ok');e.target.textContent='Restored'};$('tdone').onclick=closeSheet};
hold($('finish'),1000,finishWorkout,'Workout saved');
function finishWorkout(){undo('Workout saved');const ex=plan.filter(x=>x.done.length||(x.drop||[]).length).map(x=>Object.assign({id:x.id,nm:x.nm,sets:[...x.done.map(s=>[s.w,s.r,s.rir]),...(x.drop||[]).map(s=>[s.w,s.r,null,'d'])]},(x.warm||[]).length?{warm:x.warm.map(s=>[s.w,s.r])}:{}));
 if(!ex.length){toast('Log at least one set first');return}
 let pr=null;plan.forEach(x=>{if(x.id==='zone2'||!x.last.length)return;const ml=Math.max(...x.last);x.done.forEach(d=>{const g=d.w>x.w0?['w',d.w-x.w0]:d.w===x.w0&&d.r>ml?['r',d.r-ml]:null;if(g&&(!pr||d.w>pr.d.w))pr={x,d,g}})});
 const sess={d:dayKey(),day:selType,ex};if(liteMode()==='deload')sess.dl=1;st.workouts.sessions.push(sess);st.workouts.draft=null;save();
 const z=ex.find(e=>e.id==='zone2');if(z){const k=dayKey();const hd=st.health.days[k]||(st.health.days[k]={});hd.z2_logged=(hd.z2_logged||0)+z.sets.reduce((a,s)=>a+s[1],0)}
 const after=()=>{summary(sess);openIdx=-1;selType=null;mkPlan();renderTrain()};
 if(pr)moment({type:'pr',kicker:'New personal best',big:pr.d.w||pr.d.r,small:pr.d.w?'kg':'reps',sub:pr.x.nm,detail:`× ${pr.d.r} reps · ${pr.g[0]==='w'?'+'+pr.g[1]+' kg':'+'+pr.g[1]+' reps'} on last time`,btn:'See session',onClose:after});else after()}
function summary(s){let vol=0,sets=0;s.ex.forEach(e=>e.sets.forEach(([w,r])=>{vol+=w*r;sets++}));
 openSheet(`<h3>Session saved</h3><p class="num">${sets} sets · ${nf(vol)} kg moved · ${s.day}</p>${weekBars()}<p>Next time, anything where you hit the top of the rep range gets +2.5 kg automatically.</p><button class="sbtn" id="fclose">Close</button>`);$('fclose').onclick=closeSheet}
const GROUPS={Chest:['chest','upper_chest','lower_chest'],Shoulders:['front_delts','side_delts','rear_delts'],Triceps:['triceps'],Back:['lats','mid_back','rhomboids','upper_traps','mid_traps','lower_traps','traps','erector_spinae'],Biceps:['biceps','brachialis'],Quads:['quads'],Hamstrings:['hamstrings'],Glutes:['glutes','glute_medius'],Calves:['calves','gastrocnemius','soleus'],Core:['abs','lower_abs','obliques','transverse_abdominis','core']};
const M2G={};Object.entries(GROUPS).forEach(([g,ms])=>ms.forEach(m=>M2G[m]=g));
function weekStart(d=new Date()){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function setsByGroup(sessions){const out={};sessions.forEach(s=>s.ex.forEach(e=>{const L=LIB[e.id]||(st.custom&&st.custom[e.id]);if(!L)return;new Set(L.primary_muscles.map(m=>M2G[m]).filter(Boolean)).forEach(g=>out[g]=(out[g]||0)+e.sets.length)}));return out}
function sessIn(a,b){return st.workouts.sessions.filter(s=>{const t=new Date(s.d+'T12:00');return t>=a&&t<b})}
function weekBars(){const ws=weekStart(),cur=sessIn(ws,new Date(+ws+7*D)),g=setsByGroup(cur);const rows=Object.keys(GROUPS).filter(k=>g[k]).map(k=>`<div class="mrow"><span>${k}</span><div class="bar"><i style="width:${Math.min(g[k]/12*100,100)}%;background:${g[k]>=10?'var(--good)':'var(--gold)'}"></i></div><b class="num">${g[k]}/12</b></div>`).join('');
 return rows?'<h4>Sets per muscle this week</h4>'+rows:''}
function liftStats(){const m={},e1=(w,r)=>w*(1+Math.min(r,12)/30);
 st.workouts.sessions.forEach(s=>s.ex.forEach(e=>{if(e.id==='zone2'||!e.sets.length)return;const bw=e.sets.every(x=>!x[0]);
  const v=bw?Math.max(...e.sets.map(x=>x[1])):Math.max(...e.sets.map(([w,r])=>e1(w,r)));const best=e.sets.reduce((a,x)=>(x[0]>a[0]||(x[0]===a[0]&&x[1]>a[1]))?x:a,[0,0]);
  const l=m[e.id]=m[e.id]||{id:e.id,nm:e.nm,bw,pts:[]};l.bw=l.bw&&bw;l.pts.push({d:s.d,v,best,dl:!!s.dl})}));
 const cut=dayKey(new Date(Date.now()-30*D));
 return Object.values(m).map(l=>{const P=l.pts.filter(p=>!p.dl).length?l.pts.filter(p=>!p.dl):l.pts,c=P[P.length-1].v,old=P.filter(p=>p.d<=cut),m30=old.length?old[old.length-1].v:P[0].v,top=P.reduce((a,p)=>p.v>a.v?p:a);
  return Object.assign(l,{P,cur:c,d30:c-m30,pr:top.v,top:top.best,prd:top.d,last:P[P.length-1].d})}).sort((a,b)=>b.last.localeCompare(a.last)||b.P.length-a.P.length)}
function openProgress(){const L=liftStats();
 openSheet(`<h3>Lift progress</h3><div class="stats num"><div>Lifted all time<b>${nf(lifetime())} kg</b></div><div>Sessions<b>${st.workouts.sessions.length}</b></div></div>${balanceHTML(L)}<h4>Each lift</h4><p>Estimated one-rep max from your best set each session. Bodyweight moves show best reps. Deload weeks are left out.</p>${L.length?L.map((l,i)=>`<button class="lp" data-i="${i}"><div><b>${esc(l.nm)}</b><span>${l.P.length} session${l.P.length>1?'s':''} · best ${l.bw?l.top[1]+' reps':l.top[0]+' kg × '+l.top[1]}</span></div><div class="lpv"><b class="num">${Math.round(l.cur)}${l.bw?' reps':' kg'}</b><span class="${l.d30>0?'up':l.d30<0?'dn':''}">${Math.round(l.d30)?(l.d30>0?'+':'')+Math.round(l.d30)+' in 30 days':'steady'}</span></div></button>`).join(''):'<p class="note">Log a few sessions and each lift gets its own progress line here.</p>'}<button class="sbtn" id="pimp">Import from Strong or Hevy (CSV)</button><button class="sbtn" id="stc">Close</button>`);
 $('pimp').onclick=pickImport;$('stc').onclick=closeSheet;sheet.querySelectorAll('.lp').forEach(b=>b.onclick=()=>liftDetail(L[+b.dataset.i]))}
function liftDetail(l){const u=l.bw?'reps':'kg',fd=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
 openSheet(`<h3>${esc(l.nm)}</h3><div class="stats num"><div>Now<b>${Math.round(l.cur)} ${u}</b></div><div>Best ever<b>${Math.round(l.pr)} ${u}</b></div><div>Last 30 days<b class="${l.d30>0?'up':l.d30<0?'dn':''}">${l.d30>0?'+':''}${Math.round(l.d30)} ${u}</b></div><div>Best set<b>${l.bw?l.top[1]+' reps':l.top[0]+' × '+l.top[1]}</b></div></div>
 ${l.P.length>=2?'<svg class="fig" id="lpf"></svg>':'<p class="note">The chart appears after two sessions.</p>'}<h4>Sessions</h4>${l.pts.slice().reverse().slice(0,12).map(p=>`<div class="hrow"><span>${fd(p.d)}${p.dl?' · deload':''}</span><b>${l.bw?p.best[1]+' reps':p.best[0]+' kg × '+p.best[1]}</b><span class="num">${Math.round(p.v)} ${u}</span></div>`).join('')}<button class="sbtn" id="lpb">All lifts</button><button class="sbtn" id="stc">Close</button>`);
 $('stc').onclick=closeSheet;$('lpb').onclick=openProgress;drawLine($('lpf'),l.P.map(p=>p.d),l.P.map(p=>Math.round(p.v)),u,'#f2c27b')}
$('prog').onclick=openProgress;$('mmap').onclick=()=>openMuscles();
$('report').onclick=()=>{const ws=weekStart(),we=new Date(+ws+7*D),pw=new Date(+ws-7*D),cur=sessIn(ws,we),prev=sessIn(pw,ws);
 const vol=ss=>ss.reduce((a,s)=>a+s.ex.reduce((b,e)=>b+e.sets.reduce((c,[w,r])=>c+w*r,0),0),0),v1=vol(cur),v0=vol(prev);
 const g=setsByGroup(cur),planned=st.workouts.target||4;
 const tips=[];const trained=new Set();Object.values(st.workouts.plans||{}).forEach(l=>l.forEach(p=>{const L=LIB[p.id];L&&L.primary_muscles.forEach(m=>M2G[m]&&trained.add(M2G[m]))}));
 const lag=[...trained].filter(k=>(g[k]||0)<10);
 const push=(g.Chest||0)+(g.Shoulders||0)+(g.Triceps||0),pull=(g.Back||0)+(g.Biceps||0);
 if(cur.length<planned)tips.push(`You've trained ${cur.length} of ${planned} planned days. Short on time? Do the first three exercises only, they carry most of the benefit.`);
 if(lag.length&&cur.length)tips.push(`Under 10 sets this week: ${lag.join(', ')}. Add 2 or 3 sets for each on your next matching day.`);
 const since=Object.keys(GROUPS).filter(k=>trained.has(k)).map(k=>{let d=99;const ss=st.workouts.sessions;for(let i=ss.length-1;i>=0;i--){if(ss[i].ex.some(e=>{const L=LIB[e.id];return L&&L.primary_muscles.some(m=>M2G[m]===k)})){d=Math.round((new Date(dayKey())-new Date(ss[i].d))/D);break}}return [k,d]}).filter(x=>x[1]>=6&&x[1]<99).sort((a,b)=>b[1]-a[1]);
 if(since.length)tips.push(`Waiting longest: ${since.slice(0,3).map(([k,d])=>k+' '+d+' days').join(', ')}. Your next ${suggestType()} session covers this.`);
 const sc=scores();if(sc&&sc.recovery!=null&&sc.recovery<34)tips.push(`Recovery is ${sc.recovery}% today. If you train, keep it light, or take the rest day. It still counts.`);
 const hd=habitWeek();if(hd)tips.push(hd);
 if(push>pull*1.3&&pull>0)tips.push(`Pushing ${push} sets vs pulling ${pull}. Add a row or face pulls to keep shoulders healthy.`);
 let z2=0;for(let i=0;i<7;i++){const d=st.health.days[dayKey(new Date(+ws+i*D))];if(d)z2+=(loadOf(d).z2||0)+(d.z2_logged||0)}
 tips.push(z2>=150?`Zone 2: ${z2} min this week. Target met, great for your heart.`:`Zone 2: ${z2} of 150 min this week. Easy cardio is the best thing you can do for your heart after quitting.`);
 const prs=[];cur.forEach(s=>s.ex.forEach(e=>{const best=Math.max(...e.sets.map(([w,r])=>w*(1+r/30)));const before=st.workouts.sessions.filter(o=>o.d<s.d).flatMap(o=>o.ex.filter(x=>x.id===e.id)).flatMap(x=>x.sets.map(([w,r])=>w*(1+r/30)));if(before.length&&best>Math.max(...before))prs.push(e.nm)}));
 openSheet(`<h3>This week</h3><div class="stats num" style="margin-top:8px"><div>Sessions<b>${cur.length} / ${planned}</b></div><div>Volume<b>${nf(v1)} kg</b></div><div>vs last week<b class="${v1>=v0?'up':'dn'}">${v0?(v1>=v0?'+':'')+Math.round((v1-v0)/v0*100)+'%':'–'}</b></div><div>New bests<b>${prs.length}</b></div></div>
  ${weekBars()}${prs.length?`<h4>Improved</h4><p>${[...new Set(prs)].map(esc).join(', ')}</p>`:''}<h4>What to do next</h4>${tips.map(t=>`<div class="tip">${esc(t)}</div>`).join('')}<button class="sbtn" id="rclose">Close</button>`);$('rclose').onclick=closeSheet};


/* ================= card stack: recent sessions ================= */
let stackOpen=false;
function renderStack(){const el=$('stack');if(!el)return;const ss=st.workouts.sessions.slice(-6).reverse();
 if(!ss.length){el.innerHTML='';el.style.height='0px';return}
 el.innerHTML=`<p class="stk-h">Recent sessions <span>${stackOpen?'Tap a card for details':'Tap to fan out'}</span></p>`+ss.map((s,i)=>{let vol=0,sets=0,best=null;s.ex.forEach(e=>e.sets.forEach(([w,r])=>{vol+=w*r;sets++;const v=w*(1+r/30);if(!best||v>best.v)best={v,nm:e.nm,w,r}}));
  return `<div class="stk glass" data-r="20" data-i="${i}"><div class="stk-t"><b>${s.day}</b><span>${new Date(s.d+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</span></div><p class="num">${sets} sets · ${nf(vol)} kg${best&&best.w?' · best '+esc(best.nm)+' '+best.w+' × '+best.r:''}</p></div>`}).join('');
 layoutStack();
 el.querySelectorAll('.stk').forEach(c=>c.onclick=e=>{e.stopPropagation();if(!stackOpen){stackOpen=true;layoutStack();el.querySelector('.stk-h span').textContent='Tap a card for details';tone(520,.03);return}
  const s=ss[+c.dataset.i];openSheet(`<h3>${s.day} · ${new Date(s.d+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h3>`+s.ex.map(e=>`<h4>${esc(e.nm)}</h4><p class="num">${e.sets.map(([w,r])=>(w?w+' kg × ':'')+r).join(' · ')}</p>`).join('')+`<button class="sbtn" id="stc">Close</button>`);$('stc').onclick=closeSheet});
 el.querySelector('.stk-h').onclick=()=>{stackOpen=!stackOpen;layoutStack();el.querySelector('.stk-h span').textContent=stackOpen?'Tap a card for details':'Tap to fan out'}}
function layoutStack(){const el=$('stack'),cs=[...el.querySelectorAll('.stk')];if(!cs.length)return;const h=cs[0].offsetHeight||84;
 cs.forEach((c,i)=>{const vis=stackOpen||i<3;c._a=vis?1:0;c.classList.toggle('back',!stackOpen&&i>0);c.style.zIndex=20-i;c.style.opacity=vis?1:0;
  c.style.transform=stackOpen?`translateY(${i*(h+10)}px)`:`translateY(${i*12}px) scale(${1-i*.05})`});
 el.style.height=(34+(stackOpen?cs.length*(h+10):h+24))+'px';refreshGlass()}

/* ================= radial orb menu (hold SOS) ================= */
const RAD=[['Breathe','◯',()=>{go('sos');setMode('breathe');$('start').click()}],['Clear the air','✦',()=>{go('sos');setMode('wipe')}],['Craving beaten','✓',()=>{if(S.view!=='sos')go('sos');setTimeout(()=>$('done').click(),60)}],['Log a cigarette','●',()=>logSmoke()]];
function openRadial(){radialOpen=true;const r=$('sos').getBoundingClientRect();tone(440,.04);
 const wrap=$('radial');wrap.innerHTML=RAD.map(([t,ic],i)=>`<button class="qa glass" data-r="26" data-fix="2" data-i="${i}" style="right:${innerWidth-r.right}px;top:${r.top-(i+1)*62}px;--y:${(i+1)*62}px;transition-delay:${i*40}ms"><span>${ic}</span>${t}</button>`).join('');
 wrap.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>{wrap.classList.add('out');refreshGlass()}));
 wrap.querySelectorAll('.qa').forEach(b=>b.onclick=e=>{e.stopPropagation();const f=RAD[+b.dataset.i][2];closeRadial();setTimeout(f,120)});
 wrap.onclick=closeRadial}
function closeRadial(){const wrap=$('radial');wrap.classList.remove('out');setTimeout(()=>{wrap.classList.remove('on');wrap.innerHTML='';radialOpen=false;refreshGlass()},300)}

/* ================= glass spotlight (exercise search) ================= */
function spotlight(onPick){const sp=$('spot');let sel=0,res=[];
 sp.innerHTML=`<div class="spbar glass" data-r="26" data-fix="2"><span class="spi">⌕</span><input id="spq" placeholder="Search exercises or a muscle" autocomplete="off" autocapitalize="off"><span class="spc" id="spc"></span></div><div class="spres glass" data-r="22" data-fix="1" id="spr"></div>`;
 sp.classList.add('on');requestAnimationFrame(()=>{sp.classList.add('in');refreshGlass()});
 const q=$('spq');setTimeout(()=>q.focus(),60);
 const draw=()=>{const t=q.value.toLowerCase().trim();res=Object.values(LIB).filter(e=>!t||e.name.toLowerCase().includes(t)||e.primary_muscles.join(' ').replace(/_/g,' ').includes(t)||e.equipment===t).slice(0,8);sel=Math.min(sel,Math.max(res.length-1,0));
  $('spc').textContent=t?`${res.length} match${res.length===1?'':'es'}`:'';
  $('spr').innerHTML=res.map((e,i)=>`<button class="spo ${i===sel?'on':''}" data-i="${i}">${esc(e.name)}<span>${esc(e.primary_muscles.join(', ').replace(/_/g,' '))} · ${esc(e.equipment)}</span></button>`).join('')+(t?`<button class="spo" data-new="1">Create “${esc(q.value.trim())}” as a custom exercise<span>pick its main muscle next</span></button>`:'');
  $('spr').querySelectorAll('.spo').forEach(b=>b.onclick=()=>{if(b.dataset.new){closeSpot();custom(q.value.trim())}else{const e=res[+b.dataset.i];closeSpot();onPick({id:e.id,nm:e.name,sets:3,rg:e.suggested_rep_range})}});refreshGlass()};
 q.oninput=()=>{sel=0;draw()};q.onkeydown=e=>{if(e.key==='ArrowDown'){sel=Math.min(sel+1,res.length-1);draw()}else if(e.key==='ArrowUp'){sel=Math.max(sel-1,0);draw()}else if(e.key==='Enter'&&res[sel]){const x=res[sel];closeSpot();onPick({id:x.id,nm:x.name,sets:3,rg:x.suggested_rep_range})}else if(e.key==='Escape')closeSpot()};
 sp.onclick=e=>{if(e.target===sp)closeSpot()};draw();
 function custom(name){openSheet(`<h3>Custom exercise</h3><input class="field" id="cn" value="${esc(name)}"><h4>Main muscle</h4><div class="chips" id="cg">${Object.keys(GROUPS).map((g,i)=>`<button class="${i?'':'on'}">${g}</button>`).join('')}</div><button class="sbtn pri" id="cadd">Add</button>`);
  sheet.querySelectorAll('#cg button').forEach(b=>b.onclick=()=>sheet.querySelectorAll('#cg button').forEach(x=>x.classList.toggle('on',x===b)));
  $('cadd').onclick=()=>{const n=$('cn').value.trim();if(!n)return;const g=sheet.querySelector('#cg .on').textContent,id='custom_'+n.toLowerCase().replace(/[^a-z0-9]+/g,'_');
   LIB[id]={id,name:n,primary_muscles:GROUPS[g].slice(0,1),equipment:'other',movement_pattern:'custom',alternatives:[],suggested_rep_range:'8-12'};st.custom=st.custom||{};st.custom[id]=LIB[id];save();onPick({id,nm:n,sets:3,rg:'8-12'})}}}
function closeSpot(){const sp=$('spot');sp.classList.remove('in');document.activeElement&&document.activeElement.blur();setTimeout(()=>{sp.classList.remove('on');sp.innerHTML='';refreshGlass()},280)}

/* ================= SOS ================= */
const orb=$('orb'),tarc=$('tarc');
const PAT={'478':[['Breathe in',4,1],['Hold',7,1],['Breathe out',8,0]],box:[['Breathe in',4,1],['Hold',4,1],['Breathe out',4,0],['Hold',4,0]]};let pat='478',B=null;
function sosReset(){stopBreath();setMode('breathe');$('phase').textContent='Ready';$('ptime').textContent='3:00 · '+(pat==='478'?'4-7-8':'box')+' breathing';orb.style.transform='scale(.62)';tarc.style.strokeDashoffset=301.6;wx.fillStyle='#000';wx.fillRect(0,0,180,320);wDirty=true}
function setMode(m){S.mode=m;document.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));setTimeout(()=>lens(document.querySelector('.seg')),0);const w=m==='wipe';
 $('wipe').hidden=!w;$('wipeinfo').hidden=!w;orb.style.display=w?'none':'';document.querySelector('.ph').style.display=w?'none':'';document.querySelector('.tring').style.display=w?'none':'';$('pat').style.display=w?'none':'';$('start').style.display=w?'none':'';refreshGlass()}
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>setMode(b.dataset.m));
document.querySelectorAll('#pat button').forEach(b=>b.onclick=()=>{pat=b.dataset.p;document.querySelectorAll('#pat button').forEach(x=>x.classList.toggle('on',x===b));if(!B)sosReset()});
$('start').onclick=()=>{if(B){stopBreath();sosReset();return}B={t0:performance.now(),last:-1};$('start').textContent='Stop';tone(392)};
function stopBreath(){B=null;$('start').textContent='Start'}
let mindfulDone=false;
function sosTick(now){if(!B)return;const el=(now-B.t0)/1000,total=180;
 if(el>=total){stopBreath();$('phase').textContent='Done';$('ptime').textContent='3 minutes complete';tarc.style.strokeDashoffset=0;chord();if(!mindfulDone){mindfulDone=true;outbox({type:'mindful',min:3})}return}
 const P=PAT[pat],cyc=P.reduce((s,x)=>s+x[1],0);let tc=el%cyc,i=0;while(tc>=P[i][1]){tc-=P[i][1];i++}
 const [nm,du,upp]=P[i],k=tc/du,ease=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;const sc=nm==='Breathe in'?.62+.38*ease:nm==='Breathe out'?1-.38*ease:upp?1:.62;
 orb.style.transform=`scale(${sc})`;const ci=Math.floor(el/cyc)*10+i;if(ci!==B.last){B.last=ci;tone(nm==='Breathe in'?392:nm==='Breathe out'?294:330)}
 $('phase').textContent=nm;const left=Math.ceil(total-el);$('ptime').textContent=Math.ceil(du-tc)+' · '+Math.floor(left/60)+':'+pad(left%60)+' left';tarc.style.strokeDashoffset=301.6*(1-el/total)}
const wz=$('wipe');let wdown=false;
const wpt=e=>{const x=e.clientX/innerWidth*180,y=e.clientY/VH*320,g=wx.createRadialGradient(x,y,0,x,y,34);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');wx.fillStyle=g;wx.beginPath();wx.arc(x,y,34,0,7);wx.fill();wDirty=true};
wz.addEventListener('pointerdown',e=>{wdown=true;wz.setPointerCapture(e.pointerId);wpt(e)});wz.addEventListener('pointermove',e=>{if(wdown)wpt(e)});wz.addEventListener('pointerup',()=>wdown=false);
setInterval(()=>{if(S.view!=='sos'||S.mode!=='wipe')return;wx.fillStyle='rgba(0,0,0,.035)';wx.fillRect(0,0,180,320);wDirty=true;const d=wx.getImageData(0,0,180,320).data;let s=0;for(let i=0;i<d.length;i+=16)s+=d[i];$('wpc').textContent=Math.round(s/(d.length/16)/255*100)},250);
$('sosx').onclick=()=>{stopBreath();go(S.prev||'home')};
$('done').onclick=()=>{stopBreath();const n=st.cravings.filter(c=>c.beaten).length+1;
 openSheet(`<h3>Craving beaten</h3><p>That's ${n} so far. What set it off?</p><div class="chips" id="trig">${TRIG.map(t=>`<button>${t}</button>`).join('')}</div><label>How strong was it <b id="iv">6</b><input type="range" min="1" max="10" value="6" id="ir"></label><button class="sbtn pri" id="savec">Save</button>`);
 sheet.querySelectorAll('#trig button').forEach(b=>b.onclick=()=>b.classList.toggle('on'));$('ir').oninput=e=>$('iv').textContent=e.target.value;
 $('savec').onclick=()=>{undo('Craving logged');st.cravings.push({t:Date.now(),trig:[...sheet.querySelectorAll('#trig .on')].map(b=>b.textContent),i:+$('ir').value,beaten:true});save();closeSheet();tone(660);go(S.prev||'home')}};

/* ================= settings, backup, lock ================= */
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
$('gear').onclick=openSettings;$('sfb').onclick=()=>{if(!st.quit||quitStats().pre)openQuit()};
function openSettings(){const s=st.settings;
 openSheet(`<h3>Settings</h3><h4>Day and night</h4><div class="sol" id="sol"><button data-m="auto">Auto</button><button data-m="day">☀︎ Day</button><button data-m="night">☾ Night</button></div>
 <h4>Apple Health</h4><p>${st.health.last?'Last sync '+new Date(st.health.last).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Not synced yet'} · ${Object.keys(st.health.days).length} days stored</p><button class="sbtn" id="sh">Sync setup and status</button>
 <h4>Daily targets</h4><div class="frow"><div><p>Water</p>${stepperHTML('s-wg',s.waterGoal,'ml')}</div><div><p>Protein</p>${stepperHTML('s-pg',s.proteinGoal,'g')}</div></div>
 <h4>Sound and offline</h4><p>Sound volume</p>${stepperHTML('s-vol',s.vol??80,'%')}<p id="soff">${offText()}</p><button class="sbtn" id="sdl">Download scenery for offline</button>
 <h4>Modules</h4><p>Switch whole sections off to keep Home simple. Your data stays.</p>${MODS.map(([k,l])=>`<div class="swrow"><span>${l}</span><button class="sw ${st.mods[k]===false?'':'on'}" data-mod="${k}" aria-label="${l}"><i></i></button></div>`).join('')}
 <h4>Pilot mode</h4><p>Wake-up before report</p>${stepperHTML('s-wb',s.wakeBuf,'min')}<button class="sbtn" id="sdu">Duties</button>
 <h4>Craving nudges</h4><div class="swrow"><span>Notify 15 min before danger hours</span><button class="sw ${s.nudges?'on':''}" id="snu" aria-label="Craving nudges"><i></i></button></div><p id="snh">${nudgeText()}</p>${s.nudges?'<button class="sbtn" id="snt">Send a test</button>':''}
 <h4>Quit plan</h4><button class="sbtn" id="sq">Edit quit plan</button>
 <h4>Privacy</h4><div class="swrow"><span>Face ID lock</span><button class="sw ${localLock?'on':''}" id="sl" aria-label="Face ID lock"><i></i></button></div>
 <h4>Backup</h4><p>An encrypted file you keep in iCloud Drive or Files. Do this weekly.</p><button class="sbtn" id="sx">Export backup</button><button class="sbtn" id="si">Restore from backup</button><input type="file" id="sif" accept=".json,application/json" hidden>
 <h4>Danger zone</h4><button class="hold" id="se"><span>Hold to erase everything</span></button>
 <button class="sbtn" id="sdone">Done</button><p style="margin-top:12px;text-align:center">Health Tracker ${VERSION} · works offline</p>`);$('sdone').onclick=closeSheet;
 const sol=$('sol');const paint=()=>{sol.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===s.night));lens(sol,s.night)};paint();
 sol.querySelectorAll('button').forEach(b=>b.onclick=()=>{s.night=b.dataset.m;save();paint();tone(b.dataset.m==='night'?330:520,.04)});
 bindStepper('s-wg',()=>s.waterGoal,v=>{s.waterGoal=v;save()},250,1000,6000);bindStepper('s-pg',()=>s.proteinGoal,v=>{s.proteinGoal=v;save()},5,40,300);$('sh').onclick=openHealth;bindStepper('s-vol',()=>s.vol??80,v=>{s.vol=v;save();tone(660,.06)},10,0,100);offlineCheck(false).then(()=>{const e=$('soff');if(e)e.textContent=offText()});$('sdl').onclick=()=>{toast('Downloading in the background');offlineCheck(true).then(()=>{const e=$('soff');if(e)e.textContent=offText()})};sheet.querySelectorAll('[data-mod]').forEach(b=>b.onclick=()=>{const k=b.dataset.mod,on=st.mods[k]===false;st.mods[k]=on;b.classList.toggle('on',on);save();applyMods();renderHome()});bindStepper('s-wb',()=>s.wakeBuf,v=>{s.wakeBuf=v;save()},15,30,240);$('sdu').onclick=dutyList;if($('snt'))$('snt').onclick=()=>api('/push/test',{method:'POST'}).then(()=>toast('Test sent')).catch(e=>toast('Failed · '+e.message));
 $('snu').onclick=async e=>{const b=e.currentTarget;if(s.nudges){await disableNudges();b.classList.remove('on')}else if(await enableNudges()){b.classList.add('on');toast('Nudges on')}$('snh').textContent=nudgeText()};$('sq').onclick=()=>{closeSheet();openQuit()};$('sl').onclick=e=>{e.currentTarget.classList.toggle('on');setTimeout(toggleLock,350)};$('sx').onclick=exportBackup;$('si').onclick=()=>$('sif').click();$('sif').onchange=importBackup;
 hold($('se'),2200,async()=>{try{await idb.del('vault');await idb.del('lock')}catch(e){}st=DEF();location.reload()},'Erased')}
function openHealth(){const s=st.settings;
 openSheet(`<h3>Apple Health sync</h3><p>Your Shortcut sends Health data to your own Cloudflare Worker, and this app collects it. The guide is in the repo under docs.</p>
 <label>Worker URL</label><input class="field" id="hw" placeholder="https://health.yourname.workers.dev" value="${esc(s.worker)}" autocapitalize="off" autocorrect="off">
 <label>Secret token</label><input class="field" id="ht" placeholder="The TOKEN you set in Cloudflare" value="${esc(s.token)}" autocapitalize="off" autocorrect="off">
 <button class="sbtn pri" id="hs">Save and sync now</button><p>${st.outbox.length?st.outbox.length+' item(s) waiting to go to Apple Health.':'Nothing waiting to go to Apple Health.'}</p>
 <h4>No Worker yet?</h4><p>Paste the JSON your Shortcut produces, or Health Auto Export JSON.</p><textarea class="field" id="hp" placeholder='{"days":[{"date":"2026-12-11","rhr":58,"hrv":52,"sleep_min":430}]}'></textarea><button class="sbtn" id="hpi">Import pasted data</button>`);
 $('hs').onclick=async e=>{s.worker=$('hw').value.trim();s.token=$('ht').value.trim();save();e.target.textContent='Syncing…';await sync(true);e.target.textContent='Save and sync now'};
 $('hpi').onclick=()=>{undo('Health data imported');try{const n=mergeHealth(JSON.parse($('hp').value));save();toast(`Imported ${n} day${n===1?'':'s'}`);renderHome();closeSheet()}catch(e){toast('That is not valid JSON')}}}
async function passKey(pass,salt){const base=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function askPass(title,cb){openSheet(`<h3>${title}</h3><p>Choose a passphrase you will remember. Without it the backup cannot be opened, by anyone.</p><input type="password" class="field" id="pp" placeholder="Passphrase"><button class="sbtn pri" id="ppok">Continue</button>`);
 $('ppok').onclick=()=>{const p=$('pp').value;if(p.length<6){toast('Use at least 6 characters');return}cb(p)}}
function exportBackup(){askPass('Encrypt backup',async p=>{const salt=crypto.getRandomValues(new Uint8Array(16)),k=await passKey(p,salt),b=await seal(k,st);
 const json=JSON.stringify({app:'health-tracker',v:1,salt:b64(salt),iv:b64(b.iv),ct:b64(b.ct)});const name=`health-backup-${dayKey()}.json`,file=new File([json],name,{type:'application/json'});
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});st.settings.lastBackup=Date.now();save();closeSheet();renderHome();return}}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove();st.settings.lastBackup=Date.now();save();closeSheet();toast('Backup saved');renderHome()})}
function importBackup(e){const f=e.target.files[0];if(!f)return;f.text().then(txt=>{let j;try{j=JSON.parse(txt)}catch(er){toast('Not a backup file');return}
 askPass('Unlock backup',async p=>{try{const k=await passKey(p,ub64(j.salt));const d=await open_(k,{iv:ub64(j.iv),ct:ub64(j.ct)});st=Object.assign(DEF(),d);await saveNow();toast('Restored');closeSheet();renderHome()}catch(er){toast('Wrong passphrase')}})})}
let localLock=null;
async function toggleLock(){if(localLock){try{await idb.del('lock')}catch(e){}localLock=null;toast('Face ID lock off');openSettings();return}
 try{const cred=await navigator.credentials.create({publicKey:{rp:{name:'Health Tracker'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:st.name,displayName:st.name},challenge:crypto.getRandomValues(new Uint8Array(32)),
  pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},timeout:60000}});
  localLock={id:b64(cred.rawId)};await idb.put('lock',localLock);toast('Face ID lock on');openSettings()}catch(e){toast('Face ID is not available here')}}
function unlockFlow(){return new Promise(res=>{const L=$('lock');L.classList.add('on');refreshGlass();let fails=0;
 $('unlock').onclick=async()=>{try{await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:ub64(localLock.id)}],userVerification:'required',timeout:60000}});L.classList.remove('on');refreshGlass();res()}
  catch(e){fails++;toast('Not unlocked');if(fails>=3){$('unlock').textContent='Turn off lock and open';$('unlock').onclick=async()=>{await idb.del('lock');localLock=null;L.classList.remove('on');res()}}}}})}

/* ================= boot ================= */
async function boot(){
 ['gesturestart','dblclick'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
 size();addEventListener('resize',size);refreshGlass();requestAnimationFrame(frame);
 await loadVault();
 Object.assign(LIB,st.custom||{});
 try{localLock=await idb.get('lock')}catch(e){}
 S.night=(hour()>=19||hour()<5)?1:0;setInterval(()=>{S.night=(hour()>=19||hour()<5)?1:0;tickHome();checkCtx()},60000);
 sceneFromData();
 onHomeReady=async()=>{if(localLock)await unlockFlow();
  renderHome();await libReady;Object.assign(LIB,st.custom||{});mkPlan();
  if(!st.quit){openQuit()}else{const td=dayKey();if(st.lastOpen!==td){st.lastOpen=td;save();setTimeout(morning,500)}else checkMilestones()}
  if(new URLSearchParams(location.search).has('sos')){history.replaceState(null,'',location.pathname);setTimeout(()=>go('sos'),700)}
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='sos')go('sos')});
  setTimeout(()=>offlineCheck(true),8000);
  sync(false);setInterval(()=>sync(false),10*60000);setInterval(checkMilestones,60000)};
 initGL();setTimeout(()=>lens(document.querySelector('.tab')),300);document.fonts&&document.fonts.ready.then(()=>lens(document.querySelector('.tab')));
 if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update();addEventListener('visibilitychange',()=>{if(!document.hidden)r.update()})}).catch(()=>{});
  let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded)return;reloaded=true;saveNow().then(()=>location.reload())})}
}
boot();
})();
