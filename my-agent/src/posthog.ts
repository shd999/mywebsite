import { PostHog } from "posthog-node/edge";

interface PostHogEnv {
	POSTHOG_PROJECT_TOKEN?: string;
	POSTHOG_HOST?: string;
}

let warnedMissingConfig = false;

/**
 * Creates a PostHog client for one request. Workers isolates are short-lived and the edge
 * build has no background timers, so a client is created per request and its events are
 * sent through `ctx.waitUntil`. Returns `null` (a no-op) when PostHog is not configured,
 * so callers must use `posthog?.capture(...)`.
 */
export function getPostHog(env: PostHogEnv, ctx: ExecutionContext): PostHog | null {
	const token = env.POSTHOG_PROJECT_TOKEN;
	const host = env.POSTHOG_HOST;
	if (!token || !host) {
		if (!warnedMissingConfig) {
			warnedMissingConfig = true;
			const missing = !token ? "POSTHOG_PROJECT_TOKEN" : "POSTHOG_HOST";
			console.warn(
				`${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
			);
		}
		return null;
	}

	return new PostHog(token, {
		host,
		flushAt: 1,
		flushInterval: 0,
		requestTimeout: 2000,
		fetchRetryCount: 0,
		enableExceptionAutocapture: true,
		logs: { serviceName: "my-agent" },
		waitUntil: ctx.waitUntil.bind(ctx),
	});
}
