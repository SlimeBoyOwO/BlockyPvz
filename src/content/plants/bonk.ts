import type { PlantDef } from "../../core/types";
import { bonk } from "./behaviors";

const def: PlantDef = {
  id: "bonk",
  name: "BONK CHOY",
  cost: 150,
  cd: 5,
  hp: 300,
  page: 2,
  model: "bonk",
  kind: "bonk",
  rate: 0.3,
  dmg: 20,
  reach: 4.0,
  behavior: bonk(),
};

export default def;
