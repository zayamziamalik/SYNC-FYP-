from rest_framework.response import Response

def api_success(data=None, message="success", status_code=200):
    return Response({
        "success": True,
        "message": message,
        "data": data,
        "error": None
    }, status=status_code)


def api_error(message="error", status_code=400, data=None):
    return Response({
        "success": False,
        "message": message,
        "data": data or {},
        "error": message
    }, status=status_code)