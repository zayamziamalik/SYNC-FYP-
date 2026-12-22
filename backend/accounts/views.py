from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate, get_user_model
from core.api_reponse import api_success, api_error
from .serializers import (
    UserRegistrationSerializer,
    UserSerializer,
    ChangePasswordSerializer,
    CreditTransactionSerializer,
)
from .models import CreditTransaction

User = get_user_model()


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """
    Custom login endpoint that returns user data along with tokens.

    POST /api/auth/login/
    Body: {
        "username": "user123",
        "password": "password123"
    }

    Returns: {
        "access": "...",
        "refresh": "...",
        "user": {
            "id": 1,
            "username": "user123",
            "email": "user@example.com",
            "role": "INFLUENCER",
            ...
        }
    }
    """
    username = request.data.get('username')
    password = request.data.get('password')

    if not username or not password:
        return api_error(
            message='Please provide both username and password',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    # Authenticate user
    user = authenticate(username=username, password=password)

    if user is None:
        return api_error(
            message='Invalid credentials',
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    # Generate JWT tokens
    refresh = RefreshToken.for_user(user)

    return api_success(
        data={
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user).data,
        },
        message='Login successful',
        status_code=status.HTTP_200_OK,
    )


class RegisterView(generics.CreateAPIView):
    """
    API endpoint for user registration.
    
    POST /api/auth/register/
    Body: {
        "username": "influencer1",
        "email": "influencer@example.com",
        "first_name": "John",
        "last_name": "Doe",
        "password": "securepassword123",
        "password_confirm": "securepassword123",
        "role": "INFLUENCER"  // or "BUSINESS"
    }
    """
    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = UserRegistrationSerializer
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        
        return api_success(
            data={
                'user': UserSerializer(user).data,
                'tokens': {
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                },
            },
            message='User registered successfully',
            status_code=status.HTTP_201_CREATED,
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_profile(request):
    """
    Get current user's profile.
    
    GET /api/auth/profile/
    """
    serializer = UserSerializer(request.user)
    return api_success(
        data=serializer.data,
        message='User profile fetched successfully',
    )


@api_view(['PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def update_user_profile(request):
    """
    Update current user's profile.
    
    PUT/PATCH /api/auth/profile/
    Body: {
        "first_name": "Updated Name",
        "last_name": "Updated Last Name",
        "email": "newemail@example.com"
    }
    """
    serializer = UserSerializer(request.user, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return api_success(
            data=serializer.data,
            message='User profile updated successfully',
        )
    return api_error(
        message='Validation failed',
        data=serializer.errors,
        status_code=status.HTTP_400_BAD_REQUEST,
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    """
    Change user password.
    
    POST /api/auth/change-password/
    Body: {
        "old_password": "oldpass123",
        "new_password": "newpass123",
        "new_password_confirm": "newpass123"
    }
    """
    serializer = ChangePasswordSerializer(data=request.data)
    if serializer.is_valid():
        # Check old password
        if not request.user.check_password(serializer.validated_data['old_password']):
            return api_error(
                message='Wrong password.',
                data={'old_password': ['Wrong password.']},
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        
        # Set new password
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        
        return api_success(
            message='Password changed successfully',
            status_code=status.HTTP_200_OK,
        )
    
    return api_error(
        message='Validation failed',
        data=serializer.errors,
        status_code=status.HTTP_400_BAD_REQUEST,
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def credit_history(request):
    qs = CreditTransaction.objects.filter(user=request.user).order_by('-created_at')
    serializer = CreditTransactionSerializer(qs, many=True)
    return api_success(
        data={
            'credit_balance': request.user.credit_balance,
            'results': serializer.data,
            'count': qs.count(),
        },
        message='Credit history fetched successfully',
    )
