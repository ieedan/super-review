// Interactive production setup for the Super Review web app.
//
// The counterpart to setup-dev.mjs. Where that one configures your personal
// Convex dev deployment and .env.local, this one configures the three places a
// real deployment reads from:
//
//   1. the Convex PRODUCTION deployment env      (`convex env set --prod`)
//   2. the Convex PREVIEW default env            (`convex env default --type preview`)
//      - copied into each preview deployment Vercel creates per branch, which
//        is the only way to configure them: they are made on demand and have no
//        stable name to target.
//   3. the VERCEL project env                    (production + preview targets)
//      - everything the SvelteKit server reads, including the Convex deploy keys
//        that let the build push functions.
//
// RESUMABLE: each step writes its result to its real destination as soon as it
// finishes, and on the next run a step is skipped when its output already
// exists. Pass --fresh to re-run every step, or --only <text> to redo just the
// steps whose title matches (e.g. `--only discord`).
//
// Run it from apps/web with `pnpm setup:prod`.
import { execSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	CONVEX_DEV,
	CONVEX_PREVIEW_DEFAULTS,
	CONVEX_PROD,
	FEEDBACK_BOT_PERMISSIONS,
	RELEASES_REPO,
	ask,
	askSecret,
	askYesNo,
	bold,
	convexDeploymentName,
	createPrompt,
	createStepRunner,
	cyan,
	describe,
	dim,
	findProjectRoot,
	generateSecret,
	getConvexEnv,
	green,
	heading,
	isRealSecret,
	listConvexEnvNames,
	parseSetupArgs,
	pressEnterToOpen,
	readEnvValue,
	setConvexEnv,
	verifyDiscordBot,
	verifyReleasesToken,
	yellow
} from './setup-shared.mjs';

// The production origin. The desktop app hard-codes this as DEFAULT_WEB_BASE
// (apps/desktop/src/main/web-base.ts), so changing it here means changing it
// there too.
const PRODUCTION_SITE_URL = 'https://superreview.dev';

// Vercel project settings the build depends on. This is a pnpm monorepo, so the
// project's Root Directory has to be apps/web AND "Include files outside of the
// Root Directory" has to be on, otherwise the workspace deps (@super-review/ui,
// @super-review/core) are not there to install.
const VERCEL_SETTINGS = [
	['Root Directory', 'apps/web'],
	['Include files outside root', 'enabled (needed for the pnpm workspace deps)'],
	['Framework Preset', 'SvelteKit'],
	['Build Command', 'pnpm vercel:deploy'],
	['Install Command', 'pnpm install'],
	['Node.js Version', '24.x']
];

// --- vercel cli ---------------------------------------------------------------

function vercelInstalled() {
	try {
		execSync('vercel --version', { stdio: ['ignore', 'ignore', 'ignore'] });
		return true;
	} catch {
		return false;
	}
}

function vercelLinked(projectRoot) {
	return existsSync(join(projectRoot, '.vercel', 'project.json'));
}

// `vercel link` pulls the project's development environment variables down and
// **overwrites .env.local with them**, which for this repo means replacing a
// working dev setup (Convex deployment, dev signing key, local secrets) with a
// file containing little more than a VERCEL_OIDC_TOKEN. Nothing warns you, and
// the values it clobbers are not all recoverable.
//
// So snapshot the file, link, and put it back.
function vercelLink(projectRoot) {
	const envLocalPath = join(projectRoot, '.env.local');
	const before = existsSync(envLocalPath) ? readFileSync(envLocalPath, 'utf8') : null;
	try {
		execSync('vercel link', { cwd: projectRoot, stdio: 'inherit' });
	} finally {
		if (before !== null && readFileSync(envLocalPath, 'utf8') !== before) {
			writeFileSync(envLocalPath, before);
			console.log(dim('  (restored .env.local, which `vercel link` had overwritten)'));
		}
	}
}

// Names of the variables already on the Vercel project for a target. Only used
// as a resume hint, so a parse miss just means a step re-runs; pushes go out
// with --force and are idempotent either way.
function vercelEnvNames(projectRoot, target) {
	try {
		const out = execSync(`vercel env ls ${target}`, {
			cwd: projectRoot,
			stdio: ['ignore', 'pipe', 'ignore']
		}).toString();
		return new Set([...out.matchAll(/^\s*([A-Z][A-Z0-9_]*)\s{2,}/gm)].map((m) => m[1]));
	} catch {
		return new Set();
	}
}

// Adds one variable to the Vercel project, overwriting any existing value for
// that target. The value goes in over stdin so it never reaches the shell
// history or the process list.
//
// The value is written WITHOUT a trailing newline, and trimmed: when stdin is a
// pipe rather than a TTY, `vercel env add` stores everything it reads, so a "\n"
// sent to mean "press enter" is stored as part of the value. EOF terminates the
// read on its own, so the newline is never needed.
function vercelEnvSet(projectRoot, name, value, target, { sensitive = false } = {}) {
	execSync(`vercel env add ${name} ${target} --force${sensitive ? ' --sensitive' : ''}`, {
		cwd: projectRoot,
		input: String(value).trim(),
		stdio: ['pipe', 'ignore', 'pipe'],
		timeout: 120_000
	});
}

// Variables that must never be readable again once stored. `--sensitive` means
// Vercel will not show or export the value, only overwrite it.
const SENSITIVE_VERCEL_VARS = new Set([
	'CONVEX_DEPLOY_KEY',
	'FUNCTION_SECRET',
	'IP_HASH_SALT',
	'GITHUB_RELEASES_TOKEN'
]);

function writeEnvFile(path, variables) {
	const body = Object.entries(variables)
		.filter(([, v]) => v !== undefined && v !== '')
		.map(([k, v]) => `${k}="${v}"`)
		.join('\n');
	writeFileSync(path, `${body}\n`, { mode: 0o600 });
}

// The generated .env.vercel.* files hold live secrets, so make sure git is
// ignoring them before they are written rather than after.
function ensureGitignored(repoRoot, pattern) {
	const gitignorePath = join(repoRoot, '.gitignore');
	if (!existsSync(gitignorePath)) return;
	const contents = readFileSync(gitignorePath, 'utf8');
	if (contents.split('\n').some((line) => line.trim() === pattern)) return;
	appendFileSync(gitignorePath, `${contents.endsWith('\n') ? '' : '\n'}${pattern}\n`);
	console.log(dim(`  Added "${pattern}" to .gitignore.`));
}

// --- main ---------------------------------------------------------------------

async function main() {
	const args = process.argv.slice(2);
	if (args.includes('--help') || args.includes('-h')) {
		console.log(`Super Review web production setup

Usage: pnpm setup:prod [--fresh] [--only <text>] [--skip-preview]

Configures the Convex production deployment, the Convex preview defaults, and
the Vercel project environment, then prints the deploy and post-deploy steps.

Resumable by default: re-running skips steps whose output already exists.

  --fresh, --no-resume   Re-run every step and overwrite existing values.
  --only <text>          Run only the steps whose title contains <text>, e.g.
                         \`--only discord\`.
  --skip-preview         Configure production only; leave the Convex preview
                         defaults and the Vercel preview env alone.
  --help, -h             Show this help.

Prerequisite: a Convex project (\`pnpm setup:dev\` or \`pnpm convex dev --once\`),
and the Vercel CLI logged in (\`vercel login\`).`);
		return;
	}

	const { fresh, only } = parseSetupArgs(args);
	const skipPreview = args.includes('--skip-preview');

	const projectRoot = findProjectRoot(dirname(fileURLToPath(import.meta.url)));
	const repoRoot = resolve(projectRoot, '../..');
	const envLocalPath = join(projectRoot, '.env.local');

	console.log(bold('Super Review web production setup'));
	if (only) console.log(dim(`(--only ${only}: running just the matching steps)`));
	else if (fresh) console.log(dim('(--fresh: re-running every step)'));
	else console.log(dim('(resumable: finished steps are skipped; pass --fresh to redo them)'));
	if (skipPreview) console.log(dim('(--skip-preview: production only)'));

	// The Convex CLI resolves `--prod` through the project recorded in
	// .env.local's CONVEX_DEPLOYMENT, so a dev setup has to have happened first.
	if (!existsSync(envLocalPath)) {
		console.error(
			'\nNo .env.local found, so there is no Convex project to find the production\n' +
				'deployment of. Run `pnpm setup:dev` (or `pnpm convex dev --once`) first.'
		);
		process.exit(1);
	}

	const deploymentName = convexDeploymentName(projectRoot, CONVEX_PROD);
	if (!deploymentName) {
		console.error(
			"\nCould not resolve this project's production deployment. Check that you are\n" +
				'logged in (`pnpm convex login`) and that .env.local has a CONVEX_DEPLOYMENT.'
		);
		process.exit(1);
	}
	const prodConvexUrl = `https://${deploymentName}.convex.cloud`;
	console.log(dim(`\nProduction Convex deployment: ${deploymentName}`));
	console.log(dim(`  ${prodConvexUrl}`));

	const prodNames = listConvexEnvNames(projectRoot, CONVEX_PROD);
	const previewNames = listConvexEnvNames(projectRoot, CONVEX_PREVIEW_DEFAULTS);
	const prodHas = (key) => prodNames.has(key);
	const previewHas = (key) => skipPreview || previewNames.has(key);

	const hasVercel = vercelInstalled();
	// Re-read after step 1, which is where linking happens: what is already on
	// the project is how the later steps tell whether they have run before.
	let linked = hasVercel && vercelLinked(projectRoot);
	let vercelProdNames = linked ? vercelEnvNames(projectRoot, 'production') : new Set();
	const vercelHas = (key) => vercelProdNames.has(key);
	const refreshVercelState = () => {
		linked = hasVercel && vercelLinked(projectRoot);
		vercelProdNames = linked ? vercelEnvNames(projectRoot, 'production') : new Set();
	};

	// Vercel-bound values go up the moment a step produces them, mirroring the
	// Convex writes right next to them.
	//
	// An earlier version batched them and pushed once at the end, which was
	// worse in both directions: quitting midway left Convex written and Vercel
	// empty (the exact mismatch batching was supposed to prevent), and on a
	// re-run the Convex-side steps report "already configured" and skip, so
	// nothing is collected and the push at the end has nothing to send. Values
	// like the deploy key and the signing key cannot be read back out of Convex,
	// so that state is not recoverable without redoing the step.
	//
	// Anything that cannot be pushed (no CLI, project not linked, a failed call)
	// is held here and written to .env.vercel.<target> at the end for a manual
	// dashboard import, so a value is never simply lost.
	const vercelPending = { production: {}, preview: {} };
	const vercelPushed = { production: [], preview: [] };

	const writeVercel = (target, vars) => {
		for (const [name, value] of Object.entries(vars)) {
			if (value === undefined || value === '') continue;
			if (linked) {
				try {
					vercelEnvSet(projectRoot, name, value, target, {
						sensitive: SENSITIVE_VERCEL_VARS.has(name)
					});
					vercelPushed[target].push(name);
					console.log(`  ${green('vercel')} ${name} ${dim(`(${target})`)}`);
					continue;
				} catch (error) {
					console.log(
						`  ${yellow('vercel')} ${name} ${dim(`(${target})`)}: ${
							error instanceof Error ? error.message.split('\n')[0] : error
						}`
					);
				}
			}
			vercelPending[target][name] = value;
		}
	};

	const forProduction = (vars) => writeVercel('production', vars);
	const forPreview = (vars) => {
		if (!skipPreview) writeVercel('preview', vars);
	};

	// Values already configured for dev, offered as defaults for the ones that
	// are genuinely the same in both (the Discord bot, the releases token). Read lazily so an unreachable dev deployment is not fatal.
	const devLocal = (key) => readEnvValue(readFileSync(envLocalPath, 'utf8'), key);
	const devConvex = (key) => getConvexEnv(projectRoot, key, CONVEX_DEV);

	let rl = createPrompt();
	const { step, matched } = createStepRunner({ fresh, only });

	// --- Step 1: Vercel project ------------------------------------------------
	await step(
		'Vercel project (link and settings)',
		() => linked,
		async () => {
			describe([
				'The site deploys to Vercel, and the Vercel build is what pushes the',
				'Convex functions (that is what `pnpm vercel:deploy` does: `convex deploy`',
				'with `--cmd` wrapping the Vite build).',
				'',
				`Create the project at ${cyan('https://vercel.com/new')} from this repo, then set:`,
				'',
				...VERCEL_SETTINGS.map(([label, value]) => `  ${bold(label.padEnd(28))} ${value}`),
				'',
				dim('Root Directory + "include files outside" are the two that bite: this is a'),
				dim('pnpm workspace and apps/web depends on @super-review/ui and'),
				dim('@super-review/core, which live outside apps/web.')
			]);
			if (!hasVercel) {
				console.log(
					yellow('  The Vercel CLI is not installed, so environment variables cannot be\n') +
						yellow('  pushed for you. Install it with `pnpm add -g vercel`, or this script\n') +
						yellow('  will write .env files you can import from the dashboard instead.')
				);
				return;
			}
			describe([
				bold('Link now if you possibly can.'),
				'Every later step pushes its Vercel values as it goes, and it can only do',
				'that against a linked project. Unlinked, they are written to',
				'.env.vercel.<target> files for you to import by hand instead.'
			]);
			await pressEnterToOpen(rl, 'https://vercel.com/new', 'Open Vercel');
			if (await askYesNo(rl, 'Link this directory to the Vercel project now?', true)) {
				try {
					vercelLink(projectRoot);
				} catch {
					console.log(dim('  Linking did not complete; you can re-run `vercel link` later.'));
				}
				refreshVercelState();
			}
			if (!vercelLinked(projectRoot)) {
				console.log(
					yellow('  Not linked. Setup continues, but nothing will reach Vercel directly;\n') +
						yellow('  you will get .env.vercel.production / .preview to import at the end.')
				);
			}
		}
	);

	// --- Step 2: Convex deploy keys --------------------------------------------
	await step(
		'Convex deploy keys (production and preview)',
		() => vercelHas('CONVEX_DEPLOY_KEY'),
		async () => {
			describe([
				'A deploy key is what lets the Vercel build push functions to Convex.',
				'Two different kinds:',
				'',
				`  ${bold('Production key')}  deploys to ${deploymentName}. Generate it under`,
				'                  Settings > URL & Deploy Key > Generate production deploy key.',
				`  ${bold('Preview key')}     creates a fresh preview deployment per branch, seeded`,
				'                  from the preview default env vars this script sets.',
				'                  Same page, "Generate preview deploy key".',
				'',
				dim('The preview key is optional: without it, preview builds have nowhere to'),
				dim('push and will fail, so leave it blank if you only want production.')
			]);
			await pressEnterToOpen(
				rl,
				`https://dashboard.convex.dev/d/${deploymentName}/settings`,
				'Open the Convex deployment settings'
			);
			const prodKey = await askSecret(rl, 'CONVEX_DEPLOY_KEY (production, prod:...)');
			rl = createPrompt();
			if (!prodKey) throw new Error('A production deploy key is required to deploy.');
			if (!prodKey.startsWith('prod:')) {
				console.log(
					yellow('  Warning: a production deploy key normally starts with "prod:".') +
						dim(' Continuing anyway.')
				);
			}
			forProduction({ CONVEX_DEPLOY_KEY: prodKey });

			if (skipPreview) return;
			const previewKey = await askSecret(
				rl,
				'CONVEX_DEPLOY_KEY (preview, preview:... or Enter to skip)'
			);
			rl = createPrompt();
			if (!previewKey) {
				console.log(dim('  Skipped. Preview builds will fail until a preview key is set.'));
				return;
			}
			forPreview({ CONVEX_DEPLOY_KEY: previewKey });
			console.log(green('  Collected both deploy keys.'));
		}
	);

	// --- Step 3: app secrets ----------------------------------------------------
	await step(
		'App secrets (FUNCTION_SECRET, IP_HASH_SALT)',
		() =>
			prodHas('FUNCTION_SECRET') &&
			vercelHas('FUNCTION_SECRET') &&
			vercelHas('IP_HASH_SALT') &&
			previewHas('FUNCTION_SECRET'),
		() => {
			describe([
				'FUNCTION_SECRET authorizes SvelteKit -> Convex calls, so the Vercel copy',
				'and the Convex copy must be identical. IP_HASH_SALT is Vercel-only.',
				'',
				dim('Production and preview get separate secrets on purpose: a value leaked'),
				dim('from a preview deployment then unlocks nothing in production.')
			]);
			// Reuse whatever production already has so a re-run cannot desynchronise
			// the two halves; only generate what is genuinely missing.
			const secretFor = (target) => {
				const existing = getConvexEnv(projectRoot, 'FUNCTION_SECRET', target);
				return isRealSecret(existing) && !fresh ? existing : generateSecret();
			};

			const functionSecret = secretFor(CONVEX_PROD);
			setConvexEnv(projectRoot, { FUNCTION_SECRET: functionSecret }, CONVEX_PROD);
			forProduction({ FUNCTION_SECRET: functionSecret, IP_HASH_SALT: generateSecret() });
			console.log(green('  Stored the production secrets.'));

			if (skipPreview) return;
			const previewFunctionSecret = secretFor(CONVEX_PREVIEW_DEFAULTS);
			setConvexEnv(
				projectRoot,
				{ FUNCTION_SECRET: previewFunctionSecret },
				CONVEX_PREVIEW_DEFAULTS
			);
			forPreview({ FUNCTION_SECRET: previewFunctionSecret, IP_HASH_SALT: generateSecret() });
			console.log(green('  Stored the preview secrets.'));
		}
	);

	// --- Step 4: GitHub releases token ------------------------------------------
	await step(
		'Desktop downloads (GITHUB_RELEASES_TOKEN)',
		() => vercelHas('GITHUB_RELEASES_TOKEN'),
		async () => {
			describe([
				`${RELEASES_REPO} is private, so /api/download and the update proxy need a`,
				'read-only token to resolve release assets. On the GitHub page:',
				'',
				`  ${bold('1)')} Token name        e.g. "Super Review downloads (production)"`,
				`  ${bold('2)')} Resource owner    ${bold(RELEASES_REPO.split('/')[0])}`,
				`  ${bold('3)')} Expiration        production tokens expire; put a reminder in`,
				'                       your calendar, downloads break the day it lapses',
				`  ${bold('4)')} Repository access "Only select repositories" -> ${bold(RELEASES_REPO)}`,
				`  ${bold('5)')} Permissions       ${cyan('Contents')} -> ${bold('Read-only')}`,
				`  ${bold('6)')} Generate token and copy it (starts with github_pat_)`,
				'',
				dim('The dev token works here too if it is scoped to the same repo; press'),
				dim('Enter to reuse it.')
			]);
			await pressEnterToOpen(
				rl,
				'https://github.com/settings/personal-access-tokens/new',
				'Create a fine-grained access token'
			);
			const devToken = devLocal('GITHUB_RELEASES_TOKEN');
			const token =
				(await askSecret(
					rl,
					`GITHUB_RELEASES_TOKEN (github_pat_..., Enter to ${devToken ? 'reuse the dev token' : 'skip'})`
				)) || devToken;
			rl = createPrompt();
			if (!token) {
				console.log(dim('  Skipped. Downloads return 503 until this is set.'));
				return;
			}
			await verifyReleasesToken(token);
			forProduction({ GITHUB_RELEASES_TOKEN: token });
			forPreview({ GITHUB_RELEASES_TOKEN: token });
			console.log(green('  Collected GITHUB_RELEASES_TOKEN.'));
		}
	);

	// --- Step 5: in-app feedback -------------------------------------------------
	await step(
		'In-app feedback notifications (Discord)',
		() => prodHas('FEEDBACK_BOT_TOKEN') && prodHas('FEEDBACK_CHANNEL_ID'),
		async () => {
			describe([
				'Feedback sent from the desktop app is stored in Convex and posted to a',
				'Discord channel, each report in its own thread. Point production at a',
				'different channel than dev so real reports do not land in test noise.',
				'',
				`  ${bold('1)')} ${cyan('https://discord.com/developers/applications')} -> New Application`,
				`  ${bold('2)')} ${cyan('Bot')} tab -> Reset Token -> copy it (it is shown once)`,
				`  ${bold('3)')} Paste it below; the scoped invite link is built from the token`,
				`  ${bold('4)')} In Discord: right-click the channel -> ${cyan('Copy Channel ID')}`,
				`     (needs ${bold('Settings > Advanced > Developer Mode')})`,
				'',
				dim('Skippable. Without both values feedback is still stored in the'),
				dim('`feedback` table, it is just logged to the Convex console.')
			]);
			const devBotToken = devConvex('FEEDBACK_BOT_TOKEN');
			await pressEnterToOpen(
				rl,
				'https://discord.com/developers/applications',
				'Open the Discord developer portal'
			);
			const botToken =
				(await askSecret(
					rl,
					`FEEDBACK_BOT_TOKEN (Enter to ${devBotToken ? 'reuse the dev bot' : 'skip'})`
				)) || devBotToken;
			rl = createPrompt();
			if (!botToken) {
				console.log(dim('  Skipped. Feedback will be logged to the Convex console instead.'));
				return;
			}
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
			setConvexEnv(
				projectRoot,
				{ FEEDBACK_BOT_TOKEN: botToken, FEEDBACK_CHANNEL_ID: channelId },
				CONVEX_PROD
			);
			console.log(green('  Stored FEEDBACK_BOT_TOKEN and FEEDBACK_CHANNEL_ID.'));
		}
	);

	// --- Step 6: report, and rescue anything that could not be pushed ----------
	//
	// Not a step(): the pushes already happened inline, so this only summarises
	// them and writes files for whatever could not go up. It has to run whenever
	// anything was produced, including under --only.
	const reportVercelEnv = () => {
		const pending = [
			['production', vercelPending.production],
			...(skipPreview ? [] : [['preview', vercelPending.preview]])
		].filter(([, vars]) => Object.keys(vars).length > 0);
		const pushed = vercelPushed.production.length + vercelPushed.preview.length;

		if (pending.length === 0 && pushed === 0) return;
		heading('Vercel environment variables');
		describe([
			'What the SvelteKit server itself reads. PUBLIC_CONVEX_URL is not in the',
			'list on purpose: `convex deploy` injects it into the build (that is what',
			'--cmd-url-env-var-name does in the vercel:deploy script).'
		]);

		if (pushed > 0) {
			console.log(green(`  ${pushed} variable(s) already pushed as the steps ran.`));
		}
		if (pending.length === 0) return;

		console.log(
			yellow(
				`  ${pending.reduce((n, [, v]) => n + Object.keys(v).length, 0)} variable(s) could not be pushed.`
			)
		);
		console.log(
			dim(
				vercelLinked(projectRoot)
					? '  The pushes failed; the values are written out below so none are lost.'
					: '  The project is not linked, so they are written out below instead.'
			)
		);

		ensureGitignored(repoRoot, '.env.vercel.*');
		for (const [target, vars] of pending) {
			writeEnvFile(join(projectRoot, `.env.vercel.${target}`), vars);
			console.log(`  ${green('wrote')} apps/web/.env.vercel.${target}`);
			for (const name of Object.keys(vars)) {
				console.log(`    ${name}${SENSITIVE_VERCEL_VARS.has(name) ? dim('  (sensitive)') : ''}`);
			}
		}
		console.log(
			dim('\n  Import them at Settings > Environment Variables > (...) > Import .env,\n') +
				dim('  picking the matching environment. Delete the files once a deploy has\n') +
				dim('  succeeded: a sensitive variable cannot be read back out of Vercel, so\n') +
				dim('  these are the only remaining copy of those values until then.')
		);
	};

	reportVercelEnv();

	rl.close();

	const onlyMatched = matched();
	if (only && onlyMatched === 0) {
		console.error(`\nNo step title matched "${only}", so nothing ran.`);
		console.error(dim('Try one of: vercel project, deploy keys, secrets, downloads, discord'));
		process.exit(1);
	}
	if (only) {
		console.log(`\n${green(bold(`Done (${onlyMatched} step${onlyMatched === 1 ? '' : 's'}).`))}`);
		return;
	}

	// --- what is left to do -------------------------------------------------------
	console.log(`\n${green(bold('Configuration complete.'))}`);

	console.log(`\n${bold('Deploy')}`);
	console.log('  Pushing to the default branch deploys through the Vercel Git integration.');
	console.log('  To deploy from here instead:');
	console.log(`    ${cyan('vercel --prod')}   ${dim('# from apps/web')}`);
	console.log(
		dim('  Either way the build runs `pnpm vercel:deploy`, which pushes the Convex\n') +
			dim('  functions with CONVEX_DEPLOY_KEY and then builds the site, so there is no\n') +
			dim('  separate `convex deploy` to remember.')
	);

	console.log(`\n${bold('Then, once it is live')}`);
	const checklist = [
		['Domain', `point ${PRODUCTION_SITE_URL.replace(/^https?:\/\//, '')} at the Vercel project`],
		['Downloads', `the buttons resolve through /api/download against ${RELEASES_REPO}`]
	];
	for (const [label, text] of checklist) {
		console.log(`  ${bold(label.padEnd(11))} ${text}`);
	}

	console.log(
		dim(
			'\nRe-run this script any time; finished steps are skipped. Use --only <text>\nto redo one thing.'
		)
	);
}

main().catch((error) => {
	console.error(`\n${error instanceof Error ? error.message : error}`);
	process.exit(1);
});
