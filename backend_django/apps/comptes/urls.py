from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    AcceptInvitationView,
    FirstLoginPasswordView,
    GoogleAuthView,
    LoginView,
    MeProfileView,
    RolePermissionMatrixViewSet,
    UserAccountViewSet,
    UserInvitationViewSet,
    VerifyInvitationView,
    VerifyTwoFactorView,
)

router = DefaultRouter()
router.register('users', UserAccountViewSet, basename='user')
router.register('permissions', RolePermissionMatrixViewSet, basename='role-permission')
router.register('invitations', UserInvitationViewSet, basename='user-invitation')

urlpatterns = [
    path('login/', LoginView.as_view(), name='auth-login'),
    path('refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('token/refresh/', TokenRefreshView.as_view(), name='auth-token-refresh'),
    path('first-login-password/', FirstLoginPasswordView.as_view(), name='auth-first-login-password'),
    path('verify-2fa/', VerifyTwoFactorView.as_view(), name='auth-verify-2fa'),
    path('google/', GoogleAuthView.as_view(), name='auth-google'),
    path('me/', MeProfileView.as_view(), name='auth-me'),
    path('invitations/verify/', VerifyInvitationView.as_view(), name='auth-invitation-verify'),
    path('invitations/accept/', AcceptInvitationView.as_view(), name='auth-invitation-accept'),
    path('', include(router.urls)),
]
