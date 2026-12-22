"""Aggregate collaboration ratings for influencers and businesses."""

from django.db.models import Avg, Count, QuerySet

from .models import CollaborationRequest


def influencer_rating_stats(influencer_ids):
    """Average of brand→creator ratings (rating_by_business) per influencer."""
    if not influencer_ids:
        return {}
    rows = (
        CollaborationRequest.objects.filter(
            influencer_id__in=influencer_ids,
            rating_by_business__isnull=False,
        )
        .values('influencer_id')
        .annotate(avg=Avg('rating_by_business'), cnt=Count('id'))
    )
    return {
        row['influencer_id']: {
            'average': round(float(row['avg']), 2),
            'count': row['cnt'],
        }
        for row in rows
    }


def business_rating_stats(business_profile_ids):
    """Average of creator→brand ratings (rating_by_influencer) per business profile."""
    if not business_profile_ids:
        return {}
    rows = (
        CollaborationRequest.objects.filter(
            business_id__in=business_profile_ids,
            rating_by_influencer__isnull=False,
        )
        .values('business_id')
        .annotate(avg=Avg('rating_by_influencer'), cnt=Count('id'))
    )
    return {
        row['business_id']: {
            'average': round(float(row['avg']), 2),
            'count': row['cnt'],
        }
        for row in rows
    }


def collaboration_serializer_context(request, collaborations):
    """
    Bulk rating maps for CollaborationRequestSerializer (avoids N+1).
    collaborations: queryset, single instance, or list.
    """
    ctx = {'request': request}
    if collaborations is None:
        return ctx

    if isinstance(collaborations, QuerySet):
        inf_ids = list(collaborations.values_list('influencer_id', flat=True).distinct())
        biz_ids = list(collaborations.values_list('business_id', flat=True).distinct())
    else:
        collab_list = collaborations if isinstance(collaborations, (list, tuple)) else [collaborations]
        inf_ids = list({c.influencer_id for c in collab_list})
        biz_ids = list({c.business_id for c in collab_list})

    ctx['influencer_rating_stats'] = influencer_rating_stats(inf_ids)
    ctx['business_rating_stats'] = business_rating_stats(biz_ids)
    return ctx
