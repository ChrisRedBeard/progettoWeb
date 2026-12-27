# 3.5 Modello di visibilità — Atleta

Tipo di utente: **Atleta**.

Per ogni entità del database definitivo (`DB DEF WEB.drawio`) si indica cosa vede l’atleta:

- **ONE**: una sola tupla
- **SUBSET**: un sottoinsieme di tuple
- **ALL**: tutte le tuple

Le operazioni seguono la matrice CRUDS dell’atleta in `documentazione/goals/stakeholder-e-goal.md`. C crea, R legge una singola istanza, U aggiorna, D elimina, S ricerca o consulta un insieme. `_` indica operazione non concessa. Nella colonna D, `F` è cancellazione fisica, `L` è cancellazione logica e `F/L` è fisica o logica.

L’atleta non è amministratore: su nessuna entità vede ALL. Vede il proprio profilo, i propri dati e il sottoinsieme legato al catalogo pubblicato, alle schede, agli inviti ricevuti e ai coach che lo invitano.

## Controllo delle etichette sul diagramma

Etichette rosse lette sul modello atleta in `DB DEF WEB.drawio`, copia con ATLETA a sinistra di UTENTE. Sul diagramma non compare nessuna etichetta `ALL -`.

| Entità | Etichetta sul diagramma | Visibilità | Operazioni rispetto al CRUDS |
|---|---|---|---|
| UTENTE | `ONE - CRUD_` | ONE è corretta: vede il proprio profilo | `CRUD_` è corretta (G1.1–G1.6) |
| ATLETA | `ONE - CRUD_` | ONE è corretta: vede la propria specializzazione | `CRUD_` è corretta (G1.1–G1.6) |
| COACH | `SUBSET - _R___` | SUBSET è corretta: vede il coach che invita | `_R___` è corretta (G5.2) |
| CERTIFICAZIONI | `SUBSET - _R___` | SUBSET è corretta: vede le certificazioni di quel coach | `_R___` è corretta (G5.2) |
| ABBONAMENTO | `SUBSET - C_U_S` | SUBSET è corretta: vede i propri periodi | `C_U_S` è corretta (G7.1–G7.3) |
| SERVIZIO COACH | `SUBSET - C_U_S` | SUBSET è corretta: vede i propri servizi | `C_U_S` è corretta (G7.4, G7.6, G7.7) |
| PARTECIPAZIONE | `SUBSET - C_U__` | SUBSET è corretta: vede le proprie appartenenze | `C_U__` è corretta (G5.3) |
| LOBBY | nessuna etichetta di accesso | Nessun accesso operativo è corretto | Nessun goal concede operazioni sulla lobby |
| INVITO | `SUBSET - _RU_S` | SUBSET è corretta: consulta i propri inviti | `_RU_S` è corretta (G5.1, G5.3, G5.4, G5.5) |
| CATALOGO | `SUBSET - _R__S` | SUBSET è corretta: vede il catalogo pubblicato | `_R__S` è corretta (G2.1) |
| ESERCIZIO | `SUBSET - _R__S` | SUBSET è corretta: vede gli esercizi pubblicati | `_R__S` è corretta (G2.1) |
| SCHEDA | `SUBSET - CRUDS` | SUBSET è corretta: vede le proprie schede e quelle assegnate | `CRUDS` è corretta (G3.1–G3.4; D è cancellazione logica) |
| ESECUZIONE | `SUBSET - CR__S` | SUBSET è corretta: vede le proprie esecuzioni | `CR__S` è corretta (G8.1, G8.4, G4.1) |
| ALLENAMENTO | `SUBSET - C_U_S` | SUBSET è corretta: vede le proprie sessioni | `C_U_S` è corretta (G8.1, G8.5, G4.1) |
| DIRETTA | `SUBSET - C_U__` | SUBSET è corretta: nel tempo avvia più dirette | `C_U__` è corretta (G8.3, G6.1, G8.5) |
| PARAMETRO_ESERCIZIO | assente sul modello atleta | Nessun accesso | Nessun goal legge i parametri. Il feedback di G8.4 sta su rating ed errori dell’esecuzione |

`ONE` è corretta sul profilo. `SUBSET` è corretta sulle altre entità etichettate. Le etichette del modello atleta coincidono con il CRUDS.

## Modello corretto

| Entità | Visibilità | C | R | U | D | S | Pagina | Perché |
|---|---|---|---|---|---|---|---|---|
| UTENTE | ONE | ● | ● | ● | F/L | | Profilo atleta | G1: registra, vede, modifica ed elimina solo il proprio account |
| ATLETA | ONE | ● | ● | ● | F/L | | Profilo atleta | Stesso profilo: obiettivo, altezza, peso, consenso camera e feedback vocale stanno sull’atleta |
| COACH | SUBSET | | ● | | | | Invito | G5.2: vede il profilo del coach che invita, con esperienza e tariffa |
| CERTIFICAZIONI | SUBSET | | ● | | | | Invito | G5.2: vede le certificazioni di quel coach |
| ABBONAMENTO | SUBSET | ● | | ● | | ● | Abbonamento AI | G7.1–G7.3: acquista, consulta e annulla i propri abbonamenti. Ogni rinnovo è una nuova istanza |
| SERVIZIO COACH | SUBSET | ● | | ● | | ● | Servizi coach | G7.4, G7.6, G7.7: attiva, interrompe e consulta i propri servizi |
| LOBBY | SUBSET | | | | | | Invito | Vede la lobby indicata dall’invito. Nessun goal gli concede operazioni sulla lobby |
| INVITO | SUBSET | | ● | ● | | ● | Inviti | G5: vede un invito, ne consulta lo stato, lo accetta o lo rifiuta modificandolo |
| PARTECIPAZIONE | SUBSET | ● | | ● | | | Invito | G5.3: accettando l’invito attiva l’appartenenza. L’uscita aggiorna la partecipazione |
| CATALOGO | SUBSET | | ● | | | ● | Esplora | G2.1: consulta il catalogo pubblicato |
| ESERCIZIO | SUBSET | | ● | | | ● | Esplora | G2.1: consulta gli esercizi pubblicati, con dettaglio |
| PARAMETRO_ESERCIZIO | — | | | | | | — | Nessun goal legge i parametri. Servono all’analisi AI |
| SCHEDA | SUBSET | ● | ● | ● | L | ● | Scheda | G3: crea, consulta, aggiorna caricando una nuova scheda ed elimina in modo logico una scheda che ha creato |
| ALLENAMENTO | SUBSET | ● | | ● | | ● | Allenamento | G8.1 avvia la sessione, G8.5 la chiude, G4.1 consulta le proprie sessioni |
| ESECUZIONE | SUBSET | ● | ● | | | ● | Allenamento | G8.1 registra l’esecuzione, G8.4 vede il feedback, G4.1 consulta esecuzioni ed errori |
| DIRETTA | SUBSET | ● | | ● | | | Allenamento | G8.3 avvia la diretta, G6.1 ne imposta la modalità privata, G8.5 la chiude |

## Relazioni

La visibilità della relazione segue le tuple che l’atleta può già vedere sulle entità collegate.

| Relazione | Visibilità | Operazioni | Nota |
|---|---|---|---|
| IS-A (Utente–Atleta) | ONE | R | Il proprio legame di specializzazione |
| IS-A (Utente–Coach) | SUBSET | R | Solo i coach che lo invitano |
| Sottoscrive | SUBSET | C, U, S | I propri periodi di abbonamento |
| Carica | SUBSET | R | Certificazioni del coach che invita |
| Attiva | SUBSET | C, U, S | I propri servizi coach |
| Eroga | SUBSET | R | Coach del servizio attivato |
| Riceve | SUBSET | R, U, S | Inviti ricevuti |
| Riferito_a | SUBSET | R | Lobby indicata dall’invito |
| Associato | SUBSET | C, U | Partecipazione nata dall’invito accettato |
| Consulta | SUBSET | R, S | Catalogo pubblicato |
| Contiene | SUBSET | R, S | Esercizi del catalogo pubblicato |
| Crea (Esercizio) | — | | Esercizi privati del coach, fuori dalla vista dell’atleta |
| Analizza | — | | Parametri fuori dai goal dell’atleta |
| Crea (Scheda) | SUBSET | C, R, U, L, S | Schede create dall’atleta |
| Assegna | SUBSET | R, S | Schede assegnate dal coach |
| Compone-Composta | SUBSET | C, R, U, S | Serie, ripetizioni e tempo delle schede visibili |
| Avvia | SUBSET | C, U, S | Propri allenamenti |
| Segue | SUBSET | C, S | Scheda scelta nella sessione |
| Comprende | SUBSET | C, R, S | Esecuzioni dei propri allenamenti |
| Riferita_a | SUBSET | R, S | Esercizio dell’esecuzione |
| Avviata_in | SUBSET | C, U | Diretta del proprio allenamento |
| Partecipa | — | | Ingresso del coach, fuori dalle operazioni dell’atleta |

I pagamenti di G7.5 e G7.8 restano fuori da questo modello: nel database definitivo non esiste un’entità Pagamento.
