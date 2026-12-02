<script lang="ts">
	import { newPasswordPattern } from '#lib/auth/passwordPolicy.ts';
	import * as m from '#lib/paraglide/messages.js';

	/** Collect and confirm a new password. The caller persists it and controls the success view. */
	let {
		submitPassword,
		submitLabel,
		failureMessage
	}: {
		submitPassword: (password: string) => Promise<void>;
		submitLabel: string;
		failureMessage?: string;
	} = $props();

	const id = $props.id();
	let password = $state('');
	let confirmation = $state('');
	let error = $state('');
	let pending = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (pending) return;
		error = '';
		if (password !== confirmation) {
			error = m.password_mismatch();
			return;
		}
		if (!newPasswordPattern.test(password)) {
			error = m.password_rules();
			return;
		}

		pending = true;
		try {
			await submitPassword(password);
			password = confirmation = '';
		} catch {
			error = failureMessage ?? m.password_change_failed();
		} finally {
			pending = false;
		}
	}
</script>

<form method="POST" onsubmit={submit} class="mt-4 space-y-4">
	<label class="block">
		{m.password_new()}
		<input type="password" autocomplete="new-password" bind:value={password} required
			disabled={pending} aria-describedby={id + '-rules'} class="mt-1 block w-full rounded border px-2 py-1" />
	</label>
	<p id={id + '-rules'} class="text-sm">{m.password_rules()}</p>
	<label class="block">
		{m.password_confirm()}
		<input type="password" autocomplete="new-password" bind:value={confirmation} required
			disabled={pending} class="mt-1 block w-full rounded border px-2 py-1" />
	</label>
	{#if error}
		<p role="alert">{error}</p>
	{/if}
	<button type="submit" disabled={pending} class="oldap-button disabled:opacity-50">{submitLabel}</button>
</form>
