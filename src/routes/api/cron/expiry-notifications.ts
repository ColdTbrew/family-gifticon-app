import { createFileRoute } from "@tanstack/react-router";
import { sendExpiryNotifications } from "@/lib/push/send-expiry-notifications";

function isAuthorizedCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return false;
  }

  return request.headers.get("authorization") === `Bearer ${secret}`;
}

async function handleCron(request: Request): Promise<Response> {
  if (!isAuthorizedCronRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await sendExpiryNotifications();
    return Response.json(summary);
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Failed to send expiry notifications."
      },
      { status: 500 }
    );
  }
}

export const Route = createFileRoute("/api/cron/expiry-notifications")({
  server: {
    handlers: {
      GET: ({ request }) => handleCron(request),
      POST: ({ request }) => handleCron(request)
    }
  }
});
