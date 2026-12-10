"use client";
// Barra fina arriba de todo que muestra cuánto se scrolleó la página.

import { useEffect, useState } from "react";

export default function ScrollProgress() {
  const [progreso, setProgreso] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgreso(max > 0 ? window.scrollY / max : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="fixed inset-x-0 top-0 z-[60] h-0.5 bg-transparent">
      <div className="h-full origin-left bg-gradient-to-r from-red-700 via-red-500 to-orange-400" style={{ transform: `scaleX(${progreso})` }} />
    </div>
  );
}
