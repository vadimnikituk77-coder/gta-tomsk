import { WorldScene } from '../scenes/WorldScene';
import { CityLife } from './CityLife';

// Attach ambient simulation to the existing scene without changing its input/gameplay code.
const prototype = WorldScene.prototype as any;
const originalCreate = prototype.create;
prototype.create = function (this: any, ...args: unknown[]) {
  originalCreate.apply(this, args);
  const scene = this as any;
  scene.cityLife = new CityLife(scene, (x: number, y: number) => scene.iso(x, y));
};

const originalUpdate = prototype.update;
prototype.update = function (this: any, time: number, delta: number) {
  originalUpdate.call(this, time, delta);
  const scene = this as any;
  scene.cityLife?.update(scene.gx, scene.gy, scene.inCar, delta);
};

const originalAction = prototype.action;
prototype.action = function (this: any, ...args: unknown[]) {
  const wasInCar = this.inCar;
  originalAction.apply(this, args);
  if (!wasInCar && this.inCar) this.cityLife?.setWanted(1);
};