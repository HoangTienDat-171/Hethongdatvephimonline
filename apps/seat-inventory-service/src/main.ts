import { sql, start } from "../../../libs/shared/src/utils";
import { timer } from "./consumers/expire";
import { schema } from "./entities/seat";
import { map } from "./controllers/seat-map.controller";
import { pos } from "./controllers/pos-sync.controller";
import { holdRoute } from "./controllers/seat-hold.controller";
import { confirm } from "./services/seat";
import { release } from "./repositories/seat";
async function main() {
  await sql(schema);
  await start({ map, pos, hold: holdRoute(await timer()), confirm, release });
}
main();
