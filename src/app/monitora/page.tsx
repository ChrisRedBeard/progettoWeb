import type { Metadata } from "next";
import { PoseMonitor } from "@/components/monitora/pose-monitor";

export const metadata: Metadata = {
  title: "Monitora · Test PoseLandmarker | FIT AI",
  description: "Pagina di test per eseguire il modello pose_landmarker_full.task su webcam o file video.",
};

export default function MonitoraPage() {
  return <PoseMonitor />;
}
