// リンク・観客・氷の跡・氷しぶき
import * as THREE from 'three';
export const RX=20,RZ=12;
const tex=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);}return t;};
const shape=(a,b,r)=>{const s=new THREE.Shape();s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-Math.PI/2,0);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,Math.PI/2);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5);return s;};
export class Rink{
  constructor(scene){
    this.scene=scene;const A=RX+3,BB=RZ+3,R=9;
    const base=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshBasicMaterial({color:'#8fbfe2',fog:false}));base.rotation.x=-Math.PI/2;base.position.y=-3.2;scene.add(base);
    const it=tex(1024,680,(g,w,h)=>{g.fillStyle='#d6ebf8';g.fillRect(0,0,w,h);const r=g.createRadialGradient(w/2,h/2,40,w/2,h/2,w*.55);r.addColorStop(0,'rgba(232,245,253,.95)');r.addColorStop(1,'rgba(140,190,228,.75)');g.fillStyle=r;g.fillRect(0,0,w,h);
      g.strokeStyle='rgba(255,255,255,.7)';for(let i=0;i<220;i++){g.lineWidth=.5+Math.random();g.beginPath();const x=Math.random()*w,y=Math.random()*h,rr=20+Math.random()*120,a=Math.random()*6.3;g.arc(x,y,rr,a,a+.5+Math.random());g.stroke();}
      g.strokeStyle='rgba(46,130,200,.28)';g.lineWidth=5;g.beginPath();g.arc(w/2,h/2,92,0,7);g.stroke();g.fillStyle='rgba(46,130,200,.16)';for(let k=0;k<6;k++){g.save();g.translate(w/2,h/2);g.rotate(k*Math.PI/3);g.fillRect(-5,-78,10,78);for(const y of[-55,-35])for(const s of[-1,1]){g.save();g.translate(0,y);g.rotate(s*.9);g.fillRect(-4,-24,8,24);g.restore();}g.restore();}});
    const ig=new THREE.ShapeGeometry(shape(A,BB,R),10),p=ig.attributes.position,uv=ig.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(2*A)+.5,p.getY(i)/(2*BB)+.5);
    const ice=new THREE.Mesh(ig,new THREE.MeshStandardMaterial({map:it,roughness:.35,transparent:true,opacity:.8}));ice.rotation.x=-Math.PI/2;ice.receiveShadow=true;ice.renderOrder=1;scene.add(ice);
    // かべ
    const pts=shape(A,BB,R).getSpacedPoints(90),wall=(y0,y1,o,mat)=>{const v=[],n=pts.length;for(let i=0;i<n-1;i++){const a=pts[i],b=pts[i+1],f=1+o/18;const q=[[a.x*f,y0,-a.y*f],[b.x*f,y0,-b.y*f],[b.x*f,y1,-b.y*f],[a.x*f,y1,-a.y*f]];v.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();const m=new THREE.Mesh(g,mat);scene.add(m);return m;};
    const M=(c,o={})=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,...o});
    wall(0,.22,0,M('#f7c948'));wall(.22,.9,0,M('#f4f9ff'));wall(.9,.98,0,M('#e2345a'));
    // 観客席
    const step=new THREE.MeshLambertMaterial({color:'#24406e',side:THREE.DoubleSide}),step2=new THREE.MeshLambertMaterial({color:'#1b3159',side:THREE.DoubleSide});
    const N=6;for(let k=0;k<N;k++){wall(.2+k*.62,.82+k*.62,1.2+k*1.25,k%2?step:step2);
      const v=[],f=1+(1.2+k*1.25)/18,f2=1+(1.2+(k+1)*1.25)/18,y=.82+k*.62;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];const q=[[a.x*f,y,-a.y*f],[b.x*f,y,-b.y*f],[b.x*f2,y,-b.y*f2],[a.x*f2,y,-a.y*f2]];v.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3]);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();scene.add(new THREE.Mesh(g,step));}
    wall(4.3,13,9,M('#14264a',{fog:false}));wall(5.4,5.75,8.8,M('#e2345a'));wall(5.75,5.85,8.8,M('#f7c948'));
    this.crowd=[];const cols=['#e2345a','#f7c948','#3fa7e0','#f4f9ff','#49b98a','#f08a3c','#8fa4c8'],sk=['#ffd3b4','#eab58f','#c98c62'],dm=new THREE.Object3D(),cc=new THREE.Color();
    for(let g=0;g<3;g++){const L=[];for(let k=0;k<N-1;k++){const sp=shape(A,BB,R).getSpacedPoints(150+k*7);sp.forEach((q,i)=>{if((i*7+k*5+(i>>2))%3!==g||Math.random()<.14)return;const f=1+(1.75+k*1.25)/18;L.push([q.x*f,.82+k*.62,-q.y*f]);});}
      const grp=new THREE.Group(),bm=new THREE.InstancedMesh(new THREE.CylinderGeometry(.16,.25,.55,6),new THREE.MeshLambertMaterial({flatShading:true}),L.length),hm=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.17,1),new THREE.MeshLambertMaterial({flatShading:true}),L.length),hh=new THREE.InstancedMesh(new THREE.SphereGeometry(.185,7,4,0,6.3,0,1.5),new THREE.MeshLambertMaterial({flatShading:true}),L.length);
      L.forEach((p,i)=>{dm.rotation.set(0,0,0);dm.position.set(p[0],p[1]+.28,p[2]);dm.updateMatrix();bm.setMatrixAt(i,dm.matrix);bm.setColorAt(i,cc.set(cols[Math.random()*cols.length|0]));dm.position.y+=.42;dm.updateMatrix();hm.setMatrixAt(i,dm.matrix);hm.setColorAt(i,cc.set(sk[Math.random()*3|0]));dm.rotation.x=-.35*Math.sign(-p[2]);dm.updateMatrix();hh.setMatrixAt(i,dm.matrix);hh.setColorAt(i,cc.set(['#2a1d1c','#4a2f22','#1b1b26','#7a5030'][Math.random()*4|0]));});
      grp.add(bm,hm,hh);scene.add(grp);this.crowd.push(grp);}
    // 光のすじ
    this.pool=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(128,128,g=>{const r=g.createRadialGradient(64,64,8,64,64,63);r.addColorStop(0,'rgba(255,250,228,.5)');r.addColorStop(.7,'rgba(255,250,228,.28)');r.addColorStop(1,'rgba(255,250,228,0)');g.fillStyle=r;g.fillRect(0,0,128,128);})}));this.pool.rotation.x=-Math.PI/2;this.pool.position.y=.004;this.pool.renderOrder=2;scene.add(this.pool);
    // 氷の跡
    this.TN=1400;this.ti=0;const tg=new THREE.BufferGeometry();this.tp=new Float32Array(this.TN*18);tg.setAttribute('position',new THREE.BufferAttribute(this.tp,3));this.trail=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({color:'#5f9fcd',transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}));this.trail.frustumCulled=false;this.trail.renderOrder=2;scene.add(this.trail);this.last=[null,null];
    // 氷しぶき・キラキラ
    this.PN=260;this.pp=new Float32Array(this.PN*3).fill(-50);this.pc=new Float32Array(this.PN*3);this.pv=[];for(let i=0;i<this.PN;i++)this.pv.push({v:new THREE.Vector3(),l:0,g:4});this.pi=0;
    const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(this.pp,3));pg.setAttribute('color',new THREE.BufferAttribute(this.pc,3));
    this.pts=new THREE.Points(pg,new THREE.PointsMaterial({size:.13,vertexColors:true,transparent:true,depthWrite:false,map:tex(32,32,(g)=>{g.fillStyle='#fff';g.beginPath();g.moveTo(16,0);g.lineTo(20,12);g.lineTo(32,16);g.lineTo(20,20);g.lineTo(16,32);g.lineTo(12,20);g.lineTo(0,16);g.lineTo(12,12);g.fill();})}));this.pts.frustumCulled=false;this.pts.renderOrder=6;scene.add(this.pts);
    // 着氷の ふわっとした光
    this.hm=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,map:tex(128,128,g=>{const r=g.createRadialGradient(64,64,2,64,64,63);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,226,140,.75)');r.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=r;g.fillRect(0,0,128,128);})}));this.hm.rotation.x=-Math.PI/2;this.hm.position.y=.012;this.hm.renderOrder=3;scene.add(this.hm);
    this.t=0;this.hype=0;
  }
  halo(p,u){this.hm.position.x=p.x;this.hm.position.z=p.z;this.hm.scale.setScalar(.8+u*1.9);this.hm.material.opacity=u*u*.9;}
  clear(){this.tp.fill(0);this.trail.geometry.attributes.position.needsUpdate=true;this.last=[null,null];}
  cut(i,p,on){if(!on){this.last[i]=null;return;}const l=this.last[i];if(!l){this.last[i]=p.clone();return;}const dx=p.x-l.x,dz=p.z-l.z,d=Math.hypot(dx,dz);if(d<.09)return;if(d<1.2){const w=.011,nx=-dz/d*w,nz=dx/d*w,y=.008,o=this.ti*18,t=this.tp;
      t.set([l.x-nx,y,l.z-nz,l.x+nx,y,l.z+nz,p.x+nx,y,p.z+nz,l.x-nx,y,l.z-nz,p.x+nx,y,p.z+nz,p.x-nx,y,p.z-nz],o);this.ti=(this.ti+1)%this.TN;this.trail.geometry.attributes.position.needsUpdate=true;}l.copy(p);}
  spray(p,n,o={}){const c=new THREE.Color();for(let k=0;k<n;k++){const i=this.pi=(this.pi+1)%this.PN,q=this.pv[i],a=Math.random()*6.3,s=(o.s||2)*(.4+Math.random()*.6);q.v.set(Math.cos(a)*s+(o.vx||0),(o.up||1.6)*(.4+Math.random()),Math.sin(a)*s+(o.vz||0));q.l=o.l||.7;q.g=o.g===undefined?5:o.g;this.pp.set([p.x,p.y+.05,p.z],i*3);c.set(o.cols?o.cols[k%o.cols.length]:k%2?'#ffffff':'#8cd0ff');this.pc.set([c.r,c.g,c.b],i*3);}this.pts.geometry.attributes.color.needsUpdate=true;}
  update(dt,focus){this.t+=dt;this.hype=Math.max(0,this.hype-dt*.5);this.crowd.forEach((g,i)=>g.position.y=Math.abs(Math.sin(this.t*(3+this.hype*5)+i*2.1))*(.03+this.hype*.2));
    this.pool.position.x=focus.x;this.pool.position.z=focus.z;
    for(let i=0;i<this.PN;i++){const q=this.pv[i];if(q.l<=0)continue;q.l-=dt;q.v.y-=q.g*dt;const o=i*3;if(q.l<=0){this.pp[o+1]=-50;continue;}this.pp[o]+=q.v.x*dt;this.pp[o+1]=Math.max(.02,this.pp[o+1]+q.v.y*dt);this.pp[o+2]+=q.v.z*dt;}this.pts.geometry.attributes.position.needsUpdate=true;
}
}
