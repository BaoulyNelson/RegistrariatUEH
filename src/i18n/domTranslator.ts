// Traducteur DOM non-destructif (WeakMap + MutationObserver) pour tous les modules secondaires GP7 Web
import { AppLanguage } from '../types/academic';

type TargetLang = Exclude<AppLanguage, 'FR'>;
type TranslationTriple = [en: string, ht: string, es: string];

// Dictionnaire normalisé (apostrophe droite ' et espaces simples) : [EN, HT, ES]
const PHRASES: Record<string, TranslationTriple> = {
  // Actions & boutons généraux
  'Fermer': ['Close', 'Fèmen', 'Cerrar'],
  'Annuler': ['Cancel', 'Anile', 'Cancelar'],
  'Enregistrer': ['Save', 'Anrejistre', 'Guardar'],
  'Enregistrer les modifications': ['Save changes', 'Anrejistre modifikasyon yo', 'Guardar cambios'],
  'Enregistrer mes informations': ['Save my information', 'Anrejistre enfòmasyon mwen yo', 'Guardar mi información'],
  'Enregistrer en brouillon': ['Save as draft', 'Anrejistre kòm bouyon', 'Guardar como borrador'],
  'Valider': ['Validate', 'Valide', 'Validar'],
  'Validé': ['Validated', 'Valide', 'Validado'],
  'Valide': ['Valid', 'Valid', 'Válido'],
  'Validés': ['Validated', 'Valide', 'Validados'],
  'Validations': ['Validations', 'Validasyon', 'Validaciones'],
  'Rejeter': ['Reject', 'Rejte', 'Rechazar'],
  'Rejeté': ['Rejected', 'Rejte', 'Rechazado'],
  'Rejetés': ['Rejected', 'Rejte', 'Rechazados'],
  'Rejets': ['Rejections', 'Rejè', 'Rechazos'],
  'Supprimer': ['Delete', 'Siprime', 'Eliminar'],
  'Supprimer définitivement': ['Delete permanently', 'Siprime pou tout tan', 'Eliminar permanentemente'],
  'Suppressions': ['Deletions', 'Sipresyon', 'Eliminaciones'],
  'Retirer': ['Remove', 'Retire', 'Quitar'],
  'Ajouter': ['Add', 'Ajoute', 'Agregar'],
  'Créer': ['Create', 'Kreye', 'Crear'],
  'Modifier': ['Edit', 'Modifye', 'Editar'],
  'Détails': ['Details', 'Detay', 'Detalles'],
  'Aperçu': ['Preview', 'Apèsi', 'Vista previa'],
  'Imprimer': ['Print', 'Enprime', 'Imprimir'],
  'Imprimer / PDF A4': ['Print / A4 PDF', 'Enprime / PDF A4', 'Imprimir / PDF A4'],
  'Aperçu officiel A4': ['Official A4 preview', 'Apèsi ofisyèl A4', 'Vista previa oficial A4'],
  'Exporter CSV': ['Export CSV', 'Ekspòte CSV', 'Exportar CSV'],
  'Télécharger': ['Download', 'Telechaje', 'Descargar'],
  'Téléverser': ['Upload', 'Telechaje', 'Subir'],
  'Rechercher': ['Search', 'Chèche', 'Buscar'],
  'Filtrer': ['Filter', 'Filtre', 'Filtrar'],
  'Réinitialiser': ['Reset', 'Reyinisyalize', 'Restablecer'],
  'Confirmer': ['Confirm', 'Konfime', 'Confirmar'],
  "Confirmer l'action": ['Confirm action', 'Konfime aksyon an', 'Confirmar acción'],
  'Confirmer la promotion': ['Confirm promotion', 'Konfime pwomosyon an', 'Confirmar promoción'],
  'Actualiser': ['Refresh', 'Aktyalize', 'Actualizar'],
  'Publier': ['Publish', 'Pibliye', 'Publicar'],
  'Publier immédiatement': ['Publish immediately', 'Pibliye touswit', 'Publicar inmediatamente'],
  'Publier officiellement': ['Publish officially', 'Pibliye ofisyèlman', 'Publicar oficialmente'],
  'Publié': ['Published', 'Pibliye', 'Publicado'],
  'Verrouiller': ['Lock', 'Kadnase', 'Bloquear'],
  "Verrouiller l'écran maintenant": ['Lock screen now', 'Kadnase ekran an kounye a', 'Bloquear pantalla ahora'],
  'Fermer la session': ['Sign out', 'Fèmen sesyon an', 'Cerrar sesión'],
  'Fermer la session / Se déconnecter': ['Sign out / Disconnect', 'Fèmen sesyon / Dekonekte', 'Cerrar sesión / Desconectar'],
  'Fermer la session GP7 Web ?': ['Sign out of GP7 Web?', 'Fèmen sesyon GP7 Web la ?', '¿Cerrar la sesión de GP7 Web?'],
  'Fermer la fenêtre de confirmation': ['Close confirmation dialog', 'Fèmen fenèt konfimasyon an', 'Cerrar ventana de confirmación'],
  'Fermer la notification': ['Close notification', 'Fèmen notifikasyon an', 'Cerrar notificación'],
  "Fermer l'aperçu d'impression": ['Close print preview', 'Fèmen apèsi enpresyon an', 'Cerrar vista previa de impresión'],
  'Gérer': ['Manage', 'Jere', 'Gestionar'],
  'Scanner': ['Scan', 'Skane', 'Escanear'],
  'Scan': ['Scan', 'Skàn', 'Escaneo'],
  'Envoyer': ['Send', 'Voye', 'Enviar'],
  'Copier le lien': ['Copy link', 'Kopye lyen an', 'Copiar enlace'],
  "Copier le lien d'activation": ['Copy activation link', 'Kopye lyen aktivasyon an', 'Copiar enlace de activación'],
  'Lien copié': ['Link copied', 'Lyen kopye', 'Enlace copiado'],
  'Restaurer par défaut': ['Restore default', 'Retabli pa defo', 'Restaurar predeterminado'],
  'Mettre à jour la sécurité': ['Update security', 'Mete sekirite a ajou', 'Actualizar seguridad'],
  'Se connecter': ['Sign in', 'Konekte', 'Iniciar sesión'],

  // Statuts académiques & administratifs
  'En cours': ['In progress', 'An kou', 'En curso'],
  'Dossier ouvert': ['Open record', 'Dosye louvri', 'Expediente abierto'],
  'Reprise': ['Retake', 'Repriz', 'Recuperación'],
  'Échec': ['Fail', 'Echèk', 'Reprobado'],
  'Dossier fermé': ['Closed record', 'Dosye fèmen', 'Expediente cerrado'],
  'Abandon': ['Withdrawn', 'Abandon', 'Abandono'],
  'Congé': ['Academic leave', 'Konje', 'Licencia'],
  'Diplômé': ['Graduated', 'Diplome', 'Graduado'],
  'Diplômés': ['Graduates', 'Diplome yo', 'Graduados'],
  'Succès': ['Passed', 'Reyisi', 'Aprobado'],
  'Admis à soutenir': ['Eligible for thesis defense', 'Admi pou soutnans', 'Apto para tesis'],
  'En attente': ['Pending', 'An atant', 'Pendiente'],
  'En attente de validation': ['Pending validation', 'An atant validasyon', 'Pendiente de validación'],
  'Frais acquittés': ['Fees paid', 'Frè peye', 'Tasas pagadas'],
  'Acquittés': ['Paid', 'Peye', 'Pagados'],
  'Non acquittés': ['Unpaid', 'Pa peye', 'No pagados'],
  'Brouillon': ['Draft', 'Bouyon', 'Borrador'],
  'Brouillons en révision': ['Drafts under review', 'Bouyon an revizyon', 'Borradores en revisión'],
  'Révoqué': ['Revoked', 'Revoke', 'Revocado'],
  'Révoquée': ['Revoked', 'Revoke', 'Revocada'],
  'Révoquées': ['Revoked', 'Revoke', 'Revocadas'],
  'Activée': ['Activated', 'Aktive', 'Activada'],
  'Activées': ['Activated', 'Aktive', 'Activadas'],
  'Expirée': ['Expired', 'Ekspire', 'Expirada'],
  'Expirées': ['Expired', 'Ekspire', 'Expiradas'],
  'Ouvert': ['Open', 'Louvri', 'Abierto'],
  'Ouverts': ['Open', 'Louvri', 'Abiertos'],
  'Ouverte': ['Open', 'Louvri', 'Abierta'],
  'Fermée': ['Closed', 'Fèmen', 'Cerrada'],
  'Clôturé': ['Closed', 'Klòtire', 'Cerrado'],
  'Clôturés': ['Closed', 'Klòtire', 'Cerrados'],
  'Attribué': ['Assigned', 'Atribye', 'Asignado'],
  'Remis': ['Submitted', 'Remèt', 'Entregado'],
  'Remis (en attente)': ['Submitted (pending)', 'Remèt (an atant)', 'Entregado (pendiente)'],
  'Remis en retard': ['Submitted late', 'Remèt an reta', 'Entregado con retraso'],
  'Non remis': ['Not submitted', 'Pa remèt', 'No entregado'],
  'Noté (brouillon)': ['Graded (draft)', 'Note (bouyon)', 'Calificado (borrador)'],
  'Note rendue': ['Grade released', 'Nòt remèt', 'Nota publicada'],
  'Notes rendues': ['Grades released', 'Nòt remèt', 'Notas publicadas'],
  'Notes publiées aux étudiants': ['Grades published to students', 'Nòt pibliye bay etidyan yo', 'Notas publicadas a estudiantes'],
  'Emprunté': ['Borrowed', 'Prete', 'Prestado'],
  'Restitué': ['Returned', 'Retounen', 'Devuelto'],
  'En retard': ['Overdue', 'An reta', 'Atrasado'],
  'Retours en retard': ['Overdue returns', 'Retou an reta', 'Devoluciones atrasadas'],
  'Prêt': ['Ready', 'Prè', 'Listo'],
  'Prêts pour immatriculation GP7': ['Ready for GP7 enrollment', 'Prè pou imatrikilasyon GP7', 'Listos para matrícula GP7'],
  'Admissions prêtes à immatriculer': ['Admissions ready to enroll', 'Admisyon prè pou imatrikile', 'Admisiones listas para matricular'],
  'Effectuée': ['Completed', 'Fèt', 'Realizada'],
  'Remplies': ['Met', 'Ranpli', 'Cumplidas'],
  'Non remplies': ['Not met', 'Pa ranpli', 'No cumplidas'],
  'Conditions réussies': ['Conditions met', 'Kondisyon reyisi', 'Condiciones cumplidas'],
  'Conditions échouées': ['Conditions failed', 'Kondisyon echwe', 'Condiciones fallidas'],

  // En-têtes de tableaux & libellés communs
  '# Dossier': ['# File', '# Dosye', '# Expediente'],
  'Code': ['Code', 'Kòd', 'Código'],
  'Code :': ['Code:', 'Kòd :', 'Código:'],
  'Code étudiant': ['Student ID', 'Kòd etidyan', 'Código de estudiante'],
  'Code étudiant :': ['Student ID:', 'Kòd etidyan :', 'Código de estudiante:'],
  'Code cours': ['Course code', 'Kòd kou', 'Código del curso'],
  'Code UE': ['Course unit code', 'Kòd UE', 'Código UE'],
  'Code programme': ['Program code', 'Kòd pwogram', 'Código de programa'],
  'Code & Intitulé': ['Code & Title', 'Kòd ak Tit', 'Código y Título'],
  'Code & Étudiant': ['ID & Student', 'Kòd ak Etidyan', 'Código y Estudiante'],
  'Nom': ['Last name', 'Siyati', 'Apellido'],
  'Prénom': ['First name', 'Non', 'Nombre'],
  'Nom & Prénom': ['Full name', 'Non ak Siyati', 'Nombre y Apellido'],
  'Nom complet': ['Full name', 'Non konplè', 'Nombre completo'],
  'Nom complet :': ['Full name:', 'Non konplè :', 'Nombre completo:'],
  'Nom & Courriel': ['Name & Email', 'Non ak Imèl', 'Nombre y Correo'],
  'Courriel': ['Email', 'Imèl', 'Correo electrónico'],
  'Courriel UEH': ['UEH Email', 'Imèl UEH', 'Correo UEH'],
  'Courriel institutionnel': ['Institutional email', 'Imèl enstitisyonèl', 'Correo institucional'],
  'Téléphone': ['Phone', 'Telefòn', 'Teléfono'],
  'Téléphone :': ['Phone:', 'Telefòn :', 'Teléfono:'],
  'Téléphone & Adresse': ['Phone & Address', 'Telefòn ak Adrès', 'Teléfono y Dirección'],
  'Sexe': ['Gender', 'Sèks', 'Sexo'],
  'Féminin': ['Female', 'Feminen', 'Femenino'],
  'Féminin (F)': ['Female (F)', 'Feminen (F)', 'Femenino (F)'],
  'Masculin': ['Male', 'Maskilen', 'Masculino'],
  'Masculin (M)': ['Male (M)', 'Maskilen (M)', 'Masculino (M)'],
  'Autre': ['Other', 'Lòt', 'Otro'],
  'Entité': ['Entity', 'Antite', 'Entidad'],
  'Entité & Option': ['Entity & Option', 'Antite ak Opsyon', 'Entidad y Opción'],
  'Entité / Prog.': ['Entity / Prog.', 'Antite / Pwog.', 'Entidad / Prog.'],
  'Entité / Programme :': ['Entity / Program:', 'Antite / Pwogram :', 'Entidad / Programa:'],
  "Entité d'affectation": ['Assigned entity', 'Antite afektasyon', 'Entidad asignada'],
  "Entité d'accueil souhaitée": ['Target host entity', 'Antite akèy ou vle', 'Entidad de destino'],
  'Entité · Cours': ['Entity · Course', 'Antite · Kou', 'Entidad · Curso'],
  'Programme': ['Program', 'Pwogram', 'Programa'],
  'Programme :': ['Program:', 'Pwogram :', 'Programa:'],
  "Programme d'études": ['Study program', 'Pwogram etid', 'Programa de estudios'],
  'Intitulé complet': ['Full title', 'Tit konplè', 'Título completo'],
  'Intitulé officiel': ['Official title', 'Tit ofisyèl', 'Título oficial'],
  'Intitulé du cours': ['Course title', 'Tit kou a', 'Título del curso'],
  'Intitulé du programme': ['Program title', 'Tit pwogram nan', 'Título del programa'],
  'Intitulé officiel du programme': ['Official program title', 'Tit ofisyèl pwogram nan', 'Título oficial del programa'],
  'Option / Filière': ['Option / Track', 'Opsyon / Filyè', 'Opción / Carrera'],
  'Spécialité': ['Specialty', 'Espesyalite', 'Especialidad'],
  'Spécialités :': ['Specialties:', 'Espesyalite :', 'Especialidades:'],
  'Spécialité 1re année': ['Year 1 Specialty', 'Espesyalite 1e ane', 'Especialidad 1.er año'],
  'Spécialité 2e année': ['Year 2 Specialty', 'Espesyalite 2e ane', 'Especialidad 2.º año'],
  'Niveau': ['Level', 'Nivo', 'Nivel'],
  'Niveau :': ['Level:', 'Nivo :', 'Nivel:'],
  'Niveau & Promotion': ['Level & Cohort', 'Nivo ak Pwomosyon', 'Nivel y Promoción'],
  'Cycle': ['Cycle', 'Sik', 'Ciclo'],
  'Année académique': ['Academic year', 'Ane akademik', 'Año académico'],
  'Période': ['Period', 'Peryòd', 'Período'],
  'Session': ['Session', 'Sesyon', 'Sesión'],
  'Sessions ordinaires & reprises': ['Regular & retake sessions', 'Sesyon òdinè ak repriz', 'Sesiones ordinarias y de recuperación'],
  'Ordinaire': ['Regular', 'Òdinè', 'Ordinaria'],
  'Statut': ['Status', 'Estati', 'Estado'],
  'Statut du dossier': ['File status', 'Estati dosye a', 'Estado del expediente'],
  'Statut paiement': ['Payment status', 'Estati pèman', 'Estado de pago'],
  'État': ['State', 'Eta', 'Estado'],
  'Actions': ['Actions', 'Aksyon', 'Acciones'],
  'Action': ['Action', 'Aksyon', 'Acción'],
  'Acteur': ['Actor', 'Aktè', 'Actor'],
  'Cible': ['Target', 'Sib', 'Objetivo'],
  'Criticité': ['Severity', 'Kritikite', 'Criticidad'],
  'Action critique': ['Critical action', 'Aksyon kritik', 'Acción crítica'],
  'Action sensible': ['Sensitive action', 'Aksyon sansib', 'Acción sensible'],
  'Horodatage': ['Timestamp', 'Lè ak dat', 'Marca de tiempo'],
  'Date': ['Date', 'Dat', 'Fecha'],
  'Date & Horaire': ['Date & Time', 'Dat ak Lè', 'Fecha y Horario'],
  'Date & Jury': ['Date & Jury', 'Dat ak Jiri', 'Fecha y Jurado'],
  'Jour': ['Day', 'Jou', 'Día'],
  'Jour & Horaire': ['Day & Schedule', 'Jou ak Orè', 'Día y Horario'],
  'Début': ['Start', 'Kòmansman', 'Inicio'],
  'Fin': ['End', 'Fen', 'Fin'],
  'Expiration': ['Expiration', 'Ekspirasyon', 'Vencimiento'],
  'Dernier accès': ['Last access', 'Dènye aksè', 'Último acceso'],
  'Durée (années)': ['Duration (years)', 'Dire (ane)', 'Duración (años)'],
  'Durée / Crédits': ['Duration / Credits', 'Dire / Kredi', 'Duración / Créditos'],
  'Durée réglementaire 14 jours': ['Standard 14-day period', 'Dire reglemantè 14 jou', 'Plazo reglamentario de 14 días'],
  'Crédits': ['Credits', 'Kredi', 'Créditos'],
  'Crédits / Coef.': ['Credits / Coef.', 'Kredi / Koef.', 'Créditos / Coef.'],
  'Crédits validés': ['Earned credits', 'Kredi valide', 'Créditos aprobados'],
  'Coef.': ['Coef.', 'Koef.', 'Coef.'],
  'Coefficient': ['Coefficient', 'Koefisyan', 'Coeficiente'],
  'Barème': ['Scale', 'Barèm', 'Escala'],
  'Intra': ['Midterm', 'Entra', 'Parcial'],
  'Intra (40 %)': ['Midterm (40%)', 'Entra (40 %)', 'Parcial (40 %)'],
  'Final': ['Final', 'Final', 'Final'],
  'Final (60 %)': ['Final (60%)', 'Final (60 %)', 'Final (60 %)'],
  'Note Intra (/100)': ['Midterm (/100)', 'Nòt Entra (/100)', 'Nota Parcial (/100)'],
  'Note Finale (/100)': ['Final (/100)', 'Nòt Final (/100)', 'Nota Final (/100)'],
  'Note': ['Grade', 'Nòt', 'Nota'],
  'Note & Mention': ['Grade & Honors', 'Nòt ak Mansyon', 'Nota y Mención'],
  'Note attribuée :': ['Assigned grade:', 'Nòt atribye :', 'Nota asignada:'],
  'Note de soutenance (/100)': ['Defense grade (/100)', 'Nòt soutnans (/100)', 'Nota de defensa (/100)'],
  'Note pédagogique': ['Pedagogical note', 'Nòt pedagojik', 'Nota pedagógica'],
  'Moyenne': ['Average', 'Mwayèn', 'Promedio'],
  'Moyenne /100': ['Average /100', 'Mwayèn /100', 'Promedio /100'],
  'Moyenne pondérée calculée': ['Calculated weighted average', 'Mwayèn pondere kalkile', 'Promedio ponderado calculado'],
  'Moyenne période précédente': ['Previous term average', 'Mwayèn peryòd anvan an', 'Promedio del período anterior'],
  'Total pondéré': ['Weighted total', 'Total pondere', 'Total ponderado'],
  'GPA': ['GPA', 'GPA', 'GPA'],
  'GPA /4.00': ['GPA /4.00', 'GPA /4.00', 'GPA /4.00'],
  'Mention': ['Honors', 'Mansyon', 'Mención'],
  'Mention décernée :': ['Awarded distinction:', 'Mansyon akòde :', 'Mención otorgada:'],
  'Rang': ['Rank', 'Ran', 'Rango'],
  'Décision': ['Decision', 'Desizyon', 'Decisión'],
  'Décision cours': ['Course decision', 'Desizyon kou', 'Decisión del curso'],
  'Résultat': ['Result', 'Rezilta', 'Resultado'],
  'Réussites': ['Passes', 'Reyisit', 'Aprobados'],
  'Montant': ['Amount', 'Montan', 'Monto'],
  'Montant réglementaire :': ['Official amount:', 'Montan reglemantè :', 'Monto reglamentario:'],
  'Frais': ['Fees', 'Frè', 'Tarifas'],
  'Frais de scolarité': ['Tuition fees', 'Frè eskolè', 'Matrícula y aranceles'],
  'Frais de scolarité :': ['Tuition fees:', 'Frè eskolè :', 'Aranceles:'],
  'Bordereau & Mode': ['Slip & Method', 'Bòdwo ak Mòd', 'Comprobante y Método'],
  'Paiement (SEQ / TILL)': ['Payment (SEQ / TILL)', 'Pèman (SEQ / TILL)', 'Pago (SEQ / TILL)'],
  'Référence bancaire (SEQ / TILL)': ['Bank reference (SEQ / TILL)', 'Referans labank (SEQ / TILL)', 'Referencia bancaria (SEQ / TILL)'],
  'Vacation & Salle': ['Shift & Room', 'Orè ak Sal', 'Turno y Aula'],
  "Vacation & Salle d'examen": ['Exam shift & room', 'Orè ak Sal egzamen', 'Turno y Aula de examen'],
  'Matin (AM)': ['Morning (AM)', 'Maten (AM)', 'Mañana (AM)'],
  'Après-midi (PM)': ['Afternoon (PM)', 'Apremidi (PM)', 'Tarde (PM)'],
  'Salle': ['Room', 'Sal', 'Aula'],
  'Salle & Capacité': ['Room & Capacity', 'Sal ak Kapasite', 'Aula y Capacidad'],
  'Salle affectée :': ['Assigned room:', 'Sal afekte :', 'Aula asignada:'],
  'Surveillant': ['Proctor', 'Siveyan', 'Supervisor'],
  'Titulaire': ['Lead instructor', 'Titilè', 'Titular'],
  'Professeur titulaire': ['Lead professor', 'Pwofesè titilè', 'Profesor titular'],
  'Professeur affecté': ['Assigned professor', 'Pwofesè afekte', 'Profesor asignado'],
  'Corps professoral': ['Faculty staff', 'Kò pwofesoral', 'Cuerpo docente'],
  'Cours': ['Courses', 'Kou', 'Cursos'],
  'Cours affectés': ['Assigned courses', 'Kou afekte yo', 'Cursos asignados'],
  'Cours choisi': ['Selected course', 'Kou chwazi', 'Curso elegido'],
  'Cours obligatoires': ['Mandatory courses', 'Kou obligatwa', 'Cursos obligatorios'],
  'Cours optionnels': ['Elective courses', 'Kou opsyonèl', 'Cursos optativos'],
  'Obligatoire': ['Mandatory', 'Obligatwa', 'Obligatorio'],
  'Optionnel': ['Optional', 'Opsyonèl', 'Opcional'],
  'Unité d’enseignement': ['Course unit', 'Inite ansèyman', 'Unidad académica'],
  'Devoir': ['Assignment', 'Devwa', 'Tarea'],
  'Devoirs ouverts': ['Open assignments', 'Devwa louvri', 'Tareas abiertas'],
  'Travaux et devoirs': ['Coursework & assignments', 'Travay ak devwa', 'Trabajos y tareas'],
  'Travaux pratiques (TP)': ['Lab work', 'Travay pratik (TP)', 'Trabajos prácticos (TP)'],
  'Copies et correction': ['Submissions & grading', 'Kopi ak koreksyon', 'Entregas y calificación'],
  'Soumissions': ['Submissions', 'Soumisyon', 'Entregas'],
  'Ressource': ['Resource', 'Resous', 'Recurso'],
  'Support de cours': ['Course material', 'Sipò kou', 'Material del curso'],
  'Supports de cours': ['Course materials', 'Sipò kou yo', 'Materiales del curso'],
  'Ouvrage imprimé': ['Printed book', 'Liv enprime', 'Libro impreso'],
  'Ouvrages imprimés': ['Printed books', 'Liv enprime yo', 'Libros impresos'],
  'Ouvrages, supports et mémoires': ['Books, materials & theses', 'Liv, sipò ak memwa', 'Libros, materiales y tesis'],
  'Emprunteur': ['Borrower', 'Moun ki prete l', 'Prestatario'],
  "Date d'emprunt": ['Borrow date', 'Dat prè a', 'Fecha de préstamo'],
  'Retour prévu': ['Due date', 'Dat retou', 'Devolución prevista'],
  'Exemplaires disponibles': ['Available copies', 'Egzanplè disponib', 'Ejemplares disponibles'],
  'Titres au catalogue': ['Catalog titles', 'Tit nan katalòg la', 'Títulos en catálogo'],
  'Prêts en rayon immédiats': ['Immediate shelf loans', 'Prè dirèk sou etajè', 'Préstamos inmediatos'],
  'Relances de restitution': ['Return reminders', 'Rapèl retou', 'Recordatorios de devolución'],
  'Mes notes de devoirs': ['My assignment grades', 'Nòt devwa mwen', 'Mis notas de tareas'],
  'À faire et devoirs': ['To do & assignments', 'Pou fè ak devwa', 'Por hacer y tareas'],
  'À remettre': ['Due', 'Pou remèt', 'Por entregar'],

  // Admissions, Étudiants, DReg & Actes
  'DReg Centrale': ['Central DReg', 'DReg Santral', 'DReg Central'],
  "DReg Centrale (Toute l'UEH)": ['Central DReg (All UEH)', 'DReg Santral (Tout UEH)', 'DReg Central (Toda la UEH)'],
  'Vue DReg centrale': ['Central DReg view', 'Vi DReg santral', 'Vista DReg central'],
  'Candidat(e)': ['Candidate', 'Kandida', 'Candidato(a)'],
  'Candidat :': ['Candidate:', 'Kandida :', 'Candidato(a):'],
  'Candidat & Complétude': ['Candidate & Completeness', 'Kandida ak Konplesyon', 'Candidato y Completitud'],
  'Candidats admis (≥ 65 %)': ['Admitted candidates (≥ 65%)', 'Kandida admi (≥ 65 %)', 'Candidatos admitidos (≥ 65 %)'],
  'Postulant(e)': ['Applicant', 'Postilan', 'Postulante'],
  'Impétrant(e)': ['Graduating candidate', 'Enpetran', 'Graduando(a)'],
  'Étudiant': ['Student', 'Etidyan', 'Estudiante'],
  'Étudiant(e) :': ['Student:', 'Etidyan :', 'Estudiante:'],
  'Étudiants dans vos cours': ['Students in your courses', 'Etidyan nan kou ou yo', 'Estudiantes en sus cursos'],
  'Étudiants uniquement': ['Students only', 'Etidyan sèlman', 'Solo estudiantes'],
  'Effectif étudiant suivi': ['Tracked student headcount', 'Efektif etidyan swivi', 'Matrícula seguida'],
  'Immatriculations': ['Enrollments', 'Imatrikilasyon', 'Matrículas'],
  'Réf. Admission': ['Admission Ref.', 'Ref. Admisyon', 'Ref. Admisión'],
  'Affectations salle': ['Room assignments', 'Afektasyon sal', 'Asignaciones de aula'],
  'Saisies résultats': ['Result entries', 'Sezi rezilta', 'Registro de resultados'],
  'Modif. résultats': ['Result edits', 'Modif. rezilta', 'Edición de resultados'],
  'Modifications dossier': ['Record modifications', 'Modifikasyon dosye', 'Modificaciones de expediente'],
  'Vérification dossier (Note 3)': ['File verification (Note 3)', 'Verifikasyon dosye (Nòt 3)', 'Verificación de expediente (Nota 3)'],
  'Vérif. Note 3': ['Check Note 3', 'Verif. Nòt 3', 'Verif. Nota 3'],
  'Contrôle': ['Check', 'Kontwòl', 'Control'],
  'Contrôle reçu SEQ/TILL & pièces': ['SEQ/TILL receipt & document check', 'Kontwòl resi SEQ/TILL ak pyès', 'Control de recibo SEQ/TILL y documentos'],
  'Consulter le dossier complet et pièces': ['Inspect full file & documents', 'Konsilte dosye konplè ak pyès yo', 'Consultar expediente completo y documentos'],
  'Modifier le dossier candidat': ['Edit candidate file', 'Modifye dosye kandida a', 'Editar expediente del candidato'],
  'Supprimer ce dossier de candidature': ['Delete this application file', 'Siprime dosye kandidati sa a', 'Eliminar este expediente'],
  'Reçu officiel d’inscription au concours': ['Official entrance exam registration receipt', 'Resi ofisyèl enskripsyon nan konkou', 'Recibo oficial de inscripción'],
  'Dossiers validés concours': ['Exam-validated applications', 'Dosye valide pou konkou', 'Expedientes validados'],
  'Dossiers en reprise / échec': ['Retake / failed records', 'Dosye an repriz / echèk', 'Expedientes en recuperación / reprobados'],
  'Échecs & Dossiers fermés': ['Failures & Closed records', 'Echèk ak Dosye fèmen', 'Reprobados y Expedientes cerrados'],
  'Éligibles à l’affectation en salle': ['Eligible for room assignment', 'Elijib pou afektasyon nan sal', 'Elegibles para asignación de aula'],
  'Type': ['Type', 'Tip', 'Tipo'],
  "Type d'acte": ['Document type', 'Tip ak', 'Tipo de acta'],
  'Nature': ['Nature', 'Nati', 'Naturaleza'],
  'Nature du mouvement': ['Movement type', 'Nati mouvman an', 'Tipo de movimiento'],
  'Nouvelle demande de mouvement académique': ['New academic movement request', 'Nouvo demann mouvman akademik', 'Nueva solicitud de movimiento académico'],
  'Transfert / Équivalence UEH': ['UEH Transfer / Equivalence', 'Transfè / Ekivalans UEH', 'Transferencia / Equivalencia UEH'],
  'Régularisation d’archive': ['Archive regularization', 'Regilarizasyon achiv', 'Regularización de archivo'],
  'Actes académiques émis': ['Academic records issued', 'Ak akademik ki pibliye', 'Actas académicas emitidas'],
  'Relevés, attestations, diplômes QR': ['Transcripts, certificates, QR diplomas', 'Relve, atestasyon, diplòm QR', 'Certificados, constancias, diplomas QR'],
  'Carte étudiante QR': ['QR Student ID card', 'Kat etidyan QR', 'Carné estudiantil QR'],
  "Fiche d'inscription (photo)": ['Registration sheet (photo)', 'Fich enskripsyon (foto)', 'Ficha de inscripción (foto)'],
  'Fiche de paiement': ['Payment slip', 'Fich pèman', 'Comprobante de pago'],
  'Fiche de paiement de scolarité': ['Tuition payment slip', 'Fich pèman eskolè', 'Comprobante de pago de aranceles'],
  'Consultables dans le registre QR': ['Verifiable in QR registry', 'Konsiltab nan rejis QR', 'Consultables en el registro QR'],
  'Palmarès officiel & Tableau d’honneur (A4)': ['Official honor roll & honors list (A4)', 'Palmarès ofisyèl ak Tablo onè (A4)', 'Cuadro de honor oficial (A4)'],
  'Procès-verbal': ['Minutes / Report', 'Pwosè-vèbal', 'Acta'],
  'N° PV': ['Minutes No.', 'N° PV', 'N.º Acta'],
  'N° Série': ['Serial No.', 'N° Seri', 'N.º Serie'],
  'Sujet du mémoire': ['Thesis topic', 'Sijè memwa a', 'Tema de tesis'],
  'Mémoire / Thèse': ['Thesis / Dissertation', 'Memwa / Tèz', 'Tesis / Disertación'],
  'Mémoires & Thèses': ['Theses & Dissertations', 'Memwa ak Tèz', 'Tesis y Disertaciones'],
  'Phase de Mémoire': ['Thesis phase', 'Faz Memwa', 'Fase de Tesis'],
  'Attestations & Mémoires': ['Certificates & Theses', 'Atestasyon ak Memwa', 'Constancias y Tesis'],
  'Président du jury :': ['Jury chair:', 'Prezidan jiri a :', 'Presidente del jurado:'],
  'Lecteur critique :': ['External reviewer:', 'Lektè kritik :', 'Lector crítico:'],
  'Enregistrer un procès-verbal de soutenance': ['Record a thesis defense report', 'Anrejistre yon pwosè-vèbal soutnans', 'Registrar acta de defensa de tesis'],

  // Administration, Utilisateurs, Configuration & Paramètres
  'Fonction': ['Role / Title', 'Fonksyon', 'Cargo'],
  'Fonction & Poste': ['Title & Position', 'Fonksyon ak Pòs', 'Cargo y Puesto'],
  'Rôle attribué': ['Assigned role', 'Wòl atribye', 'Rol asignado'],
  'Rôle éditorial': ['Editorial role', 'Wòl editoryal', 'Rol editorial'],
  '2FA / 1re conn.': ['2FA / 1st login', '2FA / 1e koneksyon', '2FA / 1.er acceso'],
  'Changement MDP à la 1re connexion': ['Password change on 1st login', 'Chanjman modpas nan 1e koneksyon', 'Cambio de clave en 1.er acceso'],
  'Inviter des utilisateurs par courriel': ['Invite users by email', 'Envite itilizatè pa imèl', 'Invitar usuarios por correo'],
  'Créer un compte utilisateur GP7 Web': ['Create GP7 Web user account', 'Kreye yon kont itilizatè GP7 Web', 'Crear cuenta de usuario GP7 Web'],
  'Créer une nouvelle entité académique UEH': ['Create a new UEH academic entity', 'Kreye yon nouvo antite akademik UEH', 'Crear una nueva entidad académica UEH'],
  "Créer et activer l'entité": ['Create & activate entity', 'Kreye epi aktive antite a', 'Crear y activar entidad'],
  'Créer un programme académique': ['Create an academic program', 'Kreye yon pwogram akademik', 'Crear un programa académico'],
  'Programmer un examen': ['Schedule an exam', 'Pwograme yon egzamen', 'Programar un examen'],
  'Examens programmés': ['Scheduled exams', 'Egzamen pwograme', 'Exámenes programados'],
  'Planifier une séance hebdomadaire': ['Schedule a weekly session', 'Planifye yon seyans chak semèn', 'Programar sesión semanal'],
  'Nouvelle entité': ['New entity', 'Nouvo antite', 'Nueva entidad'],
  'Nouveau statut': ['New status', 'Nouvo estati', 'Nuevo estado'],
  "Nouvelle unité d'enseignement": ['New course unit', 'Nouvo inite ansèyman', 'Nueva unidad académica'],
  'Diffuser une annonce officielle': ['Broadcast an official announcement', 'Difuze yon anons ofisyèl', 'Difundir anuncio oficial'],
  'Diffusion': ['Audience', 'Difizyon', 'Difusión'],
  'Destinataire': ['Recipient', 'Destinatè', 'Destinatario'],
  'Toute la communauté': ['All community', 'Tout kominote a', 'Toda la comunidad'],
  'Notifications': ['Notifications', 'Notifikasyon', 'Notificaciones'],
  'Journalisé': ['Logged', 'Anrejistre nan jounal', 'Registrado'],
  'Avant → Après': ['Before → After', 'Anvan → Apre', 'Antes → Después'],
  'Motif / Détail': ['Reason / Detail', 'Rezon / Detay', 'Motivo / Detalle'],
  'Motif détaillé': ['Detailed reason', 'Rezon detaye', 'Motivo detallado'],
  'Motif de rejet :': ['Rejection reason:', 'Rezon rejè :', 'Motivo de rechazo:'],
  'Identité & Marque UEH': ['UEH Identity & Brand', 'Idantite ak Mak UEH', 'Identidad y Marca UEH'],
  'Identité & Logo': ['Identity & Logo', 'Idantite ak Logo', 'Identidad y Logo'],
  'Coordonnées & Direction': ['Contact & Leadership', 'Kowòdone ak Direksyon', 'Contacto y Dirección'],
  'Gouvernance académique': ['Academic governance', 'Gouvènans akademik', 'Gobernanza académica'],
  'Maintenance & Bannière': ['Maintenance & Banner', 'Antretyen ak Banyè', 'Mantenimiento y Banner'],
  'Personnalisation des entités': ['Entity customization', 'Pèsonalizasyon antite yo', 'Personalización de entidades'],
  'Seuils & Règles académiques': ['Thresholds & Academic Rules', 'Sèy ak Règ akademik', 'Umbrales y Reglas académicas'],
  'Sécurité & Session': ['Security & Session', 'Sekirite ak Sesyon', 'Seguridad y Sesión'],
  'Sécurité & session': ['Security & session', 'Sekirite ak sesyon', 'Seguridad y sesión'],
  'Suppression du compte': ['Account deletion', 'Sipresyon kont lan', 'Eliminación de cuenta'],
  'Supprimer mon compte': ['Delete my account', 'Siprime kont mwen', 'Eliminar mi cuenta'],
  'Supprimer définitivement votre compte ?': ['Permanently delete your account?', 'Siprime kont ou pou tout tan ?', '¿Eliminar su cuenta permanentemente?'],
  'Changer la photo de profil': ['Change profile photo', 'Chanje foto pwofil la', 'Cambiar foto de perfil'],
  'Supprimer la photo': ['Remove photo', 'Siprime foto a', 'Eliminar foto'],
  'Supprimer votre photo de profil ?': ['Delete your profile photo?', 'Siprime foto pwofil ou a ?', '¿Eliminar su foto de perfil?'],
  'Retirer le logo': ['Remove logo', 'Retire logo a', 'Quitar logo'],
  'Supprimer le logo': ['Delete logo', 'Siprime logo a', 'Eliminar logo'],
  'Couleur personnalisée': ['Custom color', 'Koulè pèsonalize', 'Color personalizado'],
  'Couleur hexadécimale': ['Hex color', 'Koulè egzadesimal', 'Color hexadecimal'],
  "Couleur d'accent des actes officiels": ['Official document accent color', 'Koulè aksan ak ofisyèl yo', 'Color de acento de actas oficiales'],
  'Réinitialiser l’instance': ['Reset instance', 'Reyinisyalize enstans lan', 'Restablecer instancia'],
  'Réinitialiser toutes les données de démonstration ?': ['Reset all demo data?', 'Reyinisyalize tout done demonstrasyon yo ?', '¿Restablecer todos los datos de demostración?'],
  'Suspendre ce compte utilisateur ?': ['Suspend this user account?', 'Sispann kont itilizatè sa a ?', '¿Suspender esta cuenta de usuario?'],
  'Suspendre le compte': ['Suspend account', 'Sispann kont lan', 'Suspender cuenta'],
  'Révoquer définitivement cet acte académique ?': ['Permanently revoke this academic document?', 'Revoke ak akademik sa a pou tout tan ?', '¿Revocar permanentemente este documento académico?'],
  "Révoquer l'acte": ['Revoke document', 'Revoke ak la', 'Revocar acta'],
  'Guide officiel GP7 Web': ['Official GP7 Web Guide', 'Gid ofisyèl GP7 Web', 'Guía oficial de GP7 Web'],
  'Documentation': ['Documentation', 'Dokimantasyon', 'Documentación'],
  'Information': ['Information', 'Enfòmasyon', 'Información'],
  'Activité récente': ['Recent activity', 'Aktivite resan', 'Actividad reciente'],
  'Navigation principale': ['Main navigation', 'Navigasyon prensipal', 'Navegación principal'],
  'Raccourci Ctrl+P / Cmd+P': ['Shortcut Ctrl+P / Cmd+P', 'Rakousi Ctrl+P / Cmd+P', 'Atajo Ctrl+P / Cmd+P'],

  // Filtres & listes déroulantes
  'Tous': ['All', 'Tout', 'Todos'],
  'Toutes': ['All', 'Tout', 'Todas'],
  'Tous statuts': ['All statuses', 'Tout estati', 'Todos los estados'],
  'Tous les statuts': ['All statuses', 'Tout estati yo', 'Todos los estados'],
  'Toutes les entités': ['All entities', 'Tout antite yo', 'Todas las entidades'],
  'Toutes les entités (DReg)': ['All entities (DReg)', 'Tout antite yo (DReg)', 'Todas las entidades (DReg)'],
  'Toutes les années': ['All years', 'Tout ane yo', 'Todos los años'],
  'Toutes les actions': ['All actions', 'Tout aksyon yo', 'Todas las acciones'],
  'Toutes les ressources': ['All resources', 'Tout resous yo', 'Todos los recursos'],
  'Tous les cours': ['All courses', 'Tout kou yo', 'Todos los cursos'],
  'Tous les horaires': ['All shifts', 'Tout orè yo', 'Todos los turnos'],
  'Tous les niveaux': ['All levels', 'Tout nivo yo', 'Todos los niveles'],
  'Tous les programmes': ['All programs', 'Tout pwogram yo', 'Todos los programas'],
  'Tous les travaux': ['All assignments', 'Tout devwa yo', 'Todos los trabajos'],
  'Tous (Femmes & Hommes)': ['All (Women & Men)', 'Tout (Fanm ak Gason)', 'Todos (Mujeres y Hombres)'],
  'Femmes uniquement': ['Women only', 'Fanm sèlman', 'Solo mujeres'],
  'Hommes uniquement': ['Men only', 'Gason sèlman', 'Solo hombres'],
  'Par cours': ['By course', 'Pa kou', 'Por curso'],
  'Par niveau': ['By level', 'Pa nivo', 'Por nivel'],
  'Par programme': ['By program', 'Pa pwogram', 'Por programa'],
  '7 jours': ['7 days', '7 jou', '7 días'],
  '14 jours': ['14 days', '14 jou', '14 días'],
  '14 jours (recommandé)': ['14 days (recommended)', '14 jou (rekòmande)', '14 días (recomendado)'],
  '30 jours': ['30 days', '30 jou', '30 días'],
  '60 jours': ['60 days', '60 jou', '60 días'],
  '2024-2025 (Clôturée)': ['2024-2025 (Closed)', '2024-2025 (Klòtire)', '2024-2025 (Cerrado)'],
  '2025-2026 (En cours)': ['2025-2026 (Current)', '2025-2026 (An kou)', '2025-2026 (En curso)'],
  'Période 2025-2026': ['2025-2026 Term', 'Peryòd 2025-2026', 'Período 2025-2026'],

  // Placeholders fréquents
  'Filtrer par nom ou code...': ['Filter by name or code...', 'Filtre pa non oswa kòd...', 'Filtrar por nombre o código...'],
  'Filtrer par entité': ['Filter by entity', 'Filtre pa antite', 'Filtrar por entidad'],
  'Filtrer par statut': ['Filter by status', 'Filtre pa estati', 'Filtrar por estado'],
  'Filtrer par année académique': ['Filter by academic year', 'Filtre pa ane akademik', 'Filtrar por año académico'],
  'Filtrer par cours': ['Filter by course', 'Filtre pa kou', 'Filtrar por curso'],
  'Filtrer par horaire': ['Filter by shift', 'Filtre pa orè', 'Filtrar por turno'],
  'Filtrer par utilisateur, action ou code cible…': ['Filter by user, action or target code…', 'Filtre pa itilizatè, aksyon oswa kòd sib…', 'Filtrar por usuario, acción o código…'],
  'Rechercher par courriel, nom ou fonction…': ['Search by email, name or title…', 'Chèche pa imèl, non oswa fonksyon…', 'Buscar por correo, nombre o cargo…'],
  'Rechercher par titre, auteur, ISBN ou département...': ['Search by title, author, ISBN or department...', 'Chèche pa tit, otè, ISBN oswa depatman...', 'Buscar por título, autor, ISBN o departamento...'],
  'Rechercher par # dossier, nom, NIF, SEQ ou option…': ['Search by file #, name, NIF, SEQ or option…', 'Chèche pa # dosye, non, NIF, SEQ oswa opsyon…', 'Buscar por n.º expediente, nombre, NIF, SEQ u opción…'],
  'Rechercher un devoir ou thème...': ['Search assignment or topic...', 'Chèche yon devwa oswa tèm...', 'Buscar tarea o tema...'],

  // États vides fréquents
  'Aucune admission en attente': ['No pending admission', 'Okenn admisyon an atant', 'Ninguna admisión pendiente'],
  'Aucune annonce publiée': ['No published announcement', 'Okenn anons pibliye', 'Ningún anuncio publicado'],
  'Aucune invitation enregistrée': ['No invitation recorded', 'Okenn envitasyon anrejistre', 'Ninguna invitación registrada'],
  'Aucune note disponible': ['No grades available', 'Okenn nòt disponib', 'Ninguna nota disponible'],
  'Aucune ressource trouvée': ['No resource found', 'Okenn resous jwenn', 'Ningún recurso encontrado'],
  'Aucune trace correspondante': ['No matching log', 'Okenn tras korespondan', 'Ningún registro coincidente'],
  'Aucun programme configuré': ['No program configured', 'Okenn pwogram konfigire', 'Ningún programa configurado'],
  'Aucun professeur dans ce périmètre': ['No professor in this scope', 'Okenn pwofesè nan perimèt sa a', 'Ningún profesor en este ámbito'],
  'Aucun utilisateur dans ce périmètre': ['No user in this scope', 'Okenn itilizatè nan perimèt sa a', 'Ningún usuario en este ámbito'],
  'Aucun étudiant dans ce périmètre': ['No student in this scope', 'Okenn etidyan nan perimèt sa a', 'Ningún estudiante en este ámbito'],
  'Aucun étudiant sélectionné': ['No student selected', 'Okenn etidyan chwazi', 'Ningún estudiante seleccionado'],
  'Aucun mouvement académique enregistré': ['No academic movement recorded', 'Okenn mouvman akademik anrejistre', 'Ningún movimiento académico registrado'],
  'Aucun résultat de concours disponible': ['No exam result available', 'Okenn rezilta konkou disponib', 'Ningún resultado de examen disponible'],
  'Modifiez vos filtres ou critères de recherche pour afficher les résultats.': [
    'Adjust your filters or search criteria to display results.',
    'Modifye filtè oswa kritè rechèch ou yo pou afiche rezilta yo.',
    'Modifique sus filtros o criterios de búsqueda para ver los resultados.',
  ],
  "Aucun événement d'audit ne correspond aux critères sélectionnés.": [
    'No audit event matches the selected criteria.',
    'Okenn evènman odit pa koresponn ak kritè yo chwazi a.',
    'Ningún evento de auditoría coincide con los criterios seleccionados.',
  ],
  "Aucun étudiant n'est rattaché au périmètre sélectionné.": [
    'No student is attached to the selected scope.',
    'Okenn etidyan pa atache ak perimèt yo chwazi a.',
    'Ningún estudiante está asignado al ámbito seleccionado.',
  ],

  // Autres libellés UI courants
  'Propédeutique': ['Preparatory Year', 'Pwopedetik', 'Propedéutico'],
  'Propédeutique :': ['Preparatory Year:', 'Pwopedetik :', 'Propedéutico:'],
  'Licence': ['Bachelor', 'Lisans', 'Licenciatura'],
  'Master': ['Master', 'Metriz', 'Maestría'],
  'Revue scientifique': ['Scientific journal', 'Revi syantifik', 'Revista científica'],
  'Articles publiés': ['Published articles', 'Atik pibliye', 'Artículos publicados'],
  'Articles de référence': ['Reference articles', 'Atik referans', 'Artículos de referencia'],
  'Article de référence': ['Reference article', 'Atik referans', 'Artículo de referencia'],
  'Recherche scientifique': ['Scientific research', 'Rechèch syantifik', 'Investigación científica'],
  'Colloque & Séminaire': ['Symposium & Seminar', 'Kolòk ak Seminè', 'Coloquio y Seminario'],
  'Tribune universitaire': ['University forum', 'Tribin inivèsitè', 'Tribuna universitaria'],
  'Rédiger un article académique': ['Write an academic article', 'Ekri yon atik akademik', 'Redactar un artículo académico'],
  'Lectures cumulées': ['Total reads', 'Lekti kimile', 'Lecturas acumuladas'],
  'Soumis à validation éditoriale': ['Subject to editorial review', 'Soumèt pou validasyon editoryal', 'Sujeto a validación editorial'],
  'Choix du programme': ['Program selection', 'Chwa pwogram', 'Selección de programa'],
  'Informations personnelles': ['Personal information', 'Enfòmasyon pèsonèl', 'Información personal'],
  'Vérification du dossier': ['File verification', 'Verifikasyon dosye', 'Verificación de expediente'],
  'Parcours & chronologie': ['Academic track & timeline', 'Pakou ak kwonoloji', 'Trayectoria y cronología'],
  'Récapitulatif & fiche': ['Summary & record sheet', 'Rezime ak fich', 'Resumen y ficha'],
  'Inscriptions pédagogiques ouvertes': ['Academic registration open', 'Enskripsyon pedagojik louvri', 'Inscripción académica abierta'],
  'Établissements': ['Institutions', 'Etablisman', 'Instituciones'],
  'Doyen :': ['Dean:', 'Dwayen :', 'Decano:'],
  'Registraire :': ['Registrar:', 'Rejistrè :', 'Registrador:'],
  'Le Registraire de l’entité': ['Entity Registrar', 'Rejistrè antite a', 'El Registrador de la entidad'],
  'Historique des modifications': ['Change history', 'Istorik modifikasyon yo', 'Historial de cambios'],
  'Historique complet des modifications de note (Note 7)': [
    'Complete grade modification history (Note 7)',
    'Istorik konplè modifikasyon nòt yo (Nòt 7)',
    'Historial completo de cambios de notas (Nota 7)',
  ],
  'Modification choix de cours (Note 2)': [
    'Course selection modification (Note 2)',
    'Modifikasyon chwa kou (Nòt 2)',
    'Modificación de selección de cursos (Nota 2)',
  ],
  'Modification du statut académique': [
    'Academic status modification',
    'Modifikasyon estati akademik',
    'Modificación del estado académico',
  ],
  'Concours & Admissions GP7 Web': [
    'GP7 Web Entrance Exam & Admissions',
    'Konkou ak Admisyon GP7 Web',
    'Concurso y Admisiones GP7 Web',
  ],
  'Ouvrir Concours & Admissions': [
    'Open Exam & Admissions',
    'Louvri Konkou ak Admisyon',
    'Abrir Concurso y Admisiones',
  ],
  'Config. entité': ['Entity config', 'Konfig. antite', 'Config. entidad'],
  'COHORTE — Moyenne annuelle de promotion': [
    'COHORT — Annual promotion average',
    'KOWÒT — Mwayèn anyèl pwomosyon',
    'COHORTE — Promedio anual de promoción',
  ],
  'CREDIT — Système par crédits capitalisés': [
    'CREDIT — Cumulative credit system',
    'KREDI — Sistèm kredi kapitalize',
    'CRÉDITO — Sistema de créditos acumulados',
  ],
};

function normalizeKey(raw: string): string {
  return raw
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLangIdx(language: TargetLang): 0 | 1 | 2 {
  if (language === 'EN') return 0;
  if (language === 'HT') return 1;
  return 2;
}

function shouldSkipText(trimmed: string): boolean {
  if (!trimmed || trimmed.length < 2) return true;
  if (/^[\d\s.,:%/+()\-–—•·#*°]+$/.test(trimmed)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true;
  if (/^(https?:\/\/|data:)/i.test(trimmed)) return true;
  if (/^(UEH-|VERIF-|DEM-|CAND-|DOC-|ETU-|INS-|PAY-|ACT-|ECO-|PAR-|INV-|ANN-|ART-|RES-|DEV-|EXA-)[A-Z0-9-]+$/i.test(trimmed)) {
    return true;
  }
  if (/^#[0-9A-Fa-f]{3,8}$/.test(trimmed)) return true;
  return false;
}

function translateDynamicPattern(norm: string, language: TargetLang): string | null {
  const idx = getLangIdx(language);

  // "Affichage de X à Y sur Z ..."
  let m = norm.match(/^Affichage de (\d+)\s*[àa]\s*(\d+) sur (\d+)(.*)$/i);
  if (m) {
    const [, a, b, c, tail] = m;
    if (idx === 0) return `Showing ${a} to ${b} of ${c}${tail}`;
    if (idx === 1) return `Afichaj ${a} rive ${b} sou ${c}${tail}`;
    return `Mostrando ${a} a ${b} de ${c}${tail}`;
  }

  // "N étudiant(s) ..."
  m = norm.match(/^(\d+)\s+étudiant\(s\)(.*)$/i);
  if (m) {
    const [, n, tail] = m;
    const translatedTail = PHRASES[normalizeKey(tail)]?.[idx] ?? tail;
    if (idx === 0) return `${n} student(s)${translatedTail}`;
    if (idx === 1) return `${n} etidyan${translatedTail}`;
    return `${n} estudiante(s)${translatedTail}`;
  }

  // "N dossier(s) ..."
  m = norm.match(/^(\d+)\s+dossier\(s\)(.*)$/i);
  if (m) {
    const [, n, tail] = m;
    if (idx === 0) return `${n} file(s)${tail}`;
    if (idx === 1) return `${n} dosye${tail}`;
    return `${n} expediente(s)${tail}`;
  }

  // "N résultat(s)" / "N entité(s)" / "N cours" / "N utilisateur(s)" / "N copie(s)"
  m = norm.match(/^(\d+)\s+(résultat\(s\)|résultats?|entité\(s\)|entités?|utilisateurs?|copies?|pièces?|programmes?|actes?)$/i);
  if (m) {
    const [, n, nounRaw] = m;
    const noun = nounRaw.toLowerCase();
    const map: Record<string, TranslationTriple> = {
      'résultat(s)': ['result(s)', 'rezilta', 'resultado(s)'],
      'résultat': ['result', 'rezilta', 'resultado'],
      'résultats': ['results', 'rezilta', 'resultados'],
      'entité(s)': ['entity(ies)', 'antite', 'entidad(es)'],
      'entité': ['entity', 'antite', 'entidad'],
      'entités': ['entities', 'antite', 'entidades'],
      'utilisateur': ['user', 'itilizatè', 'usuario'],
      'utilisateurs': ['users', 'itilizatè', 'usuarios'],
      'copie': ['submission', 'kopi', 'entrega'],
      'copies': ['submissions', 'kopi', 'entregas'],
      'pièce': ['document', 'pyès', 'documento'],
      'pièces': ['documents', 'pyès', 'documentos'],
      'programme': ['program', 'pwogram', 'programa'],
      'programmes': ['programs', 'pwogram', 'programas'],
      'acte': ['document', 'ak', 'acta'],
      'actes': ['documents', 'ak', 'actas'],
    };
    const hit = map[noun];
    if (hit) return `${n} ${hit[idx]}`;
  }

  // "Publié le DATE" / "Soumis le DATE" / "Créé le DATE" / "Modifié le DATE"
  m = norm.match(/^(Publié|Soumis|Créé|Modifié|Mis à jour|Téléversé|Validé|Émis) le (.+)$/i);
  if (m) {
    const [, verb, rest] = m;
    const vMap: Record<string, TranslationTriple> = {
      publié: ['Published on', 'Pibliye jou ki te', 'Publicado el'],
      soumis: ['Submitted on', 'Soumèt jou ki te', 'Enviado el'],
      créé: ['Created on', 'Kreye jou ki te', 'Creado el'],
      modifié: ['Modified on', 'Modifye jou ki te', 'Modificado el'],
      'mis à jour': ['Updated on', 'Mizajou jou ki te', 'Actualizado el'],
      téléversé: ['Uploaded on', 'Telechaje jou ki te', 'Subido el'],
      validé: ['Validated on', 'Valide jou ki te', 'Validado el'],
      émis: ['Issued on', 'Pibliye jou ki te', 'Emitido el'],
    };
    const hit = vMap[verb.toLowerCase()];
    if (hit) return `${hit[idx]} ${rest}`;
  }

  // "Niveau N"
  m = norm.match(/^Niveau\s+(\d+|[A-Za-z0-9]+)$/i);
  if (m) {
    if (idx === 0) return `Level ${m[1]}`;
    if (idx === 1) return `Nivo ${m[1]}`;
    return `Nivel ${m[1]}`;
  }

  return null;
}

export function translateString(raw: string, language: TargetLang): string | null {
  const trimmed = raw.trim();
  if (shouldSkipText(trimmed)) return null;

  const norm = normalizeKey(trimmed);
  const idx = getLangIdx(language);

  const exact = PHRASES[norm];
  if (exact) {
    return raw.replace(trimmed, exact[idx]);
  }

  const dyn = translateDynamicPattern(norm, language);
  if (dyn) {
    return raw.replace(trimmed, dyn);
  }

  return null;
}

// WeakMaps pour garantir une restauration sans perte vers 'FR'
const originalTextMap = new WeakMap<Text, string>();
const appliedTextMap = new WeakMap<Text, string>();

const ATTRS = ['placeholder', 'title', 'aria-label'] as const;
type TransAttr = (typeof ATTRS)[number];

const attrOrigMaps: Record<TransAttr, WeakMap<Element, string>> = {
  placeholder: new WeakMap(),
  title: new WeakMap(),
  'aria-label': new WeakMap(),
};

const attrAppliedMaps: Record<TransAttr, WeakMap<Element, string>> = {
  placeholder: new WeakMap(),
  title: new WeakMap(),
  'aria-label': new WeakMap(),
};

const SKIP_TAGS = new Set(['CODE', 'PRE', 'TEXTAREA', 'SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT']);

function isExcludedElement(el: Element | null): boolean {
  let curr: Element | null = el;
  while (curr) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (curr.getAttribute('data-no-translate') === 'true') return true;
    if (curr.classList?.contains('notranslate')) return true;
    if (curr.getAttribute('contenteditable') === 'true') return true;
    curr = curr.parentElement;
  }
  return false;
}

function processTextNode(node: Text, language: AppLanguage) {
  const parent = node.parentElement;
  if (!parent || isExcludedElement(parent)) return;

  const currentVal = node.nodeValue ?? '';
  if (!currentVal.trim()) return;

  const prevApplied = appliedTextMap.get(node);
  if (prevApplied === undefined || currentVal !== prevApplied) {
    // Source text changed by React (or first visit)
    originalTextMap.set(node, currentVal);
  }

  const original = originalTextMap.get(node) ?? currentVal;

  if (language === 'FR') {
    if (currentVal !== original) {
      node.nodeValue = original;
    }
    appliedTextMap.delete(node);
    return;
  }

  const translated = translateString(original, language);
  if (translated && translated !== currentVal) {
    appliedTextMap.set(node, translated);
    node.nodeValue = translated;
  }
}

function processElementAttrs(el: Element, language: AppLanguage) {
  if (isExcludedElement(el)) return;
  for (const attr of ATTRS) {
    const val = el.getAttribute(attr);
    if (!val || !val.trim()) continue;

    const origMap = attrOrigMaps[attr];
    const appMap = attrAppliedMaps[attr];

    const prevApplied = appMap.get(el);
    if (prevApplied === undefined || val !== prevApplied) {
      origMap.set(el, val);
    }

    const original = origMap.get(el) ?? val;
    if (language === 'FR') {
      if (val !== original) {
        el.setAttribute(attr, original);
      }
      appMap.delete(el);
      continue;
    }

    const translated = translateString(original, language);
    if (translated && translated !== val) {
      appMap.set(el, translated);
      el.setAttribute(attr, translated);
    }
  }
}

export function translateDomTree(root: HTMLElement, language: AppLanguage): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let node: Node | null = walker.currentNode;
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      processTextNode(node as Text, language);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(node as Element, language);
    }
    node = walker.nextNode();
  }
}

export function observeDomTranslations(
  root: HTMLElement,
  getLanguage: () => AppLanguage
): () => void {
  let scheduled = false;

  const schedulePass = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      translateDomTree(root, getLanguage());
    });
  };

  const observer = new MutationObserver((mutations) => {
    const lang = getLanguage();
    if (lang === 'FR') return;
    for (const mut of mutations) {
      if (mut.type === 'childList') {
        mut.addedNodes.forEach((added) => {
          if (added.nodeType === Node.TEXT_NODE) {
            processTextNode(added as Text, lang);
          } else if (added.nodeType === Node.ELEMENT_NODE) {
            const el = added as Element;
            if (!isExcludedElement(el) && el instanceof HTMLElement) {
              translateDomTree(el, lang);
            }
          }
        });
      } else if (mut.type === 'characterData' && mut.target.nodeType === Node.TEXT_NODE) {
        processTextNode(mut.target as Text, lang);
      } else if (mut.type === 'attributes' && mut.target.nodeType === Node.ELEMENT_NODE) {
        processElementAttrs(mut.target as Element, lang);
      }
    }
    schedulePass();
  });

  observer.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'title', 'aria-label'],
  });

  return () => observer.disconnect();
}
