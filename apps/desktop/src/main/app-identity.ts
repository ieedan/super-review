import { app } from 'electron';
import path from 'node:path';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

/**
 * App identity: the name the OS shows us under, and the directory our state
 * lives in. Both are set here, before anything else in the main process runs.
 *
 * This module MUST stay the first import in index.ts. electron-store resolves
 * `userData` inside its constructor and store.ts builds its Store at module
 * scope, so by the time index.ts's own body executes the path is already fixed.
 * ES imports evaluate before the importer's body, so this is the only window
 * where setPath still has any effect.
 *
 * Dev and packaged builds get different names on purpose, so a dev window and an
 * installed app never share state. macOS also binds keychain ACLs to the signing
 * identity, which differs between the two.
 */

const isDev = !app.isPackaged;

// Read before the rename below. userData defaults to appData + the app name, so
// this is the directory every build has used to date (named after the package
// name, since the old rename happened too late to move it). Reading it after
// setName would instead name a directory that has never existed.
const sharedDir = app.getPath('userData');
const devDir = path.join(path.dirname(sharedDir), `${path.basename(sharedDir)}-dev`);

// Also what macOS puts in the app menu and its About/Hide/Quit items, so a dev
// window is now labelled as one. Packaged builds keep electron-builder's
// productName.
app.setName(isDev ? 'Super Review Dev' : 'Super Review');

// Pin the location explicitly. The rename above happens early enough to drag the
// default userData along with it, and for a packaged build that would silently
// point an update at an empty directory: installs would come back with no repos,
// no accounts. Packaged builds stay exactly where they are; only
// dev moves.
if (isDev) seedDevDir(sharedDir, devDir);

app.setPath('userData', isDev ? devDir : sharedDir);

/**
 * One-time seed for a dev build that has never run under its own directory: copy
 * the config it used to share with the packaged build, so moving out doesn't
 * drop the repos and preferences already set up there.
 */
function seedDevDir(from: string, to: string): void {
	// Keyed on the files, not on the directory: Electron creates userData for us
	// during startup, so a directory check would be a race we'd usually lose.
	const config = path.join(to, 'super-review.json');
	const settings = path.join(to, 'settings.json');
	if (existsSync(config)) return;
	try {
		mkdirSync(to, { recursive: true });
		const sourceConfig = path.join(from, 'super-review.json');
		if (existsSync(sourceConfig)) copyFileSync(sourceConfig, config);
		const sourceSettings = path.join(from, 'settings.json');
		if (existsSync(sourceSettings) && !existsSync(settings)) copyFileSync(sourceSettings, settings);
	} catch {
		// A fresh dev profile is a fine fallback. Never block startup on this.
	}
}
