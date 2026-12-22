"""
Services Package for Influencers App

This package contains business logic separated from views for better
code organization and reusability.

Modules:
- oauth_service: Handles Instagram OAuth flow and token management
- data_service: Handles Instagram data fetching and processing
- niche_service: Handles AI-based niche prediction
- profile_service: Handles profile management and business logic

Note: MLClient and MatchingService have been moved to core and businesses apps respectively.
"""

from .oauth_service import OAuthService
from .data_service import DataService
from .niche_service import NicheService
from .profile_service import ProfileService

__all__ = [
    'OAuthService',
    'DataService',
    'NicheService',
    'ProfileService',
]

