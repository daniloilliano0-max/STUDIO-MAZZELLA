import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Errore applicazione:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh', background: 'var(--bg)', color: 'var(--text1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: 14, padding: 20, textAlign: 'center',
        }}>
          <div style={{ fontSize: 17, fontWeight: 700 }}>Si è verificato un errore imprevisto</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', maxWidth: 380 }}>
            La pagina ha riscontrato un problema. Prova a ricaricare — se il problema persiste, segnalalo.
          </div>
          <button onClick={() => window.location.reload()} style={{
            padding: '9px 18px', borderRadius: 9, border: 'none', cursor: 'pointer',
            background: '#3b82f6', color: '#fff', fontWeight: 600, fontSize: 13.5, fontFamily: 'inherit',
          }}>
            Ricarica la pagina
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
