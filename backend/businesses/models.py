"""
Business Models

This module contains all business-related models:
1. BusinessProfile - Extended profile for business users
2. BusinessSearch - Search history and matched influencers
3. Campaign - Marketing campaigns (future)
"""

import uuid
from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class BusinessProfile(models.Model):
    """
    Extended profile for business users

    Stores additional information about businesses beyond the base User model.
    """

    # Link to User
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='business_profile',
        help_text="Link to the business user account"
    )

    # Company Information
    company_name = models.CharField(
        max_length=255,
        help_text="Official company/brand name"
    )

    company_website = models.URLField(
        blank=True,
        null=True,
        help_text="Company website URL"
    )

    industry = models.CharField(
        max_length=100,
        blank=True,
        help_text="Industry/sector (e.g., Fashion, Tech, Food)"
    )

    company_description = models.TextField(
        blank=True,
        help_text="Brief description of the company and products/services"
    )

    # Contact Information
    contact_email = models.EmailField(
        blank=True,
        help_text="Business contact email"
    )

    contact_phone = models.CharField(
        max_length=20,
        blank=True,
        help_text="Business contact phone"
    )

    # Location
    country = models.CharField(
        max_length=100,
        blank=True,
        help_text="Country of operation"
    )

    city = models.CharField(
        max_length=100,
        blank=True,
        help_text="City of operation"
    )

    # Budget Information
    typical_budget_min = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Typical minimum budget for influencer collaborations"
    )

    typical_budget_max = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Typical maximum budget for influencer collaborations"
    )

    # ========================================================================
    # AI PREDICTIONS & EXPLAINABILITY
    # ========================================================================

    ai_predicted_niche = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        db_index=True,
        help_text="AI-predicted niche requirement based on business description"
    )

    ai_predicted_popularity = models.CharField(
        max_length=20,
        blank=True,
        null=True,
        db_index=True,
        help_text="AI-predicted influencer tier requirement based on budget"
    )

    niche_probabilities = models.JSONField(
        default=dict,
        blank=True,
        help_text="Probability distribution for niche requirements"
    )

    popularity_probabilities = models.JSONField(
        default=dict,
        blank=True,
        help_text="Probability distribution for popularity tier requirements"
    )

    niche_recommendation_explanation = models.TextField(
        blank=True,
        null=True,
        help_text="AI-generated explanation for niche recommendations"
    )

    tier_recommendation_explanation = models.TextField(
        blank=True,
        null=True,
        help_text="AI-generated explanation for tier recommendations"
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Business Profile'
        verbose_name_plural = 'Business Profiles'

    def __str__(self):
        return f"{self.company_name} ({self.user.username})"


class BusinessSearch(models.Model):
    """
    Business Search Model - Stores business search queries and matched influencers.

    When a business searches for influencers, we:
    1. Use LLaMA to predict what niche/popularity they need
    2. Calculate similarity with all influencers
    3. Return ranked matches
    4. Store the search for analytics
    """

    # Business User
    business_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='business_searches',
        help_text="Business user who performed the search"
    )

    # Search Input
    business_description = models.TextField(
        help_text="Free text describing business needs, target audience, campaign goals"
    )

    budget_min = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Minimum budget for influencer collaboration"
    )

    budget_max = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Maximum budget for influencer collaboration"
    )

    top_k = models.IntegerField(
        default=10,
        help_text="Number of top matches requested"
    )

    # Target audience geography (from Find Creators form; not company HQ)
    audience_countries = models.JSONField(
        default=list,
        blank=True,
        help_text="Countries the business wants the creator's audience to reach (e.g. ['Pakistan'])",
    )
    audience_cities = models.JSONField(
        default=list,
        blank=True,
        help_text="Cities the business wants the creator's audience to reach",
    )

    # ML Predictions (From LLaMA Zero-Shot)
    predicted_niche_probabilities = models.JSONField(
        default=dict,
        help_text="Predicted niche probabilities from business description"
    )

    predicted_popularity_probabilities = models.JSONField(
        default=dict,
        help_text="Predicted popularity tier from budget range"
    )

    # Search Results
    matched_influencers = models.JSONField(
        default=list,
        help_text="List of matched influencer IDs with similarity scores"
        # Format: [{"influencer_id": 1, "score": 0.95, "niche_score": 0.9, "popularity_score": 0.85}, ...]
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Business Search'
        verbose_name_plural = 'Business Searches'
        ordering = ['-created_at']

    def __str__(self):
        return f"Search by {self.business_user.username} on {self.created_at.strftime('%Y-%m-%d')}"

    @property
    def top_match(self):
        """Get the top matched influencer"""
        if self.matched_influencers:
            return self.matched_influencers[0]
        return None


class CollaborationRequest(models.Model):
    """
    Tracks collaboration requests from businesses to influencers.
    Price negotiation: each side may propose a price at most twice (business initial + one
    counter; influencer up to two counters). After the influencer's second counter, the
    business may only accept or decline.
    """

    MAX_BUSINESS_OFFERS = 2
    MAX_INFLUENCER_COUNTERS = 2

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        ACCEPTED = 'ACCEPTED', 'Accepted'
        REJECTED = 'REJECTED', 'Rejected'
        CANCELLED = 'CANCELLED', 'Cancelled'

    class NegotiationPendingWith(models.TextChoices):
        BUSINESS = 'BUSINESS', 'Business'
        INFLUENCER = 'INFLUENCER', 'Influencer'

    business = models.ForeignKey(
        BusinessProfile,
        on_delete=models.CASCADE,
        related_name='collaboration_requests',
        help_text="Business that initiated the collaboration"
    )
    influencer = models.ForeignKey(
        'influencers.InfluencerProfile',
        on_delete=models.CASCADE,
        related_name='collaboration_requests',
        help_text="Influencer receiving the collaboration request"
    )
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    message = models.TextField(
        blank=True,
        help_text="Message from business describing the collaboration opportunity"
    )
    campaign_description = models.TextField(
        blank=True,
        help_text="Description of the campaign or project"
    )
    budget_offer = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Current offer amount on the table (updated during negotiation)"
    )
    negotiation_pending_with = models.CharField(
        max_length=12,
        choices=NegotiationPendingWith.choices,
        default=NegotiationPendingWith.INFLUENCER,
        db_index=True,
        help_text="Who must take the next action while status is pending",
    )
    business_offer_count = models.PositiveSmallIntegerField(
        default=1,
        help_text="How many times the business has set a price (initial request counts as 1)",
    )
    influencer_counter_count = models.PositiveSmallIntegerField(
        default=0,
        help_text="How many counter-prices the influencer has proposed",
    )
    response_message = models.TextField(
        blank=True,
        help_text="Latest response note from the party who last acted (accept/decline/counter)"
    )
    business_marked_complete = models.BooleanField(
        default=False,
        help_text='Brand marked collaboration work as completed',
    )
    influencer_marked_complete = models.BooleanField(
        default=False,
        help_text='Creator marked collaboration work as completed',
    )
    completed_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Set when both business and influencer have marked completion',
    )
    rating_by_business = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text='1–5 rating the brand gives the creator when marking complete',
    )
    rating_by_influencer = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text='1–5 rating the creator gives the brand when marking complete',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Collaboration Request'
        verbose_name_plural = 'Collaboration Requests'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.business.company_name} → Creator #{self.influencer.id} ({self.status})"


class CollaborationPayment(models.Model):
    """
    Records a completed payment for an accepted collaboration (demo provider for now).
    One payment per collaboration — locks in the agreed amount from budget_offer.
    """

    class Status(models.TextChoices):
        HELD = 'HELD', 'Held by platform'
        RELEASED = 'RELEASED', 'Released to influencer'

    collaboration = models.OneToOneField(
        CollaborationRequest,
        on_delete=models.CASCADE,
        related_name='payment',
        help_text='Accepted collaboration this payment is for',
    )
    business = models.ForeignKey(
        BusinessProfile,
        on_delete=models.CASCADE,
        related_name='collaboration_payments',
        help_text='Brand that paid (denormalized for transaction history queries)',
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text='Agreed price locked at payment time',
    )
    currency = models.CharField(max_length=3, default='USD')
    provider = models.CharField(
        max_length=32,
        default='demo',
        help_text='Payment rail identifier (e.g. demo, stripe)',
    )
    demo_reference = models.CharField(
        max_length=64,
        unique=True,
        db_index=True,
        help_text='Unique reference shown in demo transaction history',
    )
    status = models.CharField(
        max_length=12,
        choices=Status.choices,
        default=Status.HELD,
        db_index=True,
        help_text='Escrow state: held until admin releases payout',
    )
    platform_fee_rate = models.DecimalField(
        max_digits=5,
        decimal_places=4,
        default=Decimal('0.1000'),
        help_text='Fee rate charged by platform (e.g. 0.10 = 10%)',
    )
    platform_fee_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Fee retained by platform at release',
    )
    influencer_payout_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        help_text='Net amount released to influencer',
    )
    released_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Timestamp when admin released payout',
    )
    released_by_admin = models.CharField(
        max_length=64,
        blank=True,
        help_text='Admin actor label for payout release audit trail',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Collaboration payment'
        verbose_name_plural = 'Collaboration payments'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.demo_reference:
            self.demo_reference = f"DEMO-{uuid.uuid4().hex[:12].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.demo_reference} ${self.amount} ({self.provider})"


class CollaborationIdentityReveal(models.Model):
    """
    Records that a specific user spent credits to reveal counterpart identity
    for a given collaboration.
    """

    collaboration = models.ForeignKey(
        CollaborationRequest,
        on_delete=models.CASCADE,
        related_name='identity_reveals',
    )
    viewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='collaboration_identity_reveals',
    )
    credits_spent = models.PositiveSmallIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('collaboration', 'viewer')
        ordering = ['-created_at']


class BusinessInfluencerIdentityReveal(models.Model):
    """
    Business can reveal influencer identity before sending collaboration request.
    """

    business_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='business_influencer_identity_reveals',
    )
    influencer = models.ForeignKey(
        'influencers.InfluencerProfile',
        on_delete=models.CASCADE,
        related_name='business_identity_reveals',
    )
    credits_spent = models.PositiveSmallIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('business_user', 'influencer')
        ordering = ['-created_at']
