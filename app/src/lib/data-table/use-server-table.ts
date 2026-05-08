"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { applyTableStatePatch } from "./url-state";
import type { ServerTableState } from "./types";

const SEARCH_DEBOUNCE_MS = 350;

const RESET_PAGE_KEYS = ["pageSize", "sorting", "globalFilter", "columnFilters"] as const;
type ResetPageKey = (typeof RESET_PAGE_KEYS)[number];

function shouldResetPage(patch: Partial<ServerTableState>) {
  return RESET_PAGE_KEYS.some((key: ResetPageKey) => key in patch);
}

/**
 * Bridges URL state ↔ TanStack Table state. The server already parsed the URL
 * once and passed `initialState` in; this hook owns the local search input
 * (debounced) and exposes a `pushState` that writes any patch back to the URL.
 *
 * Convention: any change that modifies what's filtered/sorted/sized resets
 * `pageIndex` to 0 (so you don't end up viewing page 5 of a freshly-filtered
 * list). Explicit page navigation (`pushState({ pageIndex: ... })`) is always
 * respected verbatim.
 */
export function useServerTable(initialState: ServerTableState) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(initialState.globalFilter);

  // Avoid stale closure on `searchParams` inside the debounce effect.
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;

  const isFirstSearchRender = useRef(true);

  useEffect(() => {
    if (isFirstSearchRender.current) {
      isFirstSearchRender.current = false;

      return;
    }

    const timer = setTimeout(() => {
      pushState({ globalFilter: searchInput });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchInput]);

  function pushState(patch: Partial<ServerTableState>) {
    const finalPatch: Partial<ServerTableState> =
      shouldResetPage(patch) && patch.pageIndex === undefined
        ? { ...patch, pageIndex: 0 }
        : patch;

    const nextParams = applyTableStatePatch(
      new URLSearchParams(searchParamsRef.current.toString()),
      finalPatch,
    );
    const qs = nextParams.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;

    startTransition(() => {
      router.replace(url, { scroll: false });
    });
  }

  function resetAll() {
    setSearchInput("");
    pushState({
      pageIndex: 0,
      sorting: [],
      globalFilter: "",
      columnFilters: {},
    });
  }

  return {
    isPending,
    searchInput,
    setSearchInput,
    pushState,
    resetAll,
  };
}
