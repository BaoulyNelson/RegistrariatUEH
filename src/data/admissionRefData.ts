// Données de référence issues du module Admission_UEH (départements, communes, options de concours, matières d'épreuves et contrôle de progression)
import { AdmissionCandidateProfile, EntityCode, Program } from '../types/academic';
import { extractHaitiLocalDigits } from '../services/validationHelper';

export const HAITI_DEPARTMENTS_COMMUNES: Record<string, string[]> = {
  Artibonite: [
    'Dessalines',
    'Desdunes',
    'Grande-Saline',
    "Petite Rivière de l'Artibonite",
    'Gonaïves',
    'Ennery',
    "L'Estère",
    'Gros-Morne',
    'Anse-Rouge',
    'Terre-Neuve',
    'Marmelade',
    "Saint-Michel-de-l'Atalaye",
    'Saint-Marc',
    'Les Arcadins',
    'La Chapelle',
    'Liancourt',
    'Verrettes',
    'Montrouis',
  ],
  Centre: [
    'Cerca-la-Source',
    'Thomassique',
    'Hinche',
    'Cerca-Carvajal',
    'Maïssade',
    'Thomonde',
    'Lascahobas',
    'Baptiste',
    'Belladère',
    'Savanette',
    'Mirebalais',
    'Boucan-Carré',
    "Saut-d'Eau",
  ],
  "Grand'Anse": [
    "Anse-d'Hainault",
    'Dame-Marie',
    'Les Irois',
    'Beaumont',
    'Corail',
    'Pestel',
    'Roseaux',
    'Jérémie',
    'Abricots',
    'Bonbon',
    'Chambellan',
    'Marfranc',
    'Moron',
  ],
  Nippes: [
    'Anse-à-Veau',
    'Arnaud',
    "L'Asile",
    'Petit-Trou-de-Nippes',
    'Plaisance-du-Sud',
    'Baradères',
    'Grand-Boucan',
    'Miragoâne',
    'Fonds-des-Nègres',
    'Paillant',
    'Petite-Rivière-de-Nippes',
  ],
  Nord: [
    'Acul-du-Nord',
    'Milot',
    'Plaine-du-Nord',
    'Borgne',
    'Port-Margot',
    'Cap-Haïtien',
    'Limonade',
    'Quartier-Morin',
    'Grande-Rivière-du-Nord',
    'Bahon',
    'Limbé',
    'Bas-Limbé',
    'Plaisance',
    'Pilate',
    'Saint-Raphaël',
    'Dondon',
    'La Victoire',
    'Pignon',
    'Ranquitte',
  ],
  'Nord-Est': [
    'Fort-Liberté',
    'Perches',
    'Ferrier',
    'Ouanaminthe',
    'Capotille',
    'Mont-Organisé',
    'Trou-du-Nord',
    'Caracol',
    'Sainte-Suzanne',
    'Grand-Bassin',
    'Terrier-Rouge',
    'Vallières',
    'Carice',
    'Mombin-Crochu',
  ],
  'Nord-Ouest': [
    'Môle-Saint-Nicolas',
    'Baie-de-Henne',
    'Bombardopolis',
    'Jean-Rabel',
    'Port-de-Paix',
    'Bassin-Bleu',
    'Chansolme',
    'Lapointe',
    'La Tortue',
    'Saint-Louis-du-Nord',
    'Anse-à-Foleur',
  ],
  Ouest: [
    'Arcahaie',
    'Cabaret',
    'Croix-des-Bouquets',
    'Cornillon',
    'Fonds-Verrettes',
    'Ganthier',
    'Thomazeau',
    'Anse-à-Galets',
    'Pointe-à-Raquette',
    'Léogâne',
    'Grand-Goâve',
    'Petit-Goâve',
    'Port-au-Prince',
    'Carrefour',
    'Cité Soleil',
    'Delmas',
    'Gressier',
    'Kenscoff',
    'Pétion-Ville',
    'Tabarre',
  ],
  'Sud-Est': [
    'Bainet',
    'Côtes-de-Fer',
    'Belle-Anse',
    'Anse-à-Pitres',
    'Grand-Gosier',
    'Thiotte',
    'Jacmel',
    'Cayes-Jacmel',
    'La Vallée',
    'Marigot',
  ],
  Sud: [
    'Aquin',
    'Cavaillon',
    'Saint-Louis-du-Sud',
    'Fond des Blancs',
    'Les Cayes',
    'Camp-Perrin',
    'Chantal',
    'Île-à-Vache',
    'Maniche',
    'Torbeck',
    'Chardonnières',
    'Les Anglais',
    'Tiburon',
    'Côteaux',
    'Port-à-Piment',
    'Roche-à-Bateaux',
    'Port-Salut',
    'Arniquet',
    'Saint-Jean-du-Sud',
  ],
};

export const ADMISSION_OPTIONS_BY_ENTITY: Record<string, string[]> = {
  FAMV: [
    'Génie Rural',
    'Production Animale',
    'Production Végétale',
    'Ressources Naturelles et Environnement',
    'Économie et Développement Rural (Agroéconomie)',
    'Médecine Vétérinaire',
  ],
  FLA: [
    'Linguistique Théorique et Appliquée',
    'Didactique des Langues',
    'Traduction et Interprétation',
    'Lexicographie et Terminologie',
  ],
  IERAH: ['Histoire', 'Art et Archéologie', 'Tourisme et Patrimoine'],
  FASCH: ['Communication Sociale', 'Psychologie', 'Sociologie', 'Service Social'],
  FDS: [
    'Génie Civil',
    'Génie Électromécanique',
    'Architecture',
    'Topographie et Géodésie',
    'Géosciences',
    'Mathématiques',
    'Physique',
    'Chimie',
  ],
  FMP: [
    'Doctorat en Médecine Générale',
    'Licence en Pharmacie',
    'Licence en Biologie Médicale (Technologie Médicale)',
  ],
  FDSE: ['Sciences Juridiques (Droit)', 'Sciences Économiques'],
  INAGHEI: [
    'Administration Publique',
    'Gestion des Entreprises',
    'Relations Internationales',
    'Comptabilité',
    'Sciences Politiques',
  ],
  FE: ['Anthropologie', 'Sociologie', 'Psychologie', 'Développement Régional'],
  ENS: [
    'Sciences Exactes - Mathématiques',
    'Sciences Exactes - Physique',
    'Sciences Exactes - Chimie',
    'Sciences Exactes - Biologie',
    'Lettres Modernes',
    'Philosophie',
    'Histoire-Géographie',
    'Langues Vivantes (Espagnol, Anglais)',
  ],
};

export const ADMISSION_SUBJECTS_BY_ENTITY: Record<string, string[]> = {
  FAMV: [
    'Mathématiques',
    'Physique',
    'Chimie',
    'Biologie / Botanique / Zoologie',
    'Français',
  ],
  FLA: [
    'Français',
    'Créole (Kreyòl)',
    'Aptitudes linguistiques générales / Langues secondes',
  ],
  IERAH: [
    "Histoire et Géographie d'Haïti et de la Caraïbe",
    'Français / Compréhension de texte',
    'Culture générale, Arts et Patrimoine',
  ],
  FASCH: [
    'Compréhension de texte et Français',
    'Culture Générale et Sciences Sociales',
    'Mathématiques',
  ],
  FDS: ['Mathématiques', 'Physique', 'Chimie', 'Français / Compréhension de texte'],
  FMP: [
    'Biologie / Sciences Naturelles',
    'Chimie',
    'Physique',
    'Mathématiques',
    'Français / Culture Générale',
  ],
  FDSE: [
    "Culture Générale et Histoire d'Haïti",
    'Philosophie / Connaissances politiques et sociales',
    'Français (Compréhension et Dissertation / Rédaction)',
  ],
  INAGHEI: [
    'Mathématiques',
    'Culture Générale, Histoire et Relations Internationales',
    'Français',
  ],
};

export function getAdmissionOptionsForEntity(
  entityId: EntityCode,
  programs: Program[],
  customOptions?: string[]
): string[] {
  if (customOptions && customOptions.length > 0) {
    return Array.from(new Set(customOptions.map((o) => o.trim()).filter(Boolean)));
  }
  const fromCsv = ADMISSION_OPTIONS_BY_ENTITY[entityId.toUpperCase()];
  const fromPrograms = programs
    .filter((p) => p.entityId === entityId && p.actif)
    .map((p) => p.nom);
  const merged = Array.from(new Set([...(fromCsv || []), ...fromPrograms]));
  return merged.length > 0 ? merged : ['Tronc commun / Concours général'];
}

export function getAdmissionSubjectsForEntity(entityId: EntityCode): string[] {
  return (
    ADMISSION_SUBJECTS_BY_ENTITY[entityId.toUpperCase()] || [
      'Français / Compréhension de texte',
      'Culture Générale',
      'Mathématiques / Raisonnement logique',
    ]
  );
}

export interface ProfileCompletenessResult {
  isComplete: boolean;
  percent: number;
  missingFields: string[];
  missingDocuments: string[];
}

/**
 * Contrôle de complétude fidèle à applications/candidatures/progression.py (Admission_UEH).
 */
export function evaluateAdmissionProfileCompleteness(
  profile: AdmissionCandidateProfile
): ProfileCompletenessResult {
  const missingFields: string[] = [];
  if (!profile.prenom.trim()) missingFields.push('Prénom');
  if (!profile.nom.trim()) missingFields.push('Nom');
  if (!profile.nationalite.trim()) missingFields.push('Nationalité');
  if (!profile.telephone.trim() || extractHaitiLocalDigits(profile.telephone).length < 8) {
    missingFields.push('Téléphone (+509)');
  }
  if (!profile.dateNaissance.trim()) missingFields.push('Date de naissance');
  if (!profile.lieuNaissance.trim()) missingFields.push('Lieu de naissance');
  if (!profile.sexe) missingFields.push('Sexe');
  const hasNifVal = Boolean(profile.nif?.trim());
  const hasCinVal = Boolean(profile.ninu?.trim());
  if (!hasNifVal && !hasCinVal) {
    missingFields.push('NIF ou CIN / NINU');
  } else if (hasNifVal && hasCinVal) {
    missingFields.push('Un seul identifiant autorisé (NIF ou CIN / NINU)');
  }
  if (profile.dateNaissance) {
    const dob = new Date(profile.dateNaissance);
    if (!Number.isNaN(dob.getTime())) {
      const now = new Date();
      let age = now.getFullYear() - dob.getFullYear();
      const m = now.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
        age--;
      }
      if (age < 18 && !profile.nomParentResponsable?.trim()) {
        missingFields.push('Parent / responsable légal (mineur)');
      }
    }
  }
  if (!profile.adresse.trim()) missingFields.push('Adresse');
  if (!profile.departementGeographique.trim()) missingFields.push('Département');
  if (!profile.ville.trim()) missingFields.push('Commune / Ville');
  if (profile.ecoles.length === 0 && !profile.etablissementScolaire.trim()) {
    missingFields.push('École secondaire & certificat');
  }

  const uploadedTypes = new Set(profile.documents.map((d) => d.typeDocument));
  const missingDocuments: string[] = [];
  if (!uploadedTypes.has('NAISSANCE')) missingDocuments.push('Acte de naissance');
  if (!uploadedTypes.has('PHOTO')) missingDocuments.push("Photo d'identité");
  if (!uploadedTypes.has('DIPLOME')) missingDocuments.push('Diplôme / Attestation Bacc II');
  if (
    (profile.nif?.trim() && !uploadedTypes.has('NIF')) &&
    (profile.ninu?.trim() && !uploadedTypes.has('NINU'))
  ) {
    missingDocuments.push('Pièce NIF ou NINU');
  } else if (profile.nif?.trim() && !profile.ninu?.trim() && !uploadedTypes.has('NIF')) {
    missingDocuments.push('Carte NIF');
  } else if (profile.ninu?.trim() && !profile.nif?.trim() && !uploadedTypes.has('NINU')) {
    missingDocuments.push('Carte NINU');
  }

  const totalChecks = 16;
  const missingCount = missingFields.length + missingDocuments.length;
  const percent = Math.max(0, Math.min(100, Math.round(((totalChecks - missingCount) / totalChecks) * 100)));

  return {
    isComplete: missingCount === 0,
    percent,
    missingFields,
    missingDocuments,
  };
}

export const ADMISSION_PASS_THRESHOLD = 65;
export const ADMISSION_MAX_CANDIDATURES = 3;
