import { v } from 'convex/values';
import { secretMutation } from './utils';
import { internal } from './_generated/api';
import { rateLimiter } from './rateLimiter';
import { convexError, createConvexError } from './errors';

// Caps mirroring the desktop dialog's own limits, enforced here too so a
// modified client can't store an unbounded blob.
const MAX_TITLE = 200;
const MAX_BODY = 10_000;
const MAX_EMAIL = 320;

const contextValidator = v.object({
	action: v.optional(v.string()),
	tab: v.optional(v.string()),
	repo: v.optional(v.string()),
	branch: v.optional(v.string()),
	location: v.optional(v.string())
});

/**
 * Called by POST /api/feedback (secret-authed). Stores one feedback submission
 * and schedules the Discord notification.
 */
export const submit = secretMutation({
	args: {
		category: v.union(v.literal('bug'), v.literal('idea'), v.literal('other')),
		title: v.string(),
		body: v.string(),
		email: v.optional(v.string()),
		context: v.optional(contextValidator),
		appVersion: v.string(),
		platform: v.string(),
		osRelease: v.string(),
		arch: v.optional(v.string()),
		electronVersion: v.optional(v.string()),
		ipHash: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		if (args.ipHash) {
			const ip = await rateLimiter.limit(ctx, 'feedbackSubmitIp', { key: args.ipHash });
			if (!ip.ok) throw createConvexError(convexError.RateLimited());
		}
		const global = await rateLimiter.limit(ctx, 'feedbackSubmitGlobal');
		if (!global.ok) throw createConvexError(convexError.RateLimited());

		const title = args.title.trim().slice(0, MAX_TITLE);
		const body = args.body.trim().slice(0, MAX_BODY);
		if (!title || !body) throw createConvexError(convexError.InvalidFeedback());

		const id = await ctx.db.insert('feedback', {
			category: args.category,
			title,
			body,
			email: args.email?.trim().slice(0, MAX_EMAIL) || undefined,
			context: args.context,
			appVersion: args.appVersion,
			platform: args.platform,
			osRelease: args.osRelease,
			arch: args.arch,
			electronVersion: args.electronVersion,
			ipHash: args.ipHash,
			createdAt: Date.now()
		});

		// After the write commits, so a webhook outage never loses the feedback.
		await ctx.scheduler.runAfter(0, internal.notify.postFeedback, {
			feedbackId: id,
			category: args.category,
			title,
			body,
			email: args.email?.trim() || undefined,
			context: args.context,
			appVersion: args.appVersion,
			platform: args.platform,
			osRelease: args.osRelease,
			arch: args.arch,
			electronVersion: args.electronVersion
		});

		return { id };
	}
});
