from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AcademicActViewSet, PaymentRecordViewSet, PublicVerifyActAPIView

router = DefaultRouter()
router.register('registre', AcademicActViewSet, basename='academic-acts')
router.register('paiements', PaymentRecordViewSet, basename='payments')

urlpatterns = [
    path('verify/', PublicVerifyActAPIView.as_view(), name='act-verify-qr'),
    path('', include(router.urls)),
]
