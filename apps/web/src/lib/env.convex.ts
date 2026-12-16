// Environment for Convex functions.
//
// Read lazily via getters over `process.env` rather than validated eagerly:
// Convex's push-time module analysis runs in an isolate with NO environment
// variables, so an eager, throwing validator fails the push even though the vars
// are set on the deployment.

function str(name: string): string {
	return process.env[name] ?? '';
}

export const env = {
	get FUNCTION_SECRET() {
		return str('FUNCTION_SECRET');
	},
	// Discord bot that posts in-app feedback and opens a thread on each report.
	// Both are needed together; with either unset, feedback is still stored and
	// just logged to the Convex console instead of posted.
	//
	// A bot rather than an incoming webhook because opening a thread on a message
	// is POST /channels/{id}/messages/{id}/threads on the main REST API, which
	// only accepts a bot token.
	get FEEDBACK_BOT_TOKEN() {
		return str('FEEDBACK_BOT_TOKEN');
	},
	// Discord channel id the reports go to (right-click the channel > Copy
	// Channel ID, with Developer Mode on).
	get FEEDBACK_CHANNEL_ID() {
		return str('FEEDBACK_CHANNEL_ID');
	}
};
