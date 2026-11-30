import Phaser from 'phaser';

/** Hand-built overhead sprite set for the Tomsk arcade city. Textures are generated once per scene. */
export function ensureTomskSprites(scene: Phaser.Scene) {
  const draw = (key: string, width: number, height: number, paint: (g: Phaser.GameObjects.Graphics) => void) => {
    if (scene.textures.exists(key)) return;
    const g = scene.make.graphics({ x: 0, y: 0 });
    paint(g);
    g.generateTexture(key, width, height);
    g.destroy();
  };
  const car = (key: string, body: number, highlight: number, roof: number, police = false) => draw(key, 76, 46, g => {
    // Ground shadow and dark chassis.
    g.fillStyle(0x101713, .42); g.fillEllipse(39, 25, 70, 37);
    g.fillStyle(0x171b1b, 1); g.fillRoundedRect(5, 6, 66, 34, 9);
    // Wheels and bumpers.
    g.fillStyle(0x101415, 1); g.fillRoundedRect(9, 3, 13, 6, 2); g.fillRoundedRect(54, 3, 13, 6, 2);
    g.fillRoundedRect(9, 37, 13, 6, 2); g.fillRoundedRect(54, 37, 13, 6, 2);
    g.fillStyle(0x777d78, 1); g.fillRoundedRect(3, 12, 4, 22, 2); g.fillRoundedRect(69, 12, 4, 22, 2);
    // Painted body with hood and boot planes.
    g.fillStyle(body, 1); g.fillRoundedRect(7, 7, 62, 32, 7);
    g.fillStyle(highlight, .9); g.fillRoundedRect(43, 9, 19, 28, 4);
    g.fillStyle(0x000000, .16); g.fillRoundedRect(10, 9, 13, 28, 3);
    // Front and rear windows; roof, pillars and windscreen reflections.
    g.fillStyle(0x26373b, 1); g.fillRoundedRect(25, 9, 22, 28, 4);
    g.fillStyle(0x91aaa5, 1); g.fillRoundedRect(28, 11, 16, 24, 3);
    g.fillStyle(0x43575a, 1); g.fillRect(35, 11, 2, 24);
    g.fillStyle(0xc0d0c4, .75); g.fillTriangle(29, 12, 34, 12, 29, 20);
    g.fillStyle(0x273337, 1); g.fillRoundedRect(12, 11, 10, 24, 3);
    g.fillStyle(0x849b98, 1); g.fillRoundedRect(14, 13, 6, 20, 2);
    // Door seams and handles.
    g.lineStyle(1, 0x303b37, .9); g.lineBetween(24, 8, 24, 38); g.lineBetween(48, 8, 48, 38);
    g.fillStyle(0xd0c8aa, .9); g.fillRect(22, 18, 2, 4); g.fillRect(48, 18, 2, 4);
    // Headlights / tail lights.
    g.fillStyle(0xffe6a7, 1); g.fillRoundedRect(65, 11, 5, 7, 2); g.fillRoundedRect(65, 28, 5, 7, 2);
    g.fillStyle(0x9d302a, 1); g.fillRect(6, 12, 2, 6); g.fillRect(6, 28, 2, 6);
    g.lineStyle(1.4, highlight, .9); g.strokeRoundedRect(7, 7, 62, 32, 7);
    if (police) {
      g.fillStyle(0xf1eee2, 1); g.fillRect(9, 20, 57, 6);
      g.fillStyle(0x27343b, 1); g.fillRect(10, 21, 55, 3);
      g.fillStyle(0xe34c43, 1); g.fillRoundedRect(30, 2, 7, 5, 1);
      g.fillStyle(0x4b91d2, 1); g.fillRoundedRect(39, 2, 7, 5, 1);
      g.fillStyle(0xffffff, .5); g.fillRect(31, 3, 4, 1); g.fillRect(40, 3, 4, 1);
    }
  });
  car('tomsk-car-blue', 0x526f88, 0x6f91a7, 0x91aaa5);
  car('tomsk-car-cream', 0xb4a58c, 0xd0c0a3, 0x91aaa5);
  car('tomsk-car-green', 0x536e4d, 0x76916a, 0x91aaa5);
  car('tomsk-car-red', 0x984d40, 0xc36a55, 0x91aaa5);
  car('tomsk-car-silver', 0x858d8b, 0xb0b9b2, 0x91aaa5);
  car('tomsk-police', 0xd9ddd5, 0xf2f0e5, 0x91aaa5, true);
  // Player's red VAZ-2109: square Soviet hatchback proportions.
  draw('tomsk-vaz2109', 82, 48, g => {
    g.fillStyle(0x111716,.48); g.fillEllipse(42,27,78,38);
    g.fillStyle(0x171b1b,1); g.fillRoundedRect(6,5,70,38,5);
    g.fillStyle(0x942e29,1); g.fillRoundedRect(8,7,66,34,4);
    g.fillStyle(0xc24c3d,1); g.fillRect(49,9,20,30);
    g.fillStyle(0x6f2724,1); g.fillRect(11,10,12,28);
    g.fillStyle(0x253438,1); g.fillRect(25,9,22,30);
    g.fillStyle(0x9db6b0,1); g.fillRect(28,11,16,26);
    g.fillStyle(0x34494a,1); g.fillRect(35,11,2,26);
    g.fillStyle(0x171e20,1); g.fillRect(12,2,13,6); g.fillRect(55,2,13,6); g.fillRect(12,40,13,6); g.fillRect(55,40,13,6);
    g.fillStyle(0xffe6a7,1); g.fillRect(72,12,4,7); g.fillRect(72,29,4,7);
    g.fillStyle(0x7d2823,1); g.fillRect(6,12,3,7); g.fillRect(6,29,3,7);
    g.fillStyle(0xb9c4b8,1); g.fillRect(74,11,2,26); g.fillRect(5,11,2,26);
    g.lineStyle(1,0xe68c73,1); g.strokeRoundedRect(8,7,66,34,4);
    g.lineStyle(1,0x542a24,.8); g.lineBetween(24,8,24,40); g.lineBetween(48,8,48,40);
  });
  // Small pedestrians: clear head, shoulders, coat, feet and cast shadow at gameplay scale.
  const pedestrian = (key: string, coat: number, accent: number) => draw(key, 28, 34, g => {
    g.fillStyle(0x101713,.48); g.fillEllipse(15,21,24,13);
    g.fillStyle(0x171c1c,1); g.fillEllipse(14,20,17,20);
    g.fillStyle(coat,1); g.fillRoundedRect(7,12,15,16,5);
    g.fillStyle(accent,1); g.fillRect(9,14,3,10); g.fillRect(18,14,2,10);
    g.fillStyle(0x242b2a,1); g.fillEllipse(14,29,12,5);
    g.fillStyle(0xd5a984,1); g.fillCircle(14,8,6);
    g.fillStyle(0x302a25,1); g.fillEllipse(14,5,12,6);
    g.fillStyle(0xe4c49d,.9); g.fillCircle(12,8,1); g.fillCircle(16,8,1);
    g.lineStyle(1,0x101716,1); g.strokeRoundedRect(7,12,15,16,5);
  });
  pedestrian('tomsk-ped-blue',0x405e75,0x7894a5);
  pedestrian('tomsk-ped-rust',0x92543e,0xc17a54);
  pedestrian('tomsk-ped-olive',0x596a43,0x8c9a65);
  pedestrian('tomsk-ped-purple',0x77627f,0xa48db1);
  pedestrian('tomsk-ped-mustard',0xa47c36,0xd4ae61);
  // Roof panels for traditional Tomsk timber houses: dark eaves, shingles, ridge and carved gable accents.
  [0,1,2].forEach(i => draw(`tomsk-house-roof-${i}`, 96, 64, g => {
    const base=[0x75442f,0x8a4c34,0x654331][i];
    g.fillStyle(0x171d19,.5); g.fillRoundedRect(2,5,92,56,4);
    g.fillStyle(0x332a24,1); g.fillRoundedRect(4,3,88,56,3);
    g.fillStyle(base,1); g.fillRoundedRect(7,5,82,50,2);
    for(let row=0;row<6;row++) {
      const yy=8+row*7; g.lineStyle(1,[0xb27650,0xc0835b,0x9b6949][i],.8); g.lineBetween(8,yy,88,yy);
      for(let col=0;col<8;col++) { const xx=10+col*10+(row%2)*5; g.fillStyle(row%2?0x5b3829:0x603a2b,.55); g.fillRect(xx,yy+1,7,4); }
    }
    g.fillStyle(0x382820,1); g.fillRect(8,29,80,5);
    g.fillStyle(0xd4a071,1); g.fillRect(8,28,80,2);
    g.fillStyle(0x39271f,1); g.fillRect(69,10,8,12); g.fillStyle(0xc18a61,1); g.fillRect(68,9,10,3);
    // A small ornamental gable pattern, inspired by Tomsk carved window surrounds.
    g.lineStyle(2,0xe0b17b,.95); g.lineBetween(20,18,48,18); g.lineBetween(23,18,34,11); g.lineBetween(34,11,45,18);
    g.fillStyle(0xe0b17b,1); g.fillCircle(34,18,2); g.fillRect(28,20,2,5); g.fillRect(38,20,2,5);
    g.lineStyle(1,0x241d19,1); g.strokeRoundedRect(4,3,88,56,3);
  }));
  draw('tomsk-player', 30, 36, g => {
    g.fillStyle(0x101713,.48); g.fillEllipse(15,23,25,14);
    g.fillStyle(0x171d1c,1); g.fillEllipse(15,20,19,23);
    g.fillStyle(0x253e4a,1); g.fillRoundedRect(6,12,18,17,5);
    g.fillStyle(0xb34b3b,1); g.fillRect(8,14,4,12); g.fillRect(19,14,3,12);
    g.fillStyle(0x202827,1); g.fillEllipse(15,30,13,5);
    g.fillStyle(0xd9ad86,1); g.fillCircle(15,8,6);
    g.fillStyle(0x302a25,1); g.fillEllipse(15,5,12,6);
    g.fillStyle(0xe4c49d,.9); g.fillCircle(13,8,1); g.fillCircle(17,8,1);
    g.lineStyle(1,0x101716,1); g.strokeRoundedRect(6,12,18,17,5);
  });
  // Tomsk city bus, with a long roof, window rhythm and route display.
  draw('tomsk-bus', 112, 48, g => {
    g.fillStyle(0x101713,.45); g.fillEllipse(57,27,106,38);
    g.fillStyle(0x171d1d,1); g.fillRoundedRect(4,5,104,38,7);
    g.fillStyle(0xc3bda5,1); g.fillRoundedRect(7,7,98,34,5);
    g.fillStyle(0x47756c,1); g.fillRoundedRect(10,9,91,9,2);
    for(let i=0;i<6;i++) { g.fillStyle(0x26383a,1); g.fillRoundedRect(11+i*14,10,11,8,1); g.fillStyle(0xa6c0b9,.8); g.fillRect(12+i*14,11,4,2); }
    g.fillStyle(0x273b3e,1); g.fillRoundedRect(83,21,17,14,2);
    g.fillStyle(0x94aaa2,1); g.fillRoundedRect(85,23,13,10,1);
    g.fillStyle(0x202728,1); g.fillRect(9,3,15,5); g.fillRect(87,3,15,5); g.fillRect(9,40,15,5); g.fillRect(87,40,15,5);
    g.fillStyle(0xffe6a7,1); g.fillRect(103,10,4,6); g.fillRect(103,31,4,6);
    g.fillStyle(0x9c302a,1); g.fillRect(5,11,3,6); g.fillRect(5,31,3,6);
    g.fillStyle(0x315e57,1); g.fillRect(9,19,94,3);
    g.lineStyle(1.4,0xe3d6b7,.9); g.strokeRoundedRect(7,7,98,34,5);
  });
  // A tiny Soviet-era shop sign used sparingly in mapped blocks.
  draw('tomsk-shop-sign', 88, 24, g => {
    g.fillStyle(0x171c19,.45); g.fillRoundedRect(2,3,84,20,3);
    g.fillStyle(0x244b45,1); g.fillRoundedRect(1,1,84,19,3);
    g.lineStyle(1,0xd8c39a,1); g.strokeRoundedRect(1,1,84,19,3);
    g.fillStyle(0xf1dfb8,1); g.fillRect(8,7,4,7); g.fillRect(15,7,4,7); g.fillRect(22,7,4,7); g.fillRect(29,7,4,7);
    g.fillStyle(0xc65a43,1); g.fillRect(39,7,4,7); g.fillRect(46,7,4,7); g.fillRect(53,7,4,7);
    g.fillStyle(0xf1dfb8,1); g.fillRect(63,7,4,7); g.fillRect(70,7,4,7);
  });
  // Distinct overhead building archetypes for the OSM city blocks. These are original game sprites,
  // not extracted GTA assets: bold silhouettes, saturated roof planes and readable rooftop props.
  const roofSprite = (key: string, type: 'house'|'apartment'|'industrial'|'shop'|'civic', variant=0) => draw(key, 128, 88, g => {
    const palettes = {
      house: [0x9b5638,0xb36a43,0x854a34], apartment: [0x747c78,0x85877b,0x68736f],
      industrial: [0x65736f,0x78827a,0x596a70], shop: [0x9a8b70,0xb09a78,0x777e78],
      civic: [0xa69b82,0xb8aa8e,0x8e907f]
    };
    const base=palettes[type][variant%3];
    g.fillStyle(0x101714,.48); g.fillRoundedRect(5,7,118,76,3);
    g.fillStyle(0x202723,1); g.fillRect(4,4,120,78);
    g.fillStyle(base,1); g.fillRect(8,8,112,68);
    g.lineStyle(2,0x202723,1); g.strokeRect(7,7,114,70);
    if(type==='house') {
      // Red-brown pitched roof with a central ridge, shingle rows and chimney.
      g.fillStyle(0x653d2c,1); g.fillRect(13,13,102,58);
      g.fillStyle(base,1); g.fillRect(16,15,96,54);
      for(let y=19;y<67;y+=8) {
        g.lineStyle(1,0xd18a5d,.72); g.lineBetween(17,y,111,y);
        for(let x=19+(y%16?0:8);x<108;x+=16) { g.fillStyle(0x633b2c,.45); g.fillRect(x,y+1,11,5); }
      }
      g.fillStyle(0x573427,1); g.fillRect(15,41,98,6); g.fillStyle(0xd79a69,1); g.fillRect(15,40,98,2);
      g.fillStyle(0x493128,1); g.fillRect(89,18,10,15); g.fillStyle(0xc58b60,1); g.fillRect(88,17,12,3);
      g.lineStyle(2,0xe4b17b,.95); g.lineBetween(39,31,64,21); g.lineBetween(64,21,89,31); g.lineBetween(47,32,81,32); g.fillStyle(0xe4b17b,1); g.fillCircle(64,31,3);
    } else if(type==='industrial') {
      // Long corrugated factory roof with loading bays and skylight strips.
      g.fillStyle(0x414d4c,1); g.fillRect(15,15,98,54);
      for(let x=20;x<110;x+=9) { g.lineStyle(2,0x9aa49a,.58); g.lineBetween(x,17,x,67); }
      g.fillStyle(0x384849,1); g.fillRect(24,22,80,11);
      for(let x=28;x<100;x+=18) { g.fillStyle(0xa6c0b7,1); g.fillRect(x,24,12,7); g.fillStyle(0x526d6d,1); g.fillRect(x+1,25,10,2); }
      g.fillStyle(0x3c4745,1); g.fillRect(16,57,96,8);
    } else if(type==='shop') {
      // Flat commercial roof and bright sign bands, characteristic of dense arcade blocks.
      g.fillStyle(base,1); g.fillRect(14,14,100,58);
      g.fillStyle(0x3d4d49,1); g.fillRect(18,19,92,18);
      g.fillStyle(0xb94f3b,1); g.fillRect(18,19,92,6);
      g.fillStyle(0xe5d3a8,1); g.fillRect(24,29,79,4);
      for(let x=23;x<104;x+=13) { g.fillStyle(0x34494a,1); g.fillRect(x,44,9,20); g.fillStyle(0xa8c1b6,1); g.fillRect(x+2,46,5,8); }
      g.fillStyle(0xd5c49e,1); g.fillRect(18,66,92,3);
    } else if(type==='civic') {
      // Large institutional roof with symmetrical wings and a central skylight.
      g.fillStyle(0x6d7167,1); g.fillRect(15,15,98,56);
      g.fillStyle(base,1); g.fillRect(20,19,88,48);
      g.fillStyle(0x4b5550,1); g.fillRect(48,24,32,34);
      g.fillStyle(0xb8c0ae,1); g.fillRect(52,28,24,26);
      g.fillStyle(0x697a76,1); g.fillRect(56,32,16,18);
      g.fillStyle(0xd8c9a7,1); g.fillRect(19,22,25,7); g.fillRect(84,22,24,7);
      for(let x=22;x<43;x+=7) { g.fillStyle(0x3e514f,1); g.fillRect(x,40,4,16); }
      for(let x=88;x<108;x+=7) { g.fillStyle(0x3e514f,1); g.fillRect(x,40,4,16); }
    } else {
      // Apartment roof with stairwell block, vents and a rooftop service grid.
      g.fillStyle(0x59615d,1); g.fillRect(14,14,100,58);
      g.lineStyle(1,0xaab0a0,.45); for(let x=22;x<108;x+=14) g.lineBetween(x,17,x,69);
      g.fillStyle(0x424e4b,1); g.fillRect(47,27,34,29);
      g.fillStyle(0x9aa49a,1); g.fillRect(51,31,26,21);
      g.fillStyle(0x46534f,1); g.fillRect(56,35,16,13);
      for(let x=20;x<108;x+=22) { g.fillStyle(0x414d49,1); g.fillRect(x,59,9,6); g.fillStyle(0xb7b9a5,1); g.fillRect(x+1,60,7,2); }
    }
    // Consistent thick dark edge and bright top-left highlight.
    g.lineStyle(2,0x1d2522,1); g.strokeRect(8,8,112,68);
    g.lineStyle(1,0xd8c7a2,.65); g.lineBetween(10,9,117,9); g.lineBetween(9,10,9,74);
  });
  for(let i=0;i<3;i++) {
    roofSprite(`tomsk-roof-house-${i}`,'house',i);
    roofSprite(`tomsk-roof-apartment-${i}`,'apartment',i);
    roofSprite(`tomsk-roof-industrial-${i}`,'industrial',i);
    roofSprite(`tomsk-roof-shop-${i}`,'shop',i);
    roofSprite(`tomsk-roof-civic-${i}`,'civic',i);
  }

}
