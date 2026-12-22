from django.contrib.auth import get_user_model
from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers

from businesses.models import CollaborationPayment, CollaborationRequest

User = get_user_model()


class AdminUserListSerializer(serializers.ModelSerializer):
    influencer_profile_id = serializers.SerializerMethodField()
    business_profile_id = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'is_staff',
            'is_superuser',
            'date_joined',
            'last_login',
            'influencer_profile_id',
            'business_profile_id',
        ]

    def get_influencer_profile_id(self, obj):
        return self.context.get('inf_map', {}).get(obj.id)

    def get_business_profile_id(self, obj):
        return self.context.get('biz_map', {}).get(obj.id)


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'is_staff',
            'is_superuser',
        ]

    def validate_role(self, value):
        if value not in (User.Role.INFLUENCER, User.Role.BUSINESS):
            raise serializers.ValidationError('Role must be INFLUENCER or BUSINESS.')
        return value


class AdminPaymentSerializer(serializers.ModelSerializer):
    collaboration_id = serializers.IntegerField(source='collaboration.id', read_only=True)
    business_company = serializers.CharField(source='business.company_name', read_only=True)
    influencer_handle = serializers.CharField(source='collaboration.influencer.instagram_handle', read_only=True)
    business_marked_complete = serializers.BooleanField(
        source='collaboration.business_marked_complete',
        read_only=True,
    )
    influencer_marked_complete = serializers.BooleanField(
        source='collaboration.influencer_marked_complete',
        read_only=True,
    )
    can_release = serializers.SerializerMethodField()

    class Meta:
        model = CollaborationPayment
        fields = [
            'id',
            'collaboration_id',
            'business_company',
            'influencer_handle',
            'amount',
            'currency',
            'provider',
            'demo_reference',
            'status',
            'platform_fee_rate',
            'platform_fee_amount',
            'influencer_payout_amount',
            'released_at',
            'business_marked_complete',
            'influencer_marked_complete',
            'can_release',
            'created_at',
        ]

    def get_can_release(self, obj):
        return (
            obj.status == CollaborationPayment.Status.HELD
            and obj.collaboration.business_marked_complete
            and obj.collaboration.influencer_marked_complete
        )


class AdminCollaborationSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(source='business.company_name', read_only=True)
    influencer_handle = serializers.CharField(source='influencer.instagram_handle', read_only=True)
    is_paid = serializers.SerializerMethodField()

    class Meta:
        model = CollaborationRequest
        fields = [
            'id',
            'business_name',
            'influencer_handle',
            'status',
            'budget_offer',
            'negotiation_pending_with',
            'is_paid',
            'created_at',
            'updated_at',
        ]

    def get_is_paid(self, obj):
        try:
            obj.payment
            return True
        except ObjectDoesNotExist:
            return False
