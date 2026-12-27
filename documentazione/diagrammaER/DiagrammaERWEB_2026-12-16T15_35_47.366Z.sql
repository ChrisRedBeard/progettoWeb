CREATE TABLE IF NOT EXISTS "utente" (
	"id" INTEGER,
	"nome" VARCHAR NOT NULL,
	"cognome" VARCHAR NOT NULL,
	"num_telefono" VARCHAR NOT NULL,
	"genere" VARCHAR NOT NULL,
	"data_nascita" DATE NOT NULL,
	"email" VARCHAR NOT NULL UNIQUE,
	"foto" VARCHAR,
	"admin" BOOLEAN DEFAULT false,
	"stato" VARCHAR NOT NULL,
	PRIMARY KEY("id")
);

CREATE TABLE IF NOT EXISTS "atleta" (
	"id_utente" INTEGER,
	"obiettivo" VARCHAR NOT NULL,
	"altezza" BLOB NOT NULL,
	"peso" BLOB NOT NULL,
	"problema_motorio" TEXT,
	"consenso_vocale" TIMESTAMP,
	"consenso_cam" TIMESTAMP,
	PRIMARY KEY("id_utente"),
	FOREIGN KEY ("id_utente") REFERENCES "utente"("id")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "coach" (
	"id_utente" INTEGER,
	"link_social" VARCHAR,
	"livello_esperienza" VARCHAR NOT NULL CHECK("livello_esperienza" IN JUNIOR AND MID AND SENIOR),
	PRIMARY KEY("id_utente"),
	FOREIGN KEY ("id_utente") REFERENCES "utente"("id")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "certificazione" (
	"id_certificazione" INTEGER,
	"id_utente" INTEGER NOT NULL,
	"titolo" VARCHAR NOT NULL,
	"stato" VARCHAR NOT NULL,
	"ente_rilascio" VARCHAR NOT NULL,
	"data_conseguimento" DATE NOT NULL,
	"data_ora_caricamento" TIMESTAMP NOT NULL,
	"data_scadenza" DATE,
	PRIMARY KEY("id_certificazione"),
	FOREIGN KEY ("id_utente") REFERENCES "coach"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "abbonamento" (
	"id_abbonamento" INTEGER,
	"tipo" VARCHAR NOT NULL,
	"data_inizio" DATE NOT NULL,
	"data_fine" DATE NOT NULL,
	"id_utente" INTEGER NOT NULL,
	PRIMARY KEY("id_abbonamento"),
	FOREIGN KEY ("id_utente") REFERENCES "utente"("id")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "servizio_coach" (
	"id_servizio" INTEGER,
	"data_inizio" DATE NOT NULL,
	"data_fine" DATE NOT NULL,
	"id_utente_coach" INTEGER NOT NULL,
	"id_utente_atleta" INTEGER NOT NULL,
	"importo" BLOB NOT NULL,
	PRIMARY KEY("id_servizio"),
	FOREIGN KEY ("id_utente_coach") REFERENCES "coach"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_utente_atleta") REFERENCES "atleta"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "lobby" (
	"id_lobby" INTEGER,
	"id_utente_coach" INTEGER NOT NULL,
	"tipo" VARCHAR NOT NULL,
	"descrizione" TEXT NOT NULL,
	PRIMARY KEY("id_lobby"),
	FOREIGN KEY ("id_utente_coach") REFERENCES "coach"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "invito" (
	"id_invito" INTEGER,
	"stato" VARCHAR NOT NULL,
	"data_invio" TIMESTAMP NOT NULL,
	"data_risposta" TIMESTAMP,
	"id_utente_coach" INTEGER NOT NULL,
	"id_utente_atleta" INTEGER NOT NULL,
	"id_lobby" INTEGER NOT NULL,
	PRIMARY KEY("id_invito"),
	FOREIGN KEY ("id_utente_atleta") REFERENCES "atleta"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_utente_coach") REFERENCES "coach"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_lobby") REFERENCES "lobby"("id_lobby")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "partecipazione" (
	"id_partecipazione" INTEGER,
	"id_invito" INTEGER NOT NULL UNIQUE,
	"data_ora_uscita" TIMESTAMP,
	PRIMARY KEY("id_partecipazione"),
	FOREIGN KEY ("id_invito") REFERENCES "invito"("id_invito")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "catalogo" (
	"id_catalogo" INTEGER,
	"nome" VARCHAR NOT NULL,
	"tipo" VARCHAR NOT NULL,
	"id_utente_coach" INTEGER,
	PRIMARY KEY("id_catalogo"),
	FOREIGN KEY ("id_utente_coach") REFERENCES "coach"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "esercizio" (
	"id_esercizio" INTEGER,
	"id_utente_coach" INTEGER,
	"descrizione" TEXT NOT NULL,
	"stato" VARCHAR NOT NULL,
	"titolo" VARCHAR NOT NULL,
	"video" BLOB,
	"fascia_d_eta_consigliata" NUMERIC,
	"difficolta" VARCHAR NOT NULL,
	"muscolo_prim" VARCHAR NOT NULL,
	"muscolo_sec" VARCHAR,
	PRIMARY KEY("id_esercizio"),
	FOREIGN KEY ("id_utente_coach") REFERENCES "coach"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "parametro_esercizio" (
	"id_parametro" INTEGER,
	"id_esercizio" INTEGER NOT NULL,
	"nome_parametro" VARCHAR NOT NULL,
	"landmark_rif" VARCHAR,
	"valore_min" BLOB,
	"valore_max" BLOB,
	"valore_target" BLOB,
	"tolleranza" BLOB,
	"unita" VARCHAR NOT NULL,
	"descrizione_errore" TEXT,
	PRIMARY KEY("id_parametro"),
	FOREIGN KEY ("id_esercizio") REFERENCES "esercizio"("id_esercizio")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "allenamento" (
	"id_allenamento" INTEGER,
	"id_utente_atleta" INTEGER NOT NULL,
	"data_ora_fine" TIMESTAMP,
	"data_ora_avvio" TIMESTAMP NOT NULL,
	"tipologia" VARCHAR NOT NULL,
	"stato" VARCHAR NOT NULL,
	PRIMARY KEY("id_allenamento"),
	FOREIGN KEY ("id_utente_atleta") REFERENCES "atleta"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "scheda" (
	"id_scheda" INTEGER,
	"id_allenamento" INTEGER,
	"tipologia" VARCHAR NOT NULL,
	"ripetizioni" INTEGER NOT NULL,
	"serie" INTEGER NOT NULL,
	"descrizione" TEXT NOT NULL,
	"id_utente_coach" INTEGER,
	"id_utente_atleta" INTEGER NOT NULL,
	"data_creazione" DATE NOT NULL,
	PRIMARY KEY("id_scheda"),
	FOREIGN KEY ("id_allenamento") REFERENCES "allenamento"("id_allenamento")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_utente_coach") REFERENCES "coach"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_utente_atleta") REFERENCES "atleta"("id_utente")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "scheda_esercizio" (
	"id_esercizio" INTEGER NOT NULL,
	"id_scheda" INTEGER NOT NULL,
	"ordine" INTEGER NOT NULL,
	"serie" INTEGER NOT NULL,
	"ripetizioni" INTEGER NOT NULL,
	PRIMARY KEY("id_esercizio", "id_scheda"),
	FOREIGN KEY ("id_scheda") REFERENCES "scheda"("id_scheda")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_esercizio") REFERENCES "esercizio"("id_esercizio")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "esecuzione" (
	"id_esec" INTEGER,
	"n_serie" INTEGER NOT NULL,
	"n_rep" INTEGER NOT NULL,
	"durata_sec" INTEGER,
	"peso" BLOB,
	"rating_ai" BLOB,
	"errori_rilevati" TEXT,
	"id_esercizio" INTEGER NOT NULL,
	"id_allenamento" INTEGER NOT NULL,
	PRIMARY KEY("id_esec"),
	FOREIGN KEY ("id_allenamento") REFERENCES "allenamento"("id_allenamento")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_esercizio") REFERENCES "esercizio"("id_esercizio")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "diretta" (
	"id_diretta" INTEGER,
	"id_allenamento" INTEGER NOT NULL,
	"timestamp_creazione" TIMESTAMP NOT NULL,
	"stato" VARCHAR NOT NULL,
	"visibilita" VARCHAR NOT NULL,
	PRIMARY KEY("id_diretta"),
	FOREIGN KEY ("id_allenamento") REFERENCES "allenamento"("id_allenamento")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "compone_catalogo" (
	"id_catalogo" INTEGER NOT NULL,
	"id_esercizio" INTEGER,
	PRIMARY KEY("id_catalogo", "id_esercizio"),
	FOREIGN KEY ("id_esercizio") REFERENCES "catalogo"("id_catalogo")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id_esercizio") REFERENCES "esercizio"("id_esercizio")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);
