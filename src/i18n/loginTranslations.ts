// Dictionnaire multilingue pour l'écran de connexion et d'inscription candidat GP7 Web
import { AppLanguage, UserRole } from '../types/academic';

export interface LoginCopy {
  heroQuote: string;
  heroSubtitle: string;
  heroBullets: Array<{ title: string; desc: string }>;
  backToLanding: string;
  toggleThemeAria: string;
  tabLogin: string;
  tabRegister: string;
  loginTitle: string;
  loginSubtitle: string;
  errMissingCreds: string;
  errInvalidCreds: string;
  resendLinkBtn: string;
  confirmEmailNowBtn: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  passwordLabel: string;
  forgotLink: string;
  passwordPlaceholder: string;
  showPasswordAria: string;
  hidePasswordAria: string;
  rememberMe: string;
  verifyingAccess: string;
  signInBtn: string;
  orSeparator: string;
  continueWithGoogle: string;
  simulationTag: string;
  secureConnectionNote: string;
  firstLoginTestHint: string;
  // Registration
  registerTitle: string;
  registerSubtitle: string;
  checkInboxTitle: string;
  registeredAddressLabel: string;
  spamHint: string;
  resendLinkShort: string;
  goToLoginBtn: string;
  errMissingName: string;
  errEmailFormat: string;
  errPasswordWeak: string;
  errPasswordMismatch: string;
  errTermsRequired: string;
  firstNameLabel: string;
  firstNamePlaceholder: string;
  lastNameLabel: string;
  lastNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  emailFormatHint: string;
  regPasswordPlaceholder: string;
  passwordRuleHint: string;
  passwordStrengthLabel: string;
  strengthNone: string;
  strengthWeak: string;
  strengthMedium: string;
  strengthStrong: string;
  criteriaLength: string;
  criteriaUpper: string;
  criteriaLower: string;
  criteriaDigit: string;
  criteriaSpecial: string;
  confirmPasswordLabel: string;
  confirmPasswordPlaceholder: string;
  passwordsNoMatchHint: string;
  acceptTermsPrefix: string;
  acceptTermsLink: string;
  acceptTermsSuffix: string;
  creatingAccount: string;
  createAccountBtn: string;
  showLabel: string;
  hideLabel: string;
  // Email verification
  emailVerifyTitle: string;
  emailVerifySubtitle: string;
  emailVerifyChecking: string;
  emailVerifyDefaultError: string;
  emailVerifyDoneTitle: string;
  emailVerifyDoneDefault: string;
  receiveNewLinkTitle: string;
  yourEmailPlaceholder: string;
  resendBtn: string;
  confirmNowBtn: string;
  backToLoginBtn: string;
  // Invitation
  inviteTitle: string;
  inviteSubtitle: string;
  inviteChecking: string;
  inviteInvalidDefault: string;
  goToLoginPageBtn: string;
  emailField: string;
  entityField: string;
  dregCentral: string;
  assignedFunctionField: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  createPasswordLabel: string;
  createPasswordPlaceholder: string;
  laterBtn: string;
  activatingBtn: string;
  createPasswordSubmitBtn: string;
  inviteActivateError: string;
  // First login reset
  firstResetTitle: string;
  firstResetPrefix: string;
  firstResetNotice: string;
  newPasswordLabel: string;
  newPasswordPlaceholder: string;
  confirmNewPasswordLabel: string;
  confirmNewPasswordPlaceholder: string;
  cancelBtn: string;
  savingBtn: string;
  validateAndEnterBtn: string;
  errResetMismatch: string;
  errResetFailed: string;
  // 2FA
  twoFaTitle: string;
  twoFaSensitivePrefix: string;
  twoFaNoticePrefix: string;
  twoFaNoticeSuffix: string;
  twoFaCodeLabel: string;
  twoFaValidating: string;
  twoFaConfirmBtn: string;
  errTwoFaInvalid: string;
  // Forgot password
  forgotTitle: string;
  forgotSubtitle: string;
  forgotSentTitle: string;
  forgotSentText: (id: string) => string;
  forgotIdLabel: string;
  forgotIdPlaceholder: string;
  errForgotInput: string;
  backBtn: string;
  sendInstructionsBtn: string;
  // Demo quick login
  demoTitle: string;
  demoSubtitle: string;
  enterBtn: string;
  demoScopes: Record<UserRole, { badge: string; scopeHint: string }>;
  // Google modal
  googleModalTitle: string;
  googleChooseTitle: string;
  googleChooseSubtitle: string;
  googleUseOtherBtn: string;
  googleEmailLabel: string;
  googleEmailPlaceholder: string;
  googleNameLabel: string;
  googleNamePlaceholder: string;
  googleRoleLabel: string;
  googleEntityLabel: string;
  googleBackAccountsBtn: string;
  googleConnecting: string;
  googleConfirmBtn: string;
  googleDeniedDefault: string;
  // Terms modal
  termsModalTitle: string;
  termsEngagementTitle: string;
  termsEngagementText: string;
  termsBullets: Array<{ title: string; text: string }>;
  termsCloseBtn: string;
  termsAcceptBtn: string;
}

const FR_LOGIN: LoginCopy = {
  heroQuote:
    '« Une gouvernance académique fiable, traçable et transparente pour chaque étudiant et chaque faculté. »',
  heroSubtitle:
    'Plateforme unifiée des dossiers étudiants, inscriptions pédagogiques, délibérations et actes officiels de la DReg.',
  heroBullets: [
    {
      title: 'Contrôle réglementaire automatisé',
      desc: 'Vérification préalable du dossier (Note 3) et validation des frais (Note 5) intégrées au parcours.',
    },
    {
      title: 'Espaces cloisonnés par profil et entité',
      desc: 'FAMV, FLA, IERAH/ISSERS, FASCH et Bureau Central du Registraire réunis sous un même référentiel.',
    },
    {
      title: 'Actes infalsifiables avec code QR',
      desc: 'Chaque diplôme, attestation ou relevé émis est numéroté et vérifiable publiquement.',
    },
  ],
  backToLanding: 'Retour à l’accueil',
  toggleThemeAria: 'Basculer le thème clair ou sombre',
  tabLogin: 'Se connecter',
  tabRegister: 'Créer un compte',
  loginTitle: 'Se connecter ou Créer un compte',
  loginSubtitle:
    'Accédez à votre espace universitaire UEH ou à votre dossier de candidature.',
  errMissingCreds:
    'Veuillez renseigner votre identifiant (code étudiant, NIF, CIN ou courriel) et votre mot de passe.',
  errInvalidCreds: 'Identifiants invalides.',
  resendLinkBtn: 'Renvoyer le lien de confirmation',
  confirmEmailNowBtn: 'Confirmer mon adresse e-mail maintenant',
  identifierLabel: 'Identifiant (Code étudiant, NIF, CIN ou courriel)',
  identifierPlaceholder: 'Ex. admin.gp7@ueh.edu.ht ou UEH-2021-FAMV-00101',
  passwordLabel: 'Mot de passe',
  forgotLink: 'Mot de passe oublié ?',
  passwordPlaceholder: 'Saisissez votre mot de passe (démo : GP7@2025)',
  showPasswordAria: 'Afficher le mot de passe',
  hidePasswordAria: 'Masquer le mot de passe',
  rememberMe: 'Se souvenir de moi sur cet appareil',
  verifyingAccess: 'Vérification des accès…',
  signInBtn: 'Se connecter',
  orSeparator: 'ou',
  continueWithGoogle: 'Continuer avec Google',
  simulationTag: 'Simulation',
  secureConnectionNote:
    'Connexion sécurisée · Actions tracées dans le journal d’audit',
  firstLoginTestHint: 'Test 1re connexion (changement MDP imposé) :',
  registerTitle: 'Créer un compte candidat UEH',
  registerSubtitle:
    'Utilisez une adresse e-mail valide et active. Un lien de confirmation automatique vous sera envoyé pour valider votre compte avant la soumission de votre candidature.',
  checkInboxTitle: 'Vérifiez votre boîte e-mail',
  registeredAddressLabel: 'Adresse enregistrée :',
  spamHint:
    'Pensez à vérifier votre dossier « Courrier indésirable / Spams ».',
  resendLinkShort: 'Renvoyer le lien',
  goToLoginBtn: 'Aller à la connexion',
  errMissingName: 'Veuillez indiquer votre prénom et votre nom.',
  errEmailFormat: 'Format requis: exemple@domaine.com',
  errPasswordWeak:
    'Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial.',
  errPasswordMismatch:
    'Les deux saisies du mot de passe ne correspondent pas.',
  errTermsRequired:
    'Veuillez cocher « J’accepte les termes et conditions » pour continuer.',
  firstNameLabel: 'Prénom *',
  firstNamePlaceholder: 'Ex. Widline',
  lastNameLabel: 'Nom *',
  lastNamePlaceholder: 'Ex. Jean-Baptiste',
  emailLabel: 'Email *',
  emailPlaceholder: 'exemple@domaine.com',
  emailFormatHint: 'Format requis: exemple@domaine.com',
  regPasswordPlaceholder: 'Saisissez votre mot de passe',
  passwordRuleHint:
    'Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial.',
  passwordStrengthLabel: 'Robustesse du mot de passe',
  strengthNone: 'Non saisi',
  strengthWeak: 'Faible',
  strengthMedium: 'Moyen',
  strengthStrong: 'Fort',
  criteriaLength: 'Au moins 8 caractères',
  criteriaUpper: 'Une lettre majuscule (A–Z)',
  criteriaLower: 'Une lettre minuscule (a–z)',
  criteriaDigit: 'Un chiffre (0–9)',
  criteriaSpecial: 'Un caractère spécial (!@#$…)',
  confirmPasswordLabel: 'Confirmer le mot de passe *',
  confirmPasswordPlaceholder: 'Ressaisissez votre mot de passe',
  passwordsNoMatchHint: 'Les mots de passe ne correspondent pas encore.',
  acceptTermsPrefix: 'J’accepte les ',
  acceptTermsLink: 'termes et conditions',
  acceptTermsSuffix: ' du portail d’admission de l’UEH. *',
  creatingAccount: 'Création du compte…',
  createAccountBtn: 'Créer mon compte et envoyer le lien',
  showLabel: 'Afficher',
  hideLabel: 'Masquer',
  emailVerifyTitle: 'Confirmation de votre adresse e-mail',
  emailVerifySubtitle: 'Validation sécurisée de votre compte candidat UEH.',
  emailVerifyChecking:
    'Vérification de votre lien de confirmation en cours…',
  emailVerifyDefaultError:
    'Ce lien de confirmation est invalide ou a expiré.',
  emailVerifyDoneTitle: 'Adresse e-mail confirmée',
  emailVerifyDoneDefault: 'Adresse e-mail confirmée.',
  receiveNewLinkTitle: 'Recevoir un nouveau lien de confirmation',
  yourEmailPlaceholder: 'Votre adresse e-mail',
  resendBtn: 'Renvoyer',
  confirmNowBtn: 'Confirmer maintenant',
  backToLoginBtn: 'Retour à la connexion',
  inviteTitle: 'Activation de compte & mot de passe',
  inviteSubtitle:
    'Créez votre mot de passe personnel pour accéder à votre espace GP7 Web.',
  inviteChecking: 'Vérification sécurisée de votre lien d’invitation…',
  inviteInvalidDefault: 'Ce lien d’invitation n’est plus valide ou a expiré.',
  goToLoginPageBtn: 'Aller à la page de connexion',
  emailField: 'Courriel :',
  entityField: 'Entité :',
  dregCentral: 'DReg Centrale',
  assignedFunctionField: 'Fonction attribuée :',
  fullNameLabel: 'Nom complet',
  fullNamePlaceholder: 'Prénom et Nom',
  createPasswordLabel: 'Créer votre mot de passe *',
  createPasswordPlaceholder: 'Au moins 8 caractères (lettres + chiffres)',
  laterBtn: 'Plus tard',
  activatingBtn: 'Activation…',
  createPasswordSubmitBtn: 'Créer mon mot de passe et accéder',
  inviteActivateError: 'Activation du compte impossible.',
  firstResetTitle: 'Changement de mot de passe requis',
  firstResetPrefix: 'Première connexion de',
  firstResetNotice:
    'Pour votre sécurité, définissez un mot de passe personnel d’au moins 8 caractères contenant au moins une lettre et un chiffre.',
  newPasswordLabel: 'Nouveau mot de passe personnel',
  newPasswordPlaceholder: 'Ex. MonMotDePasse2025',
  confirmNewPasswordLabel: 'Confirmer le nouveau mot de passe',
  confirmNewPasswordPlaceholder: 'Saisissez à nouveau le mot de passe',
  cancelBtn: 'Annuler',
  savingBtn: 'Enregistrement…',
  validateAndEnterBtn: 'Valider et ouvrir ma session',
  errResetMismatch:
    'Les deux saisies du nouveau mot de passe ne correspondent pas.',
  errResetFailed: 'Impossible de mettre à jour le mot de passe.',
  twoFaTitle: 'Vérification en deux étapes (2FA)',
  twoFaSensitivePrefix: 'Profil sensible :',
  twoFaNoticePrefix:
    'Un code de sécurité à 6 chiffres est requis pour ouvrir cette session. Dans cet environnement de démonstration, saisissez',
  twoFaNoticeSuffix: '(ou tout code à 6 chiffres).',
  twoFaCodeLabel: 'Code de vérification à 6 chiffres',
  twoFaValidating: 'Validation…',
  twoFaConfirmBtn: 'Confirmer et accéder',
  errTwoFaInvalid: 'Code de vérification invalide.',
  forgotTitle: 'Réinitialisation du mot de passe',
  forgotSubtitle:
    'Indiquez votre courriel UEH ou votre matricule pour recevoir un lien de réinitialisation.',
  forgotSentTitle: 'Demande enregistrée (simulation)',
  forgotSentText: (id) =>
    `Si un compte actif correspond à ${id}, un message contenant les instructions temporaires vient d’être préparé. En cas d’urgence, présentez-vous au secrétariat de votre entité.`,
  forgotIdLabel: 'Courriel institutionnel ou Code étudiant',
  forgotIdPlaceholder: 'ex. prenom.nom@etu.ueh.edu.ht',
  errForgotInput:
    'Veuillez saisir votre courriel institutionnel ou votre code étudiant UEH.',
  backBtn: 'Retour',
  sendInstructionsBtn: 'Envoyer les instructions',
  demoTitle: 'Accès de démonstration en un clic (8 profils)',
  demoSubtitle: 'Ouverture directe du tableau de bord',
  enterBtn: 'Entrer',
  demoScopes: {
    ADMIN: { badge: 'Superuser', scopeHint: 'Toutes entités' },
    REGISTRAIRE_CENTRAL: { badge: 'DReg Centrale', scopeHint: 'UEH National' },
    DOYEN: { badge: 'Décanat', scopeHint: 'FAMV · Damien' },
    SECRETARIAT: { badge: 'Registrariat', scopeHint: 'Scolarité FAMV' },
    PROFESSEUR: { badge: 'Enseignant', scopeHint: 'Notes & cours' },
    ETUDIANT: { badge: 'Étudiant', scopeHint: 'Scolarité & notes' },
    CANDIDAT: {
      badge: 'Candidat admission',
      scopeHint: 'Non rattaché · 4 rubriques',
    },
    AUDITEUR: { badge: 'Audit interne', scopeHint: 'Lecture seule' },
  },
  googleModalTitle: 'Se connecter avec Google (Simulation OAuth)',
  googleChooseTitle: 'Choisir un compte Google pour accéder à GP7 Web',
  googleChooseSubtitle:
    'Environnement de démonstration : sélectionnez un compte lié UEH ou saisissez n’importe quelle adresse Google.',
  googleUseOtherBtn: 'Utiliser un autre compte Google (ex. @gmail.com)',
  googleEmailLabel: 'Adresse courriel Google *',
  googleEmailPlaceholder: 'ex. prenom.nom@gmail.com',
  googleNameLabel: 'Nom complet Google (optionnel)',
  googleNamePlaceholder: 'Ex. Jean-Philippe Nelson',
  googleRoleLabel: 'Profil simulé si nouveau courriel',
  googleEntityLabel: 'Entité de rattachement',
  googleBackAccountsBtn: 'Retour aux comptes',
  googleConnecting: 'Connexion Google…',
  googleConfirmBtn: 'Valider avec Google',
  googleDeniedDefault: 'Connexion Google refusée.',
  termsModalTitle: 'Termes et conditions — Portail d’admission UEH',
  termsEngagementTitle:
    'Engagement du candidat — Direction du Bureau du Registraire (UEH)',
  termsEngagementText:
    'La création de votre compte constitue la première étape officielle de votre parcours d’admission à l’Université d’État d’Haïti.',
  termsBullets: [
    {
      title: 'Exactitude des informations :',
      text: 'vous vous engagez à fournir des renseignements exacts et conformes à vos pièces officielles d’état civil et scolaires.',
    },
    {
      title: 'Adresse e-mail personnelle :',
      text: 'votre adresse e-mail doit être valide et vérifiée par lien de confirmation afin de recevoir vos notifications et résultats.',
    },
    {
      title: 'Profil et téléphone obligatoires :',
      text: 'après connexion, votre numéro de téléphone et vos informations complètes doivent être renseignés dans votre profil candidat.',
    },
    {
      title: 'Choix des entités :',
      text: 'vous pouvez formuler au maximum 3 candidatures vers les entités et programmes ouverts durant la campagne en cours.',
    },
    {
      title: 'Authenticité des pièces :',
      text: 'les originaux des documents téléversés devront être présentés au secrétariat de l’entité en cas d’admission ou de contrôle.',
    },
  ],
  termsCloseBtn: 'Fermer',
  termsAcceptBtn: 'J’accepte et fermer',
};

const EN_LOGIN: LoginCopy = {
  heroQuote:
    '“Reliable, traceable, and transparent academic governance for every student and every faculty.”',
  heroSubtitle:
    'Unified platform for student records, course registrations, deliberations, and official DReg deeds.',
  heroBullets: [
    {
      title: 'Automated regulatory control',
      desc: 'Preliminary record check (Note 3) and fee validation (Note 5) built directly into the workflow.',
    },
    {
      title: 'Role and entity isolated workspaces',
      desc: 'FAMV, FLA, IERAH/ISSERS, FASCH, and the Central Registrar’s Office united under one standard.',
    },
    {
      title: 'Tamper-proof deeds with QR code',
      desc: 'Every issued diploma, certificate, or transcript is serialized and publicly verifiable.',
    },
  ],
  backToLanding: 'Back to Home',
  toggleThemeAria: 'Toggle light or dark theme',
  tabLogin: 'Sign in',
  tabRegister: 'Create Account',
  loginTitle: 'Sign in or Create Account',
  loginSubtitle:
    'Access your UEH academic workspace or your admission application file.',
  errMissingCreds:
    'Please enter your identifier (student code, NIF, CIN, or email) and password.',
  errInvalidCreds: 'Invalid credentials.',
  resendLinkBtn: 'Resend confirmation link',
  confirmEmailNowBtn: 'Confirm my email address now',
  identifierLabel: 'Identifier (Student Code, NIF, CIN, or Email)',
  identifierPlaceholder: 'e.g. admin.gp7@ueh.edu.ht or UEH-2021-FAMV-00101',
  passwordLabel: 'Password',
  forgotLink: 'Forgot password?',
  passwordPlaceholder: 'Enter your password (demo: GP7@2025)',
  showPasswordAria: 'Show password',
  hidePasswordAria: 'Hide password',
  rememberMe: 'Remember me on this device',
  verifyingAccess: 'Verifying access…',
  signInBtn: 'Sign in',
  orSeparator: 'or',
  continueWithGoogle: 'Continue with Google',
  simulationTag: 'Simulation',
  secureConnectionNote: 'Secure login · Actions logged in the audit trail',
  firstLoginTestHint: 'First-login test (forced password reset):',
  registerTitle: 'Create a UEH Candidate Account',
  registerSubtitle:
    'Use a valid, active email address. An automatic confirmation link will be sent to verify your account before submitting your application.',
  checkInboxTitle: 'Check your email inbox',
  registeredAddressLabel: 'Registered email:',
  spamHint: 'Remember to check your Junk / Spam folder.',
  resendLinkShort: 'Resend link',
  goToLoginBtn: 'Go to sign in',
  errMissingName: 'Please enter your first and last name.',
  errEmailFormat: 'Required format: example@domain.com',
  errPasswordWeak:
    'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one digit, and one special character.',
  errPasswordMismatch: 'The two password entries do not match.',
  errTermsRequired: 'Please check “I accept the terms and conditions” to continue.',
  firstNameLabel: 'First Name *',
  firstNamePlaceholder: 'e.g. Widline',
  lastNameLabel: 'Last Name *',
  lastNamePlaceholder: 'e.g. Jean-Baptiste',
  emailLabel: 'Email *',
  emailPlaceholder: 'example@domain.com',
  emailFormatHint: 'Required format: example@domain.com',
  regPasswordPlaceholder: 'Enter your password',
  passwordRuleHint:
    'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one digit, and one special character.',
  passwordStrengthLabel: 'Password strength',
  strengthNone: 'Not entered',
  strengthWeak: 'Weak',
  strengthMedium: 'Medium',
  strengthStrong: 'Strong',
  criteriaLength: 'At least 8 characters',
  criteriaUpper: 'One uppercase letter (A–Z)',
  criteriaLower: 'One lowercase letter (a–z)',
  criteriaDigit: 'One digit (0–9)',
  criteriaSpecial: 'One special character (!@#$…)',
  confirmPasswordLabel: 'Confirm Password *',
  confirmPasswordPlaceholder: 'Re-enter your password',
  passwordsNoMatchHint: 'Passwords do not match yet.',
  acceptTermsPrefix: 'I accept the ',
  acceptTermsLink: 'terms and conditions',
  acceptTermsSuffix: ' of the UEH admissions portal. *',
  creatingAccount: 'Creating account…',
  createAccountBtn: 'Create my account and send link',
  showLabel: 'Show',
  hideLabel: 'Hide',
  emailVerifyTitle: 'Email Address Confirmation',
  emailVerifySubtitle: 'Secure verification of your UEH candidate account.',
  emailVerifyChecking: 'Verifying your confirmation link…',
  emailVerifyDefaultError: 'This confirmation link is invalid or has expired.',
  emailVerifyDoneTitle: 'Email address confirmed',
  emailVerifyDoneDefault: 'Email address confirmed.',
  receiveNewLinkTitle: 'Receive a new confirmation link',
  yourEmailPlaceholder: 'Your email address',
  resendBtn: 'Resend',
  confirmNowBtn: 'Confirm now',
  backToLoginBtn: 'Back to sign in',
  inviteTitle: 'Account Activation & Password',
  inviteSubtitle:
    'Create your personal password to access your GP7 Web workspace.',
  inviteChecking: 'Verifying your invitation link…',
  inviteInvalidDefault: 'This invitation link is no longer valid or has expired.',
  goToLoginPageBtn: 'Go to sign-in page',
  emailField: 'Email:',
  entityField: 'Entity:',
  dregCentral: 'Central DReg',
  assignedFunctionField: 'Assigned Role:',
  fullNameLabel: 'Full Name',
  fullNamePlaceholder: 'First and Last Name',
  createPasswordLabel: 'Create your password *',
  createPasswordPlaceholder: 'At least 8 characters (letters + digits)',
  laterBtn: 'Later',
  activatingBtn: 'Activating…',
  createPasswordSubmitBtn: 'Create password and access workspace',
  inviteActivateError: 'Unable to activate account.',
  firstResetTitle: 'Password Change Required',
  firstResetPrefix: 'First sign-in for',
  firstResetNotice:
    'For your security, set a personal password of at least 8 characters containing at least one letter and one digit.',
  newPasswordLabel: 'New personal password',
  newPasswordPlaceholder: 'e.g. MyPassword2025',
  confirmNewPasswordLabel: 'Confirm new password',
  confirmNewPasswordPlaceholder: 'Re-enter the password',
  cancelBtn: 'Cancel',
  savingBtn: 'Saving…',
  validateAndEnterBtn: 'Save and open my session',
  errResetMismatch: 'The two new password entries do not match.',
  errResetFailed: 'Unable to update password.',
  twoFaTitle: 'Two-Factor Verification (2FA)',
  twoFaSensitivePrefix: 'Sensitive profile:',
  twoFaNoticePrefix:
    'A 6-digit security code is required to open this session. In this demo environment, enter',
  twoFaNoticeSuffix: '(or any 6-digit code).',
  twoFaCodeLabel: '6-digit verification code',
  twoFaValidating: 'Validating…',
  twoFaConfirmBtn: 'Confirm and sign in',
  errTwoFaInvalid: 'Invalid verification code.',
  forgotTitle: 'Password Reset',
  forgotSubtitle:
    'Enter your UEH email or student code to receive a reset link.',
  forgotSentTitle: 'Request recorded (simulation)',
  forgotSentText: (id) =>
    `If an active account matches ${id}, a message with temporary instructions has been prepared. For urgent assistance, visit your entity secretariat.`,
  forgotIdLabel: 'Institutional Email or Student Code',
  forgotIdPlaceholder: 'e.g. firstname.lastname@etu.ueh.edu.ht',
  errForgotInput: 'Please enter your institutional email or UEH student code.',
  backBtn: 'Back',
  sendInstructionsBtn: 'Send instructions',
  demoTitle: 'One-click Demo Access (8 profiles)',
  demoSubtitle: 'Direct access to dashboard',
  enterBtn: 'Enter',
  demoScopes: {
    ADMIN: { badge: 'Superuser', scopeHint: 'All entities' },
    REGISTRAIRE_CENTRAL: { badge: 'Central DReg', scopeHint: 'UEH National' },
    DOYEN: { badge: 'Dean’s Office', scopeHint: 'FAMV · Damien' },
    SECRETARIAT: { badge: 'Registrar', scopeHint: 'FAMV Records' },
    PROFESSEUR: { badge: 'Faculty', scopeHint: 'Grades & courses' },
    ETUDIANT: { badge: 'Student', scopeHint: 'Records & grades' },
    CANDIDAT: {
      badge: 'Admission Candidate',
      scopeHint: 'Unassigned · 4 sections',
    },
    AUDITEUR: { badge: 'Internal Audit', scopeHint: 'Read-only' },
  },
  googleModalTitle: 'Sign in with Google (OAuth Simulation)',
  googleChooseTitle: 'Choose a Google account to access GP7 Web',
  googleChooseSubtitle:
    'Demo environment: select a linked UEH account or enter any Google email address.',
  googleUseOtherBtn: 'Use another Google account (e.g. @gmail.com)',
  googleEmailLabel: 'Google Email Address *',
  googleEmailPlaceholder: 'e.g. firstname.lastname@gmail.com',
  googleNameLabel: 'Google Full Name (optional)',
  googleNamePlaceholder: 'e.g. Jean-Philippe Nelson',
  googleRoleLabel: 'Simulated role if new email',
  googleEntityLabel: 'Assigned Entity',
  googleBackAccountsBtn: 'Back to accounts',
  googleConnecting: 'Connecting Google…',
  googleConfirmBtn: 'Continue with Google',
  googleDeniedDefault: 'Google sign-in denied.',
  termsModalTitle: 'Terms and Conditions — UEH Admissions Portal',
  termsEngagementTitle:
    'Candidate Commitment — Office of the Registrar (UEH)',
  termsEngagementText:
    'Creating your account is the first official step in your admission process at the State University of Haiti.',
  termsBullets: [
    {
      title: 'Accuracy of information:',
      text: 'you agree to provide accurate details matching your official civil status and school documents.',
    },
    {
      title: 'Personal email address:',
      text: 'your email must be valid and confirmed via verification link to receive notifications and results.',
    },
    {
      title: 'Required profile and phone:',
      text: 'after signing in, your phone number and complete information must be filled out in your candidate profile.',
    },
    {
      title: 'Entity choices:',
      text: 'you may submit a maximum of 3 applications to open entities and programs during the current campaign.',
    },
    {
      title: 'Document authenticity:',
      text: 'originals of uploaded documents must be presented to the entity secretariat upon admission or verification.',
    },
  ],
  termsCloseBtn: 'Close',
  termsAcceptBtn: 'Accept and close',
};

const HT_LOGIN: LoginCopy = {
  heroQuote:
    '« Yon gouvènans akademik ki fyab, trasab e transparan pou chak etidyan ak chak fakilte. »',
  heroSubtitle:
    'Platfòm inifye pou dosye etidyan, enskripsyon kou, deliberasyon ak zak ofisyèl DReg yo.',
  heroBullets: [
    {
      title: 'Kontwòl reglemantè otomatik',
      desc: 'Verifikasyon dosye alavans (Nòt 3) ak validasyon frè yo (Nòt 5) entegre nan pakou a.',
    },
    {
      title: 'Espas separe pa pwofil ak antite',
      desc: 'FAMV, FLA, IERAH/ISSERS, FASCH ak Biwo Santral Rejis la reyini anba yon sèl referansyèl.',
    },
    {
      title: 'Zak infalsifyab ak kòd QR',
      desc: 'Chak diplòm, atestasyon oswa relve nòt ki soti gen nimewo seri epi li verifyab piblikman.',
    },
  ],
  backToLanding: 'Retounen lakay',
  toggleThemeAria: 'Chanje tèm klè oswa fonse',
  tabLogin: 'Konekte',
  tabRegister: 'Kreye yon kont',
  loginTitle: 'Konekte oswa Kreye yon kont',
  loginSubtitle: 'Aksede espas inivèsitè UEH ou a oswa dosye kandidati w la.',
  errMissingCreds:
    'Tanpri antre idantifyan ou (kòd etidyan, NIF, CIN oswa imèl) ak modpas ou.',
  errInvalidCreds: 'Idantifyan yo pa kòrèk.',
  resendLinkBtn: 'Revoye lyen konfimasyon an',
  confirmEmailNowBtn: 'Konfime adrès imèl mwen kounye a',
  identifierLabel: 'Idantifyan (Kòd etidyan, NIF, CIN oswa imèl)',
  identifierPlaceholder: 'Egz. admin.gp7@ueh.edu.ht oswa UEH-2021-FAMV-00101',
  passwordLabel: 'Modpas',
  forgotLink: 'Ou bliye modpas ou ?',
  passwordPlaceholder: 'Antre modpas ou (demo : GP7@2025)',
  showPasswordAria: 'Montre modpas la',
  hidePasswordAria: 'Kache modpas la',
  rememberMe: 'Sonje mwen sou aparèy sa a',
  verifyingAccess: 'Verifikasyon aksè yo…',
  signInBtn: 'Konekte',
  orSeparator: 'oswa',
  continueWithGoogle: 'Kontinye ak Google',
  simulationTag: 'Similasyon',
  secureConnectionNote:
    'Koneksyon sekirize · Aksyon yo anregistre nan jounal odit la',
  firstLoginTestHint: 'Tès 1ye koneksyon (chanjman modpas obligatwa) :',
  registerTitle: 'Kreye yon kont kandida UEH',
  registerSubtitle:
    'Itilize yon adrès imèl ki valid e aktif. Yon lyen konfimasyon otomatik ap voye ba ou pou valide kont ou anvan ou soumèt kandidati w.',
  checkInboxTitle: 'Verifye bwat imèl ou',
  registeredAddressLabel: 'Adrès anregistre :',
  spamHint: 'Sonje tcheke dosye « Courrier indésirable / Spams » ou.',
  resendLinkShort: 'Revoye lyen an',
  goToLoginBtn: 'Ale nan koneksyon',
  errMissingName: 'Tanpri antre prenon ou ak non ou.',
  errEmailFormat: 'Fòma obligatwa: exemple@domaine.com',
  errPasswordWeak:
    'Modpas la dwe gen omwen 8 karaktè, yon lèt majiskil, yon lèt miniskil, yon chif ak yon karaktè espesyal.',
  errPasswordMismatch: 'De modpas yo pa koresponn.',
  errTermsRequired:
    'Tanpri koche « Mwen aksepte tèm ak kondisyon yo » pou kontinye.',
  firstNameLabel: 'Prenon *',
  firstNamePlaceholder: 'Egz. Widline',
  lastNameLabel: 'Non *',
  lastNamePlaceholder: 'Egz. Jean-Baptiste',
  emailLabel: 'Imèl *',
  emailPlaceholder: 'exemple@domaine.com',
  emailFormatHint: 'Fòma obligatwa: exemple@domaine.com',
  regPasswordPlaceholder: 'Antre modpas ou',
  passwordRuleHint:
    'Modpas la dwe gen omwen 8 karaktè, yon lèt majiskil, yon lèt miniskil, yon chif ak yon karaktè espesyal.',
  passwordStrengthLabel: 'Fòs modpas la',
  strengthNone: 'Poko antre',
  strengthWeak: 'Fèb',
  strengthMedium: 'Mwayen',
  strengthStrong: 'Fò',
  criteriaLength: 'Omwen 8 karaktè',
  criteriaUpper: 'Yon lèt majiskil (A–Z)',
  criteriaLower: 'Yon lèt miniskil (a–z)',
  criteriaDigit: 'Yon chif (0–9)',
  criteriaSpecial: 'Yon karaktè espesyal (!@#$…)',
  confirmPasswordLabel: 'Konfime modpas la *',
  confirmPasswordPlaceholder: 'Antre modpas la ankò',
  passwordsNoMatchHint: 'Modpas yo poko koresponn.',
  acceptTermsPrefix: 'Mwen aksepte ',
  acceptTermsLink: 'tèm ak kondisyon yo',
  acceptTermsSuffix: ' pou pòtay admisyon UEH la. *',
  creatingAccount: 'Kreyasyon kont la…',
  createAccountBtn: 'Kreye kont mwen epi voye lyen an',
  showLabel: 'Montre',
  hideLabel: 'Kache',
  emailVerifyTitle: 'Konfimasyon adrès imèl ou',
  emailVerifySubtitle: 'Validasyon sekirize kont kandida UEH ou a.',
  emailVerifyChecking: 'Verifikasyon lyen konfimasyon ou an ap fèt…',
  emailVerifyDefaultError: 'Lyen konfimasyon sa a pa valid oswa li ekspire.',
  emailVerifyDoneTitle: 'Adrès imèl konfime',
  emailVerifyDoneDefault: 'Adrès imèl konfime.',
  receiveNewLinkTitle: 'Resevwa yon nouvo lyen konfimasyon',
  yourEmailPlaceholder: 'Adrès imèl ou',
  resendBtn: 'Revoye',
  confirmNowBtn: 'Konfime kounye a',
  backToLoginBtn: 'Retounen nan koneksyon',
  inviteTitle: 'Aktivasyon kont ak modpas',
  inviteSubtitle:
    'Kreye modpas pèsonèl ou pou aksede espas GP7 Web ou a.',
  inviteChecking: 'Verifikasyon sekirize lyen envitasyon ou a…',
  inviteInvalidDefault: 'Lyen envitasyon sa a pa valid ankò oswa li ekspire.',
  goToLoginPageBtn: 'Ale nan paj koneksyon an',
  emailField: 'Imèl :',
  entityField: 'Antite :',
  dregCentral: 'DReg Santral',
  assignedFunctionField: 'Fonksyon ki atribye :',
  fullNameLabel: 'Non konplè',
  fullNamePlaceholder: 'Prenon ak Non',
  createPasswordLabel: 'Kreye modpas ou *',
  createPasswordPlaceholder: 'Omwen 8 karaktè (lèt + chif)',
  laterBtn: 'Pita',
  activatingBtn: 'Aktivasyon…',
  createPasswordSubmitBtn: 'Kreye modpas mwen epi aksede',
  inviteActivateError: 'Enposib aktive kont la.',
  firstResetTitle: 'Chanjman modpas obligatwa',
  firstResetPrefix: 'Premye koneksyon pou',
  firstResetNotice:
    'Pou sekirite ou, chwazi yon modpas pèsonèl ki gen omwen 8 karaktè ak omwen yon lèt ak yon chif.',
  newPasswordLabel: 'Nouvo modpas pèsonèl',
  newPasswordPlaceholder: 'Egz. ModPasMwen2025',
  confirmNewPasswordLabel: 'Konfime nouvo modpas la',
  confirmNewPasswordPlaceholder: 'Antre modpas la ankò',
  cancelBtn: 'Anile',
  savingBtn: 'Anrejistreman…',
  validateAndEnterBtn: 'Valide epi ouvri sesyon mwen',
  errResetMismatch: 'De nouvo modpas yo pa koresponn.',
  errResetFailed: 'Enposib mete modpas la ajou.',
  twoFaTitle: 'Verifikasyon an de etap (2FA)',
  twoFaSensitivePrefix: 'Pwofil sansib :',
  twoFaNoticePrefix:
    'Yon kòd sekirite 6 chif obligatwa pou ouvri sesyon sa a. Nan anviwònman demonstrasyon sa a, antre',
  twoFaNoticeSuffix: '(oswa nenpòt kòd 6 chif).',
  twoFaCodeLabel: 'Kòd verifikasyon 6 chif',
  twoFaValidating: 'Validasyon…',
  twoFaConfirmBtn: 'Konfime epi aksede',
  errTwoFaInvalid: 'Kòd verifikasyon an pa valid.',
  forgotTitle: 'Reyinisyalizasyon modpas',
  forgotSubtitle:
    'Antre imèl UEH ou oswa matrikil ou pou resevwa yon lyen reyinisyalizasyon.',
  forgotSentTitle: 'Demann anregistre (similasyon)',
  forgotSentText: (id) =>
    `Si yon kont aktif koresponn ak ${id}, yon mesaj ki gen enstriksyon tanporè yo fèk prepare. Nan ka ijans, prezante tèt ou nan sekretarya antite ou a.`,
  forgotIdLabel: 'Imèl enstitisyonèl oswa Kòd etidyan',
  forgotIdPlaceholder: 'egz. prenon.non@etu.ueh.edu.ht',
  errForgotInput: 'Tanpri antre imèl enstitisyonèl ou oswa kòd etidyan UEH ou.',
  backBtn: 'Retounen',
  sendInstructionsBtn: 'Voye enstriksyon yo',
  demoTitle: 'Aksè demonstrasyon an yon sèl klik (8 pwofil)',
  demoSubtitle: 'Ouvèti dirèk tablodbò a',
  enterBtn: 'Antre',
  demoScopes: {
    ADMIN: { badge: 'Sipè-itilizatè', scopeHint: 'Tout antite yo' },
    REGISTRAIRE_CENTRAL: { badge: 'DReg Santral', scopeHint: 'UEH Nasyonal' },
    DOYEN: { badge: 'Dekana', scopeHint: 'FAMV · Damien' },
    SECRETARIAT: { badge: 'Rejistrarya', scopeHint: 'Skolarite FAMV' },
    PROFESSEUR: { badge: 'Pwofesè', scopeHint: 'Nòt ak kou' },
    ETUDIANT: { badge: 'Etidyan', scopeHint: 'Skolarite ak nòt' },
    CANDIDAT: {
      badge: 'Kandida admisyon',
      scopeHint: 'Pa gen antite · 4 seksyon',
    },
    AUDITEUR: { badge: 'Odit entèn', scopeHint: 'Lekti sèlman' },
  },
  googleModalTitle: 'Konekte ak Google (Similasyon OAuth)',
  googleChooseTitle: 'Chwazi yon kont Google pou aksede GP7 Web',
  googleChooseSubtitle:
    'Anviwònman demonstrasyon : chwazi yon kont UEH oswa antre nenpòt adrès Google.',
  googleUseOtherBtn: 'Itilize yon lòt kont Google (egz. @gmail.com)',
  googleEmailLabel: 'Adrès imèl Google *',
  googleEmailPlaceholder: 'egz. prenon.non@gmail.com',
  googleNameLabel: 'Non konplè Google (opsyonèl)',
  googleNamePlaceholder: 'Egz. Jean-Philippe Nelson',
  googleRoleLabel: 'Pwofil simile si nouvo imèl',
  googleEntityLabel: 'Antite ratachman',
  googleBackAccountsBtn: 'Retounen nan kont yo',
  googleConnecting: 'Koneksyon Google…',
  googleConfirmBtn: 'Valide ak Google',
  googleDeniedDefault: 'Koneksyon Google refize.',
  termsModalTitle: 'Tèm ak kondisyon — Pòtay admisyon UEH',
  termsEngagementTitle:
    'Angajman kandida a — Direksyon Biwo Rejis la (UEH)',
  termsEngagementText:
    'Kreyasyon kont ou a se premye etap ofisyèl nan pakou admisyon ou nan Inivèsite Leta d Ayiti.',
  termsBullets: [
    {
      title: 'Presizyon enfòmasyon yo :',
      text: 'ou angaje w pou bay enfòmasyon egzak ki konfòm ak pyès ofisyèl eta sivil ak lekòl ou yo.',
    },
    {
      title: 'Adrès imèl pèsonèl :',
      text: 'adrès imèl ou dwe valid epi konfime ak lyen verifikasyon pou resevwa notifikasyon ak rezilta ou yo.',
    },
    {
      title: 'Pwofil ak telefòn obligatwa :',
      text: 'apre koneksyon, nimewo telefòn ou ak tout enfòmasyon ou dwe ranpli nan pwofil kandida ou.',
    },
    {
      title: 'Chwa antite yo :',
      text: 'ou ka soumèt omaksimòm 3 kandidati nan antite ak pwogram ki louvri pandan kanpay la.',
    },
    {
      title: 'Otantisite pyès yo :',
      text: 'orijinal dokiman ou telechaje yo dwe prezante nan sekretarya antite a lè gen admisyon oswa kontwòl.',
    },
  ],
  termsCloseBtn: 'Fèmen',
  termsAcceptBtn: 'Mwen aksepte epi fèmen',
};

const ES_LOGIN: LoginCopy = {
  heroQuote:
    '« Una gobernanza académica fiable, trazable y transparente para cada estudiante y cada facultad. »',
  heroSubtitle:
    'Plataforma unificada de expedientes estudiantiles, inscripciones académicas, deliberaciones y actas oficiales de la DReg.',
  heroBullets: [
    {
      title: 'Control normativo automatizado',
      desc: 'Verificación previa del expediente (Nota 3) y validación de aranceles (Nota 5) integradas al flujo.',
    },
    {
      title: 'Espacios aislados por perfil y entidad',
      desc: 'FAMV, FLA, IERAH/ISSERS, FASCH y la Oficina Central de Registro reunidos bajo un mismo estándar.',
    },
    {
      title: 'Actas infalsificables con código QR',
      desc: 'Cada diploma, constancia o certificado de notas emitido está numerado y es verificable públicamente.',
    },
  ],
  backToLanding: 'Volver al inicio',
  toggleThemeAria: 'Alternar tema claro u oscuro',
  tabLogin: 'Iniciar sesión',
  tabRegister: 'Crear cuenta',
  loginTitle: 'Iniciar sesión o Crear cuenta',
  loginSubtitle:
    'Acceda a su espacio universitario UEH o a su expediente de postulación.',
  errMissingCreds:
    'Ingrese su identificador (código de estudiante, NIF, CIN o correo) y su contraseña.',
  errInvalidCreds: 'Credenciales inválidas.',
  resendLinkBtn: 'Reenviar enlace de confirmación',
  confirmEmailNowBtn: 'Confirmar mi correo electrónico ahora',
  identifierLabel: 'Identificador (Código de estudiante, NIF, CIN o correo)',
  identifierPlaceholder: 'Ej. admin.gp7@ueh.edu.ht o UEH-2021-FAMV-00101',
  passwordLabel: 'Contraseña',
  forgotLink: '¿Olvidó su contraseña?',
  passwordPlaceholder: 'Ingrese su contraseña (demo: GP7@2025)',
  showPasswordAria: 'Mostrar contraseña',
  hidePasswordAria: 'Ocultar contraseña',
  rememberMe: 'Recordarme en este dispositivo',
  verifyingAccess: 'Verificando acceso…',
  signInBtn: 'Iniciar sesión',
  orSeparator: 'o',
  continueWithGoogle: 'Continuar con Google',
  simulationTag: 'Simulación',
  secureConnectionNote:
    'Conexión segura · Acciones registradas en la bitácora de auditoría',
  firstLoginTestHint: 'Prueba 1er acceso (cambio de clave obligatorio):',
  registerTitle: 'Crear una cuenta de candidato UEH',
  registerSubtitle:
    'Use un correo electrónico válido y activo. Se le enviará un enlace de confirmación automático para validar su cuenta antes de enviar su postulación.',
  checkInboxTitle: 'Revise su bandeja de entrada',
  registeredAddressLabel: 'Correo registrado:',
  spamHint: 'Recuerde revisar su carpeta de Correo no deseado / Spam.',
  resendLinkShort: 'Reenviar enlace',
  goToLoginBtn: 'Ir a iniciar sesión',
  errMissingName: 'Por favor ingrese su nombre y apellido.',
  errEmailFormat: 'Formato requerido: ejemplo@dominio.com',
  errPasswordWeak:
    'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.',
  errPasswordMismatch: 'Las dos contraseñas ingresadas no coinciden.',
  errTermsRequired:
    'Marque « Acepto los términos y condiciones » para continuar.',
  firstNameLabel: 'Nombre *',
  firstNamePlaceholder: 'Ej. Widline',
  lastNameLabel: 'Apellido *',
  lastNamePlaceholder: 'Ej. Jean-Baptiste',
  emailLabel: 'Correo *',
  emailPlaceholder: 'ejemplo@dominio.com',
  emailFormatHint: 'Formato requerido: ejemplo@dominio.com',
  regPasswordPlaceholder: 'Ingrese su contraseña',
  passwordRuleHint:
    'La contraseña debe contener al menos 8 caracteres, una letra mayúscula, una letra minúscula, un número y un carácter especial.',
  passwordStrengthLabel: 'Seguridad de la contraseña',
  strengthNone: 'Sin ingresar',
  strengthWeak: 'Débil',
  strengthMedium: 'Media',
  strengthStrong: 'Fuerte',
  criteriaLength: 'Al menos 8 caracteres',
  criteriaUpper: 'Una letra mayúscula (A–Z)',
  criteriaLower: 'Una letra minúscula (a–z)',
  criteriaDigit: 'Un número (0–9)',
  criteriaSpecial: 'Un carácter especial (!@#$…)',
  confirmPasswordLabel: 'Confirmar contraseña *',
  confirmPasswordPlaceholder: 'Vuelva a escribir su contraseña',
  passwordsNoMatchHint: 'Las contraseñas aún no coinciden.',
  acceptTermsPrefix: 'Acepto los ',
  acceptTermsLink: 'términos y condiciones',
  acceptTermsSuffix: ' del portal de admisión de la UEH. *',
  creatingAccount: 'Creando cuenta…',
  createAccountBtn: 'Crear mi cuenta y enviar enlace',
  showLabel: 'Mostrar',
  hideLabel: 'Ocultar',
  emailVerifyTitle: 'Confirmación de su correo electrónico',
  emailVerifySubtitle: 'Validación segura de su cuenta de candidato UEH.',
  emailVerifyChecking: 'Verificando su enlace de confirmación…',
  emailVerifyDefaultError:
    'Este enlace de confirmación no es válido o ha expirado.',
  emailVerifyDoneTitle: 'Correo electrónico confirmado',
  emailVerifyDoneDefault: 'Correo electrónico confirmado.',
  receiveNewLinkTitle: 'Recibir un nuevo enlace de confirmación',
  yourEmailPlaceholder: 'Su correo electrónico',
  resendBtn: 'Reenviar',
  confirmNowBtn: 'Confirmar ahora',
  backToLoginBtn: 'Volver a iniciar sesión',
  inviteTitle: 'Activación de cuenta y contraseña',
  inviteSubtitle:
    'Cree su contraseña personal para acceder a su espacio GP7 Web.',
  inviteChecking: 'Verificando de forma segura su enlace de invitación…',
  inviteInvalidDefault:
    'Este enlace de invitación ya no es válido o ha expirado.',
  goToLoginPageBtn: 'Ir a la página de inicio de sesión',
  emailField: 'Correo:',
  entityField: 'Entidad:',
  dregCentral: 'DReg Central',
  assignedFunctionField: 'Función asignada:',
  fullNameLabel: 'Nombre completo',
  fullNamePlaceholder: 'Nombre y Apellido',
  createPasswordLabel: 'Cree su contraseña *',
  createPasswordPlaceholder: 'Al menos 8 caracteres (letras + números)',
  laterBtn: 'Más tarde',
  activatingBtn: 'Activando…',
  createPasswordSubmitBtn: 'Crear contraseña y acceder',
  inviteActivateError: 'No se pudo activar la cuenta.',
  firstResetTitle: 'Cambio de contraseña obligatorio',
  firstResetPrefix: 'Primer inicio de sesión de',
  firstResetNotice:
    'Por su seguridad, defina una contraseña personal de al menos 8 caracteres que contenga al menos una letra y un número.',
  newPasswordLabel: 'Nueva contraseña personal',
  newPasswordPlaceholder: 'Ej. MiContrasena2025',
  confirmNewPasswordLabel: 'Confirmar nueva contraseña',
  confirmNewPasswordPlaceholder: 'Vuelva a ingresar la contraseña',
  cancelBtn: 'Cancelar',
  savingBtn: 'Guardando…',
  validateAndEnterBtn: 'Validar y abrir sesión',
  errResetMismatch: 'Las dos contraseñas nuevas no coinciden.',
  errResetFailed: 'No se pudo actualizar la contraseña.',
  twoFaTitle: 'Verificación en dos pasos (2FA)',
  twoFaSensitivePrefix: 'Perfil sensible:',
  twoFaNoticePrefix:
    'Se requiere un código de seguridad de 6 dígitos para abrir esta sesión. En este entorno de demostración, ingrese',
  twoFaNoticeSuffix: '(o cualquier código de 6 dígitos).',
  twoFaCodeLabel: 'Código de verificación de 6 dígitos',
  twoFaValidating: 'Validando…',
  twoFaConfirmBtn: 'Confirmar y acceder',
  errTwoFaInvalid: 'Código de verificación inválido.',
  forgotTitle: 'Restablecimiento de contraseña',
  forgotSubtitle:
    'Ingrese su correo UEH o código de estudiante para recibir un enlace de restablecimiento.',
  forgotSentTitle: 'Solicitud registrada (simulación)',
  forgotSentText: (id) =>
    `Si existe una cuenta activa para ${id}, se ha preparado un mensaje con instrucciones temporales. En caso de urgencia, acuda a la secretaría de su entidad.`,
  forgotIdLabel: 'Correo institucional o Código de estudiante',
  forgotIdPlaceholder: 'ej. nombre.apellido@etu.ueh.edu.ht',
  errForgotInput:
    'Por favor ingrese su correo institucional o código de estudiante UEH.',
  backBtn: 'Volver',
  sendInstructionsBtn: 'Enviar instrucciones',
  demoTitle: 'Acceso de demostración en un clic (8 perfiles)',
  demoSubtitle: 'Acceso directo al panel de control',
  enterBtn: 'Entrar',
  demoScopes: {
    ADMIN: { badge: 'Superusuario', scopeHint: 'Todas las entidades' },
    REGISTRAIRE_CENTRAL: { badge: 'DReg Central', scopeHint: 'UEH Nacional' },
    DOYEN: { badge: 'Decanato', scopeHint: 'FAMV · Damien' },
    SECRETARIAT: { badge: 'Registro', scopeHint: 'Escolaridad FAMV' },
    PROFESSEUR: { badge: 'Docente', scopeHint: 'Notas y cursos' },
    ETUDIANT: { badge: 'Estudiante', scopeHint: 'Escolaridad y notas' },
    CANDIDAT: {
      badge: 'Candidato admisión',
      scopeHint: 'Sin entidad · 4 secciones',
    },
    AUDITEUR: { badge: 'Auditoría interna', scopeHint: 'Solo lectura' },
  },
  googleModalTitle: 'Iniciar sesión con Google (Simulación OAuth)',
  googleChooseTitle: 'Elija una cuenta de Google para acceder a GP7 Web',
  googleChooseSubtitle:
    'Entorno de demostración: seleccione una cuenta vinculada UEH o ingrese cualquier correo de Google.',
  googleUseOtherBtn: 'Usar otra cuenta de Google (ej. @gmail.com)',
  googleEmailLabel: 'Correo electrónico de Google *',
  googleEmailPlaceholder: 'ej. nombre.apellido@gmail.com',
  googleNameLabel: 'Nombre completo de Google (opcional)',
  googleNamePlaceholder: 'Ej. Jean-Philippe Nelson',
  googleRoleLabel: 'Perfil simulado si es nuevo correo',
  googleEntityLabel: 'Entidad asignada',
  googleBackAccountsBtn: 'Volver a las cuentas',
  googleConnecting: 'Conectando con Google…',
  googleConfirmBtn: 'Validar con Google',
  googleDeniedDefault: 'Inicio de sesión con Google denegado.',
  termsModalTitle: 'Términos y condiciones — Portal de admisión UEH',
  termsEngagementTitle:
    'Compromiso del candidato — Dirección de Registro (UEH)',
  termsEngagementText:
    'La creación de su cuenta constituye el primer paso oficial de su proceso de admisión en la Universidad Estatal de Haití.',
  termsBullets: [
    {
      title: 'Exactitud de la información:',
      text: 'se compromete a proporcionar datos exactos y conformes con sus documentos oficiales civiles y académicos.',
    },
    {
      title: 'Correo electrónico personal:',
      text: 'su correo debe ser válido y verificado mediante el enlace de confirmación para recibir notificaciones y resultados.',
    },
    {
      title: 'Perfil y teléfono obligatorios:',
      text: 'después de iniciar sesión, su número de teléfono y datos completos deben registrarse en su perfil de candidato.',
    },
    {
      title: 'Elección de entidades:',
      text: 'puede presentar un máximo de 3 postulaciones a entidades y programas abiertos durante la campaña actual.',
    },
    {
      title: 'Autenticidad de documentos:',
      text: 'los originales de los documentos cargados deberán presentarse en la secretaría de la entidad en caso de admisión o control.',
    },
  ],
  termsCloseBtn: 'Cerrar',
  termsAcceptBtn: 'Aceptar y cerrar',
};

const LOGIN_TRANSLATIONS: Record<AppLanguage, LoginCopy> = {
  FR: FR_LOGIN,
  EN: EN_LOGIN,
  HT: HT_LOGIN,
  ES: ES_LOGIN,
};

export function getLoginCopy(language: AppLanguage): LoginCopy {
  return LOGIN_TRANSLATIONS[language] || FR_LOGIN;
}
