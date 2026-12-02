<script lang="ts">
	import { page } from '$app/state';
	import { isAxiosError } from 'axios';
	import NewPasswordForm from '#lib/components/basic_gui/login/NewPasswordForm.svelte';
	import { i18n } from '#lib/i18n.ts';
	import * as m from '#lib/paraglide/messages.js';
	import { apiClient } from '#lib/shared/apiClient.ts';

	const token = $derived(page.url.searchParams.get('token') ?? '');
	let completedToken = $state('');
	let invalidToken = $state('');

	/** Confirm the emailed one-time token; only token errors require another reset request. */
	async function confirmReset(password: string) {
		const submittedToken = token;
		try {
			await apiClient.postAdminAuthPasswordResetConfirm({
				body: { token: submittedToken, password }
			});
			completedToken = submittedToken;
		} catch (cause) {
			if (
				isAxiosError(cause) &&
				cause.response?.status === 400 &&
				/\btoken\b/i.test(String(cause.response.data?.message ?? ''))
			) {
				invalidToken = submittedToken;
			}
			throw cause;
		}
	}
</script>

<svelte:head>
	<title>{m.reset_title()} · OLDAP</title>
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<main class="h-full overflow-y-auto px-4 py-8">
	<section class="mx-auto max-w-sm space-y-5 rounded-lg bg-white p-6 shadow-sm dark:bg-gray-900">
		<h1 class="text-xl font-semibold">{m.reset_title()}</h1>
		{#if token && completedToken === token}
			<p role="status">{m.reset_complete()}</p>
		{:else if !token || invalidToken === token}
			<p role="alert">{m.reset_invalid_link()}</p>
			<a class="block underline" href={i18n.resolveRoute('/forgot-password')}
				>{m.reset_request_link()}</a
			>
		{:else}
			{#key token}
				<NewPasswordForm submitPassword={confirmReset} submitLabel={m.reset_save_password()} />
			{/key}
		{/if}
		<a class="block underline" href={i18n.resolveRoute('/') + '?login=1'}>{m.reset_back_login()}</a>
	</section>
</main>
