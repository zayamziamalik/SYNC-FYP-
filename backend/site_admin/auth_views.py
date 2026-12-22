from django.conf import settings
from django.utils.crypto import constant_time_compare
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import AllowAny

from core.api_reponse import api_error, api_success

from .tokens import issue_site_admin_access_token


@api_view(['POST'])
@authentication_classes([])  # do not run SimpleJWT on Bearer (site admin uses its own JWT)
@permission_classes([AllowAny])
def site_admin_login(request):
    """
    Login for the site admin dashboard using env credentials only (no Django user).
    """
    raw_u = request.data.get('username') or ''
    raw_p = request.data.get('password') or ''
    # Strip whitespace / CR from Windows .env or pasted form values
    username = raw_u.strip().replace('\r', '')
    password = str(raw_p).replace('\r', '').strip()

    expected_user = (settings.SITE_ADMIN_USERNAME or '').strip().replace('\r', '')
    expected_pass = (settings.SITE_ADMIN_PASSWORD or '').strip().replace('\r', '')

    if not expected_user or not expected_pass:
        return api_error(
            message=(
                'Site admin login is not configured. Set SITE_ADMIN_USERNAME and '
                'SITE_ADMIN_PASSWORD in .env at the project root (sync_development/.env) '
                'and restart the Django server.'
            ),
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    ok_user = constant_time_compare(
        username.encode('utf-8'),
        expected_user.encode('utf-8'),
    )
    ok_pass = constant_time_compare(
        password.encode('utf-8'),
        expected_pass.encode('utf-8'),
    )

    if not (ok_user and ok_pass):
        return api_error(
            message='Invalid admin credentials.',
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    token = issue_site_admin_access_token()
    return api_success(
        data={
            'access': token,
            'token_type': 'Bearer',
            'expires_in_hours': 24,
        },
        message='Signed in to site admin.',
        status_code=status.HTTP_200_OK,
    )
