// Données centralisées de la page d'accueil publique GP7 Web (UEH / DReg)
// Modifiez ce fichier pour mettre à jour les coordonnées officielles, les actualités et les textes publics.

export interface LandingNewsItem {
  id: string;
  categorie: 'Règlement' | 'Calendrier' | 'Système' | 'Cérémonie';
  date: string;
  entite: string;
  titre: string;
  resume: string;
  contenuComplet: string;
  auteur: string;
}

export interface LandingFaqItem {
  id: string;
  question: string;
  reponse: string;
}

export interface ProfileShowcaseItem {
  id: 'ETUDIANT' | 'PROFESSEUR' | 'SECRETARIAT' | 'DOYEN' | 'ADMIN';
  onglet: string;
  titre: string;
  sousTitre: string;
  ecranExemple: string;
  avantages: string[];
  apercuLignes: Array<{ libelle: string; valeur: string; etat?: 'ok' | 'info' | 'alerte' }>;
}

export interface LegalDocItem {
  id: 'mentions' | 'confidentialite' | 'conditions' | 'accessibilite' | 'plan';
  titre: string;
  sousTitre: string;
  sections: Array<{ titre: string; contenu: string }>;
}

/* ============================================================================
   À REMPLACER : Coordonnées de contact officielles de la DReg / UEH
   Les coordonnées ci-dessous sont des données de démonstration fictives.
   Remplacez-les par les coordonnées réelles de la Direction du Bureau du
   Registraire avant la mise en production.
   ============================================================================ */
export const LANDING_CONTACT_INFO = {
  /* À REMPLACER : Adresse physique officielle de la DReg / Rectorat UEH */
  adresse: '21, Rue Rivière, Bourdon, Port-au-Prince, Haïti (Coordonnées de démonstration)',
  /* À REMPLACER : Boîte postale officielle */
  boitePostale: 'B.P. 1420, Port-au-Prince HT 6110',
  /* À REMPLACER : Numéro de téléphone standard de la DReg */
  telephone: '+509 2222-4090 (Fictif)',
  /* À REMPLACER : Numéro d’assistance technique GP7 Web */
  telephoneSupport: '+509 2222-4095 (Fictif)',
  /* À REMPLACER : Courriel officiel du Bureau du Registraire */
  emailRegistraire: 'contact.dreg@ueh.edu.ht',
  /* À REMPLACER : Courriel du support technique */
  emailSupport: 'support.gp7@ueh.edu.ht',
  /* À REMPLACER : Horaires réels d’ouverture au public */
  horaires: 'Lundi au vendredi · 8 h 00 – 16 h 00',
  /* À REMPLACER : Liens institutionnels officiels */
  siteWebInstitutionnel: 'https://ueh.edu.ht',
  portailAdmission: 'https://admission.ueh.edu.ht',
  noteDemonstration:
    'Coordonnées de démonstration fournies à titre indicatif dans l’environnement pilote GP7 Web.',
};

/* ============================================================================
   À REMPLACER : Actualités et annonces publiques affichées sur la landing page
   Modifiez, ajoutez ou retirez les objets ci-dessous pour actualiser le fil.
   ============================================================================ */
export const LANDING_NEWS_ITEMS: LandingNewsItem[] = [
  {
    id: 'NEWS-1',
    categorie: 'Calendrier',
    date: '14 octobre 2025',
    entite: 'DReg Centrale',
    titre: 'Ouverture des inscriptions pédagogiques pour l’année 2025-2026',
    resume:
      'Les étudiants admis et réinscrits des 4 entités pilotes peuvent désormais valider leur fiche de choix de cours après contrôle administratif.',
    contenuComplet:
      'La Direction du Bureau du Registraire (DReg) informe l’ensemble de la communauté universitaire que la fenêtre d’inscription pédagogique pour l’année académique 2025-2026 est ouverte dans GP7 Web pour la FAMV, la FLA, l’IERAH/ISSERS et la FASCH. Conformément aux notes réglementaires 3 et 5, la vérification préalable du dossier et la validation de l’acquittement des frais de scolarité conditionnent l’accès au choix des unités obligatoires et optionnelles.',
    auteur: 'Direction du Bureau du Registraire (DReg)',
  },
  {
    id: 'NEWS-2',
    categorie: 'Système',
    date: '09 octobre 2025',
    entite: 'FAMV · FLA · IERAH · FASCH',
    titre: 'Déploiement de la vérification publique des diplômes et relevés par QR code',
    resume:
      'Tout employeur ou institution partenaire peut désormais contrôler l’authenticité d’un acte émis par l’UEH en quelques secondes.',
    contenuComplet:
      'Afin de renforcer la confiance académique et de prévenir toute falsification documentaire, GP7 Web dote chaque diplôme, attestation et relevé de notes officiel d’un numéro de série unique et d’un code QR vérifiable publiquement sans connexion. Le registre central reflète en temps réel le statut de validité ou d’éventuelle révocation de chaque acte.',
    auteur: 'Cellule Sécurité & Systèmes d’Information UEH',
  },
  {
    id: 'NEWS-3',
    categorie: 'Règlement',
    date: '03 octobre 2025',
    entite: 'FASCH · IERAH/ISSERS',
    titre: 'Harmonisation des calculs automatiques de passage en régime Crédit et Cohorte',
    resume:
      'Les commissions de délibération disposent d’un moteur de règles paramétré selon le règlement intérieur de chaque faculté ou institut.',
    contenuComplet:
      'Le moteur de délibération GP7 Web applique automatiquement les seuils propres à chaque entité : moyenne générale ≥ 65 à la FAMV, ≥ 60 à la FLA, contrôle du nombre de cours réussis en spécialité à l’IERAH/ISSERS et suivi strict du plafond de 3 reprises par cours à la FASCH. Chaque décision générée reste soumise à l’approbation souveraine du jury et du Décanat.',
    auteur: 'Commission Académique Inter-Entités',
  },
  {
    id: 'NEWS-4',
    categorie: 'Cérémonie',
    date: '26 septembre 2025',
    entite: 'FAMV — Damien',
    titre: 'Clôture des soutenances de mémoires et édition des procès-verbaux 2024-2025',
    resume:
      'Les procès-verbaux de soutenance validés par les jurys sont désormais archivés et liés aux dossiers de diplomation.',
    contenuComplet:
      'L’ensemble des mémoires soutenus à la Faculté d’Agronomie et de Médecine Vétérinaire lors de la dernière session ont été enregistrés dans GP7 Web avec la composition des jurys, la mention obtenue et le numéro de procès-verbal, permettant l’édition directe des attestations de réussite et diplômes.',
    auteur: 'Décanat et Registrariat FAMV',
  },
];

export const LANDING_FEATURES = [
  {
    numero: '01',
    titre: 'Immatriculation et inscription pédagogique',
    description:
      'Importation directe des admis depuis admission.ueh.edu.ht, génération normalisée du code étudiant UEH et choix contrôlé des cours obligatoires et optionnels.',
  },
  {
    numero: '02',
    titre: 'Dossier étudiant 360°',
    description:
      'Vue complète réunissant identité (NIF/CIN), parcours par niveau, paiements, notes, absences, mouvements académiques et détection automatique des doublons.',
  },
  {
    numero: '03',
    titre: 'Saisie et import des notes',
    description:
      'Grille de saisie sécurisée pour les professeurs et secrétariats avec calcul automatique des moyennes, import Excel guidé et justification obligatoire de toute rectification.',
  },
  {
    numero: '04',
    titre: 'Délibérations et décisions de passage',
    description:
      'Moteur de règles adapté à chaque entité (Cohorte FAMV/FLA, Crédit IERAH/FASCH) pour calculer en lot les admissions, reprises, échecs et fermetures de dossier.',
  },
  {
    numero: '05',
    titre: 'Actes académiques avec QR code',
    description:
      'Édition au format A4 des relevés de notes, attestations, certificats et diplômes dotés d’un numéro de série unique et d’un code QR vérifiable en ligne.',
  },
  {
    numero: '06',
    titre: 'Statistiques et rapports',
    description:
      'Tableaux de bord décisionnels par entité, programme, cohorte, cours et sexe, avec exportation structurée pour le Rectorat et les Décanats.',
  },
  {
    numero: '07',
    titre: 'Gestion des utilisateurs et permissions',
    description:
      'Contrôle d’accès granulaire sur 7 profils institutionnels, cloisonnement par entité, double authentification et gestion centralisée des comptes.',
  },
  {
    numero: '08',
    titre: 'Journal d’audit et traçabilité',
    description:
      'Enregistrement horodaté et inaltérable des validations de paiement, rectifications de notes, émissions ou révocations d’actes et actions critiques.',
  },
  {
    numero: '09',
    titre: 'Calendrier académique',
    description:
      'Pilotage des quadrimestres, sessions ordinaires, sessions de reprise, fenêtres d’inscription pédagogique et dates de publication des résultats.',
  },
  {
    numero: '10',
    titre: 'Communication institutionnelle',
    description:
      'Diffusion d’annonces officielles ciblées par entité ou par profil (étudiants, professeurs, registrariats) et alertes réglementaires en temps réel.',
  },
];

export const LANDING_PROFILES_SHOWCASE: ProfileShowcaseItem[] = [
  {
    id: 'ETUDIANT',
    onglet: 'Étudiant',
    titre: 'Suivi clair de votre parcours universitaire',
    sousTitre: 'Espace personnel · Notes, inscription et documents',
    ecranExemple: 'Mon dossier académique · UEH-2021-FAMV-00101',
    avantages: [
      'Consultation des notes publiées et de la moyenne par unité d’enseignement',
      'Inscription pédagogique guidée avec contrôle des prérequis et crédits',
      'Suivi du statut de vérification du dossier et des frais de scolarité',
      'Accès direct aux relevés officiels, emploi du temps et calendrier d’examens',
    ],
    apercuLignes: [
      { libelle: 'Vérification dossier (Note 3)', valeur: 'Confirmée', etat: 'ok' },
      { libelle: 'Frais de scolarité (Note 5)', valeur: 'Acquittés · 1 500 HTG', etat: 'ok' },
      { libelle: 'Inscription 2025-2026 P1', valeur: '24 crédits validés', etat: 'info' },
      { libelle: 'Moyenne session précédente', valeur: '74,20 / 100 · Assez Bien', etat: 'ok' },
    ],
  },
  {
    id: 'PROFESSEUR',
    onglet: 'Professeur',
    titre: 'Gestion simplifiée des cours, examens et notes',
    sousTitre: 'Espace enseignant · Saisie et encadrement',
    ecranExemple: 'Grille d’évaluation · AGR-204 Physiologie végétale',
    avantages: [
      'Liste nominative et fiches de présence des étudiants inscrits à chaque cours',
      'Saisie rapide des notes d’intra, d’examen final et de reprise',
      'Importation de feuilles Excel avec contrôle de cohérence des bornes 0–100',
      'Suivi des mémoires encadrés et consultation du calendrier des soutenances',
    ],
    apercuLignes: [
      { libelle: 'Cours affectés (2025-2026)', valeur: '3 unités · 128 étudiants', etat: 'info' },
      { libelle: 'Saisie des notes intra', valeur: '100 % complétée', etat: 'ok' },
      { libelle: 'Notes en attente de validation', valeur: '1 groupe à finaliser', etat: 'alerte' },
      { libelle: 'Mémoires en encadrement', valeur: '4 finissants suivis', etat: 'info' },
    ],
  },
  {
    id: 'SECRETARIAT',
    onglet: 'Secrétariat / Registrariat',
    titre: 'Contrôle rigoureux des dossiers et inscriptions',
    sousTitre: 'Registrariat d’entité · Opérations quotidiennes',
    ecranExemple: 'Guichet de scolarité · Vérification & Immatriculation',
    avantages: [
      'Importation et immatriculation rapide des admis depuis admission.ueh.edu.ht',
      'Validation réglementaire du dossier (Note 3) et des bordereaux bancaires (Note 5)',
      'Détection immédiate des doublons de NIF, CIN ou matricules existants',
      'Édition des fiches d’inscription avec photo et listes d’émargement A4',
    ],
    apercuLignes: [
      { libelle: 'Admissions prêtes à immatriculer', valeur: '8 dossiers vérifiés', etat: 'info' },
      { libelle: 'Contrôle doublons NIF/CIN', valeur: '1 alerte à arbitrer', etat: 'alerte' },
      { libelle: 'Bordereaux validés ce mois', valeur: '134 paiements', etat: 'ok' },
      { libelle: 'Fiches A4 générées', valeur: 'Prêtes à l’impression', etat: 'ok' },
    ],
  },
  {
    id: 'DOYEN',
    onglet: 'Doyen',
    titre: 'Pilotage académique et délibérations souveraines',
    sousTitre: 'Décanat d’entité · Qualité et décisions',
    ecranExemple: 'Commission de délibération · Promotion Spécialité 2',
    avantages: [
      'Lancement et validation des délibérations selon les seuils propres à la faculté',
      'Arbitrage des cas limites (moyennes à 0,1 point du seuil, reprises multiples)',
      'Supervision de la publication officielle des résultats et des jurys de mémoire',
      'Personnalisation de l’identité de l’entité (logo, sceau, coordonnées sur les actes)',
    ],
    apercuLignes: [
      { libelle: 'Taux de réussite cohorte', valeur: '78,6 % (session P2)', etat: 'ok' },
      { libelle: 'Dossiers cas limites', valeur: '4 dossiers à examiner', etat: 'alerte' },
      { libelle: 'Soutenances programmées', valeur: '12 jurys validés', etat: 'info' },
      { libelle: 'Actes visés par le Décanat', valeur: 'Signature conforme', etat: 'ok' },
    ],
  },
  {
    id: 'ADMIN',
    onglet: 'Administrateur / DReg',
    titre: 'Gouvernance centrale, sécurité et homogénéité UEH',
    sousTitre: 'Rectorat & Direction du Bureau du Registraire',
    ecranExemple: 'Supervision inter-entités · Audit & Configuration générale',
    avantages: [
      'Vue consolidée sur toutes les entités pilotes (FAMV, FLA, IERAH/ISSERS, FASCH)',
      'Délivrance, registre national et révocation sécurisée des actes académiques',
      'Matrice RBAC des permissions par profil et surveillance complète du journal d’audit',
      'Configuration globale de la plateforme, bannières officielles et mode maintenance',
    ],
    apercuLignes: [
      { libelle: 'Entités connectées', valeur: '4 entités pilotes actives', etat: 'ok' },
      { libelle: 'Journal d’audit immuable', valeur: 'Traçabilité 100 % active', etat: 'ok' },
      { libelle: 'Actes officiels homologués', valeur: 'Registre QR synchronisé', etat: 'info' },
      { libelle: 'Règles Notes 3 & 5', valeur: 'Appliquées globalement', etat: 'ok' },
    ],
  },
];

export const LANDING_STEPS = [
  {
    etape: '01',
    titre: 'Admission importée',
    detail: 'Récupération des lauréats depuis admission.ueh.edu.ht et création du matricule UEH.',
  },
  {
    etape: '02',
    titre: 'Vérification du dossier',
    detail: 'Contrôle des pièces d’identité (NIF/CIN) et validation réglementaire (Note 3).',
  },
  {
    etape: '03',
    titre: 'Inscription pédagogique',
    detail: 'Acquittement des frais (Note 5), puis sélection des cours obligatoires et optionnels.',
  },
  {
    etape: '04',
    titre: 'Notes et délibérations',
    detail: 'Saisie contrôlée, calcul automatique des moyennes/crédits et décision du jury.',
  },
  {
    etape: '05',
    titre: 'Acte académique',
    detail: 'Édition A4 du relevé, attestation ou diplôme muni d’un code QR vérifiable.',
  },
];

export const LANDING_SECURITY_ITEMS = [
  {
    titre: 'Contrôle d’accès par rôle (RBAC)',
    description:
      'Chaque profil (étudiant, professeur, secrétariat, doyen, registraire, auditeur, administrateur) n’accède qu’aux écrans et actions autorisés.',
  },
  {
    titre: 'Double authentification (2FA)',
    description:
      'Vérification en deux étapes requise pour les comptes sensibles de direction, d’audit et d’administration système.',
  },
  {
    titre: 'Journal d’audit horodaté',
    description:
      'Toute validation de paiement, modification de note (avec motif obligatoire) ou émission d’acte est consignée de façon traçable.',
  },
  {
    titre: 'Actes vérifiables par QR code',
    description:
      'Chaque document officiel comporte un numéro de série unique permettant de confirmer son authenticité ou sa révocation en ligne.',
  },
  {
    titre: 'Verrous réglementaires natifs',
    description:
      'L’architecture bloque automatiquement les paiements sans vérification préalable (Note 3) et les inscriptions sans acquittement (Note 5).',
  },
  {
    titre: 'Confidentialité des dossiers',
    description:
      'Les données personnelles et académiques sont cloisonnées par entité et protégées contre les exports non autorisés.',
  },
];

export const LANDING_FAQ_ITEMS: LandingFaqItem[] = [
  {
    id: 'faq-1',
    question: 'Comment accéder à mon espace GP7 Web pour la première fois ?',
    reponse:
      'Cliquez sur le bouton « Se connecter » en haut de la page, puis saisissez votre code étudiant UEH (ex. UEH-2021-FAMV-00101), votre NIF, votre CIN ou votre courriel institutionnel. Dans l’environnement de démonstration, vous pouvez également ouvrir un espace en un clic grâce aux 7 cartes d’accès par profil.',
  },
  {
    id: 'faq-2',
    question: 'Quel est le format officiel du code étudiant dans GP7 Web ?',
    reponse:
      'Le matricule normalisé suit par défaut le format UEH-AAAA-ENT-NNNNN (par exemple UEH-2021-FAMV-00101), où AAAA correspond à l’année de promotion, ENT au sigle de l’entité et NNNNN au numéro séquentiel unique.',
  },
  {
    id: 'faq-3',
    question: 'Pourquoi mon inscription pédagogique est-elle parfois bloquée ?',
    reponse:
      'Conformément aux notes réglementaires du cahier des charges, trois conditions doivent être réunies : le dossier administratif doit avoir été vérifié (Note 3), les frais de scolarité doivent être acquittés (Note 5) et les conditions académiques de passage doivent être remplies.',
  },
  {
    id: 'faq-4',
    question: 'Comment sont calculées les décisions entre entités Cohorte et Crédit ?',
    reponse:
      'La FAMV et la FLA fonctionnent en régime Cohorte avec moyenne de passage propre (65/100 à la FAMV, 60/100 à la FLA). L’IERAH/ISSERS et la FASCH appliquent un régime par Crédits, incluant le suivi du nombre de cours réussis en spécialité et, à la FASCH, la règle stricte des 3 reprises maximum par cours.',
  },
  {
    id: 'faq-5',
    question: 'Un employeur ou une université étrangère peut-il vérifier un diplôme UEH ?',
    reponse:
      'Oui. La section « Vérifier un acte » disponible directement sur cette page publique permet de saisir le numéro de série ou le code QR figurant sur tout relevé, attestation ou diplôme émis par GP7 Web afin d’en confirmer instantanément la validité.',
  },
  {
    id: 'faq-6',
    question: 'Que faire en cas d’oubli de mot de passe ou de blocage 2FA ?',
    reponse:
      'Depuis l’écran de connexion, utilisez le lien « Mot de passe oublié ? » pour initier une procédure de réinitialisation par courriel institutionnel, ou adressez-vous au secrétariat de votre entité muni d’une pièce d’identité valide.',
  },
  {
    id: 'faq-7',
    question: 'Comment sont gérés les transferts, congés ou demandes d’équivalence ?',
    reponse:
      'Le module « Mouvements académiques » permet d’enregistrer les congés d’études, demandes d’équivalence de crédits, réouvertures de dossier et transferts inter-entités avec instruction par le secrétariat et validation par le Décanat ou la DReg.',
  },
  {
    id: 'faq-8',
    question: 'Les modifications de notes sont-elles autorisées après la saisie initiale ?',
    reponse:
      'Toute rectification d’une note déjà enregistrée requiert un profil habilité et la saisie obligatoire d’un motif officiel. L’ancienne valeur, la nouvelle valeur, l’auteur et l’horodatage sont conservés de manière permanente dans le journal d’audit.',
  },
];

export const LANDING_HELP_GUIDES = [
  {
    id: 'guide',
    titre: 'Guide d’utilisation GP7 Web',
    badge: 'Manuel complet',
    resume:
      'Parcourez les procédures officielles : immatriculation, notes 3 et 5, saisie des évaluations et délibérations.',
    etapes: [
      '1. Immatriculation : importez les candidats admis depuis admission.ueh.edu.ht ou créez manuellement un dossier étudiant contrôlé.',
      '2. Contrôle réglementaire (Note 3 & Note 5) : vérifiez les pièces NIF/CIN avant d’autoriser la validation des bordereaux BNC ou Sogebank.',
      '3. Inscription pédagogique : sélectionnez le programme, les cours obligatoires et les unités optionnelles dans le respect du plafond de crédits.',
      '4. Évaluations et délibérations : saisissez ou importez les notes, puis exécutez le calcul automatique des décisions selon le règlement de l’entité.',
      '5. Actes et impression A4 : générez relevés, attestations et diplômes avec QR code vérifiable.',
    ],
  },
  {
    id: 'tutoriels',
    titre: 'Tutoriels courts par tâche',
    badge: '4 fiches pratiques',
    resume:
      'Des pas-à-pas synthétiques pour accomplir les opérations les plus fréquentes en moins de deux minutes.',
    etapes: [
      'Tutoriel A — Vérifier un dossier et valider un paiement : Accédez à « Vérification de dossier », recherchez par code étudiant/NIF, confirmez la Note 3 puis validez le bordereau dans « Paiements ».',
      'Tutoriel B — Simuler et valider une délibération : Dans « Délibérations & décisions », filtrez la promotion, inspectez les cas limites (ex. 59,90 ou 29 crédits) et publiez le procès-verbal.',
      'Tutoriel C — Émettre un acte avec QR code : Ouvrez « Génération des actes », choisissez l’étudiant et le modèle (Relevé, Attestation, Diplôme), prévisualisez en A4 puis imprimez en PDF.',
      'Tutoriel D — Ajouter un étudiant manuellement : Depuis « Dossiers étudiants », cliquez sur « Nouvel étudiant », renseignez l’état civil et vérifiez l’absence de doublon NIF/CIN.',
    ],
  },
  {
    id: 'centre_aide',
    titre: 'Centre d’aide et règlement',
    badge: 'Base de connaissances',
    resume:
      'Réponses détaillées sur les règles académiques de la FAMV, FLA, IERAH/ISSERS et FASCH.',
    etapes: [
      'FAMV (Cohorte) : 3 ans propédeutique + 2 ans spécialité (6 options). Succès à M ≥ 65, reprise entre 60 et 65, échec en dessous de 60.',
      'FLA (Cohorte) : 2 ans propédeutique + 2 ans spécialité (2 options). Succès à M ≥ 60, reprise entre 40 et 60, échec en dessous de 40.',
      'IERAH/ISSERS (Crédit) : Niveau 1 (M ≥ 60) puis spécialité (4 à 7 cours réussis). Reprise entre 55 et 60 ; échec si moins de 50 % de réussite après reprise.',
      'FASCH (Crédit) : Niveau préparatoire (8 cours à M ≥ 60), puis 30 crédits par niveau de spécialité. Limite stricte de 3 reprises par cours.',
    ],
  },
];

export const LANDING_LEGAL_DOCS: Record<LegalDocItem['id'], LegalDocItem> = {
  mentions: {
    id: 'mentions',
    titre: 'Mentions légales',
    sousTitre: 'Éditeur officiel et gouvernance de la plateforme GP7 Web',
    sections: [
      {
        titre: 'Éditeur de la plateforme',
        contenu:
          'GP7 Web est le système intégré de gestion académique de la Direction du Bureau du Registraire (DReg) de l’Université d’État d’Haïti (UEH).',
      },
      {
        titre: 'Direction de publication',
        contenu:
          'Direction du Bureau du Registraire (DReg) en coordination avec les Décanats des entités pilotes (FAMV, FLA, IERAH/ISSERS, FASCH) et la Direction de l’Informatique.',
      },
      {
        titre: 'Environnement de démonstration',
        contenu:
          'Les coordonnées publiques, actualités de démonstration et dossiers d’exemple présents dans cette version sont destinés à la validation fonctionnelle du cahier des charges GP7 Web.',
      },
    ],
  },
  confidentialite: {
    id: 'confidentialite',
    titre: 'Politique de confidentialité',
    sousTitre: 'Protection des dossiers académiques et des données personnelles',
    sections: [
      {
        titre: 'Collecte et finalité',
        contenu:
          'Les données d’état civil (nom, prénom, NIF, CIN, date de naissance) et les résultats académiques sont traités exclusivement pour la gestion de la scolarité, les délibérations et la délivrance des actes universitaires.',
      },
      {
        titre: 'Accès restreint et traçabilité',
        contenu:
          'L’accès aux données personnelles est strictement cloisonné selon le profil et l’entité d’affectation. Toute consultation sensible, modification de note ou émission d’acte est journalisée.',
      },
      {
        titre: 'Droits des usagers',
        contenu:
          'Tout étudiant ou membre du personnel peut demander la rectification d’une erreur matérielle de son dossier auprès du registrariat de son entité ou de la DReg.',
      },
    ],
  },
  conditions: {
    id: 'conditions',
    titre: 'Conditions d’utilisation',
    sousTitre: 'Règles d’usage des espaces authentifiés et du service de vérification',
    sections: [
      {
        titre: 'Usage des identifiants',
        contenu:
          'Les identifiants de connexion et codes 2FA sont strictement personnels. Tout utilisateur est responsable des opérations enregistrées sous sa session.',
      },
      {
        titre: 'Authenticité des actes',
        contenu:
          'Le module public de vérification permet uniquement de contrôler la validité d’un document déjà délivré par l’UEH à l’aide de son numéro de série ou de son code QR.',
      },
    ],
  },
  accessibilite: {
    id: 'accessibilite',
    titre: 'Déclaration d’accessibilité',
    sousTitre: 'Engagement d’accessibilité numérique pour toute la communauté UEH',
    sections: [
      {
        titre: 'Conformité ergonomique',
        contenu:
          'GP7 Web respecte les contrastes AA en modes clair et sombre, la navigation complète au clavier (focus visible, fermeture par Échap), la hiérarchie sémantique des titres et le respect de la préférence système « réduire les animations » (prefers-reduced-motion).',
      },
      {
        titre: 'Signalement',
        contenu:
          'Si vous rencontrez un obstacle d’accessibilité sur un écran ou un document imprimable, contactez l’assistance DReg via le formulaire de contact.',
      },
    ],
  },
  plan: {
    id: 'plan',
    titre: 'Plan du site public GP7 Web',
    sousTitre: 'Accès rapide à toutes les rubriques et services publics',
    sections: [
      {
        titre: 'Présentation et fonctionnalités',
        contenu:
          'Accueil (#accueil) · Fonctionnalités (#fonctionnalites) · Espaces par profil (#profils) · Moteur de règles (#moteur-regles) · Entités pilotes (#entites) · Parcours en 5 étapes (#comment-ca-marche).',
      },
      {
        titre: 'Services en ligne et informations',
        contenu:
          'Vérifier un acte académique (#verifier-acte) · Sécurité et confidentialité (#securite) · Actualités (#actualites) · Calendrier académique (#calendrier) · Aide (#aide) · FAQ (#faq) · Contact (#contact).',
      },
    ],
  },
};
