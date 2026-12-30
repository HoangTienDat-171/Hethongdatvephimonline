import { queue } from "../../../../libs/shared/src/events";
import { expire } from "../repositories/seat";
export async function timer() {
  setInterval(() => expire().catch(console.error), 5000);
  return queue("expire", expire);
}
