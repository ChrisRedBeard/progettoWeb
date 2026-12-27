# 3.5 Modello di visibilità — Coach

Tipo di utente: **Coach**.

Per ogni entità del database definitivo (`DB DEF WEB.drawio`) si indica cosa vede il coach:

- **ONE**: una sola tupla
- **SUBSET**: un sottoinsieme di tuple
- **ALL**: tutte le tuple

Le operazioni seguono la matrice CRUDS del coach in `documentazione/goals/stakeholder-e-goal.md`. C crea, R legge una singola istanza, U aggiorna, D elimina, S ricerca o consulta un insieme. `_` indica operazione non concessa. Nella colonna D, `F` è cancellazione fisica e `F/L` è fisica o logica.

Il coach non è amministratore: su nessuna entità vede ALL. Vede il proprio profilo, i propri dati e il sottoinsieme legato alle lobby, agli atleti seguiti, al catalogo pubblicato e ai propri esercizi privati.

## Controllo delle etichette sul diagramma

Etichette rosse lette sul modello coach in `DB DEF WEB.drawio`, copia con COACH a destra di UTENTE. Sul diagramma non compare nessuna etichetta `ALL -`.

| Entità | Etichetta sul diagramma | Visibilità | Operazioni rispetto al CRUDS |
|---|---|---|---|
| UTENTE | `ONE - CRUD_` | ONE è corretta: vede solo il proprio profilo | `CRUD_` è corretta (G1.1–G1.4) |
| COACH | `ONE - CRUD_` | ONE è corretta: vede solo la propria specializzazione | `CRUD_` è corretta (G1.1–G1.4) |
| ATLETA | `SUBSET - _R__S` | SUBSET è corretta: vede gli atleti delle proprie lobby | `_R__S` è corretta (G9.3) |
| CERTIFICAZIONI | `SUBSET - C_UDS` | SUBSET è corretta: vede solo le proprie certificazioni | `C_UDS` è corretta (G10.1–G10.4; la matrice non marca R) |
| SERVIZIO COACH | `SUBSET - ____S` | SUBSET è corretta: vede solo i servizi che eroga | `____S` è corretta (G7.5) |
| LOBBY | `SUBSET - C_U_S` | SUBSET è corretta: vede solo le lobby che ha creato | `C_U_S` è corretta (G9.1, G9.2, G9.4; la matrice non marca R né D) |
| INVITO | `SUBSET - C_U_S` | SUBSET è corretta: consulta tutti i propri inviti | `C_U_S` è corretta (G5.1–G5.3) |
| CATALOGO | `SUBSET - _R__S` | SUBSET è corretta | `_R__S` è corretta (G2.1) |
| ESERCIZIO | `SUBSET - CR__S` | SUBSET è corretta: vede il catalogo pubblicato e i propri esercizi privati | `CR__S` è corretta (G2) |
| PARAMETRO_ESERCIZIO | nessuna etichetta di accesso | Nessun accesso è corretto | Nessun goal concede R o U sui parametri |
| SCHEDA | `SUBSET - CRU_S` | SUBSET è corretta: vede le schede che assegna e quelle degli atleti seguiti | `CRU_S` è corretta (G3; la matrice non concede D) |
| ALLENAMENTO | `SUBSET - ____S` | SUBSET è corretta: consulta le sessioni dei membri | `____S` è corretta (G4.1) |
| ESECUZIONE | `SUBSET - ____S` | SUBSET è corretta: consulta le esecuzioni di quelle sessioni | `____S` è corretta (G4.1) |
| DIRETTA | `SUBSET - CR___` | SUBSET è corretta: nel tempo entra in più dirette dei membri | `CR___` è corretta (G6.1) |
| ABBONAMENTO | assente | Manca: deve essere SUBSET | Manca: G7.1–G7.3 concedono C, R e U |
| PARTECIPAZIONE | assente | Manca: deve essere SUBSET | Manca: G9.3 concede S sui membri attivi |

`ONE` è corretta sul profilo. `SUBSET` è corretta sulle altre entità già etichettate. Restano da aggiungere sul diagramma ABBONAMENTO `SUBSET - CRU__` e PARTECIPAZIONE `SUBSET - ____S`.

## Modello corretto

| Entità | Visibilità | C | R | U | D | S | Pagina | Perché |
|---|---|---|---|---|---|---|---|---|
| UTENTE | ONE | ● | ● | ● | F/L | | Profilo coach | G1: registra, vede, modifica ed elimina solo il proprio account |
| COACH | ONE | ● | ● | ● | F/L | | Profilo coach | Stesso profilo: link social, livello di esperienza e tariffa stanno sul coach |
| ATLETA | SUBSET | | ● | | | ● | Scheda cliente | Vede gli atleti delle proprie lobby (G9.3). Non crea, non modifica e non elimina l’account dell’atleta |
| CERTIFICAZIONI | SUBSET | ● | | ● | F | ● | Profilo coach | G10: inserisce, consulta, modifica ed elimina solo le proprie certificazioni |
| ABBONAMENTO | SUBSET | ● | ● | ● | | | Abbonamento coach | G7.1–G7.3: sottoscrive, vede e disdice il proprio abbonamento. Ogni rinnovo è una nuova istanza, quindi il sottoinsieme è quello dei propri periodi |
| SERVIZIO COACH | SUBSET | | | | | ● | Servizi erogati | G7.5: consulta i servizi che eroga. Attivazione e interruzione sono dell’atleta |
| LOBBY | SUBSET | ● | | ● | | ● | Lobby | G9: crea le proprie lobby, le consulta e ne modifica nome, descrizione e capienza |
| INVITO | SUBSET | ● | | ● | | ● | Inviti | G5: crea un invito, consulta i propri inviti e ne revoca uno modificando lo stato |
| PARTECIPAZIONE | SUBSET | | | | | ● | Lobby | G9.3: consulta i membri attivi. La partecipazione nasce quando l’atleta accetta l’invito |
| CATALOGO | SUBSET | | ● | | | ● | Libreria esercizi | G2.1: consulta il catalogo pubblicato. Il catalogo degli altri coach resta fuori |
| ESERCIZIO | SUBSET | ● | ● | | | ● | Libreria esercizi | G2: consulta gli esercizi pubblicati, crea un esercizio privato e consulta i propri. Non modifica e non elimina |
| PARAMETRO_ESERCIZIO | — | | | | | | — | Nessun goal del coach legge o aggiorna i parametri. Servono all’analisi AI degli esercizi pubblicati |
| SCHEDA | SUBSET | ● | ● | ● | | ● | Schede | G3: carica una scheda, ne consulta elenco e dettaglio, la aggiorna caricandone una nuova, la assegna e chiude l’assegnazione. Non la elimina |
| ALLENAMENTO | SUBSET | | | | | ● | Scheda cliente | G4.1: consulta le sessioni dei membri attivi delle proprie lobby con servizio attivo |
| ESECUZIONE | SUBSET | | | | | ● | Scheda cliente | G4.1: consulta esecuzioni ed errori delle stesse sessioni |
| DIRETTA | SUBSET | ● | ● | | | | Diretta | G6.1: entra nella diretta non privata di un membro e la vede. L’ingresso è la creazione della partecipazione alla diretta |

Etichetta da riportare sul diagramma, nello stesso formato delle voci attuali:

| Entità | Etichetta corretta |
|---|---|
| UTENTE | `ONE - CRUD_` |
| COACH | `ONE - CRUD_` |
| ATLETA | `SUBSET - _R__S` |
| CERTIFICAZIONI | `SUBSET - C_UDS` |
| ABBONAMENTO | `SUBSET - CRU__` |
| SERVIZIO COACH | `SUBSET - ____S` |
| LOBBY | `SUBSET - C_U_S` |
| INVITO | `SUBSET - C_U_S` |
| PARTECIPAZIONE | `SUBSET - ____S` |
| CATALOGO | `SUBSET - _R__S` |
| ESERCIZIO | `SUBSET - CR__S` |
| PARAMETRO_ESERCIZIO | nessuna etichetta di accesso |
| SCHEDA | `SUBSET - CRU_S` |
| ALLENAMENTO | `SUBSET - ____S` |
| ESECUZIONE | `SUBSET - ____S` |
| DIRETTA | `SUBSET - CR___` |

## Relazioni

La visibilità della relazione segue le tuple che il coach può già vedere sulle entità collegate.

| Relazione | Visibilità | Operazioni | Nota |
|---|---|---|---|
| IS-A (Utente–Coach) | ONE | R | Il proprio legame di specializzazione |
| IS-A (Utente–Atleta) | SUBSET | R, S | Solo gli atleti delle proprie lobby |
| Sottoscrive | SUBSET | C, R, U | I propri periodi di abbonamento |
| Carica | SUBSET | C, U, S | Caricamento delle proprie certificazioni |
| Eroga | SUBSET | S | Servizi erogati dal coach |
| Attiva | SUBSET | S | Stesso sottoinsieme, visto dal lato del servizio |
| Crea (Lobby) | SUBSET | C, U, S | Lobby create dal coach |
| Crea (Invito) | SUBSET | C, U, S | Inviti creati dal coach |
| Riceve | SUBSET | S | Destinatario dei propri inviti |
| Riferito_a | SUBSET | C, S | Lobby a cui è destinato l’invito |
| Associato | SUBSET | S | Partecipazione nata da un proprio invito accettato |
| Istanzia | SUBSET | R, S | Eventuale catalogo proprio; il catalogo generale non ha coach |
| Consulta | — | | Relazione dell’atleta con il catalogo |
| Contiene | SUBSET | R, S | Esercizi del catalogo pubblicato e del proprio catalogo |
| Crea (Esercizio) | SUBSET | C, R, S | Solo gli esercizi privati del coach |
| Analizza | — | | Parametri fuori dai goal del coach |
| Crea (Scheda, lato atleta) | SUBSET | R, S | Schede create dall’atleta seguito, se rientrano nella consultazione |
| Assegna | SUBSET | C, R, U, S | Assegnazione e chiusura dell’assegnazione |
| Compone-Composta | SUBSET | C, R, U, S | Serie, ripetizioni e tempo della scheda caricata |
| Avvia | SUBSET | S | Sessioni dei membri consultabili |
| Segue | SUBSET | S | Scheda seguita in quelle sessioni |
| Comprende | SUBSET | S | Esecuzioni di quelle sessioni |
| Riferita_a | SUBSET | S | Esercizio dell’esecuzione consultata |
| Avviata_in | SUBSET | R | Diretta della sessione a cui il coach può entrare |
| Partecipa | SUBSET | C, R | Ingresso del coach nella diretta, con timestamp |

Le commissioni di G7.4 restano fuori da questo modello: nel database definitivo non esiste un’entità Commissione.
