
### Architettura Pose Estimation (MediaPipe)

All'interno del progetto utilizziamo **`@mediapipe/tasks-vision` v1.4.0** con modello locale `pose_landmarker_full.task` (~9,4 MB, 9.398.198 byte) e asset WASM serviti da API interne.

- **Configurazione:** `runningMode: "VIDEO"`, `numPoses: 1` e fallback **GPU → CPU** (`src/lib/pose/mediapipe-pose-analyzer.ts`).
- **Vincolo monovista (MVP):** `PoseLandmarker` è nativamente monovista (`detectForVideo` elabora un solo frame per chiamata). Un setup dual-camera richiederebbe due istanze distinte con calibrazione e triangolazione DLT (o fusione non calibrata per piano di ripresa), raddoppiando il carico client; pertanto l'MVP resta a **camera singola** con selezione del lato migliore.
- **Ottimizzazione futura:** si potrebbe integrare un **WebWorker** per alleggerire il carico dei flussi video.

> **TODO:** DA RIVEDERE!!!