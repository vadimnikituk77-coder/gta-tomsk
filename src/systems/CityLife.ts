import Phaser from 'phaser';

type Point = { x: number; y: number };
type Pedestrian = { x: number; y: number; tx: number; ty: number; speed: number; wait: number; sprite: Phaser.GameObjects.Container };
type TrafficCar = { x: number; y: number; lane: number; axis: 'x' | 'y'; direction: number; speed: number; sprite: Phaser.GameObjects.Container };

/** Lightweight ambient simulation: pedestrians, traffic and a wanted-level police pursuit. */
export class CityLife {
  private pedestrians: Pedestrian[] = [];
  private traffic: TrafficCar[] = [];
  private police?: { x: number; y: number; sprite: Phaser.GameObjects.Container };
  private wanted = 0;
  private pulse = 0;

  constructor(private scene: Phaser.Scene, private iso: (x: number, y: number) => Point) {
    this.spawnPedestrians();
    this.spawnTraffic();
    this.renderWanted();
  }

  setWanted(level: number) {
    this.wanted = Phaser.Math.Clamp(level, 0, 5);
    if (this.wanted > 0 && !this.police) {
      const sprite = this.makeCar(0xe5e8e4, true).setDepth(12);
      this.police = { x: 19.2, y: 18.8, sprite };
      const p = this.iso(this.police.x, this.police.y);
      sprite.setPosition(p.x, p.y);
    }
    if (this.wanted === 0 && this.police) {
      this.police.sprite.destroy();
      this.police = undefined;
    }
    this.renderWanted();
  }

  update(playerX: number, playerY: number, inCar: boolean, delta: number) {
    const dt = Math.min(delta / 16.67, 2);
    this.pulse += dt;
    this.updatePedestrians(dt);
    this.updateTraffic(dt);
    this.updatePolice(playerX, playerY, inCar, dt);
  }

  private renderWanted() {
    const element = document.getElementById('wanted');
    if (element) {
      element.textContent = '★'.repeat(this.wanted) + '☆'.repeat(5 - this.wanted);
      element.style.color = this.wanted ? '#f0b94f' : '#9da99a';
    }
  }

  private makePedestrian(color: number) {
    const g = this.scene.add.graphics();
    g.fillStyle(0x101713, 0.28); g.fillEllipse(0, 12, 17, 8);
    g.fillStyle(color); g.fillRoundedRect(-5, -2, 10, 15, 3);
    g.fillStyle(0xd0a47c); g.fillCircle(0, -8, 5);
    g.fillStyle(0x34302a); g.fillRect(-5, -13, 10, 4);
    return this.scene.add.container(0, 0, [g]);
  }

  private spawnPedestrians() {
    const spots: Point[] = [
      {x: 4.1, y: 6.1}, {x: 7.7, y: 4.8}, {x: 5.2, y: 8.0},
      {x: 13.2, y: 5.2}, {x: 15.4, y: 8.1}, {x: 3.8, y: 13.0},
      {x: 8.1, y: 14.2}, {x: 13.7, y: 13.7}, {x: 17.4, y: 4.8}
    ];
    const colors = [0x526d82, 0x9b6248, 0x687a53, 0x8c7798, 0xb18a42];
    spots.forEach((p, i) => {
      const sprite = this.makePedestrian(colors[i % colors.length]);
      this.pedestrians.push({ x: p.x, y: p.y, tx: p.x, ty: p.y, speed: 0.012 + (i % 3) * 0.002, wait: i * 13, sprite });
      this.place(sprite, p.x, p.y, 11);
    });
  }

  private makeCar(color: number, police = false) {
    const g = this.scene.add.graphics();
    g.fillStyle(0x101713, 0.38); g.fillEllipse(0, 9, 55, 22);
    g.fillStyle(0x202522); g.fillRoundedRect(-24, -10, 48, 21, 5);
    g.fillStyle(color); g.fillRoundedRect(-23, -13, 46, 20, 5);
    g.fillStyle(0x9bada7); g.fillRoundedRect(-13, -17, 26, 10, 3);
    g.fillStyle(0x252b29); g.fillRect(-19, 5, 9, 5); g.fillRect(10, 5, 9, 5);
    g.fillStyle(0xf4dda1); g.fillRect(19, -8, 4, 4);
    if (police) {
      g.fillStyle(0xd94a3f); g.fillRect(-8, -20, 7, 3);
      g.fillStyle(0x4c8ed1); g.fillRect(1, -20, 7, 3);
      g.fillStyle(0x303b49); g.fillRect(-22, -4, 44, 5);
    }
    return this.scene.add.container(0, 0, [g]);
  }

  private spawnTraffic() {
    const specs: Array<{x:number;y:number;axis:'x'|'y';direction:number;color:number}> = [
      {x:2,y:9.55,axis:'x',direction:1,color:0x5c7790},
      {x:14,y:10.45,axis:'x',direction:-1,color:0xb1a18a},
      {x:9.55,y:3,axis:'y',direction:1,color:0x66805c},
      {x:10.45,y:17,axis:'y',direction:-1,color:0x9b5948}
    ];
    specs.forEach(spec => {
      const sprite = this.makeCar(spec.color).setDepth(11);
      sprite.setRotation(spec.axis === 'x' ? Math.PI / 6 : -Math.PI / 6);
      this.traffic.push({ ...spec, lane: spec.axis === 'x' ? spec.y : spec.x, speed: 0.026 + Math.random() * 0.009, sprite });
      this.place(sprite, spec.x, spec.y, 11);
    });
  }

  private place(sprite: Phaser.GameObjects.Container, x: number, y: number, depthBase: number) {
    const p = this.iso(x, y);
    sprite.setPosition(p.x, p.y).setDepth(depthBase + p.y / 10000);
  }

  private updatePedestrians(dt: number) {
    this.pedestrians.forEach(ped => {
      ped.wait -= dt;
      if (ped.wait <= 0 && Math.hypot(ped.x - ped.tx, ped.y - ped.ty) < 0.12) {
        ped.tx = Phaser.Math.Clamp(ped.x + Phaser.Math.FloatBetween(-1.3, 1.3), 1, 19);
        ped.ty = Phaser.Math.Clamp(ped.y + Phaser.Math.FloatBetween(-1.1, 1.1), 1, 19);
        ped.wait = Phaser.Math.Between(30, 130);
      }
      const dx = ped.tx - ped.x, dy = ped.ty - ped.y, d = Math.hypot(dx, dy);
      if (d > 0.08 && ped.wait <= 0) {
        ped.x += (dx / d) * ped.speed * dt;
        ped.y += (dy / d) * ped.speed * dt;
      }
      this.place(ped.sprite, ped.x, ped.y, 11);
      ped.sprite.y += Math.sin(this.pulse * 0.12 + ped.x) * 0.12;
    });
  }

  private updateTraffic(dt: number) {
    this.traffic.forEach(car => {
      if (car.axis === 'x') {
        car.x += car.direction * car.speed * dt;
        if (car.x > 21) car.x = -1;
        if (car.x < -1) car.x = 21;
      } else {
        car.y += car.direction * car.speed * dt;
        if (car.y > 21) car.y = -1;
        if (car.y < -1) car.y = 21;
      }
      this.place(car.sprite, car.x, car.y, 12);
    });
  }

  private updatePolice(playerX: number, playerY: number, inCar: boolean, dt: number) {
    if (!this.police || this.wanted === 0) return;
    const dx = playerX - this.police.x, dy = playerY - this.police.y;
    const distance = Math.max(0.001, Math.hypot(dx, dy));
    const speed = (inCar ? 0.052 : 0.034) + this.wanted * 0.004;
    this.police.x += dx / distance * speed * dt;
    this.police.y += dy / distance * speed * dt;
    this.place(this.police.sprite, this.police.x, this.police.y, 13);
    this.police.sprite.setAlpha(distance < 1.1 && Math.floor(this.pulse / 8) % 2 === 0 ? 0.78 : 1);
  }
}