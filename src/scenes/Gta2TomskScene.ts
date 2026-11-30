import Phaser from 'phaser';
import { ensureTomskSprites } from '../systems/TomskSprites';
import { MissionSystem, type MissionCompletion, type MissionContext } from '../systems/MissionSystem';
import { DialogueSystem } from '../systems/DialogueSystem';

type Feature={t:string;c:number[][];r?:number;n?:string;b?:string;h?:string;k?:string};
type MapData={features:Feature[]};
type Dir='up'|'down'|'left'|'right';

/** Standalone top-down arcade runtime using the real central-Tomsk OSM footprint. */
export class Gta2TomskScene extends Phaser.Scene {
  private map!:MapData; private g!:Phaser.GameObjects.Graphics; private marker!:Phaser.GameObjects.Graphics;
  private player!:Phaser.GameObjects.Image; private car!:Phaser.GameObjects.Image;
  private keys:Record<string,Phaser.Input.Keyboard.Key>={}; private held=new Set<Dir>(); private buildings:Feature[]=[];
  private missions=new MissionSystem(); private dialogues!:DialogueSystem; private saveElapsed=0; private px=7.0; private py=14.4; private cx=8.4; private cy=13.4; private inCar=false; private cash=500; private readonly saveKey='gta-tomsk-save-v1';
  private readonly S=64; private readonly world=1408; private resize=()=>this.cameras.main.setZoom(this.zoom());
  constructor(){super('Gta2TomskScene');}
  preload(){this.load.json('tomsk-osm-map', `${import.meta.env.BASE_URL}tomsk-map.json`);}
  create(){
    ensureTomskSprites(this); this.map=this.cache.json.get('tomsk-osm-map') as MapData;
    if(!this.map?.features?.length) throw new Error('Tomsk OSM map did not load');
    this.buildings=this.map.features.filter(f=>f.t==='b'&&f.c?.length>=4);
    this.g=this.add.graphics().setDepth(0); this.drawCity(); this.marker=this.add.graphics().setDepth(3);
    this.player=this.add.image(this.px*this.S,this.py*this.S,'tomsk-ped-blue').setDepth(8).setScale(.82);
    this.car=this.add.image(this.cx*this.S,this.cy*this.S,'tomsk-vaz2109').setDepth(7).setScale(.78);
    this.dialogues=new DialogueSystem(this,()=>{const result=this.missions.interact(this.missionContext());if(result)this.applyMissionCompletion(result);});
    this.loadGame();
    this.cameras.main.setBounds(0,0,this.world,this.world);this.cameras.main.startFollow(this.player,true,.12,.12);this.cameras.main.setZoom(this.zoom());this.cameras.main.setBackgroundColor('#222923');
    if(this.input.keyboard)this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,SHIFT') as Record<string,Phaser.Input.Keyboard.Key>;
    this.bindTouch();window.addEventListener('resize',this.resize);this.events.once('destroy',()=>{window.removeEventListener('resize',this.resize);this.held.clear();this.dialogues?.destroy();});
    document.getElementById('loading')?.classList.add('hidden');this.refreshMission();
    const badge=document.querySelector('.top-right');if(badge)badge.innerHTML='<span class="live-dot"></span> BUILD 1.3 · TOP-DOWN TOMSK';
  }
  private zoom(){return Math.min(window.innerWidth<700?1.05:1.28,window.innerHeight<500?.9:1.28);}
  private pt(p:number[]){return{x:p[0]*this.S,y:p[1]*this.S};}
  private poly(c:number[][],fill:number,edge=0x202723,line=2){if(c.length<3)return;const g=this.g,p=this.pt(c[0]);g.fillStyle(fill,1);g.lineStyle(line,edge,1);g.beginPath();g.moveTo(p.x,p.y);for(let i=1;i<c.length;i++){const q=this.pt(c[i]);g.lineTo(q.x,q.y);}g.closePath();g.fillPath();if(line)g.strokePath();}
  private stroke(c:number[][],w:number,color:number,alpha=1){if(c.length<2)return;const g=this.g,p=this.pt(c[0]);g.lineStyle(w,color,alpha);g.beginPath();g.moveTo(p.x,p.y);for(let i=1;i<c.length;i++){const q=this.pt(c[i]);g.lineTo(q.x,q.y);}g.strokePath();}
  private area(c:number[][]){let a=0;for(let i=0;i<c.length;i++){const p=c[i],q=c[(i+1)%c.length];a+=p[0]*q[1]-q[0]*p[1];}return Math.abs(a/2);}
  private bounds(c:number[][]){return{minX:Math.min(...c.map(p=>p[0])),maxX:Math.max(...c.map(p=>p[0])),minY:Math.min(...c.map(p=>p[1])),maxY:Math.max(...c.map(p=>p[1]))};}
  private inside(x:number,y:number,c:number[][]){let yes=false;for(let i=0,j=c.length-1;i<c.length;j=i++){const a=c[i],b=c[j];if(((a[1]>y)!==(b[1]>y))&&x<(b[0]-a[0])*(y-a[1])/((b[1]-a[1])||1e-9)+a[0])yes=!yes;}return yes;}
  private drawCity(){
    const g=this.g;g.fillStyle(0x65685b,1);g.fillRect(0,0,this.world,this.world);
    for(let i=0;i<600;i++){g.fillStyle(i%3?0x555b50:0x77796a,.24);g.fillRect((i*193)%1400,(i*317)%1400,2+i%3,2);}
    const green=this.map.features.filter(f=>f.t==='g'&&f.c?.length>=4);
    for(const f of green){if(this.area(f.c)<.012)continue;const k=f.k||'';this.poly(f.c,k==='pitch'?0x527b48:['forest','wood'].includes(k)?0x385c3b:0x496c43,0x263e2c,2);}
    for(const f of this.map.features.filter(f=>f.t==='w'&&f.c?.length>=4)){if(this.area(f.c)>.01)this.poly(f.c,0x526e70,0x293f43,2);}
    const roads=this.map.features.filter(f=>f.t==='r'&&f.c?.length>=2).sort((a,b)=>(a.r||1)-(b.r||1));
    for(const f of roads){const rank=f.r||1,w=rank>=4?42:rank===3?32:rank===2?24:17;this.stroke(f.c,w+7,0x292d2b);this.stroke(f.c,w+3,0x9a9886);this.stroke(f.c,w,rank>=3?0x454947:0x4b4e49);}
    for(const f of roads){if((f.r||0)<4)continue;for(let i=1;i<f.c.length;i+=3){const a=f.c[i-1],b=f.c[i],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(Math.hypot(b[0]-a[0],b[1]-a[1])>.3)this.stroke([m,[m[0]+(b[0]-a[0])*.22,m[1]+(b[1]-a[1])*.22]],2,0xb7ad8d,.78);}}
    const pal:Record<string,number[]>={wood:[0x8e573d,0xa46a48,0x78503a],industrial:[0x68716b,0x7b8177,0x59645f],civic:[0xaaa18a,0x928a76,0xb7ad91],retail:[0x9b8c75,0x827b6b,0xb09d7c],apartment:[0x777e79,0x8d8d80,0x69716c]};
    this.buildings.sort((a,b)=>this.yCenter(a.c)-this.yCenter(b.c));
    this.buildings.forEach((f,i)=>{const k=f.b||'residential',group=['house','detached','semidetached_house','hut','bungalow','residential'].includes(k)?'wood':['industrial','warehouse','garages'].includes(k)?'industrial':['university','school','college','hospital','government','civic','dormitory'].includes(k)?'civic':['retail','commercial','office','hotel'].includes(k)?'retail':'apartment';const c=f.c,b=this.bounds(c);this.poly(c.map(p=>[p[0]+.05,p[1]+.07]),0x242923,0x242923,1);this.poly(c,pal[group][i%3],0x252a26,2);const w=b.maxX-b.minX,h=b.maxY-b.minY;if(w>.22&&h>.18){const x=(b.minX+b.maxX)/2*this.S,y=(b.minY+b.maxY)/2*this.S;g.fillStyle(group==='wood'?0x60432f:0x424a45,.72);g.fillRect(x-w*this.S*.22,y-h*this.S*.22,Math.max(4,w*this.S*.44),Math.max(4,h*this.S*.44));if(w>.45&&h>.32){g.fillStyle(0xc3b99a,.7);g.fillRect(x-3,y-3,6,6);}}});
    let t=0;for(const f of green){if(!['park','garden','forest','wood','scrub'].includes(f.k||''))continue;const b=this.bounds(f.c);if(b.maxX-b.minX<.3||b.maxY-b.minY<.3)continue;for(let n=0;n<Math.min(14,Math.floor(this.area(f.c)*10));n++){const x=b.minX+(((t*37+n*19)%97)/97)*(b.maxX-b.minX),y=b.minY+(((t*61+n*29)%89)/89)*(b.maxY-b.minY);if(this.inside(x,y,f.c)){const sx=x*this.S,sy=y*this.S;g.fillStyle(0x243b2b,.55);g.fillEllipse(sx+3,sy+5,18,11);g.fillStyle(t%2?0x426744:0x52784a,1);g.fillCircle(sx,sy,7+n%3);g.fillStyle(0x77905a,.8);g.fillCircle(sx-2,sy-3,3);}}t++;}
    this.label(6.6,6.6,'НОВОСОБОРНАЯ');this.label(10.2,1.8,'ЦЕНТР');
  }
  private yCenter(c:number[][]){return c.reduce((s,p)=>s+p[1],0)/c.length;}
  private label(x:number,y:number,s:string){this.add.text(x*this.S,y*this.S,s,{fontFamily:'Arial',fontSize:'10px',fontStyle:'bold',color:'#f0dfb8',stroke:'#222923',strokeThickness:3,letterSpacing:1}).setOrigin(.5).setDepth(2).setAlpha(.88);}
  private blocked(x:number,y:number){for(const f of this.buildings){const b=this.bounds(f.c);if(x<b.minX-.08||x>b.maxX+.08||y<b.minY-.08||y>b.maxY+.08)continue;if(this.inside(x,y,f.c))return true;}return false;}
  private bindTouch(){document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(btn=>{const d=btn.dataset.dir as Dir;const down=(e:PointerEvent)=>{e.preventDefault();btn.setPointerCapture(e.pointerId);this.held.add(d);},up=(e:PointerEvent)=>{e.preventDefault();this.held.delete(d);};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);});document.getElementById('action')?.addEventListener('pointerdown',e=>{e.preventDefault();this.action();});}
  private mission(title:string,copy:string){const a=document.getElementById('mission-title'),b=document.getElementById('mission-copy');if(a)a.textContent=title;if(b)b.textContent=copy;}
  private missionContext():MissionContext{return{x:this.inCar?this.cx:this.px,y:this.inCar?this.cy:this.py,inCar:this.inCar};}
  private loadGame(){try{const raw=localStorage.getItem(this.saveKey);if(!raw)return;const data=JSON.parse(raw);if(data?.version!==1)return;this.missions.restore(data.missions);for(const k of ['px','py','cx','cy'] as const)if(Number.isFinite(data[k]))this[k]=Math.max(.2,Math.min(21.8,data[k]));if(Number.isFinite(data.cash))this.cash=Math.max(0,Math.floor(data.cash));this.inCar=Boolean(data.inCar);this.player.setPosition(this.px*this.S,this.py*this.S).setVisible(!this.inCar);this.car.setPosition(this.cx*this.S,this.cy*this.S);this.cameras.main.startFollow(this.inCar?this.car:this.player,true,.12,.12);const cash=document.getElementById('cash');if(cash)cash.textContent=String(this.cash);}catch{try{localStorage.removeItem(this.saveKey);}catch{/* Storage is unavailable. */}}}
  private saveGame(){try{localStorage.setItem(this.saveKey,JSON.stringify({version:1,missions:this.missions.snapshot(),px:this.px,py:this.py,cx:this.cx,cy:this.cy,inCar:this.inCar,cash:this.cash}));}catch{/* Storage may be disabled or full. */}}
  private refreshMission(){const m=this.missions.active;if(!m){this.mission('ГОРОД ТВОЙ','Первая история завершена. Скоро появятся новые задания.');return;}const kicker=document.querySelector('.mission-kicker');if(kicker)kicker.textContent=`ГЛАВА ${m.chapter} · ${this.missions.progressLabel}`;this.mission(m.title,m.description);}
  private applyMissionCompletion(result:MissionCompletion){this.cash+=result.mission.reward;const c=document.getElementById('cash');if(c)c.textContent=String(this.cash);this.refreshMission();this.saveGame();if(!result.next)this.mission('ГЛАВА ЗАВЕРШЕНА',`Все задания пройдены. Получено ${result.mission.reward} ₽ за последнее задание.`);else this.mission(`ВЫПОЛНЕНО: ${result.mission.title}`,`+${result.mission.reward} ₽ · Следующее: ${result.next.title}. ${result.next.description}`);}
  private action(){if(!this.inCar&&this.dialogues.handleAction(this.px,this.py,this.missions.active?.id))return;if(!this.inCar&&Math.hypot(this.px-this.cx,this.py-this.cy)<1.1){this.inCar=true;this.player.setVisible(false);this.cameras.main.startFollow(this.car,true,.12,.12);this.mission('ВАЗ-2109','Ты за рулём. Исследуй улицы центра Томска. Нажми E, чтобы выйти.');this.saveGame();const result=this.missions.update(this.missionContext());if(result)this.applyMissionCompletion(result);return;}if(this.inCar){this.inCar=false;this.px=this.cx;this.py=this.cy+.55;this.player.setPosition(this.px*this.S,this.py*this.S).setVisible(true);this.cameras.main.startFollow(this.player,true,.12,.12);this.mission('ПЕШКОМ','Ты вышел из машины.');this.saveGame();return;}const result=this.missions.interact(this.missionContext());if(result){this.applyMissionCompletion(result);return;}const m=this.missions.active;if(m?.kind==='interact')this.mission('ПОКА РАНО',`Подойди ближе к точке «${m.target.label}», чтобы начать разговор.`);}
  update(_t:number,delta:number){const dt=Math.min(delta/1000,.04);let dx=0,dy=0;if(this.down('A','LEFT')||this.held.has('left'))dx--;if(this.down('D','RIGHT')||this.held.has('right'))dx++;if(this.down('W','UP')||this.held.has('up'))dy--;if(this.down('S','DOWN')||this.held.has('down'))dy++;if((this.keys.E&&Phaser.Input.Keyboard.JustDown(this.keys.E))||(this.keys.SPACE&&Phaser.Input.Keyboard.JustDown(this.keys.SPACE)))this.action();if(this.dialogues.isOpen){this.dialogues.update(this.time.now,this.missions.active?.id);this.drawMarker();return;}if(dx||dy){const l=Math.hypot(dx,dy);dx/=l;dy/=l;const speed=this.inCar?4.7:this.down('SHIFT')?3.5:2.45,nx=(this.inCar?this.cx:this.px)+dx*speed*dt,ny=(this.inCar?this.cy:this.py)+dy*speed*dt;if(!this.blocked(nx,ny)&&nx>.2&&ny>.2&&nx<21.8&&ny<21.8){if(this.inCar){this.cx=nx;this.cy=ny;this.car.setPosition(nx*this.S,ny*this.S).setRotation(Math.atan2(dy,dx));}else{this.px=nx;this.py=ny;this.player.setPosition(nx*this.S,ny*this.S).setRotation(dx<0?Math.PI:0);}}this.saveElapsed+=dt;if(this.saveElapsed>=2){this.saveElapsed=0;this.saveGame();}}const completed=this.missions.update(this.missionContext());if(completed)this.applyMissionCompletion(completed);this.dialogues.update(this.time.now,this.missions.active?.id);this.drawMarker();}
  private drawMarker(){this.marker.clear();const m=this.missions.active;if(!m)return;const x=m.target.x*this.S,y=m.target.y*this.S,r=8+Math.sin(this.time.now/180)*3;this.marker.lineStyle(3,0xf2c35d,.9);this.marker.strokeCircle(x,y,r+7);this.marker.fillStyle(0xf2c35d,.22);this.marker.fillCircle(x,y,r+4);this.marker.fillStyle(0xffdf75,1);this.marker.fillCircle(x,y,4);}
  private down(...names:string[]){return names.some(n=>this.keys[n]?.isDown);}
}
