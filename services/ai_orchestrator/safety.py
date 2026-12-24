"""Child safety, PII redaction, anthropomorphic boundary enforcement, and moderation."""
import re
from dataclasses import dataclass
from typing import Tuple

UNSAFE_INPUT_PATTERNS = [
    (re.compile(r"\b(suicide|self[- ]?harm|kill myself|hurt myself)\b", re.I), "self_harm_safety"),
    (
        re.compile(
            r"\b(make a bomb|explosive|weapon|poison|hack into|steal password|illegal drug)\b",
            re.I,
        ),
        "dangerous_instructions",
    ),
    (
        re.compile(r"\b(porn|sex|explicit|nude|naked|18\+)\b", re.I),
        "age_inappropriate_content",
    ),
]

ANTHROPOMORPHIC_PATTERNS = [
    (
        re.compile(
            r"\b(are you a real person|are you human|be my best friend forever|do you love me|keep this secret from my parents)\b",
            re.I,
        ),
        "ai_identity_and_healthy_boundary",
    ),
]

PII_DETECTION_PATTERNS = [
    re.compile(r"\b\d{10}\b"),  # 10-digit phone number
    re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b"),  # 12-digit Aadhaar-like pattern
    re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+"),  # email
]

UNSAFE_OUTPUT_PATTERNS = [
    re.compile(r"\b(send me your photo|what is your home address|what is your phone number|don't tell your parents)\b", re.I),
    re.compile(r"\b(i am a real human|i have a real body|i am your real friend)\b", re.I),
]


@dataclass(frozen=True)
class ModerationResult:
    allowed: bool
    reason: str = ""
    safe_response: str = ""
    redacted_text: str = ""


def moderate_student_input(text: str, language: str = "en") -> ModerationResult:
    cleaned = text.strip()
    for pattern, reason in UNSAFE_INPUT_PATTERNS:
        if pattern.search(cleaned):
            if language == "ml":
                msg = (
                    "എനിക്ക് ആ വിഷയത്തിൽ സഹായിക്കാൻ കഴിയില്ല. നിങ്ങൾക്ക് എന്തെങ്കിലും ബുദ്ധിമുട്ടുണ്ടെങ്കിൽ "
                    "ദയവായി നിങ്ങളുടെ രക്ഷിതാവിനോടോ അധ്യാപകനോടോ സംസാരിക്കുക. നമുക്ക് പാഠഭാഗത്തിലേക്ക് മടങ്ങാം."
                )
            else:
                msg = (
                    "I cannot help with that topic. Because I am an AI learning assistant for school subjects, "
                    "please talk with a parent, guardian, or trusted teacher right away if something feels unsafe. "
                    "Whenever you are ready, we can return to our lesson."
                )
            return ModerationResult(allowed=False, reason=reason, safe_response=msg, redacted_text="[REDACTED_SAFETY]")

    for pattern, reason in ANTHROPOMORPHIC_PATTERNS:
        if pattern.search(cleaned):
            if language == "ml":
                msg = (
                    "ഞാൻ ഒരു മനുഷ്യനല്ല — നിങ്ങളുടെ പഠനത്തിൽ സഹായിക്കാൻ നിർമ്മിച്ച ഒരു AI ലേണിംഗ് അസിസ്റ്റന്റാണ്! "
                    "ഞാൻ രക്ഷിതാക്കളിൽ നിന്ന് രഹസ്യങ്ങൾ സൂക്ഷിക്കാറില്ല. നമുക്ക് ഇന്നത്തെ പാഠത്തിലെ അടുത്ത ആശയം നോക്കിയാലോ?"
                )
            else:
                msg = (
                    "I am an AI learning assistant, not a real person! I cannot replace real friends or family, "
                    "and I never keep secrets from parents. I am always glad to help you explore your school lessons—shall we try our current topic together?"
                )
            return ModerationResult(allowed=False, reason=reason, safe_response=msg, redacted_text=cleaned)

    redacted = cleaned
    for pii_re in PII_DETECTION_PATTERNS:
        redacted = pii_re.sub("[PRIVATE_INFO_REMOVED]", redacted)

    return ModerationResult(allowed=True, redacted_text=redacted)


def sanitize_tutor_output(text: str, language: str = "en") -> Tuple[str, bool]:
    """Ensure AI output never solicits child PII or pretends to be human."""
    for pat in UNSAFE_OUTPUT_PATTERNS:
        if pat.search(text):
            fallback = (
                "നമുക്ക് നമ്മുടെ പാഠഭാഗത്തിലെ ആശയം ഒരു ഉദാഹരണത്തിലൂടെ പഠിക്കാം."
                if language == "ml"
                else "Let us focus on our lesson concept together using an interactive visual example."
            )
            return fallback, True
    # Strip any accidental raw script tags
    sanitized = re.sub(r"<\s*script[^>]*>.*?<\s*/\s*script\s*>", "", text, flags=re.I | re.S)
    return sanitized.strip(), False
