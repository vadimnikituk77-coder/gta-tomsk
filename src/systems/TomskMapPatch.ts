import { WorldScene } from '../scenes/WorldScene';

// BUILD 0.4 Ã¢ÂÂ actual OSM way geometry projected into the isometric game grid.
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
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      s.diamond(x, y, 54, 27, ((x * 7 + y * 11) % 5 === 0) ? 0x59684f : 0x53624d);
    }
  }
  const screen = (coords: number[][]) => coords.map(([x, y]: number[]) => s.iso(x, y));
  const stroke = (coords: number[][], width: number, color: number, alpha = 1) => {
    if (coords.length < 2) return;
    const p = screen(coords);
    g.lineStyle(width, color, alpha);
    g.beginPath();
    p.forEach((v: any, i: number) => i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y));
    g.strokePath();
  };

  // Green spaces and mapped water features.
  for (const f of features) {
    if (f.t !== 'g' && f.t !== 'w') continue;
    const p = screen(f.c);
    const closed = f.c.length > 3 && Math.hypot(f.c[0][0] - f.c[f.c.length - 1][0], f.c[0][1] - f.c[f.c.length - 1][1]) < 0.03;
    if (f.t === 'w') {
      stroke(f.c, f.k === 'river' ? 28 : 10, f.k === 'river' ? 0x426e78 : 0x527f82, 0.96);
    } else if (closed) {
      s.polygon(p, f.k === 'forest' || f.k === 'wood' ? 0x405b40 : f.k === 'pitch' ? 0x66745c : 0x68765b);
    } else {
      stroke(f.c, 8, 0x607352, 0.9);
    }
  }

  // Actual OpenStreetMap road centre-lines with a casing and asphalt surface.
  for (const f of features) {
    if (f.t !== 'r') continue;
    const major = f.r >= 3;
    const secondary = f.r === 2;
    const casing = major ? 43 : secondary ? 32 : 23;
    const asphalt = major ? 34 : secondary ? 25 : 17;
    stroke(f.c, casing, major ? 0x9a9585 : 0x827f72, 1);
    stroke(f.c, asphalt, major ? 0x363c3b : 0x3e4440, 1);
    if (major) {
      const path = screen(f.c);
      g.lineStyle(2, 0xc0ad7b, 0.62);
      for (let j = 1; j < path.length; j++) {
        const a = path[j-1], b = path[j], dx = b.x-a.x, dy = b.y-a.y, len = Math.hypot(dx,dy);
        for (let d = 8; d < len; d += 30) {
          const e = Math.min(d+13,len), t0=d/len, t1=e/len;
          g.lineBetween(a.x+dx*t0,a.y+dy*t0,a.x+dx*t1,a.y+dy*t1);
        }
      }
    }
  }

  // Mapped building footprints rendered as GTA 2-style overhead rooftops.
  const buildings = features.filter((f: any) => f.t === 'b').sort((a: any, b: any) => {
    const centre = (f: any) => f.c.reduce((v: number, p: number[]) => v + p[0] + p[1], 0) / f.c.length;
    return centre(a) - centre(b);
  });
  buildings.forEach((f: any, i: number) => {
    const p = screen(f.c);
    if (p.length < 4) return;
    const area = Math.abs(f.c.reduce((sum: number, v: number[], j: number) => {
      const n = f.c[(j + 1) % f.c.length]; return sum + v[0] * n[1] - n[0] * v[1];
    }, 0)) / 2;
    const levels = Math.max(1, Math.min(5, Number(f.h) || 1));

    const kind = String(f.b || '').toLowerCase();
    const wood = ['house', 'detached', 'semidetached_house', 'hut', 'bungalow'].includes(kind);
    const industrial = ['industrial', 'warehouse', 'commercial'].includes(kind);
    const roof = wood ? [0x744a35, 0x85563a, 0x956646][i % 3] : industrial ? [0x59645f, 0x68716b, 0x77766b][i % 3] : [0x73786e, 0x8c8778, 0x777d78, 0x9b927e, 0x666f69][i % 5];
    const edge = wood ? 0xd0a16e : 0xc3bba4;
    const shadow = p.map((v: any) => ({x:v.x+4,y:v.y+5}));
    s.polygon(shadow, 0x18211d);
    s.polygon(p, roof);
    g.lineStyle(2, 0x252c27, 0.95);
    g.beginPath(); p.forEach((v: any, j: number) => j ? g.lineTo(v.x,v.y) : g.moveTo(v.x,v.y)); g.closePath(); g.strokePath();
    g.lineStyle(1, edge, 0.82);
    g.beginPath(); p.forEach((v: any, j: number) => j ? g.lineTo(v.x,v.y) : g.moveTo(v.x,v.y)); g.closePath(); g.strokePath();
    if (area > 0.11) {
      const cx = p.reduce((v: number, q: any) => v + q.x, 0) / p.length;
      const cy = p.reduce((v: number, q: any) => v + q.y, 0) / p.length;
      const rw = Math.max(5, Math.min(20, Math.sqrt(area) * 13));
      const rh = Math.max(4, Math.min(13, rw * 0.55));
      g.fillStyle(wood ? 0x4b3024 : 0x4b514c, 0.96);
      g.fillRect(cx-rw/2, cy-rh/2, rw, rh);
      g.lineStyle(1, edge, 0.8); g.strokeRect(cx-rw/2, cy-rh/2, rw, rh);
      if (area > 0.55 && !wood) {
        g.fillStyle(0x9b9b89, 0.9); g.fillRect(cx-rw/2+3, cy-rh/2+2, 4, 3);
        g.fillStyle(0x343b37, 0.9); g.fillRect(cx+rw/2-7, cy-rh/2+2, 4, 3);
      }
    }
  });

  // Recognisable Tomsk landmarks, positioned by their real coordinates.
  const label = (x: number, y: number, text: string, size = 10) => {
    const p = s.iso(x, y);
    s.add.text(p.x, p.y, text, { fontFamily: 'Arial', fontSize: `${size}px`, color: '#f4e8c5', fontStyle: 'bold', stroke: '#26332b', strokeThickness: 3, align: 'center' }).setOrigin(0.5).setDepth(5);
  };
  label(7.0, 14.7, 'НОВО-СОБОРНАЯ ПЛОЩАДЬ', 10);
  label(5.6, 17.1, 'ГЛАВНЫЙ КОРПУС ТГУ', 10);
  label(8.3, 4.2, 'ВОСКРЕСЕНСКАЯ ГОРА', 10);
  // Small canopy clusters give the mapped green spaces the dense arcade-city feel.
  const tree = (x: number, y: number, tint: number) => {
    const q = s.iso(x,y);
    g.fillStyle(0x17221c,0.42); g.fillEllipse(q.x+3,q.y+7,27,13);
    g.fillStyle(0x273b2b,1); g.fillCircle(q.x,q.y,13);
    g.fillStyle(tint,1); g.fillCircle(q.x-4,q.y-4,9);
    g.fillStyle(0x71845a,0.85); g.fillCircle(q.x+5,q.y-5,6);
    g.lineStyle(1,0x24352a,0.9); g.strokeCircle(q.x,q.y,13);
  };
  const parkTrees: [number, number][] = [[5.9,13.7],[6.5,13.3],[7.8,13.7],[8.2,14.5],[7.7,15.5],[6.5,15.8],[5.8,15.1],[9.1,14.9],[4.8,16.0],[10.5,13.4]];
  parkTrees.forEach(([x,y],i)=>tree(x,y,[0x456b43,0x527548,0x3f6340][i%3]));
  // Street names are intentionally restrained; the road geometry remains the primary visual.
};

proto.create = function (this: any, ...args: unknown[]) {
  const s = this as any;
  s.osmData = s.cache.json.get('tomsk-osm-map');
  s.gx = 7.0; s.gy = 14.4;
  s.carX = 8.4; s.carY = 13.4;
  s.missionX = 9.0; s.missionY = 5.2;
  s.buildings = [];
  originalCreate.apply(this, args);
};

proto.blocked = function (this: any, x: number, y: number) {
  const features = this.osmData?.features ?? [];
  for (const f of features) {
    if (f.t !== 'b' || f.c.length < 4) continue;
    let inside = false;
    for (let i = 0, j = f.c.length - 1; i < f.c.length; j = i++) {
      const xi = f.c[i][0], yi = f.c[i][1], xj = f.c[j][0], yj = f.c[j][1];
      if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / ((yj - yi) || 0.000001) + xi) inside = !inside;
    }
    if (inside) return true;
  }
  return false;
};
