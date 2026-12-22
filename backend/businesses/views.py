"""
Business Views

This module contains all API views for business-related functionality:
1. Business profile management
2. Influencer matching
3. Search history
"""

from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from decimal import Decimal, ROUND_HALF_UP
from django.db import transaction
import logging

from .models import (
    BusinessProfile,
    BusinessSearch,
    CollaborationPayment,
    CollaborationRequest,
    CollaborationIdentityReveal,
)
from .serializers import (
    BusinessProfileSerializer,
    BusinessMatchingRequestSerializer,
    InfluencerMatchSerializer,
    BusinessSearchSerializer,
    BusinessSearchListSerializer,
    CollaborationRequestSerializer,
    CollaborationRequestCreateSerializer,
    CollaborationActionSerializer,
    BrandTransactionSerializer,
)
from .completion_rating import parse_completion_rating
from .rating_stats import collaboration_serializer_context, influencer_rating_stats
from .services import MatchingService
from core.services import MLClient
from core.api_reponse import api_success, api_error
from influencers.models import InfluencerProfile
from influencers.serializers import InfluencerProfileListSerializer, InfluencerProfileSerializer
from accounts.models import CreditTransaction

logger = logging.getLogger(__name__)
PLATFORM_FEE_RATE = Decimal('0.10')
IDENTITY_REVEAL_COST = 1
INFLUENCER_SEARCH_COST = 1


class BusinessProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing business profiles

    Endpoints:
    - GET /api/businesses/profiles/ - List all business profiles
    - POST /api/businesses/profiles/ - Create business profile
    - GET /api/businesses/profiles/{id}/ - Get specific profile
    - PUT /api/businesses/profiles/{id}/ - Update profile
    - DELETE /api/businesses/profiles/{id}/ - Delete profile
    """
    queryset = BusinessProfile.objects.all()
    serializer_class = BusinessProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Filter to only show current user's profile"""
        if self.request.user.is_business:
            return BusinessProfile.objects.filter(user=self.request.user)
        return BusinessProfile.objects.none()

    def perform_create(self, serializer):
        """Automatically set user when creating profile"""
        serializer.save(user=self.request.user)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def match_influencers(request):
    """
    Match influencers to business requirements using ML service.

    POST /api/businesses/match/

    Request body:
        {
            "business_description": "We sell organic skincare products...",
            "budget_min": 1000,
            "budget_max": 5000,
            "top_k": 10,  # optional, default 10
            "audience_countries": ["Pakistan"],  # optional
            "audience_cities": ["Karachi", "Lahore"]  # optional
        }

    Returns:
        {
            "matches": [
                {
                    "profile": {...},
                    "match_score": 0.95,
                    "niche_similarity": 0.92,
                    "budget_fit": 0.98,
                    "location_match_score": 0.85,
                    "price_info": {...}
                },
                ...
            ],
            "business_requirements": {
                "niche_probabilities": {...},
                "top_niche": "Beauty"
            }
        }
    """
    if not request.user.is_business:
        return api_error(
            message='Only business users can find creators.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    # Validate request
    serializer = BusinessMatchingRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return api_error(
            message='Validation failed',
            data=serializer.errors,
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    data = serializer.validated_data

    # Step 1: Get business requirements from ML service
    ml_client = MLClient()
    business_prediction = ml_client.predict_business_requirements(
        business_description=data['business_description'],
        budget_min=data['budget_min'],
        budget_max=data['budget_max']
    )

    if not business_prediction:
        return api_error(
            message='ML service unavailable. Please try again later.',
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    # Step 2: Get influencers with ML predictions
    influencers = InfluencerProfile.objects.filter(
        niche_probabilities__isnull=False,
        popularity_probabilities__isnull=False,
        data_processing_status='COMPLETED'
    )

    if not influencers.exists():
        return api_error(
            message='No influencers with ML predictions found. Please wait for data processing.',
            status_code=status.HTTP_404_NOT_FOUND,
        )

    audience_countries = data.get('audience_countries') or []
    audience_cities = data.get('audience_cities') or []

    # Step 3: Use MatchingService to find best matches
    matches = MatchingService.find_best_matches(
        business_description=data['business_description'],
        budget_min=data['budget_min'],
        budget_max=data['budget_max'],
        top_n=data.get('top_k', 10),
        business_prediction=business_prediction,
        audience_countries=audience_countries,
        audience_cities=audience_cities,
    )

    # Step 4: Serialize results (tier labels removed for user clarity)
    influencer_rating_map = influencer_rating_stats([inf.id for inf, _ in matches])
    match_results = []
    for influencer, similarity in matches:
        profile_data = InfluencerProfileListSerializer(influencer).data
        identity_revealed = False
        rt = influencer_rating_map.get(influencer.id)
        match_results.append({
            'profile': profile_data,
            'identity_revealed': identity_revealed,
            'match_score': similarity['total_score'],
            'niche_similarity': similarity['niche_score'],
            'budget_fit': similarity['budget_match_score'],
            'location_match_score': similarity['location_match_score'],
            'price_info': similarity['price_info'],
            'creator_rating_average': rt['average'] if rt else None,
            'creator_rating_count': rt['count'] if rt else 0,
        })

    # Step 5: charge credits for creator search
    with transaction.atomic():
        user = type(request.user).objects.select_for_update().get(pk=request.user.pk)
        if user.credit_balance < INFLUENCER_SEARCH_COST:
            return api_error(
                message='Not enough credits to run creator search. Please buy credits first.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        user.credit_balance -= INFLUENCER_SEARCH_COST
        user.save(update_fields=['credit_balance'])
        CreditTransaction.objects.create(
            user=user,
            kind=CreditTransaction.Kind.SEARCH,
            credits=-INFLUENCER_SEARCH_COST,
            balance_after=user.credit_balance,
            note='Find creators search charge',
        )

    # Step 6: Save search to database (internal tracking only)
    search = BusinessSearch.objects.create(
        business_user=request.user,
        business_description=data['business_description'],
        budget_min=data['budget_min'],
        budget_max=data['budget_max'],
        top_k=data.get('top_k', 10),
        audience_countries=audience_countries,
        audience_cities=audience_cities,
        predicted_niche_probabilities=business_prediction['niche_probabilities'],
        predicted_popularity_probabilities=business_prediction['popularity_probabilities'],  # Internal use only
        matched_influencers=[
            {
                'influencer_id': influencer.id,
                'match_score': similarity['total_score'],
                'niche_similarity': similarity['niche_score'],
                'budget_fit': similarity['budget_match_score'],
                'location_match_score': similarity['location_match_score'],
            }
            for influencer, similarity in matches
        ]
    )

    # Step 7: Return response (tier/popularity labels removed for user clarity)
    return api_success(
        data={
            'matches': match_results,
            'business_requirements': {
                'niche_probabilities': business_prediction['niche_probabilities'],
                'top_niche': business_prediction.get('processed_data', {}).get('top_niche'),
            },
            'search_id': search.id,
        },
        message='Influencer matches fetched successfully',
        status_code=status.HTTP_200_OK,
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def business_reveal_influencer_identity(request, influencer_id):
    if not request.user.is_business:
        return api_error(
            message='Only business users can reveal influencer identity.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    influencer = InfluencerProfile.objects.filter(pk=influencer_id).first()
    if not influencer:
        return api_error(
            message='Influencer profile not found.',
            status_code=status.HTTP_404_NOT_FOUND,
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
            note=f'Reveal influencer identity #{influencer.id}',
        )
    profile_data = InfluencerProfileSerializer(influencer).data
    profile_data['display_name'] = (
        f"@{influencer.instagram_handle}" if influencer.instagram_handle else f"Creator #{influencer.id}"
    )

    return api_success(
        data={
            'influencer_id': influencer.id,
            'credit_balance': user.credit_balance,
            'already_revealed': False,
            'profile': profile_data,
        },
        message='Influencer identity revealed successfully.',
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_history(request):
    """
    Get search history for the current business user.

    GET /api/businesses/search-history/

    Returns list of previous searches with match results.
    """
    searches = BusinessSearch.objects.filter(
        business_user=request.user
    ).order_by('-created_at')

    serializer = BusinessSearchListSerializer(searches, many=True)
    return api_success(
        data=serializer.data,
        message='Search history fetched successfully',
        status_code=status.HTTP_200_OK,
    )


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def business_collaborations(request):
    """
    GET  — list collaboration requests sent by this business.
    POST — send a new collaboration request.
    """
    if not request.user.is_business:
        return api_error(
            message='Only business users can access this.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    business_profile = getattr(request.user, 'business_profile', None)

    if request.method == 'GET':
        if not business_profile:
            return api_success(
                data=[],
                message='No collaboration requests found',
            )
        collabs = (
            CollaborationRequest.objects.filter(business=business_profile)
            .select_related('payment', 'influencer', 'influencer__user')
        )
        serializer = CollaborationRequestSerializer(
            collabs,
            many=True,
            context=collaboration_serializer_context(request, collabs),
        )
        return api_success(
            data=serializer.data,
            message='Collaboration requests fetched successfully',
        )

    # POST — create collaboration request
    if not business_profile:
        return api_error(
            message='Create a business profile first.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    serializer = CollaborationRequestCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return api_error(
            message='Validation failed',
            data=serializer.errors,
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    influencer = serializer.validated_data['influencer']

    existing = CollaborationRequest.objects.filter(
        business=business_profile,
        influencer=influencer,
        status=CollaborationRequest.Status.PENDING,
    ).exists()
    if existing:
        return api_error(
            message='You already have a pending request with this creator.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    collab = CollaborationRequest.objects.create(
        business=business_profile,
        **serializer.validated_data,
    )
    return api_success(
        data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
        message='Collaboration request created successfully',
        status_code=status.HTTP_201_CREATED,
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def business_purchase_credits(request):
    if not request.user.is_business:
        return api_error(
            message='Only business users can purchase credits.',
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
        note='Business credit purchase',
    )
    return api_success(
        data={'credit_balance': request.user.credit_balance},
        message=f'Purchased {credits} credits successfully.',
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def business_reveal_collaboration_identity(request, pk):
    if not request.user.is_business:
        return api_error(
            message='Only business users can reveal identity.',
            status_code=status.HTTP_403_FORBIDDEN,
        )
    business_profile = getattr(request.user, 'business_profile', None)
    if not business_profile:
        return api_error(
            message='Create a business profile first.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    collab = CollaborationRequest.objects.filter(pk=pk, business=business_profile).first()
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
            note='Reveal influencer identity',
        )
        CollaborationIdentityReveal.objects.create(
            collaboration=collab,
            viewer=user,
            credits_spent=IDENTITY_REVEAL_COST,
        )

    collab_refresh = CollaborationRequest.objects.select_related('payment', 'influencer', 'influencer__user').get(pk=collab.pk)
    return api_success(
        data=CollaborationRequestSerializer(collab_refresh, context=collaboration_serializer_context(request, collab_refresh)).data,
        message='Identity revealed using credits.',
    )


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def business_respond_to_collaboration(request, pk):
    """Accept, decline, or counter-offer when it is the business's turn."""
    if not request.user.is_business:
        return api_error(
            message='Only business users can use this action.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    business_profile = getattr(request.user, 'business_profile', None)
    if not business_profile:
        return api_error(
            message='Create a business profile first.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    collab = CollaborationRequest.objects.filter(
        pk=pk,
        business=business_profile,
    ).first()

    if not collab:
        return api_error(
            message='Collaboration request not found.',
            status_code=status.HTTP_404_NOT_FOUND,
        )

    if collab.status != CollaborationRequest.Status.PENDING:
        return api_error(
            message='This request is no longer pending.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if collab.negotiation_pending_with != CollaborationRequest.NegotiationPendingWith.BUSINESS:
        return api_error(
            message='It is not your turn to respond to this negotiation.',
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
        if collab.business_offer_count >= CollaborationRequest.MAX_BUSINESS_OFFERS:
            return api_error(
                message='You have already used your price offers. You can only accept or decline.',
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
        collab.business_offer_count += 1
        collab.negotiation_pending_with = CollaborationRequest.NegotiationPendingWith.INFLUENCER

    collab.response_message = note
    collab.save()

    return api_success(
        data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
        message='Response recorded successfully',
        status_code=status.HTTP_200_OK,
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def business_cancel_collaboration(request, pk):
    """Withdraw a collaboration before any demo payment is recorded."""
    if not request.user.is_business:
        return api_error(
            message='Only business users can cancel a collaboration request.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    business_profile = getattr(request.user, 'business_profile', None)
    if not business_profile:
        return api_error(
            message='Create a business profile first.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    collab = CollaborationRequest.objects.filter(
        pk=pk,
        business=business_profile,
    ).first()
    if not collab:
        return api_error(
            message='Collaboration request not found.',
            status_code=status.HTTP_404_NOT_FOUND,
        )

    if collab.status not in (
        CollaborationRequest.Status.PENDING,
        CollaborationRequest.Status.ACCEPTED,
    ):
        return api_error(
            message='Only pending or accepted (unpaid) collaborations can be cancelled.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if CollaborationPayment.objects.filter(collaboration=collab).exists():
        return api_error(
            message='Cannot cancel after a payment has been recorded for this collaboration.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    note = (request.data.get('response_message') or '').strip()
    collab.status = CollaborationRequest.Status.CANCELLED
    if note:
        collab.response_message = note
    collab.save(update_fields=['status', 'response_message', 'updated_at'])

    collab_refresh = CollaborationRequest.objects.select_related(
        'payment', 'influencer', 'influencer__user'
    ).get(pk=collab.pk)
    return api_success(
        data=CollaborationRequestSerializer(
            collab_refresh, context=collaboration_serializer_context(request, collab_refresh)
        ).data,
        message='Collaboration cancelled.',
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def business_pay_collaboration_demo(request, pk):
    """
    Record a demo payment for the agreed price on an accepted collaboration.
    One payment per collaboration; locks in amount from budget_offer at completion time.
    """
    if not request.user.is_business:
        return api_error(
            message='Only business users can complete payments.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    business_profile = getattr(request.user, 'business_profile', None)
    if not business_profile:
        return api_error(
            message='Create a business profile first.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    collab = CollaborationRequest.objects.filter(
        pk=pk,
        business=business_profile,
    ).first()

    if not collab:
        return api_error(
            message='Collaboration request not found.',
            status_code=status.HTTP_404_NOT_FOUND,
        )

    if collab.status != CollaborationRequest.Status.ACCEPTED:
        return api_error(
            message='Payment is only available for accepted collaborations.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if collab.budget_offer is None:
        return api_error(
            message='No agreed amount is set for this collaboration.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if CollaborationPayment.objects.filter(collaboration=collab).exists():
        return api_error(
            message='This collaboration has already been paid.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    amount = Decimal(collab.budget_offer)
    fee = (amount * PLATFORM_FEE_RATE).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
    payout = (amount - fee).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    CollaborationPayment.objects.create(
        collaboration=collab,
        business=business_profile,
        amount=amount,
        currency='USD',
        provider='demo',
        status=CollaborationPayment.Status.HELD,
        platform_fee_rate=PLATFORM_FEE_RATE,
        platform_fee_amount=fee,
        influencer_payout_amount=payout,
    )

    collab_refetched = (
        CollaborationRequest.objects.select_related('payment', 'influencer', 'influencer__user')
        .get(pk=collab.pk)
    )

    return api_success(
        data=CollaborationRequestSerializer(collab_refetched, context=collaboration_serializer_context(request, collab_refetched)).data,
        message='Demo payment completed. Amount locked for this collaboration.',
        status_code=status.HTTP_201_CREATED,
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def business_mark_collaboration_complete(request, pk):
    if not request.user.is_business:
        return api_error(
            message='Only business users can mark completion.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    business_profile = getattr(request.user, 'business_profile', None)
    if not business_profile:
        return api_error(
            message='Create a business profile first.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    collab = CollaborationRequest.objects.filter(
        pk=pk,
        business=business_profile,
    ).select_related('payment', 'influencer', 'influencer__user').first()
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

    if collab.business_marked_complete:
        return api_success(
            data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
            message='Business had already marked this collaboration complete.',
        )

    rating, rating_error = parse_completion_rating(request.data)
    if rating_error:
        return rating_error

    collab.business_marked_complete = True
    collab.rating_by_business = rating
    if collab.influencer_marked_complete and collab.completed_at is None:
        collab.completed_at = timezone.now()
    collab.save(
        update_fields=[
            'business_marked_complete',
            'rating_by_business',
            'completed_at',
            'updated_at',
        ]
    )

    return api_success(
        data=CollaborationRequestSerializer(collab, context=collaboration_serializer_context(request, collab)).data,
        message='Business completion marked.',
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def brand_payment_history(request):
    """Demo transaction history for the signed-in brand (business)."""
    if not request.user.is_business:
        return api_error(
            message='Only business users can access payment history.',
            status_code=status.HTTP_403_FORBIDDEN,
        )

    business_profile = getattr(request.user, 'business_profile', None)
    if not business_profile:
        return api_success(data=[], message='No payments yet')

    rows = (
        CollaborationPayment.objects.filter(business=business_profile)
        .select_related('collaboration', 'collaboration__influencer')
        .order_by('-created_at')
    )
    serializer = BrandTransactionSerializer(rows, many=True)
    return api_success(
        data=serializer.data,
        message='Payment history fetched successfully',
    )
