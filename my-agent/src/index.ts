/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

import { getPostHog } from "./posthog";

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const posthog = getPostHog(env, ctx);
		try {
			posthog?.logger.info("worker request handled", { http_method: request.method });
			return new Response("Hello World!");
		} catch (err) {
			posthog?.logger.error("worker request failed", {
				http_method: request.method,
				error_name: err instanceof Error ? err.name : "UnknownError",
			});
			const distinctId = request.headers.get("X-POSTHOG-DISTINCT-ID") ?? crypto.randomUUID();
			posthog?.captureException(err, { distinctId });
			throw err;
		}
	},
} satisfies ExportedHandler<Env>;
