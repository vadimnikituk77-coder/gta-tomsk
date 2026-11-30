import Phaser from 'phaser';

type Direction = 'up' | 'down' | 'left' | 'right';
type Building = { x: number; y: number; w: number; h: number; name: string; wood?: boolean; color?: number };

export class WorldScene extends Phaser.Scene {
  private world!: Phaser.GameObjects.Graphics;
  private actor!: Phaser.GameObjects.Container;
  private actorBody!: Phaser.GameObjects.Graphics;
  private car!: Phaser.GameObjects.Container;
  private marker!: Phaser.GameObjects.Graphics;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private held = new Set<Direction>();
  private gx = 8.2;
  private gy = 8.4;
  private carX = 10.6;
  private carY = 7.3;
  private inCar = false;
  private speed = 2.45;
  private cash = 500;
  private missionDone = false;
  private missionPulse = 0;
  private readonly originX = 1150;
  private readonly originY = 100;
  private readonly buildings: Building[] = [
    { x: 2, y: 2, w: 2.3, h: 2, name: 'ДОМ С РЕЗНЫМИ НАЛИЧНИКАМИ', wood: true },
    { x: 7.5, y: 1.4, w: 3, h: 2.1, name: 'МАГАЗИН 24/7', color: 0x7d8c77 },
    { x: 12.2, y: 2.2, w: 2.7, h: 2.1, name: 'АВТОСЕРВИС', color: 0x9a8064 },
    { x: 1.3, y: 8.2, w: 2.7, h: 2.2, name: 'ДЕРЕВЯННЫЙ ТОМСК', wood: true },
    { x: 5.3, y: 11.5, w: 3.2, h: 2.1, name: 'ГОРОДСКАЯ УСАДЬБА', wood: true },
    { x: 12.3, y: 10.6, w: 3.1, h: 2.4, name: 'УНИВЕРСИТЕТ', color: 0xb3a68a },
    { x: 16.4, y: 6.2, w: 2.4, h: 2.1, name: 'ПАВИЛЬОН', color: 0x8c9782 }
  ];

  constructor() { super('WorldScene'); }

  create() {
    this.world = this.add.graphics();
    this.drawTown();
    this.createCar();
    this.createPlayer();
    this.createMissionMarker();
    this.cameras.main.setBounds(0, 0, 2300, 1450);
    this.cameras.main.startFollow(this.actor, true, 0.08, 0.08);
    this.cameras.main.setZoom(Math.min(window.innerWidth < 700 ? 0.78 : 1, 1));
    this.cameras.main.setBackgroundColor('#17231e');

    if (this.input.keyboard) {
      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,SHIFT') as Record<string, Phaser.Input.Keyboard.Key>;
    } else this.keys = {};

    this.bindTouchControls();
    this.events.once('destroy', () => this.held.clear());
    const loading = document.getElementById('loading');
    if (loading) loading.classList.add('hidden');
    this.updateHud();
    this.scale.on('resize', (size: Phaser.Structs.Size) => {
      this.cameras.main.setZoom(Math.min(size.width < 700 ? 0.78 : 1, 1));
    });
  }

  private iso(x: number, y: number) {
    return { x: this.originX + (x - y) * 54, y: this.originY + (x + y) * 27 };
  }

  private diamond(x: number, y: number, rx: number, ry: number, fill: number, line?: number) {
    const p = this.iso(x, y);
    this.world.fillStyle(fill, 1);
    this.world.beginPath();
    this.world.moveTo(p.x, p.y - ry);
    this.world.lineTo(p.x + rx, p.y);
    this.world.lineTo(p.x, p.y + ry);
    this.world.lineTo(p.x - rx, p.y);
    this.world.closePath();
    this.world.fillPath();
    if (line !== undefined) {
      this.world.lineStyle(1, line, 0.25);
      this.world.strokePath();
    }
  }

  private drawTown() {
    this.world.clear();
    // Ground: an isometric checkerboard with subtle worn paving.
    for (let y = 0; y < 21; y++) {
      for (let x = 0; x < 21; x++) {
        const road = (x >= 9 && x <= 11) || (y >= 9 && y <= 11);
        const plaza = x >= 5 && x <= 8 && y >= 5 && y <= 8;
        const color = road ? ((x + y) % 2 ? 0x343b37 : 0x39413c) : plaza ? 0x77786a : ((x + y) % 2 ? 0x53634f : 0x5b6b55);
        this.diamond(x, y, 54, 27, color, 0x17251f);
      }
    }
    // Sidewalks and road markings.
    for (let i = 0; i < 21; i++) {
      this.diamond(8.7, i, 12, 27, 0x858477);
      this.diamond(11.3, i, 12, 27, 0x858477);
      this.diamond(i, 8.7, 54, 7, 0x858477);
      this.diamond(i, 11.3, 54, 7, 0x858477);
    }
    for (let i = 0; i < 21; i += 2) {
      this.diamond(10, i + 0.5, 2, 8, 0xc5b98b);
      this.diamond(i + 0.5, 10, 15, 2, 0xc5b98b);
    }
    // Trees and street lamps.
    for (const [x, y] of [[4,4],[5,4],[15,4],[16,4],[4,15],[10,15],[16,15],[18,10],[3,12],[13,5]]) this.drawTree(x, y);
    this.buildings.sort((a, b) => a.x + a.y - b.x - b.y).forEach(b => this.drawBuilding(b));
    // Public square feature.
    const fountain = this.iso(6.5, 6.5);
    this.world.fillStyle(0x9eaa9b); this.world.fillEllipse(fountain.x, fountain.y, 72, 34);
    this.world.fillStyle(0x477f83); this.world.fillEllipse(fountain.x, fountain.y - 5, 49, 23);
    this.world.fillStyle(0xb9c9b8); this.world.fillCircle(fountain.x, fountain.y - 12, 5);
    this.add.text(fountain.x, fountain.y + 32, 'НОВОСОБОРНАЯ', { fontFamily: 'Arial', fontSize: '11px', color: '#f4e8c5', fontStyle: 'bold', stroke: '#27342b', strokeThickness: 3 }).setOrigin(0.5).setDepth(4);
    const avenue = this.iso(10, 1.3);
    this.add.text(avenue.x + 8, avenue.y - 28, 'ПРОСПЕКТ ЛЕНИНА', { fontFamily: 'Arial', fontSize: '12px', color: '#f1d8a4', fontStyle: 'bold', stroke: '#26332b', strokeThickness: 3 }).setOrigin(0.5).setDepth(4);
  }

  private drawBuilding(b: Building) {
    const p = this.iso(b.x + b.w / 2, b.y + b.h / 2);
    const rx = b.w * 27;
    const ry = b.h * 13.5;
    const height = b.wood ? 58 : 72;
    const wall = b.wood ? 0x9b6946 : (b.color ?? 0x9a9c8b);
    const roof = b.wood ? 0x684431 : 0x56635b;
    this.world.fillStyle(0x202923, 0.28);
    this.world.fillEllipse(p.x + 17, p.y + 23, rx * 2.5, ry * 1.5);
    // front and side walls
    this.world.fillStyle(wall);
    this.world.fillPoints([{x:p.x-rx,y:p.y},{x:p.x,y:p.y+ry},{x:p.x,y:p.y+ry+height},{x:p.x-rx,y:p.y+height}], true);
    this.world.fillStyle(Phaser.Display.Color.IntegerToColor(wall).darken(20).color);
    this.world.fillPoints([{x:p.x,y:p.y+ry},{x:p.x+rx,y:p.y},{x:p.x+rx,y:p.y+height},{x:p.x,y:p.y+ry+height}], true);
    this.world.fillStyle(roof);
    this.world.fillPoints([{x:p.x-rx,y:p.y},{x:p.x,y:p.y-ry-15},{x:p.x+rx,y:p.y},{x:p.x,y:p.y+ry}], true);
    // Windows, doors, and carved trim.
    for (let i = -1; i <= 1; i++) {
      const wx = p.x + i * rx * 0.48;
      this.world.fillStyle(b.wood ? 0x332a22 : 0x283b3c);
      this.world.fillRect(wx - 6, p.y + height * 0.38, 12, 18);
      this.world.lineStyle(2, b.wood ? 0xe4c18b : 0xc9c5a5, 0.95);
      this.world.strokeRect(wx - 8, p.y + height * 0.36, 16, 22);
      if (b.wood) {
        this.world.lineBetween(wx, p.y + height * 0.36, wx, p.y + height * 0.65);
        this.world.lineBetween(wx - 8, p.y + height * 0.5, wx + 8, p.y + height * 0.5);
      }
    }
    this.world.fillStyle(0x3c3028); this.world.fillRect(p.x - 7, p.y + height * 0.68, 15, height * 0.32);
    if (b.wood) {
      this.world.lineStyle(3, 0xe3b878, 1);
      this.world.strokeRect(p.x - rx + 7, p.y - 2, rx * 2 - 14, 8);
      this.world.lineBetween(p.x - rx + 7, p.y + 7, p.x + rx - 7, p.y + 7);
    }
    const label = this.add.text(p.x, p.y - ry - 28, b.name, { fontFamily: 'Arial', fontSize: '9px', color: '#f1e7cc', fontStyle: 'bold', stroke: '#26332b', strokeThickness: 3, align: 'center' }).setOrigin(0.5).setDepth(2);
    label.setAlpha(0.88);
  }

  private drawTree(x: number, y: number) {
    const p = this.iso(x, y);
    this.world.fillStyle(0x26372b); this.world.fillEllipse(p.x + 4, p.y + 8, 28, 12);
    this.world.fillStyle(0x604c35); this.world.fillRect(p.x - 3, p.y - 15, 6, 20);
    this.world.fillStyle(0x35513c); this.world.fillCircle(p.x, p.y - 25, 16);
    this.world.fillStyle(0x54704b); this.world.fillCircle(p.x - 7, p.y - 32, 10);
    this.world.fillStyle(0x71815a, 0.8); this.world.fillCircle(p.x + 7, p.y - 34, 8);
  }

  private createPlayer() {
    const p = this.iso(this.gx, this.gy);
    this.actorBody = this.add.graphics();
    this.actorBody.fillStyle(0x17211d, 0.3); this.actorBody.fillEllipse(0, 12, 24, 11);
    this.actorBody.fillStyle(0x222a2c); this.actorBody.fillRoundedRect(-7, -2, 14, 18, 4);
    this.actorBody.fillStyle(0xd0a47c); this.actorBody.fillCircle(0, -9, 7);
    this.actorBody.fillStyle(0x292c2a); this.actorBody.fillRect(-6, -16, 12, 5);
    this.actor = this.add.container(p.x, p.y, [this.actorBody]).setDepth(10);
  }

  private createCar() {
    const p = this.iso(this.carX, this.carY);
    const g = this.add.graphics();
    g.fillStyle(0x18201d); g.fillEllipse(0, 8, 72, 29);
    g.fillStyle(0x9b3c32); g.fillRoundedRect(-33, -14, 66, 29, 8);
    g.fillStyle(0xc15a43); g.fillRoundedRect(-21, -22, 42, 18, 6);
    g.fillStyle(0x8ca4a0); g.fillRoundedRect(-15, -20, 30, 12, 3);
    g.fillStyle(0x252a29); g.fillRect(-28, 8, 12, 5); g.fillRect(17, 8, 12, 5);
    g.fillStyle(0xf0d99a); g.fillRect(27, -7, 5, 5);
    this.car = this.add.container(p.x, p.y, [g]).setDepth(8);
    this.add.text(p.x, p.y + 28, 'ВАЗ-2109', { fontFamily: 'Arial', fontSize: '9px', color: '#f4dfb6', stroke: '#1b241e', strokeThickness: 3 }).setOrigin(0.5).setDepth(9);
  }

  private createMissionMarker() {
    this.marker = this.add.graphics().setDepth(7);
  }

  private bindTouchControls() {
    document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(button => {
      const dir = button.dataset.dir as Direction;
      const down = (e: PointerEvent) => { e.preventDefault(); button.setPointerCapture(e.pointerId); this.held.add(dir); };
      const up = (e: PointerEvent) => { e.preventDefault(); this.held.delete(dir); };
      button.addEventListener('pointerdown', down);
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => button.addEventListener(ev, up));
    });
    document.getElementById('action')?.addEventListener('pointerdown', e => { e.preventDefault(); this.action(); });
  }

  private isDown(...names: string[]) {
    return names.some(n => this.keys[n]?.isDown);
  }

  private action() {
    if (!this.inCar) {
      const d = Math.hypot(this.gx - this.carX, this.gy - this.carY);
      if (d < 1.35) {
        this.inCar = true;
        this.actor.setVisible(false);
        this.cameras.main.startFollow(this.car, true, 0.1, 0.1);
        this.setMission('За руль!', 'Доедь до жёлтой метки. Машина быстрее пешехода.');
        return;
      }
    } else {
      this.inCar = false;
      const p = this.iso(this.carX, this.carY + 0.65);
      this.gx = this.carX; this.gy = this.carY + 0.65;
      this.actor.setPosition(p.x, p.y).setVisible(true);
      this.cameras.main.startFollow(this.actor, true, 0.08, 0.08);
      this.setMission('Сибирский маршрут', 'Доберись до жёлтой метки у старого деревянного дома.');
      return;
    }
    if (this.missionDone) {
      this.cash += 200; this.updateHud();
      this.setMission('Задание выполнено', 'Ты на районе. Исследуй город и найди машину.');
    }
  }

  private setMission(title: string, copy: string) {
    const t = document.getElementById('mission-title');
    const c = document.getElementById('mission-copy');
    if (t) t.textContent = title;
    if (c) c.textContent = copy;
  }

  private updateHud() {
    const cash = document.getElementById('cash');
    if (cash) cash.textContent = String(this.cash);
  }

  private blocked(x: number, y: number) {
    return this.buildings.some(b => x > b.x - 0.35 && x < b.x + b.w + 0.35 && y > b.y - 0.35 && y < b.y + b.h + 0.35);
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta / 16.67, 2);
    const up = this.isDown('W', 'UP') || this.held.has('up');
    const down = this.isDown('S', 'DOWN') || this.held.has('down');
    const left = this.isDown('A', 'LEFT') || this.held.has('left');
    const right = this.isDown('D', 'RIGHT') || this.held.has('right');
    const dx = (right ? 1 : 0) - (left ? 1 : 0);
    const dy = (down ? 1 : 0) - (up ? 1 : 0);
    const sprint = this.isDown('SHIFT');
    const velocity = this.inCar ? 0.095 : (sprint ? 0.052 : 0.034);
    const nx = this.gx + dx * velocity * dt;
    const ny = this.gy + dy * velocity * dt;
    if (dx || dy) {
      if (!this.blocked(nx, this.gy)) this.gx = Phaser.Math.Clamp(nx, 0.3, 20.7);
      if (!this.blocked(this.gx, ny)) this.gy = Phaser.Math.Clamp(ny, 0.3, 20.7);
    }
    if (this.inCar) {
      this.carX = this.gx; this.carY = this.gy;
      const p = this.iso(this.carX, this.carY);
      this.car.setPosition(p.x, p.y);
    } else {
      const p = this.iso(this.gx, this.gy);
      this.actor.setPosition(p.x, p.y);
    }

    if (this.input.keyboard?.checkDown(this.keys['E'], 250) || this.input.keyboard?.checkDown(this.keys['SPACE'], 250)) this.action();

    const targetX = this.missionDone ? 2.5 : 3.1;
    const targetY = this.missionDone ? 3.1 : 3.2;
    this.missionPulse += dt * 0.08;
    this.marker.clear();
    if (!this.missionDone) {
      const m = this.iso(targetX, targetY);
      const pulse = 18 + Math.sin(this.missionPulse) * 5;
      this.marker.lineStyle(3, 0xffd66e, 0.9);
      this.marker.strokeCircle(m.x, m.y - 8, pulse);
      this.marker.fillStyle(0xffd66e, 0.18); this.marker.fillCircle(m.x, m.y - 8, pulse + 7);
      this.marker.fillStyle(0xffe6a3); this.marker.fillTriangle(m.x, m.y - 36, m.x - 6, m.y - 25, m.x + 6, m.y - 25);
      if (Math.hypot(this.gx - targetX, this.gy - targetY) < 0.8) {
        this.missionDone = true;
        this.cash += 200;
        this.updateHud();
        this.setMission('Задание выполнено ✓', 'Получено ₽200. Садись в красную девятку и исследуй город.');
        this.marker.clear();
      }
    }
  }
}