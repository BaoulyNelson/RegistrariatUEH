// Dictionnaires multilingues centralisés GP7 Web (FR par défaut, EN, HT, ES)
import { FR } from './fr';
import { AppLanguage } from '../types/academic';

export type LocaleDictionary = typeof FR;

export interface LanguageOption {
  code: AppLanguage;
  shortLabel: string;
  nativeName: string;
  htmlLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'FR', shortLabel: 'FR', nativeName: 'Français', htmlLang: 'fr' },
  { code: 'EN', shortLabel: 'EN', nativeName: 'English', htmlLang: 'en' },
  { code: 'HT', shortLabel: 'HT', nativeName: 'Kreyòl Ayisyen', htmlLang: 'ht' },
  { code: 'ES', shortLabel: 'ES', nativeName: 'Español', htmlLang: 'es' },
];

export const EN: LocaleDictionary = {
  app: {
    nom: 'GP7 Web',
    institution: 'State University of Haiti',
    direction: 'Office of the Registrar (DReg)',
    republique: 'REPUBLIC OF HAITI',
    devise: 'Liberty · Equality · Fraternity',
    portailAdmission: 'admission.ueh.edu.ht',
    versionLabel: 'Official academic platform',
  },
  groupesMenu: {
    PILOTAGE: 'Overview',
    SCOLARITE: 'Academic Records',
    ENSEIGNEMENT: 'Teaching',
    EVALUATIONS: 'Assessments',
    ACTES: 'Academic Deeds',
    FINANCES: 'Finances',
    ADMINISTRATION: 'Administration',
  },
  modules: {
    dashboard: {
      titre: 'Dashboard',
      description: 'Operational overview, key indicators, and priority registrar tasks.',
    },
    statistics: {
      titre: 'Statistics & Reports',
      description: 'Decision reports by entity, program, term, course, and gender.',
    },
    admissions: {
      titre: 'Admissions & Entrance Exams',
      description: 'Complete management of applications (max 3), supporting documents, exam rooms, entrance results, and GP7 enrollment.',
    },
    students: {
      titre: 'Student Records',
      description: 'Full student directory, duplicate detection, and 360° academic record.',
    },
    enrollment: {
      titre: 'Course Registration',
      description: 'Guided enrollment wizard, program selection, mandatory and elective courses.',
    },
    verification: {
      titre: 'Record Verification',
      description: 'Fast check by student code, NIF, or CIN before fee payment or registration.',
    },
    statuses: {
      titre: 'Statuses & Progress',
      description: 'Track open, closed, retake, dropout records, and bulk promotions.',
    },
    movements: {
      titre: 'Academic Movements',
      description: 'Inter-entity transfers, credit equivalencies, study leaves, retakes, and withdrawals.',
    },
    structure: {
      titre: 'Academic Structure',
      description: 'Entities, departments, preparatory programs, specialties, options, and levels.',
    },
    courses: {
      titre: 'Courses & Units',
      description: 'Catalog of mandatory and elective courses, credits, coefficients, and prerequisites.',
    },
    calendar: {
      titre: 'Calendar & Terms',
      description: 'Management of sessions, quarters, registration windows, and result publication.',
    },
    timetable: {
      titre: 'Timetables & Rooms',
      description: 'Weekly class scheduling and classroom assignment.',
    },
    professors: {
      titre: 'Faculty Assignment',
      description: 'Teaching staff, assignment to course units, and workload tracking.',
    },
    exams: {
      titre: 'Exam Scheduling',
      description: 'Regular and retake exam schedules, rooms, and proctoring.',
    },
    grades: {
      titre: 'Grade Entry & Import',
      description: 'Controlled grade sheet, justified modifications, and Excel file import.',
    },
    assignments: {
      titre: 'Assignments & Coursework',
      description: 'Create course assignments, online student submissions, grading, and feedback.',
    },
    deliberations: {
      titre: 'Deliberations, Rankings & GPA',
      description: 'Automated calculation by internal rules, GPA ranking, honor roll, and promotion.',
    },
    theses: {
      titre: 'Theses & Defenses',
      description: 'Supervision, jury composition, and defense minutes.',
    },
    acts_generator: {
      titre: 'Academic Deed Generation',
      description: 'Configurable printing of transcripts, attestations, certificates, and diplomas.',
    },
    acts_registry: {
      titre: 'Registry & QR Verification',
      description: 'Official registry of issued deeds and authenticity check via QR code.',
    },
    printable_sheets: {
      titre: 'Printable Cards, Forms & Lists',
      description: 'QR student ID cards, photo registration forms, payment slips, and official lists.',
    },
    payments: {
      titre: 'Tuition Payments',
      description: 'Bank slip validation or local digital payment (MonCash / NatCash) after record check.',
    },
    library: {
      titre: 'Library & Resources',
      description: 'Catalog of books, course handouts, archived theses, and loan tracking.',
    },
    articles: {
      titre: 'Publications & Academic Journal',
      description: 'Scientific articles, teaching notes, editorial board, and moderated comments.',
    },
    users: {
      titre: 'Users & Permissions',
      description: 'Account management and role/entity access permissions matrix.',
    },
    constants: {
      titre: 'Entity Settings',
      description: 'Visual customization (logo, contact info), regulatory thresholds, and student code format.',
    },
    platform_config: {
      titre: 'General Settings (Superuser)',
      description: 'Global GP7 Web platform governance, UEH branding, security, banners, and maintenance.',
    },
    audit: {
      titre: 'Audit Log',
      description: 'Complete traceability of validations, grade edits, reports, and accounts.',
    },
    communication: {
      titre: 'Communication',
      description: 'Official announcements and targeted notifications to students and faculty.',
    },
    imports_exports: {
      titre: 'Imports & UEH Admissions',
      description: 'Synchronization with admission.ueh.edu.ht and regulatory exports.',
    },
    settings_help: {
      titre: 'Settings & Guide',
      description: 'Security, entity customization, reset tools, and user manual.',
    },
    profile: {
      titre: 'My Profile',
      description: 'Profile photo, personal information, account security, and session settings.',
    },
    candidat_intro: {
      titre: 'Introductions',
      description: 'Instructions, two-step validation, and digital admission document preparation.',
    },
    candidat_profil: {
      titre: 'My Profile',
      description: 'Personal information, contact details, academic background, documents, and summary.',
    },
    candidat_inscriptions: {
      titre: 'My Applications',
      description: 'Select entities (max 3), submit entrance exam applications, and track files.',
    },
    candidat_resultats: {
      titre: 'My Results',
      description: 'View published results of the UEH entrance examination.',
    },
  },
  roles: {
    ADMIN: 'Superuser (System Admin)',
    REGISTRAIRE_CENTRAL: 'Central Registrar (DReg)',
    DOYEN: 'Dean / Entity Director',
    SECRETARIAT: 'Secretariat / Entity Registrar',
    PROFESSEUR: 'Professor',
    ETUDIANT: 'Student',
    CANDIDAT: 'Admission Candidate',
    AUDITEUR: 'Auditor (Read-Only)',
  },
  rolesEditoriaux: {
    LECTEUR: 'Reader',
    AUTEUR: 'Author',
    EDITEUR: 'Editor-in-Chief',
  },
  modesPaiement: {
    BANQUE_BNC: 'BNC Bank Slip',
    SOGEBANK: 'Sogebank Slip',
    CAISSE_UEH: 'UEH Cashier',
    VIREMENT: 'Bank Transfer',
    MONCASH: 'MonCash (Digicel)',
    NATCASH: 'NatCash (Natcom)',
  },
  statutsEtudiant: {
    EN_COURS: 'Active Study',
    DOSSIER_OUVERT: 'Open Record',
    REPRISE: 'In Retake',
    ECHEC: 'Failed',
    DOSSIER_FERME: 'Closed Record',
    ABANDON: 'Withdrawn',
    CONGE: 'Academic Leave',
    DIPLOME: 'Graduated',
  },
  decisions: {
    SUCCES: 'Pass / Admitted',
    REPRISE: 'Retake Required',
    ECHEC: 'Fail',
    MEMOIRE_ELIGIBLE: 'Eligible for Thesis Phase',
    DOSSIER_FERME: 'Closed Record (Regulation)',
    EN_ATTENTE: 'Pending Deliberation',
  },
  actes: {
    RELEVE_NOTES: 'Official Transcript',
    DIPLOME: 'University Diploma',
    ATTESTATION_REUSSITE: 'Certificate of Achievement',
    ATTESTATION_FREQUENTATION: 'Enrollment Certificate',
    CERTIFICAT_ETUDES: 'Certificate of University Studies',
  },
  actions: {
    rechercher: 'Search',
    exporterExcel: 'Export Excel',
    exporterPdf: 'Print / PDF',
    enregistrer: 'Save',
    annuler: 'Cancel',
    valider: 'Validate',
    modifier: 'Edit',
    reinitialiser: 'Reset',
    voirDossier: 'View Record',
    imprimer: 'Print',
  },
  reglesNotes: {
    note1:
      'Access blocked: program and course registration requires meeting progression rules and prior payment of tuition fees.',
    note2:
      'Course selection changes are only permitted during the official window set in the academic calendar.',
    note3:
      'Regulatory check performed by student code, NIF, or CIN.',
    note4:
      'Consultation authorized for the student: official transcript printing is reserved for registrar staff.',
    note5:
      'Mandatory order: record verification and progression checks must precede any fee payment validation.',
    note6:
      'Faculty scope: access strictly limited to students enrolled in your courses for the selected term.',
    note7:
      'Any change to a validated grade requires an official reason and creates a timestamped entry in the audit log.',
    note8:
      'Student privacy: only your own grades, decisions, and records are accessible.',
    note10:
      'Configurable template: the final unified format and regulatory texts will be adjusted per final DReg directives.',
  },
};

export const HT: LocaleDictionary = {
  app: {
    nom: 'GP7 Web',
    institution: 'Inivèsite Leta d Ayiti',
    direction: 'Direksyon Biwo Rejistrè a (DReg)',
    republique: 'REPIBLIK D AYITI',
    devise: 'Libète · Egalite · Fratènite',
    portailAdmission: 'admission.ueh.edu.ht',
    versionLabel: 'Platfòm akademik ofisyèl',
  },
  groupesMenu: {
    PILOTAGE: 'Jesyon jeneral',
    SCOLARITE: 'Eskolarite ak etidyan',
    ENSEIGNEMENT: 'Ansèyman',
    EVALUATIONS: 'Evalyasyon',
    ACTES: 'Ak akademik',
    FINANCES: 'Finans',
    ADMINISTRATION: 'Administrasyon',
  },
  modules: {
    dashboard: {
      titre: 'Tablo bò',
      description: 'Rezime operasyonèl, endikatè kle ak travay priyoritè rejistrè a.',
    },
    statistics: {
      titre: 'Estatistik ak rapò',
      description: 'Rapò pou pran desizyon pa antite, pwogram, peryòd, kou ak sèks.',
    },
    admissions: {
      titre: 'Konkou ak admisyon',
      description: 'Jesyon konplè kandidati (maks 3), pyès jistifikatif, sal egzamen, rezilta konkou ak imatrikilasyon GP7.',
    },
    students: {
      titre: 'Dosye etidyan',
      description: 'Anè konplè, deteksyon doublon ak dosye akademik 360°.',
    },
    enrollment: {
      titre: 'Enskripsyon pedagojik',
      description: 'Asistan gide pou imatrikilasyon, chwa pwogram, kou obligatwa ak opsyonèl.',
    },
    verification: {
      titre: 'Verifikasyon dosye',
      description: 'Kontwòl rapid ak kòd etidyan, NIF oswa CIN anvan pèman oswa enskripsyon.',
    },
    statuses: {
      titre: 'Estati ak pakou',
      description: 'Swivi dosye ki louvri, fèmen, repriz, abandon ak pwomosyon an mas.',
    },
    movements: {
      titre: 'Mouvman akademik',
      description: 'Transfè ant antite, ekivalans kredi, konje etid, repriz ak abandon.',
    },
    structure: {
      titre: 'Estrikti akademik',
      description: 'Antite, depatman, pwogram pwopedetik, espesyalite, opsyon ak nivo.',
    },
    courses: {
      titre: 'Kou ak inite',
      description: 'Katalòg kou obligatwa ak opsyonèl, kredi, koyefisyan ak prerekiz.',
    },
    calendar: {
      titre: 'Kalandriye ak peryòd',
      description: 'Jesyon sesyon, kadrimès, peryòd enskripsyon ak piblikasyon rezilta.',
    },
    timetable: {
      titre: 'Orè kou ak sal',
      description: 'Planifikasyon chak semèn pou kou yo ak atribisyon sal klas yo.',
    },
    professors: {
      titre: 'Afektasyon pwofesè',
      description: 'Kò ansèyan, atribisyon nan inite ansèyman ak swivi chaj travay.',
    },
    exams: {
      titre: 'Pwogramasyon egzamen',
      description: 'Kalandriye egzamen òdinè ak repriz, sal ak siveyans.',
    },
    grades: {
      titre: 'Antre ak enpòtasyon nòt',
      description: 'Griy pou antre nòt anba kontwòl, modifikasyon ak rezon ak enpòtasyon Excel.',
    },
    assignments: {
      titre: 'Devwa ak travay pratik',
      description: 'Kreyasyon devwa pa kou, remèt sou entènèt pa etidyan, koreksyon ak nòt.',
    },
    deliberations: {
      titre: 'Deliberasyon, palmarès ak GPA',
      description: 'Kalkil otomatik selon règleman entèn, klasman GPA, tablo donè ak pasaj.',
    },
    theses: {
      titre: 'Memwa ak soutnans',
      description: 'Ankadreman, konpozisyon jiri ak pwosè-vèbal soutnans.',
    },
    acts_generator: {
      titre: 'Jenerasyon ak akademik',
      description: 'Edisyon paramètrab pou relve nòt, atestasyon, sètifika ak diplòm.',
    },
    acts_registry: {
      titre: 'Rejis ak verifikasyon QR',
      description: 'Rejis ofisyèl ak ki delivre ak kontwòl otantisite pa kòd QR.',
    },
    printable_sheets: {
      titre: 'Kat, fich ak lis pou enprime',
      description: 'Kat etidyan QR, fich enskripsyon ak foto, fich pèman ak lis reglemantè.',
    },
    payments: {
      titre: 'Pèman eskolarite',
      description: 'Validasyon bòdwo labank oswa pèman dijital lokal (MonCash / NatCash) apre kontwòl dosye.',
    },
    library: {
      titre: 'Bibliyotèk ak resous',
      description: 'Katalòg liv, sipò kou, memwa achive ak swivi prete liv.',
    },
    articles: {
      titre: 'Piblikasyon ak revi akademik',
      description: 'Atik syantifik, nòt pedagojik, komite editoryal ak kòmantè modere.',
    },
    users: {
      titre: 'Itilizatè ak pèmisyon',
      description: 'Jesyon kont ak matris dwa aksè pa pwofil ak antite.',
    },
    constants: {
      titre: 'Paramèt antite yo',
      description: 'Pèsonalizasyon vizyèl (logo, adrès), papòt reglemantè ak fòma kòd etidyan.',
    },
    platform_config: {
      titre: 'Konfigirasyon jeneral (Superuser)',
      description: 'Gouvènans jeneral platfòm GP7 Web, mak UEH, sekirite, banyè ak antretyen.',
    },
    audit: {
      titre: 'Jounal odit',
      description: 'Trasabilite konplè pou validasyon, chanjman nòt, rapò ak kont.',
    },
    communication: {
      titre: 'Kominikasyon',
      description: 'Anons ofisyèl ak notifikasyon sible pou etidyan ak pwofesè.',
    },
    imports_exports: {
      titre: 'Enpòtasyon ak admisyon UEH',
      description: 'Senkronizasyon ak admission.ueh.edu.ht ak ekspòtasyon reglemantè.',
    },
    settings_help: {
      titre: 'Paramèt ak gid',
      description: 'Sekirite, pèsonalizasyon antite, reyinisyalizasyon ak manyèl itilizasyon.',
    },
    profile: {
      titre: 'Pwofil mwen',
      description: 'Foto pwofil, enfòmasyon pèsonèl, sekirite kont ak jesyon sesyon.',
    },
    candidat_intro: {
      titre: 'Entwodiksyon',
      description: 'Enstriksyon, validasyon an de etap ak preparasyon dokiman dijital pou admisyon.',
    },
    candidat_profil: {
      titre: 'Pwofil mwen',
      description: 'Enfòmasyon pèsonèl, adrès, pakou eskolè, pyès jistifikatif ak rezime.',
    },
    candidat_inscriptions: {
      titre: 'Enskripsyon mwen yo',
      description: 'Chwa antite (maks 3), soumisyon kandidati nan konkou a ak swivi dosye.',
    },
    candidat_resultats: {
      titre: 'Rezilta mwen yo',
      description: 'Konsiltasyon rezilta pibliye pou konkou admisyon UEH.',
    },
  },
  roles: {
    ADMIN: 'Superuser (Admin sistèm)',
    REGISTRAIRE_CENTRAL: 'Rejistrè santral (DReg)',
    DOYEN: 'Dwayen / Direktè antite',
    SECRETARIAT: 'Sekretarya / Rejistrarya antite',
    PROFESSEUR: 'Pwofesè',
    ETUDIANT: 'Etidyan',
    CANDIDAT: 'Kandida pou admisyon',
    AUDITEUR: 'Oditè (lekti sèlman)',
  },
  rolesEditoriaux: {
    LECTEUR: 'Lektè',
    AUTEUR: 'Otè',
    EDITEUR: 'Editè an chèf',
  },
  modesPaiement: {
    BANQUE_BNC: 'Bòdwo BNC',
    SOGEBANK: 'Bòdwo Sogebank',
    CAISSE_UEH: 'Kès UEH',
    VIREMENT: 'Transfè labank',
    MONCASH: 'MonCash (Digicel)',
    NATCASH: 'NatCash (Natcom)',
  },
  statutsEtudiant: {
    EN_COURS: 'Etid an kou',
    DOSSIER_OUVERT: 'Dosye louvri',
    REPRISE: 'Nan repriz',
    ECHEC: 'Nan echèk',
    DOSSIER_FERME: 'Dosye fèmen',
    ABANDON: 'Abandon',
    CONGE: 'Konje akademik',
    DIPLOME: 'Diplome',
  },
  decisions: {
    SUCCES: 'Siksè / Admèt',
    REPRISE: 'Repriz obligatwa',
    ECHEC: 'Echèk',
    MEMOIRE_ELIGIBLE: 'Elijib pou faz memwa',
    DOSSIER_FERME: 'Dosye fèmen (règleman)',
    EN_ATTENTE: 'Ap tann deliberasyon',
  },
  actes: {
    RELEVE_NOTES: 'Relve nòt ofisyèl',
    DIPLOME: 'Diplòm inivèsitè',
    ATTESTATION_REUSSITE: 'Atestasyon reyisit',
    ATTESTATION_FREQUENTATION: 'Atestasyon frekantasyon',
    CERTIFICAT_ETUDES: 'Sètifika etid inivèsitè',
  },
  actions: {
    rechercher: 'Chèche',
    exporterExcel: 'Ekspòte Excel',
    exporterPdf: 'Enprime / PDF',
    enregistrer: 'Anrejistre',
    annuler: 'Anile',
    valider: 'Valide',
    modifier: 'Modifye',
    reinitialiser: 'Reyinisyalize',
    voirDossier: 'Gade dosye',
    imprimer: 'Enprime',
  },
  reglesNotes: {
    note1:
      'Aksè bloke : enskripsyon nan pwogram ak kou mande respè kondisyon pasaj yo ak pèman frè eskolarite alavans.',
    note2:
      'Modifikasyon chwa kou rete otorize sèlman pandan peryòd ofisyèl ki fikse nan kalandriye akademik la.',
    note3: 'Verifikasyon reglemantè fèt ak kòd etidyan, NIF oswa CIN.',
    note4:
      'Konsiltasyon otorize pou etidyan : enpresyon ofisyèl relve nòt la rezève pou pèsonèl rejistrarya a.',
    note5:
      'Lòd obligatwa : verifikasyon dosye ak kondisyon pasaj dwe fèt anvan nenpòt validasyon pèman frè.',
    note6:
      'Perimèt pwofesè : aksè limite sèlman pou etidyan ki enskri nan kou ou yo pou peryòd chwazi a.',
    note7:
      'Nenpòt chanjman nan yon nòt valide mande yon rezon ofisyèl epi kite yon tras dat ak lè nan jounal odit la.',
    note8:
      'Konfidansyalite etidyan : se sèlman pwòp nòt, desizyon ak pwosè-vèbal pa w ki aksesib.',
    note10:
      'Modèl paramètrab : fòma inifye final la ak tèks reglemantè yo ap ajiste selon direktiv final DReg la.',
  },
};

export const ES: LocaleDictionary = {
  app: {
    nom: 'GP7 Web',
    institution: 'Universidad Estatal de Haití',
    direction: 'Dirección de la Oficina del Registrador (DReg)',
    republique: 'REPÚBLICA DE HAITÍ',
    devise: 'Libertad · Igualdad · Fraternidad',
    portailAdmission: 'admission.ueh.edu.ht',
    versionLabel: 'Plataforma académica oficial',
  },
  groupesMenu: {
    PILOTAGE: 'Supervisión',
    SCOLARITE: 'Escolaridad y estudiantes',
    ENSEIGNEMENT: 'Enseñanza',
    EVALUATIONS: 'Evaluaciones',
    ACTES: 'Actas académicas',
    FINANCES: 'Finanzas',
    ADMINISTRATION: 'Administración',
  },
  modules: {
    dashboard: {
      titre: 'Panel principal',
      description: 'Resumen operativo, indicadores clave y tareas prioritarias del registrador.',
    },
    statistics: {
      titre: 'Estadísticas e informes',
      description: 'Informes por entidad, programa, período, curso y género.',
    },
    admissions: {
      titre: 'Concursos y admisiones',
      description: 'Gestión integral de solicitudes (máx. 3), documentos, aulas de examen, resultados y matriculación GP7.',
    },
    students: {
      titre: 'Expedientes estudiantiles',
      description: 'Directorio completo, detección de duplicados y expediente académico 360°.',
    },
    enrollment: {
      titre: 'Inscripción académica',
      description: 'Asistente guiado de matrícula, selección de programa, cursos obligatorios y optativos.',
    },
    verification: {
      titre: 'Verificación de expediente',
      description: 'Control rápido por código estudiantil, NIF o CIN antes del pago o inscripción.',
    },
    statuses: {
      titre: 'Estados y trayectorias',
      description: 'Seguimiento de expedientes abiertos, cerrados, repeticiones, bajas y promociones masivas.',
    },
    movements: {
      titre: 'Movimientos académicos',
      description: 'Traslados entre entidades, equivalencias, licencias de estudio, reingresos y bajas.',
    },
    structure: {
      titre: 'Estructura académica',
      description: 'Entidades, departamentos, programas propedéuticos, especialidades, opciones y niveles.',
    },
    courses: {
      titre: 'Cursos y unidades',
      description: 'Catálogo de cursos obligatorios y optativos, créditos, coeficientes y prerrequisitos.',
    },
    calendar: {
      titre: 'Calendario y períodos',
      description: 'Gestión de sesiones, cuatrimestres, ventanas de inscripción y publicación de resultados.',
    },
    timetable: {
      titre: 'Horarios y aulas',
      description: 'Planificación semanal de clases y asignación de aulas.',
    },
    professors: {
      titre: 'Asignación de profesores',
      description: 'Cuerpo docente, asignación a unidades académicas y seguimiento de carga.',
    },
    exams: {
      titre: 'Programación de exámenes',
      description: 'Calendario de pruebas ordinarias y de recuperación, aulas y vigilancia.',
    },
    grades: {
      titre: 'Registro e importación de notas',
      description: 'Planilla de calificación controlada, rectificación justificada e importación Excel.',
    },
    assignments: {
      titre: 'Tareas y trabajos prácticos',
      description: 'Creación de tareas por curso, entrega en línea, corrección y calificación.',
    },
    deliberations: {
      titre: 'Deliberaciones, actas y GPA',
      description: 'Cálculo automático según reglamentos internos, clasificación GPA, cuadro de honor y promoción.',
    },
    theses: {
      titre: 'Tesis y defensas',
      description: 'Tutoría, composición de jurados y actas de sustentación.',
    },
    acts_generator: {
      titre: 'Emisión de documentos',
      description: 'Generación configurable de historiales académicos, constancias, certificados y diplomas.',
    },
    acts_registry: {
      titre: 'Registro y verificación QR',
      description: 'Registro oficial de documentos emitidos y verificación de autenticidad por código QR.',
    },
    printable_sheets: {
      titre: 'Carnés, fichas y listas imprimibles',
      description: 'Carnés estudiantiles QR, fichas de inscripción con foto, recibos de pago y listas oficiales.',
    },
    payments: {
      titre: 'Pagos de matrícula',
      description: 'Validación bancaria o pago digital local (MonCash / NatCash) tras control del expediente.',
    },
    library: {
      titre: 'Biblioteca y recursos',
      description: 'Catálogo de libros, material de curso, tesis archivadas y seguimiento de préstamos.',
    },
    articles: {
      titre: 'Publicaciones y revista académica',
      description: 'Artículos científicos, notas pedagógicas, comité editorial y comentarios moderados.',
    },
    users: {
      titre: 'Usuarios y permisos',
      description: 'Gestión de cuentas y matriz de permisos por perfil y entidad.',
    },
    constants: {
      titre: 'Configuración de entidades',
      description: 'Personalización visual (logo, datos de contacto), umbrales normativos y formato del código estudiantil.',
    },
    platform_config: {
      titre: 'Configuración general (Superuser)',
      description: 'Gobernanza global de GP7 Web, marca UEH, seguridad, avisos y mantenimiento.',
    },
    audit: {
      titre: 'Registro de auditoría',
      description: 'Trazabilidad completa de validaciones, cambios de notas, informes y cuentas.',
    },
    communication: {
      titre: 'Comunicación',
      description: 'Anuncios oficiales y notificaciones dirigidas a estudiantes y docentes.',
    },
    imports_exports: {
      titre: 'Importaciones y admisión UEH',
      description: 'Sincronización con admission.ueh.edu.ht y exportaciones reglamentarias.',
    },
    settings_help: {
      titre: 'Ajustes y guía',
      description: 'Seguridad, personalización de entidades, restablecimiento y manual de usuario.',
    },
    profile: {
      titre: 'Mi perfil',
      description: 'Foto de perfil, información personal, seguridad de la cuenta y gestión de sesión.',
    },
    candidat_intro: {
      titre: 'Introducciones',
      description: 'Instrucciones, validación en dos pasos y preparación de documentos digitales de admisión.',
    },
    candidat_profil: {
      titre: 'Mi Perfil',
      description: 'Datos personales, dirección, historial escolar, documentos adjuntos y resumen.',
    },
    candidat_inscriptions: {
      titre: 'Mis Inscripciones',
      description: 'Selección de entidades (máx. 3), envío de solicitud al concurso y seguimiento.',
    },
    candidat_resultats: {
      titre: 'Mis Resultados',
      description: 'Consulta de resultados publicados del concurso de admisión UEH.',
    },
  },
  roles: {
    ADMIN: 'Superuser (Admin. del sistema)',
    REGISTRAIRE_CENTRAL: 'Registrador central (DReg)',
    DOYEN: 'Decano / Director de entidad',
    SECRETARIAT: 'Secretaría / Registro de entidad',
    PROFESSEUR: 'Profesor',
    ETUDIANT: 'Estudiante',
    CANDIDAT: 'Candidato a admisión',
    AUDITEUR: 'Auditor (solo lectura)',
  },
  rolesEditoriaux: {
    LECTEUR: 'Lector',
    AUTEUR: 'Autor',
    EDITEUR: 'Editor en jefe',
  },
  modesPaiement: {
    BANQUE_BNC: 'Comprobante BNC',
    SOGEBANK: 'Comprobante Sogebank',
    CAISSE_UEH: 'Caja UEH',
    VIREMENT: 'Transferencia bancaria',
    MONCASH: 'MonCash (Digicel)',
    NATCASH: 'NatCash (Natcom)',
  },
  statutsEtudiant: {
    EN_COURS: 'Estudios en curso',
    DOSSIER_OUVERT: 'Expediente abierto',
    REPRISE: 'En recuperación',
    ECHEC: 'Reprobado',
    DOSSIER_FERME: 'Expediente cerrado',
    ABANDON: 'Abandono',
    CONGE: 'Licencia académica',
    DIPLOME: 'Graduado',
  },
  decisions: {
    SUCCES: 'Aprobado / Admitido',
    REPRISE: 'Recuperación requerida',
    ECHEC: 'Reprobado',
    MEMOIRE_ELIGIBLE: 'Apto para fase de tesis',
    DOSSIER_FERME: 'Expediente cerrado (reglamento)',
    EN_ATTENTE: 'Pendiente de deliberación',
  },
  actes: {
    RELEVE_NOTES: 'Historial oficial de notas',
    DIPLOME: 'Diploma universitario',
    ATTESTATION_REUSSITE: 'Constancia de aprobación',
    ATTESTATION_FREQUENTATION: 'Constancia de asistencia',
    CERTIFICAT_ETUDES: 'Certificado de estudios universitarios',
  },
  actions: {
    rechercher: 'Buscar',
    exporterExcel: 'Exportar Excel',
    exporterPdf: 'Imprimir / PDF',
    enregistrer: 'Guardar',
    annuler: 'Cancelar',
    valider: 'Validar',
    modifier: 'Editar',
    reinitialiser: 'Restablecer',
    voirDossier: 'Ver expediente',
    imprimer: 'Imprimir',
  },
  reglesNotes: {
    note1:
      'Acceso bloqueado: la inscripción a programas y cursos exige cumplir los requisitos académicos y el pago previo de los aranceles.',
    note2:
      'La modificación de selección de cursos solo está permitida durante la ventana oficial del calendario académico.',
    note3: 'Verificación reglamentaria realizada por código estudiantil, NIF o CIN.',
    note4:
      'Consulta autorizada para el estudiante: la impresión oficial del historial corresponde al personal del registro.',
    note5:
      'Orden obligatorio: la verificación del expediente y de los requisitos debe preceder a cualquier validación de pago.',
    note6:
      'Alcance docente: acceso limitado estrictamente a los estudiantes inscritos en sus cursos en el período elegido.',
    note7:
      'Cualquier modificación de una nota validada exige un motivo oficial y deja registro con fecha y hora en auditoría.',
    note8:
      'Confidencialidad estudiantil: solo son accesibles sus propias calificaciones, decisiones y actas.',
    note10:
      'Plantilla configurable: el formato unificado final y los textos normativos se ajustarán según las directivas de la DReg.',
  },
};

export const DICTIONARIES: Record<AppLanguage, LocaleDictionary> = {
  FR,
  EN,
  HT,
  ES,
};

export function getDictionary(language: AppLanguage): LocaleDictionary {
  return DICTIONARIES[language] || FR;
}
