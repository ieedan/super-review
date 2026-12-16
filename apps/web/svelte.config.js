import adapter from '@sveltejs/adapter-vercel';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	kit: {
		// Vercel adapter: the marketing page prerenders to static HTML, but the
		// download, update, and feedback routes need serverless functions.
		adapter: adapter(),
		alias: { '@super-review/ui': '../../packages/ui/src' }
	}
};

export default config;
