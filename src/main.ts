import Phaser from 'phaser';
import { Gta2TomskScene } from './scenes/Gta2TomskScene';
import './style.css';
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#222923',
  width: window.innerWidth, height: window.innerHeight,
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: false, pixelArt: true, roundPixels: true }, scene: [Gta2TomskScene]
});
window.addEventListener('orientationchange', () => window.setTimeout(() => game.scale.refresh(), 150));
