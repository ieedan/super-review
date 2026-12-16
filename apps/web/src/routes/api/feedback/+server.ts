import { createHash } from 'node:crypto';
import { json, error } from '@sveltejs/kit';
import { ConvexHttpClient } from 'convex/browser';
import { ConvexError } from 'convex/values';
import { z } from 'zod';
import { api } from '$lib/convex/_generated/api';
import { env } from '$lib/env.server';
import type { RequestHandler } from './$types';

export const prerender = false;

const bodySchema = z.object({
	category: z.enum(['bug', 'idea', 'other']),
	title: z.string().trim().min(1).max(200),
	body: z.string().trim().min(1).max(10_000),
	email: z.string().trim().email().max(320).optional(),
	// Best-effort capture from an error toast. Every field is capped rather than
	// required: a malformed context should never cost us the report itself.
	context: z
		.object({
			action: z.string().max(200).optional(),
			tab: z.string().max(50).optional(),
			repo: z.string().max(200).optional(),
			branch: z.string().max(200).optional(),
			location: z.string().max(200).optional()
		})
		.optional(),
	appVersion: z.string().min(1),
	platform: z.string().min(1),
	osRelease: z.string().min(1),
	arch: z.string().max(30).optional(),
	electronVersion: z.string().max(30).optional()
});

function hashIp(ip: string): string {
	return createHash('sha256')
		.update(env.IP_HASH_SALT + ':' + ip)
		.digest('hex');
}

/**
 * In-app feedback from the desktop app. Anonymous; abuse is handled by the rate
 * limiter inside Convex.
 */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const parsed = bodySchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) throw error(400, 'invalid_request');

	const convex = new ConvexHttpClient(env.PUBLIC_CONVEX_URL);
	try {
		const { id } = await convex.mutation(api.feedback.submit, {
			...parsed.data,
			ipHash: hashIp(getClientAddress()),
			secret: env.FUNCTION_SECRET
		});
		return json({ ok: true, id });
	} catch (e) {
		// The desktop dialog keeps the user's typed text on a failure and shows the
		// message inline, so these map to whatever it can act on: back off, or fix
		// the input.
		const code = e instanceof ConvexError ? (e.data as { code?: string })?.code : undefined;
		if (code === 'RATE_LIMITED') throw error(429, 'rate_limited');
		if (code === 'INVALID_FEEDBACK') throw error(400, 'invalid_request');
		console.error('[feedback] submit failed:', e);
		throw error(503, 'feedback_unavailable');
	}
};
