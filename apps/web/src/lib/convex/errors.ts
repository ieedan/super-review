import { ConvexError as ConvexErrorType } from 'convex/values';
import * as errf from 'errf';

export const convexError = errf.create({
	InvalidSecretError: {
		code: 'INVALID_SECRET_ERROR',
		message: 'Invalid secret'
	},
	RateLimited: {
		code: 'RATE_LIMITED',
		message: 'Rate limit exceeded',
		userMessage: 'Too many requests, please try again later'
	},
	InvalidFeedback: {
		code: 'INVALID_FEEDBACK',
		message: 'Feedback needs a title and a body',
		userMessage: 'Add a title and some details before sending.'
	}
});

export type AnyConvexError = errf.InferAnyError<typeof convexError>;

export function createConvexError(error: AnyConvexError): ConvexErrorType<never> {
	return new ConvexErrorType(error as never);
}
