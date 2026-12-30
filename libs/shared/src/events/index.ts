import amqp from "amqplib";
import { e, log } from "../utils";
export async function queue(name: string, handler?: any) {
  const conn = await amqp.connect("amqp://cinema:" + e.MQ_KEY + "@rabbit");
  conn.on("close", () => process.exit(1));
  const ch = await conn.createConfirmChannel();
  await ch.assertQueue(name, { durable: true });
  await ch.assertQueue(name + ".delay", {
    durable: true,
    deadLetterExchange: "",
    deadLetterRoutingKey: name,
  });
  if (handler) {
    await ch.prefetch(1);
    await ch.consume(name, async (m) => {
      try {
        await handler(JSON.parse(m.content.toString()));
        ch.ack(m);
      } catch (err) {
        log.error(err);
        setTimeout(() => ch.nack(m, false, true), 3000);
      }
    });
  }
  return async (obj: any, delay = 0) => {
    ch.sendToQueue(
      name + (delay ? ".delay" : ""),
      Buffer.from(JSON.stringify(obj)),
      { persistent: true, ...(delay ? { expiration: String(delay) } : {}) },
    );
    await ch.waitForConfirms();
  };
}
