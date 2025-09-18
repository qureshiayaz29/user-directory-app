"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFavorites } from "./FavoritesProvider";

export default function NavBar() {
  const { count } = useFavorites();
  const pathname = usePathname();
  const linkBase = "text-sm font-medium px-3 py-1.5 rounded-md transition-colors";
  const active = (path: string) => pathname === path
    ? "bg-app-surface-alt text-app font-semibold shadow-inner"
    : "hover:bg-app-surface-alt text-app";
  return (
    <header className="fixed top-0 inset-x-0 z-40 border-b border-app bg-app-surface shadow-sm">
      <nav className="max-w-7xl mx-auto flex items-center justify-between gap-4 px-4 h-16">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-lg font-bold tracking-tight text-app">Directory</Link>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/" aria-current={pathname === '/' ? 'page' : undefined} className={`${linkBase} ${active("/")}`}>Users</Link>
          <Link href="/favorites" aria-current={pathname === '/favorites' ? 'page' : undefined} className={`${linkBase} relative pr-5 ${active("/favorites")}`}>Favorites{count > 0 && (<span className="absolute -top-1 -right-1 text-[10px] leading-none rounded-full badge-fav px-1.5 py-0.5 font-semibold shadow">{count}</span>)}</Link>
        </div>
      </nav>
    </header>
  );
}
