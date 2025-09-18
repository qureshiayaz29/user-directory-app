"use client";
import React from "react";
import { FavoritesProvider } from "../components/FavoritesProvider";
import NavBar from "../components/NavBar";

export default function FavoritesAppShell({ children }: { children: React.ReactNode }) {
  return (
    <FavoritesProvider>
      <NavBar />
      <div className="pt-20 px-4 pb-10 min-h-screen bg-[var(--app-bg)]">{children}</div>
    </FavoritesProvider>
  );
}
