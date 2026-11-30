import Phaser from 'phaser';

type DialogueNpc = { id: string; x: number; y: number; name: string; color: number; lines: string[] };
type RenderedNpc = DialogueNpc & { body: Phaser.GameObjects.Container; ring: Phaser.GameObjects.Graphics; tag: Phaser.GameObjects.Text };

const NPCS: DialogueNpc[] = [
  { id: 'story-04-contact', x: 10.2, y: 1.8, name: 'НЕЗНАКОМЕЦ', color: 0x9b6248, lines: ['Ты всё-таки добрался. В центре сейчас каждый ищет свой маршрут.', 'Есть дело: сначала научись замечать людей, а не только жёлтые метки. Возвращайся к машине — поговорим позже.'] },
  { id: 'brand-demo-cafe-sever', x: 12, y: 8, name: 'КОФЕЙНЯ «СЕВЕР» · ДЕМО', color: 0x687a53, lines: ['Привет! Для тебя подготовили заказ. Кофейня и бренд в этой версии вымышлены — это демонстрация будущей партнёрской миссии.', 'Забирай пакет. Получатель ждёт в соседнем районе. Доедешь — поговори с ним ещё раз.'] },
  { id: 'brand-demo-delivery-handoff', x: 14.3, y: 11.8, name: 'ПОЛУЧАТЕЛЬ', color: 0x536d85, lines: ['Это мне? Отлично, как раз вовремя. Дорога сегодня свободная — быстро управился.', 'Заказ доставлен! Ты выполнил всю цепочку. Возвращайся в город — дальше будут новые истории.'] }
];

/** Lightweight NPC and dialogue layer; partner locations are fictional until licensed. */
export class DialogueSystem {
  private npcs: RenderedNpc[] = [];
  private active?: RenderedNpc;
  private line = 0;
  private panel: HTMLDivElement;
  private title: HTMLElement;
  private copy: HTMLElement;
  private hint: HTMLElement;
  private button: HTMLButtonElement;

  constructor(private scene: Phaser.Scene, private onComplete: (id: string) => void) {
    for (const npc of NPCS) {
      const art = scene.add.graphics();
      art.fillStyle(0x171b18, 0.55); art.fillEllipse(0, 15, 27, 10);
      art.fillStyle(npc.color, 1); art.fillRoundedRect(-8, -3, 16, 20, 4);
      art.fillStyle(0xd0a47d, 1); art.fillCircle(0, -11, 7);
      art.fillStyle(0x292d2a, 1); art.fillRoundedRect(-7, -19, 14, 5, 2);
      art.fillStyle(0xe4c6a0, 1); art.fillRect(-10, 2, 4, 9); art.fillRect(6, 2, 4, 9);
      const body = scene.add.container(npc.x * 64, npc.y * 64, [art]).setDepth(9);
      const ring = scene.add.graphics().setDepth(8);
      const tag = scene.add.text(npc.x * 64, npc.y * 64 - 34, '!', { fontFamily: 'Arial', fontSize: '17px', fontStyle: 'bold', color: '#ffe18a', stroke: '#1b211d', strokeThickness: 4 }).setOrigin(0.5).setDepth(10);
      this.npcs.push({ ...npc, body, ring, tag });
    }
    this.panel = document.createElement('div'); this.panel.className = 'dialogue-panel hidden'; this.panel.setAttribute('role', 'dialog'); this.panel.setAttribute('aria-modal', 'true');
    this.panel.innerHTML = '<div class="dialogue-top"><span class="dialogue-eyebrow">РАЗГОВОР</span><span class="dialogue-step"></span></div><strong class="dialogue-name"></strong><p class="dialogue-copy"></p><button class="dialogue-next" type="button">E · ПРОДОЛЖИТЬ</button>';
    document.body.appendChild(this.panel);
    this.title = this.panel.querySelector('.dialogue-name')!; this.copy = this.panel.querySelector('.dialogue-copy')!;
    this.hint = this.panel.querySelector('.dialogue-step')!; this.button = this.panel.querySelector('button')!;
    this.button.addEventListener('click', () => this.advance());
  }

  get isOpen(): boolean { return Boolean(this.active); }

  handleAction(x: number, y: number, activeMissionId?: string): boolean {
    if (this.active) { this.advance(); return true; }
    const npc = this.npcs.filter(n => n.id === activeMissionId).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!npc || Math.hypot(npc.x - x, npc.y - y) > 0.85) return false;
    this.active = npc; this.line = 0; this.renderLine(); return true;
  }

  private renderLine() {
    if (!this.active) return;
    this.title.textContent = this.active.name; this.copy.textContent = this.active.lines[this.line];
    this.hint.textContent = `${this.line + 1} / ${this.active.lines.length}`;
    this.button.textContent = this.line === this.active.lines.length - 1 ? 'E · ЗАВЕРШИТЬ' : 'E · ПРОДОЛЖИТЬ';
    this.panel.classList.remove('hidden');
  }

  private advance() {
    if (!this.active) return;
    if (this.line < this.active.lines.length - 1) { this.line++; this.renderLine(); return; }
    const id = this.active.id; this.active = undefined; this.panel.classList.add('hidden'); this.onComplete(id);
  }

  update(time: number, activeMissionId?: string) {
    this.npcs.forEach(npc => {
      const pulse = 1 + Math.sin(time / 230 + npc.x) * 0.12;
      const active = npc.id === activeMissionId;
      npc.ring.clear(); if (active) { npc.ring.lineStyle(2, 0xffd66e, 0.82); npc.ring.strokeCircle(npc.x * 64, npc.y * 64, 17 * pulse); }
      npc.tag.setVisible(active); npc.tag.setY(npc.y * 64 - 34 + Math.sin(time / 260 + npc.y) * 2);
    });
  }

  destroy() { this.panel.remove(); this.npcs.forEach(npc => { npc.body.destroy(); npc.ring.destroy(); npc.tag.destroy(); }); this.active = undefined; }
}
