import { app } from 'electron';

// The companion web app (update feed and feedback). Overridable only in dev so a
// packaged build can't be pointed at a rogue server via env.
const DEFAULT_WEB_BASE = 'https://superreview.dev';

export function webBase(): string {
	if (!app.isPackaged && process.env['SUPER_REVIEW_API_URL']) {
		return process.env['SUPER_REVIEW_API_URL'].replace(/\/$/, '');
	}
	return DEFAULT_WEB_BASE;
}
