import { WorldScene } from '../scenes/WorldScene';

// BUILD 0.3: stylised, geographically-informed central Tomsk street layout.
// Street names and landmark placement are based on the real city-centre map.
const proto = WorldScene.prototype as any;
const originalCreate = proto.create;

proto.drawTown = function (this: any) {
  const s = this;
  const g = s.world;
  g.clear();
  // Continuous ground plane, with subtle block variation.
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const green = ((x * 7 + y * 11) % 5 === 0) ? 0x5c6b55 : 0x53634f;
      s.diamond(x, y, 54, 27, green);
    }
  }
  const path = (points: number[][], width: number, color: number, alpha = 1) => {
    g.lineStyle(width, color, alpha);
    g.beginPath();
    points.forEach((v: number[], i: number) => {
      const p = s.iso(v[0], v[1]);
      if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y);
    });
    g.strokePath();
  };
  const road = (points: number[][], major = false) => {
    path(points, major ? 54 : 42, 0x858477, 1);
    path(points, major ? 40 : 30, major ? 0x343b3c : 0x3b4140, 1);
  };

  // Tom River on the western edge and the Ushayka across the northern district.
  path([[0.2,0],[0.8,3],[0.45,7],[1.0,11],[0.55,15],[1.15,21]], 104, 0x38545a, 1);
  path([[0.2,0],[0.8,3],[0.45,7],[1.0,11],[0.55,15],[1.15,21]], 86, 0x47757a, 1);
  path([[0,2.1],[4,1.8],[8,2.2],[12,1.8],[16,2.3],[21,1.9]], 72, 0x38545a, 1);
  path([[0,2.1],[4,1.8],[8,2.2],[12,1.8],[16,2.3],[21,1.9]], 56, 0x47757a, 1);

  // Main avenues and cross streets; the grid is deliberately irregular rather than a square tile map.
  road([[6.7,2.3],[6.9,6],[7.2,10],[7.0,14],[7.5,18.5]], true); // Gagarina / western spine
  road([[10.4,2.2],[10.2,6],[10.5,10],[10.1,14],[10.4,19.5]], true); // Lenin Avenue
  road([[14.0,2.3],[13.7,6],[13.9,10],[13.5,14],[13.8,19]], false); // Sovetskaya side
  road([[2.0,5.2],[6,5.0],[10,5.4],[14,5.1],[19.8,5.4]], false);
  road([[1.7,8.8],[6,8.5],[10,8.9],[14,8.6],[20,9.0]], true);
  road([[2.0,12.4],[6,12.0],[10,12.5],[14,12.1],[19.7,12.6]], false);
  road([[2.1,16.1],[6,15.7],[10,16.2],[14,15.8],[19.5,16.3]], false);
  road([[3.0,19.0],[7,18.6],[11,19.1],[15,18.8],[19.5,19.2]], false);
  // Historic lanes around Voskresenskaya Hill.
  road([[2.0,3.8],[4.2,4.2],[5.3,6.1],[4.6,8.1]], false);
  road([[3.0,9.7],[4.7,10.2],[5.4,12.2],[4.7,14.4]], false);

  // Dashed centre markings on the main avenue and the busiest cross street.
  g.lineStyle(2, 0xd5c69a, 0.85);
  for (let y = 2.8; y < 19; y += 1.15) {
    const a = s.iso(10.3, y), b = s.iso(10.3, y + 0.48);
    g.lineBetween(a.x, a.y, b.x, b.y);
  }
  for (let x = 2.2; x < 19; x += 1.15) {
    const a = s.iso(x, 8.75), b = s.iso(x + 0.48, 8.75);
    g.lineBetween(a.x, a.y, b.x, b.y);
  }

  // Novosobornaya Square and the University Grove.
  const square = s.iso(8.35, 8.75);
  g.fillStyle(0x78816f, 0.95); g.fillEllipse(square.x, square.y, 178, 100);
  g.fillStyle(0x87927a, 1); g.fillEllipse(square.x, square.y, 140, 72);
  g.fillStyle(0x477f83, 1); g.fillEllipse(square.x + 3, square.y - 5, 48, 22);
  g.fillStyle(0xb9c9b8, 1); g.fillCircle(square.x + 3, square.y - 15, 5);
  const grove = s.iso(15.7, 18.0);
  g.fillStyle(0x405d43, 0.95); g.fillEllipse(grove.x, grove.y, 210, 125);
  g.fillStyle(0x54704b, 0.6); g.fillEllipse(grove.x, grove.y, 176, 92);

  // Trees and green courtyards, placed around the actual street blocks.
  [[3,6],[5,7],[8,6],[9,10],[12,7],[15,7],[16,10],[6,14],[8,14],[12,14],[15,16],[17,17],[18,13],[4,17],[2,11],[18,5]].forEach(([x,y]: number[]) => s.drawTree(x,y));

  // Landmark/building footprints, ordered by their map position.
  [...s.buildings].sort((a: any,b: any) => a.x+a.y-b.x-b.y).forEach((b: any) => s.drawBuilding(b));

  const label = (x: number, y: number, text: string, size = 10) => {
    const p = s.iso(x,y);
    s.add.text(p.x, p.y, text, { fontFamily: 'Arial', fontSize: `${size}px`, color: '#f4e8c5', fontStyle: 'bold', stroke: '#26332b', strokeThickness: 3, align: 'center' }).setOrigin(0.5).setDepth(5);
  };
  label(8.35, 8.7, 'НОВО-СОБОРНАЯ ПЛОЩАДЬ', 10);
  label(10.2, 3.2, 'ПРОСПЕКТ ЛЕНИНА', 11);
  label(13.9, 5.7, 'СОВЕТСКАЯ', 9);
  label(4.0, 5.7, 'ВОСКРЕСЕНСКАЯ ГОРА', 9);
  label(15.7, 18.0, 'УНИВЕРСИТЕТСКАЯ РОЩА', 9);
  label(1.7, 14.0, 'НАБЕРЕЖНАЯ ТОМИ', 9);
};

proto.create = function (this: any, ...args: unknown[]) {
  const s = this as any;
  s.gx = 8.2; s.gy = 8.4;
  s.carX = 9.6; s.carY = 7.4;
  s.missionX = 4.7; s.missionY = 13.4;
  s.buildings = [
    {x:3.0,y:2.5,w:2.0,h:1.8,name:'МУЗЕЙ ИСТОРИИ ТОМСКА',color:0xb5aa91},
    {x:3.0,y:10.8,w:2.0,h:2.0,name:'ДЕРЕВЯННЫЙ ТОМСК',wood:true},
    {x:5.0,y:13.6,w:2.5,h:1.8,name:'СТАРАЯ УСАДЬБА',wood:true},
    {x:8.0,y:3.0,w:2.2,h:1.8,name:'ГОРОДСКОЙ САД',color:0x71836b},
    {x:11.2,y:14.8,w:3.0,h:2.0,name:'ГЛАВНЫЙ КОРПУС ТГУ',color:0xc2b99e},
    {x:15.0,y:4.2,w:2.5,h:2.0,name:'ЦЕНТРАЛЬНЫЙ РЫНОК',color:0x9a8064},
    {x:15.5,y:11.5,w:2.5,h:2.0,name:'ГОРОДСКОЙ КВАРТАЛ',color:0x8c9782},
    {x:7.8,y:17.2,w:2.2,h:1.7,name:'КОРПУС УНИВЕРСИТЕТА',color:0xb3a68a}
  ];
  originalCreate.apply(this, args);
};
