import type { PlantDef } from "../../core/types";
import { shooter } from "./behaviors";

export const boomerang: PlantDef = {
  id: "boomerang",
  name: "BOOMERANG",
  cost: 175,
  cd: 5,
  hp: 300,
  page: 2,
  model: "boomerang",
  kind: "shoot",
  rate: 1.65,
  dmg: 25,
  behavior: shooter(),
};
export const sniper: PlantDef = {
  id: "sniper",
  name: "SNIPER PEA",
  cost: 500,
  cd: 90,
  hp: 300,
  page: 5,
  model: "sniper",
  kind: "shoot",
  rate: 4,
  dmg: 400,
  shots: 1,
  behavior: shooter(),
};
