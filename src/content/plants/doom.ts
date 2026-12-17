import type { PlantDef } from "../../core/types";
import { bomb } from "./behaviors";

const def: PlantDef = {
  id: "doom",
  name: "DOOM-SHROOM",
  cost: 125,
  cd: 120,
  hp: 300,
  page: 1,
  model: "doom",
  kind: "bomb",
  dmg: 3000,
  radius: 13.5,
  fuse: 1.5,
  crater: 300,
  craterSize: 3,
  behavior: bomb(),
};

export default def;
