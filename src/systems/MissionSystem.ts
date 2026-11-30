export type MissionMode = 'foot' | 'car' | 'any';
export type MissionKind = 'enter-car' | 'reach' | 'interact';
export interface MissionTarget { x: number; y: number; radius: number; mode: MissionMode; label: string; }
export interface BrandPlacement { brandId: string; displayName: string; status: 'fictional-demo' | 'licensed-partner'; placement: 'mission' | 'location' | 'product'; }
export interface MissionDefinition { id: string; chapter: number; title: string; description: string; kind: MissionKind; target: MissionTarget; reward: number; brand?: BrandPlacement; }
export interface MissionContext { x: number; y: number; inCar: boolean; }
export interface MissionCompletion { mission: MissionDefinition; next: MissionDefinition | null; completedCount: number; }

/** Data-driven mission progression. Real partner placements must be explicitly licensed. */
export class MissionSystem {
  private index = 0;
  private readonly completed = new Set<string>();
  constructor(private readonly missions: MissionDefinition[] = TOMSK_MISSIONS) {}
  get active(): MissionDefinition | null { return this.missions[this.index] ?? null; }
  get total(): number { return this.missions.length; }
  get completedCount(): number { return this.completed.size; }
  get progressLabel(): string { return `${Math.min(this.index + 1, this.total)}/${this.total}`; }
  snapshot(): { index: number; completed: string[] } { return { index: this.index, completed: [...this.completed] }; }
  restore(snapshot: { index: number; completed: string[] }): void {
    if (!snapshot || !Number.isInteger(snapshot.index) || snapshot.index < 0 || snapshot.index > this.missions.length || !Array.isArray(snapshot.completed)) return;
    const valid = new Set(this.missions.map(m => m.id));
    this.completed.clear();
    for (const id of snapshot.completed) if (valid.has(id)) this.completed.add(id);
    this.index = Math.min(snapshot.index, this.missions.length);
  }
  update(context: MissionContext): MissionCompletion | null {
    const mission = this.active;
    if (!mission || mission.kind === 'interact') return null;
    if (mission.kind === 'enter-car' && context.inCar) return this.complete(mission);
    if (mission.kind === 'reach' && this.matchesMode(mission, context) && this.inRadius(mission, context)) return this.complete(mission);
    return null;
  }
  interact(context: MissionContext): MissionCompletion | null {
    const mission = this.active;
    if (!mission || mission.kind !== 'interact' || !this.matchesMode(mission, context) || !this.inRadius(mission, context)) return null;
    return this.complete(mission);
  }
  private matchesMode(mission: MissionDefinition, context: MissionContext): boolean {
    return mission.target.mode === 'any' || (mission.target.mode === 'car') === context.inCar;
  }
  private inRadius(mission: MissionDefinition, context: MissionContext): boolean {
    return Math.hypot(context.x - mission.target.x, context.y - mission.target.y) <= mission.target.radius;
  }
  private complete(mission: MissionDefinition): MissionCompletion {
    this.completed.add(mission.id);
    this.index += 1;
    return { mission, next: this.active, completedCount: this.completed.size };
  }
}

/** First five are original story missions. The sixth is a fictional partner-demo slot. */
export const TOMSK_MISSIONS: MissionDefinition[] = [
  { id: 'story-01-first-car', chapter: 1, title: 'КРАСНАЯ ДЕВЯТКА', description: 'Найди красный ВАЗ-2109 и садись за руль. Город только начинает открываться.', kind: 'enter-car', target: { x: 8.4, y: 13.4, radius: 1.15, mode: 'foot', label: 'Красный ВАЗ-2109' }, reward: 250 },
  { id: 'story-02-first-route', chapter: 1, title: 'ПЕРВЫЙ МАРШРУТ', description: 'Доберись на машине до жёлтой отметки в центре. Не потеряй посылку.', kind: 'reach', target: { x: 9, y: 5.2, radius: 0.72, mode: 'car', label: 'Точка встречи' }, reward: 500 },
  { id: 'story-03-old-town', chapter: 1, title: 'СТАРЫЙ ГОРОД', description: 'Оставь машину и дойди до точки пешком. Там тебя ждёт новый контакт.', kind: 'reach', target: { x: 6.6, y: 6.6, radius: 0.72, mode: 'foot', label: 'Старый город' }, reward: 600 },
  { id: 'story-04-contact', chapter: 2, title: 'НЕЗНАКОМЕЦ', description: 'Подойди к человеку у центральной точки и нажми E, чтобы поговорить.', kind: 'interact', target: { x: 10.2, y: 1.8, radius: 0.9, mode: 'foot', label: 'Новый контакт' }, reward: 750 },
  { id: 'story-05-return', chapter: 2, title: 'ОБРАТНЫЙ ПУТЬ', description: 'Вернись к машине и доберись до стартового района. Первая глава завершится там.', kind: 'reach', target: { x: 8.4, y: 13.4, radius: 0.9, mode: 'car', label: 'Стартовый район' }, reward: 1000 },
  { id: 'brand-demo-cafe-sever', chapter: 3, title: 'ДЕМО: ЗАКАЗ ИЗ «СЕВЕРА»', description: 'Забери заказ у сотрудника вымышленной кофейни «Север». Затем отвези его через город и передай получателю. Это демонстрационный слот для будущего партнёра.', kind: 'interact', target: { x: 12, y: 8, radius: 0.95, mode: 'foot', label: 'Кофейня «Север» · демо' }, reward: 450, brand: { brandId: 'demo-cafe-sever', displayName: 'Кофейня «Север» (вымышленный пример)', status: 'fictional-demo', placement: 'mission' } },
  { id: 'brand-demo-delivery-drive', chapter: 3, title: 'ДОСТАВКА: ЧЕРЕЗ ГОРОД', description: 'Заказ у тебя. Садись в красную девятку и отвези его к получателю на другой стороне района.', kind: 'reach', target: { x: 14.3, y: 11.8, radius: 0.95, mode: 'car', label: 'Адрес доставки' }, reward: 650, brand: { brandId: 'demo-cafe-sever', displayName: 'Кофейня «Север» (вымышленный пример)', status: 'fictional-demo', placement: 'mission' } },
  { id: 'brand-demo-delivery-handoff', chapter: 3, title: 'ДОСТАВКА: ПЕРЕДАЧА', description: 'Ты на месте. Выйди из машины, подойди к получателю и передай заказ через диалог.', kind: 'interact', target: { x: 14.3, y: 11.8, radius: 0.9, mode: 'foot', label: 'Получатель заказа' }, reward: 950, brand: { brandId: 'demo-cafe-sever', displayName: 'Кофейня «Север» (вымышленный пример)', status: 'fictional-demo', placement: 'mission' } }
];
