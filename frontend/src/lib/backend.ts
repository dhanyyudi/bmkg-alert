/**
 * Server-side access to the backend service.
 *
 * Only import this from middleware or from the frontmatter of .astro pages,
 * because it reads process.env and is not meant for the browser bundle.
 */

export const API_BACKEND = import.meta.env.API_URL || process.env.API_URL || 'http://localhost:8000';

/** Parse a route segment as an alert id. Returns null unless it is a positive whole number. */
export function parseAlertId(raw: string | undefined): number | null {
    if (!raw || !/^\d+$/.test(raw)) return null;
    const id = Number(raw);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export type AlertSummary = {
    event: string | null;
    headline: string | null;
};

/**
 * Result of the server-side alert lookup:
 * - `found`: the alert exists.
 * - `missing`: the backend answered 404.
 * - `unknown`: the backend could not be reached or gave another error.
 *   The page then renders as before and lets the browser load the alert.
 */
export type AlertLookup =
    | { kind: 'found'; alert: AlertSummary }
    | { kind: 'missing' }
    | { kind: 'unknown' };

const LOOKUP_TIMEOUT_MS = 3000;

export async function lookupAlert(id: number): Promise<AlertLookup> {
    try {
        const res = await fetch(`${API_BACKEND}/api/v1/alerts/${id}`, {
            signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
        });
        if (res.status === 404) return { kind: 'missing' };
        if (!res.ok) return { kind: 'unknown' };
        const body = (await res.json()) as { data?: Partial<AlertSummary> };
        return {
            kind: 'found',
            alert: { event: body.data?.event ?? null, headline: body.data?.headline ?? null },
        };
    } catch {
        return { kind: 'unknown' };
    }
}
