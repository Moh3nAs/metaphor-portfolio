import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// The portfolio is fully static/SSG and has no ISR, on-demand revalidation or
// cache handlers, so the default dummy incremental cache is sufficient and no
// R2 bucket is needed.
export default defineCloudflareConfig({});
