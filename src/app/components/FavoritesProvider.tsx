"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@/types/user";

interface FavoritesContextValue {
  favorites: User[];
  isFavorite: (id: number) => boolean;
  toggleFavorite: (user: User) => Promise<void>;
  removeFavorite: (id: number) => Promise<void>;
  addFavorite: (user: User) => Promise<void>;
  count: number;
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  refresh: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [favoritesMap, setFavoritesMap] = useState<Record<number, User>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<Set<number>>(new Set());

  const load = useCallback(async (stateSetter: (b: boolean) => void) => {
    stateSetter(true);
    try {
      const res = await fetch('/api/favorites', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to load favorites (${res.status})`);
      const data = await res.json();
      const map: Record<number, User> = {};
      for (const u of data.favorites as User[]) map[u.id] = u;
      setFavoritesMap(map);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load favorites');
    } finally {
      stateSetter(false);
    }
  }, []);

  useEffect(() => { load(setLoading); }, [load]);

  const refresh = useCallback(async () => { await load(setRefreshing); }, [load]);

  const isFavorite = useCallback((id: number) => !!favoritesMap[id], [favoritesMap]);

  const addFavorite = useCallback(async (user: User) => {
    if (pending.current.has(user.id) || isFavorite(user.id)) return;
    pending.current.add(user.id);
    // Optimistic add using current snapshot
    setFavoritesMap(prev => ({ ...prev, [user.id]: user }));
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id }),
      });
      if (!res.ok) throw new Error(`Add failed (${res.status})`);
      const data = await res.json();
      const serverUser: User = data.favorite;
      setFavoritesMap(prev => ({ ...prev, [serverUser.id]: serverUser }));
    } catch (e: unknown) {
      // rollback
      setFavoritesMap(prev => { const c = { ...prev }; delete c[user.id]; return c; });
      setError(e instanceof Error ? e.message : 'Add favorite failed');
    } finally { pending.current.delete(user.id); }
  }, [isFavorite]);

  const removeFavorite = useCallback(async (id: number) => {
    if (pending.current.has(id) || !isFavorite(id)) return;
    pending.current.add(id);
    setFavoritesMap(prev => { const c = { ...prev }; delete c[id]; return c; });
    try {
      const res = await fetch(`/api/favorites?id=${id}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 404) throw new Error(`Remove failed (${res.status})`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Remove favorite failed');
      await refresh();
    } finally { pending.current.delete(id); }
  }, [isFavorite, refresh]);

  const toggleFavorite = useCallback(async (user: User) => {
    if (isFavorite(user.id)) await removeFavorite(user.id); else await addFavorite(user);
  }, [isFavorite, addFavorite, removeFavorite]);

  const favorites = useMemo(() => Object.values(favoritesMap).sort((a, b) => a.firstName.localeCompare(b.firstName)), [favoritesMap]);

  const value: FavoritesContextValue = useMemo(() => ({
    favorites,
    isFavorite,
    toggleFavorite,
    removeFavorite,
    addFavorite,
    count: favorites.length,
    loading,
    error,
    refreshing,
    refresh,
  }), [favorites, isFavorite, toggleFavorite, removeFavorite, addFavorite, loading, error, refreshing, refresh]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
};

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
