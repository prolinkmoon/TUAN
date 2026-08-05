import hashlib
import json
import os


RSA_MODULUS_HEX = (
    "af9a29f2ca452197e624e7454487839e122ebcf641b389a5aa0a645bbfaaf8495"
    "274df5e1b2953290a756102626b223ccd444d7a3ae1c9eeea4c707c4bc608a08"
    "bab43369b26bfd3d79de999fe5800eb94aac657af0cfd683d6ea66540c7653d4b"
    "89dd448bdff37e19811e3cf0759e5125a9cf7f317831e5113e6215f2371c0391"
    "f9231d69230ccd017d5f5706ad9afaae5c1c88e2b487a4492cc05fda3abcd447"
    "75225fcbd70f17319c6b5dec4d82c8bc91788815f500d1258cfc20dedf1ac48b"
    "a44a5cc11e6816cfe6c388c9bbb88e2f47e0891e3396ec2a6c44f9d77c0a434"
    "af39f1a2c689df99d3ac6972a0946ceb9ade38fadfa95ff6909117e1dcfece7"
)
RSA_PRIVATE_EXPONENT = int(
    "14180f5b7455e62586f50b6f310ba8bdfa7ffffe2b3fd62d1a2b7241d01ef4f"
    "bbeef176da2020a92bf05a0d785ace8bab86a6bcb39830379240a77320ca1ae9f"
    "0b1c753bd713df63930ac38e6c3d0f1890bc8751c550368c7fc072535279a956"
    "12ecc5b5c5a3c22dd87bf3efd93c3c4f8b8070f95c647aa12710a7bcb1d37de"
    "5a1992f750f47ba6f6c631b2c8f15512493abb845e9757d5af0e50d90a3d329a"
    "65d730351a0c2b9a0da64327c717dd81f71b75261f4a4293ee8370d9cc2d05ed"
    "375928aff5b378dae88f99c14bf89fceb395345c07e04bd9f80f7584597e0288"
    "1d70520e224acaa5449c4be92d9cf4f3ccb935d5924d676b7bc76a7f78b20cd31",
    16,
)


def _sign(message: str) -> str:
    modulus = int(RSA_MODULUS_HEX, 16)
    width = (modulus.bit_length() + 7) // 8
    digest_info = bytes.fromhex("3031300d060960864801650304020105000420") + hashlib.sha256(
        message.encode("utf-8")
    ).digest()
    encoded = (
        b"\x00\x01"
        + b"\xff" * (width - len(digest_info) - 3)
        + b"\x00"
        + digest_info
    )
    signature = pow(int.from_bytes(encoded, "big"), RSA_PRIVATE_EXPONENT, modulus)
    return signature.to_bytes(width, "big").hex()


def _market_snapshot(direct_vm, unlock_id: str) -> tuple[str, str]:
    snapshot = {
        "chain_id": str(direct_vm._chain_id),
        "contract_address": "0x" + direct_vm._contract_address.hex(),
        "unlock_id": unlock_id,
        "coingecko_id": "sei-network",
        "price_usd": "0.5",
        "volume_24h_usd": "25000000",
        "market_cap_usd": "1500000000",
        "circulating_supply": "3000000000",
        "price_change_24h_pct": "-2.5",
        "source": "coingecko",
        "source_asset_id": "sei-network",
        "observed_at": 1785931200,
        "expires_at": 1785931800,
    }
    identity = json.dumps(snapshot, sort_keys=True, separators=(",", ":"))
    snapshot["snapshot_id"] = hashlib.sha256(identity.encode("utf-8")).hexdigest()
    canonical = json.dumps(snapshot, sort_keys=True, separators=(",", ":"))
    return canonical, _sign(canonical)


def test_stored_report_can_never_be_paired_with_changed_unlock_data(
    direct_vm, direct_deploy, direct_alice, direct_bob, monkeypatch
):
    direct_vm.warp("2026-08-05T12:00:00Z")
    direct_vm.sender = direct_alice
    original_unlink = os.unlink

    def windows_safe_unlink(path):
        try:
            original_unlink(path)
        except PermissionError:
            pass

    with monkeypatch.context() as patch:
        patch.setattr(os, "unlink", windows_safe_unlink)
        contract = direct_deploy("final_contract.py", RSA_MODULUS_HEX)

    original_args = (
        "Sei Network",
        "SEI",
        "sei-network",
        "2026-09-01",
        "1000000",
        "0.033333",
        "cliff",
        "team",
    )
    unlock_id = contract.add_unlock_event(*original_args)
    original_event = contract.get_unlock_event(unlock_id)

    direct_vm.mock_llm(
        r".*",
        json.dumps(
            {
                "bearish_pct": 60,
                "neutral_pct": 25,
                "bullish_pct": 15,
                "verdict": "bearish",
                "confidence": "high",
                "key_factors": [
                    "Material cliff unlock",
                    "Team recipient concentration",
                    "Negative 24-hour price momentum",
                ],
                "reasoning": "The cliff structure and recipient concentration increase near-term sell-pressure risk.",
            }
        ),
    )
    snapshot, signature = _market_snapshot(direct_vm, unlock_id)
    created_report = contract.analyze_unlock(unlock_id, snapshot, signature)
    stored_report = contract.get_analysis(unlock_id)
    stored_report_json = json.loads(stored_report)

    assert created_report["event_snapshot"] == original_event
    assert stored_report_json["event_snapshot"] == original_event
    assert stored_report_json["event_digest"] == hashlib.sha256(
        original_event.encode("utf-8")
    ).hexdigest()

    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("unlock event already exists and is immutable"):
        contract.add_unlock_event(*original_args)

    changed_args = (*original_args[:4], "2000000", *original_args[5:])
    changed_unlock_id = contract.add_unlock_event(*changed_args)
    assert changed_unlock_id != unlock_id
    assert contract.get_analysis(changed_unlock_id) == ""

    cached_report = contract.analyze_unlock(unlock_id, "invalid", "invalid")
    assert cached_report["cached"] is True
    assert contract.get_unlock_event(unlock_id) == original_event
    assert contract.get_analysis(unlock_id) == stored_report
    assert json.loads(contract.get_analysis(unlock_id))["event_snapshot"] == original_event
    assert contract.get_recent() == [unlock_id]
