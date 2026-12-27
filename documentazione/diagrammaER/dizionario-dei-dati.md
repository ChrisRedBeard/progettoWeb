# 3.2 Dizionario dei dati

Spiegazione dei termini usati nel database definitivo di FIT AI (`DB DEF WEB.drawio`): il diagramma E-R e lo schema relazionale scritto sullo stesso file.

Un attributo senza indicazione è obbligatorio. `(0,1)` indica un attributo opzionale. La cardinalità `(min,max)` è quella scritta sul ramo dell’entità. Dove il diagramma e il testo relazionale si completano, il dizionario riporta l’unione degli attributi.

## Entità

ET: Utente
DESCRIZIONE: entità per le informazioni comuni a chi usa l’applicazione. Generalizzazione parziale e sovrapposta `(p,s)` di Atleta e Coach: un utente può essere atleta, coach, entrambi, oppure nessuno dei due se è amministratore.
ATTRIBUTI:
A1: id (chiave primaria)
A2: nome
A3: cognome
A4: num_telefono
A5: genere
A6: data_nascita
A7: email
A8: foto (0,1)
A9: admin (0,1)
A10: stato

ET: Atleta
DESCRIZIONE: specializzazione di Utente. È chi si allena, consulta il catalogo, crea schede, avvia allenamenti e può attivare il servizio di un coach.
ATTRIBUTI:
A1: obiettivo
A2: altezza
A3: peso
A4: problemi_motori (0,1)
A5: consenso_vocale
A6: consenso_cam
Eredita da Utente: id, nome, cognome, num_telefono, genere, data_nascita, email, foto, admin, stato.

ET: Coach
DESCRIZIONE: specializzazione di Utente. È chi crea lobby, inviti, cataloghi ed esercizi, assegna schede, carica certificazioni ed eroga il proprio servizio.
ATTRIBUTI:
A1: link_social (0,1)
A2: livello_esperienza
Eredita da Utente: id, nome, cognome, num_telefono, genere, data_nascita, email, foto, admin, stato.

ET: Certificazioni
DESCRIZIONE: qualifica caricata da un coach. Ogni certificazione appartiene a un solo coach.
ATTRIBUTI:
A1: id_certificazione (chiave primaria)
A2: titolo
A3: ente_di_rilascio
A4: data_conseguimento
A5: data_scadenza (0,1)
A6: stato (presente nello schema relazionale)

ET: Abbonamento
DESCRIZIONE: periodo di accesso sottoscritto da un utente. Il tipo distingue l’abbonamento dell’atleta da quello del coach. Ogni rinnovo è una nuova istanza.
ATTRIBUTI:
A1: id_abbonamento (chiave primaria)
A2: tipo
A3: data_inizio
A4: data_fine

ET: Servizio coach
DESCRIZIONE: rapporto a pagamento tra un atleta e un coach, con importo e periodo di validità.
ATTRIBUTI:
A1: id_servizio (chiave primaria)
A2: data_inizio
A3: data_fine
A4: importo

ET: Lobby
DESCRIZIONE: gruppo creato da un coach per raccogliere gli atleti che segue. Gli inviti sono riferiti a una lobby.
ATTRIBUTI:
A1: id_lobby (chiave primaria)
A2: nome (presente sul diagramma)
A3: tipo (presente nello schema relazionale)
A4: descrizione

ET: Invito
DESCRIZIONE: richiesta inviata da un coach a un atleta per entrare in una lobby. Non è un’associazione: la stessa coppia può avere più inviti nel tempo.
ATTRIBUTI:
A1: id_invito (chiave primaria)
A2: stato
A3: data_risposta (0,1)
A4: data_invio (presente nello schema relazionale)

ET: Partecipazione
DESCRIZIONE: appartenenza nata da un invito accettato. Conserva l’uscita dalla lobby senza cancellare lo storico dell’invito.
ATTRIBUTI:
A1: id_partecipazione (chiave primaria)
A2: data_ora_uscita (0,1)

ET: Catalogo
DESCRIZIONE: raccolta di esercizi. Può essere il catalogo generale oppure un catalogo istanziato da un coach.
ATTRIBUTI:
A1: id_catalogo (chiave primaria)
A2: nome
A3: tipo

ET: Esercizio
DESCRIZIONE: movimento eseguibile in allenamento. Può stare in un catalogo, essere creato da un coach e avere parametri per l’analisi AI.
ATTRIBUTI:
A1: id_esercizio (chiave primaria)
A2: titolo
A3: descrizione
A4: stato
A5: categoria (presente sul diagramma)
A6: analisi_x_ai (0,1)
A7: fascia_eta_consigliata (0,1)
A8: video (0,1; presente nello schema relazionale)
A9: difficolta (presente nello schema relazionale)
A10: muscolo_prim (presente nello schema relazionale)
A11: muscolo_sec (0,1; presente nello schema relazionale)

ET: Parametro_esercizio
DESCRIZIONE: soglia di controllo del gesto associata a un esercizio. Serve all’analisi AI per riconoscere l’errore.
ATTRIBUTI:
A1: id_param (chiave primaria)
A2: nome
A3: landmark_rif (0,1)
A4: valore_min (0,1)
A5: valore_max (0,1)
A6: valore_target (0,1)
A7: tolleranza (0,1)
A8: unita
A9: descrizione_errore (0,1)

ET: Scheda
DESCRIZIONE: programma di esercizi seguito da un atleta. Può essere creata dall’atleta oppure assegnata da un coach.
ATTRIBUTI:
A1: id_scheda (chiave primaria)
A2: tipologia
A3: descrizione
A4: data_creazione
A5: data_assegnazione (0,1)
A6: serie (presente nello schema relazionale)
A7: ripetizioni (presente nello schema relazionale)

ET: Allenamento
DESCRIZIONE: sessione svolta da un atleta. Può seguire una scheda, contenere esecuzioni e avere una diretta.
ATTRIBUTI:
A1: id_allenamento (chiave primaria)
A2: tipologia
A3: stato

ET: Esecuzione
DESCRIZIONE: serie svolta dentro un allenamento. Conserva ripetizioni, durata, carico e, se l’analisi è attiva, rating ed errori.
ATTRIBUTI:
A1: id_esec (chiave primaria)
A2: n_serie
A3: n_rep
A4: durata_sec (0,1)
A5: peso (0,1)
A6: rating_ai (0,1)
A7: errori_rilevati (0,1)

ET: Diretta
DESCRIZIONE: trasmissione avviata dentro un allenamento. Il coach vi partecipa se la visibilità lo consente.
ATTRIBUTI:
A1: id_diretta (chiave primaria)
A2: timestamp_inizio
A3: timestamp_fine (0,1)
A4: visibilita
A5: timestamp_creazione (presente nello schema relazionale)
A6: stato (presente nello schema relazionale)

## Relazioni

REL: IS-A
DESCRIZIONE: specializzazione di Utente in Atleta. Un utente è al massimo un atleta; ogni atleta è un utente.
ENTITÀ: Utente (0,1) — Atleta (1,1)
ATTRIBUTI: nessuno

REL: IS-A
DESCRIZIONE: specializzazione di Utente in Coach. Un utente è al massimo un coach; ogni coach è un utente. Le due IS-A sono indipendenti.
ENTITÀ: Utente (0,1) — Coach (1,1)
ATTRIBUTI: nessuno

REL: Sottoscrive
DESCRIZIONE: utente che sottoscrive un abbonamento. Un utente può avere più periodi nel tempo; ogni abbonamento appartiene a un solo utente.
ENTITÀ: Utente (0,N) — Abbonamento (1,1)
ATTRIBUTI: nessuno

REL: Carica
DESCRIZIONE: coach che carica una certificazione.
ENTITÀ: Coach (0,N) — Certificazioni (1,1)
ATTRIBUTI:
A1: data_caricamento
A2: orario

REL: Eroga
DESCRIZIONE: coach che eroga il servizio.
ENTITÀ: Coach (0,N) — Servizio coach (1,1)
ATTRIBUTI: nessuno

REL: Attiva
DESCRIZIONE: atleta che attiva il servizio del coach.
ENTITÀ: Atleta (0,N) — Servizio coach (1,1)
ATTRIBUTI: nessuno

REL: Crea
DESCRIZIONE: coach che crea la lobby.
ENTITÀ: Coach (0,N) — Lobby (1,1)
ATTRIBUTI: nessuno

REL: Crea
DESCRIZIONE: coach che crea l’invito. Data e orario di creazione stanno sulla relazione; nello schema relazionale diventano data_invio.
ENTITÀ: Coach (0,N) — Invito (1,1)
ATTRIBUTI:
A1: data_creazione
A2: orario

REL: Riceve
DESCRIZIONE: atleta destinatario dell’invito.
ENTITÀ: Atleta (0,N) — Invito (1,1)
ATTRIBUTI:
A1: data_ricezione
A2: orario

REL: Riferito_a
DESCRIZIONE: lobby a cui è destinato l’invito.
ENTITÀ: Invito (1,1) — Lobby (0,N)
ATTRIBUTI: nessuno

REL: Associato
DESCRIZIONE: partecipazione nata da un invito. Solo un invito accettato ha una partecipazione; ogni partecipazione è legata a un solo invito.
ENTITÀ: Invito (0,1) — Partecipazione (1,1)
ATTRIBUTI: nessuno

REL: Istanzia
DESCRIZIONE: coach che crea un proprio catalogo. Il catalogo generale non ha coach.
ENTITÀ: Coach (0,N) — Catalogo (0,1)
ATTRIBUTI: nessuno

REL: Consulta
DESCRIZIONE: atleta che consulta un catalogo.
ENTITÀ: Atleta (0,1) — Catalogo (0,1)
ATTRIBUTI: nessuno

REL: Contiene
DESCRIZIONE: esercizi raccolti in un catalogo. Un esercizio appartiene al massimo a un catalogo.
ENTITÀ: Catalogo (0,N) — Esercizio (0,1)
ATTRIBUTI: nessuno

REL: Crea
DESCRIZIONE: coach che crea un esercizio. Gli esercizi del catalogo generale non hanno coach. Data e orario di creazione stanno sulla relazione.
ENTITÀ: Coach (0,N) — Esercizio (0,1)
ATTRIBUTI:
A1: data_creazione
A2: orario

REL: Analizza
DESCRIZIONE: parametri di controllo associati a un esercizio. Un esercizio senza analisi può non averne; ogni parametro appartiene a un solo esercizio.
ENTITÀ: Esercizio (0,N) — Parametro_esercizio (1,1)
ATTRIBUTI: nessuno

REL: Crea
DESCRIZIONE: atleta che crea una propria scheda. Una scheda assegnata dal coach può non essere stata creata dall’atleta.
ENTITÀ: Atleta (0,N) — Scheda (0,1)
ATTRIBUTI: nessuno

REL: Assegna
DESCRIZIONE: coach che assegna la scheda. Una scheda creata dall’atleta può non avere coach.
ENTITÀ: Coach (0,N) — Scheda (0,1)
ATTRIBUTI: nessuno (data_assegnazione sta sulla Scheda)

REL: Compone-Composta
DESCRIZIONE: esercizi previsti da una scheda, con la prescrizione. Una scheda si carica con almeno un esercizio.
ENTITÀ: Scheda (1,N) — Esercizio (0,N)
ATTRIBUTI:
A1: serie
A2: ripetizioni
A3: tempo
A4: ordine (presente nello schema relazionale)

REL: Avvia
DESCRIZIONE: atleta che avvia l’allenamento.
ENTITÀ: Atleta (0,N) — Allenamento (1,1)
ATTRIBUTI:
A1: data_avvio
A2: orario_avvio
A3: orario_fine

REL: Segue
DESCRIZIONE: scheda seguita in un allenamento. Un allenamento libero non ha scheda.
ENTITÀ: Allenamento (0,1) — Scheda (0,N)
ATTRIBUTI: nessuno

REL: Comprende
DESCRIZIONE: esecuzioni contenute in un allenamento. Un allenamento interrotto subito può non averne.
ENTITÀ: Allenamento (0,N) — Esecuzione (1,1)
ATTRIBUTI: nessuno

REL: Riferita_a
DESCRIZIONE: esercizio a cui si riferisce l’esecuzione.
ENTITÀ: Esecuzione (0,1) — Esercizio (0,N)
ATTRIBUTI: nessuno

REL: Avviata_in
DESCRIZIONE: diretta avviata dentro un allenamento. Un allenamento ha al massimo una diretta; ogni diretta appartiene a un solo allenamento.
ENTITÀ: Allenamento (0,1) — Diretta (1,1)
ATTRIBUTI: nessuno

REL: Partecipa
DESCRIZIONE: coach che entra nella diretta. La partecipazione registra il timestamp di ingresso.
ENTITÀ: Coach (0,1) — Diretta (0,1)
ATTRIBUTI:
A1: timestamp_partecipazione
