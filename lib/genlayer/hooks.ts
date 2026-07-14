"use client";

// ============================================================
// React hooks for GenLayer contract interactions
// Writes go through genlayer-js SDK via MetaMask provider
// Reads go through the /api/contract/read proxy
// ============================================================

import { useState, useCallback, useEffect } from "react";
import { useAccount, useConnectorClient } from "wagmi";
import type {
  TxState,
  TxStage,
  Analysis,
  UnlockEvent,
  AddUnlockEventInput,
} from "@/lib/types";
import {
  readGetUnlockEvent,
  readGetAnalysis,
  readGetRecent,
  writeAddUnlockEvent,
  writeAnalyzeUnlock,
  pollForAnalysis,
} from "./client";
import { STEP_DURATION } from "@/lib/contracts/config";
import { sleep } from "@/lib/utils";

// ── useEIP1193Provider ────────────────────────────────────────
// Extracts the raw EIP-1193 provider from the wagmi connector client
// so we can pass it to genlayer-js SDK

function useEIP1193Provider() {
  const { data: connectorClient } = useConnectorClient();
  // wagmi's connector client transport has a request method
  const provider = connectorClient?.transport as unknown as {
    request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  } | undefined;
  return provider ?? null;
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

        const result = await writeAddUnlockEvent(input, provider);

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
        const result = await writeAnalyzeUnlock(unlockId, provider);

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
