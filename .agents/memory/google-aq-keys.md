---
name: Google AI Studio AQ keys
description: AQ. prefix keys from AI Studio are session tokens, not server-side API keys
---

The key format matters when using Google Gemini API.

**Rule:** `AQ.` prefix keys from Google AI Studio cannot be used for server-side API calls. They are short-lived user session tokens tied to a browser login, not permanent API keys.

**Why:** Google AI Studio generates two types of credentials. The `AQ.` tokens are OAuth2 session tokens for the AI Studio UI. Server applications need a permanent API key (starts with `AIzaSy`, ~39 chars) generated from Google Cloud Console.

**How to apply:** Whenever a user reports `401 UNAUTHENTICATED / ACCESS_TOKEN_TYPE_UNSUPPORTED` or `API_KEY_SERVICE_BLOCKED` with an `AQ.` key, direct them to Google Cloud Console to generate a proper API key:
1. console.cloud.google.com → New Project
2. Enable "Generative Language API"
3. APIs & Services → Credentials → Create Credentials → API key
4. Result starts with `AIzaSy`
