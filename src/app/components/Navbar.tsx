"use client";

import { useEffect, useRef, useState } from "react";
import { AlignJustify, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const Navbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // La barra arranca transparente sobre el hero y se vuelve sólida al scrollear
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = ["Inicio", "Membresia", "Nosotros", "Contacto"];
  const etiqueta = (item: string) => (item === "Membresia" ? "Membresías" : item);

  return (
    <nav
      className={`fixed w-full z-50 transition-all duration-500 ${
        scrolled ? "bg-neutral-950/85 backdrop-blur-md shadow-lg shadow-black/30 border-b border-white/5" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex items-center justify-between transition-all duration-500 ${scrolled ? "h-16" : "h-20"}`}>
          {/* LOGO */}
          <div className="flex items-center">
            <Image
              src="/logosinfondo.png"
              alt="Wolf Gym"
              width={120}
              height={30}
              className="h-12 w-auto transition-transform duration-500 hover:scale-110"
            />
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex space-x-6 items-center">
            {links.map((item) => (
              <Link
                key={item}
                href={`#${item.toLowerCase()}`}
                className="group relative text-white/90 hover:text-white text-sm font-semibold transition"
              >
                {etiqueta(item)}
                <span className="absolute -bottom-1 left-0 h-0.5 w-0 bg-red-500 transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
            <Link
              href="/tienda"
              className="group relative text-white/90 hover:text-white text-sm font-semibold transition"
            >
              Tienda online
              <span className="absolute -bottom-1 left-0 h-0.5 w-0 bg-red-500 transition-all duration-300 group-hover:w-full" />
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition hover:scale-105 hover:bg-red-500"
            >
              Ingresar
            </Link>
          </div>

          {/* Mobile Button */}
          <div className="md:hidden">
            <button
              type="button"
              className="bg-gray-900 inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-800"
              onClick={toggleMenu}
            >
              {isMenuOpen ? <X /> : <AlignJustify />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        ref={menuRef}
        className={`md:hidden fixed top-16 right-0 bg-neutral-950/95 backdrop-blur-md border-b border-white/5 w-full z-40 transform transition-all duration-300 ease-out ${
          isMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-10 pointer-events-none"
        }`}
      >
        <div className="flex flex-col items-center text-center py-6 space-y-4 w-full">
          {links.map((item) => (
            <Link
              key={item}
              href={`#${item.toLowerCase()}`}
              className="text-white hover:bg-gray-700 px-3 py-2 rounded-md text-sm font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              {etiqueta(item)}
            </Link>
          ))}
          <Link
              href="/tienda"
              className="text-white hover:text-red-500 text-sm font-semibold transition"
            >
              Tienda Online
            </Link>
          <Link
            href="/login"
            className="text-white hover:bg-red-600 bg-red-500 px-4 py-2 rounded-md text-sm font-semibold transition"
            onClick={() => setIsMenuOpen(false)}
          >
            Ingresar
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
