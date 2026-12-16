// Shared plumbing for the setup scripts (`setup-dev.mjs`, `setup-prod.mjs`):
// terminal helpers, prompts, secret generation, and the Convex IO both of them
// need.
//
// The two scripts differ only in *where* values go (a personal dev deployment
// and .env.local, versus the production deployment, the preview defaults, and
// the Vercel project), so everything that is not target-specific lives here.
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

// --- small terminal helpers --------------------------------------------------

const ESC = '\x1b[';
export const bold = (s) => `${ESC}1m${s}${ESC}0m`;
export const dim = (s) => `${ESC}2m${s}${ESC}0m`;
export const green = (s) => `${ESC}32m${s}${ESC}0m`;
export const yellow = (s) => `${ESC}33m${s}${ESC}0m`;
export const cyan = (s) => `${ESC}36m${s}${ESC}0m`;

export function heading(title) {
	console.log(`\n${bold(title)}`);
}

// Prints a multi-line description block for a complicated step so you know
// exactly what to do before being prompted.
export function describe(lines) {
	for (const line of lines) console.log(`  ${line}`);
	console.log('');
}

export function findProjectRoot(start) {
	let dir = start;
	while (dir !== dirname(dir)) {
		if (existsSync(join(dir, 'convex.json')) && existsSync(join(dir, 'package.json'))) {
			return dir;
		}
		dir = dirname(dir);
	}
	throw new Error('Could not find project root (expected convex.json and package.json).');
}

export function generateSecret() {
	return randomBytes(32).toString('base64');
}

export function createPrompt() {
	return readline.createInterface({ input, output });
}

export async function ask(rl, question, defaultValue) {
	const suffix = defaultValue ? ` (${defaultValue})` : '';
	const answer = (await rl.question(`${question}${suffix}: `)).trim();
	return answer || defaultValue || '';
}

export async function askYesNo(rl, question, defaultYes = true) {
	const suffix = defaultYes ? ' [Y/n]' : ' [y/N]';
	const answer = (await rl.question(`${question}${suffix}: `)).trim().toLowerCase();
	if (!answer) return defaultYes;
	return answer === 'y' || answer === 'yes';
}

function askSecretRaw(question) {
	return new Promise((resolvePromise, reject) => {
		output.write(`${question}: `);
		const wasRaw = input.isRaw ?? false;
		input.setRawMode(true);
		input.resume();
		input.setEncoding('utf8');
		let value = '';
		const cleanup = () => {
			input.setRawMode(wasRaw);
			input.off('data', onData);
		};
		const onData = (chunk) => {
			for (const char of chunk) {
				// Enter / Ctrl-D: submit.
				if (char === '\r' || char === '\n' || char === '\u0004') {
					cleanup();
					output.write('\n');
					resolvePromise(value);
					return;
				}
				// Ctrl-C: cancel.
				if (char === '\u0003') {
					cleanup();
					output.write('\n');
					reject(new Error('Setup cancelled.'));
					return;
				}
				// Backspace / Delete.
				if (char === '\u007f' || char === '\b') {
					if (value.length > 0) {
						value = value.slice(0, -1);
						output.write('\b \b');
					}
					continue;
				}
				value += char;
				output.write('*');
			}
		};
		input.on('data', onData);
	});
}

// Reads a value without echoing it. Closes the readline interface first because
// raw mode and readline fight over stdin; callers re-create it afterwards with
// `rl = createPrompt()`.
export async function askSecret(rl, question) {
	rl.close();
	await new Promise((r) => setImmediate(r));
	const value = (await askSecretRaw(question)).trim();
	return value;
}

export function openUrl(url) {
	const command =
		process.platform === 'darwin'
			? `open "${url}"`
			: process.platform === 'win32'
				? `start "" "${url}"`
				: `xdg-open "${url}"`;
	try {
		execSync(command, { stdio: 'ignore' });
	} catch {
		console.log(dim(`  (could not open a browser; visit: ${url})`));
	}
}

export async function pressEnterToOpen(rl, url, label) {
	const answer = (await rl.question(`${label} ${dim('(Enter to open, s to skip)')}: `))
		.trim()
		.toLowerCase();
	if (answer !== 's' && answer !== 'skip') openUrl(url);
}

// --- env file io -------------------------------------------------------------

export function readEnvValue(envText, key) {
	const match = envText.match(new RegExp(`^${key}=(.*)$`, 'm'));
	if (!match) return null;
	return match[1].replace(/^["']|["']$/g, '').trim();
}

export function upsertEnvLocal(projectRoot, key, value) {
	const envPath = join(projectRoot, '.env.local');
	const line = `${key}="${value}"`;
	const existing = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
	const pattern = new RegExp(`^${key}=.*$`, 'm');
	const updated = existing
		? pattern.test(existing)
			? existing.replace(pattern, line)
			: `${existing.replace(/\n?$/, '\n')}${line}\n`
		: `${line}\n`;
	writeFileSync(envPath, updated);
}

// A generated secret that's actually usable: long enough and not an empty or
// angle-bracket placeholder (e.g. "<random-32+>") copied in from .env.example.
export const isRealSecret = (v) => !!v && v.length >= 16 && !v.includes('<') && !v.includes('>');

// --- convex deployment targets ------------------------------------------------

// Which set of Convex environment variables a call reads or writes. Convex has
// per-deployment variables (dev, prod) and project-level *defaults* that are
// copied into each new deployment of a type - which is the only way to
// configure preview deployments, since they are created on demand by CI and
// have no stable name to target.
export const CONVEX_DEV = { label: 'dev deployment', args: '' };
export const CONVEX_PROD = { label: 'production deployment', args: '--prod' };
export const CONVEX_PREVIEW_DEFAULTS = {
	label: 'preview defaults',
	defaults: true,
	type: 'preview'
};

function convexEnvCommand(target, sub) {
	if (target.defaults) return `env default ${sub} --type ${target.type}`;
	return `env ${sub}${target.args ? ` ${target.args}` : ''}`;
}

export function setConvexEnv(projectRoot, variables, target = CONVEX_DEV) {
	const entries = Object.entries(variables).filter(([, v]) => v !== undefined && v !== '');
	if (entries.length === 0) return;
	const tempDir = mkdtempSync(join(tmpdir(), 'convex-setup-'));
	const envFile = join(tempDir, 'convex.env');
	try {
		writeFileSync(envFile, `${entries.map(([k, v]) => `${k}=${v}`).join('\n')}\n`);
		execSync(`pnpm convex ${convexEnvCommand(target, 'set')} --from-file "${envFile}" --force`, {
			cwd: projectRoot,
			stdio: 'inherit'
		});
	} finally {
		rmSync(tempDir, { recursive: true, force: true });
	}
}

// Names of the variables already set on a deployment (or in a type's defaults).
// Used to detect which steps are already done (resume). Returns an empty set if
// the deployment can't be reached yet.
export function listConvexEnvNames(projectRoot, target = CONVEX_DEV) {
	try {
		const out = execSync(`pnpm convex ${convexEnvCommand(target, 'list')} --names-only`, {
			cwd: projectRoot,
			stdio: ['ignore', 'pipe', 'ignore']
		}).toString();
		return new Set(
			out
				.split('\n')
				.map((l) => l.trim())
				.filter(Boolean)
		);
	} catch {
		return new Set();
	}
}

// Reads one variable's value back off a deployment. Returns null when it isn't
// set or the deployment can't be reached, so callers can fall back to asking.
export function getConvexEnv(projectRoot, name, target = CONVEX_DEV) {
	try {
		const out = execSync(`pnpm convex ${convexEnvCommand(target, 'get')} ${name}`, {
			cwd: projectRoot,
			stdio: ['ignore', 'pipe', 'ignore']
		})
			.toString()
			.trim();
		return out || null;
	} catch {
		return null;
	}
}

// The deployment name behind `--prod` (or any other target). The dashboard
// command prints https://dashboard.convex.dev/d/<name>, which is the only
// first-class way to learn it; the name is what the deployment's .convex.cloud
// and .convex.site URLs are built from.
export function convexDeploymentName(projectRoot, target = CONVEX_PROD) {
	try {
		const out = execSync(`pnpm convex dashboard ${target.args ?? ''} --no-open`, {
			cwd: projectRoot,
			stdio: ['ignore', 'pipe', 'ignore']
		})
			.toString()
			.trim();
		const match = out.match(/dashboard\.convex\.dev\/d\/([a-z0-9-]+)/i);
		return match ? match[1] : null;
	} catch {
		return null;
	}
}

// --- shared constants ---------------------------------------------------------

// Repo the desktop releases are published to. Mirrors REPO in src/lib/releases.ts
// and the `publish` block in apps/desktop/electron-builder.yml.
export const RELEASES_REPO = 'ieedan/super-review';

// Everything the feedback bot needs and nothing more: VIEW_CHANNEL (1<<10),
// SEND_MESSAGES (1<<11), EMBED_LINKS (1<<14), CREATE_PUBLIC_THREADS (1<<35).
// Note 2**35 rather than 1<<35: `<<` is a 32-bit operator in JS, so 1<<35
// silently wraps to 8. EMBED_LINKS is in there because without it a bot's rich
// embed is stripped to an empty message.
export const FEEDBACK_BOT_PERMISSIONS = String((1 << 10) + (1 << 11) + (1 << 14) + 2 ** 35);

// --- credential verification --------------------------------------------------

// Confirm a releases token can actually read the repo's releases. Never throws:
// a bad token shouldn't abort setup, it should just tell you what's wrong.
export async function verifyReleasesToken(token) {
	try {
		const res = await fetch(`https://api.github.com/repos/${RELEASES_REPO}/releases/latest`, {
			headers: {
				authorization: `Bearer ${token}`,
				accept: 'application/vnd.github+json',
				'x-github-api-version': '2022-11-28'
			}
		});
		if (res.ok) {
			const release = await res.json();
			console.log(green(`  Verified: can read releases (latest is ${release.tag_name}).`));
			return;
		}
		if (res.status === 404) {
			console.log(
				dim(
					`  Warning: got 404 for ${RELEASES_REPO}. Either the token doesn't grant access\n` +
						'  to that repo (check Contents: Read-only), or no release is published yet.'
				)
			);
			return;
		}
		if (res.status === 401) {
			console.log(dim('  Warning: GitHub rejected the token (401). It may be mistyped.'));
			return;
		}
		console.log(dim(`  Warning: GitHub returned ${res.status} when checking the token.`));
	} catch {
		console.log(dim('  Could not reach GitHub to verify the token; skipping the check.'));
	}
}

// Confirms the bot token is valid by asking Discord who it belongs to, and
// returns the bot's id (which for a bot user IS the application id, so the
// invite URL can be built without asking for a client id separately).
//
// A valid token does NOT prove the bot is in your server or can see the target
// channel; a wrong invite shows up as a 403 in the Convex logs on the first
// report.
export async function verifyDiscordBot(token) {
	try {
		const res = await fetch('https://discord.com/api/v10/users/@me', {
			headers: { authorization: `Bot ${token}` }
		});
		if (res.ok) {
			const me = await res.json().catch(() => ({}));
			console.log(
				green(`  Verified: bot token is valid${me.username ? ` (${me.username})` : ''}.`)
			);
			return me.id ?? null;
		}
		if (res.status === 401) {
			console.log(dim('  Warning: Discord rejected the bot token (401). It may be mistyped.'));
			return null;
		}
		console.log(dim(`  Warning: Discord returned ${res.status} when checking the bot token.`));
		return null;
	} catch {
		console.log(dim('  Could not reach Discord to verify the bot token; skipping the check.'));
		return null;
	}
}

// --- step runner --------------------------------------------------------------

// Builds the `step(title, isDone, run)` helper both scripts drive their flow
// with. A step runs unless (not fresh) and it's already done. With --only, just
// the matching steps run and the "already configured" check is bypassed for
// them, so you can redo one step in isolation. `matched()` reports how many
// steps --only actually selected, so a typo doesn't look like a clean run.
export function createStepRunner({ fresh = false, only = null } = {}) {
	let onlyMatched = 0;
	const step = async (title, isDone, run) => {
		if (only) {
			if (!title.toLowerCase().includes(only)) return;
			onlyMatched++;
			heading(title);
			await run();
			return;
		}
		if (!fresh && isDone()) {
			console.log(`${green('  done')}  ${title} ${dim('(already configured, skipping)')}`);
			return;
		}
		heading(title);
		await run();
	};
	return { step, matched: () => onlyMatched };
}

// Parses the `--fresh` / `--only <text>` flags both scripts accept. Exits on a
// malformed --only rather than silently running everything.
export function parseSetupArgs(args) {
	const fresh = args.includes('--fresh') || args.includes('--no-resume');
	const onlyIndex = args.findIndex((a) => a === '--only' || a.startsWith('--only='));
	let only = null;
	if (onlyIndex !== -1) {
		const arg = args[onlyIndex];
		only = (arg.includes('=') ? arg.slice(arg.indexOf('=') + 1) : args[onlyIndex + 1] || '')
			.trim()
			.toLowerCase();
		if (!only) {
			console.error('\n--only needs a value, e.g. `--only discord`.');
			process.exit(1);
		}
	}
	return { fresh, only };
}
