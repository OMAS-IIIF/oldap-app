import type { PageServerLoad } from './$types';

/** Keep emailed token URLs out of HTTP caches and resource request referrers. */
export const load: PageServerLoad = ({ setHeaders }) => {
	setHeaders({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
};
