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
    const pts = screen(coords); g.lineStyle(width, color, alpha); path(pts); g.strokePath();
  };
  const closed = (coords: number[][]) => coords.length > 3 && Math.hypot(coords[0][0]-coords[coords.length-1][0], coords[0][1]-coords[coords.length-1][1]) < 0.035;
  const areaOf = (coords: number[][]) => Math.abs(coords.reduce((sum, p, i) => { const n=coords[(i+1)%coords.length]; return sum+p[0]*n[1]-n[0]*p[1]; },0))/2;

  // GTA 2-inspired ground: one continuous, muted city surface instead of a visible navigation grid.
  g.fillStyle(0x77766b, 1); g.fillRect(-1200, -1200, 3600, 3600);
  const roads = features.filter((f:any)=>f.t==='r');
  const greenFeatures = features.filter((f:any)=>f.t==='g' && closed(f.c));
  greenFeatures.forEach((f:any,i:number)=>{
    const pts=screen(f.c), kind=String(f.k||'');
    const fill=kind==='pitch'?0x567c45:kind==='forest'||kind==='wood'?0x3e633f:0x527348;
    s.polygon(pts,fill);
    g.lineStyle(2,0x263e2b,0.9); path(pts); g.closePath(); g.strokePath();
    // Simple chunky tree crowns, used sparingly so the street plan remains readable.
    if(['forest','wood','park','garden','scrub'].includes(kind)) {
      const xs=f.c.map((q:number[])=>q[0]), ys=f.c.map((q:number[])=>q[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      const count=Math.min(12,Math.max(1,Math.floor(areaOf(f.c)*2.1)));
      for(let k=0;k<count;k++) {
        const x=minX+(((k*37+i*13)%97)/97)*(maxX-minX), y=minY+(((k*61+i*19)%89)/89)*(maxY-minY);
        let inside=false;
        for(let a=0,b=f.c.length-1;a<f.c.length;b=a++) { const p=f.c[a],q=f.c[b]; if(((p[1]>y)!==(q[1]>y))&&x<(q[0]-p[0])*(y-p[1])/((q[1]-p[1])||1e-8)+p[0]) inside=!inside; }
        if(inside) { const p=s.iso(x,y), shade=(k+i)%3; g.fillStyle(0x263d2c,1); g.fillCircle(p.x+2,p.y+5,10); g.fillStyle([0x477046,0x527c48,0x3d673d][shade],1); g.fillCircle(p.x,p.y,10); g.fillStyle(0x75915a,0.8); g.fillCircle(p.x-3,p.y-4,4); }
      }
    }
    if(kind==='pitch') { const p=pts; const minX=Math.min(...p.map((q:any)=>q.x)),maxX=Math.max(...p.map((q:any)=>q.x)),minY=Math.min(...p.map((q:any)=>q.y)),maxY=Math.max(...p.map((q:any)=>q.y)); g.lineStyle(2,0xb7c18d,0.65); g.strokeRect(minX+4,minY+4,maxX-minX-8,maxY-minY-8); }
  });
  for(const f of features) if(f.t==='w') stroke(f.c,f.k==='river'?25:10,0x397181,1);

  // GTA 2-style streets: concrete sidewalks, hard kerbs, dark asphalt and compact junctions.
  for(const f of roads) {
    const rank=Number(f.r)||1, major=rank>=3, secondary=rank===2;
    const sw=major?49:secondary?39:29, kw=major?43:secondary?33:24, aw=major?37:secondary?28:20;
    stroke(f.c,sw,0x77766b,1);       // sidewalk / concrete apron
    stroke(f.c,kw,0x292e2d,1);       // kerb shadow
    stroke(f.c,aw,major?0x4d5151:0x555854,1); // asphalt
    const pts=screen(f.c);
    // Small curb highlights give the roads a crisp, game-map edge.
    g.lineStyle(1.4,0xa6a08b,0.62); path(pts); g.strokePath();
    // Raised junction pads soften intersections where OSM road segments meet.
    const jr=major?22:secondary?17:12;
    for(let k=0;k<pts.length;k++) {
      const p=pts[k];
      g.fillStyle(0x292e2d,1); g.fillCircle(p.x,p.y,jr+2);
      g.fillStyle(major?0x4d5151:0x555854,1); g.fillCircle(p.x,p.y,jr-1);
    }
    if(major) {
      g.lineStyle(2,0xd1bd85,0.72);
      for(let j=1;j<pts.length;j++) { const a=pts[j-1],b=pts[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy); if(len<2) continue;
        for(let d=8;d<len;d+=42) { const e=Math.min(d+13,len); g.lineBetween(a.x+dx*d/len,a.y+dy*d/len,a.x+dx*e/len,a.y+dy*e/len); }
      }
      // Sparse zebra crossings on selected arterial segments.
      if((f.c.length%3)===0) for(let j=1;j<pts.length;j+=2) {
        const a=pts[j-1],b=pts[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy); if(len<48) continue;
        const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,nx=-dy/len,ny=dx/len,tx=dx/len,ty=dy/len;
        g.fillStyle(0x292e2d,0.9); g.fillRect(mx-13,my-13,26,26);
        g.fillStyle(0xd8d2b8,0.9);
        for(let q=-3;q<=3;q++) { const cx=mx+tx*q*4,cy=my+ty*q*4; g.fillPoints([{x:cx+nx*10,y:cy+ny*10},{x:cx-nx*10,y:cy-ny*10},{x:cx-nx*10+tx*2,y:cy-ny*10+ty*2},{x:cx+nx*10+tx*2,y:cy+ny*10+ty*2}],true); }
      }
    }
    // Manholes: a few repeatable urban details, never on every segment.
    if((f.c.length+rank)%4===0 && pts.length>2) { const p=pts[Math.floor(pts.length/2)]; g.fillStyle(0x303535,1); g.fillCircle(p.x,p.y,4); g.lineStyle(1,0x888b80,0.9); g.strokeCircle(p.x,p.y,3); }
  }

  // Buildings become compact arcade blocks: flat colour roofs, one dark outline, one simple roof mark.
  const buildings=features.filter((f:any)=>f.t==='b'&&f.c?.length>=4).sort((a:any,b:any)=>{
    const cy=(f:any)=>f.c.reduce((v:number,q:number[])=>v+q[1],0)/f.c.length; return cy(a)-cy(b);
  });
  const palettes={wood:[0x99583c,0xb16a45,0x80503a],industrial:[0x66716d,0x778078,0x596865],civic:[0x9b927c,0xb0a58b,0x827f72],retail:[0x8c8170,0x9b927e,0x697b78],apartment:[0x777d78,0x8c8d82,0x686f70]};
  buildings.forEach((f:any,i:number)=>{
    const pts=screen(f.c); if(pts.length<4) return;
    const xs=pts.map((p:any)=>p.x),ys=pts.map((p:any)=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const w=maxX-minX,h=maxY-minY,kind=String(f.b||'yes').toLowerCase();
    const group= ['house','detached','semidetached_house','hut','bungalow','residential'].includes(kind)?'wood': ['industrial','warehouse','garages'].includes(kind)?'industrial':['university','school','college','hospital','government','civic','dormitory'].includes(kind)?'civic':['retail','commercial','office','hotel'].includes(kind)?'retail':'apartment';
    const palette=(palettes as any)[group], roof=palette[i%palette.length];
    const shadow=pts.map((p:any)=>({x:p.x+4,y:p.y+6}));
    s.polygon(shadow,0x202723);
    s.polygon(pts,roof);
    g.lineStyle(2.8,0x202723,1); path(pts); g.closePath(); g.strokePath();
    const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
    // Hand-authored overhead sprites sit inside actual OSM footprints, leaving the footprint as a dark rim.
    const name=String(f.n||'').toLowerCase();
    const archetype=name.includes('университет')||name.includes('тгу')?'civic':group==='wood'?'house':group==='industrial'?'industrial':group==='retail'?'shop':group==='civic'?'civic':'apartment';
    if(w>24&&h>18&&w*h>620) {
      const sprite=`tomsk-roof-${archetype}-${i%3}`;
      s.add.image(cx,cy,sprite).setDisplaySize(w*.82,h*.80).setDepth(1.2+cy/100000);
    } else if(w>17&&h>13) {
      g.fillStyle(archetype==='house'?0x5c392a:0x4b5752,1); g.fillRect(cx-3,cy-2,6,4);
    }
    if(archetype==='civic'&&w>70&&h>35) {
      g.fillStyle(0xd7bd83,1); g.fillRect(cx-12,cy-2,24,3);
      g.fillStyle(0x35433d,1); g.fillRect(cx-4,cy-9,8,7);
    }
  });

  // Sparse parked traffic sprites add arcade-city density without burying the real street layout.
  const parkedKeys=['tomsk-car-blue','tomsk-car-cream','tomsk-car-green','tomsk-car-red','tomsk-car-silver'];
  let parked=0;
  for(let ri=0;ri<roads.length && parked<26;ri++) {
    const f=roads[ri]; if(!Array.isArray(f.c)||f.c.length<2||Number(f.r)<2) continue;
    for(let j=1;j<f.c.length && parked<26;j++) {
      if((ri*7+j*3)%5!==0) continue;
      const a=f.c[j-1],b=f.c[j],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy); if(len<1.1) continue;
      const side=parked%2?1:-1,off=.43, x=(a[0]+b[0])*.5+(-dy/len)*off*side, y=(a[1]+b[1])*.5+(dx/len)*off*side;
      const p=s.iso(x,y),angle=Math.atan2(dy,dx);
      s.add.image(p.x,p.y,parkedKeys[parked%parkedKeys.length]).setDisplaySize(34,21).setRotation(angle).setDepth(3+p.y/100000);
      parked++;
    }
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
