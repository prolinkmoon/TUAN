# GenLayer Review Follow-Up: Immutable Event-Analysis Binding

## Reviewer request

> Prevent existing event IDs from being overwritten, or version the event facts and bind every analysis to the exact version it evaluated. Add a regression test proving that a stored report can never be paired with changed unlock data.

This document explains how the current implementation satisfies each requested item.

## Implementation that addresses the request

The production implementation in `final_contract.py` uses immutable, content-addressed unlock events:

- `_unlock_id()` hashes the canonical event identity with SHA-256. A change to any canonical event fact therefore produces a different ID.
- `TokenUnlockAnalyzer.add_unlock_event()` checks `self.unlock_events` before writing and raises `unlock event already exists and is immutable` when the generated ID already exists.
- The contract exposes no event update or delete method.

Analyses are permanently tied to the event bytes they evaluated:

- `TokenUnlockAnalyzer.analyze_unlock()` reads the stored serialized event into `event_snapshot` before analysis.
- The stored verdict contains the exact `event_snapshot`, its SHA-256 `event_digest`, and the corresponding `unlock_id`.
- The verdict is stored in `self.analyses[unlock_id]`.
- If that key already contains an analysis, `analyze_unlock()` returns a copy marked `cached: true` before validating new snapshot arguments or reaching the storage assignment. It does not rewrite the stored report.

Together, the analysis map key, report `unlock_id`, embedded event snapshot, and event digest permanently identify the exact facts that were analyzed.

## Regression-test evidence

The requested regression coverage is implemented by the single direct-mode test:

- File: `tests/direct/test_event_analysis_binding.py`
- Test: `test_stored_report_can_never_be_paired_with_changed_unlock_data`

The test deploys the real `final_contract.py` in the existing pytest/GenLayer direct-test framework and proves all requested behavior in one stateful scenario:

1. It creates an unlock event, analyzes it with a canonical signed market snapshot, and records the exact stored event and report bytes.
2. It attempts to submit the identical event from another address and asserts the transaction reverts with `unlock event already exists and is immutable`.
3. It changes the token amount and asserts the changed facts receive a different unlock ID, leave the original event untouched, and have no association with the original report.
4. It verifies the stored report's `event_snapshot` is byte-for-byte equal to the original stored event and its `event_digest` is the SHA-256 digest of those exact bytes.
5. It calls `analyze_unlock()` again for the original ID with deliberately invalid replacement snapshot/signature arguments, verifies the cached path is used, and asserts the raw stored analysis is byte-for-byte unchanged.
6. It verifies analysis history remains unchanged, so the cached call does not create or rewrite a historical report.

This directly proves that overwrite attempts fail, changed facts cannot replace the original event, the analysis remains bound to its original snapshot, historical report bytes remain stable, and cached analyses are not rewritten.

## Replay protection and historical consistency

For new analyses, `_canonical_market_snapshot()` binds signed market evidence to the current chain ID, contract address, unlock ID, and CoinGecko asset ID. It validates the canonical snapshot hash and validity window. `_verify_rsa_signature()` verifies that exact canonical snapshot using the constructor-pinned public key, and `used_market_snapshots` prevents a consumed snapshot ID from being reused.

Historical consistency follows from the combination of content-derived event IDs, duplicate rejection, absence of mutation APIs, embedded event snapshot/digest fields, and the early cached-return path for existing analyses. The regression test exercises the public write and view methods rather than duplicating the contract's internal logic.

## Verification results

Regression test and complete direct-test suite:

```text
pytest tests/direct/ -v
collected 1 item
tests/direct/test_event_analysis_binding.py::test_stored_report_can_never_be_paired_with_changed_unlock_data PASSED
1 passed
```

GenVM lint:

```text
genvm-lint check final_contract.py --json
{"ok":true,"lint":{"ok":true,"passed":3},"validate":{"ok":true,"contract":"TokenUnlockAnalyzer","methods":5,"view_methods":3,"write_methods":2,"ctor_params":1}}
```

The linter also emitted informational warning `I200` that a newer `py-genlayer` runner is available. No runner, deployment, configuration, or production code was changed in response.

## Scope confirmation

`final_contract.py` and all frontend, backend, deployment, and configuration files were not modified. The only implementation artifact added for this review is the direct regression test; this document was updated to cite its actual file and test name.

## Reviewer Request Status

| Requested item                                                     | Status                                   |
| ------------------------------------------------------------------ | ---------------------------------------- |
| Prevent overwrite of existing event IDs                            | ✅ Implemented                           |
| Bind every analysis to the exact evaluated event                   | ✅ Implemented                           |
| Add an automated regression test                                   | ✅ Implemented                           |
| Prove a stored report can never be paired with changed unlock data | ✅ Verified by automated regression test |
