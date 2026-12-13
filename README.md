# 🏠 Gestione Budget Familiare & Condivisa

Un'applicazione web moderna, reattiva e interamente client-side (Vanilla HTML, CSS, JavaScript) progettata per suddividere le spese di coppia o di coabitazione in modo equo, trasparente e immediato. Funziona al 100% nel browser senza richiedere server o database esterni.

---

## ✨ Funzionalità Principali

* **Ripartizione Equa Pro-Quota & 50/50:** Calcolo automatico delle percentuali di partecipazione sull'affitto o mutuo in base agli stipendi netti reali (con opzione per forzare una percentuale manuale), mentre le utenze e spese comuni vengono suddivise al 50/50.
* **Totale Spese Fisse & Calcolo Residuo Netto:** Somma automatica di **Affitto + Spese Comuni** (sia complessiva che pro-capite) e dettaglio trasparente del **residuo netto sul conto** (`Totale versato − Spese fisse`) sommato ai buoni pasto per conoscere l'esatto importo utile per spesa supermercato e spese varie.
* **Spese Dinamiche & Preset Rapidi:** Gestione illimitata di voci di spesa con frequenze personalizzabili (Mensile, Bimestrale, Trimestrale, Quadrimestrale, Semestrale, Annuale) e pulsanti di aggiunta rapida (`+ Luce`, `+ Gas`, `+ Internet Fibra`, `+ Condominio`, `+ Acqua`, `+ TARI`).
* **Analisi Finanziaria & Grafico Composizione:**
  * Schede KPI bilanciate con dettaglio quote fisse individuali, grafico ad anello SVG con totale al centro e legenda strutturata.
  * Statistiche riepilogative su quota fissa individuale, incidenza dell'affitto sulle uscite fisse e costo fisso giornaliero.
  * Calcolo dell'impegno percentuale sul singolo stipendio e del reddito personale residuo.
* **Arrotondamento Intelligente & Aggiustamenti:** Arrotondamento automatico delle quote a multipli di 5€ per garantire un avanzo attivo sul conto cointestato, più campi di aggiustamento fine (`+ / -`).
* **Autosalvataggio, Storico & Backup JSON:**
  * Salvataggio automatico della bozza in corso (`localStorage`) per non perdere mai i dati al ricaricamento della pagina.
  * Salvataggio di una configurazione **Default** e di uno **Storico Versioni** con note descrittive.
  * **Copia Riepilogo** formattato per WhatsApp/Telegram ed **Esporta/Importa JSON** per sincronizzare la configurazione tra dispositivi diversi.
* **Tema Chiaro/Scuro, Mobile Sticky Bar & Esportazione PDF:** Interfaccia ottimizzata per desktop, tablet e smartphone, con barra riepilogativa fissa su mobile e foglio di stile dedicato per la stampa/PDF in formato A4.

---

## 📂 Struttura del Progetto

1. **`index.html`** — Struttura semantica della dashboard, barra di configurazione, report analitico e storico.
2. **`style.css`** — Design system basato su variabili CSS, supporto Dark Mode completo, layout responsive e regole `@media print`.
3. **`app.js`** — Motore di calcolo in tempo reale, grafico SVG dinamico, sanitizzazione input e persistenza locale.

---

## 🚀 Avvio Rapido

### In Locale
Scarica ed estrai tutti i file nella stessa cartella e apri `index.html` con qualsiasi browser moderno (Chrome, Safari, Firefox, Edge).

### Su Smartphone (GitHub Pages / Web)
1. Apri **[Markcaf - Shared Cost Budget](https://markcaf.github.io/shared-cost-budget/)** dal browser del tuo smartphone.
2. Usa **Condividi → Aggiungi alla schermata Home** per utilizzarla come una web app nativa.
