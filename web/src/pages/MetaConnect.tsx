import { useState } from 'react';
import { Icon } from '../icons';
import { api, dt } from '../api';
import { Badge, Field, Select, act, confirmAsk, toastError, useLoad } from '../ui';
import { useT } from '../i18n';

/**
 * Einstellungen → Kanäle, around the Meta settings: a step-by-step guide to connect the account's own WhatsApp Cloud API,
 * Facebook page and Instagram (its own Meta app and keys), and the Lead-Ads import with that page (POST /api/ads/leads/own-page).
 */

export function MetaGuide() {
  const t = useT('channels');
  const steps: [string, string][] = [
    [t('Business-Konto'), t('In business.facebook.com ein Business-Portfolio anlegen oder das vorhandene öffnen. Die Facebook-Seite und das Instagram-Konto müssen darin sein.')],
    [t('Meta-App'), t('Auf developers.facebook.com → Meine Apps → App erstellen, Typ „Business“, und mit dem Business-Portfolio verbinden.')],
    [t('WhatsApp-Nummer'), t('In der App das Produkt „WhatsApp“ hinzufügen → API-Einrichtung: eine Nummer eintragen, die nicht in der WhatsApp-App läuft, per SMS bestätigen. Dann „Phone number ID“ und „WhatsApp Business Account ID“ kopieren.')],
    [t('Dauerhafter Token'), t('Business-Einstellungen → Systembenutzer → hinzufügen (Admin) → App, WhatsApp-Konto und Seite als Assets mit voller Kontrolle zuweisen → Token erstellen, Ablauf „Nie“, Rechte: whatsapp_business_messaging, whatsapp_business_management, pages_messaging, pages_show_list, pages_manage_metadata, pages_read_engagement, leads_retrieval, instagram_basic, instagram_manage_messages.')],
    [t('App-Secret'), t('App → Einstellungen → Allgemein → App-Secret anzeigen und unten eintragen. Danach die IDs und den Token eintragen und speichern.')],
    [t('Webhook'), t('Rückruf-URL und Verify-Token von dieser Seite kopieren: in der App unter WhatsApp → Konfiguration das Feld „messages“ abonnieren, unter Webhooks → Page die Felder „messages“ und „leadgen“.')],
    [t('Prüfen'), t('„Verbindung testen“ und dann „Webhooks bei Meta abonnieren“ drücken. Zum Schluss die App auf „Live“ stellen.')],
    [t('Vorlagen und Zahlung'), t('WhatsApp-Vorlagen im WhatsApp-Manager anlegen; nach der Freigabe erscheinen sie hier und in den Automationen. Für bezahlte Nachrichten eine Zahlungsart im WhatsApp-Manager hinterlegen.')],
  ];
  return (
    <div className="card" data-tour="meta-guide">
      <details>
        <summary style={{ cursor: 'pointer' }}>
          <b>
            <Icon name="help" size={16} /> {t('So verbindest du WhatsApp, Facebook und Instagram mit deinen eigenen Zugängen')}
          </b>
        </summary>
        <p className="muted small">{t('Jedes Konto verbindet seine eigene Meta-App und Nummer – die Nachrichten und Kosten laufen über dein eigenes Meta-Konto. Dauert beim ersten Mal etwa 20 Minuten.')}</p>
        <ol className="small meta-guide">
          {steps.map(([title, text]) => (
            <li key={title} style={{ marginBottom: 6 }}>
              <b>{title}:</b> {text}
            </li>
          ))}
        </ol>
        <p className="muted small">{t('Lead-Formulare: zusätzlich in den Business-Einstellungen unter Integrationen → Lead-Zugriff der App Zugriff auf die Seite geben.')}</p>
      </details>
    </div>
  );
}

export function MetaLeadsCard() {
  const t = useT('channels');
  const pages = useLoad(() => api.get<any[]>('/api/settings/meta/pages').catch(() => []), []);
  const st = useLoad(() => api.get<any>('/api/ads/leads/status').catch(() => null), []);
  const [page, setPage] = useState('');
  const [busy, setBusy] = useState('');
  if (!pages.data || st.data === undefined) return null;
  const s = st.data;
  const usable = pages.data.filter((p) => p.page_id && p.token_set);
  const viaAds = s?.source === 'oauth';
  const run = async (what: string, fn: () => Promise<any>, ok: string) => {
    setBusy(what);
    const r = await act(fn, ok);
    setBusy('');
    if (r) {
      if (r.warning) toastError(r.warning);
      st.reload();
    }
    return r;
  };
  return (
    <div className="card" data-tour="meta-leads">
      <h2 className="row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <span>
          <Icon name="download" size={18} /> {t('Lead-Formulare von Facebook und Instagram')}
        </span>
        {s?.enabled ? <Badge tone="green">{t('Import an')}</Badge> : <Badge>{t('Import aus')}</Badge>}
      </h2>
      <p className="muted small">{t('Jeder Lead aus einem Sofortformular wird automatisch ein Kontakt mit seinen Antworten und startet die Automationen mit dem Auslöser „Neuer Lead aus Anzeige“. Telefonnummern bekommen die Ländervorwahl des Kontos.')}</p>
      {viaAds ? (
        <p className="small">{t('Läuft schon über Anzeigen → Verbindungen (Seite „{v0}“).', { v0: s.page?.name || s.page?.id || '' })}</p>
      ) : !usable.length ? (
        <p className="muted small">{t('Zuerst oben eine Facebook-Seite mit Seiten-ID und Seiten-Token eintragen.')}</p>
      ) : (
        <div className="row" style={{ alignItems: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 240px' }}>
            <Field label={t('Seite für die Leads')}>
              <Select value={page || usable.find((p) => p.page_id === s?.page?.id)?.id || ''} onChange={setPage} placeholder={t('wählen…')} options={usable.map((p) => [p.id, p.page_name || p.page_id])} />
            </Field>
          </div>
          <button className="btn" disabled={!!busy || !(page || usable.find((p) => p.page_id === s?.page?.id))} onClick={() => run('on', () => api.post('/api/ads/leads/own-page', { page: page || usable.find((p) => p.page_id === s?.page?.id)?.id }), t('Lead-Import eingeschaltet'))}>
            {s?.enabled ? t('Seite übernehmen') : t('Lead-Import einschalten')}
          </button>
        </div>
      )}
      {s?.enabled && (
        <>
          <p className="muted small">
            {t('Importiert: {v0}', { v0: s.counts?.imported ?? 0 })}
            {s.counts?.failed ? ` · ${t('Fehlgeschlagen: {v0}', { v0: s.counts.failed })}` : ''}
            {s.polled_at ? ` · ${t('Zuletzt abgeholt {v0}', { v0: dt(s.polled_at) })}` : ''}
          </p>
          <div className="actions">
            <button className="btn small secondary" disabled={!!busy} onClick={() => run('poll', () => api.post('/api/ads/leads/poll'), t('Leads abgeholt'))}>
              {busy === 'poll' ? t('Hole ab…') : t('Leads jetzt abholen')}
            </button>
            {!viaAds && (
              <button className="btn small secondary" disabled={!!busy} onClick={() => confirmAsk(t('Lead-Import ausschalten? Bisherige Kontakte bleiben.')) && run('off', () => api.post('/api/ads/leads/disable'), t('Ausgeschaltet'))}>
                {t('Ausschalten')}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
