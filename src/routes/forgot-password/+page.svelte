<script lang="ts">
	import { isAxiosError } from 'axios';
	import { i18n } from '#lib/i18n.ts';
	import * as m from '#lib/paraglide/messages.js';
	import { apiClient } from '#lib/shared/apiClient.ts';

	let mode = $state<'userId' | 'email'>('userId');
	let userId = $state('');
	let email = $state('');
	let sending = $state(false);
	let sent = $state(false);
	let error = $state('');
	const identifier = $derived((mode === 'email' ? email : userId).trim());

	/** Only the selected identifier is submitted. The API chooses the mail destination from Origin. */
	async function requestReset(event: SubmitEvent) {
		event.preventDefault();
		if (sending || !identifier) return;
		sending = true;
		error = '';
		try {
			await apiClient.postAdminAuthPasswordResetRequest({
				body: mode === 'email' ? { email: identifier } : { userId: identifier }
			});
			sent = true;
		} catch (cause) {
			error =
				isAxiosError(cause) && cause.response?.status === 409
					? m.reset_contact_admin()
					: m.reset_request_failed();
		} finally {
			sending = false;
		}
	}
</script>

<svelte:head><title>{m.reset_title()} · OLDAP</title></svelte:head>

<main class="h-full overflow-y-auto px-4 py-8">
	<section class="mx-auto max-w-sm space-y-5 rounded-lg bg-white p-6 shadow-sm dark:bg-gray-900">
		<h1 class="text-xl font-semibold">{m.reset_title()}</h1>
		{#if sent}
			<p role="status">{m.reset_check_inbox()}</p>
		{:else}
			<form method="post" onsubmit={requestReset} class="space-y-4">
				<fieldset disabled={sending} class="space-y-4">
					<legend class="mb-2">{m.reset_identify_by()}</legend>
					<div class="flex gap-4" onchange={() => (error = '')}>
						<label
							><input type="radio" name="mode" value="userId" bind:group={mode} />
							{m.user_id()}</label
						>
						<label
							><input type="radio" name="mode" value="email" bind:group={mode} /> {m.email()}</label
						>
					</div>
					<label class="block">
						{#if mode === 'email'}
							{m.email()}
							<input
								type="email"
								bind:value={email}
								autocomplete="email"
								required
								class="mt-1 block w-full rounded border px-3 py-2"
							/>
						{:else}
							{m.user_id()}
							<input
								type="text"
								bind:value={userId}
								autocomplete="username"
								required
								class="mt-1 block w-full rounded border px-3 py-2"
							/>
						{/if}
					</label>
					{#if error}<p role="alert">{error}</p>{/if}
					<button class="oldap-button disabled:opacity-60" type="submit" disabled={!identifier}
						>{m.reset_send_link()}</button
					>
				</fieldset>
			</form>
		{/if}
		<a class="block underline" href={i18n.resolveRoute('/') + '?login=1'}>{m.reset_back_login()}</a>
	</section>
</main>
