// Configuration centralisée de la navigation mobile inférieure par rôle (modifiable facilement)
import { ModuleId, UserRole } from '../types/academic';

export interface MobileNavSlotConfig {
  moduleId: ModuleId;
  label: string;
  /** Clé optionnelle pour afficher un badge compteur sur l'icône */
  badgeSource?: 'pendingPayments' | 'pendingAdmissions' | 'unreadNotifs';
}

/**
 * 4 liens principaux affichés dans la barre inférieure mobile selon le rôle actif.
 * Le 5e emplacement est toujours réservé au bouton « Plus ».
 */
export const MOBILE_BOTTOM_NAV_BY_ROLE: Record<UserRole, MobileNavSlotConfig[]> = {
  ADMIN: [
    { moduleId: 'dashboard', label: 'Accueil' },
    { moduleId: 'students', label: 'Étudiants' },
    { moduleId: 'users', label: 'Utilisateurs' },
    { moduleId: 'audit', label: 'Audit' },
  ],
  REGISTRAIRE_CENTRAL: [
    { moduleId: 'dashboard', label: 'Accueil' },
    { moduleId: 'students', label: 'Étudiants' },
    { moduleId: 'acts_generator', label: 'Actes' },
    { moduleId: 'statistics', label: 'Rapports' },
  ],
  DOYEN: [
    { moduleId: 'dashboard', label: 'Accueil' },
    { moduleId: 'deliberations', label: 'Délibérations' },
    { moduleId: 'statistics', label: 'Rapports' },
    { moduleId: 'students', label: 'Étudiants' },
  ],
  SECRETARIAT: [
    { moduleId: 'dashboard', label: 'Accueil' },
    { moduleId: 'enrollment', label: 'Inscriptions' },
    { moduleId: 'students', label: 'Étudiants' },
    { moduleId: 'payments', label: 'Paiements', badgeSource: 'pendingPayments' },
  ],
  PROFESSEUR: [
    { moduleId: 'dashboard', label: 'Accueil' },
    { moduleId: 'courses', label: 'Mes cours' },
    { moduleId: 'grades', label: 'Notes' },
    { moduleId: 'students', label: 'Mes étudiants' },
  ],
  ETUDIANT: [
    { moduleId: 'dashboard', label: 'Accueil' },
    { moduleId: 'grades', label: 'Mes notes' },
    { moduleId: 'enrollment', label: 'Inscription' },
    { moduleId: 'students', label: 'Mon dossier' },
  ],
  CANDIDAT: [
    { moduleId: 'candidat_intro', label: 'Intro' },
    { moduleId: 'candidat_profil', label: 'Mon Profil' },
    { moduleId: 'candidat_inscriptions', label: 'Inscriptions' },
    { moduleId: 'candidat_resultats', label: 'Résultats' },
  ],
  AUDITEUR: [
    { moduleId: 'dashboard', label: 'Accueil' },
    { moduleId: 'audit', label: 'Audit' },
    { moduleId: 'statistics', label: 'Rapports' },
    { moduleId: 'students', label: 'Étudiants' },
  ],
};
