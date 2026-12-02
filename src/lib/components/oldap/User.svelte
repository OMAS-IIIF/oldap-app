<script lang="ts">
	import DropdownAvatar from '#lib/components/basic_gui/dropdown/DropdownAvatar.svelte';
	import DropdownLinkItem from '#lib/components/basic_gui/dropdown/DropdownLinkItem.svelte';
	import DropdownMenu from '#lib/components/basic_gui/dropdown/DropdownMenu.svelte';
	import NewPasswordForm from '#lib/components/basic_gui/login/NewPasswordForm.svelte';
	import { apiClient } from '#lib/shared/apiClient.ts';
	import { api_notget_config } from '#lib/helpers/api_config.ts';
	import { currentAuthInfo } from '#lib/auth/accessToken.ts';
	import * as m from '#lib/paraglide/messages.js';
	import Login from '#lib/components/basic_gui/login/Login.svelte';
	import DialogWin from '#lib/components/basic_gui/dialogs/DialogWin.svelte';
	import AvatarButton from '#lib/components/basic_gui/buttons/AvatarButton.svelte';
	import { OldapUser } from '#lib/oldap/classes/user.ts';
	import { getGravatarUrl } from '#lib/helpers/getgravatar.ts';
	import { process_api_error } from '#lib/helpers/process_api_error.ts';
	import { errorInfoStore } from '#lib/stores/errorinfo.ts';
	import { afterNavigate, goto } from '$app/navigation';
	import { i18n } from '#lib/i18n.ts';
	import { loginUnknownUser } from '#lib/helpers/login_unknown_user.ts';
	import { clearAuthenticatedSession, loginAuthenticatedUser, logoutAuthenticatedSession } from '#lib/auth/session.ts';

	let { user = $bindable() }: { user: OldapUser | null } = $props();

	let avatarIsOpen = $state(false);
	// Derive presentation from the current user for both login and asynchronous session restoration.
	let namedUser = $derived(user && user.userId.toString() !== 'unknown' ? user : null);
	let initials = $derived(
		namedUser ? (namedUser.givenName[0] ?? '') + (namedUser.familyName[0] ?? '') : undefined
	);
	let src = $derived(
		namedUser ? (namedUser.avatarSrc ?? getGravatarUrl(namedUser.email, 200)) : undefined
	);
	let loginIsOpen = $state(false);
	let changeIsOpen = $state(false);
	let passwordChanged = $state(false);
	let returningToLogin = $state(false);

	// Recovery pages link back to the home page with the login dialog open.
	afterNavigate(({ to }) => {
		if (to?.url.searchParams.get('login') === '1' && !namedUser) loginIsOpen = true;
	});

	/** Update only the current user's credentials. The API revokes their refresh sessions. */
	async function changePassword(password: string) {
		const auth = currentAuthInfo();
		if (!auth || !namedUser || auth.userid !== namedUser.userId.toString()) {
			throw new Error('A named session is required.');
		}
		await apiClient.postAdminUserByUserId({
			...api_notget_config(auth, { userId: auth.userid }),
			body: { password }
		});
		changeIsOpen = false;
		passwordChanged = true;
		clearAuthenticatedSession();
		await returnToAnonymous();
		loginIsOpen = true;
	}

	let do_login = (userid: string, password: string) => {
		passwordChanged = false;
		loginAuthenticatedUser(userid, password)
			.then((authenticatedUser) => {
				user = authenticatedUser;
			})
			.catch((err) => {
				const errobj = process_api_error(err);
				errorInfoStore.set(errobj);
			});
	};

	/** Finish guest bootstrap before enabling sign-in so a late guest response cannot overwrite it. */
	async function returnToAnonymous() {
		returningToLogin = true;
		try {
			await goto(i18n.resolveRoute('/'));
			await loginUnknownUser();
		} finally {
			returningToLogin = false;
		}
	}

	let do_logout = async () => {
		try {
			await logoutAuthenticatedSession();
		} catch (error) {
			console.error('Logout request failed; local session was cleared.', error);
		}
		user = null;
		await returnToAnonymous();
	};

	let test = (event: Event) => {
		console.log(event);
	};
</script>

{#if user && user.userId.toString() !== 'unknown'}
	<DropdownAvatar bind:isOpen={avatarIsOpen} {initials} {src} name="avatar">
		<DropdownMenu
			bind:isOpen={avatarIsOpen}
			position="right"
			name="avatar"
			id="avatar-id"
			grouping={true}
		>
			<div role="none">
				<DropdownLinkItem bind:isOpen={avatarIsOpen} onclick={do_logout} id="logout"
					>Sign out</DropdownLinkItem
				>
			</div>
			<div role="none">
				<DropdownLinkItem bind:isOpen={avatarIsOpen} onclick={() => (changeIsOpen = true)} id="change-password"
					>{m.password_change()}</DropdownLinkItem
				>
				<DropdownLinkItem bind:isOpen={avatarIsOpen} onclick={test} id="gugusX"
					>User&nbsp;settings</DropdownLinkItem
				>
			</div>
		</DropdownMenu>
	</DropdownAvatar>
	<DialogWin bind:isopen={changeIsOpen} title={m.password_change()} nativeModal>
		<NewPasswordForm submitPassword={changePassword} submitLabel={m.password_change()} />
	</DialogWin>
{:else}
	{#if !returningToLogin}
		<AvatarButton
			ariaLabel={m.sign_in()}
			{initials}
			{src}
			onclick={() => {
				loginIsOpen = true;
			}}
		></AvatarButton>
	{/if}
	<DialogWin bind:isopen={loginIsOpen} title="Login" onclose={() => (passwordChanged = false)}>
		{#if passwordChanged}
			<p role="status">{m.password_changed()}</p>
		{/if}
		<Login onsubmit={do_login} bind:isopen={loginIsOpen} />
	</DialogWin>
{/if}
