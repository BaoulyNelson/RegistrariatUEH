"""Vues API pour les entités académiques UEH et la configuration générale."""
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsAdminOnly, IsCentralGovernance, IsRegistrarOrReadOnly
from apps.actes_paiements.models import AcademicAct
from apps.cours.models import AcademicPeriod, Course, Professor, Program
from apps.etudiants.models import Student
from apps.portail.models import AcademicArticle, Announcement, AuditLog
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

    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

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


class PublicOverviewAPIView(APIView):
    """Données publiques institutionnelles (sans aucune donnée personnelle) pour la page d'accueil."""
    permission_classes = [AllowAny]

    def get(self, request):
        cfg, _ = PlatformConfig.objects.get_or_create(pk=1)
        entities = EntityConfig.objects.all().order_by('id')
        programs = Program.objects.filter(actif=True).order_by('entity_id', 'nom')
        periods = AcademicPeriod.objects.select_related('entity').all().order_by('-annee_academique', 'date_debut')
        announcements = Announcement.objects.filter(
            destinataires__in=['TOUS', 'ETUDIANTS']
        ).order_by('-date_publication', 'id')[:20]
        articles = AcademicArticle.objects.select_related('entity').filter(
            statut='PUBLIE'
        ).order_by('-date_publication', 'id')[:20]

        total_students = Student.objects.count()
        regular_students = Student.objects.filter(statut__in=['EN_COURS', 'DIPLOME']).count()
        pass_rate = round((regular_students / total_students) * 100, 1) if total_students > 0 else 0

        sample_acts = (
            AcademicAct.objects.select_related('entity')
            .filter(statut='VALIDE')
            .order_by('-date_emission', 'numero_serie')[:3]
        )

        return Response({
            'platformConfig': {
                'nomApplication': cfg.nom_application,
                'sousTitrePlateforme': cfg.sous_titre_plateforme,
                'nomInstitution': cfg.nom_institution,
                'directionCentrale': cfg.direction_centrale,
                'republiqueIntitule': cfg.republique_intitule,
                'deviseNationale': cfg.devise_nationale,
                'logoPlateformeDataUrl': cfg.logo_plateforme_data_url or '',
                'couleurPrimaire': cfg.couleur_primaire,
                'portailAdmissionUrl': cfg.portail_admission_url,
                'emailSupportDreg': cfg.email_support_dreg,
                'telephoneSupportDreg': cfg.telephone_support_dreg,
                'adresseRecteur': cfg.adresse_recteur,
                'anneeAcademiqueActive': cfg.annee_academique_active,
                'modeMaintenance': cfg.mode_maintenance,
                'messageMaintenance': cfg.message_maintenance,
                'banniereGlobaleActive': cfg.banniere_globale_active,
                'banniereGlobaleTexte': cfg.banniere_globale_texte,
            },
            'entities': EntityConfigSerializer(entities, many=True).data,
            'programs': [
                {
                    'id': p.id,
                    'entityId': p.entity_id,
                    'departement': p.departement,
                    'code': p.code,
                    'nom': p.nom,
                    'type': p.type,
                    'niveau': p.niveau,
                    'dureeAnnees': p.duree_annees,
                    'creditsTotalRequis': p.credits_total_requis,
                    'actif': p.actif,
                }
                for p in programs
            ],
            'periods': [
                {
                    'id': per.id,
                    'entityId': per.entity_id,
                    'entitySigle': per.entity.sigle,
                    'anneeAcademique': per.annee_academique,
                    'code': per.code,
                    'nom': per.nom,
                    'type': per.type,
                    'dateDebut': per.date_debut.isoformat() if per.date_debut else '',
                    'dateFin': per.date_fin.isoformat() if per.date_fin else '',
                    'inscriptionOuverte': per.inscription_ouverte,
                    'modificationChoixOuverte': per.modification_choix_ouverte,
                    'notesPubliees': per.notes_publiees,
                    'statut': per.statut,
                }
                for per in periods
            ],
            'announcements': [
                {
                    'id': ann.id,
                    'titre': ann.titre,
                    'contenu': ann.contenu,
                    'entityId': ann.entity_id,
                    'destinataires': ann.destinataires,
                    'datePublication': ann.date_publication.isoformat() if ann.date_publication else '',
                    'auteur': ann.auteur,
                    'priorite': ann.priorite,
                }
                for ann in announcements
            ],
            'articles': [
                {
                    'id': art.id,
                    'entityId': art.entity_id,
                    'entitySigle': art.entity.sigle,
                    'titre': art.titre,
                    'categorie': art.categorie,
                    'resume': art.resume,
                    'contenu': art.contenu,
                    'auteurNom': art.auteur_nom,
                    'datePublication': art.date_publication.isoformat() if art.date_publication else '',
                    'vues': art.vues,
                }
                for art in articles
            ],
            'stats': {
                'students': total_students,
                'courses': Course.objects.count(),
                'acts': AcademicAct.objects.count(),
                'entities': entities.count(),
                'passRate': pass_rate,
            },
            'sampleActs': [
                {
                    'id': a.id,
                    'numeroSerie': a.numero_serie,
                    'codeVerificationQR': a.code_verification_qr,
                    'type': a.type,
                    'entitySigle': a.entity.sigle,
                    'dateEmission': a.date_emission.isoformat() if a.date_emission else '',
                }
                for a in sample_acts
            ],
        })

