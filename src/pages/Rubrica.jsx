import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import { Search, Phone, Pencil, Check, X } from 'lucide-react'
import { ordinaClienti } from '../lib/clienti'

export default function Rubrica() {
  const toast = useToast()
  const [clienti, setClienti] = useState([])
  const [q, setQ] = useState('')
  const [editId, setEditId] = useState(null)
  const [editValore, setEditValore] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('clienti')
      .select('id,ragione_sociale,nome,cognome,telefono')
      .order('ragione_sociale').order('cognome')
    setClienti(ordinaClienti(data))
  }

  const nomeC = c => c.ragione_sociale || `${c.nome || ''} ${c.cognome || ''}`.trim() || '—'

  const filtrati = useMemo(() => {
    if (!q) return clienti
    const sq = q.toLowerCase()
    return clienti.filter(c => nomeC(c).toLowerCase().includes(sq) || (c.telefono || '').includes(sq))
  }, [clienti, q])

  function apriModifica(c) {
    setEditId(c.id)
    setEditValore(c.telefono || '')
  }

  async function salvaTelefono(id) {
    await supabase.from('clienti').update({ telefono: editValore || null }).eq('id', id)
    setClienti(cs => cs.map(c => c.id === id ? { ...c, telefono: editValore || null } : c))
    setEditId(null)
    toast('Numero aggiornato', 'success')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div>
          <h1 className="page-title">Rubrica</h1>
          <p style={{ fontSize: 12.5, color: 'var(--text4)', marginTop: 2 }}>{filtrati.length} contatti</p>
        </div>
      </div>

      <div style={{ position: 'relative', maxWidth: 340 }}>
        <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text4)', pointerEvents: 'none' }} />
        <input className="inp" style={{ paddingLeft: 32 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Cerca per nome o numero..." />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th className="th">Cliente</th>
              <th className="th">Telefono</th>
              <th className="th" style={{ width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {filtrati.map(c => (
              <tr key={c.id} className="tr">
                <td className="td" style={{ fontSize: 13, fontWeight: 500, color: 'var(--text1)' }}>{nomeC(c)}</td>
                <td className="td">
                  {editId === c.id ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input className="inp" style={{ fontSize: 12, padding: '5px 9px', maxWidth: 160 }} autoFocus
                        type="tel" value={editValore} onChange={e => setEditValore(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') salvaTelefono(c.id); if (e.key === 'Escape') setEditId(null) }}
                        placeholder="333 1234567" />
                      <button onClick={() => salvaTelefono(c.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#22c55e', display: 'flex' }}><Check size={14} /></button>
                      <button onClick={() => setEditId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text4)', display: 'flex' }}><X size={14} /></button>
                    </div>
                  ) : c.telefono ? (
                    <a href={`tel:${c.telefono}`} style={{ fontSize: 12.5, color: 'var(--text2)', display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}>
                      <Phone size={12} color="var(--text4)" /> {c.telefono}
                    </a>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--text4)' }}>—</span>
                  )}
                </td>
                <td className="td">
                  {editId !== c.id && (
                    <button onClick={() => apriModifica(c)} title="Modifica numero" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text4)', padding: 4, display: 'flex', borderRadius: 5 }}>
                      <Pencil size={13} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filtrati.length === 0 && (
              <tr><td colSpan={3}>
                <div className="empty-state">
                  <div className="empty-state-title">{q ? 'Nessun contatto trovato' : 'Nessun cliente in rubrica'}</div>
                </div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
