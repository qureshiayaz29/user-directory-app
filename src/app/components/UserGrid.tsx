"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { UsersResponse, User } from "@/types/user";
import UserCard from "./UserCard";

const PAGE_SIZE = 25;

export const UserGrid: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false); // guard against parallel fetches

  const hasMore = total == null || users.length < total;

  const fetchUsers = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const skip = users.length;
      const res = await fetch(`https://dummyjson.com/users?limit=${PAGE_SIZE}&skip=${skip}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data: UsersResponse = await res.json();
      setTotal(data.total);
      setUsers(prev => {
        const existingIds = new Set(prev.map(u => u.id));
        const merged = [...prev];
        for (const u of data.users) {
          if (!existingIds.has(u.id)) merged.push(u);
        }
        return merged;
      });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Failed to load users";
      setError(message);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [users.length, hasMore]);

  // Initial load
  useEffect(() => {
    if (users.length === 0) fetchUsers();
  }, [fetchUsers, users.length]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      entries => {
        const first = entries[0];
        if (first.isIntersecting) {
          fetchUsers();
        }
      },
      { root: null, rootMargin: "400px", threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchUsers, sentinelRef]);

  return (
    <div className="flex flex-col items-start w-full max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-app">Users</h1>
      {error && (
        <div className="w-full max-w-md mb-4 p-4 rounded border border-[var(--app-danger)]/40 bg-app-danger-soft text-[var(--app-text)]">
          <p className="font-semibold mb-1">Error</p>
          <p className="text-xs mb-3 opacity-80">{error}</p>
          <button
            onClick={() => fetchUsers()}
            className="btn-danger text-xs px-3 py-1.5 rounded focus-outline"
          >Retry</button>
        </div>
      )}
      <div className="grid gap-6 w-full grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
        {users.map(user => (
          <UserCard key={user.id} user={user} />
        ))}
      </div>
      <div ref={sentinelRef} className="h-1 w-full" />
      {loading && (
        <div className="flex items-center gap-2 mt-6 text-sm text-neutral-500" aria-live="polite" aria-busy="true">
          <span className="inline-block h-4 w-4 rounded-full spinner animate-spin" />
          Loading...
        </div>
      )}
      {!hasMore && users.length > 0 && (
        <p className="mt-6 text-xs text-neutral-500">All users loaded.</p>
      )}
    </div>
  );
};

export default UserGrid;
