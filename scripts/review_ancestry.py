"""
Review & approve pending Munshi Family Ancestry submissions from Firestore
and commit approved updates cleanly to data/ancestry.json (+ ancestry/photos/).

Usage:
    python scripts/review_ancestry.py
"""

from __future__ import annotations

import base64
import json
import os
import subprocess
from pathlib import Path

import requests

PROJECT_ID = "housememoir"
COLLECTION = "ancestry_submissions"
GCLOUD_CMD = r"C:\Users\kanha\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"
FIRESTORE_BASE = f"https://firestore.googleapis.com/v1/projects/{PROJECT_ID}/databases/(default)/documents"

REPO_ROOT = Path(__file__).resolve().parent.parent
ANCESTRY_JSON = REPO_ROOT / "data" / "ancestry.json"
PHOTOS_DIR = REPO_ROOT / "ancestry" / "photos"


def get_token() -> str:
    cmd = [GCLOUD_CMD, "auth", "print-access-token"] if os.path.exists(GCLOUD_CMD) else ["gcloud", "auth", "print-access-token"]
    return subprocess.check_output(cmd, text=True).strip()


def from_fs_val(v: dict):
    if "stringValue" in v:
        return v["stringValue"]
    if "integerValue" in v:
        return int(v["integerValue"])
    if "booleanValue" in v:
        return v["booleanValue"]
    if "nullValue" in v:
        return None
    return ""


def parse_doc(doc: dict) -> dict:
    fields = doc.get("fields", {})
    out = {k: from_fs_val(v) for k, v in fields.items()}
    out["_name"] = doc["name"]
    out["_id"] = doc["name"].split("/")[-1]
    return out


def set_submission_status(headers: dict, doc_name: str, new_status: str):
    r = requests.patch(
        f"https://firestore.googleapis.com/v1/{doc_name}?updateMask.fieldPaths=status",
        headers=headers,
        json={"fields": {"status": {"stringValue": new_status}}},
        timeout=20,
    )
    r.raise_for_status()


def save_photo_data_url(data_url: str, person_id: int) -> str:
    if not data_url or not data_url.startswith("data:image/"):
        return ""
    header, b64 = data_url.split(",", 1)
    ext = "webp" if "webp" in header else ("png" if "png" in header else "jpg")
    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    out_path = PHOTOS_DIR / f"{person_id}.{ext}"
    out_path.write_bytes(base64.b64decode(b64))
    return f"ancestry/photos/{person_id}.{ext}"


def main():
    tok = get_token()
    headers = {
        "Authorization": f"Bearer {tok}",
        "x-goog-user-project": PROJECT_ID,
        "Content-Type": "application/json",
    }

    r = requests.get(f"{FIRESTORE_BASE}/{COLLECTION}?pageSize=100", headers=headers, timeout=20)
    r.raise_for_status()
    docs = [parse_doc(d) for d in r.json().get("documents", [])]
    pending = [d for d in docs if d.get("status") == "pending"]

    if not pending:
        print("No pending ancestry submissions.")
        return

    print(f"Found {len(pending)} pending submission(s).\n")
    data = json.loads(ANCESTRY_JSON.read_text(encoding="utf-8"))
    by_id = {p["id"]: p for p in data["people"]}
    approved_commits = 0

    for idx, sub in enumerate(pending, 1):
        mode = sub.get("mode", "add_child")
        target_id = sub.get("targetId")
        target = by_id.get(target_id)
        target_label = f"[{target_id}] {target['name']}" if target else f"[{target_id}] (not found)"

        print("=" * 64)
        print(f"Submission {idx}/{len(pending)}  ({sub['_id']})")
        print(f"  Action:       {'ADD CHILD under ' + target_label if mode == 'add_child' else 'EDIT ' + target_label}")
        print(f"  Name:         {sub.get('name', '')}")
        if sub.get("born") or sub.get("died"):
            print(f"  Years:        {sub.get('born', '')} - {sub.get('died', '')}")
        if sub.get("ref"):
            print(f"  Note/Loc:     {sub.get('ref', '')}")
        if sub.get("profileUrl"):
            print(f"  Profile URL:  {sub.get('profileUrl', '')}")
        if sub.get("photoDataUrl"):
            print(f"  Photo:        Attached ({len(sub['photoDataUrl']) // 1024} KB data URL)")
        print(f"  Submitted By: {sub.get('submittedBy', '')}  ({sub.get('contact', 'no contact')})")
        print(f"  Created At:   {sub.get('createdAt', '')}")

        choice = input("\n[a]pprove / [r]eject / [s]kip / [q]uit > ").strip().lower()
        if choice == "q":
            break
        if choice == "s":
            continue
        if choice == "r":
            set_submission_status(headers, sub["_name"], "rejected")
            print("  -> Marked rejected.\n")
            continue
        if choice != "a":
            print("  -> Skipped.\n")
            continue

        if mode == "add_child":
            if not target:
                print("  ! Parent ID not found in ancestry.json; skipping.")
                continue
            new_id = max(by_id.keys()) + 1
            existing_kids = list(target.get("children", []))
            new_person = {
                "id": new_id,
                "name": sub["name"].strip(),
                "born": str(sub.get("born", "") or "").strip(),
                "died": str(sub.get("died", "") or "").strip(),
                "ref": str(sub.get("ref", "") or "").strip(),
                "parentId": target_id,
                "children": [],
                "siblings": existing_kids.copy(),
            }
            if sub.get("profileUrl"):
                new_person["profileUrl"] = sub["profileUrl"].strip()
            if sub.get("photoDataUrl"):
                photo_rel = save_photo_data_url(sub["photoDataUrl"], new_id)
                if photo_rel:
                    new_person["photo"] = photo_rel

            # Update parent & existing siblings
            target["children"].append(new_id)
            for sib_id in existing_kids:
                if sib_id in by_id and new_id not in by_id[sib_id]["siblings"]:
                    by_id[sib_id]["siblings"].append(new_id)

            data["people"].append(new_person)
            by_id[new_id] = new_person
            commit_msg = f"Ancestry: Add {new_person['name']} under {target['name']} (submitted by {sub.get('submittedBy', 'family')})"
        else:
            if not target:
                print("  ! Target person not found; skipping.")
                continue
            if sub.get("name"):
                target["name"] = sub["name"].strip()
            if sub.get("born"):
                target["born"] = str(sub["born"]).strip()
            if sub.get("died"):
                target["died"] = str(sub["died"]).strip()
            if sub.get("ref"):
                target["ref"] = str(sub["ref"]).strip()
            if sub.get("profileUrl"):
                target["profileUrl"] = sub["profileUrl"].strip()
            if sub.get("photoDataUrl"):
                photo_rel = save_photo_data_url(sub["photoDataUrl"], target_id)
                if photo_rel:
                    target["photo"] = photo_rel
            commit_msg = f"Ancestry: Update {target['name']} (submitted by {sub.get('submittedBy', 'family')})"

        ANCESTRY_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        set_submission_status(headers, sub["_name"], "approved")

        subprocess.run(["git", "add", "data/ancestry.json", "ancestry/photos"], cwd=REPO_ROOT, check=False)
        subprocess.run(["git", "commit", "-m", commit_msg], cwd=REPO_ROOT, check=True)
        approved_commits += 1
        print(f"  -> Approved & committed: {commit_msg}\n")

    if approved_commits:
        push = input(f"Created {approved_commits} commit(s). Push to origin/master now? [y/N] > ").strip().lower()
        if push == "y":
            subprocess.run(["git", "push", "origin", "master"], cwd=REPO_ROOT, check=True)
            print("Pushed to origin/master!")


if __name__ == "__main__":
    main()
