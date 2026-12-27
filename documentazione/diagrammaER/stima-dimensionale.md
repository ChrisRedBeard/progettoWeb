# 3.4 Stima dimensionale del DB

La stima segue il database definitivo di FIT AI in `DB DEF WEB.drawio`: lo schema relazionale scritto nel diagramma, più gli attributi e la relazione `PARTECIPA` disegnati sullo stesso file e assenti da quel testo. Le regole sono quelle del corso: la dimensione di ogni tabella è la somma dei tipi degli attributi; poi si proietta la crescita e si disegna l’andamento su cinque anni.

Il diagramma non dichiara i tipi SQL. Gli identificatori e le chiavi esterne sono conteggiati come `INT`. `VIDEO` e `FOTO` sono percorsi, non i file: i byte di immagini e video restano fuori dal database. `ERRORI_RILEVATI` è un testo compatto di 200 byte, non una tabella separata.

Dal diagramma, e non dal solo testo relazionale, entrano nella stima: `LOBBY.NOME`, `SCHEDA.DATA_ASSEGNAZIONE`, `SCHEDA_ESERCIZIO.TEMPO`, e su `DIRETTA` i timestamp di inizio e fine al posto del solo `TIMESTAMP_CREAZIONE`. La relazione `PARTECIPA`, con `TIMESTAMP_PARTECIPAZIONE`, diventa la tabella `PARTECIPA_DIRETTA`.

## Convenzioni sui tipi

| Tipo | Dimensione |
|---|---|
| INT | 4 byte |
| FLOAT | 4 byte |
| DATE | 3 byte |
| TIME | 3 byte |
| DATETIME | 8 byte |
| BOOLEAN | 1 byte |
| VARCHAR(n) | n byte |

`INT`, `FLOAT`, `DATE` e `VARCHAR` seguono le dimensioni usate nella stima del corso. `DATETIME` serve ai campi `DATA_ORA` e ai timestamp. Gli attributi opzionali sono conteggiati alla dimensione dichiarata, come record a lunghezza fissa.

## Dimensione del record

**UTENTE** — 263 byte  
ID INT 4; NOME VARCHAR(25) 25; COGNOME VARCHAR(25) 25; NUM_TELEFONO VARCHAR(15) 15; GENERE VARCHAR(10) 10; DATA_NASCITA DATE 3; EMAIL VARCHAR(50) 50; FOTO VARCHAR(120) 120; ADMIN BOOLEAN 1; STATO VARCHAR(10) 10.

**ATLETA** — 134 byte  
id_utente INT 4; obiettivo VARCHAR(40) 40; altezza INT 4; peso FLOAT 4; problema_motorio VARCHAR(80) 80; consenso_vocale BOOLEAN 1; consenso_cam BOOLEAN 1.

**COACH** — 144 byte  
id_utente INT 4; LINK_SOCIAL VARCHAR(120) 120; LIVELLO_ESPERIENZA VARCHAR(20) 20.

**CERTIFICAZIONE** — 157 byte  
ID_CERTIFICAZIONE INT 4; ID_UTENTE INT 4; TITOLO VARCHAR(60) 60; STATO VARCHAR(15) 15; ENTE_RILASCIO VARCHAR(60) 60; DATA_CONSEGUIMENTO DATE 3; DATA_ORA_CARICAMENTO DATETIME 8; DATA_SCADENZA DATE 3.

**ABBONAMENTO** — 29 byte  
ID_ABBONAMENTO INT 4; TIPO VARCHAR(15) 15; DATA_INIZIO DATE 3; DATA_FINE DATE 3; ID_UTENTE INT 4.

**SERVIZIO_COACH** — 22 byte  
ID_SERVIZIO INT 4; DATA_INIZIO DATE 3; DATA_FINE DATE 3; id_utente coach INT 4; id_utente atleta INT 4; IMPORTO FLOAT 4.

**INVITO** — 37 byte  
ID_INVITO INT 4; STATO VARCHAR(15) 15; DATA_RISPOSTA DATE 3; ID_UTENTE atleta INT 4; ID_UTENTE coach INT 4; ID_LOBBY INT 4; DATA_INVIO DATE 3.

**LOBBY** — 268 byte  
ID_LOBBY INT 4; ID_UTENTE coach INT 4; NOME VARCHAR(40) 40; TIPO VARCHAR(20) 20; DESCRIZIONE VARCHAR(200) 200.

**PARTECIPAZIONE** — 16 byte  
ID_PARTECIPAZIONE INT 4; ID_INVITO INT 4; DATA_ORA_USCITA DATETIME 8.

**CATALOGO** — 68 byte  
ID_CATALOGO INT 4; NOME VARCHAR(40) 40; TIPO VARCHAR(20) 20; ID_UTENTE coach INT 4.

**ESERCIZIO** — 803 byte  
ID_ESERCIZIO INT 4; ID_UTENTE coach INT 4; DESCRIZIONE VARCHAR(500) 500; STATO VARCHAR(15) 15; TITOLO VARCHAR(50) 50; VIDEO VARCHAR(120) 120; ANALISI_X_AI VARCHAR(20) 20; FASCIA_ETA_CONSIGLIATA VARCHAR(15) 15; DIFFICOLTA VARCHAR(15) 15; MUSCOLO_PRIM VARCHAR(30) 30; MUSCOLO_SEC VARCHAR(30) 30.

**PARAMETRO_ESERCIZIO** — 224 byte  
ID_PARAMETRO INT 4; id_esercizio INT 4; nome_parametro VARCHAR(40) 40; landmark_rif VARCHAR(30) 30; valore_min FLOAT 4; valore_max FLOAT 4; valore_target FLOAT 4; tolleranza FLOAT 4; unita VARCHAR(10) 10; descrizione_errore VARCHAR(120) 120.

**SCHEDA** — 250 byte  
ID_SCHEDA INT 4; ID_ALLENAMENTO INT 4; TIPOLOGIA VARCHAR(20) 20; RIPETIZIONI INT 4; SERIE INT 4; DESCRIZIONE VARCHAR(200) 200; ID_UTENTE coach INT 4; ID_UTENTE atleta INT 4; DATA_CREAZIONE DATE 3; DATA_ASSEGNAZIONE DATE 3.

**SCHEDA_ESERCIZIO** — 30 byte  
ID_SCHEDA INT 4; ID_ESERCIZIO INT 4; ORDINE INT 4; SERIE INT 4; RIPETIZIONI INT 4; TEMPO VARCHAR(10) 10.

**ALLENAMENTO** — 59 byte  
ID_ALLENAMENTO INT 4; ID_UTENTE atleta INT 4; DATA_ORA_FINE DATETIME 8; DATA_ORA_AVVIO DATETIME 8; TIPOLOGIA VARCHAR(20) 20; STATO VARCHAR(15) 15.

**ESECUZIONE** — 232 byte  
id_esec INT 4; n_serie INT 4; n_rep INT 4; durata_sec INT 4; peso FLOAT 4; rating_ai FLOAT 4; errori_rilevati VARCHAR(200) 200; id_allenamento INT 4; id_esercizio INT 4.

**DIRETTA** — 54 byte  
ID_DIRETTA INT 4; ID_ALLENAMENTO INT 4; TIMESTAMP_INIZIO DATETIME 8; TIMESTAMP_FINE DATETIME 8; STATO VARCHAR(15) 15; VISIBILITA VARCHAR(15) 15.

**PARTECIPA_DIRETTA** — 16 byte  
id_utente INT 4; id_diretta INT 4; TIMESTAMP_PARTECIPAZIONE DATETIME 8.

## Ipotesi di popolamento

I volumi non sono misure: sono lo scenario di riferimento usato per la stima. Il popolamento iniziale è il volume al termine del primo anno. Il tasso di crescita è fisso e coincide con l’incremento previsto nel secondo anno.

- 1.000 atleti, 40 coach e 2 amministratori. Ogni anno +500 atleti e +15 coach. Nessun utente con entrambi i ruoli.
- Ogni coach ha 2 certificazioni e 1 lobby. Ogni lobby ha un catalogo; esiste anche 1 catalogo generale.
- Ogni atleta riceve 2 inviti. Ogni atleta ha 1 partecipazione, nata dall’invito accettato.
- Il 60% degli atleti e tutti i coach hanno un abbonamento; lo storico medio è 1,2 periodi. Il 40% degli atleti ha un servizio coach.
- Catalogo generale: 40 esercizi, +4 all’anno. Ogni coach ha 8 esercizi propri. Ogni esercizio ha 4 parametri di analisi.
- Ogni atleta ha 3 schede da 6 esercizi. Ogni anno ogni atleta già presente carica 1 scheda nuova e ogni nuovo atleta ne carica 3.
- Ogni atleta svolge 3 allenamenti a settimana per 48 settimane, cioè 144 allenamenti all’anno, da 6 esecuzioni. Il 40% degli allenamenti ha una diretta, con 1,5 partecipanti in media.

## 3.4.1 Tabella popolamento iniziale

| Tipo entità | Dimensione record (byte) | Popolamento iniziale | Tasso di crescita annuale |
|---|---:|---:|---:|
| UTENTE | 263 | 1.042 | +515 |
| ATLETA | 134 | 1.000 | +500 |
| COACH | 144 | 40 | +15 |
| CERTIFICAZIONE | 157 | 80 | +30 |
| ABBONAMENTO | 29 | 768 | +378 |
| SERVIZIO_COACH | 22 | 400 | +200 |
| INVITO | 37 | 2.000 | +1.000 |
| LOBBY | 268 | 40 | +15 |
| PARTECIPAZIONE | 16 | 1.000 | +500 |
| CATALOGO | 68 | 41 | +15 |
| ESERCIZIO | 803 | 360 | +124 |
| PARAMETRO_ESERCIZIO | 224 | 1.440 | +496 |
| SCHEDA | 250 | 3.000 | +2.500 |
| SCHEDA_ESERCIZIO | 30 | 18.000 | +15.000 |
| ALLENAMENTO | 59 | 144.000 | +216.000 |
| ESECUZIONE | 232 | 864.000 | +1.296.000 |
| DIRETTA | 54 | 57.600 | +86.400 |
| PARTECIPA_DIRETTA | 16 | 86.400 | +129.600 |

Dimensione iniziale = somma di (dimensione record × popolamento iniziale) = 215.899.386 byte = **205,90 MB**.

Incremento annuo = somma di (dimensione record × tasso di crescita) = 321.715.593 byte = **306,81 MB**.

`ESECUZIONE` pesa 191,16 MB, il 92,8% del totale iniziale. `ALLENAMENTO` pesa 8,10 MB. Indici, spazio libero delle pagine e overhead del DBMS non sono inclusi.

## 3.4.2 Crescita annuale

La dimensione all’anno *n* è: dimensione iniziale + (*n* − 1) × incremento annuo.

| Anno | Dimensione (byte) | Dimensione (MB) |
|---|---:|---:|
| 1 | 215.899.386 | 205,90 |
| 2 | 537.614.979 | 512,71 |
| 3 | 859.330.572 | 819,52 |
| 4 | 1.181.046.165 | 1.126,33 |
| 5 | 1.502.761.758 | 1.433,15 |

![Stima dimensionale del database FIT AI negli anni da 1 a 5](stima-dimensionale-db.svg)
