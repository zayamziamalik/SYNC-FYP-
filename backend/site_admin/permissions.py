import jwt
from django.conf import settings
from rest_framework.permissions import BasePermission

from .tokens import SITE_ADMIN_TOKEN_TYP


class HasSiteAdminToken(BasePermission):
    """
    Requires Authorization: Bearer <token> from POST /site-admin/auth/login/
    (credentials from SITE_ADMIN_USERNAME / SITE_ADMIN_PASSWORD).
    """

    def has_permission(self, request, view):
        header = request.headers.get('Authorization') or ''
        if not header.startswith('Bearer '):
            return False
        raw = header[7:].strip()
        if not raw:
            return False
        try:
            payload = jwt.decode(raw, settings.SECRET_KEY, algorithms=['HS256'])
            return payload.get('typ') == SITE_ADMIN_TOKEN_TYP
        except jwt.PyJWTError:
            return False
