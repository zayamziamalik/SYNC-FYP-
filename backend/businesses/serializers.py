"""
Business Serializers

This module contains all serializers for business-related models and API requests/responses.
"""

from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers
from .models import (
    BusinessProfile,
    BusinessSearch,
    CollaborationPayment,
    CollaborationRequest,
    CollaborationIdentityReveal,
)
from influencers.models import InfluencerProfile
from influencers.serializers import InfluencerProfileListSerializer, InfluencerProfileSerializer

from .rating_stats import business_rating_stats, influencer_rating_stats


class BusinessProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for BusinessProfile model
    """
    user_name = serializers.SerializerMethodField()
    user_email = serializers.EmailField(source='user.email', read_only=True)
    
    class Meta:
        model = BusinessProfile
        fields = [
            'id',
            'user',
            'user_name',
            'user_email',
            'company_name',
            'company_website',
            'industry',
            'company_description',
            'contact_email',
            'contact_phone',
            'country',
            'city',
            'typical_budget_min',
            'typical_budget_max',
            # AI predictions & explainability (tier/popularity labels removed for user clarity)
            'ai_predicted_niche',
            'niche_probabilities',
            'niche_recommendation_explanation',
            'created_at',
            'updated_at'
        ]
        read_only_fields = [
            'id',
            'user',
            'ai_predicted_niche',
            'niche_probabilities',
            'niche_recommendation_explanation',
            'created_at',
            'updated_at'
        ]
    
    def get_user_name(self, obj):
        """Get user's full name or username"""
        return obj.user.get_full_name() or obj.user.username


class BusinessMatchingRequestSerializer(serializers.Serializer):
    """
    Serializer for business matching request
    """
    business_description = serializers.CharField(
        required=True,
        help_text="Description of the business and campaign goals"
    )
    budget_min = serializers.FloatField(
        required=True,
        min_value=0,
        help_text="Minimum budget for influencer collaboration"
    )
    budget_max = serializers.FloatField(
        required=True,
        min_value=0,
        help_text="Maximum budget for influencer collaboration"
    )
    top_k = serializers.IntegerField(
        required=False,
        default=10,
        min_value=1,
        max_value=50,
        help_text="Number of top matches to return"
    )
    audience_countries = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False,
        default=list,
        help_text="Target audience countries to match against influencer audience breakdown",
    )
    audience_cities = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False,
        default=list,
        help_text="Target audience cities to match against influencer audience breakdown",
    )

    def validate(self, data):
        """Validate that budget_max >= budget_min"""
        if data['budget_max'] < data['budget_min']:
            raise serializers.ValidationError(
                "budget_max must be greater than or equal to budget_min"
            )
        for key in ('audience_countries', 'audience_cities'):
            raw = data.get(key) or []
            data[key] = [str(v).strip() for v in raw if str(v).strip()]
        return data


class InfluencerMatchSerializer(serializers.Serializer):
    """
    Serializer for individual influencer match result
    """
    profile = InfluencerProfileListSerializer(read_only=True)
    match_score = serializers.FloatField(
        read_only=True,
        help_text="Overall match score between 0 and 1"
    )
    niche_similarity = serializers.FloatField(
        read_only=True,
        help_text="Niche similarity score"
    )
    budget_fit = serializers.FloatField(
        read_only=True,
        help_text="Budget fit score based on price alignment"
    )
    price_info = serializers.DictField(
        read_only=True,
        help_text="Price position and affordability information",
        required=False
    )
    location_match_score = serializers.FloatField(
        read_only=True,
        required=False,
        help_text="How well the influencer's audience geography matches requested locations (0–1)",
    )


class BusinessSearchSerializer(serializers.ModelSerializer):
    """
    Serializer for BusinessSearch model
    """
    business_user_name = serializers.CharField(source='business_user.username', read_only=True)
    top_match_info = serializers.SerializerMethodField()

    class Meta:
        model = BusinessSearch
        fields = [
            'id',
            'business_user',
            'business_user_name',
            'business_description',
            'budget_min',
            'budget_max',
            'top_k',
            'audience_countries',
            'audience_cities',
            'predicted_niche_probabilities',
            # Note: predicted_popularity_probabilities removed from API response for user clarity
            'matched_influencers',
            'top_match_info',
            'created_at'
        ]
        read_only_fields = ['id', 'business_user', 'created_at']

    def get_top_match_info(self, obj):
        """Get information about the top match"""
        if obj.matched_influencers and len(obj.matched_influencers) > 0:
            return obj.matched_influencers[0]
        return None


class BusinessSearchListSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for listing business searches
    """
    business_user_name = serializers.CharField(source='business_user.username', read_only=True)
    matches_count = serializers.SerializerMethodField()
    
    class Meta:
        model = BusinessSearch
        fields = [
            'id',
            'business_user_name',
            'business_description',
            'budget_min',
            'budget_max',
            'top_k',
            'audience_countries',
            'audience_cities',
            'matches_count',
            'created_at'
        ]
    
    def get_matches_count(self, obj):
        """Get number of matches"""
        return len(obj.matched_influencers) if obj.matched_influencers else 0


class CollaborationPaymentSerializer(serializers.ModelSerializer):
    """Embedded payment summary on a collaboration (business viewer only)."""
    paid_at = serializers.DateTimeField(source='created_at', read_only=True)
    reference = serializers.CharField(source='demo_reference', read_only=True)

    class Meta:
        model = CollaborationPayment
        fields = [
            'id',
            'amount',
            'currency',
            'provider',
            'reference',
            'paid_at',
            'status',
            'platform_fee_rate',
            'platform_fee_amount',
            'influencer_payout_amount',
            'released_at',
        ]


class BrandTransactionSerializer(serializers.ModelSerializer):
    """Brand-facing payment history row."""
    collaboration_id = serializers.IntegerField(source='collaboration.id', read_only=True)
    creator_label = serializers.SerializerMethodField()
    reference = serializers.CharField(source='demo_reference', read_only=True)

    class Meta:
        model = CollaborationPayment
        fields = [
            'id',
            'collaboration_id',
            'amount',
            'currency',
            'provider',
            'reference',
            'creator_label',
            'status',
            'platform_fee_amount',
            'influencer_payout_amount',
            'released_at',
            'created_at',
        ]

    def get_creator_label(self, obj):
        inf = obj.collaboration.influencer
        if inf.instagram_handle:
            return f'@{inf.instagram_handle}'
        return inf.full_name or f'Creator #{inf.id}'


class CollaborationRequestSerializer(serializers.ModelSerializer):
    """Serializer for collaboration requests — full detail view."""
    business_name = serializers.SerializerMethodField()
    business_industry = serializers.SerializerMethodField()
    influencer_display = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    is_paid = serializers.SerializerMethodField()
    identity_revealed_for_viewer = serializers.SerializerMethodField()
    counterpart_average_rating = serializers.SerializerMethodField()
    counterpart_rating_count = serializers.SerializerMethodField()

    class Meta:
        model = CollaborationRequest
        fields = [
            'id',
            'business',
            'business_name',
            'business_industry',
            'influencer',
            'influencer_display',
            'status',
            'message',
            'campaign_description',
            'budget_offer',
            'negotiation_pending_with',
            'business_offer_count',
            'influencer_counter_count',
            'response_message',
            'payment',
            'is_paid',
            'identity_revealed_for_viewer',
            'business_marked_complete',
            'influencer_marked_complete',
            'completed_at',
            'rating_by_business',
            'rating_by_influencer',
            'counterpart_average_rating',
            'counterpart_rating_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id', 'business', 'status',
            'response_message', 'created_at', 'updated_at',
            'negotiation_pending_with', 'business_offer_count', 'influencer_counter_count',
            'payment', 'is_paid',
            'identity_revealed_for_viewer',
            'business_marked_complete', 'influencer_marked_complete', 'completed_at',
            'rating_by_business', 'rating_by_influencer',
            'counterpart_average_rating', 'counterpart_rating_count',
        ]

    def _counterpart_rating_stats(self, obj):
        if self._viewer_is_business_owner(obj):
            stats_map = self.context.get('influencer_rating_stats')
            if stats_map is None:
                stats_map = influencer_rating_stats([obj.influencer_id])
            return stats_map.get(obj.influencer_id)
        if self._viewer_is_influencer_recipient(obj):
            stats_map = self.context.get('business_rating_stats')
            if stats_map is None:
                stats_map = business_rating_stats([obj.business_id])
            return stats_map.get(obj.business_id)
        return None

    def get_counterpart_average_rating(self, obj):
        stats = self._counterpart_rating_stats(obj)
        if not stats:
            return None
        return stats['average']

    def get_counterpart_rating_count(self, obj):
        stats = self._counterpart_rating_stats(obj)
        if not stats:
            return 0
        return stats['count']

    def _viewer_is_influencer_recipient(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        if not getattr(request.user, 'is_influencer', False):
            return False
        profile = InfluencerProfile.objects.filter(user=request.user).first()
        return profile is not None and profile.pk == obj.influencer_id

    def _viewer_is_business_owner(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        if not getattr(request.user, 'is_business', False):
            return False
        profile = getattr(request.user, 'business_profile', None)
        return profile is not None and profile.pk == obj.business_id

    def _has_payment(self, obj):
        try:
            obj.payment
            return True
        except ObjectDoesNotExist:
            return False

    def _viewer_has_identity_reveal(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return CollaborationIdentityReveal.objects.filter(
            collaboration=obj,
            viewer=request.user,
        ).exists()

    def get_is_paid(self, obj):
        return self._has_payment(obj)

    def get_payment(self, obj):
        if not (self._viewer_is_business_owner(obj) or self._viewer_is_influencer_recipient(obj)):
            return None
        try:
            p = obj.payment
        except ObjectDoesNotExist:
            return None
        return CollaborationPaymentSerializer(p).data

    def get_identity_revealed_for_viewer(self, obj):
        return self._has_payment(obj) or self._viewer_has_identity_reveal(obj)

    def get_business_name(self, obj):
        if (
            self._viewer_is_influencer_recipient(obj)
            and not (self._has_payment(obj) or self._viewer_has_identity_reveal(obj))
        ):
            return 'Anonymous brand'
        return obj.business.company_name

    def get_business_industry(self, obj):
        if (
            self._viewer_is_influencer_recipient(obj)
            and not (self._has_payment(obj) or self._viewer_has_identity_reveal(obj))
        ):
            return ''
        return obj.business.industry or ''

    def get_influencer_display(self, obj):
        """Full creator profile for businesses only after demo payment is locked in."""
        if self._viewer_is_influencer_recipient(obj):
            return InfluencerProfileSerializer(obj.influencer).data
        if self._viewer_is_business_owner(obj):
            if self._has_payment(obj) or self._viewer_has_identity_reveal(obj):
                return InfluencerProfileSerializer(obj.influencer).data
            return InfluencerProfileListSerializer(obj.influencer).data
        return InfluencerProfileListSerializer(obj.influencer).data


class CollaborationRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollaborationRequest
        fields = ['influencer', 'message', 'campaign_description', 'budget_offer']

    def validate_budget_offer(self, value):
        if value is None:
            raise serializers.ValidationError('A price is required for the collaboration request.')
        if value <= 0:
            raise serializers.ValidationError('Price must be greater than zero.')
        return value


class CollaborationActionSerializer(serializers.Serializer):
    """
    accept / reject / counter — use counter_price when action is counter.
    """
    action = serializers.ChoiceField(choices=['accept', 'reject', 'counter'])
    counter_price = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False, allow_null=True
    )
    response_message = serializers.CharField(required=False, allow_blank=True, default='')

    def validate(self, attrs):
        if attrs.get('action') == 'counter':
            price = attrs.get('counter_price')
            if price is None:
                raise serializers.ValidationError(
                    {'counter_price': 'This field is required when action is counter.'}
                )
            if price <= 0:
                raise serializers.ValidationError(
                    {'counter_price': 'Price must be greater than zero.'}
                )
        return attrs

