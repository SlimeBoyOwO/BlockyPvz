import type { PlantDef } from "../../core/types";
import { producer } from "./behaviors";

const def: PlantDef = {
  id: "sun",
  name: "SUNFLOWER",
  cost: 50,
  cd: 5,
  hp: 300,
  page: 0,
  model: "sun",
  kind: "sun",
  rate: 12,
  first: 4,
  behavior: producer(),
};

export default def;
