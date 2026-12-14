// Écran de connexion institutionnel GP7 Web en deux colonnes (Connexion, 2FA simulée, Mot de passe oublié, accès de démonstration)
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
import { IS_BACKEND_API_MODE } from '../../services/apiClient';
import { getLoginCopy } from '../../i18n/loginTranslations';
import { EntityCode, ScopeEntity, UserAccount, UserRole } from '../../types/academic';
import { LanguageSelector } from '../ui/LanguageSelector';
import { OfficialSealSvg } from '../ui/OfficialGraphics';
import { Modal } from '../ui/CommonUI';

const DEMO_ROLES_ORDER: UserRole[] = [
  'ADMIN',
  'REGISTRAIRE_CENTRAL',
  'DOYEN',
  'SECRETARIAT',
  'PROFESSEUR',
  'ETUDIANT',
  'CANDIDAT',
  'AUDITEUR',
];

export const LoginScreen: React.FC = () => {
  const {
    db,
    darkMode,
    toggleDarkMode,
    language,
    dict,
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

  const copy = getLoginCopy(language);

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
        setInviteValidError(res.detail || copy.inviteInvalidDefault);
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
        setEmailVerifyMessage(res.message || copy.emailVerifyDoneDefault);
      } else {
        setEmailVerifyStatus('error');
        setEmailVerifyMessage(res.message || copy.emailVerifyDefaultError);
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

  // État 2FA / Code PIN de session
  const [pending2FAUser, setPending2FAUser] = useState<UserAccount | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [showOtpCode, setShowOtpCode] = useState(false);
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
      setErrorMsg(copy.errMissingCreds);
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
        setErrorMsg(res.message || copy.errInvalidCreds);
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
      label: copy.criteriaLength,
      met: regPassword.length >= 8,
    },
    {
      id: 'upper',
      label: copy.criteriaUpper,
      met: /[A-Z]/.test(regPassword),
    },
    {
      id: 'lower',
      label: copy.criteriaLower,
      met: /[a-z]/.test(regPassword),
    },
    {
      id: 'digit',
      label: copy.criteriaDigit,
      met: /\d/.test(regPassword),
    },
    {
      id: 'special',
      label: copy.criteriaSpecial,
      met: /[^A-Za-z0-9\s]/.test(regPassword),
    },
  ];
  const passwordMetCount = passwordCriteria.filter((c) => c.met).length;
  const passwordStrength =
    regPassword.length === 0
      ? {
          label: copy.strengthNone,
          widthPercent: 0,
          barClass: 'bg-slate-200 dark:bg-slate-800',
          textClass: 'text-[#64748B] dark:text-slate-400',
        }
      : passwordMetCount <= 2
        ? {
            label: copy.strengthWeak,
            widthPercent: 33,
            barClass: 'bg-[#C8102E]',
            textClass: 'text-[#C8102E] dark:text-rose-400',
          }
        : passwordMetCount < 5
          ? {
              label: copy.strengthMedium,
              widthPercent: 66,
              barClass: 'bg-[#D97706]',
              textClass: 'text-[#B45309] dark:text-amber-300',
            }
          : {
              label: copy.strengthStrong,
              widthPercent: 100,
              barClass: 'bg-[#0E9F6E]',
              textClass: 'text-[#0E9F6E] dark:text-emerald-400',
            };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setResendInfoMsg('');
    if (!regPrenom.trim() || !regNom.trim()) {
      setRegError(copy.errMissingName);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setRegError(copy.errEmailFormat);
      return;
    }
    if (passwordMetCount < 5) {
      setRegError(copy.errPasswordWeak);
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError(copy.errPasswordMismatch);
      return;
    }
    if (!regAcceptTerms) {
      setRegError(copy.errTermsRequired);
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
      setResetError(copy.errResetMismatch);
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
        setResetError(res.message || copy.errResetFailed);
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
        setOtpError(res.message || copy.errTwoFaInvalid);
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
      setInviteSubmitError(copy.errPasswordMismatch);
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
        setInviteSubmitError(res.message || copy.inviteActivateError);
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
      setForgotError(copy.errForgotInput);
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
        setGoogleError(res.message || copy.googleDeniedDefault);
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
    <div
      data-no-translate="true"
      className="min-h-screen bg-[#F6F8FB] text-[#0F172A] lg:grid lg:grid-cols-12 dark:bg-[#0B1120] dark:text-slate-100"
    >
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
                {dict.app.direction}
              </div>
            </div>
          </div>

          <div className="mt-12">
            <div className="text-xs font-semibold tracking-wide text-[#F3D37A] uppercase">
              {dict.app.institution}
            </div>
            <blockquote className="font-serif-official mt-5 text-2xl leading-snug font-medium text-white xl:text-[26px]">
              {copy.heroQuote}
            </blockquote>
            <p className="mt-3 text-xs text-blue-100/80">
              {copy.heroSubtitle}
            </p>
          </div>

          <ul className="mt-10 space-y-4">
            {copy.heroBullets.map((item, idx) => {
              const Icon = idx === 0 ? ShieldCheck : idx === 1 ? UserCheck : CheckCircle2;
              return (
                <li key={item.title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#F3D37A]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {item.title}
                    </div>
                    <div className="text-xs text-blue-100/80">
                      {item.desc}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative z-10 border-t border-white/15 pt-5 text-xs text-blue-100/75">
          {dict.app.republique} · {dict.app.devise}
        </div>
      </aside>

      {/* Colonne droite : formulaire de connexion & accès démo */}
      <main className="flex flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:px-12 lg:py-8">
        <div className="mx-auto w-full max-w-xl">
          {/* Barre supérieure */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                clearInviteToken();
                clearEmailVerifyToken();
                openPublicLanding();
              }}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#14307A] hover:text-[#14307A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-200 dark:hover:border-blue-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{copy.backToLanding}</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 lg:hidden">
                <OfficialSealSvg className="h-7 w-7" />
                <span className="font-display text-sm font-bold text-[#14307A] dark:text-white">
                  GP7 Web
                </span>
              </div>
              <LanguageSelector variant="compact" id="login-lang-select" />
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={copy.toggleThemeAria}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 lg:h-8 lg:w-8 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300"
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
                  <span>{copy.tabLogin}</span>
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
                  <span>{copy.tabRegister}</span>
                </button>
              </div>
            )}

            {mode === 'login' && (
              <>
                <div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                    {copy.loginTitle}
                  </h1>
                  <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
                    {copy.loginSubtitle}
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
                            <span>{copy.resendLinkBtn}</span>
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
                          <span>{copy.confirmEmailNowBtn}</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="mb-1.5 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      {copy.identifierLabel}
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
                      placeholder={copy.identifierPlaceholder}
                      className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-blue-400"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.passwordLabel}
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
                        {copy.forgotLink}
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
                        placeholder={copy.passwordPlaceholder}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-blue-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={
                          showPassword
                            ? copy.hidePasswordAria
                            : copy.showPasswordAria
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
                      <span>{copy.rememberMe}</span>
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
                        <span>{copy.verifyingAccess}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>{copy.signInBtn}</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Séparateur & Connexion Google simulée */}
                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E3E8EF] dark:bg-slate-800" />
                  <span className="text-[11px] font-medium text-[#64748B] uppercase dark:text-slate-400">
                    {copy.orSeparator}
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
                  <span>{copy.continueWithGoogle}</span>
                  {!IS_BACKEND_API_MODE && (
                    <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                      {copy.simulationTag}
                    </span>
                  )}
                </button>

                <div className="mt-4 space-y-1.5 border-t border-[#E3E8EF] pt-4 text-center text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0E9F6E]" />
                    <span>{copy.secureConnectionNote}</span>
                  </div>
                  {!IS_BACKEND_API_MODE && (
                    <div>
                      {copy.firstLoginTestHint}{' '}
                      <span className="font-mono-tabular font-semibold text-[#14307A] dark:text-blue-400">
                        kevens.celestin@ueh.edu.ht
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}

            {mode === 'register' && (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                    {copy.registerTitle}
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-400">
                    {copy.registerSubtitle}
                  </p>
                </div>

                {regResult ? (
                  <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100">
                    <div className="flex items-start gap-2.5">
                      <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0E9F6E]" />
                      <div className="space-y-1.5">
                        <div className="font-display text-sm font-bold">
                          {copy.checkInboxTitle}
                        </div>
                        <p className="leading-relaxed">
                          {regResult.message}
                        </p>
                        <p className="text-[11px] opacity-85">
                          {copy.registeredAddressLabel} <strong>{regResult.email}</strong>. {copy.spamHint}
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
                          <span>{copy.confirmEmailNowBtn}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleResendVerification(regResult.email)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#14307A] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
                      >
                        <MailCheck className="h-3.5 w-3.5" />
                        <span>{copy.resendLinkShort}</span>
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
                        {copy.goToLoginBtn}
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
                          {copy.firstNameLabel}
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
                          placeholder={copy.firstNamePlaceholder}
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-nom"
                          className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                        >
                          {copy.lastNameLabel}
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
                          placeholder={copy.lastNamePlaceholder}
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.emailLabel}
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
                        placeholder={copy.emailPlaceholder}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
                        {copy.emailFormatHint}
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.passwordLabel} *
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
                          placeholder={copy.regPasswordPlaceholder}
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((s) => !s)}
                          aria-label={showRegPassword ? copy.hideLabel : copy.showLabel}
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
                        {copy.passwordRuleHint}
                      </p>

                      {/* Jauge visuelle (Password Strength Meter) */}
                      <div className="mt-2.5 space-y-1.5 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/60">
                        <div className="flex items-center justify-between text-[11px] font-semibold">
                          <span className="text-[#475569] dark:text-slate-300">
                            {copy.passwordStrengthLabel}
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
                        {copy.confirmPasswordLabel}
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
                          placeholder={copy.confirmPasswordPlaceholder}
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegConfirmPassword((s) => !s)}
                          aria-label={showRegConfirmPassword ? copy.hideLabel : copy.showLabel}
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
                          {copy.passwordsNoMatchHint}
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
                          {copy.acceptTermsPrefix}
                          <button
                            type="button"
                            onClick={() => setTermsModalOpen(true)}
                            className="font-semibold text-[#14307A] underline hover:opacity-80 dark:text-blue-400"
                          >
                            {copy.acceptTermsLink}
                          </button>
                          {copy.acceptTermsSuffix}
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
                          <span>{copy.creatingAccount}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4" />
                          <span>{copy.createAccountBtn}</span>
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
                      {copy.emailVerifyTitle}
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      {copy.emailVerifySubtitle}
                    </p>
                  </div>
                </div>

                {emailVerifyStatus === 'checking' && (
                  <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[#14307A] dark:text-blue-400" />
                    <span>{copy.emailVerifyChecking}</span>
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
                        {copy.receiveNewLinkTitle}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="email"
                          value={emailVerifyResendInput}
                          onChange={(e) => setEmailVerifyResendInput(e.target.value)}
                          placeholder={copy.yourEmailPlaceholder}
                          className="min-w-[180px] flex-1 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={isLoading || !emailVerifyResendInput.trim()}
                          onClick={() => handleResendVerification(emailVerifyResendInput)}
                          className="rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-50"
                        >
                          {copy.resendBtn}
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
                          {copy.confirmNowBtn}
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
                      {copy.backToLoginBtn}
                    </button>
                  </div>
                )}

                {emailVerifyStatus === 'done' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="font-bold">{copy.emailVerifyDoneTitle}</div>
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
                      {copy.inviteTitle}
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      {copy.inviteSubtitle}
                    </p>
                  </div>
                </div>

                {inviteChecking ? (
                  <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[#14307A] dark:text-blue-400" />
                    <span>{copy.inviteChecking}</span>
                  </div>
                ) : inviteValidError || !inviteDetails ? (
                  <div className="space-y-4">
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-[#C8102E]/30 bg-red-50 p-3.5 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{inviteValidError || copy.inviteInvalidDefault}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearInviteToken();
                        setMode('login');
                      }}
                      className="rounded-xl bg-[#14307A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                    >
                      {copy.goToLoginPageBtn}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitInviteActivation} className="space-y-4">
                    <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900/70">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <span className="text-[#64748B] dark:text-slate-400">{copy.emailField}</span>{' '}
                          <strong className="text-[#0F172A] dark:text-white">{inviteDetails.email}</strong>
                        </div>
                        <div>
                          <span className="text-[#64748B] dark:text-slate-400">{copy.entityField}</span>{' '}
                          <strong className="text-[#0F172A] dark:text-white">
                            {inviteDetails.entityId === 'DREG' ? copy.dregCentral : inviteDetails.entityId}
                          </strong>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[#64748B] dark:text-slate-400">{copy.assignedFunctionField}</span>{' '}
                          <strong className="text-[#14307A] dark:text-blue-400">
                            {dict.roles[inviteDetails.role]}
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
                        {copy.fullNameLabel}
                      </label>
                      <input
                        id="invite-fullname"
                        type="text"
                        maxLength={80}
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                        placeholder={copy.fullNamePlaceholder}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="invite-password"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.createPasswordLabel}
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
                          placeholder={copy.createPasswordPlaceholder}
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowInvitePassword((s) => !s)}
                          aria-label={showInvitePassword ? copy.hideLabel : copy.showLabel}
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
                        {copy.confirmPasswordLabel}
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
                          placeholder={copy.confirmPasswordPlaceholder}
                          className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowInviteConfirmPassword((s) => !s)}
                          aria-label={showInviteConfirmPassword ? copy.hideLabel : copy.showLabel}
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
                        {copy.laterBtn}
                      </button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="flex w-2/3 items-center justify-center gap-2 rounded-xl bg-[#14307A] py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{copy.activatingBtn}</span>
                          </>
                        ) : (
                          <span>{copy.createPasswordSubmitBtn}</span>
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
                      {copy.firstResetTitle}
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      {copy.firstResetPrefix} {pendingResetUser.nomComplet} ({dict.roles[pendingResetUser.role]})
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                  {copy.firstResetNotice}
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
                    {copy.newPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="first-new-pass"
                      type={showFirstNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={copy.newPasswordPlaceholder}
                      className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFirstNewPassword((s) => !s)}
                      aria-label={showFirstNewPassword ? copy.hideLabel : copy.showLabel}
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
                    {copy.confirmNewPasswordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="first-confirm-pass"
                      type={showFirstConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={copy.confirmNewPasswordPlaceholder}
                      className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFirstConfirmPassword((s) => !s)}
                      aria-label={showFirstConfirmPassword ? copy.hideLabel : copy.showLabel}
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
                    {copy.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-2/3 items-center justify-center gap-2 rounded-xl bg-[#14307A] py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{copy.savingBtn}</span>
                      </>
                    ) : (
                      <span>{copy.validateAndEnterBtn}</span>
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
                      {copy.twoFaTitle}
                    </h1>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      {copy.twoFaSensitivePrefix} {pending2FAUser.nomComplet} ({dict.roles[pending2FAUser.role]})
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#14307A]/20 bg-[#E8EEFB]/60 p-3 text-xs text-[#14307A] dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                  {copy.twoFaNoticePrefix}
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
                    {copy.twoFaCodeLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="login-2fa"
                      type={showOtpCode ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={8}
                      autoFocus
                      value={otpCode}
                      onChange={(e) => {
                        setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8));
                        if (otpError) setOtpError('');
                      }}
                      placeholder="••••"
                      className="font-mono-tabular w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-3 pl-4 pr-11 text-center text-lg font-bold tracking-[0.35em] text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOtpCode((v) => !v)}
                      aria-label={showOtpCode ? copy.hidePasswordAria : copy.showPasswordAria}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                    >
                      {showOtpCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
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
                    {copy.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-2/3 items-center justify-center gap-2 rounded-xl bg-[#14307A] py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{copy.twoFaValidating}</span>
                      </>
                    ) : (
                      <span>{copy.twoFaConfirmBtn}</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {mode === 'forgot' && (
              <div className="space-y-4">
                <div>
                  <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    {copy.forgotTitle}
                  </h1>
                  <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                    {copy.forgotSubtitle}
                  </p>
                </div>

                {forgotSent ? (
                  <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="flex items-start gap-2.5">
                      <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <div className="font-bold">{copy.forgotSentTitle}</div>
                        <p className="mt-1 leading-relaxed">
                          {copy.forgotSentText(forgotInput)}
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
                      {copy.backToLoginBtn}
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
                        {copy.forgotIdLabel}
                      </label>
                      <input
                        id="forgot-id"
                        type="text"
                        value={forgotInput}
                        onChange={(e) => {
                          setForgotInput(e.target.value);
                          if (forgotError) setForgotError('');
                        }}
                        placeholder={copy.forgotIdPlaceholder}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setMode('login')}
                        className="w-1/3 rounded-xl border border-[#E3E8EF] bg-white py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {copy.backBtn}
                      </button>
                      <button
                        type="submit"
                        className="w-2/3 rounded-xl bg-[#14307A] py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                      >
                        {copy.sendInstructionsBtn}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Cartes « Accès de démonstration » uniquement hors mode API backend */}
          {!IS_BACKEND_API_MODE && (
          <section aria-labelledby="demo-access-title" className="mt-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#C9971C]" />
                <h2
                  id="demo-access-title"
                  className="font-display text-xs font-bold tracking-wide text-[#0F172A] uppercase dark:text-slate-200"
                >
                  {copy.demoTitle}
                </h2>
              </div>
              <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                {copy.demoSubtitle}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_ROLES_ORDER.map((roleKey) => {
                const matched =
                  db.users.find((u) => u.role === roleKey && u.actif) ||
                  db.users.find((u) => u.role === roleKey);
                const entityDeans =
                  roleKey === 'DOYEN'
                    ? db.users.filter((u) => u.role === 'DOYEN' && u.actif)
                    : [];
                const scopeInfo = copy.demoScopes[roleKey];
                if (roleKey === 'DOYEN' && entityDeans.length > 1) {
                  return (
                    <div
                      key={roleKey}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-[#E3E8EF] bg-white p-3 text-left transition-all hover:border-[#14307A] hover:shadow-sm dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                            {dict.roles[roleKey]}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-[#475569] dark:text-slate-400">
                            {entityDeans.length} entités configurées
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => quickDemoLogin('DOYEN', rememberMe, entityDeans[0]?.entityId as EntityCode)}
                          className="shrink-0 rounded-md bg-[#E8EEFB] px-2 py-0.5 text-[10px] font-semibold text-[#14307A] hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300"
                        >
                          {copy.enterBtn}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {entityDeans.map((dean) => (
                          <button
                            key={dean.id}
                            type="button"
                            title={`${dean.nomComplet} (${dean.email})`}
                            onClick={() =>
                              quickDemoLogin('DOYEN', rememberMe, dean.entityId as EntityCode)
                            }
                            className="rounded border border-[#E3E8EF] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-semibold text-[#14307A] hover:border-[#14307A] hover:bg-[#E8EEFB] dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300 dark:hover:border-blue-500"
                          >
                            {dean.entityId}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => quickDemoLogin(roleKey, rememberMe)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[#E3E8EF] bg-white p-3 text-left transition-all hover:border-[#14307A] hover:shadow-sm dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#0F172A] group-hover:text-[#14307A] dark:text-white dark:group-hover:text-blue-400">
                          {dict.roles[roleKey]}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#475569] dark:text-slate-400">
                        {matched?.nomComplet || scopeInfo.badge} · {scopeInfo.scopeHint}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-[#E8EEFB] px-2 py-0.5 text-[10px] font-semibold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                      {copy.enterBtn}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
          )}
        </div>

        <div className="mx-auto mt-8 w-full max-w-xl text-center text-[11px] text-[#64748B] dark:text-slate-400">
          {db.platformConfig.nomApplication} · {dict.app.direction} — {dict.app.institution}
        </div>
      </main>

      <Modal
        open={googleModalOpen}
        onClose={() => !googleLoading && setGoogleModalOpen(false)}
        title={copy.googleModalTitle}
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
                {copy.googleChooseTitle}
              </div>
              <div className="mt-0.5">
                {copy.googleChooseSubtitle}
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
                          {dict.roles[u.role]}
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
                {copy.googleUseOtherBtn}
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
                  {copy.googleEmailLabel}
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
                  placeholder={copy.googleEmailPlaceholder}
                  className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  {copy.googleNameLabel}
                </label>
                <input
                  type="text"
                  value={googleNameInput}
                  onChange={(e) => setGoogleNameInput(e.target.value)}
                  placeholder={copy.googleNamePlaceholder}
                  className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    {copy.googleRoleLabel}
                  </label>
                  <select
                    value={googleFallbackRole}
                    onChange={(e) =>
                      setGoogleFallbackRole(e.target.value as UserRole)
                    }
                    className="w-full rounded-xl border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {(Object.keys(dict.roles) as UserRole[]).map((r) => (
                      <option key={r} value={r}>
                        {dict.roles[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    {copy.googleEntityLabel}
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
                  {copy.googleBackAccountsBtn}
                </button>
                <button
                  type="submit"
                  disabled={googleLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {googleLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{copy.googleConnecting}</span>
                    </>
                  ) : (
                    <span>{copy.googleConfirmBtn}</span>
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
        title={copy.termsModalTitle}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
          <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-700 dark:bg-slate-900/70">
            <p className="font-semibold text-[#0F172A] dark:text-white">
              {copy.termsEngagementTitle}
            </p>
            <p className="mt-1">
              {copy.termsEngagementText}
            </p>
          </div>

          <ul className="space-y-2 pl-4 list-disc">
            {copy.termsBullets.map((b) => (
              <li key={b.title}>
                <strong>{b.title}</strong> {b.text}
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-end gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTermsModalOpen(false)}
              className="whitespace-nowrap shrink-0 rounded-xl border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copy.termsCloseBtn}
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
              {copy.termsAcceptBtn}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
