"use client";

// ============================================================
// React hooks for GenLayer contract interactions
// Writes go through genlayer-js SDK via MetaMask provider
// Reads go through the /api/contract/read and /api/contract/events proxies
// ============================================================

import { useState, useCallback, useEffect, useRef } from "react";
import { useAccount, useConnectorClient } from "wagmi";
import type {
  TxState,
  TxStage,
  Analysis,
  UnlockEvent,
  UnlockWithAnalysis,
  AddUnlockEventInput,
} from "@/lib/types";
import {
  readGetUnlockEvent,
  readGetAnalysis,
  readGetRecent,
  writeAddUnlockEvent,
  writeAnalyzeUnlock,
  pollForAnalysis,
  type EIP1193Provider,
} from "./client";
import { STEP_DURATION } from "@/lib/contracts/config";
import { sleep } from "@/lib/utils";

// ── useEIP1193Provider ────────────────────────────────────────
// Returns the raw EIP-1193 provider for the genlayer-js SDK.
//
// The SDK's createClient needs a provider that:
//   1. Has a request() method (EIP-1193)
//   2. Knows the connected account (so MetaMask can sign)
//
// window.ethereum is the correct source — it's the injected provider
// from MetaMask/Rabby that holds the active account.
// We fall back to the wagmi connectorClient transport only if
// window.ethereum is not available (e.g. WalletConnect).

function useEIP1193Provider(): EIP1193Provider | null {
  const { data: connectorClient } = useConnectorClient();

  // Prefer window.ethereum — it's the real EIP-1193 provider with account access
  if (typeof window !== "undefined" && (window as any).ethereum) {
    return (window as any).ethereum as EIP1193Provider;
  }

  // Fallback: wagmi connector client transport
  return (connectorClient?.transport as unknown as EIP1193Provider | undefined) ?? null;
}

// ── useAddUnlockEvent ─────────────────────────────────────────

export function useAddUnlockEvent() {
  const { address } = useAccount();
  const provider = useEIP1193Provider();
  const [txState, setTxState] = useState<TxState>({ stage: "idle" });

  const submit = useCallback(
    async (input: AddUnlockEventInput): Promise<string | null> => {
      if (!address) {
        setTxState({ stage: "error", error: "Wallet not connected" });
        return null;
      }
      if (!provider) {
        setTxState({ stage: "error", error: "No wallet provider found. Please connect MetaMask." });
        return null;
      }

      try {
        setTxState({ stage: "submitting" });

        const result = await writeAddUnlockEvent(input, provider, address);

        setTxState({ stage: "pending", txHash: result.txHash });
        await sleep(STEP_DURATION.submit);

        setTxState({ stage: "confirming", txHash: result.txHash });
        await sleep(1000);

        setTxState({
          stage: "success",
          txHash: result.txHash,
          unlockId: result.unlockId,
        });

        return result.unlockId ?? null;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setTxState({ stage: "error", error: msg });
        return null;
      }
    },
    [address, provider]
  );

  const reset = useCallback(() => setTxState({ stage: "idle" }), []);
  return { txState, submit, reset };
}

// ── useAnalyzeUnlock ──────────────────────────────────────────

export function useAnalyzeUnlock() {
  const { address } = useAccount();
  const provider = useEIP1193Provider();
  const [txState, setTxState] = useState<TxState>({ stage: "idle" });
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [validatorAttempt, setValidatorAttempt] = useState(0);

  const analyze = useCallback(
    async (unlockId: string): Promise<Analysis | null> => {
      if (!address) {
        setTxState({ stage: "error", error: "Wallet not connected" });
        return null;
      }
      if (!provider) {
        setTxState({ stage: "error", error: "No wallet provider found. Please connect MetaMask." });
        return null;
      }

      try {
        setTxState({ stage: "submitting" });
        await sleep(500);

        setTxState({ stage: "pending" });
        const result = await writeAnalyzeUnlock(unlockId, provider, address);

        setTxState({ stage: "validators_running", txHash: result.txHash });

        // Poll for analysis — GenLayer consensus takes 30–120s
        const found = await pollForAnalysis(unlockId, (attempt) => {
          setValidatorAttempt(attempt);
        });

        if (!found) {
          setTxState({ stage: "error", error: "Consensus timeout — please try analyzing again" });
          return null;
        }

        setTxState({ stage: "consensus_reached", txHash: result.txHash });
        await sleep(1200);

        setTxState({ stage: "success", txHash: result.txHash, unlockId });
        setAnalysis(found);
        return found;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setTxState({ stage: "error", error: msg });
        return null;
      }
    },
    [address, provider]
  );

  const reset = useCallback(() => {
    setTxState({ stage: "idle" });
    setAnalysis(null);
    setValidatorAttempt(0);
  }, []);

  return { txState, analysis, validatorAttempt, analyze, reset };
}

// ── useUnlockEvent ────────────────────────────────────────────

export function useUnlockEvent(unlockId: string | null) {
  const [event, setEvent] = useState<UnlockEvent | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!unlockId) return;
    setLoading(true);
    setError(null);
    readGetUnlockEvent(unlockId)
      .then((data) => setEvent(data))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [unlockId]);

  return { event, loading, error };
}

// ── useAnalysis ───────────────────────────────────────────────

export function useAnalysis(unlockId: string | null) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!unlockId) return;
    setLoading(true);
    setError(null);
    readGetAnalysis(unlockId)
      .then((data) => setAnalysis(data))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [unlockId]);

  const refresh = useCallback(() => {
    if (!unlockId) return;
    setLoading(true);
    setError(null);
    readGetAnalysis(unlockId)
      .then((data) => setAnalysis(data))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [unlockId]);

  return { analysis, loading, error, refresh };
}

// ── useRecentUnlocks ──────────────────────────────────────────

export function useRecentUnlocks() {
  const [unlockIds, setUnlockIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRecent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ids = await readGetRecent();
      setUnlockIds(ids);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  return { unlockIds, loading, error, refetch: loadRecent };
}

// ── useContractEvents ─────────────────────────────────────────
// Fetches all recent unlock events + their analyses in a single
// batched call to /api/contract/events. This is the primary hook
// for the Terminal and Reports pages.
//
// refreshInterval: if provided (ms), auto-polls at that interval.

export interface ContractEventsState {
  items: UnlockWithAnalysis[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refetch: () => Promise<void>;
}

export function useContractEvents(refreshInterval?: number): ContractEventsState {
  const [items, setItems] = useState<UnlockWithAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/contract/events", { cache: "no-store" });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        unlock_ids: string[];
        events: (UnlockWithAnalysis["event"] | null)[];
        analyses: (UnlockWithAnalysis["analysis"] | null)[];
      };

      if (!json.success) {
        throw new Error(json.error ?? "Failed to fetch events");
      }

      const combined: UnlockWithAnalysis[] = json.unlock_ids
        .map((id, i) => {
          const event = json.events[i];
          const analysis = json.analyses[i] ?? null;
          if (!event) return null;
          return {
            event,
            analysis,
            hasAnalysis: analysis !== null,
          } satisfies UnlockWithAnalysis;
        })
        .filter((item): item is UnlockWithAnalysis => item !== null);

      setItems(combined);
      setLastUpdated(new Date());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Optional polling
  useEffect(() => {
    if (!refreshInterval) return;
    intervalRef.current = setInterval(fetchEvents, refreshInterval);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchEvents, refreshInterval]);

  return { items, loading, error, lastUpdated, refetch: fetchEvents };
}

// ── useTxStageLabel ───────────────────────────────────────────

export function useTxStageLabel(stage: TxStage): string {
  const labels: Record<TxStage, string> = {
    idle: "Ready",
    submitting: "Submitting to GenLayer…",
    pending: "Transaction sent — waiting for consensus…",
    confirming: "Confirming on-chain…",
    validators_running: "Validators running AI analysis…",
    consensus_reached: "Consensus reached — storing result…",
    success: "Complete",
    error: "Error",
  };
  return labels[stage] ?? stage;
}
