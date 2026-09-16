# Studio Mazzella — installazione come app (PWA)

Questo progetto è stato configurato come **PWA (Progressive Web App)**: una volta pubblicato, si installa dal browser e appare come un'app vera e propria sul PC, con icona, finestra propria (senza barra del browser) e funziona anche offline per l'interfaccia (i dati restano sempre live da Supabase, non vengono mai messi in cache).

## 1. Configura le chiavi Supabase
Copia `.env.example` in `.env` e inserisci le tue chiavi:
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## 2. Installa le dipendenze e builda
```
npm install
npm run build
```
Questo crea la cartella `dist/` pronta per essere pubblicata online (è una PWA: serve un hosting https, oppure localhost per i test).

## 3. Pubblica online (consigliato: gratis in 2 minuti)
Scegli una di queste opzioni gratuite:
- **Vercel**: vercel.com → "Add New Project" → trascina la cartella `dist/` oppure collega la repo GitHub → aggiungi le due variabili d'ambiente nelle impostazioni del progetto.
- **Netlify**: netlify.com → "Add new site" → "Deploy manually" → trascina la cartella `dist/`.

Entrambi ti danno un URL https (es. studio-mazzella.vercel.app).

## 4. Installa l'app sul PC
Apri l'URL pubblicato con **Chrome** o **Edge**:
1. Clicca sull'icona di installazione nella barra degli indirizzi (a destra, icona con "+" o monitor), oppure menu ⋮ → "Installa app".
2. Conferma: l'app comparirà come programma installato, con la sua icona nel menu Start / sul desktop, e si aprirà in una finestra dedicata (niente barra del browser).

## Test locale (senza pubblicare online)
```
npm run build
npm run preview
```
Poi apri http://localhost:4173 con Chrome/Edge e installa da lì (funziona anche in locale per fare una prova).
