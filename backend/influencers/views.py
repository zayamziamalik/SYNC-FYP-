from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import redirect
from django.conf import settings
from django.utils import timezone
from django.db import transaction
from urllib.parse import quote
import logging

from .models import InfluencerProfile, MediaPost
from .serializers import (
    InfluencerProfileSerializer,
    InfluencerProfileListSerializer,
    MediaPostSerializer,
)
from .services import OAuthService, ProfileService
from .constants import ErrorMessages, SuccessMessages
from .tasks import process_influencer_data
from core.api_reponse import api_success, api_error
from businesses.models import CollaborationRequest, CollaborationIdentityReveal
from businesses.completion_rating import parse_completion_rating
from businesses.rating_stats import collaboration_serializer_context
from businesses.serializers import CollaborationRequestSerializer, CollaborationActionSerializer
from accounts.models import CreditTransaction

logger = logging.getLogger(__name__)
IDENTITY_REVEAL_COST = 1


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def get_frontend_url() -> str:
    return settings.FRONTEND_URL



def trigger_data_processing(profile_id: int) -> None:
    """
    Trigger background data processing task.

    With CELERY_TASK_ALWAYS_EAGER=True (default in DEBUG), runs inline so metrics
    update without Redis/worker. Otherwise requires broker + celery worker.
    Logs errors but doesn't fail the HTTP response if enqueue fails.
    """
    try:
        process_influencer_data.delay(profile_id)
        logger.info(f"Triggered data fetching task for profile {profile_id}")
    except Exception as e:
        logger.error(
            "Failed to trigger data fetching task for profile %s: %s. "
            "If CELERY_TASK_ALWAYS_EAGER is false, start Redis and run: "
            "celery -A sync_backend worker -l info",
            profile_id,
            e,
            exc_info=True,
        )


# ============================================================================
# PART 2: INSTAGRAM OAUTH FLOW
# ============================================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def instagram_connect_url(request):
    """
    Get the Instagram OAuth URL for the user to connect their account.

    GET /influencers/instagram/connect-url/

    Returns:
        {
            "oauth_url": "https://www.facebook.com/v18.0/dialog/oauth?..."
        }
    """
    # Validate user is an influencer
    is_valid, error = OAuthService.validate_user_is_influencer(request.user)
    if not is_valid:
        return api_error(
            message=error,
            status_code=status.HTTP_403_FORBIDDEN,
        )

    # Generate OAuth URL
    oauth_url = OAuthService.generate_oauth_url(request.user.id)

    return api_success(
        data={'oauth_url': oauth_url},
        message='OAuth URL generated successfully',
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def instagram_callback(request):
    """
    Instagram OAuth callback endpoint.

    GET /influencers/instagram/callback/?code=...&state=...

    This is called by Facebook/Instagram after the user grants permissions.
    Uses OAuthService to handle the complete OAuth flow and profile creation.
    """
    code = request.GET.get('code')
    state = request.GET.get('state')
    error = request.GET.get('error')
    frontend_url = get_frontend_url()

    # Handle OAuth errors from Instagram
    if error:
        logger.error(f"OAuth error from Instagram: {error}")
        return redirect(f"{frontend_url}/influencer/dashboard?instagram=error&error={error}")

    # Validate required parameters
    if not code:
        logger.error("No authorization code provided")
        return redirect(f"{frontend_url}/influencer/dashboard?instagram=error&error=no_code")

    if not state:
        logger.error("No state parameter provided")
        return redirect(f"{frontend_url}/influencer/dashboard?instagram=error&error=no_state")

    # Process OAuth callback using service layer
    success, profile, error_message = OAuthService.process_oauth_callback(code, state)

    if not success:
        error_param = quote(error_message) if error_message else 'unknown_error'
        return redirect(f"{frontend_url}/influencer/dashboard?instagram=error&error={error_param}")

    # OAuth successful - trigger background data fetching
    trigger_data_processing(profile.id)

    # Redirect to frontend success page
    return redirect(f"{frontend_url}/influencer/dashboard?instagram=success&handle={profile.instagram_handle}")





# ============================================================================
# INFLUENCER PROFILE ENDPOINTS
# ============================================================================

class InfluencerProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for InfluencerProfile management.

    - List: GET /influencers/profiles/ (for businesses to search)
    - Retrieve: GET /influencers/profiles/{id}/
    - My Profile: GET /influencers/profiles/me/
    - Refresh Data: POST /influencers/profiles/{id}/refresh-data/
    """
    serializer_class = InfluencerProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """
        Filter queryset based on user role using ProfileService.

        - Businesses can see all verified influencers with filters
        - Influencers can only see their own profile
        """
        if self.request.user.is_business:
            # Get filter parameters
            niche = self.request.query_params.get('niche')
            min_followers = self.request.query_params.get('min_followers')
            min_engagement = self.request.query_params.get('min_engagement')

            # Convert to appropriate types
            min_followers = int(min_followers) if min_followers else None
            min_engagement = float(min_engagement) if min_engagement else None

            # Use service to get filtered profiles
            return ProfileService.get_profiles_for_business(
                niche=niche,
                min_followers=min_followers,
                min_engagement=min_engagement
            )

        elif self.request.user.is_influencer:
            # Influencers can only see their own profile
            return InfluencerProfile.objects.filter(user=self.request.user)

        return InfluencerProfile.objects.none()
    
    def get_serializer_class(self):
        """Use simplified serializer for list view"""
        if self.action == 'list':
            return InfluencerProfileListSerializer
        return InfluencerProfileSerializer
    
    @action(detail=False, methods=['get'])
    def me(self, request):
        """
        Get current user's influencer profile.
        """
        # Validate user is an influencer
        is_valid, error = OAuthService.validate_user_is_influencer(request.user)
        if not is_valid:
            return api_error(
                message=error,
                status_code=status.HTTP_403_FORBIDDEN,
            )

        profile = ProfileService.get_profile_for_user(request.user)
        if not profile:
            return api_error(
                message=ErrorMessages.PROFILE_NOT_FOUND,
                status_code=status.HTTP_404_NOT_FOUND,
            )

        serializer = self.get_serializer(profile)
        return api_success(
            data={
                "profile": serializer.data,
                "created": False,
            },
            message='Profile fetched successfully',
            status_code=status.HTTP_200_OK,
        )

    @action(detail=True, methods=['post'], url_path='refresh-data')
    def refresh_data(self, request, pk=None):
        """
        Manually trigger data refresh for an influencer profile.

        POST /influencers/profiles/{id}/refresh-data/
        """
        profile = self.get_object()

        # Only allow influencer to refresh their own data
        if profile.user != request.user:
            return api_error(
                message=ErrorMessages.REFRESH_OWN_DATA_ONLY,
                status_code=status.HTTP_403_FORBIDDEN,
            )

        # Check if profile can be refreshed
        can_refresh, error = ProfileService.can_refresh_profile(profile)
        if not can_refresh:
            return api_error(
                message=error,
                status_code=status.HTTP_400_BAD_REQUEST,
            )

        # Mark profile for refresh and trigger background task
        ProfileService.mark_profile_for_refresh(profile)
        trigger_data_processing(profile.id)

        return api_success(
            data={'profile': InfluencerProfileSerializer(profile).data},
            message=SuccessMessages.DATA_REFRESH_STARTED,
        )


class MediaPostViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for viewing MediaPost data.

    - List: GET /media-posts/ (filtered by influencer)
    - Retrieve: GET /media-posts/{id}/
    """
    serializer_class = MediaPostSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Filter media posts by influencer using ProfileService"""
        # Filter by influencer profile ID if provided
        profile_id = self.request.query_params.get('profile_id')
        if profile_id:
            return ProfileService.get_media_posts_for_profile(int(profile_id))

        # If user is an influencer, only show their posts
        if self.request.user.is_influencer:
            return ProfileService.get_media_posts_for_user(self.request.user)

        # Businesses can see all posts
        return MediaPost.objects.all()


# ============================================================================
# UTILITY ENDPOINTS
# ============================================================================

@api_view(['GET'])
@permission_classes([AllowAny])
def get_available_niches(request):  # request required by DRF
    """
    Get list of all available niches.

    GET /influencers/niches/
    """
    niches = ProfileService.get_available_niches()
    return api_success(
        data={'niches': niches},
        message='Niches fetched successfully',
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def influencer_collaborations(request):
    """List collaboration requests received by the current influencer."""

    if not request.user.is_influencer:
        return api_error(
            message="Only influencers can access this.",
            data={"results": [], "count": 0},
            status_code=status.HTTP_403_FORBIDDEN,
        )

    profile = InfluencerProfile.objects.filter(user=request.user).first()

    if not profile:
        return api_error(
            message="Connect your Instagram account first.",
            data={"results": [], "count": 0},
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    collabs = (
        CollaborationRequest.objects.filter(influencer=profile)
        .select_related('payment', 'business', 'influencer', 'influencer__user')
    )

    serializer = CollaborationRequestSerializer(
        collabs,
        many=True,
        context=collaboration_serializer_context(request, collabs),
    )

    return api_success(
        data={
            "results": serializer.data,
            "count": collabs.count(),
        },
        message='Collaborations fetched successfully',
        status_code=status.HTTP_200_OK,
    )

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def respond_to_collaboration(request, pk):
    if not request.user.is_influencer:
        return api_error(
            message="Only influencers can respond.",
            status_code=status.HTTP_403_FORBIDDEN,
        )

    collab = CollaborationRequest.objects.filter(
        pk=pk,
        influencer__user=request.user
    ).first()

    if not collab:
        return api_error(
            message="Collaboration request not found.",
            status_code=status.HTTP_404_NOT_FOUND,
        )

    if collab.status != CollaborationRequest.Status.PENDING:
        return api_error(
            message="Already responded.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if collab.negotiation_pending_with != CollaborationRequest.NegotiationPendingWith.INFLUENCER:
        return api_error(
            message="It is not your turn to respond to this negotiation.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    serializer = CollaborationActionSerializer(data=request.data)

    if not serializer.is_valid():
        return api_error(
            message='Validation failed',
            data=serializer.errors,
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    action = serializer.validated_data['action']
    note = serializer.validated_data.get('response_message', '')

    if action == 'accept':
        collab.status = CollaborationRequest.Status.ACCEPTED
    elif action == 'reject':
        collab.status = CollaborationRequest.Status.REJECTED
    else:
        if collab.influencer_counter_count >= CollaborationRequest.MAX_INFLUENCER_COUNTERS:
            return api_error(
                message='You have already used your counter-offers for this request.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        new_counter = serializer.validated_data['counter_price']
        current_offer = collab.budget_offer
        if current_offer is not None and new_counter <= current_offer:
            return api_error(
                message='Counter-offer must be higher than the current offer.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        collab.budget_offer = new_counter
        collab.influencer_counter_count += 1
        collab.negotiation_pending_with = CollaborationRequest.NegotiationPendingWith.BUSINESS

    collab.response_message = note
    collab.save()

    return api_success(
        data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
        message='Collaboration response submitted successfully',
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def influencer_purchase_credits(request):
    if not request.user.is_influencer:
        return api_error(
            message='Only influencers can purchase credits.',
            status_code=status.HTTP_403_FORBIDDEN,
        )
    try:
        credits = int(request.data.get('credits', 0))
    except (TypeError, ValueError):
        credits = 0
    if credits <= 0:
        return api_error(
            message='credits must be a positive integer.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    request.user.credit_balance += credits
    request.user.save(update_fields=['credit_balance'])
    CreditTransaction.objects.create(
        user=request.user,
        kind=CreditTransaction.Kind.PURCHASE,
        credits=credits,
        balance_after=request.user.credit_balance,
        note='Influencer credit purchase',
    )
    return api_success(
        data={'credit_balance': request.user.credit_balance},
        message=f'Purchased {credits} credits successfully.',
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def influencer_reveal_collaboration_identity(request, pk):
    if not request.user.is_influencer:
        return api_error(
            message='Only influencers can reveal identity.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    collab = CollaborationRequest.objects.filter(
        pk=pk,
        influencer__user=request.user
    ).first()
    if not collab:
        return api_error(
            message='Collaboration request not found.',
            status_code=status.HTTP_404_NOT_FOUND,
        )
    if collab.status == CollaborationRequest.Status.CANCELLED:
        return api_error(
            message='This collaboration was cancelled.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    if CollaborationIdentityReveal.objects.filter(collaboration=collab, viewer=request.user).exists():
        return api_success(
            data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
            message='Identity already revealed for this collaboration.',
        )

    with transaction.atomic():
        user = type(request.user).objects.select_for_update().get(pk=request.user.pk)
        if user.credit_balance < IDENTITY_REVEAL_COST:
            return api_error(
                message='Not enough credits. Please purchase credits first.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        user.credit_balance -= IDENTITY_REVEAL_COST
        user.save(update_fields=['credit_balance'])
        CreditTransaction.objects.create(
            user=user,
            kind=CreditTransaction.Kind.REVEAL,
            credits=-IDENTITY_REVEAL_COST,
            balance_after=user.credit_balance,
            collaboration_id=collab.id,
            note='Reveal business identity',
        )
        CollaborationIdentityReveal.objects.create(
            collaboration=collab,
            viewer=user,
            credits_spent=IDENTITY_REVEAL_COST,
        )

    collab_refresh = CollaborationRequest.objects.select_related('payment', 'business', 'influencer', 'influencer__user').get(pk=collab.pk)
    return api_success(
        data=CollaborationRequestSerializer(collab_refresh, context=collaboration_serializer_context(request, collab_refresh)).data,
        message='Identity revealed using credits.',
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def influencer_mark_collaboration_complete(request, pk):
    if not request.user.is_influencer:
        return api_error(
            message='Only influencers can mark completion.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    collab = CollaborationRequest.objects.filter(
        pk=pk,
        influencer__user=request.user
    ).select_related('payment', 'business', 'influencer', 'influencer__user').first()
    if not collab:
        return api_error(
            message='Collaboration request not found.',
            status_code=status.HTTP_404_NOT_FOUND,
        )
    if collab.status != CollaborationRequest.Status.ACCEPTED:
        return api_error(
            message='Only accepted collaborations can be marked complete.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    if not hasattr(collab, 'payment'):
        return api_error(
            message='Payment must be held before completion can be marked.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if collab.influencer_marked_complete:
        return api_success(
            data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
            message='Influencer had already marked this collaboration complete.',
        )

    rating, rating_error = parse_completion_rating(request.data)
    if rating_error:
        return rating_error

    collab.influencer_marked_complete = True
    collab.rating_by_influencer = rating
    if collab.business_marked_complete and collab.completed_at is None:
        collab.completed_at = timezone.now()
    collab.save(
        update_fields=[
            'influencer_marked_complete',
            'rating_by_influencer',
            'completed_at',
            'updated_at',
        ]
    )

    return api_success(
        data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
        message='Influencer completion marked.',
    )