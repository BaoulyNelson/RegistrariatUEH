"""Vues API pour les entités académiques UEH et la configuration générale."""
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsAdminOnly, IsCentralGovernance, IsRegistrarOrReadOnly
from apps.cours.models import AcademicPeriod, Professor, Program
from apps.portail.models import AuditLog
from .models import EntityConfig, PlatformConfig
from .serializers import (
    CreateDynamicEntitySerializer,
    EntityConfigSerializer,
    PlatformConfigSerializer,
)


class EntityConfigViewSet(viewsets.ModelViewSet):
    queryset = EntityConfig.objects.all()
    serializer_class = EntityConfigSerializer
    permission_classes = [IsAuthenticated, IsRegistrarOrReadOnly]

    def get_permissions(self):
        if self.action in ('create', 'destroy'):
            return [IsCentralGovernance()]
        return super().get_permissions()

    def create(self, request, *args, **kwargs):
        """Création atomique d'une entité + période active + programme initial + professeur coordonnateur."""
        serializer = CreateDynamicEntitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        code = d['code']
        sigle = (d.get('sigle') or code).strip().upper()

        with transaction.atomic():
            entity = EntityConfig.objects.create(
                id=code,
                sigle=sigle,
                nom_complet=d['nom_complet'].strip(),
                systeme=d['systeme'],
                adresse=d['adresse'],
                telephone=d['telephone'],
                email=d.get('email') or f'registraire.{code.lower()}@ueh.edu.ht',
                doyen=d.get('doyen') or f'Doyen {sigle}',
                registraire_entite=d.get('registraire_entite') or f'Registraire {sigle}',
                seuil_succes=d['seuil_succes'],
                seuil_reprise_min=d['seuil_reprise_min'],
                seuil_reprise_max=round(d['seuil_succes'] - 0.01, 2),
                seuil_echec=d['seuil_reprise_min'],
                note_eliminatoire=d['note_eliminatoire'],
                credits_requis_niveau=d['credits_requis_niveau'],
                max_reprises_par_cours=d['max_reprises_par_cours'],
                frais_scolarite_annuel_htg=d['frais_scolarite_annuel_htg'],
                format_code_etudiant=f'UEH-AAAA-{code}-NNNNN',
                couleur_accent=d['couleur_accent'],
                devise_entite=d.get('devise_entite') or None,
                reglement_resume=f"Système {d['systeme']} ({sigle}) : Succès ≥ {d['seuil_succes']}",
            )

            platform = PlatformConfig.objects.first()
            annee = platform.annee_academique_active if platform else '2025-2026'
            AcademicPeriod.objects.create(
                id=f'PER-{code}-2025-S1',
                entity=entity,
                annee_academique=annee,
                code=f'{code}-2025-S1',
                nom=f'{sigle} — Session 1 ({annee})',
                type='SESSION',
                date_debut='2025-10-01',
                date_fin='2026-02-28',
                inscription_ouverte=True,
                modification_choix_ouverte=True,
                notes_publiees=False,
                statut='EN_COURS',
            )
            Program.objects.create(
                id=f'PRG-{code}-PROP',
                entity=entity,
                departement='Tronc Commun',
                code=(d.get('programme_initial_code') or f'{code}-PROP').upper(),
                nom=d.get('programme_initial_nom') or f'Tronc commun / Propédeutique ({sigle})',
                type='PROPEDEUTIQUE',
                niveau='Niveau 1',
                duree_annees=1,
                credits_total_requis=d['credits_requis_niveau'],
                actif=True,
            )
            Professor.objects.create(
                id=f'PRF-{code}-001',
                entity=entity,
                matricule=f'PRF-{code}-001',
                nom=entity.doyen.split()[-1],
                prenom=entity.doyen.split()[0],
                sexe='M',
                grade='Professeur Titulaire',
                specialite=entity.nom_complet,
                email=f'coordination.{code.lower()}@ueh.edu.ht',
                telephone=entity.telephone,
                statut='TITULAIRE',
            )
            from apps.admissions.models import AdmissionRoom
            AdmissionRoom.objects.create(
                id=f'SAL-{code}-AM1',
                entity=entity,
                nom=f'Salle Concours {sigle}-A (Matin)',
                horaire='AM',
                capacite=45,
                localisation=f'Campus {sigle} — Pavillon Principal',
            )
            AdmissionRoom.objects.create(
                id=f'SAL-{code}-PM1',
                entity=entity,
                nom=f'Salle Concours {sigle}-B (Après-midi)',
                horaire='PM',
                capacite=40,
                localisation=f'Campus {sigle} — Annexe 1',
            )
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=code,
                module='constants',
                action='Création d’une nouvelle entité universitaire UEH',
                cible=f"{entity.sigle} — {entity.nom_complet}",
                niveau='CRITIQUE',
            )

        return Response(EntityConfigSerializer(entity).data, status=status.HTTP_201_CREATED)


class PlatformConfigView(APIView):
    def get_permissions(self):
        if self.request.method in ('PUT', 'PATCH', 'POST'):
            return [IsAdminOnly()]
        return [IsAuthenticated()]

    def get(self, request):
        cfg, _ = PlatformConfig.objects.get_or_create(pk=1)
        return Response(PlatformConfigSerializer(cfg).data)

    def patch(self, request):
        cfg, _ = PlatformConfig.objects.get_or_create(pk=1)
        serializer = PlatformConfigSerializer(cfg, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id='DREG',
            module='platform_config',
            action='Mise à jour configuration générale GP7 Web',
            cible=', '.join(request.data.keys()),
            niveau='SENSIBLE',
        )
        return Response(serializer.data)


class PlatformConfigResetView(APIView):
    permission_classes = [IsAdminOnly]

    def post(self, request):
        PlatformConfig.objects.filter(pk=1).delete()
        cfg = PlatformConfig.objects.create(pk=1)
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id='DREG',
            module='platform_config',
            action='Réinitialisation configuration générale aux valeurs par défaut',
            cible='PlatformConfig#1',
            niveau='CRITIQUE',
        )
        return Response(PlatformConfigSerializer(cfg).data)
