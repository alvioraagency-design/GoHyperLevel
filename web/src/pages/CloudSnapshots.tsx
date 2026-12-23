import { useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import { Badge, Check, Empty, Field, Input, Modal, Select, Spinner, act, confirmAsk, toast, useLoad } from '../ui';
import { intlLocale, useT } from '../i18n';

/**
 * Snapshots for a platform customer (server/modules/cloud-snapshots.ts): save an account's setup, load it into a client account
 * (add / skip existing / overwrite), and install the platform's ready snapshots and Arabic funnel templates in one click.
 */

export interface SnapSummary {
  funnels: number;
  pages: number;
  forms: number;
  calendars: number;
  workflows: number;
  pipelines: number;
  templates: number;
  products: number;
  custom_fields: number;
}
export interface Snap {
  id: string;
  name: string;
  description: string;
  created_at?: string;
  summary: SnapSummary;
}
export interface Tpl {
  id: string;
  name: string;
  description: string;
  category: string;
  color: string;
  pages: number;
  forms: number;
  workflows: number;
}
export interface SnapList {
  mine: Snap[];
  platform: Snap[];
  templates: Tpl[];
  max: number;
}
type Account = { id: string; name: string };

export const loadSnapshots = () => api.get<SnapList>('/api/cloud/snapshots');

function SummaryLine({ s }: { s: SnapSummary }) {
  const t = useT('cloud');
  return (
    <span className="muted small">
      {t('{funnels} Funnels ({pages} Seiten) · {forms} Formulare · {workflows} Workflows · {pipelines} Pipelines · {templates} Vorlagen', {
        funnels: s.funnels,
        pages: s.pages,
        forms: s.forms,
        workflows: s.workflows,
        pipelines: s.pipelines,
        templates: s.templates,
      })}
    </span>
  );
}

/** The result of loading a snapshot, in one line. */
export function snapResultText(t: ReturnType<typeof useT>, r: any): string {
  if (r?.template) return t('Funnel angelegt: {forms} Formulare und {workflows} Workflows als Entwurf.', { forms: r.forms?.length ?? 0, workflows: r.workflows?.length ?? 0 });
  const c = r?.counts ?? { added: 0, skipped: 0, overwritten: 0 };
  return t('Fertig: {added} neu, {skipped} übersprungen, {overwritten} überschrieben.', c);
}

/** Load one snapshot (or template) into an account: choose the account and how it meets what is there. */
export function ApplySnap({ snap, accounts, onClose, onDone }: { snap: { id: string; name: string; template?: boolean }; accounts: Account[]; onClose: () => void; onDone?: () => void }) {
  const t = useT('cloud');
  const [target, setTarget] = useState(accounts.length === 1 ? accounts[0].id : '');
  const [mode, setMode] = useState('skip');
  const [activate, setActivate] = useState(false);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (mode === 'overwrite' && !confirmAsk(t('Überschreiben ersetzt Funnels, Formulare, Workflows und Vorlagen mit gleichem Namen im Ziel-Account. Kontakte bleiben unberührt. Weiter?'))) return;
    setBusy(true);
    const r = await act(() => api.post(`/api/cloud/snapshots/${encodeURIComponent(snap.id)}/apply`, { location_id: target, mode, activate_workflows: activate }));
    setBusy(false);
    if (r) {
      toast(snapResultText(t, r));
      onDone?.();
      onClose();
    }
  };
  return (
    <Modal
      title={t('„{name}“ laden', { name: snap.name })}
      onClose={onClose}
      footer={
        <>
          <button className="btn secondary" onClick={onClose}>
            {t('Abbrechen')}
          </button>
          <button className="btn" disabled={!target || busy} onClick={go}>
            {busy ? t('Wird geladen…') : t('Laden')}
          </button>
        </>
      }
    >
      <Field label={t('In welchen Account?')}>
        <Select value={target} onChange={setTarget} placeholder={t('wählen…')} options={accounts.map((a) => [a.id, a.name])} />
      </Field>
      {snap.template ? (
        <p className="muted small">{t('Legt einen neuen Funnel mit seinen Formularen und Workflows an. Bestehendes bleibt, wie es ist.')}</p>
      ) : (
        <>
          <Field label={t('Wenn es etwas mit gleichem Namen schon gibt')}>
            <Select
              value={mode}
              onChange={setMode}
              options={[
                ['skip', t('Überspringen: Vorhandenes bleibt, nur Neues kommt dazu')],
                ['overwrite', t('Überschreiben: Vorhandenes bekommt den Inhalt des Snapshots')],
                ['add', t('Alles als Kopie dazu (auch doppelt)')],
              ]}
            />
          </Field>
          <Check checked={activate} onChange={setActivate} label={t('Workflows gleich aktivieren (sonst als Entwurf)')} />
        </>
      )}
      <p className="muted small">{t('Kontakte, Nachrichten und Deals werden nie kopiert.')}</p>
    </Modal>
  );
}

export function CloudSnapshots({ accounts, readOnly }: { accounts: Account[]; readOnly: boolean }) {
  const t = useT('cloud');
  const list = useLoad(loadSnapshots, []);
  const [src, setSrc] = useState(accounts[0]?.id ?? '');
  const [name, setName] = useState('');
  const [apply, setApply] = useState<{ id: string; name: string; template?: boolean } | null>(null);
  const [cat, setCat] = useState('');
  const x = list.data;
  if (!x) return <Spinner />;
  const save = async () => {
    if (await act(() => api.post('/api/cloud/snapshots', { location_id: src, name }), t('Snapshot gespeichert'))) {
      setName('');
      void list.reload();
    }
  };
  const importFile = async (file: File) => {
    const text = await file.text();
    let n = file.name.replace(/\.json$/, '');
    try {
      n = JSON.parse(text).name || n;
    } catch {
      /* the server reports bad files */
    }
    if (await act(() => api.post('/api/cloud/snapshots/import', { name: n, data: text }), t('Snapshot importiert'))) void list.reload();
  };
  const cats = [...new Set(x.templates.map((tp) => tp.category))];
  const tpls = x.templates.filter((tp) => !cat || tp.category === cat);
  return (
    <>
      <div className="card" data-tour="cloud-snapshots">
        <h3 style={{ marginTop: 0 }}>{t('Snapshots')}</h3>
        <p className="muted small" style={{ marginTop: 0 }}>
          {t('Speichere einen fertigen Account (Funnels, Seiten, Formulare, Workflows, Pipelines, Vorlagen, eigene Felder) und lade ihn mit einem Klick in einen Kunden-Account. Kontakte und Nachrichten kommen nie mit.')}
        </p>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Field label={t('Aus Account')}>
            <Select value={src} onChange={setSrc} options={accounts.map((a) => [a.id, a.name])} />
          </Field>
          <div className="grow">
            <Field label={t('Name')}>
              <Input value={name} onChange={setName} placeholder={t('z. B. Zahnarztpraxis komplett')} />
            </Field>
          </div>
          <button className="btn" style={{ marginBottom: 12 }} disabled={readOnly || !src || x.mine.length >= x.max} onClick={save}>
            <Icon name="plus" /> {t('Snapshot speichern')}
          </button>
          <label className="btn secondary" style={{ marginBottom: 12 }}>
            {t('JSON importieren')}
            <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
          </label>
        </div>
        {x.mine.length ? (
          <div className="table-wrap">
            <table className="t">
              <thead>
                <tr>
                  <th>{t('Name')}</th>
                  <th>{t('Inhalt')}</th>
                  <th>{t('Erstellt')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {x.mine.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                      {s.description && <div className="muted small">{s.description}</div>}
                    </td>
                    <td>
                      <SummaryLine s={s.summary} />
                    </td>
                    <td className="muted small">{s.created_at ? new Date(s.created_at).toLocaleDateString(intlLocale()) : ''}</td>
                    <td className="nowrap" style={{ textAlign: 'end' }}>
                      <button className="btn small" disabled={readOnly} onClick={() => setApply(s)}>
                        {t('Laden')}
                      </button>{' '}
                      <a className="btn small secondary" href={`/api/cloud/snapshots/${s.id}/download`}>
                        {t('Download')}
                      </a>{' '}
                      <button className="btn small ghost" onClick={() => confirmAsk(t('Snapshot löschen?')) && act(() => api.del(`/api/cloud/snapshots/${s.id}`)).then(() => list.reload())}>
                        {t('Löschen')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>{t('Noch keine eigenen Snapshots. Bau einen Muster-Account auf und speichere ihn hier.')}</Empty>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{t('Fertige Snapshots der Plattform')}</h3>
        <p className="muted small" style={{ marginTop: 0 }}>{t('Komplette arabische Funnels mit Formularen und WhatsApp-/E-Mail-Workflows (als Entwurf) – direkt in einen Account laden.')}</p>
        {x.platform.length > 0 && (
          <div className="table-wrap" style={{ marginBottom: 12 }}>
            <table className="t">
              <tbody>
                {x.platform.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong> <Badge tone="blue">{t('Plattform')}</Badge>
                      {s.description && <div className="muted small">{s.description}</div>}
                    </td>
                    <td>
                      <SummaryLine s={s.summary} />
                    </td>
                    <td style={{ textAlign: 'end' }}>
                      <button className="btn small" disabled={readOnly} onClick={() => setApply(s)}>
                        {t('Laden')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {cats.length > 1 && (
          <div style={{ maxWidth: 280 }}>
            <Field label={t('Kategorie')}>
              <Select value={cat} onChange={setCat} options={[['', t('Alle')], ...cats.map((c) => [c, c] as [string, string])]} />
            </Field>
          </div>
        )}
        <div className="snap-tpl-grid" style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
          {tpls.map((tp) => (
            <div key={tp.id} className="card" style={{ margin: 0, borderInlineStart: `4px solid ${tp.color}`, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong>{tp.name}</strong>
              <span className="muted small" style={{ flex: 1 }}>
                {tp.description}
              </span>
              <span className="muted small">{t('{pages} Seiten · {forms} Formulare · {workflows} Workflows', { pages: tp.pages, forms: tp.forms, workflows: tp.workflows })}</span>
              <div>
                <button className="btn small" disabled={readOnly} onClick={() => setApply({ id: tp.id, name: tp.name, template: true })}>
                  {t('Laden')}
                </button>
              </div>
            </div>
          ))}
        </div>
        {!tpls.length && !x.platform.length && <Empty>{t('Noch keine fertigen Snapshots.')}</Empty>}
      </div>
      {apply && <ApplySnap snap={apply} accounts={accounts} onClose={() => setApply(null)} />}
    </>
  );
}
