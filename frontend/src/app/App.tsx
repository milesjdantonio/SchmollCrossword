import { lazy, Suspense, useEffect } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSettings } from "../stores/settings";
import { unlockAudio } from "../audio/audio";
import Home from "../screens/Home";

const Play = lazy(() => import("../screens/Play"));
const Settings = lazy(() => import("../screens/Settings"));
const queryClient = new QueryClient();

/** Mirrors the saved theme, world, motion, text size and zoom onto <html> (once per change, never per keystroke). */
function useAppearance() {
  const { theme, design, effects, textSize, zoom } = useSettings((s) => s.settings);
  useEffect(() => {
    const d = document.documentElement;
    d.dataset.theme = theme; d.dataset.world = design; d.dataset.effects = effects; d.dataset.text = textSize;
    d.style.fontSize = `${zoom * 100}%`;
  }, [theme, design, effects, textSize, zoom]);
}

export default function App() {
  useAppearance();
  useEffect(() => {
    const wake = () => unlockAudio();
    window.addEventListener("pointerdown", wake, { once: true });
    return () => window.removeEventListener("pointerdown", wake);
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <Suspense fallback={<main className="card" aria-busy="true">Loading…</main>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/play/:difficulty" element={<Play />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </HashRouter>
    </QueryClientProvider>
  );
}
