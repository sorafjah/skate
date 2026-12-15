// モデル置き場（sorafjah/threejs）用：Three.js r128 のグローバル THREE で動くスケーター
import * as THREE from 'three';
import {Skater,PALETTES} from './skater.js';import {P} from './poses.js';
const ACTS=[['glide','すべる'],['spiral','スパイラル'],['lunge','ランジ'],['eagle','イーグル'],['air','ジャンプ'],['camel','キャメル'],['sit','シット'],['biell','ビールマン'],['ispin','I字スピン'],['end','きめポーズ'],['bow','おじぎ'],['color','いろ']];
const SPIN={air:1,camel:1,sit:1,biell:1,ispin:1};
function figureSkater(opt={}){
  const type=opt.type==='boy'?'boy':'girl',root=new THREE.Group();let pal=opt.palette|0;
  const s=new Skater(type,PALETTES[pal],root);
  for(const m of[s.mesh,s.mirror]){m.bindMode='attached';}s.mesh.castShadow=false;root.remove(s.mirror);s.mesh.material.skinning=true;s.mesh.material.needsUpdate=true;
  s.snap(P.stand);let name=opt.pose||'demo',last=null,demoT=0,di=0;
  const D=['glide','spiral','lunge','air','camel','biell','ispin','eagle','end'];
  const poseOf=n=>n==='glide'?(Math.sin(demoT*2.9)>0?P.glideL:P.glideR):n==='end'?(type==='girl'?P.endGirl:P.endBoy):P[n]||P.stand;
  root.userData={skater:s,poses:P,palettes:PALETTES,actions:ACTS,view:{dist:3.4,target:[0,.85,0],dir:[.35,.18,1]},
    act(k){if(k==='color'){pal=(pal+1)%PALETTES.length;s.setPalette(PALETTES[pal]);return;}name=k;},
    setPose(n){name=n;},demo(){name='demo';},
    update(t){const dt=last===null?1/60:Math.min(1/30,Math.max(0,t-last));last=t;demoT+=dt;let n=name;
      if(name==='demo'){if(demoT>3.2){demoT=0;di=(di+1)%D.length;}n=D[di];}
      const sp=SPIN[n];s.group.rotation.y=sp?s.group.rotation.y+dt*(n==='air'?10:7):s.group.rotation.y*(1-Math.min(1,dt*4));
      s.lift+=((n==='air'?.38:0)-s.lift)*Math.min(1,dt*6);s.spinV=sp?9:0;s.update(dt,poseOf(n),7);}};
  return root;
}
const M=globalThis.Models=globalThis.Models||{};
M.figureSkater=figureSkater;M.figureSkaterGirl=o=>figureSkater({...o,type:'girl'});M.figureSkaterBoy=o=>figureSkater({...o,type:'boy'});
