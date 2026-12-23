# Terra di Ruggine

Un piccolo sparatutto originale in prima persona ambientato in una frontiera post-apocalittica. È un prototipo giocabile, non una riproduzione dei giochi che lo hanno ispirato.

## Gioca su iPhone

Dopo aver attivato GitHub Pages, apri **https://tommizar.github.io/terra-di-ruggine/** in Safari. Per installarlo, usa **Condividi → Aggiungi a schermata Home**. È consigliato giocare in orizzontale. Dopo il primo caricamento il gioco può funzionare anche offline.

Per attivare il sito: nel repository apri **Settings → Pages**, seleziona **Deploy from a branch**, scegli il branch **main** e la cartella **/ (root)**, quindi premi **Save**. La pubblicazione può richiedere qualche minuto.

Muoviti con il joystick a sinistra, trascina a destra per mirare e premi **Fuoco**. Ricarica con il pulsante dedicato. Elimina tutti gli assaltatori per passare all'ondata successiva: ogni ondata ripristina un po' di salute.

Su computer usa WASD per muoverti, le frecce o il mouse per mirare, clic o spazio per sparare e R per ricaricare. Clicca sullo scenario per catturare il mouse; premi Esc per liberarlo.

## Sviluppo

Non servono dipendenze o compilazione. Avvia un server statico nella cartella del progetto, ad esempio `python3 -m http.server 8000`, e visita `http://localhost:8000`. Il service worker richiede HTTPS o localhost.
