import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

// R2 is not enabled on the account, so the incremental cache lives in KV.
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache
});
