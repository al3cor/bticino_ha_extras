# Novità del fork al3cor

Una sezione per versione, la più recente in alto. Il titolo `## vAAAA.MM.N` deve coincidere col tag: il workflow di
release copia la sezione nella descrizione della release, che il Marketplace di Home Assistant mostra nella finestra
dell'aggiornamento. Scrivere cosa cambia per chi usa la scheda, in parole semplici.

## v2026.12.3

### Corretto
- L'immagine del posto esterno non lampeggia più mentre una chiamata si sta collegando.
- Meno traffico durante le chiamate: l'immagine viene scaricata una volta sola invece che ogni secondo, utile soprattutto
  con la connessione del telefono.

## v2026.12.2

### Migliorato
- Da questa versione le release sono costruite e verificate in automatico su GitHub. Nessuna differenza nella scheda.

## v2026.12.1

### Novità
- Chiamata al monitor di casa: la scheda mostra "Monitor di casa" invece dell'immagine del cancello, con un pulsante
  rosso per riagganciare.
- Se nessuno risponde dal monitor compare "Nessuna risposta dal monitor", come una chiamata persa e non come un errore.
- Scheda tradotta in 15 lingue.
- Modulo per segnalare un problema su GitHub.

### Corretto
- Il monitor ora squilla per 60 secondi, come si aspetta l'integrazione (prima smetteva dopo 15).
- Se il monitor chiude la chiamata, la scheda non lo richiama più da sola.
- Alla chiusura il riquadro non lampeggia più di nero e non mostra per un attimo la vecchia immagine.
- Se qualcosa va storto dopo la risposta, la chiamata si chiude invece di restare appesa.
- L'audio della chiamata funziona anche quando il video non parte.
