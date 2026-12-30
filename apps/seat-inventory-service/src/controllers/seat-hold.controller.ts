import { reserve } from "../services/seat";
import { release } from "../repositories/seat";
import { call } from "../../../../libs/shared/src/utils";
import { HOLD_MS } from "../../../../libs/shared/src/constants";
export const holdRoute = (send) => async (b) => {
  let r = await reserve(b);
  try {
    await send(r, HOLD_MS);
    return await call("booking/create", r);
  } catch (err) {
    await release(r);
    throw err;
  }
};
