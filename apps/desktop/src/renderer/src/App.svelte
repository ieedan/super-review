<script lang="ts">
	import { onMount } from 'svelte';
	import AppMenuBar from '@super-review/ui/components/AppMenuBar.svelte';
	import { actions, app } from '@super-review/ui/store.svelte';
	import { Agentation, type AnnotationProps } from 'sv-agentation';
	import Workspace from './Workspace.svelte';

	// Dev-only in-app inspector for annotating elements to hand back as feedback.
	// `import.meta.env.DEV` is Vite's compile-time flag, so the component and its
	// import are tree-shaken out of production builds. The renderer has no SSR, so
	// no browser guard is needed. Absolute path to the desktop app so Agentation's
	// source links resolve to the real files on disk.
	const annotationProps: AnnotationProps = {
		workspaceRoot: '/Users/ieedan/Documents/github/super-local-review/apps/desktop'
	};

	// Set during init rather than in onMount so the Windows AppMenuBar can mount
	// on the first paint.
	app.platform = window.api.platform;

	onMount(() => {
		// Seed + subscribe to background update state here (globally), independent
		// of where it's rendered. The update notice itself rides the commit-box
		// notices stack (CommitNotices).
		void actions.initUpdater();
	});
</script>

<div class="flex h-screen w-full flex-col">
	{#if app.platform === 'win32'}
		<AppMenuBar />
	{/if}

	<div class="min-h-0 flex-1">
		<Workspace />
	</div>
</div>

{#if import.meta.env.DEV}
	<Agentation {...annotationProps} />
{/if}
