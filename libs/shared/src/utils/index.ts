import "reflect-metadata";
import { Module, Controller, All, Req, Res } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Pool } from "pg";
import pino from "pino";
import { AsyncLocalStorage } from "node:async_hooks";
import { register, Histogram } from "prom-client";
export const e = process.env,
  log = pino(),
  id = () => crypto.randomUUID();
const trace = new AsyncLocalStorage<string>();
export function check(ok: any, msg = "Dữ liệu không hợp lệ", status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status });
}
export const pool = new Pool({
  host: "postgres",
  database: e.DB,
  user: e.DB,
  password: "demo_" + e.DB,
});
export const sql = async (q: string, v: any[] = [], c: any = pool) =>
  (await c.query(q, v)).rows;
export async function tx(fn: any) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await fn((q, v) => sql(q, v, c));
    await c.query("COMMIT");
    return result;
  } catch (err) {
    await c.query("ROLLBACK");
    throw err;
  } finally {
    c.release();
  }
}
export async function call(path: string, b: any) {
  let [host, op] = path.split("/");
  let r = await fetch("http://" + host + ":3000/" + op, {
    method: "POST",
    body: JSON.stringify(b),
    headers: {
      "content-type": "application/json",
      "x-trace-id": trace.getStore() || id(),
    },
    signal: AbortSignal.timeout(8000),
  });
  let data: any = await r.json();
  check(r.ok, data.error, r.status);
  return data;
}
const duration = new Histogram({
  name: "http_duration_seconds",
  help: "Request duration",
  labelNames: ["operation"],
});
export async function start(routes: any) {
  @Controller()
  class Api {
    @All("*path") serve(@Req() req: any, @Res() res: any) {
      const tid = req.headers["x-trace-id"] || id();
      return trace.run(tid, async () => {
        let op = req.path.slice(1);
        if (op === "health") return res.json({ ok: true });
        if (op === "metrics")
          return res.type(register.contentType).send(await register.metrics());
        const stop = duration.startTimer({
          operation: Object.hasOwn(routes, op) ? op : "other",
        });
        try {
          check(
            req.method === "POST" && Object.hasOwn(routes, op),
            "Không tìm thấy",
            404,
          );
          res.json(await routes[op](req.body || {}, req));
        } catch (err: any) {
          log.error({ tid, message: err.message });
          res
            .status(err.status || 503)
            .json({
              error: err.status
                ? err.message
                : "Dịch vụ tạm gián đoạn. Vui lòng thử lại.",
            });
        } finally {
          log.info({ tid, status: res.statusCode, seconds: stop() });
        }
      });
    }
  }
  @Module({ controllers: [Api] })
  class App {}
  await (await NestFactory.create(App)).listen(3000, "0.0.0.0");
}
