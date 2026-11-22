"use client";

import { useSyncExternalStore } from "react";

type ClockStore = {
  listeners: Set<() => void>;
  ticker: ReturnType<typeof setInterval> | null;
  serverOffset: number;
  databaseOffset: number;
};

declare global {
  interface Window {
    __transferRiderClockStore?: ClockStore;
  }
}

const MAX_TIMESTAMP_SKEW = 2 * 60 * 1000;
const DATABASE_OFFSET_KEY = "tr-db-clock-offset";
const DATABASE_OFFSET_MAX_AGE = 24 * 60 * 60 * 1000;

function readDatabaseOffset(): number | null {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(DATABASE_OFFSET_KEY);
    if (!stored) return null;

    const [offsetText, savedAtText] = stored.split(":");
    const offset = Number(offsetText);
    const savedAt = Number(savedAtText);
    const age = Date.now() - savedAt;

    if (
      !Number.isFinite(offset) ||
      Math.abs(offset) > MAX_TIMESTAMP_SKEW ||
      !Number.isFinite(savedAt) ||
      age < 0 ||
      age > DATABASE_OFFSET_MAX_AGE
    ) {
      window.localStorage.removeItem(DATABASE_OFFSET_KEY);
      return null;
    }

    return offset;
  } catch (error) {
    console.error("read database clock offset error:", error);
    return null;
  }
}

function createClockStore(databaseOffset = 0): ClockStore {
  return {
    listeners: new Set(),
    ticker: null,
    serverOffset: 0,
    databaseOffset,
  };
}

const serverClockStore = createClockStore();

function getClockStore(): ClockStore {
  if (typeof window === "undefined") return serverClockStore;

  if (!window.__transferRiderClockStore) {
    window.__transferRiderClockStore = createClockStore(
      readDatabaseOffset() ?? 0
    );
  }

  return window.__transferRiderClockStore;
}

function persistDatabaseOffset(clock: ClockStore) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      DATABASE_OFFSET_KEY,
      `${clock.databaseOffset}:${Date.now()}`
    );
  } catch (error) {
    console.error("save database clock offset error:", error);
  }
}

function getNow() {
  const clock = getClockStore();
  return Math.floor(
    (Date.now() + clock.serverOffset + clock.databaseOffset) / 1000
  ) * 1000;
}

function subscribe(cb: () => void) {
  const clock = getClockStore();
  clock.listeners.add(cb);
  if (!clock.ticker) {
    clock.ticker = setInterval(
      () => clock.listeners.forEach((listener) => listener()),
      1000
    );
  }
  return () => {
    clock.listeners.delete(cb);
    if (clock.listeners.size === 0 && clock.ticker) {
      clearInterval(clock.ticker);
      clock.ticker = null;
    }
  };
}

const getServerNow = () => 0;

export function setServerOffset(ms: number) {
  const clock = getClockStore();
  clock.serverOffset = ms;
  clock.listeners.forEach((listener) => listener());
}

export function syncServerOffsetToTimestamp(timestamp: number) {
  const clock = getClockStore();
  const correction =
    timestamp - (Date.now() + clock.serverOffset + clock.databaseOffset);
  if (
    !Number.isFinite(correction) ||
    correction <= 1000 ||
    correction > MAX_TIMESTAMP_SKEW
  ) {
    return;
  }

  clock.databaseOffset += correction;
  persistDatabaseOffset(clock);
  clock.listeners.forEach((listener) => listener());
}

export function useNow(): number {
  return useSyncExternalStore(subscribe, getNow, getServerNow);
}
