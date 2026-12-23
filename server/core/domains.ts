import { bad } from './http.js';

const DOMAIN_RE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** "https://WWW.Example.de/x" -> "www.example.de"; throws on anything that isn't a hostname. */
export function normalizeDomain(v: unknown): string {
  const d = String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
  if (d && !DOMAIN_RE.test(d)) throw bad('Ungültige Domain');
  return d;
}

/** The other half of a www pair: example.com <-> www.example.com (none for deeper subdomains). */
export function domainAlias(d: string): string | undefined {
  if (d.startsWith('www.')) return d.slice(4);
  return d.split('.').length === apexLabels(d) ? `www.${d}` : undefined;
}

/**
 * Country domains sold under a second level (example.com.eg, example.com.sa, example.co.ae, example.co.uk) have three labels
 * at the root; everything else two. Covers the usual second levels of two-letter country domains.
 */
const SECOND_LEVEL = new Set(['com', 'net', 'org', 'co', 'edu', 'gov', 'med', 'sch', 'ac', 'biz', 'info', 'name', 'pro', 'mil', 'nic', 'ltd', 'plc', 'me', 'or', 'ne', 'go']);
export function apexLabels(d: string): number {
  const parts = d.split('.');
  return parts.length >= 3 && parts[parts.length - 1].length === 2 && SECOND_LEVEL.has(parts[parts.length - 2]) ? 3 : 2;
}
