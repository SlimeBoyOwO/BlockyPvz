import type { PlantDef } from "../../core/types";
import { producer } from "./behaviors";

const def: PlantDef = {
  id: "sunshroom",
  name: "SUN-SHROOM",
  cost: 25,
  cd: 7.5,
  hp: 300,
  page: 1,
  model: "sunshroom",
  kind: "sun",
  rate: 12,
  first: 4,
  val: 15,
  val2: 25,
  grow: 45,
  behavior: producer(),
};

export default def;
