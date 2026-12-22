"""JWT access tokens for the env-based site admin API (not Django users)."""

from datetime import datetime, timedelta, timezone

import jwt
from django.conf import settings

SITE_ADMIN_TOKEN_TYP = 'site_admin'

# Short-lived token; refresh by signing in again.
SITE_ADMIN_TOKEN_HOURS = 24


def issue_site_admin_access_token() -> str:
    now = datetime.now(timezone.utc)
    payload = {
        'typ': SITE_ADMIN_TOKEN_TYP,
        'exp': now + timedelta(hours=SITE_ADMIN_TOKEN_HOURS),
        'iat': now,
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm='HS256')
    if isinstance(token, bytes):
        return token.decode('utf-8')
    return token
