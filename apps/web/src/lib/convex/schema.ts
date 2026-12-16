import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
	// In-app feedback (bug reports, ideas, anything else) submitted from the
	// desktop app's feedback dialog. Open to anonymous submissions; spam is
	// bounded by the rate limiter.
	feedback: defineTable({
		category: v.union(v.literal('bug'), v.literal('idea'), v.literal('other')),
		title: v.string(),
		body: v.string(),
		// Optional reply-to the reporter typed in. Unverified, and absent for most
		// submissions; it is the only follow-up channel we have.
		email: v.optional(v.string()),
		// What the user was doing, when the report came from an error toast.
		// Every field is optional because the capture is best effort. Note that
		// `repo` and `branch` are the reporter's own names, so this row can carry
		// the name of a private repository.
		context: v.optional(
			v.object({
				action: v.optional(v.string()),
				tab: v.optional(v.string()),
				repo: v.optional(v.string()),
				branch: v.optional(v.string()),
				location: v.optional(v.string())
			})
		),
		// Client metadata, set by the desktop main process (not the renderer).
		appVersion: v.string(),
		platform: v.string(),
		osRelease: v.string(),
		arch: v.optional(v.string()),
		electronVersion: v.optional(v.string()),
		// Never written anymore: rows stored while the app was licensed carry
		// these, and Convex validates existing data against the schema on deploy.
		userId: v.optional(v.string()),
		licenseId: v.optional(v.string()),
		// Salted hash: enough to correlate a spam burst without storing an address.
		ipHash: v.optional(v.string()),
		createdAt: v.number()
	}).index('by_createdAt', ['createdAt'])
});
