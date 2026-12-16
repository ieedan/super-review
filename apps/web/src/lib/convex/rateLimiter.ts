import { RateLimiter, HOUR } from '@convex-dev/rate-limiter';
import { components } from './_generated/api';

// Enforced inside Convex functions (not the SvelteKit layer) so the limits
// survive any bypass of the Vercel layer.
export const rateLimiter = new RateLimiter(components.rateLimiter, {
	// In-app feedback. Submissions are anonymous, so the IP cap is the only real
	// defense and is tight; the global cap is a ceiling on a distributed flood,
	// sized so a genuine burst of reports after a bad release still lands.
	feedbackSubmitIp: { kind: 'fixed window', rate: 10, period: HOUR },
	feedbackSubmitGlobal: { kind: 'token bucket', rate: 300, period: HOUR, capacity: 60 }
});
