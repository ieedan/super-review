// Interactive dev setup for the Super Review web app (downloads and in-app
// feedback). It generates the shared secrets, prompts for the releases token and
// the Discord bot, and writes the SvelteKit .env.local and the Convex deployment
// env.
//
// RESUMABLE: each step writes its result to its real destination (.env.local or
// the Convex deployment env) as soon as it finishes, and on the next run a step
// is skipped when its output already exists. Pass --fresh (alias --no-resume) to
// re-run every step and overwrite existing values, or --only <text> to redo just
// the steps whose title matches (e.g. `--only discord`).
//
// Prerequisite: run `pnpm convex dev --once` first so .env.local exists with a
// PUBLIC_CONVEX_URL. Run this from apps/web with `pnpm setup:dev`.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	CONVEX_DEV,
	FEEDBACK_BOT_PERMISSIONS,
	RELEASES_REPO,
	ask,
	askSecret,
	bold,
	createPrompt,
	createStepRunner,
	cyan,
	describe,
	dim,
	findProjectRoot,
	generateSecret,
	green,
	isRealSecret,
	listConvexEnvNames,
	parseSetupArgs,
	pressEnterToOpen,
	readEnvValue,
	setConvexEnv,
	upsertEnvLocal,
	verifyDiscordBot,
	verifyReleasesToken
} from './setup-shared.mjs';

// --- main --------------------------------------------------------------------

async function main() {
	const args = process.argv.slice(2);
	if (args.includes('--help') || args.includes('-h')) {
		console.log(`Super Review web dev setup

Usage: pnpm setup:dev [--fresh] [--only <text>]

Resumable by default: re-running skips steps whose output already exists
(values already in .env.local or on the Convex deployment).

  --fresh, --no-resume   Re-run every step and overwrite existing values.
  --only <text>          Run only the steps whose title contains <text>, and
                         re-run them even if already configured. Use this to
                         redo one thing without touching the rest, e.g.
                         \`--only discord\` to re-enter the bot token.
  --help, -h             Show this help.

Prerequisite: run \`pnpm convex dev --once\` first.`);
		return;
	}
	// `--fresh`, and `--only discord` / `--only=discord`
	const { fresh, only } = parseSetupArgs(args);

	const projectRoot = findProjectRoot(dirname(fileURLToPath(import.meta.url)));
	const envLocalPath = join(projectRoot, '.env.local');

	console.log(bold('Super Review web dev setup'));
	if (only) console.log(dim(`(--only ${only}: running just the matching steps)`));
	else if (fresh) console.log(dim('(--fresh: re-running every step)'));
	else console.log(dim('(resumable: finished steps are skipped; pass --fresh to redo them)'));

	if (!existsSync(envLocalPath)) {
		console.error(
			'\nNo .env.local found. Run `pnpm convex dev --once` first to create a Convex project.'
		);
		process.exit(1);
	}

	const convexUrl = readEnvValue(readFileSync(envLocalPath, 'utf8'), 'PUBLIC_CONVEX_URL');
	if (!convexUrl) {
		console.error(
			'\nPUBLIC_CONVEX_URL is missing from .env.local. Run `pnpm convex dev --once` first.'
		);
		process.exit(1);
	}

	const localValue = (key) => readEnvValue(readFileSync(envLocalPath, 'utf8'), key);
	const convexNames = listConvexEnvNames(projectRoot, CONVEX_DEV);
	const convexHas = (key) => convexNames.has(key);
	let rl = createPrompt();

	const { step, matched } = createStepRunner({ fresh, only });

	// --- Step 1: app secrets --------------------------------------------------
	await step(
		'App secrets (FUNCTION_SECRET, IP_HASH_SALT)',
		() =>
			isRealSecret(localValue('FUNCTION_SECRET')) &&
			isRealSecret(localValue('IP_HASH_SALT')) &&
			convexHas('FUNCTION_SECRET'),
		() => {
			// Reuse a REAL secret already written locally so re-runs stay stable (the
			// SvelteKit and Convex copies of FUNCTION_SECRET must match), but
			// regenerate if the current value is empty or a placeholder.
			const existingFn = localValue('FUNCTION_SECRET');
			const existingSalt = localValue('IP_HASH_SALT');
			const functionSecret = isRealSecret(existingFn) ? existingFn : generateSecret();
			const ipHashSalt = isRealSecret(existingSalt) ? existingSalt : generateSecret();
			upsertEnvLocal(projectRoot, 'FUNCTION_SECRET', functionSecret);
			upsertEnvLocal(projectRoot, 'IP_HASH_SALT', ipHashSalt);
			setConvexEnv(projectRoot, { FUNCTION_SECRET: functionSecret });
			console.log(green('  Generated and stored FUNCTION_SECRET and IP_HASH_SALT.'));
		}
	);

	// --- Step 2: GitHub releases token ----------------------------------------
	await step(
		'Desktop downloads (GITHUB_RELEASES_TOKEN)',
		() => isRealSecret(localValue('GITHUB_RELEASES_TOKEN')),
		async () => {
			describe([
				'The releases repo is private, so the download buttons go',
				'through /api/download, which needs a read-only token to look up the',
				'latest release asset. On the GitHub page:',
				'',
				`  ${bold('1)')} Token name        anything, e.g. "Super Review downloads (dev)"`,
				`  ${bold('2)')} Resource owner    ${bold(RELEASES_REPO.split('/')[0])}`,
				`  ${bold('3)')} Expiration        your call; you'll re-run this script to rotate`,
				`  ${bold('4)')} Repository access "Only select repositories" -> ${bold(RELEASES_REPO)}`,
				`  ${bold('5)')} Permissions       expand "Repository permissions", set`,
				`                       ${cyan('Contents')} to ${bold('Read-only')}`,
				'                       (leave everything else at "No access")',
				`  ${bold('6)')} Click "Generate token" and copy it (starts with github_pat_)`,
				'',
				dim('Skip by pressing Enter at the prompt; only downloads break without it.')
			]);
			await pressEnterToOpen(
				rl,
				'https://github.com/settings/personal-access-tokens/new',
				'Create a fine-grained access token'
			);
			const token = await askSecret(rl, 'GITHUB_RELEASES_TOKEN (github_pat_..., or Enter to skip)');
			rl = createPrompt();
			if (!token) {
				console.log(dim('  Skipped. Downloads will return 503 until this is set.'));
				return;
			}
			upsertEnvLocal(projectRoot, 'GITHUB_RELEASES_TOKEN', token);
			console.log(green('  Stored GITHUB_RELEASES_TOKEN.'));
			// Check it against the real endpoint now rather than letting a bad
			// scope surface later as a mystery 502 on a download click.
			await verifyReleasesToken(token);
		}
	);

	// --- Step 3: in-app feedback bot --------------------------------------
	await step(
		'In-app feedback notifications (Discord)',
		() => convexHas('FEEDBACK_BOT_TOKEN') && convexHas('FEEDBACK_CHANNEL_ID'),
		async () => {
			describe([
				'Feedback sent from the desktop app is stored in Convex and posted to a',
				'Discord channel so you see it without checking a dashboard. Each report',
				'also gets its own thread, so discussion of one stays attached to it.',
				'',
				'This is a bot rather than a channel webhook: opening a thread on a',
				'message is only possible with a bot token, and once you need a bot for',
				'that it may as well post the message too. One credential, not two.',
				'',
				`  ${bold('1)')} ${cyan('https://discord.com/developers/applications')} -> New Application`,
				`  ${bold('2)')} ${cyan('Bot')} tab -> Reset Token -> copy it (it is shown once)`,
				`  ${bold('3)')} Paste it below. The invite link is built for you from the token,`,
				'     already scoped to the permissions it needs, and opened next.',
				`  ${bold('4)')} In Discord: right-click the target channel -> ${cyan('Copy Channel ID')}`,
				`     (needs ${bold('Settings > Advanced > Developer Mode')} turned on)`,
				'',
				dim('Skippable with Enter. Without both values feedback is still stored in'),
				dim('the `feedback` table, it is just logged to the Convex console.')
			]);
			await pressEnterToOpen(
				rl,
				'https://discord.com/developers/applications',
				'Open the Discord developer portal'
			);
			const botToken = await askSecret(rl, 'FEEDBACK_BOT_TOKEN (or Enter to skip)');
			rl = createPrompt();
			if (!botToken) {
				console.log(dim('  Skipped. Feedback will be logged to the Convex console instead.'));
				return;
			}
			// Check it now rather than letting a mistyped token surface later as
			// feedback that silently never reaches the channel. The id it returns is
			// the application id, so the invite URL needs nothing else from you.
			const appId = await verifyDiscordBot(botToken);
			if (appId) {
				await pressEnterToOpen(
					rl,
					`https://discord.com/api/oauth2/authorize?${new URLSearchParams({
						client_id: appId,
						scope: 'bot',
						permissions: FEEDBACK_BOT_PERMISSIONS
					})}`,
					'Add the bot to your server'
				);
			}

			const channelId = await ask(rl, 'FEEDBACK_CHANNEL_ID (or Enter to skip)');
			if (!channelId) {
				console.log(dim('  Skipped. Feedback will be logged to the Convex console instead.'));
				return;
			}

			setConvexEnv(projectRoot, {
				FEEDBACK_BOT_TOKEN: botToken,
				FEEDBACK_CHANNEL_ID: channelId
			});
			console.log(green('  Stored FEEDBACK_BOT_TOKEN and FEEDBACK_CHANNEL_ID.'));
		}
	);

	rl.close();

	// A typo in --only would otherwise look like a clean run that did nothing.
	const onlyMatched = matched();
	if (only && onlyMatched === 0) {
		console.error(`\nNo step title matched "${only}", so nothing ran.`);
		console.error(dim('Try one of: secrets, downloads, discord'));
		process.exit(1);
	}

	if (only) {
		console.log(`\n${green(bold(`Done (${onlyMatched} step${onlyMatched === 1 ? '' : 's'}).`))}`);
		return;
	}

	console.log(`\n${green(bold('Setup complete.'))}`);
	console.log('\nNext: start everything with the bizi task runner:');
	console.log(`  ${cyan('bizi')}    ${dim('# runs the dev group: web + desktop')}`);
	console.log('\nOr run them individually:');
	console.log(`  ${cyan('pnpm dev:web')}      ${dim('# Convex + SvelteKit')}`);
	console.log(`  ${cyan(`SUPER_REVIEW_API_URL=http://localhost:5173 pnpm dev:desktop`)}`);
	console.log(
		dim('\nRe-run this script any time; finished steps are skipped. Use --fresh to redo them.')
	);
}

main().catch((error) => {
	console.error(`\n${error instanceof Error ? error.message : error}`);
	process.exit(1);
});
