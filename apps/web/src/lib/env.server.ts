import { createEnv } from '@t3-oss/env-core';
import { vercel } from '@t3-oss/env-core/presets-zod';
import { z } from 'zod';

// Every one of these values is a single-line secret or identifier, and a stray
// newline is easy to introduce (`vercel env add` stores the trailing newline it
// is piped), so trim them all here.
const line = () => z.string().trim();

export const env = createEnv({
	server: {
		// DO NOT REMOVE THIS DEFAULT VALUE. It will be replaced in the build process
		// z.url() already normalizes away stray whitespace, so this one needs no trim.
		PUBLIC_CONVEX_URL: z.url().default('{{CONVEX_URL_FROM_CLI}}'),
		// Shared secret authorizing SvelteKit -> Convex calls.
		FUNCTION_SECRET: line(),
		// Salt for hashing client IPs before they reach Convex (spam detection).
		IP_HASH_SALT: line(),
		// Read-only GitHub token used by /api/download and /api/update to resolve
		// release assets from the private repo. Contents: read is the only scope it
		// needs. Optional on purpose: without it only downloads break, and taking
		// the whole site down at boot over it would be a worse trade.
		GITHUB_RELEASES_TOKEN: line().optional()
	},
	emptyStringAsUndefined: true,
	runtimeEnv: process.env,
	extends: [vercel()]
});
