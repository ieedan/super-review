<script lang="ts">
	import './layout.css';
	import { setAnimations } from '@super-review/ui/hooks/use-animations.svelte';

	let { children } = $props();

	// The desktop app lets people pick a mode in settings; the site has no such
	// control, so turn everything on (accents + dialog/menu enter-exit). Without
	// this, shared UI components fall back to `none` and open instantly.
	setAnimations(() => 'all');
</script>

{@render children()}
