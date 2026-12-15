// ローポリのスケーター（男子・女子）。骨入り・1メッシュ・頂点カラー
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), C=c=>new THREE.Color(c);
export const PALETTES=[
 {name:'あか',main:'#d81f45',sub:'#ff8a5c',accent:'#ffe3a1'},
 {name:'あお',main:'#1857c4',sub:'#58c8f2',accent:'#f2fbff'},
 {name:'みどり',main:'#0b7a63',sub:'#7ddf9a',accent:'#fff3b8'},
 {name:'くろ',main:'#23233a',sub:'#8d93b8',accent:'#ffd24d'}];
const NAMES=['pelvis','spine','chest','neck','head','aLu','aLf','aLh','aRu','aRf','aRh','lLu','lLs','lLt','lRu','lRs','lRt','eyeL','eyeR','mouth','pony1','pony2','pony3'];
const SK=10; for(let i=0;i<SK;i++)NAMES.push('sk'+i);
const I=Object.fromEntries(NAMES.map((n,i)=>[n,i]));
const PARENT={spine:'pelvis',chest:'spine',neck:'chest',head:'neck',aLu:'chest',aLf:'aLu',aLh:'aLf',aRu:'chest',aRf:'aRu',aRh:'aRf',lLu:'pelvis',lLs:'lLu',lLt:'lLs',lRu:'pelvis',lRs:'lRu',lRt:'lRs',eyeL:'head',eyeR:'head',mouth:'head',pony1:'head',pony2:'pony1',pony3:'pony2'};
for(let i=0;i<SK;i++)PARENT['sk'+i]='pelvis';
const AD=V(.72,-.69,0).normalize();
function joints(type){
  const sx=type==='boy'?.142:.122, up=.2, fo=.185, J={
  pelvis:V(0,.82,0),spine:V(0,.9,0),chest:V(0,1.01,0),neck:V(0,1.17,0),head:V(0,1.225,0),
  lLu:V(.064,.78,0),lLs:V(.064,.445,0),lLt:V(.064,.13,0)};
  J.aLu=V(sx,1.12,0);J.aLf=J.aLu.clone().addScaledVector(AD,up);J.aLh=J.aLf.clone().addScaledVector(AD,fo);
  for(const k of ['lLu','lLs','lLt','aLu','aLf','aLh']){const r=J[k].clone();r.x*=-1;J[k.replace('L','R')]=r;}
  J.eyeL=V(.057,1.335,.12);J.eyeR=V(-.057,1.335,.12);J.mouth=V(0,1.268,.13);
  J.pony1=V(0,1.455,-.13);J.pony2=V(0,1.36,-.2);J.pony3=V(0,1.24,-.215);
  for(let i=0;i<SK;i++){const a=i/SK*Math.PI*2;J['sk'+i]=V(Math.sin(a)*.1,.83,Math.cos(a)*.085);}
  return J;
}
class B{
  constructor(){this.p=[];this.c=[];this.i=[];this.w=[];}
  v(p,w,c){this.p.push(p.x,p.y,p.z);this.c.push(c.r,c.g,c.b);const n=w.length;
    for(let k=0;k<4;k++){this.i.push(k<n?I[w[k][0]]:0);this.w.push(k<n?w[k][1]:0);}}
  tri(a,b,c,col){this.v(a.p,a.w,col);this.v(b.p,b.w,col);this.v(c.p,c.w,col);}
  quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}
  // 輪切りの輪をつないで筒を作る
  loft(rings,n,o={}){const R=rings.map(r=>{const a=[];for(let j=0;j<n;j++){const t=(j+(o.off||0))/n*Math.PI*2;
      const u=r.u||V(1,0,0),v=r.v||V(0,0,1);
      const p=r.c.clone().addScaledVector(u,Math.sin(t)*r.a).addScaledVector(v,Math.cos(t)*r.b);
      if(r.f)r.f(p,t);a.push({p,w:typeof r.w==='function'?r.w(t):r.w});}return a;});
    for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n;if(o.skip&&o.skip(i,(j+.5+(o.off||0))/n))continue;
      const col=o.col?o.col(i,((j+.5+(o.off||0))/n)%1,j):rings[i].col;this.quad(R[i][j],R[i][k],R[i+1][k],R[i+1][j],col);}
    const cap=(q,r)=>{const m={p:r.c.clone(),w:typeof r.w==='function'?r.w(0):r.w};for(let j=0;j<n;j++)this.tri(m,q[j],q[(j+1)%n],r.capCol||r.col);};
    if(!o.openA)cap(R[0],rings[0]);if(!o.openB)cap(R[R.length-1],rings[rings.length-1]);}
  spike(base,tip,a,b,bone,col,n=4,mid=.5,bulge=V(0,0,0)){const d=tip.clone().sub(base).normalize();let u=V(0,0,1).cross(d);if(u.length()<.2)u=V(1,0,0);u.normalize();const v=d.clone().cross(u).normalize();
    const w=[[bone,1]];this.loft([{c:base,u,v,a,b,w,col},{c:base.clone().lerp(tip,mid).add(bulge),u,v,a:a*.8,b:b*.8,w,col},{c:tip,u,v,a:.002,b:.002,w,col}],n);}
  box(c,x,y,z,bone,col){const w=[[bone,1]],q=[];for(const sy of[-1,1])for(const[sx,sz]of[[-1,-1],[1,-1],[1,1],[-1,1]])q.push({p:V(c.x+sx*x,c.y+sy*y,c.z+sz*z),w});
    for(const f of[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])this.quad(q[f[0]],q[f[1]],q[f[2]],q[f[3]],col);}
  disk(c,a,b,yaw,bone,col,n=12,from=0,to=Math.PI*2){const w=[[bone,1]],u=V(Math.cos(yaw),0,-Math.sin(yaw)),m={p:c,w};
    const P=t=>({p:c.clone().addScaledVector(u,Math.cos(t)*a).add(V(0,Math.sin(t)*b,0)),w});
    for(let j=0;j<n;j++)this.tri(m,P(from+(to-from)*j/n),P(from+(to-from)*(j+1)/n),col);}
  arc(c,a,b,th,yaw,bone,col,from,to,n=8){const w=[[bone,1]],u=V(Math.cos(yaw),0,-Math.sin(yaw));
    const P=(t,k)=>({p:c.clone().addScaledVector(u,Math.cos(t)*(a+k)).add(V(0,Math.sin(t)*(b+k),0)),w});
    for(let j=0;j<n;j++){const t0=from+(to-from)*j/n,t1=from+(to-from)*(j+1)/n,e=x=>th*Math.sin(Math.PI*Math.min(.9,Math.max(.1,x)));
      this.quad(P(t0,-e(j/n)),P(t0,e(j/n)),P(t1,e((j+1)/n)),P(t1,-e((j+1)/n)),col);}}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.i,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(this.w,4));g.computeVertexNormals();return g;}
}
const mix=(a,b,t)=>a.clone().lerp(b,t);
export function buildGeometry(type,pal){
  const b=new B(),J=joints(type),girl=type==='girl';
  const skin=C('#ffd3b4'),main=C(pal.main),sub=C(pal.sub),acc=C(pal.accent),hair=C(girl?'#7a4326':'#2f2530'),hair2=C(girl?'#8f5230':'#40333f');
  const tights=C('#f3bd98'),pants=C('#1b1c2c'),boot=C(girl?'#fbfbff':'#17171f'),sole=C(girl?'#c98f5a':'#4a4a58'),steel=C('#c9d6e6');
  const O=(y,a,bb,w,col,z=0)=>({c:V(0,y,z),a,b:bb,w,col});
  // 胴体
  const P=[['pelvis',1]],S=[['spine',1]],CH=[['chest',1]];
  if(girl)b.loft([O(.735,.05,.055,P,main),O(.775,.108,.086,P,main),O(.83,.108,.084,P,main),O(.89,.082,.066,[['pelvis',.4],['spine',.6]],mix(main,sub,.12)),O(.94,.076,.062,S,mix(main,sub,.25)),O(1.0,.09,.072,[['spine',.5],['chest',.5]],mix(main,sub,.4),.003),O(1.06,.107,.083,CH,mix(main,sub,.55),.006),O(1.11,.11,.074,CH,skin),O(1.15,.085,.058,CH,skin),O(1.172,.045,.042,CH,skin)],12,{off:.5,
     col:(i,t)=>{const f=t<.2||t>.8;if(i===6)return f?sub:skin;if(i===4&&(Math.abs(t-.04)<.05||Math.abs(t-.96)<.05))return acc;return [main,main,main,mix(main,sub,.15),mix(main,sub,.3),mix(main,sub,.5),sub,skin,skin][i];}});
  else{b.loft([O(.735,.055,.06,P,pants),O(.775,.108,.09,P,pants),O(.84,.105,.086,P,pants),O(.862,.103,.084,P,acc),O(.92,.1,.08,S,main),O(1.0,.115,.084,[['spine',.5],['chest',.5]],main),O(1.07,.135,.09,CH,main),O(1.125,.132,.08,CH,main),O(1.158,.085,.062,CH,main),O(1.178,.05,.048,CH,main)],12,{off:.5,
     col:(i,t)=>{const d=Math.min(t,1-t);if(i<3)return i===2?acc:pants;if(i>=6&&d<.09)return mix(main,C('#ffffff'),.55);if(i>=5&&d<.17)return acc;if(i===4&&d<.09)return acc;return d>.25?mix(main,C('#000'),.12):i%2?main:mix(main,sub,.22);}});}
  b.loft([O(1.15,.04,.038,CH,skin),O(1.19,.034,.033,[['neck',1]],skin),O(1.25,.036,.036,[['head',1]],skin)],8,{openA:1,openB:1});
  // 腕
  for(const s of[1,-1]){const L=s>0?'L':'R',d=V(AD.x*s,AD.y,0),u=V(-d.y,d.x,0),z=V(0,0,1),o=J['a'+L+'u'];
    const U='a'+L+'u',F='a'+L+'f',H='a'+L+'h';const R=(t,r,w,col)=>({c:o.clone().addScaledVector(d,t),u,v:z,a:r,b:r*.95,w,col});
    const sl=girl?t=>mix(sub,skin,.35+.4*t):t=>mix(acc,C('#ffffff'),.35),k=girl?1:1.18,g=girl?0:.007;
    b.loft([R(-.03,.03*k,[['chest',.6],[U,.4]],girl?sub:main),R(.015,.044*k,[['chest',.3],[U,.7]],girl?sub:main),R(.07,.037*k,[[U,1]],sl(0)),R(.15,.031*k+g,[[U,1]],sl(.3)),R(.2,.029*k+g,[[U,.5],[F,.5]],sl(.5)),R(.25,.029*k+g,[[F,1]],sl(.7)),R(.33,.024*k+g*1.8,[[F,1]],sl(1)),R(.365,.021*k+g*.4,[[F,1]],girl?sub:main),R(.38,.02*k,[[F,1]],skin)],8);
    b.loft([R(.372,.016,[[F,.5],[H,.5]],skin),R(.4,.027,[[H,1]],skin),R(.43,.024,[[H,1]],skin),R(.468,.01,[[H,1]],skin)].map((r,i)=>(r.b=[.016,.017,.014,.008][i],r)),6);
    const tb=o.clone().addScaledVector(d,.395).add(V(0,0,.014));b.spike(tb,tb.clone().addScaledVector(d,.035).add(V(0,0,.024)),.01,.01,H,skin);}
  // 脚・くつ・ブレード
  for(const s of[1,-1]){const L=s>0?'L':'R',x=.064*s,U='l'+L+'u',F='l'+L+'s',T='l'+L+'t',lc=girl?tights:pants,k=girl?1:1.1;
    const R=(y,r,w,col=lc,z=0,rb=r)=>({c:V(x,y,z),a:r*k,b:rb*k,w,col});
    b.loft([R(.815,.05,[['pelvis',.7],[U,.3]],girl?main:pants),R(.77,.06,[['pelvis',.4],[U,.6]],girl?main:pants),R(.71,.06,[[U,1]]),R(.6,.052,[[U,1]]),R(.5,.043,[[U,1]]),R(.445,.04,[[U,.5],[F,.5]],lc,.004),R(.39,.039,[[F,1]]),R(.31,.041,[[F,1]],lc,-.006),R(.22,.034,[[F,1]]),R(.19,.033,[[F,1]])],8);
    const e=girl?boot:mix(boot,C('#fff'),.08);
    b.loft([R(.225,.039,[[F,1]],boot),R(.215,.044,[[F,1]],e),R(.17,.041,[[F,.6],[T,.4]],e),R(.12,.043,[[T,1]],boot,0,.05),R(.07,.036,[[T,1]],boot,-.002,.05),R(.055,.034,[[T,1]],sole,-.002,.05)],8);
    const Z=(z,y,a,h,col)=>({c:V(x,y,z),u:V(1,0,0),v:V(0,1,0),a,b:h,w:[[T,1]],col});
    b.loft([Z(.0,.098,.038,.046,boot),Z(.05,.09,.041,.037,boot),Z(.1,.083,.038,.029,boot),Z(.132,.078,.022,.018,boot)],8,{off:.5});
    b.box(V(x,.056,.085),.032,.006,.045,T,sole);b.box(V(x,.053,-.03),.027,.01,.026,T,sole);
    b.box(V(x,.036,.085),.007,.014,.016,T,steel);b.box(V(x,.036,-.03),.007,.014,.016,T,steel);
    b.box(V(x,.012,.03),.005,.012,.102,T,steel);b.spike(V(x,.016,.125),V(x,.03,.152),.005,.012,T,steel);
    for(let i=0;i<3;i++)b.box(V(x,.115+i*.03,.047-i*.004),.016,.003,.004,i<1?T:i<2?T:F,girl?sub:steel);}
  // 頭
  const H=[['head',1]],hw=.137,hd=.134;
  const HR=[[1.2,.03,.035,.045],[1.213,.062,.066,.035],[1.245,.104,.108,.014],[1.29,.129,.129,.003],[1.345,.137,.135,0],[1.4,.133,.132,-.002],[1.45,.114,.116,-.004],[1.49,.078,.082,-.006],[1.512,.03,.032,-.006]];
  b.loft(HR.map(([y,a,d,z])=>O(y,a,d,H,skin,z)),14,{off:.5});
  for(const s of[1,-1])b.spike(V(.126*s,1.315,-.008),V(.156*s,1.34,-.02),.018,.026,'head',skin,5,.6);
  // 顔
  for(const s of[1,-1]){const e=s>0?'eyeL':'eyeR',yaw=.36*s,n=V(Math.sin(yaw),0,Math.cos(yaw)),c=V(.056*s,1.335,.1265),at=(k,x=0,y=0)=>c.clone().addScaledVector(n,k).add(V(x*Math.cos(yaw),y,-x*Math.sin(yaw)));
    const ew=girl?.0235:.021,eh=girl?.034:.029;
    b.disk(at(0),ew,eh,yaw,e,C('#2a1a22'),14);b.disk(at(.002,0,-.009),ew*.74,eh*.62,yaw,e,C(girl?'#a8552f':'#3f6fa8'),12);b.disk(at(.004,0,-.002),ew*.4,eh*.42,yaw,e,C('#1b1016'),10);
    b.disk(at(.006,.007,.013),.0078,.0095,yaw,e,C('#ffffff'),8);b.disk(at(.006,-.007,-.015),.004,.0045,yaw,e,C('#ffffff'),6);
    b.arc(at(.005,0,0),ew,eh,girl?.0045:.0035,yaw,e,C('#2a1a22'),.25,Math.PI-.25);
    if(girl){const q=at(.004,s*ew*.9,eh*.35);b.spike(q,q.clone().add(V(.013*s,.009,-.004)),.004,.003,e,C('#2a1a22'),3);}
    b.arc(V(.056*s,1.365,.131).addScaledVector(n,.002),.026,.022,girl?.0028:.0044,yaw,'head',hair,.9,Math.PI-.9);
    b.disk(V(.084*s,1.285,.1085).addScaledVector(n,.003),.0165,.0095,.66*s,'head',C('#ffa894'),10);}
  b.spike(V(0,1.31,.128),V(0,1.298,.145),.007,.006,'head',C('#f7bd9c'),4);
  b.disk(V(0,1.272,.1345),.019,.0155,0,'mouth',C('#a83246'),10,Math.PI,Math.PI*2);b.disk(V(0,1.2645,.1365),.01,.006,0,'mouth',C('#ff8b8b'),8,Math.PI,Math.PI*2);
  // 髪
  const hc=(i,t,j)=>j%2?hair:hair2;
  b.loft([[1.225,.095,.085,-.04],[1.27,.134,.115,-.028],[1.33,.15,.14,-.016],[1.39,.153,.15,-.008],[1.44,.14,.143,-.006],[1.49,.105,.11,-.008],[1.527,.05,.055,-.01]].map(([y,a,d,z])=>O(y,a,d,H,hair,z)),14,{off:.5,openA:1,col:hc,
    skip:(i,t)=>{t=(t%1+1)%1;const d=Math.min(t,1-t);return girl?(i===0&&d<.34)||(i===1&&d<.22)||(i===2&&d<.17)||(i===3&&d<.17):(i===0&&d<.3)||(i===1&&d<.22)||(i===2&&d<.17)||(i===3&&d<.1);}});
  if(girl){
    for(const[x,tx,ty,w]of[[-.02,-.052,1.392,.034],[.03,-.002,1.385,.034],[.07,.05,1.388,.034],[-.07,-.096,1.375,.032],[.1,.1,1.37,.03]])b.spike(V(x,1.468,.1-Math.abs(x)*.35),V(tx,ty,.146-Math.abs(tx)*.42),w,.018,'head',x>0?hair2:hair,5,.5,V(0,.008,.018));
    for(const s of[1,-1])b.spike(V(.128*s,1.41,.05),V(.134*s,1.235,.052),.02,.024,'head',hair,5,.5,V(.012*s,0,0));
    // リボンとポニーテール
    const r=V(0,1.465,-.135);for(const s of[1,-1]){b.spike(r,r.clone().add(V(.085*s,.035,-.01)),.008,.012,'head',sub,4);b.spike(r.clone().add(V(.088*s,.036,-.01)),r,.034,.014,'head',main,5,.4);}
    b.box(r,.015,.017,.013,'head',acc);
    const q=(p,a,d,w,col)=>({c:p,a,b:d,w,col});
    b.loft([q(V(0,1.465,-.13),.022,.022,[['pony1',1]],hair),q(V(0,1.435,-.18),.044,.036,[['pony1',1]],hair2),q(V(0,1.36,-.212),.054,.044,[['pony1',.5],['pony2',.5]],hair),q(V(0,1.28,-.218),.048,.04,[['pony2',1]],hair2),q(V(0,1.2,-.212),.034,.03,[['pony2',.3],['pony3',.7]],hair),q(V(0,1.1,-.2),.004,.004,[['pony3',1]],hair)],7,{col:hc});
    // スカート
    const sw=(k)=>t=>{const f=((t/(Math.PI*2))*SK%SK+SK)%SK,i=Math.floor(f),m=f-i;const a=[['sk'+i,(1-m)*k],['sk'+(i+1)%SK,m*k]];if(k<1)a.push(['pelvis',1-k]);return a;};
    const SN=20,ring=(y,a,d,k,amp)=>({c:V(0,y,0),a,b:d,w:sw(k),col:main,f:(p,t)=>{const j=Math.round(t/(Math.PI*2)*SN);const e=j%2?amp:-amp;p.x*=1+e;p.z*=1+e;if(k===1&&amp>.05)p.y-=e*.12+.018*Math.cos(t);}});
    b.loft([ring(.852,.106,.083,.15,0),ring(.8,.135,.112,.9,.02),ring(.735,.165,.142,1,.04),ring(.67,.192,.17,1,.07)],SN,{openA:1,openB:1,col:(i,t,j)=>i===0?mix(main,sub,j%2?.0:.12):i===1?mix(main,sub,j%2?.3:.42):mix(sub,acc,j%2?.1:.35)});
    for(let j=0;j<12;j++){const t=j/12*Math.PI*2;b.box(V(Math.sin(t)*.108,.853,Math.cos(t)*.086),.008,.008,.008,'pelvis',acc);}
  }else{
    const sp=(x,y,z,tx,ty,tz,w=.036,d=.026)=>b.spike(V(x,y,z),V(tx,ty,tz),w,d,'head',(x*100|0)%2?hair:hair2,5,.5,V(0,.008,.008));
    sp(-.06,1.475,.09,-.105,1.378,.112);sp(-.01,1.485,.1,-.05,1.375,.137);sp(.04,1.485,.1,.018,1.382,.142);sp(.085,1.47,.075,.083,1.385,.118,.034);
    sp(.05,1.5,.03,.1,1.555,.07,.04,.035);sp(-.03,1.5,.04,.02,1.575,.08,.045,.035);sp(-.08,1.48,0,-.11,1.555,.03,.045,.035);sp(.0,1.51,-.04,-.03,1.572,-.05,.05,.04);sp(.08,1.47,-.05,.15,1.51,-.07,.045,.04);sp(-.09,1.45,-.06,-.16,1.485,-.1,.045,.04);sp(0,1.46,-.1,.02,1.5,-.19,.05,.04);
    for(const x of[-.08,-.03,.03,.08])sp(x,1.3,-.11,x*1.15,1.2,-.115,.034,.024);
    for(const s of[1,-1]){b.spike(V(.125*s,1.42,.06),V(.137*s,1.285,.048),.022,.034,'head',hair,5,.5,V(.008*s,0,.004));b.spike(V(.108*s,1.44,.085),V(.122*s,1.345,.088),.026,.026,'head',hair2,5,.5,V(.01*s,.004,.008));}
    // えり
    for(const s of[1,-1])b.spike(V(.02*s,1.18,.05),V(.085*s,1.13,.085),.026,.008,'chest',acc,4,.5);
    for(let i=0;i<5;i++)b.box(V(.02-.0*i,.9+i*.033,.086+.0015*i),.006,.006,.005,i<2?'spine':'chest',acc);
  }
  return b.geo();
}
const X=V(1,0,0),Y=V(0,1,0);
const q0=new THREE.Quaternion(),v0=V(0,0,0),v1=V(0,0,0),v2=V(0,0,0),e0=new THREE.Euler(),m0=new THREE.Matrix4();
const LIMB=['aLu','aLf','aRu','aRf','lLu','lLs','lRu','lRs'];
const REST={aLu:AD,aLf:AD,aRu:V(-AD.x,AD.y,0),aRf:V(-AD.x,AD.y,0),lLu:V(0,-1,0),lLs:V(0,-1,0),lRu:V(0,-1,0),lRs:V(0,-1,0)};
// ポーズ（体から見た手足の向き）を関節の角度に直す
export function solvePose(p){
  if(p.q)return p.q;const W={},L={};const E=a=>new THREE.Quaternion().setFromEuler(new THREE.Euler(...(a||[0,0,0]),'YXZ'));
  L.pelvis=E(p.hip);W.pelvis=L.pelvis;for(const n of['spine','chest','neck','head']){L[n]=E(p[n]);W[n]=W[PARENT[n]].clone().multiply(L[n]);}
  for(const n of LIMB){const pw=W[PARENT[n]],d=V(...p[n]).normalize().applyQuaternion(pw.clone().invert());L[n]=new THREE.Quaternion().setFromUnitVectors(REST[n],d);W[n]=pw.clone().multiply(L[n]);}
  for(const s of['L','R']){const t='l'+s+'t',sh='l'+s+'s',pw=W[sh],z=V(...p[t]).normalize(),sd=V(...p[sh]).normalize(),k=V(0,0,1).applyQuaternion(pw);
    const up=k.clone().sub(sd);up.addScaledVector(z,-up.dot(z)).normalize();const rl=p.roll?p.roll[s==='L'?0:1]:0;if(rl)up.applyAxisAngle(z,rl);const x=up.clone().cross(z);
    const q=new THREE.Quaternion().setFromRotationMatrix(m0.makeBasis(x,up,z));L[t]=pw.clone().invert().multiply(q);
    L['a'+s+'h']=E([0,0,s==='L'?.25:-.25]);}
  return p.q=L;
}
export class Skater{
  constructor(type,pal,scene){
    this.type=type;this.group=new THREE.Group();this.tilt=new THREE.Group();this.group.add(this.tilt);scene.add(this.group);
    const J=joints(type);this.bones=NAMES.map(n=>{const b=new THREE.Bone();b.name=n;return b;});this.b={};NAMES.forEach((n,i)=>this.b[n]=this.bones[i]);
    for(const n of NAMES){const p=PARENT[n],b=this.b[n];if(p){this.b[p].add(b);b.position.copy(J[n]).sub(J[p]);}else{this.tilt.add(b);b.position.copy(J[n]);}}
    this.group.updateMatrixWorld(true);this.skel=new THREE.Skeleton(this.bones);
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.72,metalness:.02,side:THREE.DoubleSide});
    const geo=buildGeometry(type,pal);const mk=()=>{const m=new THREE.SkinnedMesh(geo,mat);m.bindMode=THREE.DetachedBindMode;m.bind(this.skel,new THREE.Matrix4());m.frustumCulled=false;scene.add(m);return m;};
    this.mesh=mk();this.mesh.castShadow=true;this.mirror=mk();this.mirror.scale.y=-1;
    this.sup=[.5,.5];this.lift=0;this.spinV=0;this.out=new Array(SK).fill(.1);this.blink=2;this.t=0;this.tips=null;this.smile=1;this.squash=0;
  }
  setPalette(p){const g=buildGeometry(this.type,p);this.mesh.geometry.dispose();this.mesh.geometry=g;this.mirror.geometry=g;}
  set visible(v){this.mesh.visible=this.mirror.visible=v;}
  snap(p){this.update(1e-6,p,1e9);}
  update(dt,pose,rate=9){
    this.t+=dt;const q=solvePose(pose),k=1-Math.exp(-rate*dt);
    for(const n in q)this.b[n].quaternion.slerp(q[n],k);
    const s=pose.sup||[.5,.5];this.sup[0]+=(s[0]-this.sup[0])*k;this.sup[1]+=(s[1]-this.sup[1])*k;
    // 足を氷につける
    const pv=this.b.pelvis;pv.position.set(0,0,0);this.group.updateMatrixWorld(true);const inv=m0.copy(this.tilt.matrixWorld).invert();
    let minY=-.1,cx=0,cz=0;['lLt','lRt'].forEach((n,i)=>{const M=this.b[n].matrixWorld;for(const z of[-.06,.12]){v0.set(0,-.13,z).applyMatrix4(M).applyMatrix4(inv);minY=Math.min(minY,v0.y);}
      v0.set(0,-.13,.02).applyMatrix4(M).applyMatrix4(inv);cx+=v0.x*this.sup[i];cz+=v0.z*this.sup[i];});
    pv.position.set(-cx,-minY,-cz);this.tilt.position.y=this.lift;
    // まばたき・口
    this.blink-=dt;if(this.blink<-.13)this.blink=1.8+Math.random()*3;const es=pose.eyes!==undefined?pose.eyes:(this.blink<0?.12:1);this.b.eyeL.scale.y=this.b.eyeR.scale.y=es;
    this.b.mouth.scale.setScalar(.55+.5*this.smile);
    if(this.type==='girl')this.cloth(dt);
    this.group.updateMatrixWorld(true);
  }
  cloth(dt){
    const d=Math.min(dt,.05),sp=Math.min(1,Math.abs(this.spinV)/16),pq=this.b.pelvis.quaternion;
    const th=[this.b.lLu,this.b.lRu].map(b=>V(0,-1,0).applyQuaternion(b.quaternion)),down=V(0,-1,0).applyQuaternion(pq.clone().invert());
    for(let i=0;i<SK;i++){const a=i/SK*Math.PI*2,ax=Math.sin(a),az=Math.cos(a);let o=.04+sp*1.05+.05*Math.sin(this.t*7+i*1.7)*(.4+sp);
      const gr=Math.atan2(down.x*ax+down.z*az,Math.max(.25,-down.y));o=Math.max(o,Math.min(1.1,gr*.6+.04));
      for(const t of th){const h=t.x*ax+t.z*az,l=Math.hypot(t.x,t.z);if(l>.1&&h/l>.45)o=Math.max(o,Math.min(1.9,Math.atan2(h,-t.y)+.02));}
      this.out[i]+=(o-this.out[i])*(dt<1e-5?1:1-Math.exp(-14*d));this.b['sk'+i].quaternion.setFromAxisAngle(v1.set(-az,0,ax),this.out[i]*1);}
    // ポニーテールをゆらす
    this.group.updateMatrixWorld(true);const n1=this.b.pony1.getWorldPosition(V(0,0,0));
    if(!this.tips||dt<1e-5||this.tips[0].distanceTo(n1)>1.2)this.tips=[n1.clone().add(V(0,-.13,0)),n1.clone().add(V(0,-.26,0))],this.vel=[V(0,0,0),V(0,0,0)];
    const back=V(0,0,-1).applyQuaternion(this.b.head.getWorldQuaternion(q0)),hc=this.b.head.getWorldPosition(V(0,0,0)).add(V(0,.12,0));let par=n1;
    this.tips.forEach((t,i)=>{const v=this.vel[i],old=t.clone();v.y-=7*d;v.addScaledVector(back,(i?1:3.2)*d);v.multiplyScalar(Math.exp(-3.5*d));t.addScaledVector(v,d);
      for(let k=0;k<2;k++){v1.copy(t).sub(par);t.copy(par).addScaledVector(v1.normalize(),.13);v2.copy(t).sub(hc);if(v2.length()<.21)t.copy(hc).addScaledVector(v2.normalize(),.21);}
      if(d>1e-4)v.copy(t).sub(old).divideScalar(d).clampLength(0,6);par=t;});
    const aim=(b,from,to,rest)=>{const pw=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();b.quaternion.setFromUnitVectors(rest,v1.copy(to).sub(from).normalize().applyQuaternion(pw));b.updateMatrixWorld(true);};
    aim(this.b.pony1,n1,this.tips[0],V(0,-.8,-.6).normalize());aim(this.b.pony2,this.tips[0],this.tips[1],V(0,-1,-.1).normalize());
  }
  footWorld(i,out){return out.set(0,-.13,.0).applyMatrix4(this.b[i?'lRt':'lLt'].matrixWorld);}
}
