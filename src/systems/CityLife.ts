import Phaser from 'phaser';

type Point = { x: number; y: number };
type RoadFeature = { t: string; r?: number; c: number[][] };
type Pedestrian = { x: number; y: number; tx: number; ty: number; speed: number; wait: number; sprite: Phaser.GameObjects.Container };
type TrafficCar = { route: Point[]; segment: number; direction: 1 | -1; progress: number; speed: number; sprite: Phaser.GameObjects.Container };

/** Ambient city simulation driven by the real OpenStreetMap road geometry. */
export class CityLife {
  private pedestrians: Pedestrian[] = [];
  private traffic: TrafficCar[] = [];
  private police?: { x: number; y: number; sprite: Phaser.GameObjects.Container };
  private wanted = 0;
  private pulse = 0;
  private roads: Point[][] = [];

  constructor(private scene: Phaser.Scene, private iso: (x: number, y: number) => Point) {
    const features: RoadFeature[] = (scene as any).osmData?.features ?? [];
    this.roads = features
      .filter(f => f.t === 'r' && Array.isArray(f.c) && f.c.length > 1)
      .map(f => f.c.map(([x, y]) => ({ x, y })))
      .filter(path => this.pathLength(path) > 1.1);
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

  private pathLength(path: Point[]) {
    let length = 0;
    for (let i = 1; i < path.length; i++) length += Phaser.Math.Distance.Between(path[i - 1].x, path[i - 1].y, path[i].x, path[i].y);
    return length;
  }

  private pointOnRoad(path: Point[]) {
    const total = this.pathLength(path);
    let remaining = Math.random() * total;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const length = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
      if (remaining <= length) {
        const t = length ? remaining / length : 0;
        return { x: Phaser.Math.Linear(a.x, b.x, t), y: Phaser.Math.Linear(a.y, b.y, t) };
      }
      remaining -= length;
    }
    return { ...path[path.length - 1] };
  }

  private renderWanted() {
    const element = document.getElementById('wanted');
    if (element) {
      element.textContent = 'Ã¢ÂÂ'.repeat(this.wanted) + 'Ã¢ÂÂ'.repeat(5 - this.wanted);
      element.style.color = this.wanted ? '#f0b94f' : '#9da99a';
    }
  }

  private makePedestrian(color: number) {
    const g=this.scene.add.graphics();
    g.fillStyle(0x101713,.48); g.fillEllipse(2,7,20,12);
    g.fillStyle(0x171e1d,1); g.fillEllipse(0,2,15,20);
    g.fillStyle(color,1); g.fillEllipse(0,1,11,15);
    g.fillStyle(0xd7ae87,1); g.fillCircle(0,-8,5.5);
    g.fillStyle(0x302b26,1); g.fillEllipse(0,-11,11,5);
    g.fillStyle(0xe6c9a2,.9); g.fillCircle(-1.7,-8,1); g.fillCircle(1.7,-8,1);
    g.lineStyle(1,0x111918,.95); g.strokeEllipse(0,2,15,20);
    return this.scene.add.container(0,0,[g]);
  }

  private spawnPedestrians() {
    const fallback: Point[] = [
      {x: 4.1, y: 6.1}, {x: 7.7, y: 4.8}, {x: 5.2, y: 8.0},
      {x: 13.2, y: 5.2}, {x: 15.4, y: 8.1}, {x: 3.8, y: 13.0},
      {x: 8.1, y: 14.2}, {x: 13.7, y: 13.7}, {x: 17.4, y: 4.8}
    ];
    const colors = [0x526d82, 0x9b6248, 0x687a53, 0x8c7798, 0xb18a42];
    for (let i = 0; i < 9; i++) {
      const road = this.roads.length ? this.roads[(i * 7) % this.roads.length] : undefined;
      const base = road ? this.pointOnRoad(road) : fallback[i];
      const p = { x: Phaser.Math.Clamp(base.x + Phaser.Math.FloatBetween(-0.18, 0.18), 0.5, 20.5), y: Phaser.Math.Clamp(base.y + Phaser.Math.FloatBetween(-0.18, 0.18), 0.5, 20.5) };
      const sprite = this.makePedestrian(colors[i % colors.length]);
      this.pedestrians.push({ x: p.x, y: p.y, tx: p.x, ty: p.y, speed: 0.009 + (i % 3) * 0.0015, wait: i * 13, sprite });
      this.place(sprite, p.x, p.y, 11);
    }
  }

  private makeCar(color: number, police = false) {
    const g=this.scene.add.graphics();
    g.fillStyle(0x101713,.5); g.fillEllipse(2,7,58,29);
    g.fillStyle(0x151b1b,1); g.fillRoundedRect(-25,-13,50,26,6);
    g.fillStyle(color,1); g.fillRoundedRect(-23,-11,46,22,4);
    g.fillStyle(0x293538,1); g.fillRoundedRect(-12,-9,25,18,3);
    g.fillStyle(0x9eb7b2,1); g.fillRoundedRect(-9,-8,18,16,2);
    g.fillStyle(0x34464a,1); g.fillRect(-8,-1,16,2);
    g.fillStyle(0x202728,1); g.fillRect(-18,-15,9,4); g.fillRect(10,-15,9,4); g.fillRect(-18,11,9,4); g.fillRect(10,11,9,4);
    g.fillStyle(0xf4dfa0,1); g.fillRect(21,-7,3,5); g.fillRect(21,2,3,5);
    g.fillStyle(0x722d29,1); g.fillRect(-24,-7,3,5); g.fillRect(-24,2,3,5);
    g.fillStyle(0x252d2d,1); g.fillRect(23,-9,2,18); g.fillRect(-25,-9,2,18);
    g.lineStyle(1.4,0xffffff,.38); g.strokeRoundedRect(-23,-11,46,22,4);
    if(police) {
      g.fillStyle(0xd94a3f,1); g.fillRoundedRect(-8,-19,7,5,1);
      g.fillStyle(0x4c8ed1,1); g.fillRoundedRect(1,-19,7,5,1);
      g.fillStyle(0xe5e8e4,1); g.fillRect(-22,-3,44,5);
      g.fillStyle(0x28333b,1); g.fillRect(-21,-2,42,3);
    }
    return this.scene.add.container(0,0,[g]);
  }

  private spawnTraffic() {
    const colors = [0x5c7790, 0xb1a18a, 0x66805c, 0x9b5948, 0x8c8d88];
    const candidates = this.roads.filter(path => this.pathLength(path) > 2.4);
    for (let i = 0; i < 5; i++) {
      const route = candidates.length ? candidates[(i * 11 + 3) % candidates.length] : undefined;
      if (!route) continue;
      const sprite = this.makeCar(colors[i % colors.length]).setDepth(11);
      const car: TrafficCar = { route, segment: 0, direction: 1, progress: Math.random() * 0.8, speed: 0.009 + Math.random() * 0.004, sprite };
      const p = route[0];
      this.traffic.push(car);
      this.place(sprite, p.x, p.y, 12);
    }
    // A compact fallback for a map file without usable road geometry.
    if (!this.traffic.length) {
      const fallback = [{x:2,y:9.55},{x:14,y:10.45},{x:9.55,y:3},{x:10.45,y:17}];
      fallback.forEach((p, i) => {
        const route = [{x:0.5,y:p.y},{x:20.5,y:p.y}];
        const sprite = this.makeCar(colors[i % colors.length]).setDepth(11);
        this.traffic.push({ route, segment: 0, direction: i % 2 ? -1 : 1, progress: Math.random(), speed: 0.012, sprite });
        this.place(sprite, p.x, p.y, 11);
      });
    }
  }

  private place(sprite: Phaser.GameObjects.Container, x: number, y: number, depthBase: number) {
    const p = this.iso(x, y);
    sprite.setPosition(p.x, p.y).setDepth(depthBase + p.y / 10000);
  }

  private updatePedestrians(dt: number) {
    this.pedestrians.forEach(ped => {
      ped.wait -= dt;
      if (ped.wait <= 0 && Math.hypot(ped.x - ped.tx, ped.y - ped.ty) < 0.12) {
        // Keep pedestrians close to mapped streets rather than wandering through blocks.
        ped.tx = Phaser.Math.Clamp(ped.x + Phaser.Math.FloatBetween(-0.65, 0.65), 0.5, 20.5);
        ped.ty = Phaser.Math.Clamp(ped.y + Phaser.Math.FloatBetween(-0.45, 0.45), 0.5, 20.5);
        ped.wait = Phaser.Math.Between(35, 115);
      }
      const dx = ped.tx - ped.x, dy = ped.ty - ped.y, d = Math.hypot(dx, dy);
      if (d > 0.08 && ped.wait <= 0) {
        ped.x += (dx / d) * ped.speed * dt;
        ped.y += (dy / d) * ped.speed * dt;
      }
      this.place(ped.sprite, ped.x, ped.y, 11);
      if(d>0.08) ped.sprite.setRotation(Math.atan2(dy,dx)+Math.PI/2);
      ped.sprite.y += Math.sin(this.pulse * 0.12 + ped.x) * 0.12;
    });
  }

  private updateTraffic(dt: number) {
    this.traffic.forEach(car => {
      let remaining = car.speed * dt;
      let guard = 0;
      while (remaining > 0 && guard++ < 8) {
        const nextIndex = car.segment + car.direction;
        const a = car.route[car.segment], b = car.route[nextIndex];
        if (!a || !b) {
          car.direction = car.direction === 1 ? -1 : 1;
          continue;
        }
        const length = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
        const step = Math.min(remaining, Math.max(0.0001, length * (1 - car.progress)));
        car.progress += step / Math.max(0.0001, length);
        remaining -= step;
        if (car.progress >= 0.999) {
          car.segment = nextIndex;
          car.progress = 0;
          if (car.segment === 0 || car.segment === car.route.length - 1) car.direction = car.direction === 1 ? -1 : 1;
        }
      }
      const a = car.route[car.segment];
      const next = car.route[car.segment + car.direction] ?? car.route[car.segment - car.direction];
      if (!a || !next) return;
      const t = car.progress;
      const x = Phaser.Math.Linear(a.x, next.x, t), y = Phaser.Math.Linear(a.y, next.y, t);
      const pa = this.iso(a.x, a.y), pb = this.iso(next.x, next.y);
      car.sprite.setRotation(Math.atan2(pb.y - pa.y, pb.x - pa.x));
      this.place(car.sprite, x, y, 12);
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
