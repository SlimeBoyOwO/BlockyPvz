export type GameEvent =
  | { type: 'plant:planted'; plantId: number }
  | { type: 'plant:died'; plantId: number }
  | { type: 'zombie:spawned'; zombieId: number }
  | { type: 'zombie:died'; zombieId: number }
  | { type: 'sun:spawned'; sunId: number }
  | { type: 'sun:collected'; sunId: number; value: number; x: number; y: number; z: number }
  | { type: 'grave:spawned'; graveId: number }
  | { type: 'grave:died'; graveId: number }
  | { type: 'crater:spawned'; craterId: number }
  | { type: 'bone:thrown'; boneId: number }
  | { type: 'wave:start'; wave: number }
  | { type: 'special:start'; id: string; title: string; count: number }
  | { type: 'game:over'; wave: number }
  | { type: 'game:won' }
  | { type: 'level:rise'; level: number }
  | { type: 'level:title'; level: number };

type Handler<T> = (event: T) => void;

export class EventBus {
  private handlers = new Map<string, Set<Handler<any>>>();

  on<T extends GameEvent['type']>(type: T, fn: Handler<Extract<GameEvent, { type: T }>>): () => void {
    let set = this.handlers.get(type);
    if (!set) this.handlers.set(type, (set = new Set()));
    set.add(fn);
    return () => set!.delete(fn);
  }

  emit(event: GameEvent): void {
    const set = this.handlers.get(event.type);
    if (!set) return;
    for (const fn of set) fn(event);
  }

  clear(): void {
    this.handlers.clear();
  }
}
