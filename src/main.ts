import Phaser from 'phaser';
import { WorldScene } from './scenes/WorldScene';
import './systems/CityLifePatch';
import './systems/TomskMapPatch';
import './style.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#18241f',
  width: window.innerWidth,
  height: window.innerHeight,
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: false, pixelArt: true, roundPixels: true },
  scene: [WorldScene]
});

window.addEventListener('orientationchange', () => {
  window.setTimeout(() => game.scale.refresh(), 150);
});
