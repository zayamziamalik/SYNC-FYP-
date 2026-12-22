from django.urls import path
from . import views
from . import auth_views

urlpatterns = [
    path('auth/login/', auth_views.site_admin_login, name='site-admin-auth-login'),
    path('overview/', views.admin_overview, name='site-admin-overview'),
    path('users/', views.admin_users, name='site-admin-users'),
    path('users/<int:user_id>/', views.admin_user_detail, name='site-admin-user-detail'),
    path('payments/', views.admin_payments, name='site-admin-payments'),
    path('payments/<int:payment_id>/release/', views.admin_release_payment, name='site-admin-release-payment'),
    path('collaborations/', views.admin_collaborations, name='site-admin-collaborations'),
]
