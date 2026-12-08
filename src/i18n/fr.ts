// Dictionnaire centralisé en français pour toute l'interface GP7 Web (DReg - UEH)
import {
  AcademicDecision,
  ActType,
  ModuleId,
  StudentStatus,
  UserRole,
} from '../types/academic';

export const FR = {
  app: {
    nom: 'GP7 Web',
    institution: "Université d'État d'Haïti",
    direction: 'Direction du Bureau du Registraire (DReg)',
    republique: "RÉPUBLIQUE D'HAÏTI",
    devise: "Liberté · Égalité · Fraternité",
    portailAdmission: 'admission.ueh.edu.ht',
    versionLabel: 'Plateforme académique officielle',
  },
  groupesMenu: {
    PILOTAGE: 'Pilotage',
    SCOLARITE: 'Scolarité et étudiants',
    ENSEIGNEMENT: 'Enseignement',
    EVALUATIONS: 'Évaluations',
    ACTES: 'Actes académiques',
    FINANCES: 'Finances',
    ADMINISTRATION: 'Administration',
  },
  modules: {
    dashboard: {
      titre: 'Tableau de bord',
      description: 'Synthèse opérationnelle, indicateurs clés et tâches prioritaires du registraire.',
    },
    statistics: {
      titre: 'Statistiques et rapports',
      description: 'Rapports décisionnels par entité, programme, période, cours et sexe.',
    },
    admissions: {
      titre: 'Concours et admissions',
      description: 'Gestion complète des candidatures (max 3), pièces justificatives, salles d’examen, résultats de concours et immatriculation GP7.',
    },
    students: {
      titre: 'Dossiers étudiants',
      description: 'Annuaire complet, détection de doublons et dossier académique 360°.',
    },
    enrollment: {
      titre: 'Inscription pédagogique',
      description: 'Assistant guidé d’immatriculation, choix de programme, cours obligatoires et optionnels.',
    },
    verification: {
      titre: 'Vérification de dossier',
      description: 'Contrôle rapide par code étudiant, NIF ou CIN avant acquittement ou inscription.',
    },
    statuses: {
      titre: 'Statuts et parcours',
      description: 'Suivi des dossiers ouverts, fermés, reprises, abandons et promotions en masse.',
    },
    movements: {
      titre: 'Mouvements académiques',
      description: 'Transferts inter-entités, équivalences, congés d’études, reprises et abandons.',
    },
    structure: {
      titre: 'Structure académique',
      description: 'Entités, départements, programmes propédeutiques, spécialités, options et niveaux.',
    },
    courses: {
      titre: 'Cours et unités',
      description: 'Catalogue des cours obligatoires et optionnels, crédits, coefficients et prérequis.',
    },
    calendar: {
      titre: 'Calendrier et périodes',
      description: 'Gestion des sessions, quadrimestres, fenêtres d’inscription et publication des résultats.',
    },
    timetable: {
      titre: 'Emplois du temps et salles',
      description: 'Planification hebdomadaire des cours et affectation des salles d’enseignement.',
    },
    professors: {
      titre: 'Affectation professeurs',
      description: 'Corps enseignant, attribution aux unités d’enseignement et suivi des charges.',
    },
    exams: {
      titre: 'Programmation des examens',
      description: 'Calendrier des épreuves ordinaires et de reprise, salles et surveillance.',
    },
    grades: {
      titre: 'Saisie et import des notes',
      description: 'Grille de saisie contrôlée, modification justifiée et importation de fichiers Excel.',
    },
    assignments: {
      titre: 'Devoirs et travaux pratiques',
      description: 'Création de devoirs par cours, remise en ligne par les étudiants, correction et notation.',
    },
    deliberations: {
      titre: 'Délibérations, palmarès et GPA',
      description: 'Calcul automatique selon les règlements intérieurs, classement GPA, tableau d’honneur et passage.',
    },
    theses: {
      titre: 'Mémoires et soutenances',
      description: 'Encadrement, composition des jurys et procès-verbaux de soutenance.',
    },
    acts_generator: {
      titre: 'Génération des actes',
      description: 'Édition paramétrable des relevés de notes, attestations, certificats et diplômes.',
    },
    acts_registry: {
      titre: 'Registre et vérification QR',
      description: 'Registre officiel des actes délivrés et contrôle d’authenticité par code QR.',
    },
    printable_sheets: {
      titre: 'Cartes, fiches et listes imprimables',
      description: 'Cartes étudiantes QR, fiches d’inscription avec photo, fiches de paiement et listes réglementaires.',
    },
    payments: {
      titre: 'Paiements de scolarité',
      description: 'Validation bancaire ou règlement numérique local (MonCash / NatCash) après contrôle du dossier.',
    },
    library: {
      titre: 'Bibliothèque et ressources',
      description: 'Catalogue des ouvrages, supports de cours, mémoires archivés et suivi des emprunts.',
    },
    articles: {
      titre: 'Publications et revue académique',
      description: 'Articles scientifiques, notes pédagogiques, comité éditorial et commentaires modérés.',
    },
    users: {
      titre: 'Utilisateurs et permissions',
      description: 'Gestion des comptes et matrice des droits d’accès par profil et entité.',
    },
    constants: {
      titre: 'Paramétrage des entités',
      description: 'Personnalisation visuelle (logo, coordonnées), seuils réglementaires et format du code étudiant.',
    },
    platform_config: {
      titre: 'Configuration générale (Superuser)',
      description: 'Gouvernance globale de la plateforme GP7 Web, marque UEH, sécurité, bannières et maintenance.',
    },
    audit: {
      titre: 'Journal d’audit',
      description: 'Traçabilité complète des validations, modifications de notes, rapports et comptes.',
    },
    communication: {
      titre: 'Communication',
      description: 'Annonces officielles et notifications ciblées aux étudiants et enseignants.',
    },
    imports_exports: {
      titre: 'Imports et admission UEH',
      description: 'Synchronisation avec admission.ueh.edu.ht et exports réglementaires.',
    },
    settings_help: {
      titre: 'Paramètres et guide',
      description: 'Sécurité, personnalisation des entités, réinitialisation et manuel d’utilisation.',
    },
    profile: {
      titre: 'Mon profil',
      description: 'Photo de profil, informations personnelles, sécurité du compte et gestion de session.',
    },
    candidat_intro: {
      titre: 'Introductions',
      description: 'Consignes, validation en deux étapes et préparation des documents numériques d’admission.',
    },
    candidat_profil: {
      titre: 'Mon Profil',
      description: 'Renseignements personnels, coordonnées, parcours scolaire, pièces justificatives et récapitulatif.',
    },
    candidat_inscriptions: {
      titre: 'Mes Inscriptions',
      description: 'Choix des entités (max 3), soumission de candidature au concours et suivi des dossiers.',
    },
    candidat_resultats: {
      titre: 'Mes Résultats',
      description: 'Consultation des résultats publiés du concours d’admission UEH.',
    },
  } satisfies Record<ModuleId, { titre: string; description: string }>,
  roles: {
    ADMIN: 'Superuser (Admin système)',
    REGISTRAIRE_CENTRAL: 'Registraire central (DReg)',
    DOYEN: 'Doyen / Directeur d’entité',
    SECRETARIAT: 'Secrétariat / Registrariat entité',
    PROFESSEUR: 'Professeur',
    ETUDIANT: 'Étudiant',
    CANDIDAT: 'Candidat à l’admission',
    AUDITEUR: 'Auditeur (lecture seule)',
  } satisfies Record<UserRole, string>,
  rolesEditoriaux: {
    LECTEUR: 'Lecteur',
    AUTEUR: 'Auteur',
    EDITEUR: 'Éditeur en chef',
  },
  modesPaiement: {
    BANQUE_BNC: 'Bordereau BNC',
    SOGEBANK: 'Bordereau Sogebank',
    CAISSE_UEH: 'Caisse UEH',
    VIREMENT: 'Virement bancaire',
    MONCASH: 'MonCash (Digicel)',
    NATCASH: 'NatCash (Natcom)',
  },
  statutsEtudiant: {
    EN_COURS: 'Études en cours',
    DOSSIER_OUVERT: 'Dossier ouvert',
    REPRISE: 'En reprise',
    ECHEC: 'En échec',
    DOSSIER_FERME: 'Dossier fermé',
    ABANDON: 'Abandon',
    CONGE: 'Congé académique',
    DIPLOME: 'Diplômé',
  } satisfies Record<StudentStatus, string>,
  decisions: {
    SUCCES: 'Succès / Admis',
    REPRISE: 'Reprise requise',
    ECHEC: 'Échec',
    MEMOIRE_ELIGIBLE: 'Admis en phase de mémoire',
    DOSSIER_FERME: 'Dossier fermé (règlement)',
    EN_ATTENTE: 'En attente de délibération',
  } satisfies Record<AcademicDecision, string>,
  actes: {
    RELEVE_NOTES: 'Relevé de notes officiel',
    DIPLOME: 'Diplôme universitaire',
    ATTESTATION_REUSSITE: 'Attestation de réussite',
    ATTESTATION_FREQUENTATION: 'Attestation de fréquentation',
    CERTIFICAT_ETUDES: 'Certificat d’études universitaires',
  } satisfies Record<ActType, string>,
  actions: {
    rechercher: 'Rechercher',
    exporterExcel: 'Exporter Excel',
    exporterPdf: 'Imprimer / PDF',
    enregistrer: 'Enregistrer',
    annuler: 'Annuler',
    valider: 'Valider',
    modifier: 'Modifier',
    reinitialiser: 'Réinitialiser',
    voirDossier: 'Voir le dossier',
    imprimer: 'Imprimer',
  },
  reglesNotes: {
    note1:
      'Accès bloqué : l’inscription aux programmes et aux cours exige le respect des conditions de passage et l’acquittement préalable des frais de scolarité.',
    note2:
      'La modification des choix de cours reste autorisée uniquement pendant la fenêtre officielle définie au calendrier académique.',
    note3:
      'Vérification réglementaire effectuée par code étudiant, NIF ou CIN.',
    note4:
      'Consultation autorisée pour l’étudiant : l’impression officielle du relevé de notes est réservée au personnel du registrariat.',
    note5:
      'Ordre obligatoire : la vérification du dossier et des conditions de passage doit précéder toute validation d’acquittement des frais.',
    note6:
      'Périmètre professeur : accès strictement limité aux étudiants inscrits à vos cours pour la période sélectionnée.',
    note7:
      'Toute modification d’une note validée requiert un motif officiel et génère une trace horodatée dans le journal d’audit.',
    note8:
      'Confidentialité étudiant : seules vos propres notes, décisions et procès-verbaux sont accessibles.',
    note10:
      'Modèle paramétrable : le format unifié définitif et les textes réglementaires seront ajustés selon les directives finales de la DReg.',
  },
};
