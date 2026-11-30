import { WorldScene } from '../scenes/WorldScene';

// BUILD 0.8 Ã¢ÂÂ Tomsk rendered as a dense, colourful GTA 2-style overhead game world.
const proto = WorldScene.prototype as any;
const originalCreate = proto.create;
const originalPreload = proto.preload;

proto.preload = function (this: any) {
  if (originalPreload) originalPreload.call(this);
  this.load.json('tomsk-osm-map', '/gta-tomsk/tomsk-map.json');
};

proto.drawTown = function (this: any) {
  const s = this;
  const g = s.world;
  const features = s.osmData?.features ?? [];
  g.clear();
  const screen = (coords: number[][]) => coords.map(([x, y]: number[]) => s.iso(x, y));
  const path = (pts: any[]) => {
    if (!pts.length) return;
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
  };
  const stroke = (coords: number[][], width: number, color: number, alpha = 1) => {
    if (coords.length < 2) return;
    const p = screen(coords); g.lineStyle(width, color, alpha); path(p); g.strokePath();
  };
  const closed = (coords: number[][]) => coords.length > 3 && Math.hypot(coords[0][0]-coords[coords.length-1][0], coords[0][1]-coords[coords.length-1][1]) < 0.035;
  const areaOf = (coords: number[][]) => Math.abs(coords.reduce((sum, p, i) => { const n=coords[(i+1)%coords.length]; return sum+p[0]*n[1]-n[0]*p[1]; },0))/2;
  const contains = (poly: number[][], x: number, y: number) => {
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++) { const a=poly[i],b=poly[j]; if(((a[1]>y)!==(b[1]>y)) && x<(b[0]-a[0])*(y-a[1])/((b[1]-a[1])||1e-8)+a[0]) inside=!inside; }
    return inside;
  };
  const tree = (x: number, y: number, variant: number) => {
    const p=s.iso(x,y), palette=[0x3e633f,0x4a7042,0x577949,0x496b43], c=palette[variant%palette.length];
    g.fillStyle(0x1d2b22,0.5); g.fillEllipse(p.x+3,p.y+8,31,15);
    g.fillStyle(0x352f25,1); g.fillRect(p.x-2,p.y-2,5,12);
    g.fillStyle(0x263e2d,1); g.fillCircle(p.x,p.y-4,14);
    g.fillStyle(c,1); g.fillCircle(p.x-4,p.y-9,11); g.fillCircle(p.x+6,p.y-6,9);
    g.fillStyle(0x82915a,0.85); g.fillCircle(p.x-5,p.y-13,5);
    g.lineStyle(1.5,0x243b2b,0.95); g.strokeCircle(p.x,p.y-4,14);
  };

  // Urban ground: worn concrete and muted asphalt-coloured courtyards, not a navigation-map green field.
  for(let y=0;y<21;y++) for(let x=0;x<21;x++) {
    const p=s.iso(x,y); const v=(x*17+y*31)%7;
    g.fillStyle(v===0?0x77766a:v<3?0x706f63:0x686b60,1); g.fillRect(p.x-32,p.y-32,64,64);
    g.lineStyle(1,0x5d6158,0.18); g.strokeRect(p.x-32,p.y-32,64,64);
    if(v===2||v===5) { g.fillStyle(0x8b8776,0.25); g.fillRect(p.x-23,p.y-19,13,2); g.fillRect(p.x+9,p.y+15,8,2); }
  }

  // Parks, lawns, sports grounds and water from the real OSM footprint data.
  const greenFeatures=features.filter((f:any)=>f.t==='g'&&closed(f.c));
  greenFeatures.forEach((f:any,i:number)=>{
    const p=screen(f.c), kind=String(f.k||'');
    const fill=kind==='pitch'?0x567b4b:kind==='forest'||kind==='wood'?0x3d5c3c:kind==='park'||kind==='garden'?0x58764c:0x65734f;
    s.polygon(p,fill);
    g.lineStyle(2,0x344c36,0.85); path(p); g.strokePath();
    // Trees are placed inside the mapped green polygon, creating a readable arcade canopy texture.
    if(['forest','wood','park','garden','scrub'].includes(kind)) {
      const xs=f.c.map((q:number[])=>q[0]),ys=f.c.map((q:number[])=>q[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      const count=Math.min(24,Math.max(2,Math.floor(areaOf(f.c)*5)));
      for(let k=0;k<count;k++) {
        const rx=minX+(((k*37+i*13)%97)/97)*(maxX-minX), ry=minY+(((k*61+i*19)%89)/89)*(maxY-minY);
        if(contains(f.c,rx,ry)) tree(rx,ry,(i+k)%4);
      }
    }
    if(kind==='pitch') {
      const cx=p.reduce((a:any,q:any)=>({x:a.x+q.x/p.length,y:a.y+q.y/p.length}),{x:0,y:0});
      const minX=Math.min(...p.map((q:any)=>q.x)),maxX=Math.max(...p.map((q:any)=>q.x)),minY=Math.min(...p.map((q:any)=>q.y)),maxY=Math.max(...p.map((q:any)=>q.y));
      g.lineStyle(2,0xb7c18d,0.7); g.strokeRect(minX+4,minY+4,maxX-minX-8,maxY-minY-8); g.lineBetween(cx.x,minY+4,cx.x,maxY-4); g.strokeCircle(cx.x,cx.y,Math.min(maxX-minX,maxY-minY)*0.12);
    }
  });
  for(const f of features) if(f.t==='w') {
    const p=screen(f.c); stroke(f.c,f.k==='river'?34:13,0x2d5967,1); stroke(f.c,f.k==='river'?25:7,0x5795a0,1); stroke(f.c,2,0x9ac4b9,0.65);
  }

  // Streets have raised kerbs, concrete sidewalks, dark asphalt and broken centre lines.
  const roads=features.filter((f:any)=>f.t==='r');
  for(const f of roads) {
    const rank=Number(f.r)||1, major=rank>=3, secondary=rank===2;
    const p=screen(f.c); if(p.length<2) continue;
    stroke(f.c,major?54:secondary?42:30,0x55574f,0.9); // outer street edge
    stroke(f.c,major?48:secondary?36:25,0xb0a58e,1); // sidewalk band
    stroke(f.c,major?39:secondary?29:19,0x343b3c,1); // kerb / road casing
    stroke(f.c,major?34:secondary?25:16,major?0x454b4b:0x4b5050,1); // asphalt
    if(major) {
      g.lineStyle(2,0xd1bb7c,0.78);
      for(let j=1;j<p.length;j++) {
        const a=p[j-1],b=p[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy); if(len<2) continue;
        for(let d=5;d<len;d+=34) { const e=Math.min(d+15,len); g.lineBetween(a.x+dx*d/len,a.y+dy*d/len,a.x+dx*e/len,a.y+dy*e/len); }
      }
    }
    // Short curb cuts and painted stop bars at road ends make intersections feel hand-authored.
    if(secondary&&p.length>5) { const a=p[Math.floor(p.length/2)]; g.lineStyle(2,0xe2d2a4,0.42); g.lineBetween(a.x-7,a.y-7,a.x+7,a.y+7); }
  }

  // Buildings: strong dark outlines, cast shadows, visible south walls and individual roof silhouettes.
  const buildings=features.filter((f:any)=>f.t==='b'&&f.c?.length>=4).sort((a:any,b:any)=>{
    const cy=(f:any)=>f.c.reduce((v:number,q:number[])=>v+q[1],0)/f.c.length; return cy(a)-cy(b);
  });
  buildings.forEach((f:any,i:number)=>{
    const pts=screen(f.c); if(pts.length<4) return;
    const xs=pts.map((p:any)=>p.x),ys=pts.map((p:any)=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const w=maxX-minX,h=maxY-minY,area=areaOf(f.c),kind=String(f.b||'yes').toLowerCase();
    const wood=['house','detached','semidetached_house','hut','bungalow','residential'].includes(kind);
    const industrial=['industrial','warehouse','garages'].includes(kind);
    const civic=['university','school','college','hospital','government','civic','dormitory'].includes(kind);
    const retail=['retail','commercial','office','hotel'].includes(kind);
    const roof=wood?[0x8b5037,0xa45e3b,0x744631][i%3]:industrial?[0x5d6865,0x73786d,0x626e72][i%3]:civic?[0x8e8875,0xa49a80,0x777e78][i%3]:retail?[0x777b70,0x9a8b70,0x687a79][i%3]:[0x777c78,0x8c8d82,0x686f70,0x9b927e][i%4];
    const side=wood?0x4d3025:industrial?0x394543:0x454a48;
    // Drop shadow, offset down-right like the chunky overhead buildings in GTA 2.
    s.polygon(pts.map((p:any)=>({x:p.x+6,y:p.y+9})),0x1b241f);
    // South-facing wall strips create volume without tilting the camera.
    for(let j=0;j<pts.length;j++) {
      const a=pts[j],b=pts[(j+1)%pts.length],midY=(a.y+b.y)/2,centreY=(minY+maxY)/2;
      if(midY>centreY+1) s.polygon([a,b,{x:b.x+2,y:b.y+Math.min(11,5+h*0.08)},{x:a.x+2,y:a.y+Math.min(11,5+h*0.08)}],side);
    }
    s.polygon(pts,roof);
    g.lineStyle(2.4,0x202824,1); path(pts); g.closePath(); g.strokePath();
    // Roof inset and parapet highlight.
    const cx=(minX+maxX)/2,cy=(minY+maxY)/2,ix=Math.max(2,w*.11),iy=Math.max(2,h*.11);
    g.lineStyle(1.4,wood?0xd39a68:0xc2bca7,0.9); g.strokeRect(minX+ix,minY+iy,Math.max(2,w-ix*2),Math.max(2,h-iy*2));
    if(w>19&&h>15) {
      if(wood) {
        // Wooden Tomsk roof: a long ridge, chimney and warm roof seams.
        g.lineStyle(3,0x512e24,0.95); g.lineBetween(minX+w*.18,cy,maxX-w*.18,cy);
        g.lineStyle(1,0xc58b5d,0.85); g.lineBetween(minX+w*.18,cy-3,maxX-w*.18,cy-3);
        g.fillStyle(0x44332b,1); g.fillRect(cx-3,minY+h*.2,7,8); g.fillStyle(0xb77b50,1); g.fillRect(cx-2,minY+h*.2,5,3);
      } else if(industrial) {
        // Long industrial roofs with skylights and loading-bay rhythm.
        g.fillStyle(0x343e3e,0.95); g.fillRect(minX+w*.16,cy-h*.13,w*.68,Math.max(4,h*.26));
        for(let k=0;k<Math.min(5,Math.floor(w/18));k++) { const x=minX+w*(.22+k*.13); g.fillStyle(0x9ab0a9,0.9); g.fillRect(x,cy-h*.1,5,Math.max(3,h*.2)); }
      } else {
        // Apartment / civic rooftops: stairwell block, ventilation units and service housings.
        const rw=Math.min(w*.32,18),rh=Math.min(h*.34,14);
        g.fillStyle(0x4b5553,1); g.fillRect(cx-rw/2,cy-rh/2,rw,rh);
        g.lineStyle(1,0xb8b6a4,0.9); g.strokeRect(cx-rw/2,cy-rh/2,rw,rh);
        if(w>30&&h>24) for(let k=0;k<3;k++) { const vx=minX+w*(.2+k*.28); g.fillStyle(0x535e5a,1); g.fillRect(vx,minY+h*.18,6,5); g.fillStyle(0xb0b8a8,0.9); g.fillRect(vx+1,minY+h*.18+1,4,2); }
      }
    }
    // Roof edge vents and rooftop windows are small, high-contrast shapes, not generic polygon outlines.
    if(w>28&&h>20&&area>0.18) {
      for(let k=0;k<Math.min(4,Math.floor(w/20));k++) { const vx=minX+w*(.18+k*.2); g.fillStyle(0x3b4442,0.95); g.fillRect(vx,minY+h*.76,5,3); g.fillStyle(0xb9b8a4,0.85); g.fillRect(vx+1,minY+h*.76,3,1); }
    }
    // Timber roofs get a dedicated hand-painted shingle sprite with a carved gable motif.
    if(wood && w>14 && h>10) {
      s.add.image(cx,cy,`tomsk-house-roof-${i%3}`).setDisplaySize(Math.max(18,Math.min(w*.94,100)),Math.max(14,Math.min(h*.94,70))).setDepth(2.2);
    }
    // Shopfront signs add the noisy, lived-in commercial blocks of the GTA 2 city.
    if(retail && w>42 && h>18 && i%4===0) {
      const signY=maxY-5;
      s.add.image(cx,signY,'tomsk-shop-sign').setDisplaySize(Math.min(78,w*.9),14).setDepth(3.1);
      const words=['\u041f\u0420\u041e\u0414\u0423\u041a\u0422\u042b','\u0410\u041f\u0422\u0415\u041a\u0410','\u041c\u0410\u0413\u0410\u0417\u0418\u041d','\u041a\u0410\u0424\u0415'];
      s.add.text(cx,signY,words[(i/4|0)%words.length],{fontFamily:'Arial',fontSize:'7px',color:'#f1dfb8',fontStyle:'bold'}).setOrigin(.5).setDepth(3.2);
    }
  });

  // Hand-authored street dressing: compact, high-contrast overhead props that give each block an arcade-city identity.
  const rotated = (cx:number,cy:number,angle:number,shape:number[][]) => shape.map(([x,y])=>({x:cx+x*Math.cos(angle)-y*Math.sin(angle),y:cy+x*Math.sin(angle)+y*Math.cos(angle)}));
  const propPoly = (cx:number,cy:number,a:number,shape:number[][],color:number,outline=0x202923) => {
    const pts=rotated(cx,cy,a,shape); s.polygon(pts,color); g.lineStyle(1.4,outline,1); path(pts); g.closePath(); g.strokePath();
  };
  const lamp = (x:number,y:number) => {
    const p=s.iso(x,y); g.fillStyle(0x17201c,0.42); g.fillEllipse(p.x+3,p.y+5,12,7);
    g.fillStyle(0x343b37,1); g.fillCircle(p.x,p.y,3.8); g.fillStyle(0xb7b19a,1); g.fillCircle(p.x-1,p.y-1,2.1);
    g.lineStyle(1,0x1d2822,1); g.strokeCircle(p.x,p.y,4.2);
    g.fillStyle(0xf0d99a,0.45); g.fillCircle(p.x-1,p.y-1,7);
  };
  const bench = (x:number,y:number,a:number) => {
    const p=s.iso(x,y); g.fillStyle(0x1b241f,0.45); g.fillEllipse(p.x+2,p.y+5,23,8);
    propPoly(p.x,p.y,a,[[-11,-4],[11,-4],[11,4],[-11,4]],0x684a32);
    propPoly(p.x,p.y,a,[[-10,-2],[10,-2],[10,1],[-10,1]],0xb28a55,0x4c3829);
    propPoly(p.x,p.y,a,[[-8,4],[-5,4],[-5,8],[-8,8]],0x343b37);
    propPoly(p.x,p.y,a,[[5,4],[8,4],[8,8],[5,8]],0x343b37);
  };
  const dumpster = (x:number,y:number,a:number) => {
    const p=s.iso(x,y); g.fillStyle(0x18211d,0.42); g.fillEllipse(p.x+2,p.y+5,19,8);
    propPoly(p.x,p.y,a,[[-9,-7],[9,-7],[9,7],[-9,7]],0x405e56);
    propPoly(p.x,p.y-1,a,[[-8,-6],[8,-6],[8,5],[-8,5]],0x54776a,0x263c35);
    propPoly(p.x,p.y,a,[[-10,-8],[10,-8],[10,-5],[-10,-5]],0x293d37);
    g.fillStyle(0xc3b88f,0.9); g.fillCircle(p.x+Math.cos(a)*4,p.y+Math.sin(a)*4,1.3);
  };
  const parkedCar = (x:number,y:number,a:number,variant:number) => {
    const p=s.iso(x,y), colors=[0xb74737,0x426b86,0xc0b89d,0x777b72,0xd1a34f,0x4e514f];
    g.fillStyle(0x151d1a,0.55); g.fillEllipse(p.x+3,p.y+7,27,15);
    propPoly(p.x,p.y,a,[[-17,-10],[17,-10],[19,-7],[19,7],[16,10],[-16,10],[-19,7],[-19,-7]],0x171e1d);
    propPoly(p.x,p.y-1,a,[[-17,-8],[17,-8],[18,-5],[18,6],[15,9],[-15,9],[-18,6],[-18,-5]],colors[variant%colors.length],0x202725);
    propPoly(p.x,p.y,a,[[-9,-7],[9,-7],[12,-4],[12,5],[9,7],[-9,7],[-12,5],[-12,-4]],0x263c43,0x1b2728);
    propPoly(p.x,p.y,a,[[-7,-6],[7,-6],[9,-3],[-9,-3]],0x9ab0ad,0x35413d);
    propPoly(p.x,p.y,a,[[-9,3],[9,3],[7,6],[-7,6]],0x708c8c,0x35413d);
    g.fillStyle(0xf1d49a,1); const h1=rotated(p.x,p.y,a,[[-15,-7],[-12,-7]]); g.fillCircle(h1[0].x,h1[0].y,1.5); const h2=rotated(p.x,p.y,a,[[15,-7],[12,-7]]); g.fillCircle(h2[0].x,h2[0].y,1.5);
    g.fillStyle(0xa74336,1); const r1=rotated(p.x,p.y,a,[[-15,7]]); g.fillCircle(r1[0].x,r1[0].y,1.5); const r2=rotated(p.x,p.y,a,[[15,7]]); g.fillCircle(r2[0].x,r2[0].y,1.5);
  };
  const busStop = (x:number,y:number,a:number) => {
    const p=s.iso(x,y); g.fillStyle(0x17201c,0.5); g.fillEllipse(p.x+4,p.y+7,34,13);
    propPoly(p.x,p.y,a,[[-17,-8],[17,-8],[17,8],[-17,8]],0x344c4c,0x202a28);
    propPoly(p.x,p.y,a,[[-14,-6],[14,-6],[14,4],[-14,4]],0x83a6a0,0x2d4845);
    propPoly(p.x,p.y,a,[[-15,5],[15,5],[15,8],[-15,8]],0x7d6040,0x342d25);
    propPoly(p.x,p.y,a,[[-18,-10],[18,-10],[18,-7],[-18,-7]],0x343b37);
    const sign=rotated(p.x,p.y,a,[[13,-13]])[0]; g.fillStyle(0xe4d6ad,1); g.fillCircle(sign.x,sign.y,3); g.fillStyle(0x385b65,1); g.fillCircle(sign.x,sign.y,1.6);
  };
  let propIndex=0;
  for(const f of roads) {
    if(!Array.isArray(f.c)||f.c.length<2) continue;
    for(let j=1;j<f.c.length;j++) {
      const a=f.c[j-1],b=f.c[j],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      if(len<1.4) continue;
      const steps=Math.floor(len/2.5);
      for(let k=1;k<=steps;k++) {
        const t=k/(steps+1),mx=a[0]+dx*t,my=a[1]+dy*t,nx=-dy/len,ny=dx/len;
        const side=(propIndex%2?1:-1),off=0.43+(propIndex%3)*0.07,px=mx+nx*off*side,py=my+ny*off*side;
        const screenA=Math.atan2(dy,dx);
        if(propIndex%19===4) busStop(px,py,screenA);
        else if(propIndex%13===7) bench(px,py,screenA);
        else if(propIndex%11===2) dumpster(px,py,screenA);
        else if(propIndex%7===0) parkedCar(px,py,screenA,propIndex);
        else if(propIndex%3===0) lamp(px,py);
        propIndex++;
      }
    }
  }

  // A few unmistakable local landmarks, placed against their real street geometry.
  const label=(x:number,y:number,text:string,size=10)=>{ const p=s.iso(x,y); s.add.text(p.x,p.y,text,{fontFamily:'Arial',fontSize:`${size}px`,color:'#f8e9c2',fontStyle:'bold',stroke:'#18221e',strokeThickness:4,align:'center'}).setOrigin(.5).setDepth(5); };
  label(7.0,14.7,'ÃÂÃÂÃÂÃÂ-ÃÂ¡ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂ¯ ÃÂÃÂÃÂÃÂ©ÃÂÃÂÃÂ¬',10);
  label(5.6,17.1,'ÃÂÃÂÃÂÃÂÃÂÃÂ«ÃÂ ÃÂÃÂÃÂ ÃÂÃÂ£ÃÂ¡ ÃÂ¢ÃÂÃÂ£',10);
  label(8.3,4.2,'ÃÂÃÂÃÂ¡ÃÂÃÂ ÃÂÃÂ¡ÃÂÃÂÃÂ¡ÃÂÃÂÃÂ¯ ÃÂÃÂÃÂ ÃÂ',10);
  // Major street labels are sparse and follow the real street positions.
  const streetNames=new Set<string>();
  for(const f of roads) if(f.r>=3&&f.n&&['ÃÂ¿ÃÂÃÂ¾ÃÂÃÂ¿ÃÂµÃÂºÃÂ ÃÂÃÂµÃÂ½ÃÂ¸ÃÂ½ÃÂ°','ÃÂ¿ÃÂÃÂ¾ÃÂÃÂ¿ÃÂµÃÂºÃÂ ÃÂ¤ÃÂÃÂÃÂ½ÃÂ·ÃÂµ','ÃÂ¡ÃÂ¸ÃÂ±ÃÂ¸ÃÂÃÂÃÂºÃÂ°ÃÂ ÃÂÃÂ»ÃÂ¸ÃÂÃÂ°','ÃÂÃÂ¾ÃÂÃÂºÃÂ¾ÃÂ²ÃÂÃÂºÃÂ¸ÃÂ¹ ÃÂÃÂÃÂ°ÃÂºÃÂ','ÃÂÃÂ»ÃÂ¸ÃÂÃÂ° ÃÂÃÂ¸ÃÂÃÂ¾ÃÂ²ÃÂ°'].includes(f.n)&&!streetNames.has(f.n)) {
    streetNames.add(f.n); const q=f.c[Math.floor(f.c.length/2)]; label(q[0],q[1],f.n.toUpperCase(),7);
  }
};

proto.create = function (this: any, ...args: unknown[]) {
  const s=this as any;
  s.osmData=s.cache.json.get('tomsk-osm-map');
  s.gx=7.0; s.gy=14.4; s.carX=8.4; s.carY=13.4; s.missionX=9.0; s.missionY=5.2;
  s.buildings=[];
  originalCreate.apply(this,args);
};

proto.blocked = function (this:any,x:number,y:number) {
  const features=this.osmData?.features??[];
  for(const f of features) {
    if(f.t!=='b'||f.c.length<4) continue;
    let inside=false;
    for(let i=0,j=f.c.length-1;i<f.c.length;j=i++) {
      const xi=f.c[i][0],yi=f.c[i][1],xj=f.c[j][0],yj=f.c[j][1];
      if(((yi>y)!==(yj>y))&&x<(xj-xi)*(y-yi)/((yj-yi)||1e-8)+xi) inside=!inside;
    }
    if(inside) return true;
  }
  return false;
};
