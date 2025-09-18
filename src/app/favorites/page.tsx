"use client";
import React from "react";
import { useFavorites } from "../components/FavoritesProvider";
import UserCard from "../components/UserCard";

export default function FavoritesPage() {
  const { favorites, loading, error } = useFavorites();
  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-app">Your Favorites</h1>
      {loading && (
        <div className="flex items-center gap-2 text-sm text-neutral-500 mb-6" aria-live="polite" aria-busy="true">
          <span className="inline-block h-4 w-4 rounded-full spinner animate-spin" />Loading...
        </div>
      )}
      {error && !loading && (
        <div className="mb-6 p-4 rounded border border-[var(--app-danger)]/40 bg-app-danger-soft text-[var(--app-text)] text-sm">
          {error}
        </div>
      )}
      {!loading && !error && favorites.length === 0 && (
        <p className="text-sm text-neutral-600 bg-app-surface-alt border border-app rounded p-4">You haven&apos;t added any favorites yet. Go back to the directory and tap the heart icon to add some.</p>
      )}
      <div className="grid gap-6 w-full grid-cols-[repeat(auto-fill,minmax(240px,1fr))] mt-2">
        {!loading && favorites.map(u => <UserCard key={u.id} user={u} />)}
      </div>
    </div>
  );
}
