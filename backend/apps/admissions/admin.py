from django.contrib import admin
from .models import (
    AdmissionApplication,
    AdmissionAuditLog,
    AdmissionCandidateProfile,
    AdmissionDocument,
    AdmissionDraft,
    AdmissionExamResult,
    AdmissionExamScore,
    AdmissionHigherTrack,
    AdmissionPriorSchool,
    AdmissionRoom,
)

admin.site.register(AdmissionCandidateProfile)
admin.site.register(AdmissionPriorSchool)
admin.site.register(AdmissionHigherTrack)
admin.site.register(AdmissionDocument)
admin.site.register(AdmissionRoom)
admin.site.register(AdmissionApplication)
admin.site.register(AdmissionExamResult)
admin.site.register(AdmissionExamScore)
admin.site.register(AdmissionDraft)
admin.site.register(AdmissionAuditLog)
