import { customMutation } from 'convex-helpers/server/customFunctions';
import { v } from 'convex/values';
import { mutation } from './_generated/server';
import { env } from '../env.convex';
import { convexError, createConvexError } from './errors';

/** A mutation only our SvelteKit server can call: it must present FUNCTION_SECRET. */
export const secretMutation = customMutation(mutation, {
	args: { secret: v.string() },
	input: (ctx, args: { secret: string }) => {
		if (args.secret !== env.FUNCTION_SECRET) {
			throw createConvexError(convexError.InvalidSecretError());
		}
		return { ctx, args: {} };
	}
});
