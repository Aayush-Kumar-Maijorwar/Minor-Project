"""
Pre-demo preflight check. Read-only: never writes to backend/artifacts, never retrains,
never modifies demo_cases.json or replays - it only reads /health, fetches the
frontend's root page, checks local demo files exist, and runs one real POST /analyze
per demo case. Prints PASS/FAIL per line and exits non-zero if anything fails.

Usage (from backend/, with the venv active):
    python ..\\scripts\\preflight.py [--backend-url http://127.0.0.1:8000]
                                      [--frontend-url http://127.0.0.1:5173]
"""
import argparse
import json
import sys
from pathlib import Path

import httpx

REPO_ROOT = Path(__file__).resolve().parent.parent

EXPECTED_LOADED_MODELS = {
    "tb-efficientnet_b0", "malaria-resnet18", "diabetes_lab",
    "diabetes_clinical", "diabetes_combined", "hypertension_clinical",
}
EXPECTED_CONDITIONS_IN_SCOPE = {"diabetes", "hypertension", "malaria", "tuberculosis"}

results: list[tuple[bool, str]] = []


def check(ok: bool, label: str):
    results.append((ok, label))
    print(f"{'PASS' if ok else 'FAIL'}  {label}")


def build_clinical_lab_form(case: dict) -> dict:
    form = {}
    clinical = case.get("clinical")
    if clinical:
        if "age" in clinical:
            form["age"] = clinical["age"]
        if "sex" in clinical:
            form["sex"] = clinical["sex"]
        if "bmi" in clinical:
            form["bmi"] = clinical["bmi"]
        if "smokingHistory" in clinical:
            form["smoking_history"] = clinical["smokingHistory"]
        if "hypertension" in clinical:
            form["hypertension"] = str(clinical["hypertension"]).lower()
        if "heartDisease" in clinical:
            form["heart_disease"] = str(clinical["heartDisease"]).lower()
    lab = case.get("lab")
    if lab:
        if "hba1c" in lab:
            form["hba1c"] = lab["hba1c"]
        if "bloodGlucose" in lab:
            form["blood_glucose"] = lab["bloodGlucose"]
    return form


FILE_KEY_TO_FORM_FIELD = {"chestXray": "chest_xray", "smearCell": "smear_cell"}


def build_files(case: dict) -> dict:
    files = {}
    for key, form_field in FILE_KEY_TO_FORM_FIELD.items():
        url = case.get("files", {}).get(key)
        if not url:
            continue
        local_path = REPO_ROOT / "public" / url.lstrip("/")
        files[form_field] = (local_path.name, local_path.read_bytes(), "application/octet-stream")
    return files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backend-url", default="http://127.0.0.1:8000")
    ap.add_argument("--frontend-url", default="http://127.0.0.1:5173")
    args = ap.parse_args()

    print(f"=== Backend: {args.backend_url} ===")
    try:
        resp = httpx.get(f"{args.backend_url}/health", timeout=5)
        health_ok = resp.status_code == 200
    except Exception as e:
        health_ok = False
        resp = None
    check(health_ok, f"backend reachable ({args.backend_url}/health)")
    if not health_ok:
        print("\nBackend is not reachable - skipping the remaining backend-dependent checks.")
        print_summary()
        sys.exit(1)

    health = resp.json()
    loaded = {m["id"] for m in health["models"] if m["state"] == "loaded"}
    check(loaded == EXPECTED_LOADED_MODELS,
          f"6 expected models loaded: {sorted(EXPECTED_LOADED_MODELS)} (got {sorted(loaded)})")
    check(health.get("llmEnabled") is False, f"llmEnabled is false (got {health.get('llmEnabled')})")

    conditions_in_scope = set(health.get("conditionsInScope") or [])
    check(conditions_in_scope == EXPECTED_CONDITIONS_IN_SCOPE,
          f"conditionsInScope == {sorted(EXPECTED_CONDITIONS_IN_SCOPE)} (got {sorted(conditions_in_scope)})")

    print(f"\n=== Frontend: {args.frontend_url} ===")
    # Try the given URL first, then its 127.0.0.1/[::1]/localhost variants - some dev
    # server setups only bind one loopback family, and a demo shouldn't fail preflight
    # over that.
    import urllib.parse
    parsed = urllib.parse.urlsplit(args.frontend_url)
    candidates = [args.frontend_url]
    for host in ("127.0.0.1", "localhost", "[::1]"):
        candidates.append(urllib.parse.urlunsplit((parsed.scheme, f"{host}:{parsed.port}", parsed.path, "", "")))
    frontend_ok = False
    reachable_url = None
    for url in candidates:
        try:
            fresp = httpx.get(url, timeout=10)
            if fresp.status_code == 200:
                frontend_ok, reachable_url = True, url
                break
        except Exception:
            continue
    check(frontend_ok, f"frontend reachable (tried {', '.join(candidates)}; reachable at {reachable_url})")

    print("\n=== Demo files ===")
    demo_dir = REPO_ROOT / "public" / "demo"
    cases_path = demo_dir / "demo_cases.json"
    check(cases_path.exists(), f"demo_cases.json exists ({cases_path})")
    cases = json.loads(cases_path.read_text()) if cases_path.exists() else []

    images_dir = demo_dir / "images"
    check(images_dir.exists() and any(images_dir.iterdir()), f"public/demo/images/ exists and is non-empty ({images_dir})")

    for case in cases:
        for key, url in (case.get("files") or {}).items():
            img_path = REPO_ROOT / "public" / url.lstrip("/")
            check(img_path.exists(), f"demo image for '{case['id']}'/{key} exists ({img_path})")

    print("\n=== Running all 6 demo cases through the live backend ===")
    client = httpx.Client(base_url=args.backend_url, timeout=30)
    for case in cases:
        try:
            patient = client.post("/patients", json={
                "mrn": f"PREFLIGHT-{case['id']}", "name": case["patient"]["name"],
                "age": case["patient"]["age"],
                "sex": case["patient"]["sex"] if case["patient"]["sex"] in ("male", "female", "other") else "other",
            })
            patient.raise_for_status()
            patient_id = patient.json()["id"]

            form = build_clinical_lab_form(case)
            form["patient_id"] = patient_id
            files = build_files(case)

            resp = client.post("/analyze", data=form, files=files if files else None)
            resp.raise_for_status()
            analysis = resp.json()
            fusion = analysis["fusion"]
            per_condition = ", ".join(
                f"{c['condition']}={c['riskLevel']}" for c in fusion["perCondition"]
            )
            check(True, f"'{case['title']}' -> {per_condition}")
        except Exception as e:
            check(False, f"'{case['title']}' failed: {e}")

    print_summary()
    sys.exit(0 if all(ok for ok, _ in results) else 1)


def print_summary():
    passed = sum(1 for ok, _ in results if ok)
    total = len(results)
    print(f"\n{'ALL CHECKS PASSED' if passed == total else 'SOME CHECKS FAILED'}: {passed}/{total} passed")


if __name__ == "__main__":
    main()
