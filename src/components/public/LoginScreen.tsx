// Écran de connexion institutionnel GP7 Web en deux colonnes (Connexion, 2FA simulée, Mot de passe oublié, 7 accès de démonstration)
import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MailCheck,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { FR } from '../../i18n/fr';
import { EntityCode, ScopeEntity, UserAccount, UserRole } from '../../types/academic';
import { OfficialSealSvg } from '../ui/OfficialGraphics';
import { Modal } from '../ui/CommonUI';

const DEMO_ROLES_ORDER: Array<{
  role: UserRole;
  badge: string;
  scopeHint: string;
}> = [
  { role: 'ADMIN', badge: 'Superuser', scopeHint: 'Toutes entités' },
  { role: 'REGISTRAIRE_CENTRAL', badge: 'DReg Centrale', scopeHint: 'UEH National' },
  { role: 'DOYEN', badge: 'Décanat', scopeHint: 'FAMV · Damien' },
  { role: 'SECRETARIAT', badge: 'Registrariat', scopeHint: 'Scolarité FAMV' },
  { role: 'PROFESSEUR', badge: 'Enseignant', scopeHint: 'Notes & cours' },
  { role: 'ETUDIANT', badge: 'Étudiant', scopeHint: 'Scolarité & notes' },
  { role: 'CANDIDAT', badge: 'Candidat admission', scopeHint: 'Non rattaché · 4 rubriques' },
  { role: 'AUDITEUR', badge: 'Audit interne', scopeHint: 'Lecture seule' },
];

export const LoginScreen: React.FC = () => {
  const {
    db,
    darkMode,
    toggleDarkMode,
    openPublicLanding,
    authenticateCredentials,
    completeFirstLoginPasswordChange,
    completeTwoFactorLogin,
    authenticateWithGoogle,
    quickDemoLogin,
    loginInitialMode,
    activeInviteToken,
    clearInviteToken,
    verifyInviteToken,
    acceptInviteToken,
    activeEmailVerifyToken,
    openEmailVerification,
    clearEmailVerifyToken,
    registerCandidateAccount,
    verifyCandidateEmailToken,
    resendCandidateVerification,
  } = useGP7();

  const [mode, setMode] = useState<
    | 'login'
    | 'register'
    | 'email_verify'
    | '2fa'
    | 'forgot'
    | 'first_login_reset'
    | 'invite_activate'
  >(() =>
    activeEmailVerifyToken
      ? 'email_verify'
      : activeInviteToken
        ? 'invite_activate'
        : loginInitialMode || 'login'
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendInfoMsg, setResendInfoMsg] = useState('');
  const [resendPreviewToken, setResendPreviewToken] = useState('');

  // État inscription candidat (uniquement Prénom, Nom, Email, Mot de passe, Confirmer, Termes)
  const [regPrenom, setRegPrenom] = useState('');
  const [regNom, setRegNom] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAcceptTerms, setRegAcceptTerms] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [regResult, setRegResult] = useState<{
    email: string;
    emailSent?: boolean;
    previewToken?: string;
    message: string;
  } | null>(null);

  // État vérification courriel par lien
  const [emailVerifyStatus, setEmailVerifyStatus] = useState<'checking' | 'error' | 'done'>(
    'checking'
  );
  const [emailVerifyMessage, setEmailVerifyMessage] = useState('');
  const [emailVerifyResendInput, setEmailVerifyResendInput] = useState('');

  // État activation par lien d'invitation email
  const [inviteChecking, setInviteChecking] = useState(false);
  const [inviteValidError, setInviteValidError] = useState('');
  const [inviteDetails, setInviteDetails] = useState<{
    id: string;
    email: string;
    nomComplet: string;
    role: UserRole;
    entityId: ScopeEntity;
    titrePoste?: string;
    expiresAt: string;
  } | null>(null);
  const [inviteName, setInviteName] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [inviteConfirmPassword, setInviteConfirmPassword] = useState('');
  const [showInvitePassword, setShowInvitePassword] = useState(false);
  const [showInviteConfirmPassword, setShowInviteConfirmPassword] = useState(false);
  const [inviteSubmitError, setInviteSubmitError] = useState('');

  useEffect(() => {
    if (!activeInviteToken) return;
    let cancelled = false;
    setMode('invite_activate');
    setInviteChecking(true);
    setInviteValidError('');
    setInviteSubmitError('');
    setInvitePassword('');
    setInviteConfirmPassword('');

    void verifyInviteToken(activeInviteToken).then((res) => {
      if (cancelled) return;
      setInviteChecking(false);
      if (!res.valid || !res.invitation) {
        setInviteDetails(null);
        setInviteValidError(
          res.detail || 'Ce lien d’invitation n’est plus valide ou a expiré.'
        );
        return;
      }
      setInviteDetails(res.invitation);
      setInviteName(res.invitation.nomComplet || '');
    });

    return () => {
      cancelled = true;
    };
  }, [activeInviteToken]);

  useEffect(() => {
    if (activeEmailVerifyToken || activeInviteToken) return;
    setMode(loginInitialMode || 'login');
  }, [loginInitialMode, activeEmailVerifyToken, activeInviteToken]);

  useEffect(() => {
    if (!activeEmailVerifyToken) return;
    let cancelled = false;
    setMode('email_verify');
    setEmailVerifyStatus('checking');
    setEmailVerifyMessage('');
    setResendInfoMsg('');
    setResendPreviewToken('');

    void verifyCandidateEmailToken(activeEmailVerifyToken).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setEmailVerifyStatus('done');
        setEmailVerifyMessage(res.message || 'Adresse e-mail confirmée.');
      } else {
        setEmailVerifyStatus('error');
        setEmailVerifyMessage(
          res.message || 'Ce lien de confirmation est invalide ou a expiré.'
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeEmailVerifyToken]);

  // État changement de mot de passe obligatoire à la 1re connexion
  const [pendingResetUser, setPendingResetUser] = useState<UserAccount | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showFirstNewPassword, setShowFirstNewPassword] = useState(false);
  const [showFirstConfirmPassword, setShowFirstConfirmPassword] = useState(false);
  const [resetError, setResetError] = useState('');

  // État 2FA simulée
  const [pending2FAUser, setPending2FAUser] = useState<UserAccount | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');

  // État mot de passe oublié simulé
  const [forgotInput, setForgotInput] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // État connexion Google simulée
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleOtherMode, setGoogleOtherMode] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [googleNameInput, setGoogleNameInput] = useState('');
  const [googleFallbackRole, setGoogleFallbackRole] = useState<UserRole>('ETUDIANT');
  const [googleFallbackEntity, setGoogleFallbackEntity] = useState<EntityCode>(
    () => Object.keys(db.entityConfigs)[0] || 'FAMV'
  );
  const [googleError, setGoogleError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setUnverifiedEmail('');
    setResendInfoMsg('');
    setResendPreviewToken('');
    if (!identifier.trim() || !password.trim()) {
      setErrorMsg(
        'Veuillez renseigner votre identifiant (code étudiant, NIF, CIN ou courriel) et votre mot de passe.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await authenticateCredentials({
        identifier,
        password,
        remember: rememberMe,
      });

      if (!res.ok) {
        setErrorMsg(res.message || 'Identifiants invalides.');
        if (res.needsEmailVerification && res.unverifiedEmail) {
          setUnverifiedEmail(res.unverifiedEmail);
        }
        return;
      }

      if (res.requiresPasswordChange && res.user) {
        setPendingResetUser(res.user);
        setNewPassword('');
        setConfirmPassword('');
        setResetError('');
        setMode('first_login_reset');
        return;
      }

      if (res.requires2FA && res.user) {
        setPending2FAUser(res.user);
        setOtpCode('');
        setOtpError('');
        setMode('2fa');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const passwordCriteria = [
    {
      id: 'length',
      label: 'Au moins 8 caractères',
      met: regPassword.length >= 8,
    },
    {
      id: 'upper',
      label: 'Une lettre majuscule (A–Z)',
      met: /[A-Z]/.test(regPassword),
    },
    {
      id: 'lower',
      label: 'Une lettre minuscule (a–z)',
      met: /[a-z]/.test(regPassword),
    },
    {
      id: 'digit',
      label: 'Un chiffre (0–9)',
      met: /\d/.test(regPassword),
    },
    {
      id: 'special',
      label: 'Un caractère spécial (!@#$…)',
      met: /[^A-Za-z0-9\s]/.test(regPassword),
    },
  ];
  const passwordMetCount = passwordCriteria.filter((c) => c.met).length;
  const passwordStrength =
    regPassword.length === 0
      ? {
          label: 'Non saisi',
          widthPercent: 0,
          barClass: 'bg-slate-200 dark:bg-slate-800',
          textClass: 'text-[#64748B] dark:text-slate-400',
        }
      : passwordMetCount <= 2
        ? {
            label: 'Faible',
            widthPercent: 33,
            barClass: 'bg-[#C8102E]',
            textClass: 'text-[#C8102E] dark:text-rose-400',
          }
        : passwordMetCount < 5
          ? {
              label: 'Moyen',
              widthPercent: 66,
              barClass: 'bg-[#D97706]',
              textClass: 'text-[#B45309] dark:text-amber-300',
            }
          : {
              label: 'Fort',
              widthPercent: 100,
              barClass: 'bg-[#0E9F6E]',
              textClass: 'text-[#0E9F6E] dark:text-emerald-400',
            };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setResendInfoMsg('');
    if (!regPrenom.trim() || !regNom.trim()) {
      setRegError('Veuillez indiquer votre prénom et votre nom.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setRegError('Format requis: exemple@domaine.com');
      return;
    }
    if (passwordMetCount < 5) {
      setRegError(
        'Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial.'
      );
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Les deux saisies du mot de passe ne correspondent pas.');
      return;
    }
    if (!regAcceptTerms) {
      setRegError('Veuillez cocher « J’accepte les termes et conditions » pour continuer.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await registerCandidateAccount({
        prenom: regPrenom,
        nom: regNom,
        email: regEmail,
        password: regPassword,
        acceptTerms: regAcceptTerms,
      });
      if (!res.ok) {
        setRegError(res.message);
        return;
      }
      setRegResult({
        email: res.email || regEmail.trim().toLowerCase(),
        emailSent: res.emailSent,
        previewToken: res.previewToken,
        message: res.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async (targetEmail: string) => {
    setResendInfoMsg('');
    setResendPreviewToken('');
    setIsLoading(true);
    try {
      const res = await resendCandidateVerification(targetEmail);
      setResendInfoMsg(res.message);
      if (res.previewToken) {
        setResendPreviewToken(res.previewToken);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitFirstLoginReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingResetUser) return;
    setResetError('');
    if (newPassword.trim() !== confirmPassword.trim()) {
      setResetError('Les deux saisies du nouveau mot de passe ne correspondent pas.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await completeFirstLoginPasswordChange(
        pendingResetUser.id,
        newPassword,
        rememberMe
      );
      if (!res.ok) {
        setResetError(res.message || 'Impossible de mettre à jour le mot de passe.');
        return;
      }
      if (res.requires2FA && res.user) {
        setPending2FAUser(res.user);
        setOtpCode('');
        setOtpError('');
        setMode('2fa');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending2FAUser) return;
    setOtpError('');
    setIsLoading(true);
    try {
      const res = await completeTwoFactorLogin(pending2FAUser.id, otpCode, rememberMe);
      if (!res.ok) {
        setOtpError(res.message || 'Code de vérification invalide.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitInviteActivation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInviteToken || !inviteDetails) return;
    setInviteSubmitError('');
    if (invitePassword.trim() !== inviteConfirmPassword.trim()) {
      setInviteSubmitError('Les deux saisies du mot de passe ne correspondent pas.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await acceptInviteToken({
        token: activeInviteToken,
        newPassword: invitePassword,
        nomComplet: inviteName,
        remember: rememberMe,
      });
      if (!res.ok) {
        setInviteSubmitError(res.message || 'Activation du compte impossible.');
        return;
      }
      if (res.requires2FA && res.user) {
        setPending2FAUser(res.user);
        setOtpCode('');
        setOtpError('');
        setMode('2fa');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    const clean = forgotInput.trim();
    if (!clean || clean.length < 4) {
      setForgotError(
        'Veuillez saisir votre courriel institutionnel ou votre code étudiant UEH.'
      );
      return;
    }
    setForgotSent(true);
  };

  const triggerGoogleLogin = async (params: {
    googleEmail: string;
    googleName?: string;
    fallbackRole?: UserRole;
    fallbackEntity?: EntityCode;
  }) => {
    setGoogleError('');
    setGoogleLoading(true);
    try {
      const res = await authenticateWithGoogle({
        googleEmail: params.googleEmail,
        googleName: params.googleName,
        fallbackRole: params.fallbackRole,
        fallbackEntity: params.fallbackEntity,
        remember: rememberMe,
      });
      if (!res.ok) {
        setGoogleError(res.message || 'Connexion Google refusée.');
        return;
      }
      setGoogleModalOpen(false);
      if (res.requires2FA && res.user) {
        setPending2FAUser(res.user);
        setOtpCode('');
        setOtpError('');
        setMode('2fa');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F172A] lg:grid lg:grid-cols-12 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Colonne gauche : panneau visuel institutionnel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#0A1842] via-[#14307A] to-[#0E235C] p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:p-12">
        {/* Motif SVG discret institutionnel */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="ueh-login-grid"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ueh-login-grid)" />
        </svg>

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1 shadow-md">
              {db.platformConfig.logoPlateformeDataUrl ? (
                <img
                  src={db.platformConfig.logoPlateformeDataUrl}
                  alt={db.platformConfig.nomApplication}
                  className="h-full w-full object-contain"
                />
              ) : (
                <OfficialSealSvg className="h-10 w-10" />
              )}
            </div>
            <div>
              <div className="font-display text-lg font-extrabold tracking-tight text-white">
                {db.platformConfig.nomApplication}
              </div>
              <div className="text-xs text-blue-100/85">
                {db.platformConfig.directionCentrale}
              </div>
            </div>
          </div>

          <div className="mt-12">
            <div className="text-xs font-semibold tracking-wide text-[#F3D37A] uppercase">
              {db.platformConfig.nomInstitution}
            </div>
            <blockquote className="font-serif-official mt-5 text-2xl leading-snug font-medium text-white xl:text-[26px]">
              « Une gouvernance académique fiable, traçable et transparente pour chaque étudiant et chaque faculté. »
            </blockquote>
            <p className="mt-3 text-xs text-blue-100/80">
              Plateforme unifiée des dossiers étudiants, inscriptions pédagogiques, délibérations et actes officiels de la DReg.
            </p>
          </div>

          <ul className="mt-10 space-y-4">
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#F3D37A]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  Contrôle réglementaire automatisé
                </div>
                <div className="text-xs text-blue-100/80">
                  Vérification préalable du dossier (Note 3) et validation des frais (Note 5) intégrées au parcours.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#F3D37A]">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  Espaces cloisonnés par profil et entité
                </div>
                <div className="text-xs text-blue-100/80">
                  FAMV, FLA, IERAH/ISSERS, FASCH et Bureau Central du Registraire réunis sous un même référentiel.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#F3D37A]">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  Actes infalsifiables avec code QR
                </div>
                <div className="text-xs text-blue-100/80">
                  Chaque diplôme, attestation ou relevé émis est numéroté et vérifiable publiquement.
                </div>
              </div>
            </li>
          </ul>
        </div>

        <div className="relative z-10 border-t border-white/15 pt-5 text-xs text-blue-100/75">
          {db.platformConfig.republiqueIntitule} · {db.platformConfig.deviseNationale}
        </div>
      </aside>

      {/* Colonne droite : formulaire de connexion & accès démo */}
      <main className="flex flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:px-12 lg:py-8">
        <div className="mx-auto w-full max-w-xl">
          {/* Barre supérieure */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                clearInviteToken();
                clearEmailVerifyToken();
                openPublicLanding();
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#14307A] hover:text-[#14307A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-200 dark:hover:border-blue-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour à l’accueil</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 lg:hidden">
                <OfficialSealSvg className="h-7 w-7" />
                <span className="font-display text-sm font-bold text-[#14307A] dark:text-white">
                  GP7 Web
                </span>
              </div>
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label="Basculer le thème clair ou sombre"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300"
              >
                {darkMode ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Carte formulaire */}
          <div className="mt-6 rounded-2xl border border-[#E3E8EF] bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-[#11192C]">
            {(mode === 'login' || mode === 'register') && (
              <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setRegError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-[#14307A] text-white shadow-xs dark:bg-blue-600'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Se connecter</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                    setUnverifiedEmail('');
                    setRegResult(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    mode === 'register'
                      ? 'bg-[#14307A] text-white shadow-xs dark:bg-blue-600'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Créer un compte</span>
                </button>
              </div>
            )}

            {mode === 'login' && (
              <>
                <div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                    Se connecter ou Créer un compte
                  </h1>
                  <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
                    Accédez à votre espace universitaire UEH ou à votre dossier de candidature.
                  </p>
                </div>

                <form onSubmit={handleSubmitLogin} className="mt-6 space-y-4" noValidate>
                  {errorMsg && (
                    <div
                      role="alert"
                      className="space-y-2 rounded-xl border border-[#C8102E]/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      <div>{errorMsg}</div>
                      {unverifiedEmail && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => handleResendVerification(unverifiedEmail)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60"
                          >
                            <MailCheck className="h-3.5 w-3.5" />
                            <span>Renvoyer le lien de confirmation</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {resendInfoMsg && (
                    <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <div>{resendInfoMsg}</div>
                      {resendPreviewToken && (
                        <button
                          type="button"
                          onClick={() => openEmailVerification(resendPreviewToken)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Confirmer mon adresse e-mail maintenant</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="mb-1.5 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      Identifiant (Code étudiant, NIF, CIN ou courriel)
                    </label>
                    <input
                      id="login-identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="Ex. admin.gp7@ueh.edu.ht ou UEH-2021-FAMV-00101"
                      className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-blue-400"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Mot de passe
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setForgotSent(false);
                          setForgotError('');
                        }}
                        className="text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
                      >
                        Mot de passe oublié ?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder="Saisissez votre mot de passe (démo : GP7@2025)"
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-blue-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={
                          showPassword
                            ? 'Masquer le mot de passe'
                            : 'Afficher le mot de passe'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#475569] dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#CBD5E1] text-[#14307A] focus:ring-[#14307A]"
                      />
                      <span>Se souvenir de moi sur cet appareil</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14307A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2561] disabled:opacity-70 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Vérification des accès…</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>Se connecter</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Séparateur & Connexion Google simulée */}
                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E3E8EF] dark:bg-slate-800" />
                  <span className="text-[11px] font-medium text-[#64748B] uppercase dark:text-slate-400">
                    ou
                  </span>
                  <div className="h-px flex-1 bg-[#E3E8EF] dark:bg-slate-800" />
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setGoogleError('');
                    setGoogleOtherMode(false);
                    setGoogleEmailInput('');
                    setGoogleNameInput('');
                    setGoogleFallbackRole('ETUDIANT');
                    setGoogleFallbackEntity(
                      (Object.keys(db.entityConfigs)[0] as EntityCode) || 'FAMV'
                    );
                    setGoogleModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#E3E8EF] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-[#F8FAFC] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 shrink-0"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  <span>Continuer avec Google</span>
                  <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                    Simulation
                  </span>
                </button>

                  <div className="mt-4 space-y-1.5 border-t border-[#E3E8EF] pt-4 text-center text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0E9F6E]" />
                    <span>Connexion sécurisée · Actions tracées dans le journal d’audit</span>
                  </div>
                  <div>
                    Test 1re connexion (changement MDP imposé) :{' '}
                    <span className="font-mono-tabular font-semibold text-[#14307A] dark:text-blue-400">
                      kevens.celestin@ueh.edu.ht
                    </span>
                  </div>
                </div>
              </>
            )}

            {mode === 'register' && (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                    Créer un compte candidat UEH
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-400">
                    Utilisez une adresse e-mail valide et active. Un lien de confirmation automatique vous sera envoyé pour valider votre compte avant la soumission de votre candidature.
                  </p>
                </div>

                {regResult ? (
                  <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100">
                    <div className="flex items-start gap-2.5">
                      <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0E9F6E]" />
                      <div className="space-y-1.5">
                        <div className="font-display text-sm font-bold">
                          Vérifiez votre boîte e-mail
                        </div>
                        <p className="leading-relaxed">
                          {regResult.message}
                        </p>
                        <p className="text-[11px] opacity-85">
                          Adresse enregistrée : <strong>{regResult.email}</strong>. Pensez à vérifier votre dossier « Courrier indésirable / Spams ».
                        </p>
                      </div>
                    </div>

                    {resendInfoMsg && (
                      <div className="rounded-lg border border-emerald-300 bg-white/80 px-3 py-2 text-[11px] font-medium text-emerald-900 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200">
                        {resendInfoMsg}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {(regResult.previewToken || resendPreviewToken) && (
                        <button
                          type="button"
                          onClick={() =>
                            openEmailVerification(
                              resendPreviewToken || regResult.previewToken || ''
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Confirmer mon adresse e-mail maintenant</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleResendVerification(regResult.email)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#14307A] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
                      >
                        <MailCheck className="h-3.5 w-3.5" />
                        <span>Renvoyer le lien</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRegResult(null);
                          setIdentifier(regResult.email);
                          setMode('login');
                        }}
                        className="rounded-xl border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        Aller à la connexion
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitRegister} className="space-y-3.5" noValidate>
                    {regError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-[#C8102E]/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                      >
                        {regError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="reg-prenom"
                          className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                        >
                          Prénom *
                        </label>
                        <input
                          id="reg-prenom"
                          type="text"
                          required
                          value={regPrenom}
                          onChange={(e) => {
                            setRegPrenom(e.target.value);
                            if (regError) setRegError('');
                          }}
                          placeholder="Ex. Widline"
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-nom"
                          className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                        >
                          Nom *
                        </label>
                        <input
                          id="reg-nom"
                          type="text"
                          required
                          value={regNom}
                          onChange={(e) => {
                            setRegNom(e.target.value);
                            if (regError) setRegError('');
                          }}
                          placeholder="Ex. Jean-Baptiste"
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Email *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          if (regError) setRegError('');
                        }}
                        placeholder="exemple@domaine.com"
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
                        Format requis: exemple@domaine.com
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Mot de passe *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (regError) setRegError('');
                          }}
                          placeholder="Saisissez votre mot de passe"
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((s) => !s)}
                          aria-label={showRegPassword ? 'Masquer' : 'Afficher'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                        >
                          {showRegPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#64748B] dark:text-slate-400">
                        Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial.
                      </p>

                      {/* Jauge visuelle (Password Strength Meter) */}
                      <div className="mt-2.5 space-y-1.5 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/60">
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span className="text-[#475569] dark:text-slate-300">
                            Robustesse du mot de passe
                          </span>
                          <span className={passwordStrength.textClass}>
                            {passwordStrength.label}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className={`h-full transition-all duration-200 ${passwordStrength.barClass}`}
                            style={{ width: `${passwordStrength.widthPercent}%` }}
                          />
                        </div>

                        {/* Liste de critères en temps réel */}
                        <ul className="mt-2 grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
                          {passwordCriteria.map((crit) => (
                            <li
                              key={crit.id}
                              className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                                crit.met
                                  ? 'font-semibold text-[#0E9F6E] dark:text-emerald-400'
                                  : 'text-[#64748B] dark:text-slate-400'
                              }`}
                            >
                              <CheckCircle2
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  crit.met
                                    ? 'text-[#0E9F6E] dark:text-emerald-400'
                                    : 'text-[#CBD5E1] dark:text-slate-600'
                                }`}
                              />
                              <span>{crit.label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-confirm-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Confirmer le mot de passe *
                      </label>
                      <div className="relative">
                        <input
                          id="reg-confirm-password"
                          type={showRegConfirmPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={regConfirmPassword}
                          onChange={(e) => {
                            setRegConfirmPassword(e.target.value);
                            if (regError) setRegError('');
                          }}
                          placeholder="Ressaisissez votre mot de passe"
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegConfirmPassword((s) => !s)}
                          aria-label={showRegConfirmPassword ? 'Masquer' : 'Afficher'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                        >
                          {showRegConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {regConfirmPassword.length > 0 && regConfirmPassword !== regPassword && (
                        <p className="mt-1 text-[11px] font-medium text-[#C8102E] dark:text-rose-400">
                          Les mots de passe ne correspondent pas encore.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs text-[#334155] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={regAcceptTerms}
                          onChange={(e) => {
                            setRegAcceptTerms(e.target.checked);
                            if (regError) setRegError('');
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[#14307A] focus:ring-[#14307A]"
                        />
                        <span>
                          J&apos;accepte les{' '}
                          <button
                            type="button"
                            onClick={() => setTermsModalOpen(true)}
                            className="font-semibold text-[#14307A] underline hover:opacity-80 dark:text-blue-400"
                          >
                            termes et conditions
                          </button>{' '}
                          du portail d&apos;admission de l&apos;UEH. *
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14307A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2561] disabled:opacity-70 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Création du compte…</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4" />
                          <span>Créer mon compte et envoyer le lien</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}

            {mode === 'email_verify' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                    <MailCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                      Confirmation de votre adresse e-mail
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      Validation sécurisée de votre compte candidat UEH.
                    </p>
                  </div>
                </div>

                {emailVerifyStatus === 'checking' && (
                  <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[#14307A] dark:text-blue-400" />
                    <span>Vérification de votre lien de confirmation en cours…</span>
                  </div>
                )}

                {emailVerifyStatus === 'error' && (
                  <div className="space-y-4">
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-[#C8102E]/30 bg-red-50 p-3.5 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{emailVerifyMessage}</span>
                    </div>

                    <div className="space-y-2 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
                      <div className="font-semibold text-[#0F172A] dark:text-white">
                        Recevoir un nouveau lien de confirmation
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="email"
                          value={emailVerifyResendInput}
                          onChange={(e) => setEmailVerifyResendInput(e.target.value)}
                          placeholder="Votre adresse e-mail"
                          className="min-w-[180px] flex-1 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={isLoading || !emailVerifyResendInput.trim()}
                          onClick={() => handleResendVerification(emailVerifyResendInput)}
                          className="rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-50"
                        >
                          Renvoyer
                        </button>
                      </div>
                      {resendInfoMsg && (
                        <p className="text-[11px] text-[#0E9F6E] dark:text-emerald-300">
                          {resendInfoMsg}
                        </p>
                      )}
                      {resendPreviewToken && (
                        <button
                          type="button"
                          onClick={() => openEmailVerification(resendPreviewToken)}
                          className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Confirmer maintenant
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        clearEmailVerifyToken();
                        setMode('login');
                      }}
                      className="rounded-xl border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Retour à la connexion
                    </button>
                  </div>
                )}

                {emailVerifyStatus === 'done' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="font-bold">Adresse e-mail confirmée</div>
                    <p className="mt-1">{emailVerifyMessage}</p>
                  </div>
                )}
              </div>
            )}

            {mode === 'invite_activate' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                    <MailCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                      Activation de compte & mot de passe
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      Créez votre mot de passe personnel pour accéder à votre espace GP7 Web.
                    </p>
                  </div>
                </div>

                {inviteChecking ? (
                  <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[#14307A] dark:text-blue-400" />
                    <span>Vérification sécurisée de votre lien d’invitation…</span>
                  </div>
                ) : inviteValidError || !inviteDetails ? (
                  <div className="space-y-4">
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-[#C8102E]/30 bg-red-50 p-3.5 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{inviteValidError || 'Lien d’invitation invalide.'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearInviteToken();
                        setMode('login');
                      }}
                      className="rounded-xl bg-[#14307A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                    >
                      Aller à la page de connexion
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitInviteActivation} className="space-y-4">
                    <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/70">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <span className="text-[#64748B] dark:text-slate-400">Courriel :</span>{' '}
                          <strong className="text-[#0F172A] dark:text-white">{inviteDetails.email}</strong>
                        </div>
                        <div>
                          <span className="text-[#64748B] dark:text-slate-400">Entité :</span>{' '}
                          <strong className="text-[#0F172A] dark:text-white">
                            {inviteDetails.entityId === 'DREG' ? 'DReg Centrale' : inviteDetails.entityId}
                          </strong>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[#64748B] dark:text-slate-400">Fonction attribuée :</span>{' '}
                          <strong className="text-[#14307A] dark:text-blue-400">
                            {FR.roles[inviteDetails.role]}
                            {inviteDetails.titrePoste ? ` — ${inviteDetails.titrePoste}` : ''}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {inviteSubmitError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-[#C8102E]/30 bg-red-50 px-3.5 py-2 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                      >
                        {inviteSubmitError}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="invite-fullname"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Nom complet
                      </label>
                      <input
                        id="invite-fullname"
                        type="text"
                        maxLength={80}
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                        placeholder="Prénom et Nom"
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="invite-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Créer votre mot de passe *
                      </label>
                      <div className="relative">
                        <input
                          id="invite-password"
                          type={showInvitePassword ? 'text' : 'password'}
                          required
                          value={invitePassword}
                          onChange={(e) => {
                            setInvitePassword(e.target.value);
                            if (inviteSubmitError) setInviteSubmitError('');
                          }}
                          placeholder="Au moins 8 caractères (lettres + chiffres)"
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowInvitePassword((s) => !s)}
                          aria-label={showInvitePassword ? 'Masquer' : 'Afficher'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                        >
                          {showInvitePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="invite-confirm-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Confirmer le mot de passe *
                      </label>
                      <div className="relative">
                        <input
                          id="invite-confirm-password"
                          type={showInviteConfirmPassword ? 'text' : 'password'}
                          required
                          value={inviteConfirmPassword}
                          onChange={(e) => {
                            setInviteConfirmPassword(e.target.value);
                            if (inviteSubmitError) setInviteSubmitError('');
                          }}
                          placeholder="Ressaisissez votre mot de passe"
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowInviteConfirmPassword((s) => !s)}
                          aria-label={showInviteConfirmPassword ? 'Masquer' : 'Afficher'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                        >
                          {showInviteConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          clearInviteToken();
                          setMode('login');
                        }}
                        className="w-1/3 rounded-xl border border-[#E3E8EF] bg-white py-2.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        Plus tard
                      </button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="flex w-2/3 items-center justify-center gap-2 rounded-xl bg-[#14307A] py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Activation…</span>
                          </>
                        ) : (
                          <span>Créer mon mot de passe et accéder</span>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {mode === 'first_login_reset' && pendingResetUser && (
              <form onSubmit={handleSubmitFirstLoginReset} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                      Changement de mot de passe requis
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      Première connexion de {pendingResetUser.nomComplet} ({FR.roles[pendingResetUser.role]})
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                  Pour votre sécurité, définissez un mot de passe personnel d’au moins 8 caractères contenant au moins une lettre et un chiffre.
                </div>

                {resetError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#C8102E]/30 bg-red-50 px-3.5 py-2 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    {resetError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="first-new-pass"
                    className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Nouveau mot de passe personnel
                  </label>
                  <div className="relative">
                    <input
                      id="first-new-pass"
                      type={showFirstNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Ex. MonMotDePasse2025"
                      className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFirstNewPassword((s) => !s)}
                      aria-label={showFirstNewPassword ? 'Masquer' : 'Afficher'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                    >
                      {showFirstNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="first-confirm-pass"
                    className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Confirmer le nouveau mot de passe
                  </label>
                  <div className="relative">
                    <input
                      id="first-confirm-pass"
                      type={showFirstConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Saisissez à nouveau le mot de passe"
                      className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFirstConfirmPassword((s) => !s)}
                      aria-label={showFirstConfirmPassword ? 'Masquer' : 'Afficher'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                    >
                      {showFirstConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setPendingResetUser(null);
                    }}
                    className="w-1/3 rounded-xl border border-[#E3E8EF] bg-white py-2.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-2/3 items-center justify-center gap-2 rounded-xl bg-[#14307A] py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Enregistrement…</span>
                      </>
                    ) : (
                      <span>Valider et ouvrir ma session</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {mode === '2fa' && pending2FAUser && (
              <form onSubmit={handleSubmit2FA} className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                      Vérification en deux étapes (2FA)
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      Profil sensible : {pending2FAUser.nomComplet} ({FR.roles[pending2FAUser.role]})
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#14307A]/20 bg-[#E8EEFB]/60 p-3 text-xs text-[#14307A] dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                  Un code de sécurité à 6 chiffres est requis pour ouvrir cette session. Dans cet environnement de démonstration, saisissez{' '}
                  <strong className="font-mono-tabular">202500</strong> (ou tout code à 6 chiffres).
                </div>

                {otpError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#C8102E]/30 bg-red-50 px-3.5 py-2 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    {otpError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-2fa"
                    className="mb-1.5 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Code de vérification à 6 chiffres
                  </label>
                  <input
                    id="login-2fa"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      if (otpError) setOtpError('');
                    }}
                    placeholder="202500"
                    className="font-mono-tabular w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-4 py-3 text-center text-lg font-bold tracking-[0.35em] text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setPending2FAUser(null);
                    }}
                    className="w-1/3 rounded-xl border border-[#E3E8EF] bg-white py-2.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-2/3 items-center justify-center gap-2 rounded-xl bg-[#14307A] py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Validation…</span>
                      </>
                    ) : (
                      <span>Confirmer et accéder</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {mode === 'forgot' && (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    Réinitialisation du mot de passe
                  </h1>
                  <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                    Indiquez votre courriel UEH ou votre matricule pour recevoir un lien de réinitialisation.
                  </p>
                </div>

                {forgotSent ? (
                  <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="flex items-start gap-2.5">
                      <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <div className="font-bold">Demande enregistrée (simulation)</div>
                        <p className="mt-1 leading-relaxed">
                          Si un compte actif correspond à <strong>{forgotInput}</strong>, un message contenant les instructions temporaires vient d’être préparé. En cas d’urgence, présentez-vous au secrétariat de votre entité.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setForgotSent(false);
                        setForgotInput('');
                      }}
                      className="rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                    >
                      Retour à la connexion
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitForgot} className="space-y-3">
                    {forgotError && (
                      <div className="rounded-lg border border-[#C8102E]/30 bg-red-50 px-3 py-2 text-xs text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                        {forgotError}
                      </div>
                    )}
                    <div>
                      <label
                        htmlFor="forgot-id"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Courriel institutionnel ou Code étudiant
                      </label>
                      <input
                        id="forgot-id"
                        type="text"
                        value={forgotInput}
                        onChange={(e) => {
                          setForgotInput(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                        placeholder="ex. prenom.nom@etu.ueh.edu.ht"
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setMode('login')}
                        className="w-1/3 rounded-xl border border-[#E3E8EF] bg-white py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        Retour
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 rounded-xl bg-[#14307A] py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                      >
                        Envoyer les instructions
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* 7 cartes « Accès de démonstration » cliquables en 1 clic */}
          <section aria-labelledby="demo-access-title" className="mt-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#C9971C]" />
                <h2
                  id="demo-access-title"
                  className="font-display text-xs font-bold tracking-wide text-[#0F172A] uppercase dark:text-slate-200"
                >
                  Accès de démonstration en un clic (7 profils)
                </h2>
              </div>
              <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                Ouverture directe du tableau de bord
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_ROLES_ORDER.map((item) => {
                const matched =
                  db.users.find((u) => u.role === item.role && u.actif) ||
                  db.users.find((u) => u.role === item.role);
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => quickDemoLogin(item.role, rememberMe)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[#E3E8EF] bg-white p-3 text-left transition-all hover:border-[#14307A] hover:shadow-sm dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#14307A] dark:text-white dark:group-hover:text-blue-400">
                          {FR.roles[item.role]}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#475569] dark:text-slate-400">
                        {matched?.nomComplet || item.badge} · {item.scopeHint}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-[#E8EEFB] px-2 py-0.5 text-[10px] font-semibold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                      Entrer
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="mx-auto mt-8 w-full max-w-xl text-center text-[11px] text-[#64748B] dark:text-slate-400">
          {db.platformConfig.nomApplication} · {db.platformConfig.directionCentrale} — {db.platformConfig.nomInstitution}
        </div>
      </main>

      <Modal
        open={googleModalOpen}
        onClose={() => !googleLoading && setGoogleModalOpen(false)}
        title="Se connecter avec Google (Simulation OAuth)"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-6 w-6 shrink-0"
            >
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <div>
              <div className="font-semibold text-[#0F172A] dark:text-white">
                Choisir un compte Google pour accéder à GP7 Web
              </div>
              <div className="mt-0.5">
                Environnement de démonstration : sélectionnez un compte lié UEH ou saisissez n’importe quelle adresse Google.
              </div>
            </div>
          </div>

          {googleError && (
            <div
              role="alert"
              className="rounded-xl border border-[#C8102E]/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {googleError}
            </div>
          )}

          {!googleOtherMode ? (
            <div className="space-y-2">
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {db.users
                  .filter((u) => u.actif)
                  .slice(0, 7)
                  .map((u) => {
                    const initial = u.nomComplet.trim().charAt(0).toUpperCase();
                    return (
                      <button
                        key={u.id}
                        type="button"
                        disabled={googleLoading}
                        onClick={() =>
                          triggerGoogleLogin({
                            googleEmail: u.email,
                            googleName: u.nomComplet,
                          })
                        }
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#14307A] hover:bg-[#F8FAFC] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500 dark:hover:bg-slate-800"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14307A] text-xs font-bold text-white dark:bg-blue-600">
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#0F172A] dark:text-white">
                              {u.nomComplet}
                            </div>
                            <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                              {u.email}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-[#E8EEFB] px-2 py-0.5 text-[10px] font-semibold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                          {FR.roles[u.role]}
                        </span>
                      </button>
                    );
                  })}
              </div>

              <button
                type="button"
                disabled={googleLoading}
                onClick={() => {
                  setGoogleOtherMode(true);
                  setGoogleError('');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#14307A] transition-colors hover:bg-[#EEF4FF] dark:border-slate-700 dark:bg-slate-900/60 dark:text-blue-300 dark:hover:bg-slate-800"
              >
                Utiliser un autre compte Google (ex. @gmail.com)
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                triggerGoogleLogin({
                  googleEmail: googleEmailInput,
                  googleName: googleNameInput,
                  fallbackRole: googleFallbackRole,
                  fallbackEntity: googleFallbackEntity,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Adresse courriel Google *
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  value={googleEmailInput}
                  onChange={(e) => {
                    setGoogleEmailInput(e.target.value);
                    if (googleError) setGoogleError('');
                  }}
                  placeholder="ex. prenom.nom@gmail.com"
                  className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Nom complet Google (optionnel)
                </label>
                <input
                  type="text"
                  value={googleNameInput}
                  onChange={(e) => setGoogleNameInput(e.target.value)}
                  placeholder="Ex. Jean-Philippe Nelson"
                  className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Profil simulé si nouveau courriel
                  </label>
                  <select
                    value={googleFallbackRole}
                    onChange={(e) =>
                      setGoogleFallbackRole(e.target.value as UserRole)
                    }
                    className="w-full rounded-xl border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {(Object.keys(FR.roles) as UserRole[]).map((r) => (
                      <option key={r} value={r}>
                        {FR.roles[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Entité de rattachement
                  </label>
                  <select
                    value={googleFallbackEntity}
                    disabled={
                      googleFallbackRole === 'ADMIN' ||
                      googleFallbackRole === 'REGISTRAIRE_CENTRAL' ||
                      googleFallbackRole === 'AUDITEUR'
                    }
                    onChange={(e) =>
                      setGoogleFallbackEntity(e.target.value as EntityCode)
                    }
                    className="w-full rounded-xl border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {Object.values(db.entityConfigs).map((cfg) => (
                      <option key={cfg.id} value={cfg.id}>
                        {cfg.sigle} — {cfg.nomComplet}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={() => {
                    setGoogleOtherMode(false);
                    setGoogleError('');
                  }}
                  className="rounded-xl border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Retour aux comptes
                </button>
                <button
                  type="submit"
                  disabled={googleLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {googleLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Connexion Google…</span>
                    </>
                  ) : (
                    <span>Valider avec Google</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      <Modal
        open={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
        title="Termes et conditions — Portail d'admission UEH"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
          <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-700 dark:bg-slate-900/70">
            <p className="font-semibold text-[#0F172A] dark:text-white">
              Engagement du candidat — Direction du Bureau du Registraire (UEH)
            </p>
            <p className="mt-1">
              La création de votre compte constitue la première étape officielle de votre parcours d&apos;admission à l&apos;Université d&apos;État d&apos;Haïti.
            </p>
          </div>

          <ul className="space-y-2 pl-4 list-disc">
            <li>
              <strong>Exactitude des informations :</strong> vous vous engagez à fournir des renseignements exacts et conformes à vos pièces officielles d&apos;état civil et scolaires.
            </li>
            <li>
              <strong>Adresse e-mail personnelle :</strong> votre adresse e-mail doit être valide et vérifiée par lien de confirmation afin de recevoir vos notifications et résultats.
            </li>
            <li>
              <strong>Profil et téléphone obligatoires :</strong> après connexion, votre numéro de téléphone et vos informations complètes doivent être renseignés dans votre profil candidat.
            </li>
            <li>
              <strong>Choix des entités :</strong> vous pouvez formuler au maximum 3 candidatures vers les entités et programmes ouverts durant la campagne en cours.
            </li>
            <li>
              <strong>Authenticité des pièces :</strong> les originaux des documents téléversés devront être présentés au secrétariat de l&apos;entité en cas d&apos;admission ou de contrôle.
            </li>
          </ul>

          <div className="flex items-center justify-end gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTermsModalOpen(false)}
              className="whitespace-nowrap shrink-0 rounded-xl border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={() => {
                setRegAcceptTerms(true);
                if (regError) setRegError('');
                setTermsModalOpen(false);
              }}
              className="whitespace-nowrap shrink-0 rounded-xl bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              J&apos;accepte et fermer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
