from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from django.db.models import Q, Sum
from django.core.paginator import Paginator
from django.utils import timezone
from datetime import date, datetime, timedelta
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, authentication_classes

from .permissions import HasSiteAdminToken

from businesses.models import (
    BusinessProfile,
    CollaborationPayment,
    CollaborationRequest,
)
from influencers.models import InfluencerProfile
from core.api_reponse import api_error, api_success

from .serializers import (
    AdminUserListSerializer,
    AdminUserUpdateSerializer,
    AdminPaymentSerializer,
    AdminCollaborationSerializer,
)

User = get_user_model()


def _paginate_queryset(queryset, request, default_page_size=25):
    try:
        page = max(1, int(request.query_params.get('page', 1)))
    except ValueError:
        page = 1
    try:
        page_size = min(100, max(5, int(request.query_params.get('page_size', default_page_size))))
    except ValueError:
        page_size = default_page_size
    paginator = Paginator(queryset, page_size)
    page_obj = paginator.get_page(page)
    return page_obj, paginator, page_size


@api_view(['GET'])
@authentication_classes([])  # Bearer is validated by HasSiteAdminToken, not SimpleJWT
@permission_classes([HasSiteAdminToken])
def admin_overview(request):
    payments_agg = CollaborationPayment.objects.aggregate(total=Sum('amount'))
    total = payments_agg['total']
    return api_success(
        data={
            'users_total': User.objects.count(),
            'users_influencer': User.objects.filter(role=User.Role.INFLUENCER).count(),
            'users_business': User.objects.filter(role=User.Role.BUSINESS).count(),
            'users_staff': User.objects.filter(is_staff=True).count(),
            'collaborations_total': CollaborationRequest.objects.count(),
            'collaborations_pending': CollaborationRequest.objects.filter(
                status=CollaborationRequest.Status.PENDING
            ).count(),
            'collaborations_accepted': CollaborationRequest.objects.filter(
                status=CollaborationRequest.Status.ACCEPTED
            ).count(),
            'payments_count': CollaborationPayment.objects.count(),
            'payments_total_amount': str(total) if total is not None else '0',
        },
        message='Overview statistics',
    )


@api_view(['GET'])
@authentication_classes([])
@permission_classes([HasSiteAdminToken])
def admin_users(request):
    qs = User.objects.all().order_by('-date_joined')
    role = request.query_params.get('role')
    if role in (User.Role.INFLUENCER, User.Role.BUSINESS):
        qs = qs.filter(role=role)
    search = request.query_params.get('search', '').strip()
    if search:
        qs = qs.filter(
            Q(username__icontains=search)
            | Q(email__icontains=search)
            | Q(first_name__icontains=search)
            | Q(last_name__icontains=search)
        )

    page_obj, paginator, page_size = _paginate_queryset(qs, request)
    users = list(page_obj.object_list)
    uids = [u.id for u in users]
    inf_map = dict(
        InfluencerProfile.objects.filter(user_id__in=uids).values_list('user_id', 'id')
    )
    biz_map = dict(
        BusinessProfile.objects.filter(user_id__in=uids).values_list('user_id', 'id')
    )

    serializer = AdminUserListSerializer(
        users,
        many=True,
        context={'inf_map': inf_map, 'biz_map': biz_map},
    )

    return api_success(
        data={
            'results': serializer.data,
            'count': paginator.count,
            'page': page_obj.number,
            'total_pages': paginator.num_pages,
            'page_size': page_size,
        },
        message='Users list',
    )


@api_view(['PATCH', 'DELETE'])
@authentication_classes([])
@permission_classes([HasSiteAdminToken])
def admin_user_detail(request, user_id):
    user = get_object_or_404(User, pk=user_id)

    if request.method == 'PATCH':
        serializer = AdminUserUpdateSerializer(user, data=request.data, partial=True)
        if not serializer.is_valid():
            return api_error(
                message='Could not update user.',
                status_code=status.HTTP_400_BAD_REQUEST,
                data=serializer.errors,
            )

        serializer.save()
        inf_map = dict(
            InfluencerProfile.objects.filter(user_id=user.id).values_list('user_id', 'id')
        )
        biz_map = dict(
            BusinessProfile.objects.filter(user_id=user.id).values_list('user_id', 'id')
        )
        return api_success(
            data=AdminUserListSerializer(
                user,
                context={'inf_map': inf_map, 'biz_map': biz_map},
            ).data,
            message='User updated.',
        )

    username = user.username
    user.delete()
    return api_success(
        data={'id': user_id},
        message=f'User "{username}" deleted.',
        status_code=status.HTTP_200_OK,
    )


@api_view(['GET'])
@authentication_classes([])
@permission_classes([HasSiteAdminToken])
def admin_payments(request):
    qs = (
        CollaborationPayment.objects.select_related(
            'business',
            'collaboration',
            'collaboration__influencer',
        )
        .order_by('-created_at')
    )
    completion = (request.query_params.get('completion') or '').strip().lower()
    if completion == 'complete':
        # Filter by collaboration completion state (not payment release state)
        qs = qs.filter(collaboration__completed_at__isnull=False)
    elif completion == 'incomplete':
        qs = qs.filter(collaboration__completed_at__isnull=True)

    date_from_raw = (request.query_params.get('date_from') or '').strip()
    date_to_raw = (request.query_params.get('date_to') or '').strip()
    tz_offset_raw = (request.query_params.get('timezone_offset_minutes') or '').strip()
    parsed_from = None
    parsed_to = None
    try:
        tz_offset_minutes = int(tz_offset_raw) if tz_offset_raw else 0
    except ValueError:
        return api_error(
            message='Invalid timezone_offset_minutes.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    if date_from_raw:
        try:
            parsed_from = date.fromisoformat(date_from_raw)
        except ValueError:
            return api_error(
                message='Invalid date_from. Use YYYY-MM-DD.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )
    if date_to_raw:
        try:
            parsed_to = date.fromisoformat(date_to_raw)
        except ValueError:
            return api_error(
                message='Invalid date_to. Use YYYY-MM-DD.',
                status_code=status.HTTP_400_BAD_REQUEST,
            )
    if parsed_from and parsed_to and parsed_from > parsed_to:
        return api_error(
            message='date_from must be before or equal to date_to.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    # Apply date range in the admin's local timezone (provided by browser offset),
    # then convert boundaries to UTC for DB filtering.
    offset_delta = timedelta(minutes=tz_offset_minutes)
    if parsed_from:
        local_from_start = datetime.combine(parsed_from, datetime.min.time())
        utc_from_start = timezone.make_aware(local_from_start - offset_delta, timezone.utc)
        qs = qs.filter(created_at__gte=utc_from_start)
    if parsed_to:
        local_to_exclusive = datetime.combine(parsed_to + timedelta(days=1), datetime.min.time())
        utc_to_exclusive = timezone.make_aware(local_to_exclusive - offset_delta, timezone.utc)
        qs = qs.filter(created_at__lt=utc_to_exclusive)

    summary_agg = qs.aggregate(
        current_holdings=Sum('amount', filter=Q(status=CollaborationPayment.Status.HELD)),
        commission_current_holdings=Sum(
            'platform_fee_amount',
            filter=Q(status=CollaborationPayment.Status.HELD),
        ),
        holdings_to_be_released=Sum(
            'influencer_payout_amount',
            filter=Q(status=CollaborationPayment.Status.HELD),
        ),
        holdings_released=Sum(
            'influencer_payout_amount',
            filter=Q(status=CollaborationPayment.Status.RELEASED),
        ),
        total_volume_managed=Sum('amount'),
        total_commission_earned=Sum(
            'platform_fee_amount',
            filter=Q(status=CollaborationPayment.Status.RELEASED),
        ),
    )

    def _money(key: str) -> str:
        value = summary_agg.get(key)
        return str(value) if value is not None else '0'

    page_obj, paginator, page_size = _paginate_queryset(qs, request)
    serializer = AdminPaymentSerializer(page_obj.object_list, many=True)
    return api_success(
        data={
            'results': serializer.data,
            'count': paginator.count,
            'page': page_obj.number,
            'total_pages': paginator.num_pages,
            'page_size': page_size,
            'summary': {
                'current_holdings': _money('current_holdings'),
                'commission_current_holdings': _money('commission_current_holdings'),
                'holdings_to_be_released': _money('holdings_to_be_released'),
                'holdings_released': _money('holdings_released'),
                'total_volume_managed': _money('total_volume_managed'),
                'total_commission_earned': _money('total_commission_earned'),
            },
        },
        message='Payments list',
    )


@api_view(['POST'])
@authentication_classes([])
@permission_classes([HasSiteAdminToken])
def admin_release_payment(request, payment_id):
    payment = get_object_or_404(
        CollaborationPayment.objects.select_related('collaboration'),
        pk=payment_id,
    )
    collab = payment.collaboration

    if payment.status == CollaborationPayment.Status.RELEASED:
        return api_error(
            message='Payment has already been released.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if not (collab.business_marked_complete and collab.influencer_marked_complete):
        return api_error(
            message='Release requires both business and influencer to mark collaboration complete.',
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    payment.status = CollaborationPayment.Status.RELEASED
    payment.released_at = timezone.now()
    payment.released_by_admin = 'site_admin'
    payment.save(update_fields=['status', 'released_at', 'released_by_admin'])

    return api_success(
        data=AdminPaymentSerializer(payment).data,
        message='Payment released to influencer (platform fee deducted).',
    )


@api_view(['GET'])
@authentication_classes([])
@permission_classes([HasSiteAdminToken])
def admin_collaborations(request):
    qs = CollaborationRequest.objects.select_related(
        'business',
        'influencer',
    ).prefetch_related('payment').order_by('-created_at')

    status_filter = request.query_params.get('status')
    if status_filter in ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'):
        qs = qs.filter(status=status_filter)

    paid = request.query_params.get('paid')
    if paid == 'true':
        qs = qs.filter(payment__isnull=False)
    elif paid == 'false':
        qs = qs.filter(payment__isnull=True)

    page_obj, paginator, page_size = _paginate_queryset(qs, request)
    serializer = AdminCollaborationSerializer(page_obj.object_list, many=True)
    return api_success(
        data={
            'results': serializer.data,
            'count': paginator.count,
            'page': page_obj.number,
            'total_pages': paginator.num_pages,
            'page_size': page_size,
        },
        message='Collaborations list',
    )
