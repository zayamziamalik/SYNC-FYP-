"""Required 1–5 rating when marking a collaboration complete."""

from rest_framework import status

from core.api_reponse import api_error


def parse_completion_rating(request_data):
    """
    Parse required 1–5 rating from mark-complete POST body.
    Returns (rating_int, None) or (None, error Response).
    """
    raw = request_data.get('rating')
    if raw is None:
        return None, api_error(
            message='Rating is required (1–5) to mark this collaboration complete.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    try:
        r = int(raw)
    except (TypeError, ValueError):
        return None, api_error(
            message='Rating must be a whole number from 1 to 5.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    if r < 1 or r > 5:
        return None, api_error(
            message='Rating must be between 1 and 5.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    return r, None
