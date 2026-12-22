"""
URL Configuration for Businesses App

This module defines all URL patterns for business-related endpoints:
- Business profile management
- Influencer matching
- Search history
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

# Create router for viewsets
router = DefaultRouter()
router.register(r'profiles', views.BusinessProfileViewSet, basename='business-profile')

urlpatterns = [
    # ViewSet routes (profiles CRUD)
    path('', include(router.urls)),
    
    # Custom endpoints
    path('match/', views.match_influencers, name='match-influencers'),
    path('search-history/', views.search_history, name='search-history'),
    path('collaborations/', views.business_collaborations, name='business-collaborations'),
    path('credits/purchase/', views.business_purchase_credits, name='business-purchase-credits'),
    path(
        'influencers/<int:influencer_id>/reveal-identity/',
        views.business_reveal_influencer_identity,
        name='business-reveal-influencer-identity',
    ),
    path(
        'collaborations/<int:pk>/reveal-identity/',
        views.business_reveal_collaboration_identity,
        name='business-collaboration-reveal-identity',
    ),
    path(
        'collaborations/<int:pk>/respond/',
        views.business_respond_to_collaboration,
        name='business-collaboration-respond',
    ),
    path(
        'collaborations/<int:pk>/cancel/',
        views.business_cancel_collaboration,
        name='business-collaboration-cancel',
    ),
    path(
        'collaborations/<int:pk>/pay-demo/',
        views.business_pay_collaboration_demo,
        name='business-collaboration-pay-demo',
    ),
    path(
        'collaborations/<int:pk>/mark-complete/',
        views.business_mark_collaboration_complete,
        name='business-collaboration-mark-complete',
    ),
    path('payments/history/', views.brand_payment_history, name='brand-payment-history'),
]

