"use client";
import React from "react";
import { useFavorites } from "./FavoritesProvider";
import type { User } from "@/types/user";

interface UserCardProps {
  user: User;
}

export const UserCard: React.FC<UserCardProps> = ({ user }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const fav = isFavorite(user.id);
  return (
    <div
      className="opacity-0 animate-fade-in bg-app-surface border border-app rounded-xl shadow-sm p-4 flex flex-col gap-3 transition hover:shadow-md hover:-translate-y-0.5 hover:border-[var(--app-accent-dark)] relative"
    >
      <button
        type="button"
        aria-label={fav ? "Remove from favorites" : "Add to favorites"}
        aria-pressed={fav}
        onClick={() => toggleFavorite(user)}
        className="absolute top-2 right-2 p-1 rounded-full hover:bg-app-surface-alt focus-outline focus-visible:ring-0"
      >
        {fav ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[var(--app-danger)] drop-shadow" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.91 0 3.73.89 4.5 2.28C12.77 3.89 14.59 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.53L12 21.35z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5 stroke-[var(--app-danger)] fill-transparent" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12.62 20.81a1 1 0 0 1-1.24 0C5.78 16.09 2 12.74 2 8.5 2 5.42 4.42 3 7.5 3c1.88 0 3.68.88 4.5 2.28C12.82 3.88 14.62 3 16.5 3 19.58 3 22 5.42 22 8.5c0 4.24-3.78 7.59-8.38 12.31l-.49.46-.51-.46Z" />
          </svg>
        )}
      </button>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={user.image}
          alt={`${user.firstName} ${user.lastName}`}
          className="h-14 w-14 object-cover rounded-full border border-app"
          loading="lazy"
        />
        <div className="flex flex-col">
          <span className="font-semibold text-sm text-app">{user.firstName} {user.lastName}</span>
          <span className="text-xs text-app-muted">Age {user.age}</span>
        </div>
      </div>
      <div className="text-xs break-words">
        <p className="font-mono text-app-muted mb-1">{user.email}</p>
        <p className="text-app-muted">
          {user.address?.city}, {user.address?.state}
        </p>
      </div>
    </div>
  );
};

export default UserCard;
