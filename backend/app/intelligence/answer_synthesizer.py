"""
EvidenRoute - Grounded Answer Synthesizer
Produces concise, citation-backed answers strictly from pruned & conflict-shielded evidence.
Supports three explicit modes:
- "abstained": Returned without any LLM call when readiness recommends abstention.
- "gemini": Synthesized via Google Gemini strictly from retained passages (when configured).
- "extractive_local": Deterministic sentence extraction fallback with inline citations.
"""

import re
from typing import Any, Dict, List, Optional
from ..core.config import settings
from .models import (
    AnswerReadinessResult,
    ConflictReport,
    EvidencePassage,
    EvidenceSufficiencyResult,
    PrunedContextResult,
)


def _format_inline_citation(passage: EvidencePassage) -> str:
    return f"[{passage.source_id} §{passage.chunk_index}]"


def _extract_best_sentence(passage: EvidencePassage, question: str) -> str:
    """
    Deterministically select the single most informative sentence from a passage.
    Skips markdown headings and pure metadata boilerplate where possible.
    """
    raw_lines = [line.strip() for line in (passage.content or "").splitlines() if line.strip()]
    candidates: List[str] = []

    for line in raw_lines:
        if line.startswith("#"):
            continue
        cleaned = re.sub(r"^[-*•]\s+", "", line).strip()
        if not cleaned:
            continue
        # Split long lines into sentences
        parts = re.split(r"(?<=[.!?])\s+", cleaned)
        for part in parts:
            s = part.strip()
            if len(s) >= 20:
                candidates.append(s)

    if not candidates:
        return (passage.content or "").strip()[:260]

    q_tokens = {
        tok for tok in re.findall(r"[a-z0-9_]{3,}", (question or "").lower())
        if tok not in {"what", "when", "where", "which", "that", "this", "from", "with", "does", "have", "were", "about", "after", "before"}
    }
    signal_re = re.compile(
        r"\b(?:resolved|resolution|root cause|caused by|fixed|hotfix|rollback|policy|eligible|entitled|credit|uptime|deprecated|removed|supported|decided|agreed|limit|timeout|days|weeks|percent|%|\d+)\b",
        re.IGNORECASE,
    )

    def score_sentence(sent: str) -> tuple[int, int, int]:
        low = sent.lower()
        overlap = sum(1 for tok in q_tokens if tok in low)
        has_signal = 1 if signal_re.search(sent) else 0
        # Prefer focused sentences over giant dumps
        length_bonus = 1 if 35 <= len(sent) <= 240 else 0
        return (overlap, has_signal, length_bonus)

    best = max(candidates, key=score_sentence)
    return best if len(best) <= 320 else f"{best[:317].rstrip()}..."


class AnswerSynthesizer:
    """
    Synthesizes grounded, citation-preserving answers from pruned evidence.
    """

    def synthesize(
        self,
        question: str,
        pruned_context: Optional[PrunedContextResult],
        conflicts: Optional[List[ConflictReport]],
        sufficiency: Optional[EvidenceSufficiencyResult],
        readiness: Optional[AnswerReadinessResult],
    ) -> Dict[str, Any]:
        """
        Return {"answer": str, "synthesis_mode": "gemini" | "extractive_local" | "abstained", "llm_tokens_used": int}.
        """
        conflict_list = conflicts or []
        retained_passages = (
            list(pruned_context.retained_evidence)
            if pruned_context and pruned_context.retained_evidence
            else []
        )

        # 1. Honest Abstention Gate (never calls any LLM)
        if readiness is not None and readiness.recommended_action == "abstain":
            reason = (
                readiness.primary_justification
                or (sufficiency.explanation if sufficiency else "")
                or "Available knowledge sources do not contain sufficient evidence to answer this question."
            )
            return {
                "answer": f"Insufficient evidence to answer safely. {reason}",
                "synthesis_mode": "abstained",
                "llm_tokens_used": 0,
            }

        if not retained_passages:
            reason = (
                (readiness.primary_justification if readiness else "")
                or (sufficiency.explanation if sufficiency else "")
                or "No qualifying evidence passages were retrieved."
            )
            return {
                "answer": f"Insufficient evidence to answer safely. {reason}",
                "synthesis_mode": "abstained",
                "llm_tokens_used": 0,
            }

        # 2. Gemini Grounded Synthesis (when explicitly configured & enabled)
        api_key = (settings.GEMINI_API_KEY or "").strip()
        if api_key and settings.LLM_PROVIDER != "none":
            gemini_result = self._try_gemini_synthesis(
                question=question,
                passages=retained_passages,
                conflicts=conflict_list,
                api_key=api_key,
            )
            if gemini_result is not None:
                return gemini_result

        # 3. Deterministic Local Extractive Fallback
        return self._extractive_local_synthesis(
            question=question,
            passages=retained_passages,
            conflicts=conflict_list,
            readiness=readiness,
        )

    def _try_gemini_synthesis(
        self,
        question: str,
        passages: List[EvidencePassage],
        conflicts: List[ConflictReport],
        api_key: str,
    ) -> Optional[Dict[str, Any]]:
        try:
            import google.generativeai as genai

            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-1.5-flash")

            context_blocks = [
                f"{_format_inline_citation(p)} ({p.source_name} — {p.title}):\n{p.content}"
                for p in passages
            ]
            context_text = "\n\n".join(context_blocks)

            conflict_text = "None detected."
            if conflicts:
                conflict_lines = [
                    f"- [{c.conflict_type} / {c.severity}] Topic '{c.topic}': {c.explanation}"
                    for c in conflicts
                ]
                conflict_text = "\n".join(conflict_lines)

            prompt = (
                "You are EvidenRoute, a strictly grounded evidence synthesis assistant.\n"
                "Rules:\n"
                "1. Answer concisely using ONLY the Evidence Passages provided below.\n"
                "2. Cite every factual claim inline using the exact bracket format shown (e.g. [source_id §0]).\n"
                "3. Do NOT speculate or introduce facts outside the provided evidence.\n"
                "4. If Conflicts are listed, explicitly call them out in your answer.\n\n"
                f"Question: {question}\n\n"
                f"Detected Conflicts:\n{conflict_text}\n\n"
                f"Evidence Passages:\n{context_text}\n\n"
                "Grounded Answer:"
            )

            response = model.generate_content(prompt)
            text = (getattr(response, "text", None) or "").strip()
            if not text:
                return None

            tokens_used = 0
            usage = getattr(response, "usage_metadata", None)
            if usage is not None:
                tokens_used = int(getattr(usage, "total_token_count", 0) or 0)
            if tokens_used <= 0:
                tokens_used = max(1, (len(prompt) + len(text)) // 4)

            return {
                "answer": text,
                "synthesis_mode": "gemini",
                "llm_tokens_used": tokens_used,
            }
        except Exception:
            return None

    def _extractive_local_synthesis(
        self,
        question: str,
        passages: List[EvidencePassage],
        conflicts: List[ConflictReport],
        readiness: Optional[AnswerReadinessResult],
    ) -> Dict[str, Any]:
        snippets: List[str] = []
        seen_sentences = set()

        for passage in passages[:3]:
            best = _extract_best_sentence(passage, question)
            norm = re.sub(r"\W+", " ", best.lower()).strip()
            if not best or norm in seen_sentences:
                continue
            seen_sentences.add(norm)
            snippets.append(f"{best} {_format_inline_citation(passage)}")

        answer = " ".join(snippets) if snippets else f"{passages[0].content[:240]} {_format_inline_citation(passages[0])}"

        if conflicts:
            topics = ", ".join(dict.fromkeys(c.topic for c in conflicts[:2]))
            conflict_note = (
                f" Note: {len(conflicts)} conflict/divergence flag(s) detected on {topics}; "
                "review Conflicts & Sufficiency before acting."
            )
            answer = f"{answer}{conflict_note}"
        elif readiness is not None and readiness.recommended_action == "clarify":
            answer = f"{answer} Clarification is recommended before finalizing this answer."

        return {
            "answer": answer.strip(),
            "synthesis_mode": "extractive_local",
            "llm_tokens_used": 0,
        }
