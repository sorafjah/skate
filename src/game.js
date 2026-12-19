import * as THREE from 'three';
import {Skater,PALETTES} from './skater.js';import {P,SHOW,SPINP} from './poses.js';import {Rink,RX,RZ} from './rink.js';import * as S from './sound.js';
const CFG={speed:4.4,turn:1.55,charge:1.7,airT:[0,.72,.86,1.0,1.14],airH:[0,.42,.56,.7,.82],slow:.72,perfect:.1,good:.24,
  base:[0,10,25,45,70],spinPt:[0,15,25,35,50],flipPt:40,spiralPt:10};
// 技のカード。k=しゅるい、s=みじかい名前、d=せつめい、sp=スピンの3つのポーズ、b=スピンのボーナス
const EL={jump:{k:'jump',t:'ジャンプ',s:'ジャンプ',c:'#e2345a',d:'ためて とぶ。1〜4かいてん'},
 jumpc:{k:'jump',combo:1,t:'コンビネーションジャンプ',s:'コンビジャンプ',c:'#d4380d',d:'つづけて 2かい とぶ',mx:175,how:'ながおしで ためて とぶ。ついたら タップ、\nそのまま もういちど ためて とぶ'},
 flip:{k:'flip',t:'バックフリップ',s:'フリップ',c:'#a8327f',d:'うしろに くるっと 1回転'},
 step:{k:'step',t:'ステップ',s:'ステップ',c:'#0c8f6d',d:'やじるしの ほうへ スワイプ'},
 spiral:{k:'spiral',t:'スパイラル',s:'スパイラル',c:'#c56a12',d:'ながおしで あしを 高く'},
 s_combo:{k:'spin',t:'コンビネーションスピン',s:'コンビ',c:'#1673d1',d:'キャメル→シット→たって',sp:['camel','sit','spinUp'],b:5},
 s_sit:{k:'spin',t:'シットスピン',s:'シット',c:'#1f5fb0',d:'しゃがんで まわる',sp:['sit','sitB','sit'],b:0},
 s_camel:{k:'spin',t:'キャメルスピン',s:'キャメル',c:'#2f7fd6',d:'からだを よこにして まわる',sp:['camel','camelB','camel'],b:0},
 s_biel:{k:'spin',t:'ビールマンスピン',s:'ビールマン',c:'#3a4fb8',d:'うしろの あしを あたまの 上で もつ',sp:['spinUp','layB','biell'],b:10},
 s_ispin:{k:'spin',t:'I字スピン',s:'I字',c:'#2b6fa0',d:'あしを まっすぐ 上に もつ',sp:['spinUp','iknee','ispin'],b:10}};
const ORDER=['jump','jumpc','flip','step','spiral','s_combo','s_sit','s_camel','s_biel','s_ispin'],DEF=['jump','step','jump','s_combo','spiral','jump','s_biel'];
const MX={jump:90,flip:60,step:60,spiral:30,spin:70};
// すべっている間の つなぎ技（うえスワイプ・したスワイプ・左右にこする）
const FM={lunge:{t:'ランジ',T:2.4},eagle:{t:'イーグル',T:2.4},twz:{t:'ツイズル',T:1.35}};
const FREE='うえ・した スワイプ、左右に こする で つなぎわざ';
const how=e=>e.how||HOW[e.k];
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const st={};try{Object.assign(st,JSON.parse(localStorage.getItem('skate1')||'{}'));}catch(e){}const save=()=>{try{localStorage.setItem('skate1',JSON.stringify(st));}catch(e){}};
st.who=st.who||'girl';st.pg=st.pg||0;st.pb=st.pb===undefined?1:st.pb;st.easy=st.easy!==false;if(!Array.isArray(st.prog)||st.prog.length!==7||!st.prog.every(k=>EL[k]))st.prog=DEF.slice();st.best=st.best||0;st.song=st.song>=0&&st.song<3?st.song:0;
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color('#0e1c3a');scene.fog=new THREE.Fog('#12254a',26,62);
const cam=new THREE.PerspectiveCamera(45,1,.2,90);
const hemi=new THREE.HemisphereLight('#fbf9ff','#f3dcd4',2.15);scene.add(hemi);const TINT=[['#fbf9ff','#f3dcd4'],['#fff6fb','#ffe3ea'],['#eef3ff','#d4def0']];const sun=new THREE.DirectionalLight('#fff3dd',1.6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-3.5,right:3.5,top:3.5,bottom:-3.5,near:1,far:22});sun.shadow.normalBias=.02;sun.shadow.bias=-.0006;scene.add(sun,sun.target);
const rink=new Rink(scene),sk={girl:new Skater('girl',PALETTES[st.pg],scene),boy:new Skater('boy',PALETTES[st.pb],scene)};
const G={seen:{},clk:0,ts:{},fmArt:0,fm:null,fmGap:{},mode:'title',phase:'',t:0,pos:new THREE.Vector3(),head:0,off:0,speed:0,idx:0,tech:0,art:0,input:{down:false,x:0,y:0,sx:0,steer:0},res:[],show:0,showT:0,camA:0,camD:6,camH:2,look:new THREE.Vector3(),roll:0};
let me=sk[st.who];
function resize(){const w=innerWidth,h=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?56:42;cam.updateProjectionMatrix();}addEventListener('resize',resize);resize();
// ---- 画面
const show=(id,on)=>$(id).hidden=!on;
function prompt(big,small=''){$('an').textContent='';$('p1').textContent=big;$('p2').textContent=small;show('prompt',!!big);}
let toastT=0;function toast(a,b,c){$('t1').textContent=a;$('t2').textContent=b||'';$('toast').style.setProperty('--k',c||'#e2345a');show('toast',true);$('toast').style.animation='none';void $('toast').offsetWidth;$('toast').style.animation='';toastT=1.9;}
function hud(){$('score').textContent=G.tech+G.art;$('dots').innerHTML=st.prog.map((p,i)=>`<i class="${i<G.idx?'done':i===G.idx?'now':''}" style="--k:${EL[p].c}"></i>`).join('');}
function syncTitle(){for(let i=0;i<3;i++)$('b-s'+i).setAttribute('aria-pressed',st.song===i);hemi.color.set(TINT[st.song][0]);hemi.groundColor.set(TINT[st.song][1]);for(const w of['girl','boy'])$('b-'+w).setAttribute('aria-pressed',st.who===w);const k=st.who==='girl'?'pg':'pb';$('pal').innerHTML=PALETTES.map((p,i)=>`<button data-i="${i}" aria-label="${p.name}" aria-pressed="${st[k]===i}" style="background:linear-gradient(135deg,${p.main} 50%,${p.sub} 50%)"></button>`).join('');
  $('m-easy').setAttribute('aria-pressed',st.easy);$('m-norm').setAttribute('aria-pressed',!st.easy);$('best').textContent=st.best?`さいこう ${st.best}てん`:'';chips();}
let sel=0;
function chips(){$('pchips').innerHTML=st.prog.map(k=>`<i style="background:${EL[k].c}"></i>`).join('');}
function drawProg(){$('slots').innerHTML=st.prog.map((k,i)=>`<li><button data-i="${i}" aria-pressed="${i===sel}" style="--k:${EL[k].c}"><b>${i+1}</b>${EL[k].s}</button></li>`).join('');
  $('cards').innerHTML=ORDER.map(k=>`<button data-k="${k}" style="--k:${EL[k].c}"><b>${EL[k].t}</b><small>${EL[k].d}</small></button>`).join('');chips();}
function autoProg(){const sp=ORDER.filter(k=>k[0]==='s'&&k[1]==='_'),pick=a=>a[Math.random()*a.length|0],a=['jump',pick(['jump','jumpc']),'step',pick(sp),pick(['spiral','flip','jump'])];a.sort(()=>Math.random()-.5);return ['jump',...a,pick(sp)];}
$('prog-b').onclick=()=>{S.init();sel=0;drawProg();show('progv',true);};
$('slots').onclick=e=>{const b=e.target.closest('button');if(!b)return;sel=+b.dataset.i;drawProg();S.sfx('tap');};
$('cards').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.prog[sel]=b.dataset.k;sel=(sel+1)%7;save();drawProg();S.sfx('tap');};
$('p-auto').onclick=()=>{st.prog=autoProg();save();drawProg();S.sfx('ok');};$('p-def').onclick=()=>{st.prog=DEF.slice();save();drawProg();};$('p-ok').onclick=()=>{show('progv',false);chips();};
$('how-b').onclick=()=>{S.init();S.sfx('tap');show('howv',true);};$('how-ok').onclick=()=>{show('howv',false);if(!st.how){st.how=1;save();}};
function toTitle(){G.mode='title';$('free').hidden=true;S.music(false);S.setEdge(0);rink.clear();for(const i of['hud','prompt','toast','gauge','arrow','spin','result'])show(i,false);show('title',true);sk.girl.visible=sk.boy.visible=true;for(const k in sk){const s=sk[k];s.lift=0;s.spinV=0;s.tilt.rotation.set(0,0,0);s.smile=1;}G.show=0;G.showT=0;syncTitle();}
for(const w of['girl','boy'])$('b-'+w).onclick=()=>{st.who=w;save();syncTitle();S.init();S.sfx('tap');G.show=0;};
$('pal').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;st[st.who==='girl'?'pg':'pb']=i;sk[st.who].setPalette(PALETTES[i]);save();syncTitle();};
let pv=0;for(let i=0;i<3;i++)$('b-s'+i).onclick=()=>{st.song=i;save();S.init();S.setSong(i);S.sfx('tap');syncTitle();S.music(true,14);clearTimeout(pv);pv=setTimeout(()=>{if(G.mode==='title')S.music(false);},8000);};
$('m-easy').onclick=()=>{st.easy=true;save();syncTitle();};$('m-norm').onclick=()=>{st.easy=false;save();syncTitle();};
$('pose').onclick=()=>{G.show=(G.show+1)%SHOW.length;};
$('go').onclick=()=>{S.init();start();};$('again').onclick=()=>start();$('back').onclick=$('quit').onclick=toTitle;
$('snd').onclick=()=>{S.setMuted(!S.muted);$('snd').classList.toggle('off',S.muted);};
function start(){me=sk[st.who];sk.girl.visible=st.who==='girl';sk.boy.visible=st.who==='boy';G.mode='play';G.idx=0;G.tech=G.art=0;G.res=[];G.ts={};G.fmArt=0;G.fm=null;G.flip=false;me.tilt.rotation.set(0,0,0);G.pos.set(-11,0,3);G.head=Math.PI/2;G.off=0;G.speed=0;G.roll=0;me.lift=0;G.camA=Math.PI;rink.clear();show('title',false);show('result',false);show('hud',true);S.setSong(st.song);S.music(true);hud();me.group.rotation.set(0,G.head,0);me.group.position.copy(G.pos);me.snap(P.stand);G.input.down=false;place();phase('skate');prompt('さいしょは '+cur().t,how(cur())+'\nゆびを 左右に うごかすと まがるよ');G.bk=0;}
function phase(p){rink.halo(G.pos,0);G.phase=p;G.t=0;}
const HOW={flip:'タップで とんで、こおりに ついたら タップ',spiral:'ながおしして いる あいだ、あしを 高く あげる',jump:'ながおしで ためて、はなすと ジャンプ',spin:'ゆびを 左右に ふって、はりを ひかる ところへ',step:'やじるしが 出たら、その ほうこうへ スワイプ'};
const cur=()=>EL[st.prog[G.idx]];
function place(){const k=cur().k,id=st.prog[G.idx];G.wait=(k==='jump'?4.6:4)+(G.seen[id]||G.seen[k]&&!cur().combo?0:2.2)+(G.idx>0&&G.idx<3?1.5:0);G.seen[id]=1;G.seen[k]=1;G.fmGap={};}
function free(k){if(G.mode!=='play'||G.phase!=='skate'||G.fm||G.t>G.wait-.6)return;G.fm={k,t:0};rink.spray(G.pos,12,{up:1.8,cols:['#ffffff','#d7c4ff','#ffd0e0']});G.ts[k]=(G.ts[k]||0)+1;
  if(!G.fmGap[k]){G.fmGap[k]=1;G.art+=5;G.fmArt+=5;hud();toast(FM[k].t,'つなぎ +5','#7a52c7');S.sfx('ok');S.sfx('clap');rink.hype=Math.max(rink.hype,.5);}else{toast(FM[k].t,'','#7a52c7');S.sfx('tap');}}
// ---- 入力
const inp=G.input;function down(x,y){S.init();inp.down=true;inp.sx=inp.x=inp.lx=inp.px=inp.rx=inp.ext=x;inp.y=inp.sy=y;inp.t0=G.clk;inp.fl=false;inp.noSteer=false;inp.dir=0;inp.rev=[];inp.fresh=true;inp.swiped=false;inp.la=null;act('down');}
function move(x,y){if(!inp.down)return;inp.x=x;inp.y=y;
  if(G.phase==='skate'&&G.mode==='play'){const dy=y-inp.sy,dx=x-inp.sx;if(!inp.fl&&Math.abs(dy)>55&&Math.abs(dy)>1.4*Math.abs(dx)&&G.clk-inp.t0<.5){inp.fl=true;inp.noSteer=true;inp.steer=0;free(dy<0?'eagle':'lunge');}
    const d=x-inp.px;if(d){const s=Math.sign(d);if(s!==inp.dir){if(inp.dir&&Math.abs(inp.ext-inp.rx)>22){inp.rev=inp.rev.filter(t=>G.clk-t<.9);inp.rev.push(G.clk);if(inp.rev.length>=3){inp.rev=[];inp.noSteer=true;inp.steer=0;free('twz');}}inp.rx=inp.ext;inp.dir=s;}inp.ext=x;inp.px=x;}}
  if(!inp.noSteer)inp.steer=clamp((x-inp.sx)/(Math.min(innerWidth,500)*.16),-1,1);
  if(G.phase==='spin'){G.rq+=Math.abs(x-inp.lx);inp.lx=x;}
  if(G.phase==='step'&&!inp.swiped){const dx=x-inp.sx,dy=y-inp.sy;if(Math.hypot(dx,dy)>32){inp.swiped=true;swipe(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));}}}
function up(){if(!inp.down)return;inp.down=false;inp.steer=0;act('up');}
const cv=$('c');cv.addEventListener('pointerdown',e=>{e.preventDefault();if(G.mode==='title'){G.show=(G.show+1)%SHOW.length;return;}if(inp.id!==undefined&&inp.down)return;inp.id=e.pointerId;try{cv.setPointerCapture(e.pointerId);}catch(x){}down(e.clientX,e.clientY);});
cv.addEventListener('pointermove',e=>{if(e.pointerId===inp.id)move(e.clientX,e.clientY);});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(e.pointerId===inp.id)up();});
for(const n of['gesturestart','dblclick','contextmenu'])document.addEventListener(n,e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest('.scroll'))e.preventDefault();},{passive:false});
const keys={};addEventListener('keydown',e=>{if(G.mode!=='play')return;const k=e.key;if(k.startsWith('Arrow')||k===' ')e.preventDefault();if(e.repeat)return;keys[k]=1;if(k===' ')down(innerWidth/2,innerHeight/2);if(G.phase==='skate'){if(k==='ArrowUp')free('eagle');if(k==='ArrowDown')free('lunge');if(k==='t'||k==='T')free('twz');}if(G.phase==='spin'&&(k==='ArrowLeft'||k==='ArrowRight'))G.rq+=Math.min(innerWidth,600)*.32;if(G.phase==='step'){const i=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(k);if(i>=0)swipe(i);}});
addEventListener('keyup',e=>{keys[e.key]=0;if(e.key===' ')up();});
function act(k){if(G.mode!=='play')return;
  if(G.phase==='prep'){if(G.flip){if(k==='down')takeoff();}else if(k==='down'&&!G.hold){G.hold=true;G.ch=0;G.ht=0;prompt('はなすと ジャンプ！','');}else if(k==='up'&&G.hold)takeoff();}
  else if(k==='down'&&(G.phase==='air'||(G.phase==='landed'&&!G.judged))&&G.tap===null){G.tap=G.phase==='air'?G.t-G.T:G.t;S.sfx('tap');}
  }
const SWK=[2.2,2.6];// 左右にふる速さ（画面はば×この数/秒で、針がいちばん右）
const ZONE=[[.34,.62,.84],[.4,.7,.9]];// 2・3・4回転になるところ（やさしい／ふつう）
function rotOf(c){const z=ZONE[st.easy?0:1];return c<z[0]?1:c<z[1]?2:c<z[2]?3:4;}
// ためるほど速くなり、いちばん上から落ちて また上がる
function charge(t){const T=st.easy?2.1:1.35,u=(t/T)%2;return u<1?Math.pow(u,1.7):Math.pow(2-u,1.7);}
const ZN=[[[.15,.66],[.28,.8],[.4,.92]],[[.2,.5],[.37,.66],[.54,.82]]];// スピンの ひかるところ（カメル・シット・アップ）
function zones(id,a){$(id).innerHTML=a.map(([l,w,c,t])=>`<em style="left:${l*100}%;width:${w*100}%;background:${c}">${t||''}</em>`).join('');}
function glow(n,r){for(let i=0;i<n;i++){const a=Math.random()*6.3;rink.spray({x:G.pos.x+Math.cos(a)*r,y:me.lift+.2+Math.random()*1.3,z:G.pos.z+Math.sin(a)*r},1,{up:.5,s:.3,l:.9,g:.3,vx:Math.sin(G.head)*G.speed-Math.cos(a)*.8,vz:Math.cos(G.head)*G.speed-Math.sin(a)*.8,cols:[['#ffffff','#ffe9a8','#bfe6ff','#ffd0e0'][Math.random()*4|0]]});}}
function takeoff(){G.hold=false;G.rot=G.flip?2:rotOf(G.ch);G.T=G.flip?1.1:CFG.airT[G.rot];G.H=G.flip?.95:CFG.airH[G.rot];G.flipA=0;G.tap=null;G.judged=false;G.off=G.a0=wrap(G.off)<0?wrap(G.off)+6.2832:wrap(G.off);phase('air');S.sfx('jump');S.setEdge(0);rink.spray(G.pos,22,{up:2.2});show('gauge',false);prompt('こおりに ついたら タップ！','');}
function swipe(d){if(G.want===undefined||G.want<0)return;const ok=d===G.want;G.want=-1;if(ok){G.hit++;S.sfx('ok');rink.spray(G.pos,14,{up:2.6,cols:['#ffd24d','#ffffff','#7ddf9a']});$('arrow').className='ok';}else{S.sfx('no');$('arrow').className='ng';}G.sp=d;G.st=0;}
function prepJump(f,msg){phase('prep');G.hold=false;G.ch=0;if(!f){show('gauge',true);{const z=ZONE[st.easy?0:1],c=['#3c6ea8','#1f9a86','#e08a1e','#e2345a'],e=[0,...z,1];zones('gz',c.map((k,i)=>[e[i],e[i+1]-e[i],k,i+1]));}$('fill').style.left='0%';prompt(msg||(G.combo?'1かいめ ながおしで ためる':'ながおしで ためる'),'すうじは まわる かず');}else prompt('タップで とぶ！','うしろに くるっと 1回転');}
function begin(){$('free').hidden=true;const E=cur(),k=E.k;G.bk=0;G.flip=k==='flip';$('spin').classList.toggle('hold',k==='spiral');
  if(k==='jump'||k==='flip'){G.combo=!!E.combo;G.cj=0;prepJump(k==='jump'?'':'f');}
  if(k==='spin'){G.spinEl=E;phase('spin');G.en=0;G.rq=0;G.keep=0;G.keepT=0;G.zi=-1;G.sv=4;show('spin',true);$('kp').style.width='0%';prompt('ゆびを 左右に ふる！','ふる はやさで はりが うごく\nひかる ところに あわせてキープ');}
  if(k==='step'){phase('step');G.n=-1;G.hit=0;G.st=9;G.sp=0;G.want=-1;show('arrow',true);prompt('スワイプ！','');}
  if(k==='spiral'){phase('spiralH');G.keep=0;G.keepT=0;show('spin',true);zones('sz',[[.5,.5,'#f7c948','キープ']]);$('kp').style.width='0%';$('sf').style.left='25%';prompt('ながおしで キープ！','はなすと あしが さがるよ');}}
function finishElement(name,pt,art,c){G.tech+=pt;G.art+=art;G.res.push([name,pt,art]);G.idx++;hud();toast(name,art>=20?'かんぺき！ +'+(pt+art):art>0?'いいね！ +'+(pt+art):'+'+(pt+art),c);}
function next(){inp.sx=inp.x;inp.steer=0;G.fm=null;if(G.idx>=st.prog.length){phase('final');prompt('');S.sfx('bigclap');S.sfx('great');rink.hype=2;}else{phase('skate');place();{const e=cur();prompt('つぎは '+e.t,how(e));$('free').hidden=!(G.idx>0&&G.idx<3);}}}
const fe=(nm,pt,ar,c)=>G.combo&&G.cj===2?finishElement(G.cn+'＋'+nm,G.cp+pt+10,G.ca+ar,c):finishElement(nm,pt,ar,c);
function judge(){G.judged=true;prompt('');const e=G.tap===null?9:Math.abs(G.tap),n=G.flip?'バックフリップ':G.combo?G.rot+'かいてん':G.rot+'かいてん ジャンプ',bp=G.flip?CFG.flipPt:CFG.base[G.rot],k=st.easy?1.5:1,w=1.15-G.rot*.05;let r=e<CFG.perfect*k*w?2:e<CFG.good*k*w?1:0;if(r<1&&st.easy)r=.5;
  if(G.combo&&G.cj===0&&r>0){G.cp=bp;G.ca=r===2?20:r===1?10:0;G.cn=n;G.cj=1;toast(n,'つぎも とべ！','#d4380d');S.sfx(r===2?'great':'ok');S.sfx('clap');rink.hype=.8;rink.spray(G.pos,26,{up:2.6,cols:['#ffd24d','#ffffff','#ff8fa8']});return;}
  if(r===2){fe(n,bp,20,'#e2345a');S.sfx('great');S.sfx('clap');rink.hype=1.3;rink.spray(G.pos,40,{up:3.2,s:2.4,l:1.1,cols:['#ffd24d','#ffffff','#ff8fa8']});}
  else if(r===1){fe(n,bp,10,'#e2345a');S.sfx('ok');S.sfx('clap');rink.hype=.7;}else if(r===.5){fe(n,bp,0,'#e2345a');S.sfx('ok');}
  else if(G.rot<3&&!G.flip){fe(n+'（ぐらっ）',Math.round(bp*.7),0,'#56688f');S.sfx('no');phase('stumble');}else{fe(n+'（ころんだ）',Math.round(bp*.4),0,'#56688f');S.sfx('fall');phase('fall');rink.spray(G.pos,30,{up:1.5});}}
const fw=new THREE.Vector3(),fwd=new THREE.Vector3();
function wallTurn(look){const x=G.pos.x+Math.sin(G.head)*look,z=G.pos.z+Math.cos(G.head)*look;const o=(x/RX)**2+(z/RZ)**2;if(o<1)return 0;const d=wrap(Math.atan2(-G.pos.x,-G.pos.z)-G.head);return Math.sign(d||1)*Math.min(1.9,(o-1)*2.2+.3);}
function step(dt){
  if(toastT>0&&(toastT-=dt)<=0)show('toast',false);
  if(G.mode==='title')return title(dt);
  G.t+=dt;G.clk+=dt;const ph=G.phase;let pose=P.glideL,rate=8,turn=0,sp=CFG.speed,edge=.05,spin=0,ca=Math.PI,cd=5.2,chh=2.1;
  const steer=clamp(inp.steer+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),-1,1);
  if(ph==='skate'){const jump=cur().k==='jump',back=jump&&G.t>1.5,s=Math.sin(G.t*2.9);turn=steer?-steer*CFG.turn:Math.sin(G.t*.8+G.idx)*.35;const wt=wallTurn(2.8);if(wt)turn=Math.abs(turn)>Math.abs(wt)&&turn*wt>0?turn:wt;
    sp=CFG.speed*(G.t<1.2&&G.idx===0?G.t/1.2:1)*(1+.1*Math.abs(s));rate=6;
    if(G.fm){const f=G.fm;f.t+=dt;if(f.k==='twz'){turn=0;rate=14;G.off+=dt*19*Math.min(1,f.t*4);pose=P.twz;sp*=.9;if(Math.random()<dt*30)rink.spray(G.pos,1,{up:1.2,s:.7,l:.5});}
      else{rate=7;G.off+=wrap((f.k==='lunge'?0:1.5708)-G.off)*Math.min(1,dt*5);pose=P[f.k];sp*=.92;ca=2.3;cd=4.4;chh=1.4;if(Math.random()<dt*14)glow(1,.8);}
      if(f.t>FM[f.k].T){G.off=wrap(G.off);G.fm=null;inp.sx=inp.x;inp.noSteer=false;}}
    else if(back){G.off+=(Math.PI-G.off)*Math.min(1,dt*5);pose=s>0?P.backA:P.backB;ca=2.75;cd=4.9;chh=1.8;if(G.t>1.6&&!G.bk){G.bk=1;rink.spray(G.pos,16,{up:1.6});}}
    else{G.off+=wrap(-G.off)*Math.min(1,dt*5);pose=Math.abs(turn)>1?(turn>0?P.glideR:P.glideL):s>0?P.glideL:P.glideR;}
    if(G.t>G.wait-.9&&Math.random()<dt*45)glow(1,1.1);if(G.t>G.wait&&!G.fm)begin();}
  else if(ph==='prep'){G.off+=wrap((G.flip?0:Math.PI)-G.off)*Math.min(1,dt*6);turn=wallTurn(3)||.28;sp=3.3;pose=G.flip?P.flipPrep:P.prep;rate=8;edge=.07;ca=G.flip?1.5:2.2;cd=4.6;chh=1.5;
    if(G.hold){G.ht+=dt;G.ch=charge(G.ht);if(G.ht>11)takeoff();glow(Math.random()<dt*(8+G.ch*50)?1:0,.7);}else if(G.t>6){G.ch=.1;takeoff();}$('fill').style.left=G.ch*100+'%';}
  else if(ph==='air'){const u=clamp(G.t/G.T,0,1);turn=wallTurn(3);sp=3.7;me.lift=4*G.H*u*(1-u);const e=u<.08?u*.5:u>.92?1-(1-u)*.5:.04+(u-.08)/.84*.92;if(G.flip){G.flipA=-6.2832*e;pose=u>.86?P.land:u<.12?P.flipPrep:P.tuck;}else{G.off=G.a0+e*G.rot*Math.PI*2+(Math.PI-G.a0)*u;spin=G.rot*6.3/G.T;pose=u>.86?P.land:u<.1?P.spinUp:P.air;}rate=u>.86?12:20;edge=0;ca=G.flip?1.5:2.2;cd=4.4;chh=1.2;
    if(Math.random()<dt*70)glow(1,.55);rink.halo(G.pos,clamp((u-.35)/.65,0,1));if(u>.86&&st.easy)prompt('いま タップ！','');if(G.t>=G.T){me.lift=0;G.flipA=0;if(!G.flip)G.off=Math.PI;phase('landed');S.sfx('land');rink.spray(G.pos,26,{up:1.8});}}
  else if(ph==='landed'){pose=P.land;rate=13;turn=wallTurn(3)||.5;sp=3.6;edge=.07;ca=2.2;cd=4.4;chh=1.2;G.off+=wrap(Math.PI-G.off)*dt*4;if(!G.judged){rink.halo(G.pos,1);if(G.tap!==null||G.t>(st.easy?.36:.26))judge();}else rink.halo(G.pos,Math.max(0,1-G.t*1.6));if(G.phase==='landed'&&G.t>(G.cj===1?.75:1.5)){if(G.cj===1){G.cj=2;prepJump('','もう1かい ためて とぶ！');}else next();}}
  else if(ph==='stumble'){pose=P.stumble;rate=10;sp=2.2;turn=wallTurn(3);ca=2.2;cd=4.4;chh=1.3;if(G.t>1.1)next();}
  else if(ph==='fall'){const g=G.t>1.6;pose=g?P.stumble:P.fall;rate=g?5:14;sp=Math.max(0,2.8*(1-G.t));turn=0;edge=.02;ca=2.4;cd=3.8;chh=1.1;if(G.t>2.3)next();}
  else if(ph==='spin'){const T=6.2,u=G.t/T;sp=Math.max(0,3.2*(1-G.t*1.4));const rt=G.rq/dt/(Math.min(innerWidth,600)*(st.easy?SWK[0]:SWK[1]));G.rq=0;G.en+=(Math.min(1.15,rt)-G.en)*(1-Math.exp(-dt*3.2));const q=clamp(G.en,0,1),zi=u<.36?0:u<.68?1:2,z=ZN[st.easy?0:1][zi];if(zi!==G.zi){G.zi=zi;zones('sz',[[z[0],z[1]-z[0],'#f7c948']]);}
    const inz=q>=z[0]&&q<=z[1];if(G.t>.9){G.keepT+=dt;if(inz){G.keep+=dt;if(Math.random()<dt*40)glow(1,.7);}else if(st.easy&&q>z[1])G.keep+=dt*.6;}$('spin').classList.toggle('in',inz);$('sf').style.left=q*100+'%';$('kp').style.width=G.keep/(T-.9)*100+'%';const slow=u<.36?.75:u<.68?.95:1.35;G.sv+=((5+q*13)*slow-G.sv)*dt*3;G.off+=G.sv*dt;spin=G.sv;{const q2=G.spinEl.sp;pose=u<.1?P.prep:u<.36?P[q2[0]]:u<.68?P[q2[1]]:u<.9?P[q2[2]]:P.spinFold;}rate=6;ca=G.camA+dt*.15-0;cd=4;chh=1.35;edge=.04;
    if(Math.random()<dt*q*40)rink.spray(G.pos,1,{up:2,s:1.2,l:1,g:1.5,cols:['#ffffff']});
    if(G.t>=T){const k=G.keep/G.keepT,l=k<.25?1:k<.5?2:k<.78?3:4;show('spin',false);prompt('');finishElement(G.spinEl.t+' レベル'+l,CFG.spinPt[l]+(l>1?G.spinEl.b:0),l===4?20:l>1?10:0,'#1673d1');S.sfx(l===4?'great':'ok');S.sfx('clap');rink.hype=l/3;G.off=wrap(G.off);G.camA=wrap(G.camA);phase('exit');}}
  else if(ph==='spiralH'){const T=4.2,h=inp.down;sp=3.9;turn=wallTurn(3)||.25;G.off+=wrap(-G.off)*dt*6;pose=h?P.spiral:P.glideL;rate=h?5:7;ca=1.9;cd=4.6;chh=1.4;
    if(G.t>.5){G.keepT+=dt;if(h){G.keep+=dt;if(Math.random()<dt*30)glow(1,.8);}}$('sf').style.left=(h?75:25)+'%';$('spin').classList.toggle('in',h);$('kp').style.width=G.keep/(T-.5)*100+'%';
    if(G.t>=T){const q=G.keep/G.keepT*(st.easy?1.25:1);show('spin',false);prompt('');finishElement('スパイラル',CFG.spiralPt,q>.85?20:q>.5?10:0,'#c56a12');S.sfx(q>.85?'great':'ok');S.sfx('clap');rink.hype=q;next();}}
  else if(ph==='exit'){pose=P.land;rate=7;sp=2.4;turn=wallTurn(3);G.off+=wrap(Math.PI-G.off)*dt*5;ca=2.4;cd=4.4;chh=1.4;if(G.t>1.2)next();}
  else if(ph==='step'){const LIM=st.easy?2:1.25;G.st+=dt;turn=wallTurn(3.2)||Math.sin(G.t*1.6)*.9;sp=3.2;ca=.55;cd=4.8;chh=1.5;
    const wait=G.want>=0?LIM:.5;if(G.st>wait){if(G.want>=0){G.want=-1;$('arrow').className='ng';G.st=0;}else if(G.n<7){G.n++;let w;do w=Math.random()*4|0;while(w===G.lastW);G.lastW=G.want=w;G.st=0;$('arrow').className='';$('arrow').style.setProperty('--r',w*90+'deg');$('an').textContent=G.n+1+' / 8';}
      else{show('arrow',false);prompt('');const g=G.hit;finishElement('ステップ '+g+'/8',g*5,g===8?20:g>4?10:0,'#0c8f6d');S.sfx(g===8?'great':'ok');S.sfx('clap');phase('spiral');}}
    pose=[P.stepC,P.stepA,P.stepD,P.stepB][G.sp||0];rate=9;G.off+=wrap((G.sp===1?.7:G.sp===3?-.7:G.sp===2?Math.PI:0)-G.off)*dt*6;}
  else if(ph==='spiral'){pose=P.spiral;rate=6;sp=4;turn=wallTurn(3)||.3;G.off+=wrap(-G.off)*dt*6;ca=2;cd=4.6;chh=1.4;if(G.t>2.2)next();}
  else if(ph==='final'){sp=Math.max(0,2*(1-G.t));edge=0;const E=st.who==='girl'?P.endGirl:P.endBoy;pose=G.t<2.6?E:G.t<4?P.bow:P.cheer;rate=6;G.off+=wrap(-G.off)*dt*5;ca=.25;cd=$('result').hidden?3.7:6.4;chh=1.25;if(G.t<3&&Math.random()<dt*14)rink.spray(new THREE.Vector3(G.pos.x+Math.random()*4-2,3.2,G.pos.z+Math.random()*4-2),1,{up:.2,s:.4,l:2,g:1,cols:['#ffd24d','#ff8fa8','#fff','#7fd0ff']});if(G.t>4.2&&$('result').hidden)result();}
  G.speed+=(sp-G.speed)*Math.min(1,dt*5);G.head+=turn*dt;G.pos.x+=Math.sin(G.head)*G.speed*dt;G.pos.z+=Math.cos(G.head)*G.speed*dt;
  const o=Math.sqrt((G.pos.x/(RX+1.6))**2+(G.pos.z/(RZ+1.6))**2);if(o>1){G.pos.x/=o;G.pos.z/=o;}
  const back=Math.cos(G.off)<0?-1:1;G.roll+=((ph==='spin'||ph==='air'?0:-turn*.2*back*clamp(G.speed/3,0,1))-G.roll)*Math.min(1,dt*6);
  me.group.position.copy(G.pos);me.group.rotation.y=G.head+G.off;me.tilt.rotation.z=G.roll;me.spinV=spin;me.smile=ph==='fall'?.2:ph==='final'||ph==='landed'?1.2:.75;me.update(dt,pose,rate);{const a=ph==='air'&&G.flip?G.flipA:0,c=.6;me.tilt.rotation.x=a;me.tilt.position.set(0,me.lift+c-c*Math.cos(a),-c*Math.sin(a));me.group.updateMatrixWorld(true);}
  for(let i=0;i<2;i++){me.footWorld(i,fw);rink.cut(i,fw,ph!=='air'&&ph!=='fall'&&fw.y<.06);}
  if((ph==='skate'&&Math.abs(turn)>1.1||ph==='landed'&&G.t<.6)&&Math.random()<dt*30)rink.spray(G.pos,1,{up:1,s:.8,l:.45});
  S.setEdge(edge*clamp(G.speed/4,0,1)*(1+Math.abs(turn)*.5));
  // カメラ
  G.camA+=wrap(ca-G.camA)*Math.min(1,dt*2.4);G.camD+=(cd*(innerWidth<innerHeight?1.12:1)-G.camD)*Math.min(1,dt*2.5);G.camH+=(chh-G.camH)*Math.min(1,dt*2.5);camera(G.head+G.camA,G.pos,.95+me.lift*.6,dt);
}
const vo=[0,0];function offset(x,y,k){vo[0]+=(x-vo[0])*k;vo[1]+=(y-vo[1])*k;const w=innerWidth,h=innerHeight;if(Math.abs(vo[0])+Math.abs(vo[1])<.002)cam.clearViewOffset();else cam.setViewOffset(w,h,vo[0]*w,vo[1]*h,w,h);}
let cinit=false;const cp=new THREE.Vector3(),cl=new THREE.Vector3();
function camera(a,p,ly,dt){cp.set(p.x+Math.sin(a)*G.camD,G.camH,p.z+Math.cos(a)*G.camD);const o=Math.sqrt((cp.x/(RX+2))**2+(cp.z/(RZ+2))**2);if(o>1){cp.x/=o;cp.z/=o;cp.y+=(o-1)*2;}fwd.set(p.x,ly,p.z);const k=1-Math.exp(-7*dt);if(!cinit){cam.position.copy(cp);cl.copy(fwd);cinit=true;}cam.position.lerp(cp,k);cl.lerp(fwd,1-Math.exp(-14*dt));cam.lookAt(cl);const rs=!$('result').hidden,side=innerHeight<621&&innerWidth>innerHeight;const port=innerHeight>innerWidth,tb=$('top').getBoundingClientRect().bottom/innerHeight;offset(rs&&side?165/innerWidth:0,rs&&!side?.33:port&&G.mode==='play'?-clamp(tb-.3,0,.1):0,Math.min(1,dt*4));light(p);rink.update(dt,p);}
function light(p){sun.position.set(p.x+3,9,p.z+4);sun.target.position.copy(p);}
function title(dt){G.showT+=dt;const port=innerWidth<innerHeight,gap=port?.43:.62;G.pos.set(0,0,0);
  for(const k in sk){const s=sk[k],on=st.who===k,n=SHOW[G.show];let p=on?(n==='hello'?(k==='girl'?P.hello:P.hello2):P[n]):P.stand;const x=(k==='girl'?-1:1)*gap;const sp=on&&SPINP.includes(n);
    s.lift+=((on&&(n==='air'||n==='tuck')?.38:0)-s.lift)*dt*6;s.spinV=sp?9:0;s.yaw=(s.yaw||0);if(sp)s.yaw+=dt*(n==='air'?9:6);else s.yaw+=wrap((on?Math.sin(G.showT*.5)*.45+(n==='spiral'||n==='land'?1.1:0):(x>0?-.25:.25))-s.yaw)*Math.min(1,dt*4);
    s.group.position.set(x*(on?1:1.12),0,on?.25:-.35);s.group.rotation.y=s.yaw;s.tilt.rotation.set(0,0,0);s.smile=on?1.1:.6;s.update(dt,p,7);}
  const a=.0;const side=innerHeight<621&&!port;cp.set(0,1.15,port?4.9:side?4.4:5);cam.position.copy(cp);cl.set(0,.78,0);cam.lookAt(cl);offset(side?155/innerWidth:0,side?0:port?$('panel').offsetHeight/2/innerHeight-.03:$('panel').offsetHeight/2/innerHeight-.045,1);cinit=false;light(G.pos);rink.update(dt,G.pos);G.camD=5;G.camH=1.6;}
function result(){const tot=G.tech+G.art,mx=st.prog.reduce((a,p)=>a+(EL[p].mx||MX[EL[p].k])+(EL[p].b||0),0)+10,s=tot>mx*.7?3:tot>mx*.42?2:1,nb=tot>st.best;if(nb){st.best=tot;save();}
  $('r-t').textContent=tot;$('r-s').innerHTML=[1,2,3].map(i=>`<svg viewBox="0 0 24 24" class="${i<=s?'on':''}"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z"/></svg>`).join('');$('r-a').textContent=G.tech;$('r-b').textContent=G.art;$('r-n').textContent=nb?'じこベスト！':'さいこう '+st.best+'てん';$('r-l').innerHTML=G.res.map(r=>`<li><span>${r[0]}</span><b>${r[1]+r[2]}</b></li>`).join('')+(G.fmArt?`<li><span>つなぎ（${Object.keys(G.ts).map(k=>FM[k].t+'×'+G.ts[k]).join('・')}）</span><b>${G.fmArt}</b></li>`:'');show('result',true);show('hud',false);S.sfx('great');}
let last=0,stop=false;function loop(t){if(stop)return;requestAnimationFrame(loop);const dt=Math.min(1/30,(t-last)/1000||0);last=t;step(dt*(G.phase==='air'?CFG.slow:1));R.render(scene,cam);}
document.addEventListener('visibilitychange',()=>{if(document.hidden){S.music(false);S.setEdge(0);inp.down=false;inp.steer=0;}else if(G.mode==='play'&&G.phase!=='final')S.music(true);});
S.preload(st.song);toTitle();if(!st.how)show('howv',true);for(const k in sk)sk[k].snap(P.stand);document.fonts&&document.fonts.ready.then(()=>{rink.labels={};});
window.__game={G,st,sk,P,cam,scene,R,me:()=>me,api:{stop(){stop=true;},tick(n,dt=1/60){for(let i=0;i<n;i++)step(dt);},render(){R.render(scene,cam);},down,move,up,swipe,start,toTitle,syncTitle,free},EL};
requestAnimationFrame(loop);
