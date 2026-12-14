// Dictionnaires FR / EN / HT / ES pour l'espace Candidat (Introductions, Mon Profil, Mes Inscriptions, Mes Résultats)
import {
  AdmissionApplicationStatus,
  AdmissionDocumentType,
  AppLanguage,
} from '../types/academic';

export interface CandidateCopy {
  docTypeLabels: Record<AdmissionDocumentType, string>;
  appStatusLabels: Record<AdmissionApplicationStatus, string>;
  headerMyProfile: string;
  headerMyApplications: (count: number, max: number) => string;
  toasts: {
    incompleteTitle: string;
    fileTooLargeTitle: string;
    fileTooLargeMsg: string;
    fileUploadedTitle: string;
    fileUploadedMsg: (fileName: string) => string;
    draftErrorTitle: string;
    submissionRefusedTitle: string;
  };
  intro: {
    title: string;
    scanTip: string;
    noteLabel: string;
    noteText: string;
    personalDocsTitle: string;
    nifTitle: string;
    nifDesc: string;
    birthTitle: string;
    birthDesc: string;
    photosTitle: string;
    photosDesc: string;
    eduDocsTitle: string;
    diplomaTitle: string;
    diplomaDesc: string;
    attestationTitle: string;
    attestationDesc: string;
    finDocsTitle: string;
    receiptTitle: string;
    receiptDesc: string;
    digitalTitle: string;
    maxSizeBadge: string;
    scanAllTitle: string;
    scanAllDesc: string;
    digitalPhotoTitle: string;
    digitalPhotoDesc: string;
    fileNameTitle: string;
    fileNameFormat: string;
    maxSizeTitle: string;
    maxSizeDesc: string;
    goToProfile: string;
  };
  profile: {
    completenessLabel: string;
    missingElementsPrefix: string;
    recapBadge: string;
    recapSub: (count: number) => string;
    editProfileBtn: string;
    identityTitle: string;
    firstName: string;
    lastName: string;
    birthDatePlace: string;
    genderNat: string;
    notProvided: string;
    contactSchoolTitle: string;
    emailLabel: string;
    phoneLabel: string;
    fullAddressLabel: string;
    addressNotProvided: string;
    secSchoolLabel: string;
    docsSectionTitle: (count: number) => string;
    noDocsYet: string;
    previewAria: (name: string) => string;
    editTitle: string;
    editSubtitle: string;
    viewRecapBtn: string;
    steps: {
      identite: string;
      adresse: string;
      secondaire: string;
      superieur: string;
      recap: string;
    };
    recapStepTitle: string;
    recapStepSubtitle: string;
    recapReadyNote: string;
    schoolsListLabel: string;
    higherTracksListLabel: string;
    noHigherTrackLabel: string;
    editStepBtn: string;
    guardianSummaryLabel: string;
    uploadedBadge: string;
    firstNamePrefilled: string;
    lastNamePrefilled: string;
    emailPrefilled: string;
    phoneRequired: string;
    birthDateRequired: string;
    birthPlaceRequired: string;
    genderRequired: string;
    genderFemale: string;
    genderMale: string;
    genderOther: string;
    nationalityRequired: string;
    nifLabel: string;
    nifPlaceholder: string;
    ninuLabel: string;
    ninuPlaceholder: string;
    nifOrCinHint: string;
    switchToCinBtn: string;
    switchToNifBtn: string;
    guardianLabel: string;
    guardianMinorSuffix: string;
    guardianAdultSuffix: string;
    guardianPlaceholder: string;
    minorWarning: (age: number) => string;
    idDocsHeading: string;
    deptLabel: string;
    cityLabel: string;
    addressLabel: string;
    addressPlaceholder: string;
    lastSchoolLabel: string;
    lastSchoolPlaceholder: string;
    baccYearLabel: string;
    schoolsAttendedTitle: (count: number) => string;
    schoolNamePlaceholder: string;
    schoolZonePlaceholder: string;
    schoolYearPlaceholder: string;
    baccDocTitle: string;
    baccDocHint: string;
    attachDiplomaBtn: string;
    higherTracksTitle: (count: number) => string;
    higherSchoolPlaceholder: string;
    trackLevelLicence: string;
    trackLevelMaster: string;
    trackLevelOther: string;
    trackProgramPlaceholder: string;
    allDocsTitle: (count: number) => string;
    docNamePlaceholder: string;
    uploadBtn: string;
    referenceBtn: string;
    prevStep: string;
    nextStep: string;
    saveProfileBtn: string;
    defaultOtherTrackDoc: string;
    defaultCommonCore: string;
  };
  inscriptions: {
    kpiSubmittedLabel: string;
    kpiSubmittedSub: string;
    kpiPendingLabel: string;
    kpiPendingSub: string;
    kpiValidatedLabel: string;
    kpiValidatedSub: string;
    profileRequiredLabel: string;
    profileRequiredText: string;
    completeProfileBtn: string;
    newAppTitle: string;
    newAppSubtitle: string;
    choicesBadge: (count: number, max: number) => string;
    targetEntityLabel: string;
    closedTag: string;
    noAvailableEntitiesOption: string;
    targetOptionLabel: string;
    academicYearLabel: string;
    shiftLabel: string;
    shiftAM: string;
    shiftPM: string;
    seqLabel: string;
    tillLabel: string;
    bankDateLabel: string;
    receiptScanLabel: string;
    scanBtn: string;
    saveDraftBtn: string;
    submitAppBtn: string;
    openEntitiesTitle: string;
    statusOpen: string;
    statusClosed: string;
    savedDraftsTitle: (count: number) => string;
    modifiedOn: (date: string) => string;
    resumeDraftBtn: string;
    submittedListTitle: (count: number) => string;
    emptyAppsTitle: string;
    emptyAppsDesc: string;
    colFile: string;
    colEntityOption: string;
    colShiftRoom: string;
    colPayment: string;
    colStatus: string;
    colActions: string;
    submittedOn: (date: string) => string;
    roomPending: string;
    detailsBtn: string;
    receiptA4Btn: string;
    receiptPreviewTitle: string;
  };
  results: {
    emptyTitle: string;
    emptyDesc: string;
    emptyAction: string;
    filePrefix: string;
    publishedOn: (date: string) => string;
    admittedBadge: string;
    deferredBadge: string;
    weightedAverage: string;
    rankLabel: string;
    quotaLabel: string;
    dynamicCutoffLabel: string;
    tieEquityNote: string;
    rankingStatusOfficial: string;
    rankingStatusProvisional: string;
    coefLabel: (coef: number) => string;
    ticketA4Btn: string;
  };
  modals: {
    previewDefaultTitle: string;
    uploadedOn: (date: string) => string;
    inspectTitle: (num: string) => string;
    entityLabel: string;
    optionLabel: string;
    shiftRoomLabel: string;
    roomUnassigned: string;
    seqTillLabel: string;
    statusLabel: string;
    submittedDateLabel: string;
    rejectionReasonLabel: string;
    submissionTitle: (num: string) => string;
    submissionBody: (entityId: string, optionNom: string, num: string) => string;
    closeBtn: string;
    receiptResultTitle: (num: string) => string;
    receiptAppTitle: (num: string) => string;
    printPdfBtn: string;
    officialResultHeader: string;
    officialAppHeader: string;
    candidateLabel: string;
    programLabel: string;
    academicYearLabel: string;
    bankRefLabel: string;
    examDetailsTitle: string;
    averagePrefix: string;
  };
}

export const CANDIDATE_COPY: Record<AppLanguage, CandidateCopy> = {
  FR: {
    docTypeLabels: {
      NAISSANCE: 'Acte de naissance',
      PHOTO: "Photo d'identité",
      DIPLOME: 'Diplôme / Attestation Bacc II',
      PAIEMENT: 'Reçu de paiement',
      NIF: 'Carte NIF',
      NINU: 'Carte NINU',
      AUTRE: 'Autre justificatif',
    },
    appStatusLabels: {
      EN_ATTENTE: 'En attente',
      VALIDE: 'Validé',
      REJETE: 'Rejeté',
    },
    headerMyProfile: 'Mon Profil',
    headerMyApplications: (c, m) => `Mes Inscriptions (${c}/${m})`,
    toasts: {
      incompleteTitle: 'Profil incomplet ou invalide',
      fileTooLargeTitle: 'Fichier trop volumineux',
      fileTooLargeMsg: 'La taille maximale autorisée est de 2 MB par document.',
      fileUploadedTitle: 'Document téléversé',
      fileUploadedMsg: (fileName) => `Fichier prêt : ${fileName}`,
      draftErrorTitle: 'Erreur brouillon',
      submissionRefusedTitle: 'Soumission refusée',
    },
    intro: {
      title:
        "Préparez vos documents et informations pour un processus d'admission simplifié.",
      scanTip:
        'Assurez-vous que vos documents sont valides, lisibles et correctement numérisés. De nombreuses applications mobiles gratuites vous permettent de numériser facilement vos documents en haute qualité.',
      noteLabel: 'Note importante :',
      noteText:
        'La validation de votre candidature se fait en deux étapes : une première vérification en ligne via cette plateforme, puis une validation définitive en présentiel où vos documents originaux seront examinés.',
      personalDocsTitle: 'Documents Personnels',
      nifTitle:
        "Numéro d'Immatriculation Fiscale (NIF) ou Numéro d'Identification Nationale Unique (NINU)",
      nifDesc:
        "Assurez-vous qu'il est valide et lisible. Si vous n'avez pas encore de NIF ou NINU personnel, vous pouvez utiliser celui de l'un de vos parents.",
      birthTitle: 'Acte de naissance',
      birthDesc: 'Document original',
      photosTitle: "Photos d'identité",
      photosDesc: '2 photos récentes format passeport (fond blanc)',
      eduDocsTitle: 'Documents Éducatifs',
      diplomaTitle: 'Diplôme de Baccalauréat',
      diplomaDesc: 'Original et photocopie',
      attestationTitle: 'Attestation de réussite',
      attestationDesc: "Si le diplôme n'est pas encore disponible",
      finDocsTitle: 'Documents Financiers',
      receiptTitle: "Reçu des frais d'inscription",
      receiptDesc: 'Preuve de paiement original',
      digitalTitle: 'Préparez Vos Documents Numériques',
      maxSizeBadge: 'Max 2 MB par document',
      scanAllTitle: 'Scannez tous les documents',
      scanAllDesc: 'Format PDF de haute qualité (300 DPI)',
      digitalPhotoTitle: 'Photo numérique',
      digitalPhotoDesc: 'Format JPEG (fond blanc, 35mm × 45mm)',
      fileNameTitle: 'Nommez clairement vos fichiers',
      fileNameFormat: 'Nom_Prénom_TypeDocument',
      maxSizeTitle: 'Taille maximale',
      maxSizeDesc: '2 MB par document',
      goToProfile: 'Passer à Mon Profil',
    },
    profile: {
      completenessLabel: 'Complétude de votre profil candidat',
      missingElementsPrefix: 'Éléments manquants :',
      recapBadge: 'Récapitulatif du profil candidat',
      recapSub: (count) =>
        count > 0
          ? `Profil utilisé pour vos inscriptions au concours d'admission UEH (${count} dossier${count > 1 ? 's' : ''} soumis).`
          : "Profil candidat complet et enregistré — vous pouvez désormais déposer vos inscriptions au concours d'admission UEH.",
      editProfileBtn: 'Modifier mon profil',
      identityTitle: 'Identité & État civil',
      firstName: 'Prénom',
      lastName: 'Nom',
      birthDatePlace: 'Date & lieu de naissance',
      genderNat: 'Sexe & Nationalité',
      notProvided: 'Non renseigné',
      contactSchoolTitle: 'Coordonnées & Scolarité',
      emailLabel: 'Adresse e-mail',
      phoneLabel: 'Téléphone',
      fullAddressLabel: 'Adresse complète',
      addressNotProvided: 'Non renseignée',
      secSchoolLabel: 'Établissement secondaire & Bacc II',
      docsSectionTitle: (count) => `Pièces justificatives numérisées (${count})`,
      noDocsYet: 'Aucune pièce jointe enregistrée pour le moment.',
      previewAria: (name) => `Aperçu ${name}`,
      editTitle: 'Renseignements du profil candidat',
      editSubtitle:
        'Votre nom, prénom et e-mail sont préremplis depuis votre inscription. Complétez vos coordonnées (téléphone obligatoire), votre parcours et vos pièces (max 2 MB).',
      viewRecapBtn: 'Voir le récapitulatif',
      steps: {
        identite: 'Identité & pièces',
        adresse: 'Adresse & commune',
        secondaire: 'Scolarité secondaire',
        superieur: 'Études sup. & justificatifs',
        recap: 'Récapitulatif',
      },
      recapStepTitle: 'Récapitulatif de toutes les données fournies',
      recapStepSubtitle:
        'Relisez attentivement vos informations personnelles, votre parcours scolaire et vos pièces justificatives avant d’enregistrer votre profil.',
      recapReadyNote:
        'Toutes les informations et pièces obligatoires sont renseignées. Cliquez sur « Enregistrer mon profil » pour valider.',
      schoolsListLabel: 'Écoles secondaires fréquentées',
      higherTracksListLabel: 'Études supérieures déclarées',
      noHigherTrackLabel: 'Aucun parcours universitaire antérieur déclaré.',
      editStepBtn: 'Modifier',
      guardianSummaryLabel: 'Parent / Responsable légal',
      uploadedBadge: 'Téléversé',
      firstNamePrefilled: 'Prénom * (prérempli)',
      lastNamePrefilled: 'Nom * (prérempli)',
      emailPrefilled: 'Adresse e-mail * (préremplie)',
      phoneRequired: 'Téléphone * (obligatoire)',
      birthDateRequired: 'Date de naissance *',
      birthPlaceRequired: 'Lieu de naissance *',
      genderRequired: 'Sexe *',
      genderFemale: 'Féminin',
      genderMale: 'Masculin',
      genderOther: 'Autre',
      nationalityRequired: 'Nationalité *',
      nifLabel: 'NIF (10 chiffres)',
      nifPlaceholder: "123-456-789-0 (ou celui d'un parent)",
      ninuLabel: 'CIN / NINU',
      ninuPlaceholder: "Numéro CIN ou NINU personnel ou d'un parent",
      nifOrCinHint: 'Renseignez soit le NIF, soit le CIN / NINU (pas les deux).',
      switchToCinBtn: 'Utiliser plutôt le CIN / NINU',
      switchToNifBtn: 'Utiliser plutôt le NIF',
      guardianLabel: 'Parent / Responsable légal',
      guardianMinorSuffix: '*',
      guardianAdultSuffix: '(requis si mineur < 18 ans)',
      guardianPlaceholder: 'Nom complet du parent ou tuteur légal',
      minorWarning: (age) =>
        `Candidat mineur (${age} ans) : le nom du parent ou responsable légal est obligatoire.`,
      idDocsHeading: "Pièces d'état civil & identité (max 2 MB)",
      deptLabel: 'Département géographique *',
      cityLabel: 'Commune / Ville *',
      addressLabel: 'Adresse complète *',
      addressPlaceholder: 'Numéro, rue, quartier / section communale…',
      lastSchoolLabel: 'Dernier établissement secondaire fréquenté *',
      lastSchoolPlaceholder: 'Ex. Lycée Toussaint Louverture',
      baccYearLabel: "Année d'obtention du Baccalauréat *",
      schoolsAttendedTitle: (count) => `Écoles secondaires fréquentées (${count})`,
      schoolNamePlaceholder: 'Nom du lycée / collège…',
      schoolZonePlaceholder: 'Zone / Commune',
      schoolYearPlaceholder: 'Année',
      baccDocTitle: 'Diplôme de Baccalauréat ou Attestation de réussite',
      baccDocHint: 'Format PDF haute qualité (300 DPI) · max 2 MB · Nom_Prénom_TypeDocument',
      attachDiplomaBtn: 'Joindre Diplôme / Attestation',
      higherTracksTitle: (count) => `Parcours universitaires antérieurs (${count})`,
      higherSchoolPlaceholder: 'Établissement supérieur…',
      trackLevelLicence: 'Licence',
      trackLevelMaster: 'Master',
      trackLevelOther: 'Autre',
      trackProgramPlaceholder: 'Filière / programme…',
      allDocsTitle: (count) => `Toutes les pièces justificatives (${count}) — Max 2 MB`,
      docNamePlaceholder: 'Nom_Prénom_TypeDocument.pdf',
      uploadBtn: 'Téléverser (≤ 2 MB)',
      referenceBtn: '+ Référencer',
      prevStep: 'Étape précédente',
      nextStep: 'Étape suivante',
      saveProfileBtn: 'Enregistrer mon profil',
      defaultOtherTrackDoc: 'Relevé officiel',
      defaultCommonCore: 'Tronc commun',
    },
    inscriptions: {
      kpiSubmittedLabel: 'Inscriptions soumises (max 3)',
      kpiSubmittedSub: "Jusqu'à 3 entités ou options UEH",
      kpiPendingLabel: 'En attente de vérification',
      kpiPendingSub: 'Contrôle pièces & reçu SEQ/TILL',
      kpiValidatedLabel: 'Dossiers validés',
      kpiValidatedSub: 'Prêts pour le concours',
      profileRequiredLabel: 'Profil requis avant soumission :',
      profileRequiredText:
        "Complétez et enregistrez d'abord votre profil candidat (téléphone, adresse et pièces justificatives) dans « Mon Profil ».",
      completeProfileBtn: 'Compléter Mon Profil',
      newAppTitle: "Nouvelle inscription au concours d'admission",
      newAppSubtitle: "Vous pouvez choisir jusqu'à 3 entités ou options UEH au total.",
      choicesBadge: (c, m) => `${c} / ${m} choix`,
      targetEntityLabel: 'Entité visée (Faculté / École / Institut) *',
      closedTag: '(Fermée)',
      noAvailableEntitiesOption: 'Aucune entité disponible pour une nouvelle inscription',
      targetOptionLabel: 'Option / Programme souhaité *',
      academicYearLabel: 'Année académique *',
      shiftLabel: 'Vacation / Horaire *',
      shiftAM: 'Matin (AM)',
      shiftPM: 'Après-midi (PM)',
      seqLabel: 'Numéro SEQ du reçu *',
      tillLabel: 'Numéro TILL *',
      bankDateLabel: 'Date de dépôt bancaire *',
      receiptScanLabel: 'Scan du reçu des frais (max 2 MB)',
      scanBtn: 'Scan',
      saveDraftBtn: 'Enregistrer brouillon',
      submitAppBtn: 'Soumettre ma candidature',
      openEntitiesTitle: 'Entités UEH ouvertes au concours',
      statusOpen: 'Ouverte',
      statusClosed: 'Fermée',
      savedDraftsTitle: (c) => `Brouillons enregistrés (${c})`,
      modifiedOn: (d) => `Modifié ${d}`,
      resumeDraftBtn: 'Reprendre',
      submittedListTitle: (c) => `Mes dossiers soumis (${c})`,
      emptyAppsTitle: 'Aucune inscription soumise',
      emptyAppsDesc:
        "Sélectionnez votre première entité et programme ci-dessus pour déposer votre candidature (jusqu'à 3 choix).",
      colFile: '# Dossier',
      colEntityOption: 'Entité & Option',
      colShiftRoom: 'Vacation & Salle',
      colPayment: 'Paiement (SEQ / TILL)',
      colStatus: 'Statut',
      colActions: 'Actions',
      submittedOn: (d) => `Soumis le ${d}`,
      roomPending: 'Salle en attente d’affectation',
      detailsBtn: 'Détails',
      receiptA4Btn: 'Reçu A4',
      receiptPreviewTitle: 'Reçu des frais d’inscription',
    },
    results: {
      emptyTitle: 'Aucun résultat publié pour le moment',
      emptyDesc:
        'Vos résultats au concours d’admission apparaîtront ici dès leur publication officielle par le décanat de l’entité visée. En cas d’admission, votre accès étudiant sera activé automatiquement.',
      emptyAction: 'Voir Mes Inscriptions',
      filePrefix: 'DOSSIER #',
      publishedOn: (d) => `Publié le ${d}`,
      admittedBadge: 'ADMIS(E)',
      deferredBadge: 'ÉCHOUÉ(E)',
      weightedAverage: 'Moyenne générale pondérée',
      rankLabel: 'Rang',
      quotaLabel: 'Quota',
      dynamicCutoffLabel: 'Barre dynamique',
      tieEquityNote: 'Retenu(e) par équité — ex æquo à la barre d’admission',
      rankingStatusOfficial: 'Liste officielle arrêtée',
      rankingStatusProvisional: 'Classement provisoire',
      coefLabel: (coef) => `coef. ${coef}`,
      ticketA4Btn: 'Bulletin A4 / PDF',
    },
    modals: {
      previewDefaultTitle: 'Aperçu du document',
      uploadedOn: (d) => `Téléversé le ${d}`,
      inspectTitle: (n) => `Dossier #${n}`,
      entityLabel: 'Entité',
      optionLabel: 'Option',
      shiftRoomLabel: 'Vacation & Salle',
      roomUnassigned: 'Non affectée',
      seqTillLabel: 'Références SEQ / TILL',
      statusLabel: 'Statut',
      submittedDateLabel: 'Date de soumission',
      rejectionReasonLabel: 'Motif de rejet :',
      submissionTitle: (n) => `Candidature enregistrée (#${n})`,
      submissionBody: (entityId, optionNom, num) =>
        `Votre candidature pour ${entityId} (${optionNom}) a été enregistrée sous le numéro #${num}. Conservez ce numéro et présentez vos documents originaux lors de la validation en présentiel.`,
      closeBtn: 'Fermer',
      receiptResultTitle: (n) => `Bulletin officiel de résultats #${n}`,
      receiptAppTitle: (n) => `Reçu d’inscription #${n}`,
      printPdfBtn: 'Imprimer / PDF A4',
      officialResultHeader: 'BULLETIN OFFICIEL DE RÉSULTATS DU CONCOURS',
      officialAppHeader: "JUSTIFICATIF D'INSCRIPTION AU CONCOURS D'ADMISSION",
      candidateLabel: 'Candidat(e)',
      programLabel: 'Option / Programme',
      academicYearLabel: 'Année académique',
      bankRefLabel: 'Référence bancaire (SEQ / TILL)',
      examDetailsTitle: 'Détail des épreuves',
      averagePrefix: 'Moyenne :',
    },
  },
  EN: {
    docTypeLabels: {
      NAISSANCE: 'Birth certificate',
      PHOTO: 'ID photo',
      DIPLOME: 'Bacc II Diploma / Certificate',
      PAIEMENT: 'Payment receipt',
      NIF: 'NIF card',
      NINU: 'NINU card',
      AUTRE: 'Other supporting document',
    },
    appStatusLabels: {
      EN_ATTENTE: 'Pending',
      VALIDE: 'Validated',
      REJETE: 'Rejected',
    },
    headerMyProfile: 'My Profile',
    headerMyApplications: (c, m) => `My Applications (${c}/${m})`,
    toasts: {
      incompleteTitle: 'Incomplete or invalid profile',
      fileTooLargeTitle: 'File too large',
      fileTooLargeMsg: 'Maximum allowed size is 2 MB per document.',
      fileUploadedTitle: 'Document uploaded',
      fileUploadedMsg: (fileName) => `File ready: ${fileName}`,
      draftErrorTitle: 'Draft error',
      submissionRefusedTitle: 'Submission refused',
    },
    intro: {
      title: 'Prepare your documents and information for a streamlined admission process.',
      scanTip:
        'Make sure your documents are valid, legible, and properly digitized. Many free mobile apps allow you to scan your documents in high quality.',
      noteLabel: 'Important note:',
      noteText:
        'Validation of your application takes place in two steps: first an online verification via this platform, then a final in-person validation where your original documents will be examined.',
      personalDocsTitle: 'Personal Documents',
      nifTitle: 'Tax Identification Number (NIF) or Unique National Identification Number (NINU)',
      nifDesc:
        'Make sure it is valid and readable. If you do not yet have a personal NIF or NINU, you may use one belonging to one of your parents.',
      birthTitle: 'Birth certificate',
      birthDesc: 'Original document',
      photosTitle: 'ID photos',
      photosDesc: '2 recent passport-size photos (white background)',
      eduDocsTitle: 'Educational Documents',
      diplomaTitle: 'Baccalaureate Diploma',
      diplomaDesc: 'Original and photocopy',
      attestationTitle: 'Certificate of success',
      attestationDesc: 'If the diploma is not yet available',
      finDocsTitle: 'Financial Documents',
      receiptTitle: 'Application fee receipt',
      receiptDesc: 'Original proof of payment',
      digitalTitle: 'Prepare Your Digital Documents',
      maxSizeBadge: 'Max 2 MB per document',
      scanAllTitle: 'Scan all documents',
      scanAllDesc: 'High-quality PDF format (300 DPI)',
      digitalPhotoTitle: 'Digital photo',
      digitalPhotoDesc: 'JPEG format (white background, 35mm × 45mm)',
      fileNameTitle: 'Name your files clearly',
      fileNameFormat: 'LastName_FirstName_DocumentType',
      maxSizeTitle: 'Maximum size',
      maxSizeDesc: '2 MB per document',
      goToProfile: 'Go to My Profile',
    },
    profile: {
      completenessLabel: 'Candidate profile completeness',
      missingElementsPrefix: 'Missing items:',
      recapBadge: 'Candidate profile summary',
      recapSub: (count) =>
        count > 0
          ? `Profile used for your UEH entrance exam applications (${count} file${count > 1 ? 's' : ''} submitted).`
          : 'Candidate profile complete and saved — you can now submit your UEH entrance exam applications.',
      editProfileBtn: 'Edit my profile',
      identityTitle: 'Identity & Civil Status',
      firstName: 'First name',
      lastName: 'Last name',
      birthDatePlace: 'Date & place of birth',
      genderNat: 'Gender & Nationality',
      notProvided: 'Not provided',
      contactSchoolTitle: 'Contact & Education',
      emailLabel: 'Email address',
      phoneLabel: 'Phone',
      fullAddressLabel: 'Full address',
      addressNotProvided: 'Not provided',
      secSchoolLabel: 'High school & Bacc II',
      docsSectionTitle: (count) => `Scanned supporting documents (${count})`,
      noDocsYet: 'No attachment saved yet.',
      previewAria: (name) => `Preview ${name}`,
      editTitle: 'Candidate profile details',
      editSubtitle:
        'Your first name, last name, and email are pre-filled from your registration. Complete your contact details (phone required), academic history, and documents (max 2 MB).',
      viewRecapBtn: 'View summary',
      steps: {
        identite: 'Identity & IDs',
        adresse: 'Address & city',
        secondaire: 'High school history',
        superieur: 'Higher ed. & files',
        recap: 'Summary',
      },
      recapStepTitle: 'Summary of all provided information',
      recapStepSubtitle:
        'Carefully review your personal details, academic history, and uploaded documents before saving your profile.',
      recapReadyNote:
        'All required details and supporting documents are provided. Click "Save my profile" to confirm.',
      schoolsListLabel: 'High schools attended',
      higherTracksListLabel: 'Declared higher education',
      noHigherTrackLabel: 'No prior university track declared.',
      editStepBtn: 'Edit',
      guardianSummaryLabel: 'Parent / Legal guardian',
      uploadedBadge: 'Uploaded',
      firstNamePrefilled: 'First name * (pre-filled)',
      lastNamePrefilled: 'Last name * (pre-filled)',
      emailPrefilled: 'Email address * (pre-filled)',
      phoneRequired: 'Phone * (required)',
      birthDateRequired: 'Date of birth *',
      birthPlaceRequired: 'Place of birth *',
      genderRequired: 'Gender *',
      genderFemale: 'Female',
      genderMale: 'Male',
      genderOther: 'Other',
      nationalityRequired: 'Nationality *',
      nifLabel: 'NIF (10 digits)',
      nifPlaceholder: "123-456-789-0 (or a parent's)",
      ninuLabel: 'CIN / NINU',
      ninuPlaceholder: "Personal CIN or NINU or parent's number",
      nifOrCinHint: 'Provide either NIF or CIN / NINU (not both).',
      switchToCinBtn: 'Use CIN / NINU instead',
      switchToNifBtn: 'Use NIF instead',
      guardianLabel: 'Parent / Legal guardian',
      guardianMinorSuffix: '*',
      guardianAdultSuffix: '(required if minor < 18)',
      guardianPlaceholder: 'Full name of parent or legal guardian',
      minorWarning: (age) =>
        `Minor applicant (${age} yrs): parent or legal guardian name is mandatory.`,
      idDocsHeading: 'Civil status & ID documents (max 2 MB)',
      deptLabel: 'Geographic department *',
      cityLabel: 'Commune / City *',
      addressLabel: 'Full address *',
      addressPlaceholder: 'Street number, street, neighborhood…',
      lastSchoolLabel: 'Last high school attended *',
      lastSchoolPlaceholder: 'e.g. Lycée Toussaint Louverture',
      baccYearLabel: 'Baccalaureate graduation year *',
      schoolsAttendedTitle: (count) => `High schools attended (${count})`,
      schoolNamePlaceholder: 'High school name…',
      schoolZonePlaceholder: 'Area / Commune',
      schoolYearPlaceholder: 'Year',
      baccDocTitle: 'Baccalaureate Diploma or Certificate of Success',
      baccDocHint: 'High-quality PDF (300 DPI) · max 2 MB · LastName_FirstName_DocumentType',
      attachDiplomaBtn: 'Attach Diploma / Certificate',
      higherTracksTitle: (count) => `Prior university studies (${count})`,
      higherSchoolPlaceholder: 'Higher education institution…',
      trackLevelLicence: "Bachelor's",
      trackLevelMaster: "Master's",
      trackLevelOther: 'Other',
      trackProgramPlaceholder: 'Track / program…',
      allDocsTitle: (count) => `All supporting documents (${count}) — Max 2 MB`,
      docNamePlaceholder: 'LastName_FirstName_DocumentType.pdf',
      uploadBtn: 'Upload (≤ 2 MB)',
      referenceBtn: '+ Add reference',
      prevStep: 'Previous step',
      nextStep: 'Next step',
      saveProfileBtn: 'Save my profile',
      defaultOtherTrackDoc: 'Official transcript',
      defaultCommonCore: 'Core track',
    },
    inscriptions: {
      kpiSubmittedLabel: 'Submitted applications (max 3)',
      kpiSubmittedSub: 'Up to 3 UEH entities or options',
      kpiPendingLabel: 'Pending verification',
      kpiPendingSub: 'Document & SEQ/TILL receipt check',
      kpiValidatedLabel: 'Validated files',
      kpiValidatedSub: 'Ready for the entrance exam',
      profileRequiredLabel: 'Profile required before submission:',
      profileRequiredText:
        'First complete and save your candidate profile (phone, address, and documents) in "My Profile".',
      completeProfileBtn: 'Complete My Profile',
      newAppTitle: 'New entrance exam application',
      newAppSubtitle: 'You may choose up to 3 UEH entities or options in total.',
      choicesBadge: (c, m) => `${c} / ${m} choices`,
      targetEntityLabel: 'Target entity (Faculty / School / Institute) *',
      closedTag: '(Closed)',
      noAvailableEntitiesOption: 'No entities available for a new application',
      targetOptionLabel: 'Desired option / program *',
      academicYearLabel: 'Academic year *',
      shiftLabel: 'Session / Shift *',
      shiftAM: 'Morning (AM)',
      shiftPM: 'Afternoon (PM)',
      seqLabel: 'Receipt SEQ number *',
      tillLabel: 'TILL number *',
      bankDateLabel: 'Bank deposit date *',
      receiptScanLabel: 'Fee receipt scan (max 2 MB)',
      scanBtn: 'Scan',
      saveDraftBtn: 'Save draft',
      submitAppBtn: 'Submit my application',
      openEntitiesTitle: 'UEH entities open for admission',
      statusOpen: 'Open',
      statusClosed: 'Closed',
      savedDraftsTitle: (c) => `Saved drafts (${c})`,
      modifiedOn: (d) => `Updated ${d}`,
      resumeDraftBtn: 'Resume',
      submittedListTitle: (c) => `My submitted applications (${c})`,
      emptyAppsTitle: 'No submitted applications',
      emptyAppsDesc:
        'Select your first entity and program above to submit your application (up to 3 choices).',
      colFile: '# File',
      colEntityOption: 'Entity & Option',
      colShiftRoom: 'Shift & Room',
      colPayment: 'Payment (SEQ / TILL)',
      colStatus: 'Status',
      colActions: 'Actions',
      submittedOn: (d) => `Submitted on ${d}`,
      roomPending: 'Room pending assignment',
      detailsBtn: 'Details',
      receiptA4Btn: 'A4 Receipt',
      receiptPreviewTitle: 'Application fee receipt',
    },
    results: {
      emptyTitle: 'No results published yet',
      emptyDesc:
        'Your entrance exam results will appear here once officially published by the target entity dean’s office. If admitted, your student access will be activated automatically.',
      emptyAction: 'View My Applications',
      filePrefix: 'FILE #',
      publishedOn: (d) => `Published on ${d}`,
      admittedBadge: 'ADMITTED',
      deferredBadge: 'NOT ADMITTED',
      weightedAverage: 'Weighted overall average',
      rankLabel: 'Rank',
      quotaLabel: 'Quota',
      dynamicCutoffLabel: 'Dynamic cutoff',
      tieEquityNote: 'Admitted on equity — tied at cutoff score',
      rankingStatusOfficial: 'Official published list',
      rankingStatusProvisional: 'Provisional ranking',
      coefLabel: (coef) => `wt. ${coef}`,
      ticketA4Btn: 'A4 Report Card / PDF',
    },
    modals: {
      previewDefaultTitle: 'Document preview',
      uploadedOn: (d) => `Uploaded on ${d}`,
      inspectTitle: (n) => `Application #${n}`,
      entityLabel: 'Entity',
      optionLabel: 'Option',
      shiftRoomLabel: 'Shift & Room',
      roomUnassigned: 'Unassigned',
      seqTillLabel: 'SEQ / TILL references',
      statusLabel: 'Status',
      submittedDateLabel: 'Submission date',
      rejectionReasonLabel: 'Rejection reason:',
      submissionTitle: (n) => `Application recorded (#${n})`,
      submissionBody: (entityId, optionNom, num) =>
        `Your application for ${entityId} (${optionNom}) has been recorded under number #${num}. Keep this number safe and bring your original documents for in-person validation.`,
      closeBtn: 'Close',
      receiptResultTitle: (n) => `Official result bulletin #${n}`,
      receiptAppTitle: (n) => `Application receipt #${n}`,
      printPdfBtn: 'Print / A4 PDF',
      officialResultHeader: 'OFFICIAL ENTRANCE EXAM RESULT BULLETIN',
      officialAppHeader: 'ADMISSION APPLICATION REGISTRATION RECEIPT',
      candidateLabel: 'Candidate',
      programLabel: 'Option / Program',
      academicYearLabel: 'Academic year',
      bankRefLabel: 'Bank reference (SEQ / TILL)',
      examDetailsTitle: 'Exam breakdown',
      averagePrefix: 'Average:',
    },
  },
  HT: {
    docTypeLabels: {
      NAISSANCE: 'Ak nesans',
      PHOTO: 'Foto idantite',
      DIPLOME: 'Diplòm / Atèstasyon Bak II',
      PAIEMENT: 'Resi pèman',
      NIF: 'Kat NIF',
      NINU: 'Kat NINU',
      AUTRE: 'Lòt pyès jistifikatif',
    },
    appStatusLabels: {
      EN_ATTENTE: 'An atant',
      VALIDE: 'Valide',
      REJETE: 'Rejte',
    },
    headerMyProfile: 'Pwofil mwen',
    headerMyApplications: (c, m) => `Enskripsyon mwen (${c}/${m})`,
    toasts: {
      incompleteTitle: 'Pwofil enkonplè oswa pa valid',
      fileTooLargeTitle: 'Fichye a twò gwo',
      fileTooLargeMsg: 'Gwosè maksimòm ki otorize se 2 MB pou chak dokiman.',
      fileUploadedTitle: 'Dokiman telechaje',
      fileUploadedMsg: (fileName) => `Fichye prè : ${fileName}`,
      draftErrorTitle: 'Erè bouyon',
      submissionRefusedTitle: 'Soumisyon refize',
    },
    intro: {
      title: 'Prepare dokiman ak enfòmasyon ou yo pou yon pwosesis admisyon ki senp.',
      scanTip:
        'Asire w dokiman ou yo valid, lizib epi byen nimerize. Gen anpil aplikasyon mobil gratis ki pèmèt ou skane dokiman ou yo ak bon kalite.',
      noteLabel: 'Nòt enpòtan :',
      noteText:
        'Validasyon kandidati w la fèt nan de etap : yon premye verifikasyon sou entènèt atravè platfòm sa a, answit yon validasyon final an prezans kote yo pral egzamine dokiman orijinal ou yo.',
      personalDocsTitle: 'Dokiman Pèsonèl',
      nifTitle:
        'Nimewo Imatrikilasyon Fiskal (NIF) oswa Nimewo Idantifikasyon Nasyonal Inik (NINU)',
      nifDesc:
        'Asire w li valid epi li lizib. Si w poko gen NIF oswa NINU pèsonèl, ou ka itilize sa youn nan paran ou yo.',
      birthTitle: 'Ak nesans',
      birthDesc: 'Dokiman orijinal',
      photosTitle: 'Foto idantite',
      photosDesc: '2 foto resan fòma paspò (fon blan)',
      eduDocsTitle: 'Dokiman Edikatif',
      diplomaTitle: 'Diplòm Bakaloreya',
      diplomaDesc: 'Orijinal ak fotokopi',
      attestationTitle: 'Atèstasyon reyisit',
      attestationDesc: 'Si diplòm nan poko disponib',
      finDocsTitle: 'Dokiman Finansye',
      receiptTitle: 'Resi frè enskripsyon',
      receiptDesc: 'Prèv pèman orijinal',
      digitalTitle: 'Prepare Dokiman Nimerik Ou Yo',
      maxSizeBadge: 'Maks 2 MB pa dokiman',
      scanAllTitle: 'Skane tout dokiman yo',
      scanAllDesc: 'Fòma PDF kalite siperyè (300 DPI)',
      digitalPhotoTitle: 'Foto nimerik',
      digitalPhotoDesc: 'Fòma JPEG (fon blan, 35mm × 45mm)',
      fileNameTitle: 'Bay fichye yo bon non',
      fileNameFormat: 'Siyati_Non_KaliteDokiman',
      maxSizeTitle: 'Gwosè maksimòm',
      maxSizeDesc: '2 MB pou chak dokiman',
      goToProfile: 'Ale nan Pwofil mwen',
    },
    profile: {
      completenessLabel: 'Nivo konplesyon pwofil kandida ou',
      missingElementsPrefix: 'Eleman ki manke :',
      recapBadge: 'Rezime pwofil kandida a',
      recapSub: (count) =>
        count > 0
          ? `Pwofil sa a itilize pou enskripsyon ou nan konkou admisyon UEH (${count} dosye soumèt).`
          : 'Pwofil kandida konplè e anrejistre — ou ka depoze enskripsyon ou yo nan konkou admisyon UEH.',
      editProfileBtn: 'Modifye pwofil mwen',
      identityTitle: 'Idantite ak Eta sivil',
      firstName: 'Non',
      lastName: 'Siyati',
      birthDatePlace: 'Dat ak kote nesans',
      genderNat: 'Sèks ak Nasyonalite',
      notProvided: 'Pa ranpli',
      contactSchoolTitle: 'Kowòdone ak Eskolarite',
      emailLabel: 'Adrès imèl',
      phoneLabel: 'Telefòn',
      fullAddressLabel: 'Adrès konplè',
      addressNotProvided: 'Pa ranpli',
      secSchoolLabel: 'Lekòl segondè ak Bak II',
      docsSectionTitle: (count) => `Pyès jistifikatif nimerize (${count})`,
      noDocsYet: 'Pa gen okenn pyès ki anrejistre pou kounye a.',
      previewAria: (name) => `Apèsi ${name}`,
      editTitle: 'Enfòmasyon pwofil kandida a',
      editSubtitle:
        'Non, siyati ak imèl ou deja ranpli depi lè w te enskri a. Konplete kowòdone w (telefòn obligatwa), pakou w ak pyès ou yo (maks 2 MB).',
      viewRecapBtn: 'Wè rezime a',
      steps: {
        identite: 'Idantite ak pyès',
        adresse: 'Adrès ak komin',
        secondaire: 'Etid segondè',
        superieur: 'Etid siperyè ak pyès',
        recap: 'Rezime',
      },
      recapStepTitle: 'Rezime tout enfòmasyon ou bay yo',
      recapStepSubtitle:
        'Reli tout enfòmasyon pèsonèl ou yo, pakou lekòl ou ak pyès jistifikatif ou yo anvan ou anrejistre pwofil la.',
      recapReadyNote:
        'Tout enfòmasyon ak pyès obligatwa yo ranpli. Klike sou « Anrejistre pwofil mwen » pou konfime.',
      schoolsListLabel: 'Lekòl segondè ou frekante',
      higherTracksListLabel: 'Etid siperyè ou deklare',
      noHigherTrackLabel: 'Okenn pakou inivèsitè anvan pa deklare.',
      editStepBtn: 'Modifye',
      guardianSummaryLabel: 'Paran / Responsab legal',
      uploadedBadge: 'Telechaje',
      firstNamePrefilled: 'Non * (deja ranpli)',
      lastNamePrefilled: 'Siyati * (deja ranpli)',
      emailPrefilled: 'Adrès imèl * (deja ranpli)',
      phoneRequired: 'Telefòn * (obligatwa)',
      birthDateRequired: 'Dat nesans *',
      birthPlaceRequired: 'Kote nesans *',
      genderRequired: 'Sèks *',
      genderFemale: 'Feminen',
      genderMale: 'Maskilen',
      genderOther: 'Lòt',
      nationalityRequired: 'Nasyonalite *',
      nifLabel: 'NIF (10 chif)',
      nifPlaceholder: '123-456-789-0 (oswa sa yon paran)',
      ninuLabel: 'CIN / NINU',
      ninuPlaceholder: 'Nimewo CIN oswa NINU pèsonèl oswa sa yon paran',
      nifOrCinHint: 'Antre swa NIF la, swa CIN / NINU an (pa tou le de).',
      switchToCinBtn: 'Itilize CIN / NINU pito',
      switchToNifBtn: 'Itilize NIF pito',
      guardianLabel: 'Paran / Responsab legal',
      guardianMinorSuffix: '*',
      guardianAdultSuffix: '(obligatwa si minè < 18 an)',
      guardianPlaceholder: 'Non konplè paran oswa titè legal la',
      minorWarning: (age) =>
        `Kandida minè (${age} an) : non paran oswa responsab legal la obligatwa.`,
      idDocsHeading: 'Pyès eta sivil ak idantite (maks 2 MB)',
      deptLabel: 'Depatman jewografik *',
      cityLabel: 'Komin / Vil *',
      addressLabel: 'Adrès konplè *',
      addressPlaceholder: 'Nimewo, ri, katye / seksyon kominal…',
      lastSchoolLabel: 'Dènye lekòl segondè ou frekante *',
      lastSchoolPlaceholder: 'Egz. Lise Toussaint Louverture',
      baccYearLabel: 'Ane ou jwenn Bakaloreya *',
      schoolsAttendedTitle: (count) => `Lekòl segondè ou frekante (${count})`,
      schoolNamePlaceholder: 'Non lise / kolèj…',
      schoolZonePlaceholder: 'Zòn / Komin',
      schoolYearPlaceholder: 'Ane',
      baccDocTitle: 'Diplòm Bakaloreya oswa Atèstasyon reyisit',
      baccDocHint: 'Fòma PDF kalite siperyè (300 DPI) · maks 2 MB · Siyati_Non_KaliteDokiman',
      attachDiplomaBtn: 'Jwen Diplòm / Atèstasyon',
      higherTracksTitle: (count) => `Pakou inivèsitè anvan yo (${count})`,
      higherSchoolPlaceholder: 'Etablisman siperyè…',
      trackLevelLicence: 'Lisans',
      trackLevelMaster: 'Metriz',
      trackLevelOther: 'Lòt',
      trackProgramPlaceholder: 'Filyè / pwogram…',
      allDocsTitle: (count) => `Tout pyès jistifikatif yo (${count}) — Maks 2 MB`,
      docNamePlaceholder: 'Siyati_Non_KaliteDokiman.pdf',
      uploadBtn: 'Telechaje (≤ 2 MB)',
      referenceBtn: '+ Referanse',
      prevStep: 'Etap anvan an',
      nextStep: 'Pwochen etap',
      saveProfileBtn: 'Anrejistre pwofil mwen',
      defaultOtherTrackDoc: 'Relve ofisyèl',
      defaultCommonCore: 'Fòmasyon baz',
    },
    inscriptions: {
      kpiSubmittedLabel: 'Enskripsyon soumèt (maks 3)',
      kpiSubmittedSub: 'Jiska 3 antite oswa opsyon UEH',
      kpiPendingLabel: 'An atant verifikasyon',
      kpiPendingSub: 'Kontwòl pyès ak resi SEQ/TILL',
      kpiValidatedLabel: 'Dosye valide',
      kpiValidatedSub: 'Prè pou konkou a',
      profileRequiredLabel: 'Pwofil obligatwa anvan soumisyon :',
      profileRequiredText:
        'Konplete epi anrejistre pwofil kandida w anvan (telefòn, adrès ak pyès jistifikatif) nan « Pwofil mwen ».',
      completeProfileBtn: 'Konplete Pwofil Mwen',
      newAppTitle: 'Nouvo enskripsyon nan konkou admisyon an',
      newAppSubtitle: 'Ou ka chwazi jiska 3 antite oswa opsyon UEH antou.',
      choicesBadge: (c, m) => `${c} / ${m} chwa`,
      targetEntityLabel: 'Antite w ap vize (Fakilte / Lekòl / Enstiti) *',
      closedTag: '(Fèmen)',
      noAvailableEntitiesOption: 'Pa gen lòt antite ki disponib pou yon nouvo enskripsyon',
      targetOptionLabel: 'Opsyon / Pwogram ou vle *',
      academicYearLabel: 'Ane akademik *',
      shiftLabel: 'Vakasyon / Orè *',
      shiftAM: 'Maten (AM)',
      shiftPM: 'Apremidi (PM)',
      seqLabel: 'Nimewo SEQ resi a *',
      tillLabel: 'Nimewo TILL *',
      bankDateLabel: 'Dat depo labank *',
      receiptScanLabel: 'Skàn resi frè yo (maks 2 MB)',
      scanBtn: 'Skàn',
      saveDraftBtn: 'Anrejistre bouyon',
      submitAppBtn: 'Soumèt kandidati mwen',
      openEntitiesTitle: 'Antite UEH ki louvri pou konkou a',
      statusOpen: 'Louvri',
      statusClosed: 'Fèmen',
      savedDraftsTitle: (c) => `Bouyon ki anrejistre (${c})`,
      modifiedOn: (d) => `Modifye ${d}`,
      resumeDraftBtn: 'Reprann',
      submittedListTitle: (c) => `Dosye mwen soumèt yo (${c})`,
      emptyAppsTitle: 'Okenn enskripsyon soumèt',
      emptyAppsDesc:
        'Chwazi premye antite ak pwogram ou anwo a pou depoze kandidati w la (jiska 3 chwa).',
      colFile: '# Dosye',
      colEntityOption: 'Antite ak Opsyon',
      colShiftRoom: 'Orè ak Sal',
      colPayment: 'Pèman (SEQ / TILL)',
      colStatus: 'Estati',
      colActions: 'Aksyon',
      submittedOn: (d) => `Soumèt jou ki te ${d}`,
      roomPending: 'Sal la poko afekte',
      detailsBtn: 'Detay',
      receiptA4Btn: 'Resi A4',
      receiptPreviewTitle: 'Resi frè enskripsyon',
    },
    results: {
      emptyTitle: 'Pa gen okenn rezilta pibliye pou kounye a',
      emptyDesc:
        'Rezilta ou yo nan konkou admisyon an ap parèt isit la depi dekanat antite ou te chwazi a pibliye yo ofisyèlman. Si w reyisi, aksè etidyan w ap aktive otomatikman.',
      emptyAction: 'Wè Enskripsyon mwen yo',
      filePrefix: 'DOSYE #',
      publishedOn: (d) => `Pibliye jou ki te ${d}`,
      admittedBadge: 'ADMI(Z)',
      deferredBadge: 'PA REYISI',
      weightedAverage: 'Mwayèn jeneral pondere',
      rankLabel: 'Ran',
      quotaLabel: 'Kota',
      dynamicCutoffLabel: 'Baryè dinamik',
      tieEquityNote: 'Retni pa ekite — egzeko sou baryè admisyon an',
      rankingStatusOfficial: 'Lis ofisyèl arete',
      rankingStatusProvisional: 'Klasman pwovizwa',
      coefLabel: (coef) => `koef. ${coef}`,
      ticketA4Btn: 'Bilten A4 / PDF',
    },
    modals: {
      previewDefaultTitle: 'Apèsi dokiman an',
      uploadedOn: (d) => `Telechaje jou ki te ${d}`,
      inspectTitle: (n) => `Dosye #${n}`,
      entityLabel: 'Antite',
      optionLabel: 'Opsyon',
      shiftRoomLabel: 'Orè ak Sal',
      roomUnassigned: 'Poko afekte',
      seqTillLabel: 'Referans SEQ / TILL',
      statusLabel: 'Estati',
      submittedDateLabel: 'Dat soumisyon',
      rejectionReasonLabel: 'Rezon rejè :',
      submissionTitle: (n) => `Kandidati anrejistre (#${n})`,
      submissionBody: (entityId, optionNom, num) =>
        `Kandidati ou pou ${entityId} (${optionNom}) anrejistre sou nimewo #${num}. Konsève nimewo sa a epi pote dokiman orijinal ou yo lè w ap pase pou validasyon an prezans.`,
      closeBtn: 'Fèmen',
      receiptResultTitle: (n) => `Bilten rezilta #${n}`,
      receiptAppTitle: (n) => `Resi enskripsyon #${n}`,
      printPdfBtn: 'Enprime / PDF A4',
      officialResultHeader: 'BILTEN OFISYÈL REZILTA KONKOU A',
      officialAppHeader: 'JISTIFIKATIF ENSKRIPSYON NAN KONKOU ADMISYON AN',
      candidateLabel: 'Kandida',
      programLabel: 'Opsyon / Pwogram',
      academicYearLabel: 'Ane akademik',
      bankRefLabel: 'Referans labank (SEQ / TILL)',
      examDetailsTitle: 'Detay eprèv yo',
      averagePrefix: 'Mwayèn :',
    },
  },
  ES: {
    docTypeLabels: {
      NAISSANCE: 'Acta de nacimiento',
      PHOTO: 'Foto de identidad',
      DIPLOME: 'Diploma / Constancia Bacc II',
      PAIEMENT: 'Recibo de pago',
      NIF: 'Tarjeta NIF',
      NINU: 'Tarjeta NINU',
      AUTRE: 'Otro comprobante',
    },
    appStatusLabels: {
      EN_ATTENTE: 'Pendiente',
      VALIDE: 'Validado',
      REJETE: 'Rechazado',
    },
    headerMyProfile: 'Mi Perfil',
    headerMyApplications: (c, m) => `Mis Inscripciones (${c}/${m})`,
    toasts: {
      incompleteTitle: 'Perfil incompleto o no válido',
      fileTooLargeTitle: 'Archivo demasiado grande',
      fileTooLargeMsg: 'El tamaño máximo permitido es de 2 MB por documento.',
      fileUploadedTitle: 'Documento subido',
      fileUploadedMsg: (fileName) => `Archivo listo: ${fileName}`,
      draftErrorTitle: 'Error de borrador',
      submissionRefusedTitle: 'Envío rechazado',
    },
    intro: {
      title: 'Prepare sus documentos e información para un proceso de admisión simplificado.',
      scanTip:
        'Asegúrese de que sus documentos sean válidos, legibles y estén correctamente digitalizados. Muchas aplicaciones móviles gratuitas le permiten escanear sus documentos en alta calidad.',
      noteLabel: 'Nota importante:',
      noteText:
        'La validación de su candidatura se realiza en dos etapas: una primera verificación en línea a través de esta plataforma y luego una validación definitiva presencial donde se examinarán sus documentos originales.',
      personalDocsTitle: 'Documentos Personales',
      nifTitle:
        'Número de Identificación Fiscal (NIF) o Número de Identificación Nacional Único (NINU)',
      nifDesc:
        'Asegúrese de que sea válido y legible. Si aún no tiene NIF o NINU personal, puede usar el de uno de sus padres.',
      birthTitle: 'Acta de nacimiento',
      birthDesc: 'Documento original',
      photosTitle: 'Fotos de identidad',
      photosDesc: '2 fotos recientes tamaño pasaporte (fondo blanco)',
      eduDocsTitle: 'Documentos Educativos',
      diplomaTitle: 'Diploma de Bachillerato',
      diplomaDesc: 'Original y fotocopia',
      attestationTitle: 'Constancia de aprobación',
      attestationDesc: 'Si el diploma aún no está disponible',
      finDocsTitle: 'Documentos Financieros',
      receiptTitle: 'Recibo de derechos de inscripción',
      receiptDesc: 'Comprobante de pago original',
      digitalTitle: 'Prepare Sus Documentos Digitales',
      maxSizeBadge: 'Máx. 2 MB por documento',
      scanAllTitle: 'Escanee todos los documentos',
      scanAllDesc: 'Formato PDF de alta calidad (300 DPI)',
      digitalPhotoTitle: 'Foto digital',
      digitalPhotoDesc: 'Formato JPEG (fondo blanco, 35mm × 45mm)',
      fileNameTitle: 'Nombre claramente sus archivos',
      fileNameFormat: 'Apellido_Nombre_TipoDocumento',
      maxSizeTitle: 'Tamaño máximo',
      maxSizeDesc: '2 MB por documento',
      goToProfile: 'Ir a Mi Perfil',
    },
    profile: {
      completenessLabel: 'Completitud de su perfil de candidato',
      missingElementsPrefix: 'Elementos faltantes:',
      recapBadge: 'Resumen del perfil de candidato',
      recapSub: (count) =>
        count > 0
          ? `Perfil utilizado para sus inscripciones al examen de admisión UEH (${count} expediente${count > 1 ? 's' : ''} enviado${count > 1 ? 's' : ''}).`
          : 'Perfil de candidato completo y guardado — ya puede presentar sus inscripciones al examen de admisión UEH.',
      editProfileBtn: 'Editar mi perfil',
      identityTitle: 'Identidad y Estado civil',
      firstName: 'Nombre',
      lastName: 'Apellido',
      birthDatePlace: 'Fecha y lugar de nacimiento',
      genderNat: 'Sexo y Nacionalidad',
      notProvided: 'No especificado',
      contactSchoolTitle: 'Contacto y Escolaridad',
      emailLabel: 'Correo electrónico',
      phoneLabel: 'Teléfono',
      fullAddressLabel: 'Dirección completa',
      addressNotProvided: 'No especificada',
      secSchoolLabel: 'Centro secundario y Bacc II',
      docsSectionTitle: (count) => `Documentos justificativos digitalizados (${count})`,
      noDocsYet: 'Ningún archivo adjunto guardado por el momento.',
      previewAria: (name) => `Vista previa ${name}`,
      editTitle: 'Datos del perfil de candidato',
      editSubtitle:
        'Su nombre, apellido y correo vienen prerrellenados desde su registro. Complete sus datos de contacto (teléfono obligatorio), historial y documentos (máx. 2 MB).',
      viewRecapBtn: 'Ver el resumen',
      steps: {
        identite: 'Identidad y documentos',
        adresse: 'Dirección y comuna',
        secondaire: 'Educación secundaria',
        superieur: 'Estudios sup. y archivos',
        recap: 'Resumen',
      },
      recapStepTitle: 'Resumen de todos los datos proporcionados',
      recapStepSubtitle:
        'Revise atentamente su información personal, su historial académico y sus comprobantes antes de guardar su perfil.',
      recapReadyNote:
        'Toda la información y los documentos obligatorios están completos. Haga clic en «Guardar mi perfil» para confirmar.',
      schoolsListLabel: 'Escuelas secundarias cursadas',
      higherTracksListLabel: 'Estudios superiores declarados',
      noHigherTrackLabel: 'No se declaró historial universitario previo.',
      editStepBtn: 'Editar',
      guardianSummaryLabel: 'Padre / Tutor legal',
      uploadedBadge: 'Subido',
      firstNamePrefilled: 'Nombre * (prerrellenado)',
      lastNamePrefilled: 'Apellido * (prerrellenado)',
      emailPrefilled: 'Correo electrónico * (prerrellenado)',
      phoneRequired: 'Teléfono * (obligatorio)',
      birthDateRequired: 'Fecha de nacimiento *',
      birthPlaceRequired: 'Lugar de nacimiento *',
      genderRequired: 'Sexo *',
      genderFemale: 'Femenino',
      genderMale: 'Masculino',
      genderOther: 'Otro',
      nationalityRequired: 'Nacionalidad *',
      nifLabel: 'NIF (10 dígitos)',
      nifPlaceholder: '123-456-789-0 (o de un padre)',
      ninuLabel: 'CIN / NINU',
      ninuPlaceholder: 'Número CIN o NINU personal o de un padre',
      nifOrCinHint: 'Ingrese ya sea el NIF o el CIN / NINU (no ambos).',
      switchToCinBtn: 'Usar CIN / NINU en su lugar',
      switchToNifBtn: 'Usar NIF en su lugar',
      guardianLabel: 'Padre / Tutor legal',
      guardianMinorSuffix: '*',
      guardianAdultSuffix: '(requerido si menor < 18 años)',
      guardianPlaceholder: 'Nombre completo del padre o tutor legal',
      minorWarning: (age) =>
        `Candidato menor (${age} años): el nombre del padre o tutor legal es obligatorio.`,
      idDocsHeading: 'Documentos de estado civil e identidad (máx. 2 MB)',
      deptLabel: 'Departamento geográfico *',
      cityLabel: 'Comuna / Ciudad *',
      addressLabel: 'Dirección completa *',
      addressPlaceholder: 'Número, calle, barrio / sección comunal…',
      lastSchoolLabel: 'Último centro secundario cursado *',
      lastSchoolPlaceholder: 'Ej. Lycée Toussaint Louverture',
      baccYearLabel: 'Año de obtención del Bachillerato *',
      schoolsAttendedTitle: (count) => `Escuelas secundarias cursadas (${count})`,
      schoolNamePlaceholder: 'Nombre del liceo / colegio…',
      schoolZonePlaceholder: 'Zona / Comuna',
      schoolYearPlaceholder: 'Año',
      baccDocTitle: 'Diploma de Bachillerato o Constancia de aprobación',
      baccDocHint: 'Formato PDF alta calidad (300 DPI) · máx. 2 MB · Apellido_Nombre_TipoDocumento',
      attachDiplomaBtn: 'Adjuntar Diploma / Constancia',
      higherTracksTitle: (count) => `Estudios universitarios previos (${count})`,
      higherSchoolPlaceholder: 'Institución superior…',
      trackLevelLicence: 'Licenciatura',
      trackLevelMaster: 'Maestría',
      trackLevelOther: 'Otro',
      trackProgramPlaceholder: 'Carrera / programa…',
      allDocsTitle: (count) => `Todos los comprobantes (${count}) — Máx. 2 MB`,
      docNamePlaceholder: 'Apellido_Nombre_TipoDocumento.pdf',
      uploadBtn: 'Subir (≤ 2 MB)',
      referenceBtn: '+ Referenciar',
      prevStep: 'Paso anterior',
      nextStep: 'Paso siguiente',
      saveProfileBtn: 'Guardar mi perfil',
      defaultOtherTrackDoc: 'Certificado oficial',
      defaultCommonCore: 'Tronco común',
    },
    inscriptions: {
      kpiSubmittedLabel: 'Inscripciones enviadas (máx. 3)',
      kpiSubmittedSub: 'Hasta 3 entidades u opciones UEH',
      kpiPendingLabel: 'Pendientes de verificación',
      kpiPendingSub: 'Revisión de documentos y recibo SEQ/TILL',
      kpiValidatedLabel: 'Expedientes validados',
      kpiValidatedSub: 'Listos para el examen',
      profileRequiredLabel: 'Perfil requerido antes de enviar:',
      profileRequiredText:
        'Complete y guarde primero su perfil de candidato (teléfono, dirección y comprobantes) en «Mi Perfil».',
      completeProfileBtn: 'Completar Mi Perfil',
      newAppTitle: 'Nueva inscripción al examen de admisión',
      newAppSubtitle: 'Puede elegir hasta 3 entidades u opciones UEH en total.',
      choicesBadge: (c, m) => `${c} / ${m} opciones`,
      targetEntityLabel: 'Entidad elegida (Facultad / Escuela / Instituto) *',
      closedTag: '(Cerrada)',
      noAvailableEntitiesOption: 'No hay entidades disponibles para una nueva inscripción',
      targetOptionLabel: 'Opción / Programa deseado *',
      academicYearLabel: 'Año académico *',
      shiftLabel: 'Turno / Horario *',
      shiftAM: 'Mañana (AM)',
      shiftPM: 'Tarde (PM)',
      seqLabel: 'Número SEQ del recibo *',
      tillLabel: 'Número TILL *',
      bankDateLabel: 'Fecha de depósito bancario *',
      receiptScanLabel: 'Escaneo del recibo de pago (máx. 2 MB)',
      scanBtn: 'Escanear',
      saveDraftBtn: 'Guardar borrador',
      submitAppBtn: 'Enviar mi candidatura',
      openEntitiesTitle: 'Entidades UEH abiertas a admisión',
      statusOpen: 'Abierta',
      statusClosed: 'Cerrada',
      savedDraftsTitle: (c) => `Borradores guardados (${c})`,
      modifiedOn: (d) => `Modificado ${d}`,
      resumeDraftBtn: 'Retomar',
      submittedListTitle: (c) => `Mis expedientes enviados (${c})`,
      emptyAppsTitle: 'Ninguna inscripción enviada',
      emptyAppsDesc:
        'Seleccione su primera entidad y programa arriba para presentar su candidatura (hasta 3 opciones).',
      colFile: '# Expediente',
      colEntityOption: 'Entidad y Opción',
      colShiftRoom: 'Turno y Aula',
      colPayment: 'Pago (SEQ / TILL)',
      colStatus: 'Estado',
      colActions: 'Acciones',
      submittedOn: (d) => `Enviado el ${d}`,
      roomPending: 'Aula pendiente de asignación',
      detailsBtn: 'Detalles',
      receiptA4Btn: 'Recibo A4',
      receiptPreviewTitle: 'Recibo de derechos de inscripción',
    },
    results: {
      emptyTitle: 'No hay resultados publicados por el momento',
      emptyDesc:
        'Sus resultados del examen de admisión aparecerán aquí en cuanto sean publicados oficialmente por el decanato de la entidad elegida. En caso de admisión, su acceso de estudiante se activará automáticamente.',
      emptyAction: 'Ver Mis Inscripciones',
      filePrefix: 'EXPEDIENTE #',
      publishedOn: (d) => `Publicado el ${d}`,
      admittedBadge: 'ADMITIDO/A',
      deferredBadge: 'NO ADMITIDO/A',
      weightedAverage: 'Promedio general ponderado',
      rankLabel: 'Rango',
      quotaLabel: 'Cupo',
      dynamicCutoffLabel: 'Nota de corte',
      tieEquityNote: 'Admitido/a por equidad — empate en la nota de corte',
      rankingStatusOfficial: 'Lista oficial publicada',
      rankingStatusProvisional: 'Clasificación provisional',
      coefLabel: (coef) => `coef. ${coef}`,
      ticketA4Btn: 'Boletín A4 / PDF',
    },
    modals: {
      previewDefaultTitle: 'Vista previa del documento',
      uploadedOn: (d) => `Subido el ${d}`,
      inspectTitle: (n) => `Expediente #${n}`,
      entityLabel: 'Entidad',
      optionLabel: 'Opción',
      shiftRoomLabel: 'Turno y Aula',
      roomUnassigned: 'Sin asignar',
      seqTillLabel: 'Referencias SEQ / TILL',
      statusLabel: 'Estado',
      submittedDateLabel: 'Fecha de envío',
      rejectionReasonLabel: 'Motivo de rechazo:',
      submissionTitle: (n) => `Candidatura registrada (#${n})`,
      submissionBody: (entityId, optionNom, num) =>
        `Su candidatura para ${entityId} (${optionNom}) ha sido registrada con el número #${num}. Conserve este número y presente sus documentos originales durante la validación presencial.`,
      closeBtn: 'Cerrar',
      receiptResultTitle: (n) => `Boletín de resultados #${n}`,
      receiptAppTitle: (n) => `Recibo de inscripción #${n}`,
      printPdfBtn: 'Imprimir / PDF A4',
      officialResultHeader: 'BOLETÍN OFICIAL DE RESULTADOS DEL EXAMEN',
      officialAppHeader: 'CONSTANCIA DE INSCRIPCIÓN AL EXAMEN DE ADMISIÓN',
      candidateLabel: 'Candidato(a)',
      programLabel: 'Opción / Programa',
      academicYearLabel: 'Año académico',
      bankRefLabel: 'Referencia bancaria (SEQ / TILL)',
      examDetailsTitle: 'Detalle de pruebas',
      averagePrefix: 'Promedio:',
    },
  },
};

export function getCandidateCopy(language: AppLanguage): CandidateCopy {
  return CANDIDATE_COPY[language] || CANDIDATE_COPY.FR;
}
