import { bindings, defineConfig, triggers } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .env.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

export default defineConfig({
	worker: {
		name: "family-gifticon-app",
		compatibilityDate: "2026-11-01",
		compatibilityFlags: [
			"nodejs_compat",
			"global_fetch_strictly_public",
		],
		entrypoint: "./src/worker.ts",
		placement: {
			mode: "smart",
		},
		observability: {
			enabled: true,
		},
		triggers: [
			triggers.scheduled({
				schedule: "0 0 * * *",
			}),
		],
		env: {
			AI: bindings.ai(),
			VAPID_SUBJECT: bindings.text("https://github.com/ColdTbrew/family-gifticon-app"),
		},
	},
});
