import { bindings, defineConfig, triggers } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .env.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

// `cf deploy` replaces plain_text vars with the ones declared here (keep_vars is not
// supported by this config), so runtime vars set outside the repo are re-declared from
// the build environment. When unset (local builds), they are omitted.
const runtimeText = (name: string) => {
	const value = process.env[name]?.trim();
	return value ? bindings.text(value) : undefined;
};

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
			NEXT_PUBLIC_SUPABASE_URL: runtimeText("NEXT_PUBLIC_SUPABASE_URL"),
			NEXT_PUBLIC_VAPID_PUBLIC_KEY: runtimeText("NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
		},
	},
});
