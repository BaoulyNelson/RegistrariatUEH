"""Sérialiseurs DRF pour les entités UEH et la configuration plateforme."""
import re
from rest_framework import serializers
from .models import EntityConfig, PlatformConfig


class EntityConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = EntityConfig
        fields = '__all__'

    def validate(self, attrs):
        succes = attrs.get('seuil_succes', getattr(self.instance, 'seuil_succes', 60))
        rep_min = attrs.get('seuil_reprise_min', getattr(self.instance, 'seuil_reprise_min', 40))
        elim = attrs.get('note_eliminatoire', getattr(self.instance, 'note_eliminatoire', 35))
        if not (0 <= elim <= rep_min < succes <= 100):
            raise serializers.ValidationError(
                'Seuils incohérents : 0 ≤ note éliminatoire ≤ plancher reprise < seuil de succès ≤ 100.'
            )
        quota_places = attrs.get('quota_places_admission', getattr(self.instance, 'quota_places_admission', 60))
        seuil_min_adm = attrs.get('seuil_minimal_admission', getattr(self.instance, 'seuil_minimal_admission', 0.0))
        plancher_ep = attrs.get(
            'note_plancher_epreuve_admission',
            getattr(self.instance, 'note_plancher_epreuve_admission', 0.0),
        )
        if quota_places is not None and int(quota_places) < 1:
            raise serializers.ValidationError('Le quota de places du concours doit être supérieur ou égal à 1.')
        if not (0 <= float(seuil_min_adm or 0) <= 100) or not (0 <= float(plancher_ep or 0) <= 100):
            raise serializers.ValidationError('Les seuils optionnels du concours doivent être compris entre 0 et 100.')
        return attrs


class CreateDynamicEntitySerializer(serializers.Serializer):
    code = serializers.CharField(max_length=16)
    sigle = serializers.CharField(max_length=24, required=False, allow_blank=True)
    nom_complet = serializers.CharField(max_length=255)
    systeme = serializers.ChoiceField(choices=('COHORTE', 'CREDIT'))
    adresse = serializers.CharField(max_length=255, default='Port-au-Prince, Haïti')
    telephone = serializers.CharField(max_length=40, default='+509 2222-0000')
    email = serializers.EmailField(required=False, allow_blank=True)
    doyen = serializers.CharField(max_length=160, required=False, allow_blank=True)
    registraire_entite = serializers.CharField(max_length=160, required=False, allow_blank=True)
    seuil_succes = serializers.FloatField(default=60.0)
    seuil_reprise_min = serializers.FloatField(default=40.0)
    note_eliminatoire = serializers.FloatField(default=35.0)
    credits_requis_niveau = serializers.IntegerField(default=30, min_value=1, max_value=240)
    max_reprises_par_cours = serializers.IntegerField(default=3, min_value=1, max_value=5)
    frais_scolarite_annuel_htg = serializers.IntegerField(default=1250, min_value=0)
    programme_initial_code = serializers.CharField(max_length=32, required=False, allow_blank=True)
    programme_initial_nom = serializers.CharField(max_length=255, required=False, allow_blank=True)
    couleur_accent = serializers.CharField(max_length=16, default='#14307A')
    devise_entite = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def validate_code(self, value):
        code = re.sub(r'[^A-Z0-9_-]', '', value.strip().upper())
        if len(code) < 2 or len(code) > 12 or code == 'DREG':
            raise serializers.ValidationError('Code entité invalide (2 à 12 caractères, hors DREG).')
        if EntityConfig.objects.filter(id=code).exists():
            raise serializers.ValidationError(f'Une entité avec le code « {code} » existe déjà.')
        return code


class PlatformConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformConfig
        fields = '__all__'
