import Phaser from 'phaser';
import { ensureTomskSprites } from '../systems/TomskSprites';

type Direction = 'up' | 'down' | 'left' | 'right';
type Building = { x: number; y: number; w: number; h: number; name: string; wood?: boolean; color?: number };

export class WorldScene extends Phaser.Scene {
  private world!: Phaser.GameObjects.Graphics;
  private actor!: Phaser.GameObjects.Container;
  private car!: Phaser.GameObjects.Container;
  private marker!: Phaser.GameObjects.Graphics;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private held = new Set<Direction>();
  private gx = 8.2; private gy = 8.4;
  private carX = 10.6; private carY = 7.3;
  private inCar = false; private cash = 500; private missionDone = false; private pulse = 0;
  private readonly originX = 64; private readonly originY = 64;
  private readonly missionX = 5.1; private readonly missionY = 4.5;
  private readonly buildings: Building[] = [
    {x:2,y:2,w:2.3,h:2,name:'ÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂ¡ ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ',wood:true},
    {x:7.5,y:1.4,w:3,h:2.1,name:'ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ 24/7',color:0x7d8c77},
    {x:12.2,y:2.2,w:2.7,h:2.1,name:'ÃÂÃÂÃÂÃÂÃÂÃÂ¢ÃÂÃÂÃÂÃÂ¡ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ¡',color:0x9a8064},
    {x:1.3,y:8.2,w:2.7,h:2.2,name:'ÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂÃÂÃÂ«ÃÂÃÂ ÃÂÃÂ¢ÃÂÃÂÃÂÃÂÃÂÃÂ¡ÃÂÃÂ',wood:true},
    {x:5.3,y:11.5,w:3.2,h:2.1,name:'ÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ¡ÃÂÃÂÃÂÃÂÃÂÃÂ¯ ÃÂÃÂ£ÃÂÃÂ¡ÃÂÃÂÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ',wood:true},
    {x:12.3,y:10.6,w:3.1,h:2.4,name:'ÃÂÃÂ£ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂ¡ÃÂÃÂÃÂÃÂ¢ÃÂÃÂÃÂÃÂ¢',color:0xb3a68a},
    {x:16.4,y:6.2,w:2.4,h:2.1,name:'ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ',color:0x8c9782}
  ];

  constructor(){ super('WorldScene'); }

  create(){
    ensureTomskSprites(this);
    this.world=this.add.graphics();
    this.drawTown(); this.createCar(); this.createPlayer(); this.marker=this.add.graphics().setDepth(7);
    this.cameras.main.setBounds(0,0,1472,1472);
    this.cameras.main.startFollow(this.actor,true,0.08,0.08);
    this.cameras.main.setZoom(window.innerWidth<700?0.82:1.12);
    this.cameras.main.setBackgroundColor('#17231e');
    if(this.input.keyboard) this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,SHIFT') as Record<string,Phaser.Input.Keyboard.Key>;
    else this.keys={};
    this.bindTouchControls();
    this.events.once('destroy',()=>this.held.clear());
    document.getElementById('loading')?.classList.add('hidden');
    this.scale.on('resize',(size:Phaser.Structs.Size)=>this.cameras.main.setZoom(size.width<700?0.82:1.12));
  }

  private iso(x:number,y:number){return{x:this.originX+x*64,y:this.originY+y*64};}
  private polygon(points:{x:number;y:number}[],color:number){
    this.world.fillStyle(color,1); this.world.beginPath();
    points.forEach((p,i)=>i?this.world.lineTo(p.x,p.y):this.world.moveTo(p.x,p.y));
    this.world.closePath(); this.world.fillPath();
  }
  private diamond(x:number,y:number,rx:number,ry:number,fill:number){
    const p=this.iso(x,y); this.world.fillStyle(fill,1); this.world.fillRect(p.x-32,p.y-32,64,64);
  }
  private drawTown(){
    this.world.clear();
    for(let y=0;y<21;y++) for(let x=0;x<21;x++){
      const road=(x>=9&&x<=11)||(y>=9&&y<=11), plaza=x>=5&&x<=8&&y>=5&&y<=8;
      this.diamond(x,y,54,27,road?((x+y)%2?0x343b37:0x39413c):plaza?0x77786a:((x+y)%2?0x53634f:0x5b6b55));
    }
    for(let i=0;i<21;i++){
      this.diamond(8.7,i,12,27,0x858477); this.diamond(11.3,i,12,27,0x858477);
      this.diamond(i,8.7,54,7,0x858477); this.diamond(i,11.3,54,7,0x858477);
      if(i%2===0){this.diamond(10,i+.5,2,8,0xc5b98b);this.diamond(i+.5,10,15,2,0xc5b98b);}
    }
    [[4,4],[5,4],[15,4],[16,4],[4,15],[10,15],[16,15],[18,10],[3,12],[13,5]].forEach(([x,y])=>this.drawTree(x,y));
    [...this.buildings].sort((a,b)=>a.x+a.y-b.x-b.y).forEach(b=>this.drawBuilding(b));
    const f=this.iso(6.5,6.5);
    this.world.fillStyle(0x9eaa9b);this.world.fillEllipse(f.x,f.y,72,34);
    this.world.fillStyle(0x477f83);this.world.fillEllipse(f.x,f.y-5,49,23);
    this.world.fillStyle(0xb9c9b8);this.world.fillCircle(f.x,f.y-12,5);
    this.add.text(f.x,f.y+32,'ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ¡ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ¯',{fontFamily:'Arial',fontSize:'11px',color:'#f4e8c5',fontStyle:'bold',stroke:'#27342b',strokeThickness:3}).setOrigin(.5).setDepth(4);
    const a=this.iso(10,1.3);
    this.add.text(a.x+8,a.y-28,'ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂ¡ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ¢ ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ',{fontFamily:'Arial',fontSize:'12px',color:'#f1d8a4',fontStyle:'bold',stroke:'#26332b',strokeThickness:3}).setOrigin(.5).setDepth(4);
  }
  private drawBuilding(b:Building){
    const p=this.iso(b.x+b.w/2,b.y+b.h/2),rx=b.w*27,ry=b.h*13.5,h=b.wood?58:72;
    const wall=b.wood?0x9b6946:(b.color??0x9a9c8b),roof=b.wood?0x684431:0x56635b;
    this.world.fillStyle(0x202923,.28);this.world.fillEllipse(p.x+17,p.y+23,rx*2.5,ry*1.5);
    this.polygon([{x:p.x-rx,y:p.y},{x:p.x,y:p.y+ry},{x:p.x,y:p.y+ry+h},{x:p.x-rx,y:p.y+h}],wall);
    this.polygon([{x:p.x,y:p.y+ry},{x:p.x+rx,y:p.y},{x:p.x+rx,y:p.y+h},{x:p.x,y:p.y+ry+h}],Phaser.Display.Color.IntegerToColor(wall).darken(20).color);
    this.polygon([{x:p.x-rx,y:p.y},{x:p.x,y:p.y-ry-15},{x:p.x+rx,y:p.y},{x:p.x,y:p.y+ry}],roof);
    for(let i=-1;i<=1;i++){
      const wx=p.x+i*rx*.48;
      this.world.fillStyle(b.wood?0x332a22:0x283b3c);this.world.fillRect(wx-6,p.y+h*.38,12,18);
      this.world.lineStyle(2,b.wood?0xe4c18b:0xc9c5a5,1);this.world.strokeRect(wx-8,p.y+h*.36,16,22);
      if(b.wood){this.world.lineBetween(wx,p.y+h*.36,wx,p.y+h*.65);this.world.lineBetween(wx-8,p.y+h*.5,wx+8,p.y+h*.5);}
    }
    this.world.fillStyle(0x3c3028);this.world.fillRect(p.x-7,p.y+h*.68,15,h*.32);
    if(b.wood){this.world.lineStyle(3,0xe3b878,1);this.world.strokeRect(p.x-rx+7,p.y-2,rx*2-14,8);this.world.lineBetween(p.x-rx+7,p.y+7,p.x+rx-7,p.y+7);}
    this.add.text(p.x,p.y-ry-28,b.name,{fontFamily:'Arial',fontSize:'9px',color:'#f1e7cc',fontStyle:'bold',stroke:'#26332b',strokeThickness:3,align:'center'}).setOrigin(.5).setDepth(2).setAlpha(.88);
  }
  private drawTree(x:number,y:number){
    const p=this.iso(x,y);
    this.world.fillStyle(0x26372b);this.world.fillEllipse(p.x+4,p.y+8,28,12);
    this.world.fillStyle(0x604c35);this.world.fillRect(p.x-3,p.y-15,6,20);
    this.world.fillStyle(0x35513c);this.world.fillCircle(p.x,p.y-25,16);
    this.world.fillStyle(0x54704b);this.world.fillCircle(p.x-7,p.y-32,10);
    this.world.fillStyle(0x71815a,.8);this.world.fillCircle(p.x+7,p.y-34,8);
  }
  private createPlayer(){
    const p=this.iso(this.gx,this.gy);
    const image=this.add.image(0,0,'tomsk-player');
    this.actor=this.add.container(p.x,p.y,[image]).setDepth(10);
  }
  private createCar(){
    const p=this.iso(this.carX,this.carY);
    const image=this.add.image(0,0,'tomsk-vaz2109');
    this.car=this.add.container(p.x,p.y,[image]).setDepth(8);
    this.add.text(p.x,p.y+31,'ВАЗ-2109',{fontFamily:'Arial',fontSize:'9px',color:'#f4dfb6',stroke:'#1b241e',strokeThickness:3}).setOrigin(.5).setDepth(9);
  }
  private bindTouchControls(){
    document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(button=>{
      const dir=button.dataset.dir as Direction;
      const down=(e:PointerEvent)=>{e.preventDefault();button.setPointerCapture(e.pointerId);this.held.add(dir);};
      const up=(e:PointerEvent)=>{e.preventDefault();this.held.delete(dir);};
      button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);
      button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
    });
    document.getElementById('action')?.addEventListener('pointerdown',e=>{e.preventDefault();this.action();});
  }
  private isDown(...names:string[]){return names.some(n=>this.keys[n]?.isDown);}
  private setMission(title:string,copy:string){
    const t=document.getElementById('mission-title'),c=document.getElementById('mission-copy');
    if(t)t.textContent=title;if(c)c.textContent=copy;
  }
  private updateHud(){const cash=document.getElementById('cash');if(cash)cash.textContent=String(this.cash);}
  private action(){
    if(!this.inCar&&Math.hypot(this.gx-this.carX,this.gy-this.carY)<1.35){
      this.inCar=true;this.actor.setVisible(false);this.cameras.main.startFollow(this.car,true,.1,.1);
      this.setMission('ÃÂÃÂÃÂÃÂ ÃÂÃÂ ÃÂÃÂ£ÃÂÃÂÃÂÃÂÃÂÃÂ!','ÃÂÃÂÃÂÃÂ¾ÃÂÃÂµÃÂÃÂ´ÃÂÃÂ ÃÂÃÂ´ÃÂÃÂ¾ ÃÂÃÂ¶ÃÂÃÂÃÂÃÂ»ÃÂÃÂÃÂÃÂ¾ÃÂÃÂ¹ ÃÂÃÂ¼ÃÂÃÂµÃÂÃÂÃÂÃÂºÃÂÃÂ¸. ÃÂÃÂÃÂÃÂ°ÃÂÃÂÃÂÃÂ¸ÃÂÃÂ½ÃÂÃÂ° ÃÂÃÂ±ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂµÃÂÃÂµ ÃÂÃÂ¿ÃÂÃÂµÃÂÃÂÃÂÃÂµÃÂÃÂÃÂÃÂ¾ÃÂÃÂ´ÃÂÃÂ°.');return;
    }
    if(this.inCar){
      this.inCar=false;this.gx=this.carX;this.gy=this.carY+.65;
      const p=this.iso(this.gx,this.gy);this.actor.setPosition(p.x,p.y).setVisible(true);
      this.cameras.main.startFollow(this.actor,true,.08,.08);
      this.setMission('ÃÂÃÂ¡ÃÂÃÂ¸ÃÂÃÂ±ÃÂÃÂ¸ÃÂÃÂÃÂÃÂÃÂÃÂºÃÂÃÂ¸ÃÂÃÂ¹ ÃÂÃÂ¼ÃÂÃÂ°ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ','ÃÂÃÂÃÂÃÂ¾ÃÂÃÂ±ÃÂÃÂµÃÂÃÂÃÂÃÂ¸ÃÂÃÂÃÂÃÂ ÃÂÃÂ´ÃÂÃÂ¾ ÃÂÃÂ¶ÃÂÃÂÃÂÃÂ»ÃÂÃÂÃÂÃÂ¾ÃÂÃÂ¹ ÃÂÃÂ¼ÃÂÃÂµÃÂÃÂÃÂÃÂºÃÂÃÂ¸ ÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ°ÃÂÃÂÃÂÃÂ¾ÃÂÃÂ³ÃÂÃÂ¾ ÃÂÃÂ´ÃÂÃÂµÃÂÃÂÃÂÃÂµÃÂÃÂ²ÃÂÃÂÃÂÃÂ½ÃÂÃÂ½ÃÂÃÂ¾ÃÂÃÂ³ÃÂÃÂ¾ ÃÂÃÂ´ÃÂÃÂ¾ÃÂÃÂ¼ÃÂÃÂ°.');return;
    }
    if(this.missionDone){this.cash+=200;this.updateHud();this.setMission('ÃÂÃÂÃÂÃÂ°ÃÂÃÂ´ÃÂÃÂ°ÃÂÃÂ½ÃÂÃÂ¸ÃÂÃÂµ ÃÂÃÂ²ÃÂÃÂÃÂÃÂ¿ÃÂÃÂ¾ÃÂÃÂ»ÃÂÃÂ½ÃÂÃÂµÃÂÃÂ½ÃÂÃÂ¾','ÃÂÃÂ¢ÃÂÃÂ ÃÂÃÂ½ÃÂÃÂ° ÃÂÃÂÃÂÃÂ°ÃÂÃÂ¹ÃÂÃÂ¾ÃÂÃÂ½ÃÂÃÂµ. ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ»ÃÂÃÂµÃÂÃÂ´ÃÂÃÂÃÂÃÂ¹ ÃÂÃÂ³ÃÂÃÂ¾ÃÂÃÂÃÂÃÂ¾ÃÂÃÂ´ ÃÂÃÂ¸ ÃÂÃÂ½ÃÂÃÂ°ÃÂÃÂ¹ÃÂÃÂ´ÃÂÃÂ¸ ÃÂÃÂ¼ÃÂÃÂ°ÃÂÃÂÃÂÃÂ¸ÃÂÃÂ½ÃÂÃÂ.');}
  }
  private blocked(x:number,y:number){
    return this.buildings.some(b=>x>b.x-.35&&x<b.x+b.w+.35&&y>b.y-.35&&y<b.y+b.h+.35);
  }
  update(_time:number,delta:number){
    const dt=Math.min(delta/16.67,2);
    const up=this.isDown('W','UP')||this.held.has('up'),down=this.isDown('S','DOWN')||this.held.has('down');
    const left=this.isDown('A','LEFT')||this.held.has('left'),right=this.isDown('D','RIGHT')||this.held.has('right');
    const screenX=(right?1:0)-(left?1:0),screenY=(down?1:0)-(up?1:0),sprint=this.isDown('SHIFT');
    const dx=screenX,dy=screenY;
    const velocity=this.inCar?0.095:(sprint?0.052:0.034);
    const nx=this.gx+dx*velocity*dt,ny=this.gy+dy*velocity*dt;
    if(dx||dy){if(!this.blocked(nx,this.gy))this.gx=Phaser.Math.Clamp(nx,.3,20.7);if(!this.blocked(this.gx,ny))this.gy=Phaser.Math.Clamp(ny,.3,20.7);}
    if(this.inCar){this.carX=this.gx;this.carY=this.gy;const p=this.iso(this.carX,this.carY);this.car.setPosition(p.x,p.y);if(dx||dy)this.car.setRotation(Math.atan2(dy,dx));}
    else{const p=this.iso(this.gx,this.gy);this.actor.setPosition(p.x,p.y);if(dx||dy)this.actor.setRotation(Math.atan2(dy,dx)+Math.PI/2);}
    if(this.input.keyboard?.checkDown(this.keys['E'],250)||this.input.keyboard?.checkDown(this.keys['SPACE'],250))this.action();
    this.pulse+=dt*.08;this.marker.clear();
    if(!this.missionDone){
      const m=this.iso(this.missionX,this.missionY),r=18+Math.sin(this.pulse)*5;
      this.marker.lineStyle(3,0xffd66e,.9);this.marker.strokeCircle(m.x,m.y-8,r);
      this.marker.fillStyle(0xffd66e,.18);this.marker.fillCircle(m.x,m.y-8,r+7);
      this.marker.fillStyle(0xffe6a3);this.marker.fillTriangle(m.x,m.y-36,m.x-6,m.y-25,m.x+6,m.y-25);
      if(Math.hypot(this.gx-this.missionX,this.gy-this.missionY)<.8){
        this.missionDone=true;this.cash+=200;this.updateHud();
        this.setMission('ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂ«ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂ¢ÃÂÃÂ','ÃÂÃÂÃÂÃÂ¾ÃÂÃÂ»ÃÂÃÂÃÂÃÂÃÂÃÂµÃÂÃÂ½ÃÂÃÂ¾ ÃÂ¢ÃÂÃÂ½200. ÃÂÃÂ¡ÃÂÃÂ°ÃÂÃÂ´ÃÂÃÂ¸ÃÂÃÂÃÂÃÂ ÃÂÃÂ² ÃÂÃÂºÃÂÃÂÃÂÃÂ°ÃÂÃÂÃÂÃÂ½ÃÂÃÂÃÂÃÂ ÃÂÃÂ´ÃÂÃÂµÃÂÃÂ²ÃÂÃÂÃÂÃÂÃÂÃÂºÃÂÃÂ ÃÂÃÂ¸ ÃÂÃÂ¸ÃÂÃÂÃÂÃÂÃÂÃÂ»ÃÂÃÂµÃÂÃÂ´ÃÂÃÂÃÂÃÂ¹ ÃÂÃÂ³ÃÂÃÂ¾ÃÂÃÂÃÂÃÂ¾ÃÂÃÂ´.');
        this.marker.clear();
      }
    }
  }
}