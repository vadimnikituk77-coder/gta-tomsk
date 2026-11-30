import { WorldScene } from '../scenes/WorldScene';

// BUILD 0.4 â actual OSM way geometry projected into the isometric game grid.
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
  }

  // Mapped building footprints, lightly extruded for the GTA 2 isometric look.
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

    const wood = ['house', 'detached', 'semidetached_house', 'residential'].includes(f.b) || /Ð´ÐµÑÐµÐ²|ÑÑÐ°Ð´ÑÐ±/i.test(f.n || '');
    const roof = wood ? (i % 3 === 0 ? 0x704b36 : 0x855b3e) : [0x68716a, 0x8c8778, 0x777d78, 0x9b927e][i % 4];
    const wall = wood ? 0x986947 : 0xa59c85;
    // GTA 2-style overhead rooftops: flat readable footprints, no isometric wall extrusion.
    s.polygon(p, roof);
    g.lineStyle(1.5, wood ? 0xc49a6a : 0xbeb69f, 0.85);
    g.beginPath(); p.forEach((v: any, j: number) => j ? g.lineTo(v.x,v.y) : g.moveTo(v.x,v.y)); g.closePath(); g.strokePath();
    if (area > 0.16) {
      const cx = p.reduce((v: number, q: any) => v + q.x, 0) / p.length;
      const cy = p.reduce((v: number, q: any) => v + q.y, 0) / p.length;
      g.fillStyle(wood ? 0x4d3427 : 0x555b56, 0.9);
      g.fillRect(cx - 8, cy - 6, 16, 12);
      g.lineStyle(1, wood ? 0xd0a16c : 0x9ca49a, 0.8);
      g.strokeRect(cx - 8, cy - 6, 16, 12);
    }
  });

  // Recognisable Tomsk landmarks, positioned by their real coordinates.
  const label = (x: number, y: number, text: string, size = 10) => {
    const p = s.iso(x, y);
    s.add.text(p.x, p.y, text, { fontFamily: 'Arial', fontSize: `${size}px`, color: '#f4e8c5', fontStyle: 'bold', stroke: '#26332b', strokeThickness: 3, align: 'center' }).setOrigin(0.5).setDepth(5);
  };
  label(7.0, 14.7, 'ÐÐÐÐ-Ð¡ÐÐÐÐ ÐÐÐ¯ ÐÐÐÐ©ÐÐÐ¬', 10);
  label(5.6, 17.1, 'ÐÐÐÐÐÐ«Ð ÐÐÐ ÐÐ£Ð¡ Ð¢ÐÐ£', 10);
  label(8.3, 4.2, 'ÐÐÐ¡ÐÐ ÐÐ¡ÐÐÐ¡ÐÐÐ¯ ÐÐÐ Ð', 10);
  const wantedNames = ['Ð¿ÑÐ¾ÑÐ¿ÐµÐºÑ ÐÐµÐ½Ð¸Ð½Ð°', 'Ð¿ÑÐ¾ÑÐ¿ÐµÐºÑ ÐÐ¸ÑÐ¾Ð²Ð°', 'Ð¿ÑÐ¾ÑÐ¿ÐµÐºÑ Ð¤ÑÑÐ½Ð·Ðµ', 'ÑÐ»Ð¸ÑÐ° ÐÐ°Ð³Ð°ÑÐ¸Ð½Ð°', 'Ð¡Ð¸Ð±Ð¸ÑÑÐºÐ°Ñ ÑÐ»Ð¸ÑÐ°', 'ÑÐ»Ð¸ÑÐ° Ð¡Ð¾Ð²ÐµÑÑÐºÐ°Ñ', 'Ð½Ð°Ð±ÐµÑÐµÐ¶Ð½Ð°Ñ ÑÐµÐºÐ¸ Ð£ÑÐ°Ð¹ÐºÐ¸'];
  const seen = new Set<string>();
  for (const name of wantedNames) {
    const f = features.find((v: any) => v.t === 'r' && v.n === name && !seen.has(name));
    if (!f) continue;
    seen.add(name);
    const mid = f.c[Math.floor(f.c.length / 2)];
    label(mid[0], mid[1], name.toUpperCase(), 8);
  }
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
