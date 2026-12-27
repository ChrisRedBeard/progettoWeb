# 3. Stato dell’arte, analisi della concorrenza e analisi “Make or Buy”

---

## 3.1 Stato dell’arte

Nel *Worldwide Fitness Trends for 2026* dell’American College of Sports Medicine (ACSM), **Mobile Exercise Apps** è al **4° posto** e **Data-Driven Technology** all’**8°**, dietro ai wearable (1°). Sul piano economico, Grand View Research stima il mercato globale delle fitness app tra **10,56 e 12,12 mld USD** (2024–2025), mentre Statista valuta i ricavi diretti app a **6,86–6,89 mld USD** a fine 2024 (perimetri distinti, entrambi in crescita). Cresce così la domanda di piattaforme web *zero-install* capaci di unire feedback tecnico automatico e supervisione del coach umano nel rispetto della privacy domestica.

### 3.1.1 Pose estimation nel browser: da server-side a client-side

La *Human Pose Estimation* (HPE) è evoluta da pipeline GPU server-side — come **OpenPose** (Cao et al., CVPR 2017 / IEEE TPAMI 2021), primo sistema real-time multi-persona basato su *Part Affinity Fields* — a modelli leggeri eseguiti *on-device* nel browser tramite **WebAssembly (WASM)**, **WebGL** e **WebGPU** (accelerazione GPU di nuova generazione).

| Libreria / Runtime | Topologia | Backend browser | Peso indicativo | Multi-persona | Nota per FitAI |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **MediaPipe Tasks Vision** (BlazePose) | **33 landmark 3D** + `visibility` | WASM + WebGL (fallback CPU) | ~5,5 MB (*Lite*) · **~9,4 MB (*Full*)** | Configurabile (tip. single) | Alta precisione articolare e smoothing nativo; più oneroso su Android economici |
| **MoveNet** (TensorFlow.js) | **17 keypoint COCO** (`192²`/`256²`) | WebGL / WASM | ~1,2–2,8 MB (*Lightning*) · ~12–15 MB (*Thunder*) | Solo via crop esterno | FPS molto alti su mobile (*Lightning*); meno dettagli su piedi/mani e tronco |
| **YOLO Pose** (v8/11) | **17 keypoint COCO** + box (`640²`) | ONNX / TF.js (export) | ~11–13 MB (*nano* FP32) | **Nativo** | Ideale per classi affollate; maggiore overhead e post-processing (NMS) |
| **ONNX Runtime Web** | Custom (es. **RTMPose**, ViTPose) | WASM multi-thread, WebGL, **WebGPU** | Dipende dal modello | Dipende dal modello | Massima flessibilità e WebGPU; pre/post-processing interamente manuale |

In ambiente domestico emergono tre vincoli critici: **latenza/FPS** (i laptop con GPU gestiscono fluidamente modelli più ricchi, mentre su smartphone di fascia medio-bassa MoveNet privilegia i frame rate rispetto ai 33 landmark di BlazePose), **condizioni ambientali** (scarsa luce, abiti larghi e riprese a 45° riducono la confidenza su anche e ginocchia) e **auto-occlusioni** nelle viste laterali, che richiedono filtraggio tramite `visibility`. Eseguire l’inferenza **client-side** riduce banda e costi server GPU, abbatte la latenza del feedback e attua *privacy by design* perché i frame video non lasciano il dispositivo per l’analisi AI.

**Aggancio a FitAI.** Il repository integra `@mediapipe/tasks-vision` v1.4.0 con modello locale `pose_landmarker_full.task` (~9,4 MB, 9.398.198 byte) e asset WASM serviti da API interne, `runningMode: "VIDEO"`, `numPoses: 1` e fallback `GPU → CPU` (`src/lib/pose/mediapipe-pose-analyzer.ts`). `PoseLandmarker` è nativamente **monovista** (`detectForVideo` elabora un solo frame per chiamata): un setup *dual-camera* richiederebbe due istanze distinte con calibrazione e triangolazione DLT (o fusione non calibrata per piano di ripresa) raddoppiando il carico client, quindi l’MVP resta a camera singola con selezione del lato migliore. La triade **squat, push-up e plank** (`documentazione/goals/esercizi_scelti.md`) stressa proprio tali criticità: posa dinamica eretta anche a 45°, dinamica orizzontale con auto-occlusione e tenuta isometrica filtrata per confidenza.

### 3.1.2 Analisi biomeccanica e conteggio ripetizioni

| Criterio | Rule-based / geometrico (FSM) | Sequenziali ML/DL (LSTM / Transformer) |
| :--- | :--- | :--- |
| **Logica** | Angoli articolari, smoothing temporale e stati (*up → descending → bottom*) | Reti ricorrenti (BiLSTM) o *self-attention* su finestre temporali |
| **Training** | Zero dati; guidato da soglie biomeccaniche | Dataset ampi ed etichettati (corporature, errori, viste) |
| **Spiegabilità** | **Alta (*glass-box*)**: errore legato a una soglia precisa | **Bassa (*black-box*)**: difficile motivare l’errore in tempo reale |
| **Costo / Scala** | Trascurabile per frame; taratura manuale per ogni esercizio | Da basso (BiLSTM) a medio-alto (Transformer); generalizza meglio su gesti complessi |

Per un MVP con feedback correttivo in serie, l’approccio **geometrico/FSM** massimizza trasparenza, rapidità di sviluppo e chiarezza dei consigli. In FitAI (`src/lib/pose/geometry.ts`, `src/lib/pose/exercise-tracker.ts`) esso combina media mobile esponenziale (`smoothAngle`), selezione del lato più affidabile (`pickBestSide` su `visibility`), isteresi di perdita tracking (`15` frame), *cooldown* errori (`2,5–3,5 s`), FSM per *squat*/*push-up* e timer condizionale per *plank* (asse core ≥ 165°, ideale 170°–180°, ritardo errore `600 ms`). Con un catalogo ampio, la letteratura suggerisce architetture **ibride**: classificatore ML per riconoscere l’esercizio e livello FSM esplicativo per valutare la forma.

### 3.1.3 Video live e collaborazione remota su web

Nello stack **WebRTC** (**RFC 8825**; cifratura DTLS-SRTP **RFC 8827**; data channel **RFC 8831/8832**), la topologia **P2P Mesh** scala in `O(n²)` e degrada oltre **4–6 partecipanti** per saturazione di CPU e upload. Una **SFU (*Selective Forwarding Unit*)** mantiene invece carico client `O(n)` inoltrando i flussi senza transcodifica (via **Simulcast**/**SVC**), mentre **`RTCDataChannel`** (SCTP/DTLS) trasporta telemetria leggera (rep, score, errori, stato voce) in parallelo al video senza appesantirlo. In FitAI (`src/lib/live/contract.ts`) sono già definiti: **paginazione a 6 tile**, token brevi con rinnovo proattivo (TTL `90 s`, rinnovo `-25 s`), *heartbeat* presenza coach (`4 s`, TTL `12 s`), **uscita forzata su privacy o fine sessione** (`PRIVACY_ENABLED`, `ATHLETE_LEFT`) e pausa del feedback vocale quando parla il coach (`applyCoachSpeech`).

### 3.1.4 Privacy, consenso e cornice normativa europea

- **GDPR (Reg. UE 2016/679).** I video domestici sono dati personali; i dati biometrici rientrano nell’**Art. 9** se usati *«al fine di identificare in modo univoco una persona fisica»*. Elaborare localmente i landmark senza identificazione biometrica né salvataggio dei frame grezzi attua **minimizzazione** (**Art. 5**) e **privacy by design** (**Art. 25**). Per tutelare i dati fisici collegati al profilo, FitAI integra consenso camera revocabile (`G1.4`), cancellazione fisica o logica/anonimizzazione (`G1.6`, **Art. 17**) e modalità privata della diretta (`G6.1`); in produzione è raccomandata una **DPIA** (**Art. 35**).
- **EU AI Act (Reg. UE 2024/1689) e MDR (UE 2017/745).** Un’app di fitness generale senza finalità diagnostiche o cliniche non è un dispositivo medico MDR né un sistema ad alto rischio (Allegato I AI Act), ma ricade negli obblighi di **trasparenza dell’Art. 50** (applicabili dal **2 agosto 2026**): va chiarito all’utente che l’analisi del gesto e le schede AI sono generate automaticamente e non sostituiscono pareri medici.

---

## 3.2 Analisi della concorrenza

Il mercato è suddiviso in **quattro macro-categorie**, ciascuna rappresentata da **un esempio** (fonti ufficiali, dicembre 2026) confrontato direttamente con **FitAI** rispetto ai goal `G1–G10` *(prezzi indicativi in **USD**, mercato USA/globale)*.

- **1. Computer Vision & correzione live — Kemtai (`kemtai.com`).** Pose tracking real-time **nel browser** senza salvare video, con conteggio rep e feedback audio-visivo. *vs FitAI:* condivide web *zero-install* e *privacy-first*, ma punta su B2B/riabilitazione/SDK (prezzo custom; ex B2C ~19 USD/m) senza lobby multi-coach aperte né ingresso live vincolato a scheda e privacy atleta.
- **2. AI Workout Planner — Fitbod (`fitbod.me`).** Genera schede adattive da attrezzatura e recupero muscolare su app e planner web. *vs FitAI:* copre bene la generazione schede (`G3.1`), ma non osserva l’esecuzione via camera, né offre voce correttiva, ruolo coach o dirette.
- **3. Piattaforme B2B Coach–Atleta — Hevy Coach (`hevycoach.com`).** Dashboard web e app companion dell’ecosistema Hevy (con Hevy Pro incluso ai clienti), >400 esercizi più custom, assegnazione schede, chat e storico da log manuali (SaaS da ~25 USD/m per 10 clienti). *vs FitAI:* forte su forza/palestra e usabilità coach (`G2/G3/G9`), ma priva di pose tracking locale, statistiche automatiche per rep/errore (`G4`), videochiamate live con gating privacy (`G6`) e pagamenti/commissioni integrati (`G7`).
- **4. Smart hardware — Tempo (`tempo.fit`).** Sensori di visione 3D e feedback vocale su attrezzatura proprietaria. *vs FitAI:* precisione elevata, ma con forti barriere hardware/prezzo e nessuna lobby aperta per coach esterni. La dismissione hardware di **Lululemon Mirror** (fine 2023) evidenzia i rischi del modello rispetto al web *zero-install*.

| Macro-categoria *(esempio)* | Web 0-inst. | CV live | Voce (`G1.5`) | Schede AI (`G3.1`) | Coach/lobby (`G2/G3/G9`) | Live+privacy (`G6`) | Stat. rep/err. (`G4`) | Prezzo (`G7`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1. CV live** *(Kemtai)* | ✓ | ✓ *(loc.)* | ✓ | ◐ | ◐ *(B2B)* | ◐ | ✓ | B2B/SDK custom |
| **2. AI Planner** *(Fitbod)* | ◐ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | 15,99/m · 95,99/a |
| **3. B2B Coach** *(Hevy Coach)* | ✓ | ✗ | ✗ | ◐ *(ecos.)* | ✓ | ✗ | ✗ *(log)* | SaaS da ~25/m (no billing) |
| **4. Smart HW** *(Tempo)* | ✗ | ✓ *(3D)* | ✓ | ◐ | ✗ | ✗ | ✓ | HW 395–2.495+ · 39–69/m |
| **FitAI** *(proposto)* | **✓** | **✓ *(loc.)*** | **✓** | **✓** | **✓** | **✓** | **✓** | **Abb. AI + Coach + comm.** |

*Legenda:* `✓` nativo · `◐` parziale/add-on · `✗` assente.

| *Posizionamento 2×2* | **Bassa supervisione coach / gating** | **Alta supervisione coach & privacy** |
| :--- | :--- | :--- |
| **Alta AI / CV live** | Kemtai · Tempo *(HW)* | **FitAI** *(web 0-inst., CV loc. + live vincolata)* |
| **Bassa CV live** | Fitbod | Hevy Coach |

**Gap coperto da FitAI:** unisce in un’unica web app *zero-install* pose tracking locale *privacy-first*, voce adattiva, lobby multi-coach con catalogo privato, dirette vincolate ad assegnazione/privacy e monetizzazione *two-sided* a commissioni.

---

## 3.3 Analisi “Make or Buy”

Per individuare lo stack più adatto senza vincolarsi a una soluzione monolitica, FitAI è scomposto nei **moduli architetturali chiave** del dominio applicativo. Ogni alternativa (sviluppo interno **Make**, adozione **Open Source / standard** o servizio **Buy**) è valutata su **scala 1–5 pesata**: **C** Costo/scaling (20%), **P** Privacy e sovranità dati (20%), **L** Latenza/UX real-time (15%), **T** Tempo di sviluppo (20%), **F** Flessibilità/coerenza di dominio (15%), **V** Assenza di vendor lock-in (10%; 5 = nessun lock-in).  
Formula: `Score = 0,20·C + 0,20·P + 0,15·L + 0,20·T + 0,15·F + 0,10·V` *(max 5,00)*.

### 3.3.1 Matrice decisionale per modulo

| Modulo | Opzione *(M / OSS / B)* | C | P | L | T | F | V | Score | Scelta consigliata e motivazione |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1. Pose Estimation** | M: modello custom da zero | 1 | 5 | 4 | 1 | 5 | 5 | 3,25 | **OSS (MediaPipe / MoveNet):** evita costi di training e fee per utente, garantendo inferenza locale *privacy-first* |
| | **OSS: MediaPipe / MoveNet / YOLO** | **5** | **5** | **4** | **4** | **4** | **4** | **4,40** | |
| | B: SDK *(PoseTracker, QuickPose)* | 2 | 4 | 4 | 5 | 3 | 2 | 3,45 | |
| **2. Sorgente Video** | M/Nat.: solo `getUserMedia()` | 5 | 5 | 5 | 5 | 3 | 5 | 4,70 | **Adapter ibrido** *(§3.3.2)*: `webcam` nativa di default + bridge `go2rtc` opzionale per IP cam/RTSP |
| | OSS: solo `go2rtc` | 4 | 3 | 4 | 3 | 4 | 4 | 3,60 | |
| | **Ibrido: `webcam` + `go2rtc`** | **5** | **4** | **5** | **4** | **5** | **5** | **4,60** | |
| **3. Regole & scoring** | **M: geometrico / FSM** | **5** | **5** | **5** | **4** | **5** | **5** | **4,80** | **Make:** massimo controllo su soglie biomeccaniche, errori specifici, timer isometrici e zero costi ricorrenti |
| | B: SDK commerciali | 2 | 4 | 4 | 5 | 2 | 2 | 3,30 | |
| **4. Live A/V & Data** | M: WebRTC P2P + signaling | 4 | 5 | 2 | 2 | 4 | 5 | 3,60 | **OSS/Cloud SFU (LiveKit):** evita i limiti `O(n²)` del P2P; consente avvio rapido in Cloud e migrazione self-hosted a scala |
| | **OSS: LiveKit / mediasoup** | **4** | **5** | **4** | **2** | **5** | **4** | **3,95** | |
| | B: LiveKit Cloud / Daily / Agora | 3 | 3 | 5 | 5 | 4 | 3 | 3,85 | |
| **5. Eventi lobby / presenza** | **M: SSE / WebSocket + Redis** | **5** | **5** | **4** | **4** | **5** | **5** | **4,65** | **Make:** protocolli leggeri e controllabili per notificare ingressi, stati allenamento e privacy senza lock-in |
| | B: Pusher / Ably / Supabase RT | 3 | 3 | 4 | 5 | 4 | 2 | 3,60 | |
| **6. Feedback vocale** | **OSS/Nat.: Web Speech API** | **5** | **5** | **4** | **5** | **4** | **5** | **4,70** | **Nativo browser:** sintesi vocale gratuita, zero latenza di rete e nessuna trasmissione audio a terzi |
| | B: Cloud TTS *(a carattere)* | 2 | 3 | 3 | 4 | 5 | 2 | 3,20 | |
| **7. Schede AI** *(`G3.1`)* | M: template/regole | 5 | 5 | 5 | 3 | 3 | 5 | 4,30 | **Buy (API LLM):** garantisce varietà e adattamento su obiettivi/vincoli, vincolando l’output a uno schema JSON sul catalogo |
| | OSS: LLM self-hosted | 2 | 5 | 3 | 2 | 4 | 5 | 3,35 | |
| | **B: API LLM gestita** | **4** | **3** | **4** | **5** | **5** | **3** | **4,05** | |
| **8. Pagamenti** *(`G7`)* | M: carte gestite in proprio | — | — | — | — | — | — | *N/A* | Scartata (**PCI-DSS**). **Buy: Stripe Connect** *(abbonamenti, split payment per `quota_piattaforma`, SAQ A)* |
| | **B: Stripe Connect** *(~1,5%+0,25 EUR)* | **3** | **4** | **5** | **5** | **5** | **2** | **4,10** | |
| **9. Auth, DB, Media Storage** | M: auth/storage fatti a mano | 4 | 2 | 3 | 1 | 4 | 5 | 2,95 | **OSS + Object Storage:** autenticazione standard e DB relazionale OSS; per video esercizi in prod conviene **Cloudflare R2** o S3 |
| | **OSS: Auth standard + RDBMS** | **5** | **5** | **4** | **4** | **5** | **5** | **4,65** | |
| | B: Auth0 + DB + S3 / **R2** | 3 | 3 | 4 | 5 | 4 | 3 | 3,70 | |

**Note sui compromessi.** Nel comparto live A/V, **LiveKit** permette di usare un unico SDK open-source passando da Cloud (5k min/mese free; *Daily/Agora* 10k) a self-hosting senza lock-in. Per **`G3.1`**, le regole interne (4,30) risultano troppo rigide: un’API LLM con *structured output* evita training e invia solo parametri minimi (mai video). **Stripe Connect** gestisce split payment e `quota_piattaforma` restando in **SAQ A**. Per i video dimostrativi, **Cloudflare R2** (~0,015–0,0185 USD/GB, *zero egress*) riduce i costi di banda rispetto ad AWS S3 (~0,09 USD/GB egress).

### 3.3.2 Acquisizione video: pattern Adapter / Strategy (`getUserMedia` + `go2rtc`)

Poiché sia il motore di pose estimation sia il modulo di streaming live possono consumare un generico flusso `MediaStream`, è opportuno introdurre un’interfaccia astratta `VideoSource` (`acquire()`, `stop()`) basata sul pattern **Adapter / Strategy**. In questo modo convivono due sorgenti intercambiabili: **`WebcamVideoSource`** (default, basata su `getUserMedia()` del browser per l’allenamento a casa) e **`Go2RtcVideoSource`** (opzionale, negoziazione WebRTC `recvonly` tramite endpoint WHEP `POST /api/webrtc?src=<stream>` per acquisire IP cam, RTSP o camere USB in palestra o in demo). Va evidenziato che `go2rtc` agisce esclusivamente da bridge di ingresso e **non sostituisce la SFU** (mancano stanze multi-utente, token per ruolo e simulcast).

| Aspetto | Vantaggi | Svantaggi e mitigazioni |
| :--- | :--- | :--- |
| **Architettura** | Disaccoppia l’acquisizione video da analisi AI e streaming live; facile aggiungere nuove sorgenti | Richiede un livello di astrazione iniziale e gestione uniforme del ciclo di vita dello stream |
| **Flessibilità** | Casa *zero-install* (`webcam`) + supporto a camere IP/RTSP (`go2rtc`) con fallback su webcam | *Probing* iniziale RTSP (pochi s); richiede codec compatibili browser (H.264/VP8, no H.265) e porta ICE `8555` |
| **Privacy / Sicurezza** | Default 100% locale; sorgente esterna attivabile solo su scelta esplicita | Con `go2rtc` il video transita sul gateway (va dichiarato in `G1.4`); proteggere sempre con proxy autenticato |
| **Audio / UX** | Video della IP cam separabile dal microfono locale del browser | Selettore sorgente ed errori rete/CORS aggiuntivi da gestire nell’interfaccia |

### 3.3.3 Prototipo accademico vs architettura di produzione

| Modulo | Prototipo accademico (MVP) | Produzione teorica |
| :--- | :--- | :--- |
| **Pose & regole** | Esecuzione client-side reale su webcam con regole geometriche/FSM | Stesso core client-side + eventuale classificatore ML / *dual-camera Pro* |
| **Sorgente video** | `getUserMedia()` di default; `go2rtc` opzionale per test con flussi RTSP | Adapter `webcam` + `go2rtc` dietro reverse proxy autenticato per sedi palestra |
| **Live A/V** | Interfaccia astratta con canale simulato (*mock*) per validare i vincoli di stanza | **LiveKit** (piano Cloud in avvio → cluster self-hosted UE a scala) |
| **Eventi lobby** | Bus eventi locale in-memory con polling o SSE | SSE / WebSocket distribuito su **Redis pub/sub** |
| **Voce** | Feedback testuale/vocale simulato o tramite Web Speech API | Web Speech API locale *(Cloud TTS opzionale per voci premium)* |
| **Schede AI** | Generazione simulata o fuori dalle chiamate critiche | API LLM gestita *(minimizzazione dati)* con validazione rigorosa su catalogo |
| **Pagamenti** | Stati abbonamento e `quota_piattaforma` simulati su DB | **Stripe Connect** (webhook firmati, split payment, SAQ A) |
| **DB & Storage** | Database relazionale locale e file system locale con URL firmati | RDBMS gestito (UE) + **Cloudflare R2** / S3 con signed URL e CDN |

---

## Fonti e riferimenti verificati (3.1–3.3, consultazione: dicembre 2026)

- **Mercato:** ACSM, *Worldwide Fitness Trends for 2026* (*Health & Fitness Journal*); Grand View Research (*Fitness Apps Market Size Report*); Statista (*Fitness Apps Revenue*).
- **CV e biomeccanica:** Cao et al., CVPR 2017 / IEEE TPAMI 2021 (OpenPose); Bazarevsky et al., `arXiv:2006.10204` (BlazePose); Jiang et al., `arXiv:2303.07399` (RTMPose); docs ufficiali MediaPipe Tasks Vision (`vision.d.ts` v1.4.0), TensorFlow.js MoveNet, Ultralytics YOLO11/v8 Pose, ONNX Runtime Web.
- **WebRTC, streaming e servizi Buy/OSS:** IETF **RFC 8825**, **8827**, **8831/8832**; `go2rtc` (`github.com/AlexxIT/go2rtc`, endpoint WHEP `/api/webrtc`); LiveKit Cloud (`livekit.com`), Daily (`daily.co`), Agora (`agora.io`); PoseTracker (`posetracker.com`), QuickPose; Stripe Connect EU/EEA (`stripe.com`); Cloudflare R2 vs AWS S3 pricing.
- **Normativa:** Reg. (UE) **2016/679** (GDPR, Artt. 5, 6, 9, 17, 25, 35); Reg. (UE) **2024/1689** (EU AI Act, Art. 50 dal 2 ago 2026); Reg. (UE) **2017/745** (MDR).
- **Competitor:** `kemtai.com`, `fitbod.me` (`app.fitbod.me`), `hevycoach.com` (ecosistema `hevyapp.com`), `tempo.fit`; dismissione hardware Lululemon Mirror (CNET / Retail Dive, 2023).
- **Repo FitAI (riferimenti 3.1):** `documentazione/goals/{contesto-obiettivi,stakeholder-e-goal,esercizi_scelti}.md`, `src/lib/pose/{mediapipe-pose-analyzer,geometry,exercise-tracker}.ts`, `src/lib/live/contract.ts`.
