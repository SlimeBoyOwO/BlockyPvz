import type { SimRuntime } from '../sim/context';
import type { GameView } from '../render/views';

export let SIM: SimRuntime;
export let VIEW: GameView;

export function setRuntime(sim: SimRuntime, view: GameView) {
  SIM = sim;
  VIEW = view;
}
