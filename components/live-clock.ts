"use client";

import { useSyncExternalStore } from "react";

type ClockStore = {
  listeners: Set<() => void>;
  ticker: ReturnType<typeof setInterval> | null;
  serverOffset: number;
};

declare global {
  interface Window {
    __transferRiderClockStore?: ClockStore;
  }
}

function createClockStore(): ClockStore {
  return {
    listeners: new Set(),
    ticker: null,
    serverOffset: 0,
  };
}

const serverClockStore = createClockStore();

function getClockStore(): ClockStore {
  if (typeof window === "undefined") return serverClockStore;

  if (!window.__transferRiderClockStore) {
    window.__transferRiderClockStore = createClockStore();
  }

  return window.__transferRiderClockStore;
}

function getNow() {
  const clock = getClockStore();
  return Math.floor((Date.now() + clock.serverOffset) / 1000) * 1000;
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

export function useNow(): number {
  return useSyncExternalStore(subscribe, getNow, getServerNow);
}
