import { error, redirect } from '@sveltejs/kit';
import { DOWNLOADS } from '$lib/releases';
import {
	assetSignedUrl,
	findDesktopReleaseAsset,
	releasesToken
} from '$lib/server/github-releases';
import type { RequestHandler } from './$types';

export const prerender = false;

// The release repo is private, so the public
// `releases/latest/download/<name>` endpoint 404s for everyone except users
// with repo access. This route stands in for it: it resolves the newest release
// asset with a server-side token and 302s to GitHub's short-lived signed object
// URL.
//
// The redirect matters. GitHub's signed URL serves the binary directly with
// `Content-Disposition: attachment`, so the bytes never pass through this
// server and we don't pay for the bandwidth or hold a serverless function open
// for the length of a ~100MB download.
//
// This handles manual downloads; installed copies get their updates from the
// sibling /api/update feed, which proxies the same private assets for
// electron-updater. Both share $lib/server/github-releases.

export const GET: RequestHandler = async ({ params }) => {
	const os = params.os;
	if (os !== 'mac' && os !== 'windows') throw error(404, 'Unknown download');

	const token = releasesToken();
	if (!token) {
		console.error('[download] GITHUB_RELEASES_TOKEN is not set');
		throw error(503, 'Downloads are temporarily unavailable. Try again in a minute.');
	}

	const filename = DOWNLOADS[os].filename;
	let asset;
	try {
		asset = await findDesktopReleaseAsset(token, filename);
	} catch (e) {
		console.error(`[download] ${(e as Error).message}`);
		throw error(502, 'Downloads are temporarily unavailable. Try again in a minute.');
	}
	if (!asset) {
		console.error(`[download] no recent desktop release has an asset named ${filename}`);
		throw error(404, 'That build is not published yet.');
	}

	const location = await assetSignedUrl(token, asset.id);
	if (!location) {
		console.error(`[download] asset ${asset.id} returned no signed URL`);
		throw error(502, 'Downloads are temporarily unavailable. Try again in a minute.');
	}

	throw redirect(302, location);
};
