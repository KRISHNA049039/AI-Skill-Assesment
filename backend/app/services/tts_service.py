"""
TTS Service — returns a pre-generated audio URL or a browser-TTS instruction.
For the prototype, we return a flag so the frontend uses the Web Speech API.
"""


def get_question_audio(question_text: str, language: str) -> dict:
    """
    Returns TTS metadata. In production this would call IndicTTS / Google TTS
    and return a cached audio URL. For the prototype, the frontend uses
    the browser's SpeechSynthesis API with the appropriate language code.
    """
    lang_codes = {
        "kannada": "kn-IN",
        "hindi": "hi-IN",
        "english": "en-IN",
    }
    return {
        "use_browser_tts": True,
        "lang_code": lang_codes.get(language, "en-IN"),
        "text": question_text,
        "audio_url": None,
    }
