# 3. Stato dell’arte, analisi della concorrenza e analisi “Make or Buy”

## 3.1 Stato dell’arte

Nel *Worldwide Fitness Trends for 2026* dell’American College of Sports Medicine (ACSM), le app per l’esercizio mobile sono al 4° posto tra i principali trend e la tecnologia guidata dai dati all’8°, mentre i dispositivi indossabili si trovano al 1° posto. Grand View Research stima il mercato globale delle fitness app tra 10,56 e 12,12 miliardi di dollari negli anni 2024–2025, mentre Statista valuta i ricavi diretti delle app fitness tra 6,86 e 6,89 miliardi di dollari alla fine del 2024. I due perimetri sono differenti, ma entrambi evidenziano una crescita della domanda di servizi digitali per l’attività fisica.

Questi dati descrivono un mercato in espansione, ma non rappresentano da soli la trasformazione delle piattaforme fitness. La gestione dell’allenamento è passata infatti dall’uso di piani cartacei e software locali alla consultazione di cataloghi web, alla programmazione delle schede, alla registrazione delle prestazioni e, più recentemente, all’uso di analisi biometriche e supervisione a distanza.

### 3.1.1 Evoluzione delle piattaforme digitali

La prima generazione di applicazioni per la gestione aziendale e sportiva era composta soprattutto da programmi installati in locale. L’utente lavorava su una singola postazione, i dati erano centralizzati solo parzialmente e l’integrazione tra attività differenti richiedeva esportazioni manuali o sistemi proprietari. In ambito fitness, un primo livello di digitalizzazione ha consistito nel sostituire i fogli degli allenamenti con applicazioni che permettono di registrare esercizi, serie, ripetizioni e carichi.

Il passaggio alle piattaforme web ha modificato il modo in cui le informazioni vengono organizzate e utilizzate. Oggi un sistema può mantenere in un database relazionale centralizzato utenti, cataloghi, schede, assegnazioni, sessioni e pagamenti, rendendo disponibili contemporaneamente dati per vista dell’atleta e vista del coach. La piattaforma può inoltre integrare servizi esterni per autenticazione, pagamento, comunicazione e archiviazione dei contenuti. Questa architettura favorisce disponibilità da più dispositivi, aggiornamento dei dati in tempo reale e separazione tra interfaccia utente, logica applicativa e memoria persistente.

Nel settore fitness, questa evoluzione ha prodotto piattaforme modulari nelle quali la gestione dell’utente non è separata dal catalogo degli esercizi, dalla scheda, dalle misurazioni e dalla relazione con il coach. La modularità è particolarmente rilevante perché dati, autorizzazioni e attività hanno durate e visibilità differenti:

- il catalogo contiene esercizi pubblici consultabili dagli atleti e dai coach;
- il coach può creare esercizi privati utilizzabili nelle proprie schede;
- l’atleta può creare una scheda manualmente o ricevere una scheda da un coach;
- una scheda mantiene esercizi, serie, ripetizioni e tempo;
- la sessione registra l’esecuzione effettiva e permette il confronto con la scheda;
- il coach visualizza soltanto i dati necessari alla sua relazione con l’atleta;
- abbonamenti e servizi coach sono collegati alle attività consentite dalla piattaforma.

La diffusione del modello *mobile-first* e delle applicazioni *zero-install* ha inoltre ridotto la necessità di installare software dedicato e ha portato a utilizzare browser, webcam e connessione dati come infrastruttura minima. Questo modello è adatto alle attività domestiche, ma introduce requisiti aggiuntivi di prestazione, privacy, compatibilità dei dispositivi e qualità della rete.

FitAI si inserisce in questa evoluzione come piattaforma web che integra quattro componenti normalmente separate: pianificazione dell’allenamento, analisi automatica del movimento, supervisione del coach e monetizzazione. L’integrazione è motivata dai goal G1–G10: il catalogo e le schede collegano la programmazione alle sessioni; le esecuzioni e gli errori producono statistiche; la lobby organizza la relazione coach-atleta; la diretta permette la supervisione; abbonamenti e servizi regolano l’accesso alle funzionalità.

I modelli informativo e relazionale del progetto sono coerenti con questa scelta. Il modello ER distingue Utente, Atleta, Coach, Catalogo, Esercizio, Scheda, Allenamento, Esecuzione, Diretta e Pagamento, mentre i modelli di visibilità attribuiscono a ogni stakeholder soltanto le informazioni pertinenti. Il dominio è quindi più ampio di un semplice registratore di ripetizioni: deve rappresentare sia il contenuto dell’allenamento sia i vincoli personali, contrattuali e di privacy che ne regolano l’uso.

### 3.1.2 Applicazioni e servizi fitness attuali

Le soluzioni presenti sul mercato possono essere ricondotte a differenti categorie funzionali.

#### App per la registrazione manuale delle prestazioni

Queste applicazioni permettono di creare o seguire una scheda, registrare serie, ripetizioni, carico e riposo e consultare lo storico degli allenamenti. Il vantaggio principale è la semplicità e la capacità di adattarsi a molti tipi di esercizio. I dati raccolti dipendono tuttavia dall’inserimento manuale dell’atleta: il sistema può sapere cosa è stato programmato, ma non verifica necessariamente se il gesto è stato eseguito correttamente.

FitAI conserva anche lo storico delle sessioni, ma aggiunge i dati automatici dell’esecuzione: tempo, ripetizioni rilevate, punteggio di forma, errori e eventuale perdita dell’inquadratura. Nel modello ER queste informazioni sono associate all’Esecuzione, collegata ad Allenamento e Scheda.

#### Piattaforme coach-atleta

Le piattaforme di coaching permettono al coach di gestire clienti, assegnare schede e consultare i progressi. Possono includere chat, videochiamate, cataloghi privati e dashboard. Le informazioni sono condivise con un grado di controllo più avanzato rispetto alle semplici app di tracciamento, ma la supervisione resta spesso basata sullo scambio manuale di messaggi, sul resoconto dell’atleta o sull’osservazione video.

FitAI adatta questo modello alle proprie regole di dominio. Un coach crea esercizi privati, organizza lobby, invia una scheda e può entrare nella diretta di un atleta soltanto se il servizio coach è attivo, la sessione segue una scheda assegnata da quel coach e l’assegnazione è ancora aperta. L’atleta può invece mantenere privata la diretta. La supervisione è quindi collegata allo stato effettivo della relazione e non costituisce un accesso libero ai dati o alle camere degli utenti.

#### Generatori automatici di schede

I generatori di schede utilizzano informazioni sul livello dell’atleta, sull’obiettivo, sulle attrezzature disponibili e sulla frequenza di allenamento per proporre un programma. Alcuni sistemi aggiornano il piano in base ai dati raccolti. Il limite comune è che la personalizzazione può riguardare soprattutto volume e frequenza, senza validare la qualità del movimento.

In FitAI la generazione AI può essere utilizzata per creare una scheda, ma richiede un abbonamento AI attivo e deve produrre un risultato vincolato agli esercizi disponibili nel catalogo. Una scheda generata conserva la struttura del dominio — esercizi, serie, ripetizioni e tempo — ed è gestita in modo coerente con una scheda creata manualmente.

#### Cataloghi e tutorial video

Molte applicazioni offrono descrizioni testuali, immagini o video dell’esercizio. Questi materiali spiegano come dovrebbe essere effettuato il movimento, ma non verificano come viene realmente eseguito dall’atleta.

Il progetto distingue già il catalogo pubblico dei contenuti amministrati dall’esercizio privato creato dal coach. Ogni esercizio può essere associato a immagini, video dimostrativi e spiegazioni. Il video serve quindi come riferimento alla correzione prevista, mentre l’analisi tramite webcam rileva la correzione effettiva durante la serie.

#### Sistemi di tracking computer vision

I sistemi di computer vision stimano la posizione delle parti del corpo a partire dal flusso video. Nei casi più avanzati contano le ripetizioni, valutano l’allineamento articolare e producono feedback visivo o vocale. Il problema principale non è soltanto riconoscere il corpo, ma comprendere se il movimento appartiene a una specifica classe di esercizio, stabilizzare il risultato nel tempo e distinguere un errore reale da una limitazione della ripresa.

FitAI utilizza una soluzione client-side per l’esercizio di **squat**, **push-up** e **plank**. I primi due sono gestiti come sequenze dinamiche con macchina a stati finiti, mentre il plank è valutato come esercizio isometrico condizionato da un timer e dalle soglie geometriche. Questa scelta limita la prova iniziale, ma consente di coprire sia il conteggio delle ripetizioni sia il controllo del tempo.

#### Dispositivi smart e teleallenamento

Le piattaforme di teleallenamento permettono al coach di osservare l’atleta in diretta. I dispositivi smart, come quelli basati su telecamere o sensori proprietari, possono aumentare la precisione, ma introducono costi di acquisto, requisiti hardware e un rischio di lock-in. Anche i mirror e le attrezzature con sensori integrati non possono essere considerati equivalenti a una piattaforma web accessibile da una normale webcam.

FitAI adotta un modello *zero-install*: il rilevamento può avvenire nel browser con la camera del dispositivo dell’atleta. La diretta è un servizio separato dal monitoraggio AI e viene attivato solo in presenza dei requisiti di abbonamento, assegnazione e privacy. Il coach può osservare la sessione e utilizzare i dati già raccolti, senza trasformare la diretta in una registrazione permanente obbligatoria.

### 3.1.3 Pose estimation nel browser

La *Human Pose Estimation* (HPE) consiste nel rilevare una serie di punti anatomici, o *landmark*, a partire da un’immagine o da un flusso video. Ogni punto rappresenta una parte del corpo con coordinate bidimensionali o tridimensionali e un punteggio di confidenza. Questi landmark possono essere collegati per stimare angoli articolari, orientamento del corpo e variazione temporale del movimento.

La pipeline generale utilizzata da FitAI è composta da cinque passaggi:

1. acquisizione del flusso dalla webcam tramite `getUserMedia`;
2. elaborazione temporizzata dei frame;
3. rilevamento dei landmark tramite MediaPipe Pose Landmarker;
4. smoothing temporale, scelta del lato e calcolo degli angoli;
5. aggiornamento della macchina a stati, del conteggio e del feedback.

L’applicazione utilizza `@mediapipe/tasks-vision` v1.4.0 con il modello locale `pose_landmarker_full.task`. Il motore è configurato in `runningMode: "VIDEO"`, con un singolo atleta rilevato per frame e fallback GPU→CPU. Il repository contiene inoltre la logica per:

- media mobile esponenziale degli angoli;
- scelta del lato del corpo con maggiore visibilità;
- il cambiamento di stato `up → descending → bottom → ascending` nello squat;
- la rilevazione della fase nello push-up;
- il timer condizionale e il controllo dell’allineamento nel plank;
- un periodo di isteresi per evitare false perdite di tracking;
- un cooldown tra errori consecutivi;
- una perdita del tracking registrata al termine della sessione.

L’analisi non si limita quindi alla rilevazione grafica dello scheletro. La forma viene trasformata in dati interpretabili dal dominio: angoli, stati, rep, punteggio ed errori.

#### Da server-side a client-side

I primi sistemi di pose estimation erano eseguiti su GPU server attraverso modelli come OpenPose, che associa i keypoint delle persone presenti nell’immagine mediante campi vettoriali bidimensionali. Questa soluzione può essere potente, ma richiede l’invio dei frame a un server e rende latenza, banda e costo dell’infrastruttura parte della qualità del servizio.

I sistemi moderni possono essere eseguiti nel browser mediante WebAssembly, WebGL o WebGPU. Riducono i requisiti di elaborazione server perché i frame vengono analizzati sul dispositivo dell’utente. Questo approccio presenta tre vantaggi principali per FitAI:

- il feedback può essere mostrato con latenza molto inferiore;
- i frame possono essere mantenuti sul dispositivo dell’atleta durante l’analisi;
- il server non deve sostenere il costo di una GPU per ogni sessione.

Il processo non elimina i limiti tecnici. La qualità dipende da luce, abiti, angolo di ripresa, distanza, potenza del dispositivo e auto-occlusioni. Un laptop con GPU può sostenere modelli più ricchi, mentre uno smartphone meno potente può richiedere modelli più leggeri o una frequenza inferiore. Lo squat in posizione laterale o a 45° può penalizzare anche e ginocchia, il push-up può produrre auto-occlusioni sui movimenti orizzontali e il plank richiede una vista laterale stabile per valutare l’allineamento.

Per questo motivo FitAI adotta il modello MediaPipe *Full*, ma mantiene una gestione esplicita della confidenza e una scelta del lato migliore. Il modello rileva un’unica persona per frame, coerentemente con il requisito monovista dell'MVP: una configurazione a doppia camera richiederebbe più istanze, sincronizzazione e calibrazione, aumentando il carico sul browser e la complessità dell’esperienza utente. Il setup previsto resta quindi una camera singola.

#### Librerie considerate

| Libreria / runtime | Topologia | Backend browser | Caratteristiche principali |
| :--- | :--- | :--- | :--- |
| MediaPipe Tasks Vision (BlazePose) | 33 landmark 3D con visibilità | WASM e WebGL, fallback CPU | Elevata precisione articolare e smoothing integrato; modello più oneroso sui dispositivi economici |
| MoveNet / TensorFlow.js | 17 keypoint COCO | WebGL o WASM | Elevati frame rate su mobile con Lightning; meno dettagli su piedi, mani e tronco |
| YOLO Pose | 17 keypoint COCO e bounding box | ONNX o TensorFlow.js | Multi-persona nativo e utile in scene affollate; richiede post-processing come NMS |
| ONNX Runtime Web | Modelli personalizzabili | WASM, WebGL o WebGPU | Maggiore flessibilità; richiede gestione manuale di preprocessing e post-processing |

#### Regole geometriche e modelli sequenziali

Per l'MVP FitAI adotta un approccio geometrico con macchina a stati finiti. Gli angoli articolari vengono confrontati con soglie esplicite e il risultato viene associato a un errore comprensibile dall’atleta. Questa soluzione è trasparente e richiede pochi dati di addestramento.

Modelli sequenziali come LSTM o Transformer potrebbero in futuro riconoscere meglio pattern complessi e differenze tra corporalità. Tuttavia richiedono dataset rappresentativi, valutazione più difficile e maggiore rischio di una classificazione poco spiegabile. Una soluzione futura potrebbe utilizzare un classificatore per riconoscere l’esercizio e mantenere FSM geometriche per il feedback esplicativo.

#### WebRTC e supervisione remota

La diretta usa una logica separata dall’inferenza locale. I dati audio-video sono gestiti mediante WebRTC, mentre il feedback dell’AI può essere inviato come dati leggeri in parallelo al flusso video. Una topologia P2P mesh può funzionare con piccoli gruppi, ma scala con costo quadratico e può saturare CPU e upload. Una SFU è più adatta alla crescita del numero di partecipanti perché forwarda i flussi senza transcodifica.

Nel progetto la diretta è vincolata allo stato di sessione, assegnazione, lobby e privacy. Il coach può accedere soltanto a una diretta non privata di un membro della propria lobby con servizio coach attivo. Il coach che parla può inoltre mettere in pausa il feedback vocale dell’atleta, per evitare sovrapposizioni.

#### Privacy, consenso e quadro europeo

Il processamento locale dei landmark contribuisce alla minimizzazione dei dati, perché i frame grezzi possono essere analizzati sul dispositivo senza inviarli al server per il tracking. Anche i dati video restano soggetti al GDPR: un atleta può dare o revocare il consenso alla camera e configurare la modalità privata della diretta.

Nel modello applicativo sono già presenti funzione di cancellazione o disattivazione dell’account, possibilità di revoca del consenso e modalità privata della diretta. In produzione dovrebbe essere verificata la necessità di una valutazione d’impatto sulla protezione dei dati e dovrebbero essere adottate politiche chiare per conservazione, cancellazione e gestione degli accessi.

I dati biometrici sono particolarmente sensibili se utilizzati per identificare in modo univoco una persona. FitAI utilizza i landmark per valutare il movimento e non per l’identificazione dell’identità. Rimane necessario informare chiaramente l’utente che l’analisi AI genera un feedback automatico e non sostituisce un parere medico. Una soluzione di fitness generale non rientra automaticamente in un uso diagnostico o medico, ma deve rispettare i requisiti di trasparenza previsti per i sistemi automatizzati.

### 3.1.4 Problemi ancora aperti e necessità di FitAI

Lo stato attuale del mercato presenta ancora una serie di lacune.

**Sistemi separati.** Le piattaforme di coaching gestiscono clienti e schede, le app di allenamento registrano i dati manualmente e i sistemi di pose estimation producono feedback sulla forma. Queste capacità sono raramente integrate nello stesso flusso con dati condivisi e vincoli coerenti.

**Esecuzione non verificata.** Una scheda può indicare correttamente cosa l’atleta dovrebbe fare, ma non verificare come lo ha fatto. Molte app registrano soltanto ripetizioni o carichi inseriti dall’utente, senza distinguere un gesto completo da una serie effettuata con compensi o con una posizione errata.

**Feedback generico.** Gli strumenti che offrono consigli di allenamento non sempre associano il suggerimento alla qualità effettiva del movimento. Questo può produrre schede personalizzate sul piano teorico, ma non adattive rispetto alle difficoltà osservate durante l’esecuzione.

**Supervisione senza controlli di privacy.** Una diretta video può essere utile al coach, ma senza regole di accesso può esporre l’atleta e il suo ambiente domestico. La possibilità di rendere privata la diretta e il vincolo di assegnazione sono pertanto elementi funzionali, non opzioni secondarie.

**Dipendenza da hardware costoso.** Dispositivi smart con telecamere 3D o sensori proprietari possono migliorare la precisione, ma aumentano il costo iniziale e impediscono l’uso con attrezzatura già in possesso dall’atleta.

**Personalizzazione incompleta.** La personalizzazione basata solo su obiettivo e attrezzatura non considera l’esecuzione reale, i punti critici dell’atleta e l’andamento delle serie. La forma rilevata deve invece diventare un dato collegato alla scheda e allo storico.

**Gestione separata di pagamenti e relazione coach-atleta.** Le piattaforme possono offrire servizio di coaching e servizi di pagamento indipendenti. Questo crea frammentazione tra abbonamento, quota di servizio, assegnazione della scheda e accesso alla diretta.

**Limiti del tracciamento.** Per dispositivi economici e riprese non ideali restano difficili luce insufficiente, abiti larghi, vista laterale impropria, auto-occlusioni e distanze eccessive dalla camera. Una valutazione affidabile deve quindi comunicare la qualità del tracking e gestire il feedback come indicazione probabilistica, non come diagnosi certa.

FitAI risponde a queste lacune integrando in un’unica piattaforma web:

- un catalogo pubblico amministrato e esercizi privati creati dal coach;
- schede manuali o generate dall’AI vincolate agli esercizi disponibili;
- pose estimation locale e feedback corretivo per squat, push-up e plank;
- registrazione di ripetizioni, punteggio ed errori;
- lobby e inviti per organizzare la relazione coach-atleta;
- dirette vincolate a assegnazione, servizio attivo e privacy;
- statistiche associate alle sessioni e alle esecuzioni;
- abbonamenti AI, servizio coach e pagamento delle commissioni.

La soluzione proposta non pretende di sostituire il parere di un professionista o garantire precisione clinica. Si propone invece come piattaforma di supporto all’allenamento domestico e a distanza, utilizzabile senza installazioni o hardware dedicato e capace di collegare programmazione, esecuzione, supervisione e dati in un unico dominio.
