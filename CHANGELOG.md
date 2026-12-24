# Registro delle modifiche

Tutte le versioni di questo fork, la più recente in alto. Ogni versione elenca le modifiche in tre gruppi: **Novità**
(cose nuove), **Migliorato** (cose che c'erano e funzionano meglio) e **Corretto** (problemi risolti).

Il titolo di ogni versione (`## vAAAA.MM.N (GG/MM/AAAA)`) deve iniziare col nome del tag: alla pubblicazione la sua
sezione diventa la descrizione della release su GitHub, che il Marketplace di Home Assistant mostra nella finestra
dell'aggiornamento. Si scrive per chi usa la scheda, in parole semplici.

## v2026.12.4 (24/12/2026)

### Corretto
- Rispondendo da una notifica, chi suona poteva non sentirti: ora la scheda prende la chiamata solo quando il tuo audio
  sta già partendo, aspettando al massimo poco più di un secondo (dalla scheda originale, di j-a-n).

## v2026.12.3 (17/12/2026)

### Corretto
- L'immagine del posto esterno non lampeggia più mentre una chiamata si sta collegando.
- Meno traffico durante le chiamate: l'immagine viene scaricata una volta sola invece che ogni secondo, utile soprattutto
  con la connessione del telefono.

## v2026.12.2 (10/12/2026)

### Migliorato
- Le release vengono costruite e verificate in automatico su GitHub. Nessuna differenza nell'uso della scheda.

## v2026.12.1 (10/12/2026)

Prima versione del fork, costruita sulla scheda ufficiale e sul lavoro di fedem95 per la Classe 300 EOS.

### Novità
- Chiamata al monitor di casa: la scheda mostra "Monitor di casa" invece dell'immagine del cancello, con un pulsante
  rosso per riagganciare.
- Se nessuno risponde dal monitor compare "Nessuna risposta dal monitor", come una chiamata persa e non come un errore.
- Scheda tradotta in 15 lingue.
- Modulo per segnalare un problema su GitHub.

### Corretto
- Il monitor squilla per 60 secondi, come si aspetta l'integrazione (prima smetteva dopo 15).
- Se il monitor chiude la chiamata, la scheda non lo richiama più da sola.
- Alla chiusura il riquadro non lampeggia più di nero e non mostra per un attimo la vecchia immagine.
- Se qualcosa va storto dopo la risposta, la chiamata si chiude invece di restare appesa (da una proposta di j-a-n).
- L'audio della chiamata funziona anche quando il video non parte (da una proposta di j-a-n).
