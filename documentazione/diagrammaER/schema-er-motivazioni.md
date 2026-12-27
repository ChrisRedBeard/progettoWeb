# Schema E-R – progettoWeb: motivazioni delle scelte

File del diagramma: `DB DEF WEB.drawio` (notazione italiana: rettangoli = entità, rombi = associazioni, ● identificatore, ○ attributo). Sullo stesso file è scritto lo schema relazionale. Il dizionario dei termini, nel formato richiesto dalle slide, è `dizionario-dei-dati.md`.

## Come leggere le cardinalità (min,max)
La coppia sul ramo dice quante volte una singola istanza dell'entità partecipa all'associazione.
- min 0 → **subset**: partecipa solo un sottoinsieme delle istanze (partecipazione parziale)
- min 1 → **all**: partecipano tutte le istanze (partecipazione totale)
- max 1 → **1**: ogni istanza partecipa al massimo una volta; max N → più volte
- (1,1) = all + 1 · (0,1) = subset + 1 · (1,N) = all, molte · (0,N) = subset, molte

## Generalizzazioni
- **Utente → Atleta, Coach (p,s)**: parziale, perché `ADMIN` sta su Utente e un amministratore può non essere né atleta né coach; sovrapposta, perché le due IS-A sono indipendenti e un coach può essere anche atleta. Gli attributi comuni (nome, cognome, telefono, genere, data di nascita, email, foto, admin, stato) stanno sul padre. Anche Sottoscrive è sul padre: atleta e coach possono entrambi avere un abbonamento, distinto da `TIPO`.

## Associazioni
| Associazione | Cardinalità | Perché |
|---|---|---|
| IS-A | Utente (0,1) – Atleta (1,1) | Ogni atleta è un utente; un utente può non essere atleta |
| IS-A | Utente (0,1) – Coach (1,1) | Ogni coach è un utente; un utente può non essere coach |
| Sottoscrive | Utente (0,N) – Abbonamento (1,1) | Un utente appena registrato può non aver ancora pagato; i rinnovi creano più periodi. Un solo Abbonamento, distinto da `TIPO` |
| Carica | Coach (0,N) – Certificazioni (1,1) | Attributo multivalore promosso a entità; data e orario di caricamento stanno sulla relazione |
| Eroga | Coach (0,N) – Servizio coach (1,1) | Ogni servizio è erogato da un solo coach |
| Attiva | Atleta (0,N) – Servizio coach (1,1) | Ogni servizio appartiene a un atleta; lo storico conserva più rapporti |
| Crea | Coach (0,N) – Lobby (1,1) | Ogni lobby ha un solo coach creatore |
| Crea | Coach (0,N) – Invito (1,1) | Il mittente è sempre il coach; data e orario di creazione stanno sulla relazione |
| Riceve | Atleta (0,N) – Invito (1,1) | Ogni invito ha un solo atleta destinatario; data e orario di ricezione stanno sulla relazione |
| Riferito_a | Invito (1,1) – Lobby (0,N) | Ogni invito specifica la lobby; una lobby può ricevere molti inviti |
| Associato | Invito (0,1) – Partecipazione (1,1) | Solo l’invito accettato genera la partecipazione; l’uscita si registra su Partecipazione |
| Istanzia | Coach (0,N) – Catalogo (0,1) | Il catalogo generale non ha coach; un coach può avere più cataloghi propri |
| Consulta | Atleta (0,1) – Catalogo (0,1) | Il diagramma limita la consultazione a un catalogo per atleta e a un atleta per catalogo |
| Contiene | Catalogo (0,N) – Esercizio (0,1) | Un esercizio sta al massimo in un catalogo; un catalogo nuovo può essere vuoto |
| Crea | Coach (0,N) – Esercizio (0,1) | Solo gli esercizi del coach hanno un autore; il catalogo generale resta senza coach |
| Analizza | Esercizio (0,N) – Parametro_esercizio (1,1) | I parametri servono solo agli esercizi con analisi; ogni parametro appartiene a un esercizio |
| Crea | Atleta (0,N) – Scheda (0,1) | L’atleta può scrivere le proprie schede; una scheda assegnata dal coach non passa da questa Crea |
| Assegna | Coach (0,N) – Scheda (0,1) | Una scheda dell’atleta non ha coach; `DATA_ASSEGNAZIONE` sta sulla Scheda |
| Compone-Composta | Scheda (1,N) – Esercizio (0,N) | N:N; serie, ripetizioni e tempo stanno sul legame; una scheda ha almeno un esercizio |
| Avvia | Atleta (0,N) – Allenamento (1,1) | Ogni allenamento è di un solo atleta; data e orari stanno sulla relazione |
| Segue | Allenamento (0,1) – Scheda (0,N) | Un allenamento può essere libero; una scheda può essere seguita in più allenamenti |
| Comprende | Allenamento (0,N) – Esecuzione (1,1) | Un allenamento interrotto subito può non avere esecuzioni |
| Riferita_a | Esecuzione (0,1) – Esercizio (0,N) | Il diagramma ammette un’esecuzione senza esercizio; ogni esercizio può comparire in molte esecuzioni |
| Avviata_in | Allenamento (0,1) – Diretta (1,1) | La diretta è opzionale e appartiene a un solo allenamento |
| Partecipa | Coach (0,1) – Diretta (0,1) | Una diretta ha al massimo un coach; il timestamp di ingresso sta sulla relazione |

## Altre scelte
- **Invito è un'entità** e non un'associazione: un'istanza di associazione è identificata dalla coppia atleta-coach, quindi non si potrebbe registrare un secondo invito tra le stesse persone.
- **Partecipazione è distinta dall'Invito**: l'invito conserva stato e risposta; la partecipazione nasce solo dopo l'accettazione e registra `DATA_ORA_USCITA` quando l'atleta lascia la lobby.
- **Abbonamento unico**: atleta e coach sottoscrivono la stessa entità; `TIPO` distingue i due periodi. Importo e stato del vecchio modello non sono più attributi dell'Abbonamento.
- **Servizio coach è distinto dall'Abbonamento**: il primo è il rapporto a pagamento tra atleta e coach; il secondo abilita l'utente all'uso degli strumenti di FIT AI.
- **Catalogo è un'entità**: raccoglie gli esercizi con Contiene. Istanzia lega il catalogo al coach; il catalogo generale resta senza coach. Consulta registra quale catalogo vede l'atleta.
- **Esercizio del coach e esercizio di catalogo**: Crea collega il coach solo agli esercizi che ha creato. Stato consente di archiviare un esercizio senza perdere i riferimenti storici. Video, difficoltà e muscoli stanno nello schema relazionale; categoria e fascia d'età stanno sul diagramma.
- **Parametro_esercizio**: le soglie del gesto (landmark, min, max, target, tolleranza) sono un'entità, così un esercizio può avere più controlli e ogni errore ha una descrizione.
- **Errori e rating stanno sull'Esecuzione**: `RATING_AI` ed `ERRORI_RILEVATI` sono attributi opzionali dell'esecuzione, non un'entità Errore separata. Durata e peso restano opzionali perché non tutte le serie li usano.
- **Scheda creata o assegnata**: Crea dell'atleta e Assegna del coach sono due relazioni distinte, entrambe opzionali sul lato Scheda. Serie e ripetizioni compaiono sia sulla Scheda nello schema relazionale sia su Compone-Composta nel diagramma; la prescrizione per esercizio resta sul legame, insieme a tempo e ordine.
- **Allenamento al posto della Sessione**: l'atleta avvia l'allenamento, può seguire una scheda, registra le esecuzioni e può avviare una diretta.
- **Diretta**: visibilità, inizio e fine stanno sull'entità. Il coach entra con Partecipa. L'atleta è già legato all'allenamento da Avvia, quindi non compare su Partecipa.
- **Consensi sull'Atleta**: `consenso_vocale` e `consenso_cam` stanno sull'Atleta. Senza consenso camera non ci sono analisi AI né rating sull'esecuzione.
- **Fuori da questo database**: chat, messaggi, pagamenti delle commissioni, materiale esercizio come entità, monitoraggio AI e ciclo di vita dei modelli AI non fanno parte di `DB DEF WEB.drawio`.

## Vincoli esterni
Vincoli di integrità non esprimibili nello schema
V1 · Un Invito è creato dal Coach della Lobby a cui è Riferito_a ed è ricevuto da un Atleta.
V2 · Una Partecipazione esiste solo per un Invito con stato di accettazione.
V3 · `DATA_ORA_USCITA` è valorizzata solo dopo l’uscita dell’atleta dalla lobby; finché la partecipazione è attiva resta vuota.
V4 · Un Coach assegna Schede solo ad Atleti con Servizio coach attivo erogato da lui.
V5 · Se un Allenamento Segue una Scheda, la Scheda è dell’Atleta che ha avviato l’Allenamento.
V6 · La Diretta Avviata_in un Allenamento appartiene allo stesso Atleta dell’Allenamento.
V7 · Il Coach Partecipa a una Diretta solo se la Diretta non è privata, l’Allenamento Segue una Scheda assegnata da lui e il Servizio coach con quell’Atleta è attivo.
V8 · `RATING_AI` ed `ERRORI_RILEVATI` esistono solo se l’Esercizio ha `ANALISI_X_AI` e l’Atleta ha `consenso_cam`.
V9 · Un Esercizio creato da un Coach sta in un Catalogo istanziato da quel Coach; un Esercizio del catalogo generale non ha Coach.
V10 · `DATA_FINE` di Abbonamento e di Servizio coach è successiva a `DATA_INIZIO`.
V11 · Un Utente con `ADMIN` valorizzato può non partecipare a nessuna delle due IS-A.
V12 · Se Esecuzione è Riferita_a un Esercizio e l’Allenamento Segue una Scheda, l’Esercizio compare in Compone-Composta di quella Scheda.
V13 · La chiusura dell’Allenamento valorizza l’orario di fine e, se presente, `TIMESTAMP_FINE` della Diretta.
