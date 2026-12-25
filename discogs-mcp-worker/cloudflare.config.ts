import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "discogs-mcp",
		compatibilityDate: "2026-12-17",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint,
		observability: {
			enabled: false,
		},
		env: {
			DISCOGS_TOKEN: bindings.secret(),
			MCP_BEARER_TOKEN: bindings.secret(),
		},
	},
});
