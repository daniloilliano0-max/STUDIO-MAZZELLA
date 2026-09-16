import { useState, useEffect, useMemo, Fragment } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { Plus, X, Search, Clock, ChevronDown, ChevronUp, Square, CheckSquare } from 'lucide-react'
import { ordinaClienti } from '../lib/clienti'

const STATI = ['da_iniziare', 'in_lavorazione', 'in_attesa_cliente', 'inviata', 'completata']
const STATI_LABEL = { da_iniziare: 'Da iniziare', in_lavorazione: 'In lavorazione', in_attesa_cliente: 'In attesa cliente', inviata: 'Inviata', completata: 'Completata' }
const STATI_BADGE = { da_iniziare: 'badge-blue', in_lavorazione: 'badge-gold', in_attesa_cliente: 'badge-purple', inviata: 'badge-blue', completata: 'badge-green' }
const PRIOR_BADGE = { bassa: 'badge-gray', media: 'badge-blue', alta: 'badge-amber', urgente: 'badge-red' }
const PRIOR_LABEL = { bassa: 'Bassa', media: 'Media', alta: 'Alta', urgente: 'Urgente' }
const PRIOR_ORDINE = { urgente: 0, alta: 1, media: 2, bassa: 3 }

// Categorie ammesse dal vincolo pratiche_categoria_check su Supabase
const CATEGORIE = [
  { value: 'dichiarazione_redditi', label: 'Dichiarazione redditi' },
  { value: 'f24', label: 'F24' },
  { value: 'iva', label: 'IVA' },
  { value: 'successione', label: 'Successione' },
  { value: 'variazione_piva', label: 'Variazione P.IVA' },
  { value: 'paghe', label: 'Paghe' },
  { value: 'altro', label: 'Altro' },
]
const CATEGORIA_LABEL = Object.fromEntries(CATEGORIE.map(c => [c.value, c.label]))

// Checklist standard suggerita per categoria — punto di partenza, poi personalizzabile riga per riga
const CHECKLIST_SUGGERITE = {
  dichiarazione_redditi: ['Raccolta documenti', 'Elaborazione', 'Invio telematico', 'Consegna ricevuta al cliente'],
  f24: ['Calcolo importi', 'Predisposizione modello', 'Invio/pagamento'],
  iva: ['Raccolta fatture', 'Liquidazione periodica', 'Invio telematico'],
  successione: ['Raccolta documenti eredi', 'Dichiarazione di successione', 'Voltura catastale'],
  variazione_piva: ['Verifica dati da variare', 'Invio variazione Agenzia Entrate', 'Aggiornamento anagrafica cliente'],
  paghe: ['Raccolta presenze', 'Elaborazione cedolini', 'Invio F24 contributi'],
}

const EMPTY = { titolo: '', cliente_id: '', stato: 'da_iniziare', priorita: 'media', categoria: '', data_scadenza: '', descrizione: '', note: '' }

export default function Pratiche() {
  const toast = useToast()
  const [pratiche, setPratiche] = useState([])
  const [clienti, setClienti] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtroStato, setFiltroStato] = useState('')
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [aperta, setAperta] = useState(null)
  const [nuovoStep, setNuovoStep] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const [{ data: p }, { data: c }] = await Promise.all([
      supabase.from('pratiche').select('*, clienti(ragione_sociale,nome,cognome)').order('created_at', { ascending: false }),
      supabase.from('clienti').select('id,ragione_sociale,nome,cognome').order('ragione_sociale').order('cognome'),
    ])
    setPratiche(p || [])
    setClienti(ordinaClienti(c))
    setLoading(false)
  }

  async function salva() {
    if (!form.titolo.trim()) return
    setSaving(true)
    const checklistIniziale = (CHECKLIST_SUGGERITE[form.categoria] || []).map(testo => ({ testo, fatto: false }))
    const { error } = await supabase.from('pratiche').insert([{
      titolo: form.titolo, cliente_id: form.cliente_id || null,
      stato: form.stato, priorita: form.priorita, categoria: form.categoria,
      data_scadenza: form.data_scadenza || null, descrizione: form.descrizione, note: form.note,
      checklist: checklistIniziale,
    }])
    setSaving(false)
    if (!error) { toast('Pratica creata', 'success'); setModal(false); setForm(EMPTY); load() }
    else toast('Errore nella creazione', 'error')
  }

  async function toggleStep(pratica, idx) {
    const nuova = (pratica.checklist || []).map((s, i) => i === idx ? { ...s, fatto: !s.fatto } : s)
    await supabase.from('pratiche').update({ checklist: nuova }).eq('id', pratica.id)
    setPratiche(ps => ps.map(p => p.id === pratica.id ? { ...p, checklist: nuova } : p))
  }

  async function aggiungiStep(pratica) {
    if (!nuovoStep.trim()) return
    const nuova = [...(pratica.checklist || []), { testo: nuovoStep.trim(), fatto: false }]
    await supabase.from('pratiche').update({ checklist: nuova }).eq('id', pratica.id)
    setPratiche(ps => ps.map(p => p.id === pratica.id ? { ...p, checklist: nuova } : p))
    setNuovoStep('')
  }

  async function rimuoviStep(pratica, idx) {
    const nuova = (pratica.checklist || []).filter((_, i) => i !== idx)
    await supabase.from('pratiche').update({ checklist: nuova }).eq('id', pratica.id)
    setPratiche(ps => ps.map(p => p.id === pratica.id ? { ...p, checklist: nuova } : p))
  }

  async function elimina(id) {
    if (!confirm('Eliminare questa pratica?')) return
    await supabase.from('pratiche').delete().eq('id', id)
    toast('Pratica eliminata', 'info')
    load()
  }

  async function cambiaStato(id, stato) {
    await supabase.from('pratiche').update({ stato }).eq('id', id)
    setPratiche(ps => ps.map(p => p.id === id ? { ...p, stato } : p))
    toast(`Stato aggiornato: ${STATI_LABEL[stato]}`, 'success')
  }

  const nomeC = p => p.clienti ? (p.clienti.ragione_sociale || `${p.clienti.nome||''} ${p.clienti.cognome||''}`.trim()) : '—'

  const oggi = new Date().toISOString().split('T')[0]
  const scaduta = p => p.data_scadenza && p.data_scadenza < oggi && p.stato !== 'completata' && p.stato !== 'inviata'

  const filtered = useMemo(() => {
    let res = pratiche
    if (filtroStato) res = res.filter(p => p.stato === filtroStato)
    if (q) {
      const sq = q.toLowerCase()
      res = res.filter(p => p.titolo?.toLowerCase().includes(sq) || nomeC(p).toLowerCase().includes(sq))
    }
    // Scadute prima, poi per priorità, poi per scadenza più vicina
    return [...res].sort((a, b) => {
      const sa = scaduta(a), sb = scaduta(b)
      if (sa !== sb) return sa ? -1 : 1
      const pa = PRIOR_ORDINE[a.priorita] ?? 2, pb = PRIOR_ORDINE[b.priorita] ?? 2
      if (pa !== pb) return pa - pb
      if (a.data_scadenza && b.data_scadenza) return a.data_scadenza < b.data_scadenza ? -1 : 1
      if (a.data_scadenza) return -1
      if (b.data_scadenza) return 1
      return 0
    })
  }, [pratiche, filtroStato, q])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div>
          <h1 className="page-title">Pratiche</h1>
          <p style={{ fontSize: 12.5, color: 'var(--text4)', marginTop: 2 }}>{filtered.length} pratiche{filtroStato ? ` · ${STATI_LABEL[filtroStato]}` : ''}</p>
        </div>
        <button className="btn btn-gold" onClick={() => { setForm(EMPTY); setModal(true) }} style={{ marginLeft: 'auto' }}>
          <Plus size={14} /> Nuova pratica
        </button>
      </div>

      {/* Filtri + Ricerca */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text4)', pointerEvents: 'none' }} />
          <input className="inp" style={{ paddingLeft: 32 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Cerca per titolo o cliente..." />
        </div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <button onClick={() => setFiltroStato('')} className={`btn ${!filtroStato ? 'btn-primary' : 'btn-ghost'}`} style={{ fontSize: 12, padding: '5px 11px' }}>Tutte <span style={{ opacity: .5 }}>({pratiche.length})</span></button>
          {STATI.map(s => (
            <button key={s} onClick={() => setFiltroStato(s === filtroStato ? '' : s)}
              className={`btn ${filtroStato === s ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: 12, padding: '5px 11px' }}>
              {STATI_LABEL[s]} <span style={{ opacity: .5 }}>({pratiche.filter(p => p.stato === s).length})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tabella */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th className="th">Titolo</th>
              <th className="th">Cliente</th>
              <th className="th">Priorità</th>
              <th className="th">Stato</th>
              <th className="th">Scadenza</th>
              <th className="th" style={{ width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const scad = scaduta(p)
              const checklist = p.checklist || []
              const fatti = checklist.filter(s => s.fatto).length
              const isOpen = aperta === p.id
              return (
                <Fragment key={p.id}>
                <tr className="tr" style={{ cursor: 'pointer' }} onClick={() => setAperta(isOpen ? null : p.id)}>
                  <td className="td">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {isOpen ? <ChevronUp size={13} color="var(--text4)" /> : <ChevronDown size={13} color="var(--text4)" />}
                      <div>
                        <div style={{ fontWeight: 500, color: 'var(--text1)', fontSize: 13 }}>{p.titolo}</div>
                        <div style={{ fontSize: 11, color: 'var(--text4)', marginTop: 1, display: 'flex', gap: 6, alignItems: 'center' }}>
                          {p.categoria && <span>{CATEGORIA_LABEL[p.categoria] || p.categoria}</span>}
                          {checklist.length > 0 && <span>· {fatti}/{checklist.length} step</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="td" style={{ fontSize: 12.5, color: 'var(--text3)' }}>{nomeC(p)}</td>
                  <td className="td"><span className={`badge ${PRIOR_BADGE[p.priorita] || 'badge-gray'}`}>{PRIOR_LABEL[p.priorita] || p.priorita}</span></td>
                  <td className="td" onClick={e => e.stopPropagation()}>
                    <select value={p.stato} onChange={e => cambiaStato(p.id, e.target.value)}
                      className={`badge ${STATI_BADGE[p.stato] || 'badge-gray'}`}
                      style={{ cursor: 'pointer', fontFamily: 'inherit', border: 'none', outline: 'none', background: 'transparent', fontWeight: 600, fontSize: 11 }}>
                      {STATI.map(s => <option key={s} value={s}>{STATI_LABEL[s]}</option>)}
                    </select>
                  </td>
                  <td className="td">
                    {p.data_scadenza ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        {scad && <Clock size={11} color="#ef4444" />}
                        <span style={{ fontSize: 12, color: scad ? '#dc2626' : 'var(--text3)', fontWeight: scad ? 600 : 400 }}>
                          {new Date(p.data_scadenza).toLocaleDateString('it-IT')}
                        </span>
                      </div>
                    ) : <span style={{ color: 'var(--text4)' }}>—</span>}
                  </td>
                  <td className="td" onClick={e => e.stopPropagation()}>
                    <button onClick={() => elimina(p.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text4)', padding: 4, borderRadius: 5, display: 'flex', transition: 'color .1s' }}
                      onMouseEnter={e => e.currentTarget.style.color = '#dc2626'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--text4)'}>
                      <X size={13} />
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={6} style={{ padding: '0 16px 14px', background: 'var(--bg2)' }}>
                      {p.descrizione && <div style={{ fontSize: 12, color: 'var(--text3)', margin: '10px 0' }}>{p.descrizione}</div>}
                      {p.note && <div style={{ fontSize: 12, color: 'var(--text4)', marginBottom: 10, fontStyle: 'italic' }}>Note: {p.note}</div>}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {checklist.map((s, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                            <button onClick={() => toggleStep(p, idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: s.fatto ? '#22c55e' : 'var(--text4)' }}>
                              {s.fatto ? <CheckSquare size={15} /> : <Square size={15} />}
                            </button>
                            <span style={{ fontSize: 12.5, color: s.fatto ? 'var(--text4)' : 'var(--text2)', textDecoration: s.fatto ? 'line-through' : 'none', flex: 1 }}>{s.testo}</span>
                            <button onClick={() => rimuoviStep(p, idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text4)', display: 'flex' }}><X size={12} /></button>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <input className="inp" style={{ fontSize: 12, padding: '5px 9px' }} placeholder="Aggiungi uno step..." value={aperta === p.id ? nuovoStep : ''}
                          onChange={e => setNuovoStep(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') aggiungiStep(p) }} />
                        <button className="btn btn-ghost" style={{ fontSize: 12, padding: '5px 10px' }} onClick={() => aggiungiStep(p)}><Plus size={12} /></button>
                      </div>
                    </td>
                  </tr>
                )}
                </Fragment>
              )
            })}
            {loading && Array.from({ length: 5 }).map((_, i) => (
              <tr key={`sk-${i}`}>
                <td className="td" colSpan={6}><div className="skeleton" style={{ height: 16, width: `${70 - i * 8}%` }} /></td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && (
              <tr><td colSpan={6}>
                <div className="empty-state">
                  <div className="empty-state-icon"><FolderOpen size={32} /></div>
                  <div className="empty-state-title">{q || filtroStato ? 'Nessuna pratica trovata' : 'Nessuna pratica'}</div>
                  <div className="empty-state-sub" style={{ marginBottom: q || filtroStato ? 0 : 14 }}>{q || filtroStato ? 'Prova a modificare i filtri' : 'Crea la prima pratica per iniziare'}</div>
                  {!(q || filtroStato) && (
                    <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setModal(true) }}>
                      <Plus size={14} /> Nuova pratica
                    </button>
                  )}
                </div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modal && (
        <Modal onClose={() => setModal(false)}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text1)' }}>Nuova pratica</h2>
                <p style={{ fontSize: 12, color: 'var(--text4)', marginTop: 2 }}>Compila i campi obbligatori</p>
              </div>
              <button onClick={() => setModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text4)', padding: 4, borderRadius: 6, display: 'flex' }}><X size={15} /></button>
            </div>
            <div className="modal-body">
              <div><label className="lbl">Titolo *</label>
                <input className="inp" value={form.titolo} onChange={e => setForm(f => ({ ...f, titolo: e.target.value }))} placeholder="Es. Dichiarazione redditi 2024" />
              </div>
              <div><label className="lbl">Cliente</label>
                <select className="inp" value={form.cliente_id} onChange={e => setForm(f => ({ ...f, cliente_id: e.target.value }))}>
                  <option value="">— Nessun cliente —</option>
                  {clienti.map(c => <option key={c.id} value={c.id}>{c.ragione_sociale || `${c.nome||''} ${c.cognome||''}`.trim()}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div><label className="lbl">Stato</label>
                  <select className="inp" value={form.stato} onChange={e => setForm(f => ({ ...f, stato: e.target.value }))}>
                    {STATI.map(s => <option key={s} value={s}>{STATI_LABEL[s]}</option>)}
                  </select>
                </div>
                <div><label className="lbl">Priorità</label>
                  <select className="inp" value={form.priorita} onChange={e => setForm(f => ({ ...f, priorita: e.target.value }))}>
                    {Object.entries(PRIOR_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div><label className="lbl">Scadenza</label>
                  <input className="inp" type="date" value={form.data_scadenza} onChange={e => setForm(f => ({ ...f, data_scadenza: e.target.value }))} />
                </div>
              </div>
              <div><label className="lbl">Categoria</label>
                <select className="inp" value={form.categoria} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>
                  <option value="">— Seleziona categoria —</option>
                  {CATEGORIE.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                {CHECKLIST_SUGGERITE[form.categoria] && (
                  <p style={{ fontSize: 11, color: 'var(--text4)', marginTop: 4 }}>
                    Verrà creata automaticamente la checklist: {CHECKLIST_SUGGERITE[form.categoria].join(' → ')}
                  </p>
                )}
              </div>
              <div><label className="lbl">Note</label>
                <textarea className="inp" rows={2} value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} style={{ resize: 'none' }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Annulla</button>
              <button className="btn btn-gold" onClick={salva} disabled={saving || !form.titolo.trim()}>
                {saving ? <><span className="spinner" style={{ width: 13, height: 13, borderTopColor: '#fff', borderColor: 'rgba(255,255,255,.3)' }} /> Salvo...</> : <><Plus size={13} /> Crea pratica</>}
              </button>
            </div>
        </Modal>
      )}
    </div>
  )
}

function FolderOpen({ size }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 19a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v1"/><path d="M3 15h18"/><path d="M7 19l5-8 5 8"/></svg>
}
