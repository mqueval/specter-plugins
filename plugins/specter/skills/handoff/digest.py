#!/usr/bin/env python3
"""Digest d'un transcript Claude Code : ne garde que ce qui porte du savoir.

Les résultats d'outils font l'essentiel du volume et presque rien de la
connaissance réutilisable. On garde les demandes de l'utilisateur, la prose de
l'assistant et les NOMS des outils appelés — soit ~5 % du fichier.

  digest.py <transcript.jsonl> [--upto-compaction N] [--max-chars N]

--upto-compaction 1 s'arrête à la première compaction (le segment qui allait
être perdu) ; 2 à la deuxième, etc. Sans l'option, tout le transcript.
"""
import argparse, json, sys

ap = argparse.ArgumentParser()
ap.add_argument("transcript")
ap.add_argument("--upto-compaction", type=int, default=0,
                help="s'arrêter à la Nième compaction (0 = tout le fichier)")
ap.add_argument("--max-chars", type=int, default=400_000,
                help="plafond de sortie ; au-delà on garde le début et la fin")
a = ap.parse_args()

def texte(content):
    """Prose seulement : le texte et le raisonnement, jamais les tool_result."""
    if isinstance(content, str):
        return content
    out = []
    for b in content if isinstance(content, list) else []:
        if not isinstance(b, dict):
            continue
        t = b.get("type")
        if t == "text":
            out.append(b.get("text", ""))
        elif t == "thinking":
            th = (b.get("thinking") or "").strip()
            if th:
                out.append(f"[réflexion] {th}")
        elif t == "tool_use":
            out.append(f"[outil] {b.get('name')}")
    return "\n".join(x for x in out if x)

lignes, compactions = [], 0
for raw in open(a.transcript, errors="replace"):
    if '"compactMetadata"' in raw:
        try:
            d = json.loads(raw)
        except Exception:
            d = {}
        m = (d.get("compactMetadata") or {}) if isinstance(d, dict) else {}
        if m:
            compactions += 1
            lignes.append(f"\n=== COMPACTION #{compactions} : "
                          f"{m.get('preTokens', 0):,} → {m.get('postTokens', 0):,} tokens "
                          f"({m.get('trigger')}) ===\n")
            if a.upto_compaction and compactions >= a.upto_compaction:
                break
            continue
    if '"type":"user"' not in raw and '"type":"assistant"' not in raw:
        continue
    try:
        d = json.loads(raw)
    except Exception:
        continue
    if d.get("type") not in ("user", "assistant") or d.get("isSidechain"):
        continue
    msg = d.get("message") or {}
    txt = texte(msg.get("content")).strip()
    if not txt:
        continue
    ts = (d.get("timestamp") or "")[:19].replace("T", " ")
    qui = "UTILISATEUR" if d.get("type") == "user" else "ASSISTANT"
    lignes.append(f"[{ts}] {qui}\n{txt}\n")

sortie = "\n".join(lignes)
if len(sortie) > a.max_chars:
    moitie = a.max_chars // 2
    sortie = (sortie[:moitie]
              + f"\n\n[… {len(sortie) - a.max_chars:,} caractères coupés au milieu …]\n\n"
              + sortie[-moitie:])

print(f"# Digest de {a.transcript}", file=sys.stderr)
print(f"# {len(lignes)} messages, {compactions} compaction(s), "
      f"{len(sortie):,} caractères", file=sys.stderr)
print(sortie)
