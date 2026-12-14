from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AcademicArticleViewSet,
    AnnouncementViewSet,
    AppNotificationViewSet,
    ArticleCommentViewSet,
    AuditLogViewSet,
    BookLoanViewSet,
    ContactMessageViewSet,
    LibraryResourceViewSet,
    PublicContactAPIView,
)

router = DefaultRouter()
router.register('bibliotheque', LibraryResourceViewSet, basename='library-resources')
router.register('emprunts', BookLoanViewSet, basename='book-loans')
router.register('articles', AcademicArticleViewSet, basename='articles')
router.register('commentaires', ArticleCommentViewSet, basename='article-comments')
router.register('audit', AuditLogViewSet, basename='audit-logs')
router.register('annonces', AnnouncementViewSet, basename='announcements')
router.register('notifications', AppNotificationViewSet, basename='notifications')
router.register('contacts', ContactMessageViewSet, basename='contact-messages')

urlpatterns = [
    path('public/contact/', PublicContactAPIView.as_view(), name='public-contact'),
    path('', include(router.urls)),
]
