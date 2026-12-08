// Prévisualisation et impression papier A4 des actes académiques et fiches officielles UEH
import React from 'react';
import {
  AcademicAct,
  Course,
  Enrollment,
  EntityConfig,
  GradeRecord,
  PaymentRecord,
  Program,
  Student,
  ThesisDefense,
} from '../../types/academic';
import { FR } from '../../i18n/fr';
import { useGP7 } from '../../services/gp7Store';
import { computeGpaFromScore } from '../../services/rulesEngine';
import { OfficialSealSvg, QrCodeSvg } from './OfficialGraphics';
import { StudentAvatar } from './CommonUI';

export interface PalmaresPreviewRow {
  student: Student;
  programName: string;
  moyenne: number;
  gpa: number;
  mention: string;
  decision: string;
}

interface A4DocumentProps {
  mode:
    | 'ACT'
    | 'FICHE_INSCRIPTION'
    | 'FICHE_PAIEMENT'
    | 'PV_SOUTENANCE'
    | 'LISTE_PROGRAMME'
    | 'CARTE_ETUDIANT'
    | 'PALMARES';
  entityConfig: EntityConfig;
  student?: Student;
  program?: Program;
  act?: AcademicAct;
  enrollment?: Enrollment;
  payment?: PaymentRecord;
  thesis?: ThesisDefense;
  grades?: GradeRecord[];
  coursesById?: Record<string, Course>;
  listStudents?: Student[];
  listTitle?: string;
  palmaresRows?: PalmaresPreviewRow[];
  customHeaderText?: string;
}

export const A4DocumentPreview: React.FC<A4DocumentProps> = ({
  mode,
  entityConfig,
  student,
  program,
  act,
  enrollment,
  payment,
  thesis,
  grades = [],
  coursesById = {},
  listStudents = [],
  listTitle,
  palmaresRows = [],
  customHeaderText,
}) => {
  const { db } = useGP7();
  const platform = db.platformConfig;

  const computedWeightedGpa = React.useMemo(() => {
    if (grades.length > 0) {
      let totalW = 0;
      let weightedGpa = 0;
      grades.forEach((g) => {
        const w = coursesById[g.courseId]?.credits || 3;
        totalW += w;
        weightedGpa += computeGpaFromScore(g.moyenneCours) * w;
      });
      if (totalW > 0) return Number((weightedGpa / totalW).toFixed(2));
    }
    return computeGpaFromScore(act?.moyenneGenerale || 72.5);
  }, [grades, coursesById, act?.moyenneGenerale]);

  const qrPayload =
    act?.codeVerificationQR ||
    (mode === 'CARTE_ETUDIANT' && student ? `VERIF-CARTE-${student.codeEtudiant}` : '') ||
    enrollment?.numeroFiche ||
    thesis?.numeroPV ||
    payment?.referenceBordereau ||
    `UEH-DOC-${entityConfig.id}`;

  return (
    <div className="print-only-sheet relative mx-auto w-full max-w-[794px] overflow-hidden rounded-lg border border-slate-300 bg-white p-4 text-[#0F172A] shadow-sm sm:p-8 lg:p-10">
      {/* Filigrane institutionnel discret */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.035]"
        aria-hidden="true"
      >
        <OfficialSealSvg className="h-72 w-72 sm:h-96 sm:w-96" />
      </div>

      <div className="relative z-10 space-y-6">
        {/* En-tête officiel République d'Haïti / UEH */}
        <header
          className="flex flex-col items-center border-b-2 pb-5 text-center"
          style={{ borderColor: entityConfig.couleurAccent || '#14307A' }}
        >
          <div className="flex w-full flex-col items-center justify-between gap-4 sm:flex-row">
            {entityConfig.logoDataUrl ? (
              <div className="flex shrink-0 items-center gap-2.5">
                {platform.logoPlateformeDataUrl ? (
                  <img
                    src={platform.logoPlateformeDataUrl}
                    alt={platform.nomInstitution}
                    className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <OfficialSealSvg className="h-14 w-14 shrink-0" />
                )}
                <img
                  src={entityConfig.logoDataUrl}
                  alt={`Logo ${entityConfig.sigle}`}
                  className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                />
              </div>
            ) : platform.logoPlateformeDataUrl ? (
              <img
                src={platform.logoPlateformeDataUrl}
                alt={platform.nomInstitution}
                className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
              />
            ) : (
              <OfficialSealSvg className="h-16 w-16 shrink-0" />
            )}
            <div className="flex-1">
              <div className="font-serif-official text-[11px] font-semibold tracking-widest text-[#475569] uppercase">
                {platform.republiqueIntitule} · {platform.deviseNationale}
              </div>
              <div
                className="font-serif-official mt-0.5 text-lg font-bold"
                style={{ color: entityConfig.couleurAccent || platform.couleurPrimaire || '#14307A' }}
              >
                {platform.nomInstitution.toUpperCase()}
              </div>
              <div className="text-xs font-semibold text-[#0F172A]">
                {platform.directionCentrale}
              </div>
              <div className="mt-0.5 text-xs font-medium text-[#334155]">
                {entityConfig.nomComplet} ({entityConfig.sigle})
              </div>
              {entityConfig.deviseEntite && (
                <div className="mt-0.5 text-[11px] italic text-[#475569]">
                  « {entityConfig.deviseEntite} »
                </div>
              )}
              <div className="mt-0.5 text-[11px] text-[#64748B]">
                {entityConfig.adresse}
                {entityConfig.boitePostale ? ` · ${entityConfig.boitePostale}` : ''} · {entityConfig.telephone}
              </div>
              {(entityConfig.email || entityConfig.siteWeb) && (
                <div className="text-[10px] text-[#64748B]">
                  {entityConfig.email}
                  {entityConfig.siteWeb ? ` · ${entityConfig.siteWeb}` : ''}
                </div>
              )}
            </div>
            <div className="shrink-0 text-right">
              <QrCodeSvg value={qrPayload} size={74} />
              <div className="font-mono-tabular mt-1 text-[9px] text-[#475569]">
                {act?.numeroSerie || qrPayload}
              </div>
            </div>
          </div>
          {customHeaderText && (
            <p className="mt-2 text-[11px] italic text-[#475569]">
              {customHeaderText}
            </p>
          )}
        </header>

        {/* Contenu selon le type de document */}
        {mode === 'ACT' && act && student && (
          <div className="space-y-5">
            <div className="text-center">
              <div className="font-serif-official inline-block border-y border-[#C9971C] px-6 py-1.5 text-xl font-bold tracking-wide text-[#14307A] uppercase">
                {FR.actes[act.type]}
              </div>
              <div className="font-mono-tabular mt-2 text-xs text-[#475569]">
                N° de série officiel : <strong className="text-[#0F172A]">{act.numeroSerie}</strong> · Émis le {act.dateEmission}
              </div>
            </div>

            {act.type === 'DIPLOME' ||
            act.type === 'ATTESTATION_REUSSITE' ||
            act.type === 'ATTESTATION_FREQUENTATION' ||
            act.type === 'CERTIFICAT_ETUDES' ? (
              <div className="font-serif-official space-y-4 rounded-lg border border-slate-200 bg-[#FAFBFD] p-4 text-sm leading-relaxed sm:p-6 sm:text-[15px]">
                <p>
                  La Direction du Bureau du Registraire (DReg) de l’Université d’État d’Haïti et le Décanat de la{' '}
                  <strong>{entityConfig.nomComplet}</strong> certifient par la présente que :
                </p>
                <div className="border-y border-slate-200 py-3 text-center">
                  <div className="text-xl font-bold text-[#14307A]">
                    {student.prenom} {student.nom.toUpperCase()}
                  </div>
                  <div className="font-mono-tabular mt-1 text-xs text-[#475569]">
                    Code étudiant : {student.codeEtudiant} · NIF : {student.nif} · Né(e) le {student.dateNaissance} à {student.lieuNaissance}
                  </div>
                </div>
                <p>
                  {act.type === 'DIPLOME' &&
                    `a satisfait à toutes les exigences académiques, crédits réglementaires et épreuves de soutenance du programme « ${program?.nom || ''} » (Système ${entityConfig.systeme}) et se voit conférer le présent diplôme avec la mention « ${act.mention || 'Bien'} ».`}
                  {act.type === 'ATTESTATION_REUSSITE' &&
                    `a réussi avec succès les évaluations et conditions de passage du programme « ${program?.nom || ''} » (${student.niveauActuel}) avec une moyenne générale de ${(act.moyenneGenerale || 75).toFixed(2)}/100 (Mention : ${act.mention || 'Bien'}).`}
                  {act.type === 'ATTESTATION_FREQUENTATION' &&
                    `est régulièrement inscrit(e) et fréquente les cours du programme « ${program?.nom || ''} » au titre de l'année académique en cours (${student.niveauActuel}).`}
                  {act.type === 'CERTIFICAT_ETUDES' &&
                    `a suivi et validé les unités d'enseignement requises dans le cadre du programme « ${program?.nom || ''} » au sein de l'entité ${entityConfig.sigle}.`}
                </p>
                <p className="text-xs italic text-[#64748B]">
                  {FR.reglesNotes.note10}
                </p>
              </div>
            ) : (
              /* RELEVE_NOTES */
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-[#FAFBFD] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[#64748B]">Étudiant(e) : </span>
                    <strong className="text-[#0F172A]">
                      {student.prenom} {student.nom}
                    </strong>
                  </div>
                  <div className="font-mono-tabular">
                    <span className="text-[#64748B]">Code : </span>
                    <strong>{student.codeEtudiant}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Programme : </span>
                    <strong>{program?.nom}</strong>
                  </div>
                  <div className="font-mono-tabular">
                    <span className="text-[#64748B]">NIF / CIN : </span>
                    <strong>{student.nif}</strong>
                  </div>
                </div>

                <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse border border-slate-300 text-xs">
                  <thead className="bg-[#14307A] text-white">
                    <tr>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Code</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left">Intitulé du cours</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center">Crédits</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-right">Intra</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-right">Final</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-right">Moyenne</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center">Résultat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grades.map((g) => {
                      const crs = coursesById[g.courseId];
                      const ok = g.moyenneCours >= entityConfig.seuilSucces;
                      return (
                        <tr key={g.id} className="even:bg-slate-50">
                          <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 font-medium">
                            {crs?.code || g.courseId}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5">
                            {crs?.titre || 'Cours universitaire'}
                          </td>
                          <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 text-center">
                            {crs?.credits || 3}
                          </td>
                          <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 text-right">
                            {g.noteIntra.toFixed(1)}
                          </td>
                          <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 text-right">
                            {g.noteFinal.toFixed(1)}
                          </td>
                          <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                            {g.moyenneCours.toFixed(2)}
                          </td>
                          <td className="border border-slate-300 px-2.5 py-1.5 text-center">
                            {ok ? 'Validé' : 'Reprise'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
                <div className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-[#FAFBFD] px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    Seuil réglementaire de succès ({entityConfig.sigle}) :{' '}
                    <strong className="font-mono-tabular">{entityConfig.seuilSucces}/100</strong>
                  </span>
                  <span className="font-mono-tabular text-sm font-bold text-[#14307A]">
                    Moyenne : {(act.moyenneGenerale || 72.5).toFixed(2)}/100 · GPA : {computedWeightedGpa.toFixed(2)}/4.00 · {act.mention || 'Bien'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'FICHE_INSCRIPTION' && student && (
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="font-serif-official text-lg font-bold text-[#14307A] uppercase">
                Fiche officielle d’inscription pédagogique
              </h2>
              <p className="font-mono-tabular text-xs text-[#475569]">
                Référence : {enrollment?.numeroFiche || `FICHE-${student.entityId}-2025`} · Date : {enrollment?.dateInscription || '2025-10-16'}
              </p>
            </div>
            <div className="flex flex-col items-start gap-4 rounded-lg border border-slate-300 bg-[#FAFBFD] p-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="flex flex-col items-center gap-1 rounded border border-slate-300 bg-white p-2">
                <StudentAvatar
                  nom={student.nom}
                  prenom={student.prenom}
                  color={student.avatarCouleur}
                  size="lg"
                />
                <span className="text-[10px] text-[#64748B]">Photo d’identité</span>
              </div>
              <div className="grid w-full flex-1 grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-[#64748B]">Nom complet : </span>
                  <strong className="text-sm">{student.prenom} {student.nom}</strong>
                </div>
                <div className="font-mono-tabular">
                  <span className="text-[#64748B]">Code étudiant : </span>
                  <strong>{student.codeEtudiant}</strong>
                </div>
                <div className="font-mono-tabular">
                  <span className="text-[#64748B]">NIF / CIN : </span>
                  <strong>{student.nif} / {student.cin}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Programme : </span>
                  <strong>{program?.nom}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Niveau : </span>
                  <strong>{student.niveauActuel}</strong>
                </div>
                <div>
                  <span className="text-[#64748B]">Frais de scolarité : </span>
                  <strong className="text-[#0E9F6E]">Acquittés et vérifiés</strong>
                </div>
              </div>
            </div>

            {enrollment && (
              <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse border border-slate-300 text-xs">
                <thead className="bg-[#14307A] text-white">
                  <tr>
                    <th className="border border-slate-300 px-3 py-2 text-left">Code UE</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">Cours choisi</th>
                    <th className="border border-slate-300 px-3 py-2 text-center">Nature</th>
                    <th className="border border-slate-300 px-3 py-2 text-center">Crédits</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ...enrollment.coursObligatoiresIds,
                    ...enrollment.coursOptionnelsIds,
                  ].map((cid) => {
                    const c = coursesById[cid];
                    if (!c) return null;
                    return (
                      <tr key={cid} className="even:bg-slate-50">
                        <td className="font-mono-tabular border border-slate-300 px-3 py-1.5 font-semibold">
                          {c.code}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5">{c.titre}</td>
                        <td className="border border-slate-300 px-3 py-1.5 text-center">
                          {c.type === 'OBLIGATOIRE' ? 'Obligatoire' : 'Optionnel'}
                        </td>
                        <td className="font-mono-tabular border border-slate-300 px-3 py-1.5 text-center">
                          {c.credits}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            )}
          </div>
        )}

        {mode === 'FICHE_PAIEMENT' && student && (
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="font-serif-official text-lg font-bold text-[#14307A] uppercase">
                Fiche officielle de paiement de scolarité
              </h2>
              <p className="font-mono-tabular text-xs text-[#475569]">
                Bordereau : {payment?.referenceBordereau || 'EN ATTENTE'} · Statut : {payment?.statut || 'EN_ATTENTE'}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-300 bg-[#FAFBFD] p-4 text-xs sm:grid-cols-2 sm:p-5">
              <div>
                <span className="text-[#64748B]">Étudiant(e) : </span>
                <strong>{student.prenom} {student.nom}</strong>
              </div>
              <div className="font-mono-tabular">
                <span className="text-[#64748B]">Code étudiant : </span>
                <strong>{student.codeEtudiant}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Entité / Programme : </span>
                <strong>{entityConfig.sigle} — {program?.nom}</strong>
              </div>
              <div className="font-mono-tabular">
                <span className="text-[#64748B]">Montant réglementaire : </span>
                <strong className="text-sm text-[#14307A]">
                  {(payment?.montantHTG || entityConfig.fraisScolariteAnnuelHTG).toLocaleString('fr-FR')} HTG
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">Vérification dossier (Note 3) : </span>
                <strong>{student.verificationDossierEffectuee ? 'Effectuée' : 'Non effectuée'}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Validé par : </span>
                <strong>{payment?.validePar || entityConfig.registraireEntite}</strong>
              </div>
            </div>
          </div>
        )}

        {mode === 'PV_SOUTENANCE' && thesis && student && (
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="font-serif-official text-lg font-bold text-[#14307A] uppercase">
                Procès-verbal de soutenance de mémoire de fin d’études
              </h2>
              <p className="font-mono-tabular text-xs text-[#475569]">
                PV N° {thesis.numeroPV} · Date de soutenance : {thesis.dateSoutenance} · Salle : {thesis.salle}
              </p>
            </div>
            <div className="font-serif-official space-y-3 rounded-lg border border-slate-300 bg-[#FAFBFD] p-5 text-sm leading-relaxed">
              <p>
                Impétrant(e) : <strong>{student.prenom} {student.nom}</strong> (<span className="font-mono-tabular text-xs">{student.codeEtudiant}</span>)
              </p>
              <p>
                Programme : <strong>{program?.nom}</strong> ({entityConfig.sigle})
              </p>
              <p>
                Sujet du mémoire : « <em>{thesis.titreMemoire}</em> »
              </p>
              <div className="grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 text-xs sm:grid-cols-2">
                <div>Président du jury : <strong>{thesis.presidentJury}</strong></div>
                <div>Lecteur critique : <strong>{thesis.lecteurCritique}</strong></div>
                <div>Note attribuée : <strong className="font-mono-tabular text-sm text-[#14307A]">{thesis.noteSoutenance}/100</strong></div>
                <div>Mention décernée : <strong className="text-[#926B0B]">{thesis.mention}</strong></div>
              </div>
            </div>
          </div>
        )}

        {mode === 'LISTE_PROGRAMME' && (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="font-serif-official text-base font-bold text-[#14307A] uppercase">
                {listTitle || 'Liste officielle des étudiants'}
              </h2>
              <p className="text-xs text-[#475569]">
                Effectif total : <strong className="font-mono-tabular">{listStudents.length}</strong> étudiant(s)
              </p>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse border border-slate-300 text-xs">
              <thead className="bg-[#14307A] text-white">
                <tr>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left">#</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left">Code étudiant</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left">Nom & Prénom</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center">Sexe</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-left">Niveau</th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center">Frais</th>
                </tr>
              </thead>
              <tbody>
                {listStudents.slice(0, 40).map((s, idx) => (
                  <tr key={s.id} className="even:bg-slate-50">
                    <td className="font-mono-tabular border border-slate-300 px-2.5 py-1">{idx + 1}</td>
                    <td className="font-mono-tabular border border-slate-300 px-2.5 py-1">{s.codeEtudiant}</td>
                    <td className="border border-slate-300 px-2.5 py-1 font-medium">{s.nom} {s.prenom}</td>
                    <td className="border border-slate-300 px-2.5 py-1 text-center">{s.sexe}</td>
                    <td className="border border-slate-300 px-2.5 py-1">{s.niveauActuel}</td>
                    <td className="border border-slate-300 px-2.5 py-1 text-center">
                      {s.fraisAcquittes ? 'Acquitté' : 'En attente'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}

        {mode === 'CARTE_ETUDIANT' && student && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="font-serif-official text-lg font-bold text-[#14307A] uppercase">
                Carte officielle d’identité étudiante UEH (Recto / Verso)
              </h2>
              <p className="font-mono-tabular text-xs text-[#475569]">
                Titre individuel sécurisé · Code : {student.codeEtudiant} · Promotion {student.promotion}
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {/* Recto de la carte */}
              <div className="overflow-hidden rounded-xl border-2 border-[#14307A] bg-white shadow-sm">
                <div
                  className="flex items-center justify-between px-4 py-2.5 text-white"
                  style={{ backgroundColor: entityConfig.couleurAccent || '#14307A' }}
                >
                  <div className="flex items-center gap-2">
                    <OfficialSealSvg className="h-7 w-7" />
                    <div>
                      <div className="text-[10px] font-bold tracking-wider uppercase">
                        Université d’État d’Haïti
                      </div>
                      <div className="text-[10px] opacity-90">{entityConfig.sigle} · DReg</div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[10px] font-bold uppercase">
                    Carte Étudiante
                  </span>
                </div>

                <div className="flex items-start gap-3.5 p-4">
                  <div className="flex flex-col items-center gap-1 rounded border border-slate-200 bg-[#FAFBFD] p-1.5">
                    <StudentAvatar
                      nom={student.nom}
                      prenom={student.prenom}
                      color={student.avatarCouleur}
                      size="lg"
                    />
                    <span className="font-mono-tabular text-[9px] font-bold text-[#14307A]">
                      {student.entityId}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <div className="font-display text-sm font-bold text-[#0F172A]">
                      {student.prenom} {student.nom.toUpperCase()}
                    </div>
                    <div className="font-mono-tabular text-[11px] font-bold text-[#14307A]">
                      Matricule : {student.codeEtudiant}
                    </div>
                    <div className="text-[11px] text-[#334155]">
                      Programme : <strong>{program?.nom || student.programId}</strong>
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Niveau : <strong>{student.niveauActuel}</strong>
                    </div>
                    <div className="font-mono-tabular text-[10px] text-[#64748B]">
                      NIF : {student.nif}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 bg-[#FAFBFD] px-4 py-1.5 text-[10px] text-[#475569]">
                  <span>Statut : {FR.statutsEtudiant[student.statut]}</span>
                  <span className="font-mono-tabular font-semibold text-[#0E9F6E]">
                    {student.fraisAcquittes ? 'Scolarité acquittée' : 'Frais en attente'}
                  </span>
                </div>
              </div>

              {/* Verso de la carte */}
              <div className="flex flex-col justify-between rounded-xl border-2 border-slate-300 bg-[#FAFBFD] p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 text-[11px] text-[#334155]">
                    <div className="font-bold text-[#14307A] uppercase">
                      Validité & Contrôle DReg
                    </div>
                    <p>
                      Cette carte atteste de l’inscription régulière du titulaire au sein de{' '}
                      <strong>{entityConfig.nomComplet}</strong> pour l’année académique en cours.
                    </p>
                    <div className="font-mono-tabular text-[10px] text-[#475569]">
                      Né(e) le {student.dateNaissance} à {student.lieuNaissance}
                    </div>
                    <div className="font-mono-tabular text-[10px] text-[#475569]">
                      Tél. : {student.telephone || entityConfig.telephone}
                    </div>
                  </div>
                  <div className="shrink-0 text-center">
                    <QrCodeSvg value={`VERIF-CARTE-${student.codeEtudiant}`} size={76} />
                    <div className="font-mono-tabular mt-1 text-[8px] text-[#64748B]">
                      VERIF-CARTE-{student.codeEtudiant}
                    </div>
                  </div>
                </div>
                <div className="mt-4 border-t border-slate-200 pt-2 text-[10px] italic text-[#64748B]">
                  En cas de perte, prière de rapporter ce badge au Bureau du Registraire ({entityConfig.adresse}).
                </div>
              </div>
            </div>
          </div>
        )}

        {mode === 'PALMARES' && (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="font-serif-official text-lg font-bold text-[#14307A] uppercase">
                {listTitle || 'Palmarès officiel & Tableau d’honneur'}
              </h2>
              <p className="text-xs text-[#475569]">
                Classement académique par moyenne pondérée et GPA (/4.00) ·{' '}
                <strong className="font-mono-tabular">{palmaresRows.length}</strong> lauréat(s)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse border border-slate-300 text-xs">
                <thead className="bg-[#14307A] text-white">
                  <tr>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-center">Rang</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Code</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Nom & Prénom</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Programme</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-right">Moyenne</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-right">GPA</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Mention</th>
                  </tr>
                </thead>
                <tbody>
                  {palmaresRows.slice(0, 40).map((row, idx) => (
                    <tr key={row.student.id} className="even:bg-slate-50">
                      <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 text-center font-bold text-[#14307A]">
                        #{idx + 1}
                      </td>
                      <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5">
                        {row.student.codeEtudiant}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                        {row.student.nom} {row.student.prenom}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5">
                        {row.programName}
                      </td>
                      <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                        {row.moyenne.toFixed(2)}
                      </td>
                      <td className="font-mono-tabular border border-slate-300 px-2.5 py-1.5 text-right font-bold text-[#0E9F6E]">
                        {row.gpa.toFixed(2)}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5">{row.mention}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pied de page et signatures officielles */}
        <footer className="mt-8 space-y-4 border-t border-slate-200 pt-6 text-xs text-[#475569]">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
            <div>
              <div className="font-semibold text-[#0F172A]">Le Registraire de l’entité</div>
              <div className="mt-8 border-t border-dotted border-slate-400 pt-1">
                {entityConfig.registraireEntite}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="font-semibold text-[#0F172A]">
                Direction du Bureau du Registraire (DReg) · Décanat
              </div>
              <div className="mt-8 border-t border-dotted border-slate-400 pt-1">
                {entityConfig.doyen}
              </div>
            </div>
          </div>
          {entityConfig.piedPageActes && (
            <div className="border-t border-slate-100 pt-2.5 text-center text-[10px] text-[#64748B]">
              {entityConfig.piedPageActes}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};
