import { useState } from 'react';
import { Icon } from '../icons';
import { api, dt } from '../api';
import { Badge, CodeBox, Empty, Field, Input, Select, Spinner, act, confirmAsk, useLoad } from '../ui';
import { DomainBadge } from './Agency';
import { useT } from '../i18n';

/**
 * Einstellungen → Domains: every domain of this sub-account (one per site/funnel – each can have its own), the DNS records to
 * enter at the domain provider, the ownership check (cloud mode) and how many of the account's domains are in use
 * (server/modules/site-domains.ts).
 */

type Row = {
  domain: string;
  kind: 'funnel' | 'login' | 'help';
  ref: string;
  name: string;
  alias: string | null;
  apex: boolean;
  ownership: { verified: boolean; checked_at: string | null; record: { type: string; name: string; value: string } } | null;
  status: { status: string; message?: string } | null;
};
type Overview = { server_ip: string; cname_target: string; https_agent: boolean; limit: number | null; used: number; agency: boolean | null; domains: Row[]; funnels: { id: string; name: string; slug: string; domain: string }[] };

function Records({ r, o }: { r: Row; o: Overview }) {
  const t = useT('settings');
  const ip = o.server_ip || t('IP des Servers');
  const host = (d: string) => d.split('.')[0];
  const lines: [string, string, string][] = [];
  if (r.apex) {
    lines.push(['A', '@', ip]);
    lines.push(['A', 'www', ip]);
  } else if (r.domain.startsWith('www.') && r.alias) {
    lines.push(['A', '@', ip]);
    lines.push(['A', 'www', ip]);
  } else {
    lines.push(['CNAME', host(r.domain), o.cname_target]);
  }
  if (r.ownership && !r.ownership.verified) lines.push(['TXT', r.ownership.record.name, r.ownership.record.value]);
  return (
    <table className="t small dom-records">
      <thead>
        <tr>
          <th>{t('Typ')}</th>
          <th>{t('Name / Host')}</th>
          <th>{t('Wert / Ziel')}</th>
        </tr>
      </thead>
      <tbody>
        {lines.map(([type, name, value]) => (
          <tr key={type + name}>
            <td>
              <b>{type}</b>
            </td>
            <td>
              <CodeBox text={name} />
            </td>
            <td>
              <CodeBox text={value} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DomainsSettings() {
  const t = useT('settings');
  const s = useLoad(() => api.get<Overview>('/api/site-domains'), []);
  const [funnel, setFunnel] = useState('');
  const [domain, setDomain] = useState('');
  const [busy, setBusy] = useState('');
  if (!s.data) return s.error ? <p className="muted">{s.error}</p> : <Spinner />;
  const o = s.data;
  const free = o.funnels.filter((f) => !f.domain);
  const full = o.limit !== null && o.used >= o.limit;
  const reload = () => s.reload();

  const add = async () => {
    if (!funnel || !domain.trim()) return;
    const r = await act(() => api.patch(`/api/funnels/${funnel}`, { domain: domain.trim() }), t('Domain verbunden'));
    if (r) {
      setDomain('');
      setFunnel('');
      reload();
    }
  };
  const remove = async (r: Row) => {
    if (!confirmAsk(t('Domain {v0} von der Seite trennen? Die Seite bleibt erhalten.', { v0: r.domain }))) return;
    if (await act(() => api.patch(`/api/funnels/${r.ref}`, { domain: '' }), t('Getrennt'))) reload();
  };
  const check = async (r: Row) => {
    setBusy(r.domain);
    const x = await act(() => api.post('/api/site-domain-check', { domain: r.domain }));
    setBusy('');
    if (x) reload();
  };
  const kindLabel = (r: Row) => (r.kind === 'funnel' ? r.name || t('Seite') : r.kind === 'login' ? t('Login-Domain') : t('Hilfe-Center'));

  return (
    <div className="domains-settings">
      <div className="card" data-tour="domains-usage">
        <h2 className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <span>
            <Icon name="website" size={18} /> {t('Eigene Domains')}
          </span>
          {o.limit !== null ? <Badge tone={full ? 'yellow' : 'green'}>{t('{v0} von {v1} Domains', { v0: o.used, v1: o.limit })}</Badge> : <Badge>{t('{v0} Domains', { v0: o.used })}</Badge>}
        </h2>
        <p className="muted small">
          {o.limit !== null
            ? o.agency
              ? t('Agentur-Konten können bis zu {v0} Domains verbinden – zusammen über alle Kunden-Accounts.', { v0: o.limit })
              : t('Einzel-Konten können bis zu {v0} Domains verbinden.', { v0: o.limit })
            : ''}{' '}
          {t('Jede Seite oder jeder Funnel kann eine eigene Domain haben, z. B. eine für die Klinik und eine andere für ein Angebot.')}
        </p>
        <div className="grid2">
          <Field label={t('Seite / Funnel')}>
            <Select value={funnel} onChange={setFunnel} placeholder={free.length ? t('wählen…') : t('Alle Seiten haben schon eine Domain')} options={free.map((f) => [f.id, f.name])} />
          </Field>
          <Field label={t('Domain')} hint={t('Ohne https:// – z. B. meine-klinik.com oder angebot.meine-klinik.com.sa')}>
            <Input value={domain} onChange={setDomain} placeholder={t('meine-klinik.com')} />
          </Field>
        </div>
        <button className="btn" disabled={!funnel || !domain.trim() || full} onClick={add}>
          {t('Domain verbinden')}
        </button>
        {full && <p className="muted small">{t('Das Maximum ist erreicht – erst eine Domain trennen.')}</p>}
      </div>

      <div className="card">
        <h2>
          <Icon name="help" size={18} /> {t('So richtest du eine Domain ein')}
        </h2>
        <ol className="small dom-steps">
          <li>{t('Beim Domain-Anbieter (z. B. Hostinger, GoDaddy, Namecheap) die DNS-Verwaltung der Domain öffnen.')}</li>
          <li>{t('Hauptdomain (meine-klinik.com): zwei A-Records anlegen, „@“ und „www“, beide auf die IP unten.')}</li>
          <li>{t('Subdomain (angebot.meine-klinik.com): einen CNAME-Record mit dem ersten Teil als Name, Ziel {v0}.', { v0: o.cname_target })}</li>
          {o.domains.some((d) => d.ownership) || o.limit !== null ? <li>{t('Dazu den TXT-Record zur Bestätigung anlegen, der bei der Domain steht, dann „Jetzt prüfen“.')}</li> : null}
          <li>{t('Alte A- oder AAAA-Records für denselben Namen löschen. DNS braucht meist 5 Minuten bis einige Stunden.')}</li>
          <li>{t('Danach richtet sich HTTPS (das Schloss im Browser) von selbst ein.')}</li>
        </ol>
        <div className="grid2">
          <Field label={t('IP des Servers (A-Record)')}>{o.server_ip ? <CodeBox text={o.server_ip} /> : <span className="muted">{t('noch nicht hinterlegt')}</span>}</Field>
          <Field label={t('Ziel für Subdomains (CNAME)')}>
            <CodeBox text={o.cname_target} />
          </Field>
        </div>
      </div>

      {!o.domains.length ? (
        <Empty>{t('Noch keine eigene Domain verbunden.')}</Empty>
      ) : (
        o.domains.map((r) => (
          <div className="card" key={r.domain} data-tour="domain-row">
            <h3 className="row" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span>
                <span className="mono">{r.domain}</span> <span className="muted small">· {kindLabel(r)}</span>
              </span>
              <span className="row" style={{ gap: 6 }}>
                {r.ownership && (r.ownership.verified ? <Badge tone="green">{t('bestätigt')}</Badge> : <Badge tone="yellow">{t('wartet auf Bestätigung')}</Badge>)}
                {r.status && <DomainBadge status={r.status} />}
              </span>
            </h3>
            {r.alias && <p className="muted small">{t('Funktioniert auch mit {v0}', { v0: r.alias })}</p>}
            <Records r={r} o={o} />
            {r.ownership?.checked_at && !r.ownership.verified && <p className="muted small">{t('Zuletzt geprüft {v0} – TXT-Eintrag noch nicht gefunden.', { v0: dt(r.ownership.checked_at) })}</p>}
            {r.kind === 'funnel' && (
              <div className="actions">
                {r.ownership && !r.ownership.verified && (
                  <button className="btn small" disabled={busy === r.domain} onClick={() => check(r)}>
                    {busy === r.domain ? t('Prüfe…') : t('Jetzt prüfen')}
                  </button>
                )}
                <button className="btn small secondary" onClick={() => remove(r)}>
                  {t('Domain trennen')}
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
