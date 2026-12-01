"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { personalInfo } from "@/data/portfolio";

export function LoadingScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadyShown =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem("portfolio_loaded") === "1";

    if (prefersReduced || alreadyShown) {
      setIsLoading(false);
      return;
    }

    const duration = 450;
    const start = Date.now();
    let finishTimeout: ReturnType<typeof setTimeout> | undefined;

    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const p = Math.min((elapsed / duration) * 100, 100);
      setProgress(p);

      if (p >= 100) {
        clearInterval(interval);
        finishTimeout = setTimeout(() => {
          setIsLoading(false);
          try {
            window.sessionStorage.setItem("portfolio_loaded", "1");
          } catch {}
        }, 120);
      }
    }, 16);

    return () => {
      clearInterval(interval);
      if (finishTimeout) clearTimeout(finishTimeout);
    };
  }, []);

  return (
    <AnimatePresence mode="wait">
      {isLoading && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          className="pointer-events-none fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-[#050505]"
        >
          <div className="mb-6 flex h-[96px] w-[96px] items-center justify-center">
            <div className="h-14 w-14 animate-spin rounded-full border-2 border-[#00f0ff]/20 border-t-[#00f0ff]" />
          </div>

          <p className="mb-5 font-mono text-sm uppercase tracking-[0.3em] text-[#00f0ff]">
            {personalInfo.name}
          </p>

          <div className="relative h-px w-48 overflow-hidden bg-white/10">
            <div
              className="absolute inset-y-0 left-0 bg-[#00f0ff] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>

          <span className="mt-3 font-mono text-xs text-white/40">
            {Math.round(progress)}%
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
