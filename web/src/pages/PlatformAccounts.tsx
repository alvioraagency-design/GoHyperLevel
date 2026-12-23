import { useState } from 'react';
import { api, d, dt } from '../api';
import { Icon } from '../icons';
import { act, Badge, Empty, Field, Input, Modal, PageHead, pressable, Select, Spinner, Stat, Textarea, useLoad } from '../ui';
import { intlLocale, useT } from '../i18n';
import { PHASE_TONE } from './CloudKit';

/**
 * The platform owner's account monitor (sidebar → Konten, /app/accounts): every agency and single account with its sub-accounts,
 * what it uses, when it was last active, and the operator actions – pause sending, take sites offline, suspend (all reversible,
 * with a reason the customer is told), and the final delete behind the typed account name. Data: GET /api/platform/accounts.
 */

const nf = (n: number) => Number(n || 0).toLocaleString(intlLocale());
const size = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : b >= 1e3 ? `${Math.round(b / 1e3)} KB` : `${b || 0} B`);

const PHASE_LABEL: Record<string, string> = { trial: 'Testphase', active: 'aktiv', comped: 'geschenkt', past_due: 'Zahlung offen', read_only: 'schreibgeschützt', canceled: 'gekündigt', deletion_scheduled: 'Löschung geplant' };
const STATE_TONE: Record<string, 'green' | 'yellow' | 'red'> = { ok: 'green', limited: 'yellow', suspended: 'red' };
const STATE_LABEL: Record<string, string> = { ok: 'Normal', limited: 'Eingeschränkt', suspended: 'Gesperrt' };

const USAGE: [string, string, (v: number) => string][] = [
  ['contacts', 'Kontakte', nf],
  ['funnels', 'Funnels & Websites', nf],
  ['pages', 'Seiten', nf],
  ['domains', 'Domains', nf],
  ['page_views_30d', 'Seitenaufrufe (30 Tage)', nf],
  ['forms', 'Formulare', nf],
  ['submissions_30d', 'Einsendungen (30 Tage)', nf],
  ['workflows', 'Automationen', nf],
  ['workflows_active', 'davon aktiv', nf],
  ['workflow_runs_30d', 'Automations-Läufe (30 Tage)', nf],
  ['emails_month', 'E-Mails (dieser Monat)', nf],
  ['sms_month', 'SMS (dieser Monat)', nf],
  ['messages_out_30d', 'Gesendete Nachrichten (30 Tage)', nf],
  ['ai_month', 'KI-Nutzung (dieser Monat)', nf],
  ['campaigns', 'Kampagnen', nf],
  ['appointments_30d', 'Termine (30 Tage)', nf],
  ['storage_bytes', 'Speicher', size],
  ['users', 'Nutzer', nf],
];

function AccountModal({ id, onClose, onChange }: { id: string; onClose: () => void; onChange: () => void }) {
  const tx = useT('cloud');
  const a = useLoad(() => api.get<any>(`/api/platform/accounts/${id}`), [id]);
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState('');
  const x = a.data;
  const run = async (action: string, ok: string) => {
    if (['pause_sending', 'unpublish_sites', 'suspend'].includes(action) && reason.trim().length < 5) {
      await act(() => Promise.reject(new Error(tx('Bitte einen Grund eintragen – der Kunde bekommt ihn mitgeteilt.'))));
      return;
    }
    if (await act(() => api.post(`/api/cloud/console/tenants/${id}/abuse`, { action, reason: reason.trim() }), ok)) {
      setReason('');
      void a.reload();
      onChange();
    }
  };
  const f = x?.flags;
  return (
    <Modal title={x ? x.name : tx('Konto')} wide onClose={onClose}>
      {!x ? (
        <Spinner />
      ) : (
        <>
          <p>
            <Badge tone={STATE_TONE[x.state]}>{tx(STATE_LABEL[x.state])}</Badge> <Badge tone="blue">{x.kind === 'agency' ? tx('Agentur') : tx('Einzelkonto')}</Badge> <Badge tone={PHASE_TONE[x.phase] ?? 'gray'}>{tx(PHASE_LABEL[x.phase] ?? x.phase)}</Badge>
          </p>
          <p className="muted small">
            {x.email} · {tx('angelegt {v0}', { v0: d(x.created_at) })} · {tx('zuletzt aktiv')} {x.last_active_at ? dt(x.last_active_at) : '–'} · {tx('letzte Anmeldung')} {x.last_login_at ? dt(x.last_login_at) : '–'}
          </p>
          {f?.suspended_at && <p className="small">{tx('Gesperrt seit {v0}: {v1}', { v0: dt(f.suspended_at), v1: f.suspend_reason || '–' })}</p>}
          {f?.sending_paused_at && <p className="small">{tx('Versand pausiert seit {v0}: {v1}', { v0: dt(f.sending_paused_at), v1: f.sending_reason || '–' })}</p>}
          {f?.sites_offline_at && <p className="small">{tx('Websites offline seit {v0}: {v1}', { v0: dt(f.sites_offline_at), v1: f.sites_reason || '–' })}</p>}

          <h4>{tx('Verbrauch')}</h4>
          <div className="table-wrap">
            <table className="t">
              <thead>
                <tr>
                  <th></th>
                  {x.sub_list.map((s: any) => (
                    <th key={s.id}>
                      {s.name || '–'}
                      <div className="muted small">{s.main ? tx('Hauptkonto') : tx('Kunden-Account')}</div>
                    </th>
                  ))}
                  {x.sub_list.length > 1 && <th>{tx('Gesamt')}</th>}
                </tr>
              </thead>
              <tbody>
                {USAGE.map(([k, label, fmt]) => (
                  <tr key={k}>
                    <td className="nowrap">{tx(label)}</td>
                    {x.sub_list.map((s: any) => (
                      <td key={s.id} className="nowrap">{fmt(s.usage[k])}</td>
                    ))}
                    {x.sub_list.length > 1 && <td className="nowrap"><b>{fmt(x.usage[k])}</b></td>}
                  </tr>
                ))}
                <tr>
                  <td>{tx('zuletzt aktiv')}</td>
                  {x.sub_list.map((s: any) => (
                    <td key={s.id} className="nowrap muted">{s.last_active_at ? dt(s.last_active_at) : '–'}</td>
                  ))}
                  {x.sub_list.length > 1 && <td></td>}
                </tr>
              </tbody>
            </table>
          </div>

          {x.domains.length > 0 && (
            <>
              <h4>{tx('Domains')}</h4>
              <ul className="small">
                {x.domains.map((dm: any) => (
                  <li key={dm.domain}>
                    {dm.domain} <span className="muted">· {dm.name}</span> {dm.status && <Badge tone={dm.status === 'active' ? 'green' : 'yellow'}>{dm.status}</Badge>}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h4>{tx('Nutzer')}</h4>
          {x.users.length ? (
            <ul className="small">
              {x.users.map((u: any) => (
                <li key={u.id}>
                  {u.name} <span className="muted">{u.email}</span> {u.owner && <Badge tone="purple">{tx('Inhaber')}</Badge>} <span className="muted">· {tx('letzte Anmeldung')} {u.last_login_at ? dt(u.last_login_at) : '–'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">–</p>
          )}

          <h4>{tx('Maßnahmen')}</h4>
          <Field label={tx('Grund (der Kunde bekommt ihn mitgeteilt)')}>
            <Textarea value={reason} onChange={setReason} rows={2} placeholder={tx('z. B. Spam-Versand, verbotene Inhalte …')} />
          </Field>
          <div className="actions" style={{ flexWrap: 'wrap', gap: 8 }}>
            {f?.suspended_at ? (
              <button className="btn" onClick={() => run('unsuspend', tx('Sperre aufgehoben'))}>
                <Icon name="unlock" /> {tx('Sperre aufheben')}
              </button>
            ) : (
              <button className="btn danger" onClick={() => run('suspend', tx('Konto gesperrt'))}>
                <Icon name="lock" /> {tx('Konto sperren')}
              </button>
            )}
            {f?.sending_paused_at ? (
              <button className="btn secondary" onClick={() => run('resume_sending', tx('Versand wieder frei'))}>
                {tx('Versand freigeben')}
              </button>
            ) : (
              <button className="btn secondary" onClick={() => run('pause_sending', tx('Versand pausiert'))}>
                {tx('Versand pausieren')}
              </button>
            )}
            {f?.sites_offline_at ? (
              <button className="btn secondary" onClick={() => run('publish_sites', tx('Websites wieder online'))}>
                {tx('Websites online nehmen')}
              </button>
            ) : (
              <button className="btn secondary" onClick={() => run('unpublish_sites', tx('Websites offline'))}>
                {tx('Websites offline nehmen')}
              </button>
            )}
          </div>
          <p className="muted small">{tx('Sperren stoppt Anmeldung, Websites, Formulare und Versand des Kontos und aller seiner Kunden-Accounts. Die Daten bleiben, und du kannst die Sperre jederzeit aufheben.')}</p>

          <h4>{tx('Letzte Aktivität')}</h4>
          {x.activity.length ? (
            <div className="table-wrap">
              <table className="t">
                <tbody>
                  {x.activity.map((e: any) => (
                    <tr key={e.id}>
                      <td className="nowrap muted">{dt(e.at)}</td>
                      <td>{e.actor || '–'}</td>
                      <td className="muted small">{e.summary || e.action}</td>
                      <td className="muted small">{e.location_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted small">{tx('Noch keine Aktivität.')}</p>
          )}

          <details style={{ marginTop: 14 }}>
            <summary>{tx('Konto endgültig löschen …')}</summary>
            <p className="muted small">{tx('Löscht alle Daten, Kunden-Accounts und Logins sofort und endgültig. Das lässt sich nicht rückgängig machen – zum Stoppen reicht meist „Konto sperren“.')}</p>
            <Field label={tx('Zur Bestätigung „{name}“ eintippen', { name: String(x.name) })}>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Input value={confirm} onChange={setConfirm} />
                <button
                  className="btn danger"
                  disabled={confirm !== x.name}
                  onClick={async () => {
                    if (await act(() => api.post(`/api/cloud/console/tenants/${id}/delete`, { confirm }), tx('Gelöscht'))) {
                      onChange();
                      onClose();
                    }
                  }}
                >
                  {tx('Löschen')}
                </button>
              </div>
            </Field>
          </details>
        </>
      )}
    </Modal>
  );
}

export function PlatformAccounts() {
  const tx = useT('cloud');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [state, setState] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const list = useLoad(() => api.get<any>(`/api/platform/accounts?q=${encodeURIComponent(q)}&kind=${kind}&state=${state}`), [q, kind, state]);
  const x = list.data;
  return (
    <>
      <PageHead title={tx('Konten')} sub={tx('Alle Agenturen und Einzelkonten auf deiner Plattform, was sie nutzen und was sie zuletzt gemacht haben.')} />
      {x && (
        <div className="stats">
          <Stat label={tx('Konten')} value={nf(x.totals.accounts)} sub={tx('{a} Agenturen · {s} Einzelkonten', { a: nf(x.totals.agencies), s: nf(x.totals.singles) })} />
          <Stat label={tx('Kunden-Accounts der Agenturen')} value={nf(x.totals.sub_accounts)} />
          <Stat label={tx('Gesperrt / eingeschränkt')} value={`${nf(x.totals.suspended)} / ${nf(x.totals.limited)}`} />
          <Stat label={tx('Kontakte gesamt')} value={nf(x.totals.contacts)} sub={size(x.totals.storage_bytes)} />
        </div>
      )}
      <div className="card">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div className="grow">
            <Field label={tx('Suchen')}>
              <Input value={q} onChange={setQ} placeholder={tx('Firma, E-Mail …')} />
            </Field>
          </div>
          <div>
            <Field label={tx('Art')}>
              <Select value={kind} onChange={setKind} options={[['', tx('Alle')], ['agency', tx('Agentur')], ['single', tx('Einzelkonto')]]} />
            </Field>
          </div>
          <div>
            <Field label={tx('Zustand')}>
              <Select value={state} onChange={setState} options={[['', tx('Alle')], ['ok', tx('Normal')], ['limited', tx('Eingeschränkt')], ['suspended', tx('Gesperrt')]]} />
            </Field>
          </div>
        </div>
        {!x ? (
          <Spinner />
        ) : x.items.length ? (
          <div className="table-wrap">
            <table className="t">
              <thead>
                <tr>
                  <th>{tx('Konto')}</th>
                  <th>{tx('Art')}</th>
                  <th>{tx('Zustand')}</th>
                  <th>{tx('Kontakte')}</th>
                  <th>{tx('Funnels & Websites')}</th>
                  <th>{tx('Domains')}</th>
                  <th>{tx('Automationen')}</th>
                  <th>{tx('E-Mails & SMS (dieser Monat)')}</th>
                  <th>{tx('Speicher')}</th>
                  <th>{tx('zuletzt aktiv')}</th>
                </tr>
              </thead>
              <tbody>
                {x.items.map((r: any) => (
                  <tr key={r.id} className="click" {...pressable(() => setOpen(r.id))}>
                    <td>
                      {r.name}
                      <div className="muted small">{r.email}</div>
                    </td>
                    <td className="nowrap">
                      {r.kind === 'agency' ? tx('Agentur') : tx('Einzelkonto')}
                      {r.kind === 'agency' && <div className="muted small">{tx('{n} Kunden-Accounts', { n: nf(r.sub_accounts) })}</div>}
                    </td>
                    <td>
                      <Badge tone={STATE_TONE[r.state]}>{tx(STATE_LABEL[r.state])}</Badge>
                    </td>
                    <td className="nowrap">{nf(r.usage.contacts)}</td>
                    <td className="nowrap">{nf(r.usage.funnels)}</td>
                    <td className="nowrap">{nf(r.usage.domains)}</td>
                    <td className="nowrap">{nf(r.usage.workflows)}</td>
                    <td className="nowrap">{nf(r.usage.emails_month + r.usage.sms_month)}</td>
                    <td className="nowrap">{size(r.usage.storage_bytes)}</td>
                    <td className="nowrap muted">{r.last_active_at ? d(r.last_active_at) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>{tx('Noch keine Konten.')}</Empty>
        )}
      </div>
      {open && <AccountModal id={open} onClose={() => setOpen(null)} onChange={() => void list.reload()} />}
    </>
  );
}
