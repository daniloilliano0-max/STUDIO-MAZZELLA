/**
 * Helper condivisi per i clienti.
 *
 * Nota: ordinare lato database con .order('ragione_sociale').order('cognome')
 * NON produce un vero ordine alfabetico, perché le persone fisiche hanno
 * ragione_sociale vuoto e finiscono tutte raggruppate insieme invece di
 * essere mescolate alle società. Per questo l'ordinamento va fatto sul
 * nome effettivamente visualizzato.
 */

/** Nome da mostrare: ragione sociale per le società, nome+cognome per le persone fisiche. */
export function nomeCliente(c) {
  if (!c) return '—'
  return c.ragione_sociale || `${c.nome || ''} ${c.cognome || ''}`.trim() || '—'
}

/** Ordina alfabeticamente per nome visualizzato (accenti e maiuscole gestiti secondo le regole italiane). */
export function ordinaClienti(lista) {
  return [...(lista || [])].sort((a, b) =>
    nomeCliente(a).localeCompare(nomeCliente(b), 'it', { sensitivity: 'base' })
  )
}
