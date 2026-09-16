import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { ordinaClienti, nomeCliente } from '../lib/clienti'
import { Plus, X, Search, Clock, MapPin, Check, CalendarClock } from 'lucide-react'

const VUOTO = { titolo: '', cliente_id: '', data: '', ora: '', durata_minuti: '60', luogo: '', note: '' }

export default function Appuntamenti() {
  const toast = useToast()
  const [lista, setLista] = useState([])
  const [clienti, setClienti] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [vista, setVista] = useState('prossimi')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(VUOTO)
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    const [{ data: a }, { data: c }] = await Promise.all([
      supabase.from('appuntamenti').select('*, clienti(ragione_sociale,nome,cognome)').order('data').order('ora'),
      supabase.from('clienti').select('id,ragione_sociale,nome,cognome'),
    ])
    setLista(a || [])
    setClienti(ordinaClienti(c))
    setLoading(false)
  }

  async function salva() {
    if (!form.titolo.trim() || !form.data) return
    setSaving(true)
    const { error } = await supabase.from('appuntamenti').insert([{
      titolo: form.titolo,
      cliente_id: form.cliente_id || null,
      data: form.data,
      ora: form.ora || null,
      durata_minuti: parseInt(form.durata_minuti) || 60,
      luogo: form.luogo || null,
      note: form.note || null,
      completato: false,
    }])
    setSaving(false)
    if (error) { toast('Errore nel salvataggio: ' + error.message, 'error'); return }
    setModal(false); setForm(VUOTO); load()
  }

  async function toggleCompletato(a) {
    const { error } = await supabase.from('appuntamenti').update({ completato: !a.completato }).eq('id', a.id)
    if (error) { toast('Errore: ' + error.message, 'error'); return }
    setLista(ls => ls.map(x => x.id === a.id ? { ...x, completato: !x.completato } : x))
  }

  async function elimina(id) {
    if (!confirm('Eliminare questo appuntamento?')) return
    const { error } = await supabase.from('appuntamenti').delete().eq('id', id)
    if (error) { toast('Errore: ' + error.message, 'error'); return }
    setLista(ls => ls.filter(x => x.id !== id))
  }

  const oggi = new Date().toISOString().split('T')[0]

  const filtrati = useMemo(() => {
    let res = lista
    if (vista === 'prossimi') res = res.filter(a => a.data >= oggi && !a.completato)
    else if (vista === 'passati') res = res.filter(a => a.data < oggi || a.completato)
    if (q) {
      const s = q.toLowerCase()
      res = res.filter(a =>
        a.titolo?.toLowerCase().includes(s) ||
        nomeCliente(a.clienti).toLowerCase().includes(s) ||
        (a.luogo || '').toLowerCase().includes(s)
      )
    }
    return res
  }, [lista, vista, q, oggi])

  const nProssimi = lista.filter(a => a.data >= oggi && !a.completato).length
  const nPassati  = lista.filter(a => a.data < oggi || a.completato).length

  function dataLeggibile(d) {
    const dt = new Date(d + 'T00:00:00')
    const domani = new Date(Date.now() + 86400000).toISOString().split('T')[0]
    if (d === oggi) return 'Oggi'
    if (d === domani) return 'Domani'
    return dt.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div>
          <h1 className="page-title">Appuntamenti</h1>
          <p style={{ fontSize: 12.5, color: 'var(--text4)', marginTop: 2 }}>{nProssimi} in programma</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(VUOTO); setModal(true) }} style={{ marginLeft: 'auto' }}>
          <Plus size={14} /> Nuovo appuntamento
        </button>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 340 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text4)', pointerEvents: 'none' }} />
          <input className="inp" style={{ paddingLeft: 32 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Cerca per titolo, cliente o luogo..." />
        </div>
        <div style={{ display: 'flex', background: 'var(--bg2)', border: '1px solid var(--border2)', borderRadius: 9, padding: 3, gap: 3 }}>
          {[{ k: 'prossimi', l: 'In programma', n: nProssimi }, { k: 'passati', l: 'Passati', n: nPassati }, { k: 'tutti', l: 'Tutti', n: lista.length }].map(t => (
            <button key={t.k} onClick={() => setVista(t.k)} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 7,
              background: vista === t.k ? 'var(--bg3)' : 'transparent',
              border: vista === t.k ? '1px solid var(--border2)' : '1px solid transparent',
              cursor: 'pointer', fontFamily: 'inherit', fontSize: 12.5,
              fontWeight: vista === t.k ? 600 : 500,
              color: vista === t.k ? 'var(--text1)' : 'var(--text3)',
            }}>
              {t.l}
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text4)' }}>{t.n}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {loading && Array.from({ length: 4 }).map((_, i) => (
          <div key={`sk-${i}`} className="card" style={{ padding: 14 }}>
            <div className="skeleton" style={{ height: 15, width: `${55 - i * 8}%`, marginBottom: 7 }} />
            <div className="skeleton" style={{ height: 11, width: `${35 - i * 4}%` }} />
          </div>
        ))}

        {!loading && filtrati.map(a => (
          <div key={a.id} className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 14, opacity: a.completato ? 0.55 : 1 }}>
            <div style={{
              minWidth: 62, textAlign: 'center', padding: '6px 8px', borderRadius: 9,
              background: a.data === oggi ? 'var(--blue-dim)' : 'var(--bg2)',
              border: `1px solid ${a.data === oggi ? 'var(--blue-glow)' : 'var(--border2)'}`,
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: a.data === oggi ? 'var(--blue2)' : 'var(--text2)', textTransform: 'capitalize' }}>{dataLeggibile(a.data)}</div>
              {a.ora && <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text3)', marginTop: 1 }}>{a.ora.slice(0, 5)}</div>}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text1)', textDecoration: a.completato ? 'line-through' : 'none' }}>{a.titolo}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text4)', marginTop: 2, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {a.clienti && <span>{nomeCliente(a.clienti)}</span>}
                {a.luogo && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><MapPin size={10} /> {a.luogo}</span>}
                {a.durata_minuti && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><Clock size={10} /> {a.durata_minuti} min</span>}
              </div>
              {a.note && <div style={{ fontSize: 11.5, color: 'var(--text4)', marginTop: 4, fontStyle: 'italic' }}>{a.note}</div>}
            </div>

            <button onClick={() => toggleCompletato(a)} title={a.completato ? 'Segna come da fare' : 'Segna come completato'}
              className={`btn ${a.completato ? 'btn-ghost' : 'btn-green'}`} style={{ padding: '5px 9px' }}>
              <Check size={13} />
            </button>
            <button onClick={() => elimina(a.id)} title="Elimina"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text4)', padding: 4, display: 'flex' }}>
              <X size={14} />
            </button>
          </div>
        ))}

        {!loading && filtrati.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <div className="empty-state-icon" style={{ display: 'flex', justifyContent: 'center', color: 'var(--text4)' }}><CalendarClock size={32} /></div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text3)', marginTop: 10 }}>
              {q ? 'Nessun appuntamento trovato' : vista === 'passati' ? 'Nessun appuntamento passato' : 'Nessun appuntamento in programma'}
            </div>
            {!q && vista !== 'passati' && (
              <>
                <div style={{ fontSize: 12.5, color: 'var(--text4)', marginTop: 4, marginBottom: 14 }}>Fissa il primo appuntamento</div>
                <button className="btn btn-primary" onClick={() => { setForm(VUOTO); setModal(true) }} style={{ margin: '0 auto' }}>
                  <Plus size={14} /> Nuovo appuntamento
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {modal && (
        <Modal onClose={() => setModal(false)}>
          <div className="modal-header">
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text1)' }}>Nuovo appuntamento</h2>
              <p style={{ fontSize: 12, color: 'var(--text4)', marginTop: 2 }}>Titolo e data sono obbligatori</p>
            </div>
            <button onClick={() => setModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text4)', padding: 4, borderRadius: 6, display: 'flex' }}><X size={15} /></button>
          </div>
          <div className="modal-body">
            <div><label className="lbl">Titolo *</label>
              <input className="inp" value={form.titolo} onChange={e => setForm(f => ({ ...f, titolo: e.target.value }))} placeholder="Es. Incontro per dichiarazione redditi" />
            </div>
            <div><label className="lbl">Cliente</label>
              <select className="inp" value={form.cliente_id} onChange={e => setForm(f => ({ ...f, cliente_id: e.target.value }))}>
                <option value="">— Nessun cliente —</option>
                {clienti.map(c => <option key={c.id} value={c.id}>{nomeCliente(c)}</option>)}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div><label className="lbl">Data *</label>
                <input className="inp" type="date" value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} />
              </div>
              <div><label className="lbl">Ora</label>
                <input className="inp" type="time" value={form.ora} onChange={e => setForm(f => ({ ...f, ora: e.target.value }))} />
              </div>
              <div><label className="lbl">Durata (min)</label>
                <input className="inp" type="number" min="5" step="5" value={form.durata_minuti} onChange={e => setForm(f => ({ ...f, durata_minuti: e.target.value }))} />
              </div>
            </div>
            <div><label className="lbl">Luogo</label>
              <input className="inp" value={form.luogo} onChange={e => setForm(f => ({ ...f, luogo: e.target.value }))} placeholder="Es. Studio, videochiamata..." />
            </div>
            <div><label className="lbl">Note</label>
              <textarea className="inp" rows={2} value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} style={{ resize: 'none' }} />
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setModal(false)}>Annulla</button>
            <button className="btn btn-primary" onClick={salva} disabled={saving || !form.titolo.trim() || !form.data}>
              {saving ? <><span className="spinner" style={{ width: 13, height: 13, borderTopColor: '#fff', borderColor: 'rgba(255,255,255,.3)' }} /> Salvo...</> : <><Plus size={13} /> Crea appuntamento</>}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
