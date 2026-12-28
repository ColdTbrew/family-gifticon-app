import startHandler from "@tanstack/react-start/server-entry";

const CRON_PATH = "/api/cron/expiry-notifications";

type Env = CloudflareEnv & { CRON_SECRET?: string };

export default {
  fetch(request: Request) {
    return startHandler.fetch(request);
  },

  // Cron Trigger "0 0 * * *" (UTC) = 09:00 KST.
  async scheduled(controller: ScheduledController, env: Env, _ctx: ExecutionContext) {
    const secret = env.CRON_SECRET ?? process.env.CRON_SECRET;
    if (!secret) {
      console.error("expiry cron skipped: CRON_SECRET is not configured");
      return;
    }

    const request = new Request(`https://internal.invalid${CRON_PATH}`, {
      headers: { authorization: `Bearer ${secret}` }
    });
    const response = await startHandler.fetch(request);
    const body = await response.text();
    if (!response.ok) {
      throw new Error(`expiry cron failed (${response.status}): ${body.slice(0, 500)}`);
    }
    console.log(`expiry cron ok (${controller.cron}): ${body.slice(0, 500)}`);
  }
} satisfies ExportedHandler<Env>;
