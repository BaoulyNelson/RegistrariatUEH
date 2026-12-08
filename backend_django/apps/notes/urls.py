from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import DeliberationsAPIView, GradeRecordViewSet, ThesisDefenseViewSet

router = DefaultRouter()
router.register('records', GradeRecordViewSet, basename='grade')
router.register('theses', ThesisDefenseViewSet, basename='thesis')

urlpatterns = [
    path('deliberations/', DeliberationsAPIView.as_view(), name='deliberations'),
    path('', include(router.urls)),
]
