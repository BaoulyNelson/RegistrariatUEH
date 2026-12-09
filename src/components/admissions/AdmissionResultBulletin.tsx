import React from 'react';
import { Printer, Sliders } from 'lucide-react';
import { ADMISSION_PASS_THRESHOLD } from '../../data/admissionRefData';
import {
  AdmissionApplication,
  AdmissionCandidateProfile,
  EntityConfig,
  PlatformConfig,
} from '../../types/academic';
import { EntityLogoMark, OfficialSealSvg } from '../ui/OfficialGraphics';

export interface BulletinLabels {
  bulletinTitle?: string;
  filePrefix?: string;
  campaignLabel?: string;
  candidateLabel?: string;
  idLabel?: string;
  programLabel?: string;
  shiftRoomLabel?: string;
  roomPending?: string;
  subjectCol?: string;
  coefCol?: string;
  rawScoreCol?: string;
  equiv100Col?: string;
  weightedPtsCol?: string;
  remarkCol?: string;
  totalsLabel?: string;
  thresholdLabel?: string;
  dynamicCutoffLabel?: string;
  rankLabel?: string;
  quotaLabel?: string;
  tieEquityNote?: string;
  rankingStatusOfficial?: string;
  rankingStatusProvisional?: string;
  weightedAverageLabel?: string;
  juryDecisionLabel?: string;
  admittedLabel?: string;
  deferredLabel?: string;
  pendingNotesLabel?: string;
  emptyNotesMsg?: string;
  publishedOn?: (dateStr: string) => string;
  draftStatusLabel?: string;
  printBtnLabel?: string;
  editScoresLabel?: string;
  enterScoresLabel?: string;
  remarks?: {
    veryGood: string;
    good: string;
    pass: string;
    fail: string;
  };
  footerNote?: string;
  signatoryLabel?: string;
}

interface CarryoverSubjectNotice {
  code: string;
  titre: string;
  moyenne: number;
  sourceCode: string;
}

interface AdmissionResultBulletinProps {
  application: AdmissionApplication;
  candidateName: string;
  candidateIdentifier?: string;
  candidateProfile?: AdmissionCandidateProfile;
  entityConfig?: EntityConfig;
  platformConfig: PlatformConfig;
  variant?: 'screen' | 'print';
  canEditResult?: boolean;
  onPrintA4?: () => void;
  onEditScores?: () => void;
  labels?: BulletinLabels;
  passThreshold?: number;
  carryoverSubjects?: CarryoverSubjectNotice[];
}

function getScoreRemark(
  scoreOn100: number,
  threshold: number,
  remarks?: BulletinLabels['remarks']
): { text: string; toneClass: string } {
  const dict = remarks || {
    veryGood: 'Très bien',
    good: 'Bien',
    pass: 'Passable',
    fail: 'Insuffisant',
  };
  if (scoreOn100 >= 80) {
    return { text: dict.veryGood, toneClass: 'text-[#0E9F6E] dark:text-emerald-400' };
  }
  if (scoreOn100 >= 70) {
    return { text: dict.good, toneClass: 'text-[#14307A] dark:text-blue-400' };
  }
  if (scoreOn100 >= threshold) {
    return { text: dict.pass, toneClass: 'text-[#0F172A] dark:text-slate-200' };
  }
  return { text: dict.fail, toneClass: 'text-[#C8102E] dark:text-rose-400' };
}

export const AdmissionResultBulletin: React.FC<AdmissionResultBulletinProps> = ({
  application,
  candidateName,
  candidateIdentifier,
  candidateProfile,
  entityConfig,
  platformConfig,
  variant = 'screen',
  canEditResult = false,
  onPrintA4,
  onEditScores,
  labels,
  passThreshold = ADMISSION_PASS_THRESHOLD,
  carryoverSubjects = [],
}) => {
  const isPrint = variant === 'print';
  const res = application.resultat;
  const sigle = entityConfig?.sigle || application.entityId;
  const resolvedId =
    candidateIdentifier ||
    candidateProfile?.nif ||
    candidateProfile?.ninu ||
    '—';

  const txt = {
    bulletinTitle:
      labels?.bulletinTitle ||
      "Bulletin de résultats — Concours d'admission",
    filePrefix: labels?.filePrefix || 'Dossier #',
    campaignLabel: labels?.campaignLabel || 'Campagne',
    candidateLabel: labels?.candidateLabel || 'Candidat(e)',
    idLabel: labels?.idLabel || 'NIF / CIN',
    programLabel: labels?.programLabel || 'Option / Filière',
    shiftRoomLabel: labels?.shiftRoomLabel || 'Vacation & Salle',
    roomPending: labels?.roomPending || 'Salle non affectée',
    subjectCol: labels?.subjectCol || 'Épreuve / Matière',
    coefCol: labels?.coefCol || 'Coef.',
    rawScoreCol: labels?.rawScoreCol || 'Note obtenue',
    equiv100Col: labels?.equiv100Col || 'Ramenée /100',
    weightedPtsCol: labels?.weightedPtsCol || 'Points pondérés',
    remarkCol: labels?.remarkCol || 'Appréciation',
    totalsLabel: labels?.totalsLabel || 'Total pondéré',
    thresholdLabel: labels?.thresholdLabel || 'Seuil',
    dynamicCutoffLabel: labels?.dynamicCutoffLabel || 'Barre dynamique',
    rankLabel: labels?.rankLabel || 'Rang',
    quotaLabel: labels?.quotaLabel || 'Quota',
    tieEquityNote:
      labels?.tieEquityNote ||
      'Retenu(e) par équité — ex æquo à la barre d’admission',
    rankingStatusOfficial:
      labels?.rankingStatusOfficial || 'Liste officielle arrêtée',
    rankingStatusProvisional:
      labels?.rankingStatusProvisional || 'Classement provisoire',
    weightedAverageLabel:
      labels?.weightedAverageLabel || 'Moyenne générale',
    juryDecisionLabel: labels?.juryDecisionLabel || 'Décision',
    admittedLabel: labels?.admittedLabel || 'ADMIS(E)',
    deferredLabel: labels?.deferredLabel || 'ÉCHOUÉ(E)',
    pendingNotesLabel:
      labels?.pendingNotesLabel || 'Notes en attente de saisie',
    emptyNotesMsg:
      labels?.emptyNotesMsg ||
      'Aucune note d’épreuve n’a encore été enregistrée pour ce dossier.',
    publishedOn:
      labels?.publishedOn || ((d: string) => `Publié le ${d}`),
    draftStatusLabel:
      labels?.draftStatusLabel || 'Brouillon interne (non publié)',
    printBtnLabel: labels?.printBtnLabel || 'Bulletin A4 / PDF',
    editScoresLabel: labels?.editScoresLabel || 'Modifier les notes',
    enterScoresLabel: labels?.enterScoresLabel || 'Saisir les notes',
    footerNote:
      labels?.footerNote ||
      `Document généré par GP7 Web · Portail unifié Concours & Admissions UEH · Soumis le ${application.dateInscription}`,
    signatoryLabel:
      labels?.signatoryLabel ||
      "Direction de l'entité / Registrariat UEH",
  };

  const effectiveCutoff =
    res?.barreAdmission !== undefined
      ? res.barreAdmission
      : entityConfig?.seuilMinimalAdmission && entityConfig.seuilMinimalAdmission > 0
        ? entityConfig.seuilMinimalAdmission
        : passThreshold;
  const activeCutoffLabel =
    res?.barreAdmission !== undefined ? txt.dynamicCutoffLabel : txt.thresholdLabel;
  const effectiveQuota =
    res?.quotaApplique ?? entityConfig?.quotaPlacesAdmission ?? 60;

  const rows = (res?.epreuves || []).map((ep) => {
    const bareme = Number(ep.bareme) || 100;
    const note = Number(ep.note) || 0;
    const coef = Number(ep.coefficient) || 1;
    const equiv100 = bareme > 0 ? (note / bareme) * 100 : 0;
    const weightedObtained = equiv100 * coef;
    const weightedMax = 100 * coef;
    return {
      ...ep,
      bareme,
      note,
      coef,
      equiv100,
      weightedObtained,
      weightedMax,
      remark: getScoreRemark(equiv100, effectiveCutoff, labels?.remarks),
    };
  });

  const totalCoef = rows.reduce((acc, r) => acc + r.coef, 0);
  const totalObtained = rows.reduce((acc, r) => acc + r.weightedObtained, 0);
  const totalPossible = rows.reduce((acc, r) => acc + r.weightedMax, 0);

  const containerClass = isPrint
    ? 'print-only-sheet relative mx-auto w-full max-w-[760px] rounded-lg border border-slate-300 bg-white p-6 text-[#0F172A] sm:p-8'
    : 'rounded-xl border border-[#E3E8EF] bg-white text-[#0F172A] dark:border-slate-800 dark:bg-[#11192C] dark:text-slate-100';

  return (
    <article className={containerClass}>
      {/* En-tête officiel du bulletin */}
      <header
        className={`flex flex-wrap items-start justify-between gap-4 ${
          isPrint
            ? 'border-b-2 border-[#14307A] pb-4'
            : 'border-b border-[#E3E8EF] px-5 py-4 dark:border-slate-800'
        }`}
      >
        <div className="flex items-start gap-3">
          {platformConfig.logoPlateformeDataUrl ? (
            <img
              src={platformConfig.logoPlateformeDataUrl}
              alt={platformConfig.nomInstitution}
              className={`${
                isPrint ? 'h-14 w-14' : 'h-11 w-11'
              } shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1`}
            />
          ) : (
            <OfficialSealSvg
              className={isPrint ? 'h-14 w-14 shrink-0' : 'h-11 w-11 shrink-0'}
            />
          )}
          <div className="min-w-0">
            <div
              className={`text-[11px] font-semibold tracking-wide uppercase ${
                isPrint ? 'text-[#64748B]' : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              {platformConfig.nomInstitution} · {sigle}
              {entityConfig?.nomComplet ? ` — ${entityConfig.nomComplet}` : ''}
            </div>
            <h3
              className={`mt-0.5 font-display font-bold ${
                isPrint
                  ? 'text-base text-[#14307A]'
                  : 'text-sm text-[#0F172A] dark:text-white'
              }`}
            >
              {txt.bulletinTitle}
            </h3>
            <div
              className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${
                isPrint ? 'text-[#475569]' : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                {txt.filePrefix}
                {application.numeroDossier}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {txt.campaignLabel} {application.anneeAcademique}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {res
                  ? res.publie
                    ? txt.publishedOn(
                        res.datePublication || application.dateInscription
                      )
                    : txt.draftStatusLabel
                  : txt.pendingNotesLabel}
              </span>
              {res && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      res.statutClassement === 'OFFICIEL' && res.publie
                        ? 'text-[#0E9F6E] dark:text-emerald-400'
                        : 'text-[#B45309] dark:text-amber-300'
                    }`}
                  >
                    {res.statutClassement === 'OFFICIEL' && res.publie
                      ? txt.rankingStatusOfficial
                      : txt.rankingStatusProvisional}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {res ? (
            <div className="text-right">
              <div
                className={`font-display text-xl font-extrabold tabular-nums ${
                  res.admis
                    ? isPrint
                      ? 'text-[#0E9F6E]'
                      : 'text-[#0E9F6E] dark:text-emerald-400'
                    : isPrint
                      ? 'text-[#C8102E]'
                      : 'text-[#C8102E] dark:text-rose-400'
                }`}
              >
                {res.moyenne.toFixed(2)} / 100
              </div>
              <div
                className={`text-[11px] font-bold tracking-wide uppercase ${
                  res.admis
                    ? isPrint
                      ? 'text-[#0E9F6E]'
                      : 'text-[#0E9F6E] dark:text-emerald-400'
                    : isPrint
                      ? 'text-[#C8102E]'
                      : 'text-[#C8102E] dark:text-rose-400'
                }`}
              >
                {res.admis ? txt.admittedLabel : txt.deferredLabel}
              </div>
            </div>
          ) : (
            <div className="text-right text-xs font-medium text-[#64748B] dark:text-slate-400">
              {txt.pendingNotesLabel}
            </div>
          )}
          <EntityLogoMark
            sigle={sigle}
            nomComplet={entityConfig?.nomComplet}
            logoDataUrl={entityConfig?.logoDataUrl}
            accentColor={entityConfig?.couleurAccent}
            className={isPrint ? 'h-14 w-14' : 'h-11 w-11'}
          />
        </div>
      </header>

      {/* Cartouche identité candidat */}
      <dl
        className={`grid grid-cols-1 gap-x-6 gap-y-2 border-b text-xs sm:grid-cols-2 lg:grid-cols-4 ${
          isPrint
            ? 'border-[#E3E8EF] bg-[#F8FAFC] px-4 py-3 mt-4 rounded-md border'
            : 'border-[#E3E8EF] bg-[#F8FAFC]/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/40'
        }`}
      >
        <div>
          <dt className="text-[11px] text-[#64748B] dark:text-slate-400">
            {txt.candidateLabel}
          </dt>
          <dd className="font-bold text-[#0F172A] dark:text-white">
            {candidateName}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-[#64748B] dark:text-slate-400">
            {txt.idLabel}
          </dt>
          <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
            {resolvedId}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-[#64748B] dark:text-slate-400">
            {txt.programLabel}
          </dt>
          <dd className="font-semibold text-[#0F172A] dark:text-slate-200">
            {application.optionNom}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-[#64748B] dark:text-slate-400">
            {txt.shiftRoomLabel}
          </dt>
          <dd className="font-semibold text-[#0F172A] dark:text-slate-200">
            {application.horaire} · {application.salleNom || txt.roomPending}
          </dd>
        </div>
      </dl>

      {/* Tableau officiel des notes par épreuve */}
      <div className={isPrint ? 'mt-4 overflow-x-auto' : 'overflow-x-auto'}>
        <table
          className={`w-full border-collapse text-left text-xs ${
            isPrint ? 'border border-[#CBD5E1]' : ''
          }`}
        >
          <thead>
            <tr
              className={
                isPrint
                  ? 'border-b border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]'
                  : 'border-b border-[#E3E8EF] bg-[#F8FAFC] text-[#475569] dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300'
              }
            >
              <th className="px-4 py-2.5 font-semibold">{txt.subjectCol}</th>
              <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">
                {txt.coefCol}
              </th>
              <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                {txt.rawScoreCol}
              </th>
              <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                {txt.equiv100Col}
              </th>
              <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                {txt.weightedPtsCol}
              </th>
              <th className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">
                {txt.remarkCol}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-6 text-center text-xs text-[#64748B] dark:text-slate-400"
                >
                  {txt.emptyNotesMsg}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className={
                    isPrint
                      ? ''
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                  }
                >
                  <td className="px-4 py-2.5 font-medium text-[#0F172A] dark:text-slate-100">
                    {row.matiere}
                  </td>
                  <td className="font-mono-tabular px-3 py-2.5 text-center text-[#334155] dark:text-slate-300">
                    {row.coef}
                  </td>
                  <td className="font-mono-tabular px-3 py-2.5 text-right font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">
                    {row.note} / {row.bareme}
                  </td>
                  <td className="font-mono-tabular px-3 py-2.5 text-right text-[#334155] dark:text-slate-300 whitespace-nowrap">
                    {row.equiv100.toFixed(2)} / 100
                  </td>
                  <td className="font-mono-tabular px-3 py-2.5 text-right font-semibold text-[#14307A] dark:text-blue-300 whitespace-nowrap">
                    {row.weightedObtained.toFixed(1)} / {row.weightedMax}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-semibold whitespace-nowrap ${
                      isPrint
                        ? row.equiv100 >= effectiveCutoff
                          ? 'text-[#0E9F6E]'
                          : 'text-[#C8102E]'
                        : row.remark.toneClass
                    }`}
                  >
                    {row.remark.text}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {res && rows.length > 0 && (
            <tfoot>
              <tr
                className={
                  isPrint
                    ? 'border-t-2 border-[#CBD5E1] bg-[#F8FAFC] font-bold text-[#0F172A]'
                    : 'border-t-2 border-[#E3E8EF] bg-[#F8FAFC] font-bold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900/60 dark:text-white'
                }
              >
                <td className="px-4 py-2.5">{txt.totalsLabel}</td>
                <td className="font-mono-tabular px-3 py-2.5 text-center">
                  {totalCoef}
                </td>
                <td className="px-3 py-2.5 text-right text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  {activeCutoffLabel} : {effectiveCutoff.toFixed(2)}/100
                </td>
                <td className="font-mono-tabular px-3 py-2.5 text-right whitespace-nowrap">
                  {res.moyenne.toFixed(2)} / 100
                </td>
                <td className="font-mono-tabular px-3 py-2.5 text-right text-[#14307A] dark:text-blue-300 whitespace-nowrap">
                  {totalObtained.toFixed(1)} / {totalPossible}
                </td>
                <td
                  className={`px-4 py-2.5 text-right whitespace-nowrap ${
                    res.admis
                      ? isPrint
                        ? 'text-[#0E9F6E]'
                        : 'text-[#0E9F6E] dark:text-emerald-400'
                      : isPrint
                        ? 'text-[#C8102E]'
                        : 'text-[#C8102E] dark:text-rose-400'
                  }`}
                >
                  {res.admis ? txt.admittedLabel : txt.deferredLabel}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {res && ((res.admis && res.retenuParExAequo) || (!res.admis && res.motifNonAdmission)) && (
        <div
          className={
            res.admis
              ? isPrint
                ? 'mt-3 rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-xs text-[#14307A]'
                : 'border-t border-[#E3E8EF] bg-blue-50/50 px-5 py-2.5 text-xs text-[#14307A] dark:border-slate-800 dark:bg-blue-950/20 dark:text-blue-300'
              : isPrint
                ? 'mt-3 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-xs text-[#C8102E]'
                : 'border-t border-[#E3E8EF] bg-red-50/50 px-5 py-2.5 text-xs text-[#C8102E] dark:border-slate-800 dark:bg-rose-950/20 dark:text-rose-300'
          }
        >
          <strong>{res.admis ? txt.tieEquityNote : res.motifNonAdmission}</strong>
        </div>
      )}

      {res?.admis && carryoverSubjects.length > 0 && (
        <div
          className={
            isPrint
              ? 'mt-4 rounded-md border border-[#14307A]/25 bg-[#F8FAFC] px-4 py-3 text-xs'
              : 'border-t border-[#E3E8EF] bg-[#E8EEFB]/40 px-5 py-3 text-xs dark:border-slate-800 dark:bg-blue-950/20'
          }
        >
          <div className="font-bold text-[#14307A] dark:text-blue-300">
            Report propédeutique UEH — {carryoverSubjects.length} matière(s) déjà réussie(s) conservée(s)
          </div>
          <p className="mt-0.5 text-[11px] text-[#475569] dark:text-slate-300">
            Suite à une année préparatoire/propédeutique antérieure non validée dans cette entité, le candidat est dispensé de repasser les matières ci-dessous lors de sa réimmatriculation :
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {carryoverSubjects.map((item) => (
              <div
                key={`${item.code}-${item.sourceCode}`}
                className="flex items-center justify-between gap-2 rounded border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-900/60"
              >
                <span className="truncate font-medium text-[#0F172A] dark:text-slate-100">
                  <strong className="font-mono-tabular text-[#14307A] dark:text-blue-300">
                    {item.code}
                  </strong>{' '}
                  — {item.titre}
                </span>
                <span className="font-mono-tabular shrink-0 font-bold text-[#0E9F6E] dark:text-emerald-400">
                  {item.moyenne.toFixed(2)}/100
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pied du bulletin : synthèse décision ou signature / actions */}
      {isPrint ? (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E3E8EF] bg-[#F8FAFC] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                <span className="text-[#64748B]">{txt.weightedAverageLabel} : </span>
                <strong className="font-mono-tabular text-[#0F172A]">
                  {res ? `${res.moyenne.toFixed(2)} / 100` : '—'}
                </strong>
              </span>
              {res?.rang && (
                <span>
                  <span className="text-[#64748B]">{txt.rankLabel} : </span>
                  <strong className="font-mono-tabular text-[#0F172A]">
                    {res.rang} / {res.totalClasses || '—'}
                  </strong>
                </span>
              )}
              <span>
                <span className="text-[#64748B]">{txt.quotaLabel} : </span>
                <strong className="font-mono-tabular text-[#0F172A]">
                  {effectiveQuota}
                </strong>
              </span>
              <span className="text-[#64748B]">
                ({activeCutoffLabel} : {effectiveCutoff.toFixed(2)}/100)
              </span>
            </div>
            <div>
              <span className="text-[#64748B]">{txt.juryDecisionLabel} : </span>
              <strong
                className={
                  res?.admis ? 'text-[#0E9F6E]' : 'text-[#C8102E]'
                }
              >
                {res
                  ? res.admis
                    ? txt.admittedLabel
                    : txt.deferredLabel
                  : txt.pendingNotesLabel}
              </strong>
            </div>
          </div>

          <div className="flex items-end justify-between border-t border-slate-200 pt-4 text-[11px] text-[#64748B]">
            <span>{txt.footerNote}</span>
            <span className="font-semibold text-[#334155]">
              {txt.signatoryLabel}
            </span>
          </div>
        </div>
      ) : (
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8EF] px-5 py-3 text-xs dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#475569] dark:text-slate-300">
            <span>
              {txt.weightedAverageLabel} :{' '}
              <strong className="font-mono-tabular text-[#0F172A] dark:text-white">
                {res ? `${res.moyenne.toFixed(2)} / 100` : '—'}
              </strong>
            </span>
            {res?.rang && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {txt.rankLabel} :{' '}
                  <strong className="font-mono-tabular text-[#0F172A] dark:text-white">
                    {res.rang} / {res.totalClasses || '—'}
                  </strong>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              {txt.quotaLabel} :{' '}
              <strong className="font-mono-tabular">{effectiveQuota}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {activeCutoffLabel} :{' '}
              <strong className="font-mono-tabular">
                {effectiveCutoff.toFixed(2)} / 100
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {txt.juryDecisionLabel} :{' '}
              <strong
                className={
                  res
                    ? res.admis
                      ? 'text-[#0E9F6E] dark:text-emerald-400'
                      : 'text-[#C8102E] dark:text-rose-400'
                    : 'text-[#64748B] dark:text-slate-400'
                }
              >
                {res
                  ? res.admis
                    ? txt.admittedLabel
                    : txt.deferredLabel
                  : txt.pendingNotesLabel}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {res && onPrintA4 && (
              <button
                type="button"
                onClick={onPrintA4}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <Printer className="h-3.5 w-3.5" />
                {txt.printBtnLabel}
              </button>
            )}
            {canEditResult && onEditScores && (
              <button
                type="button"
                onClick={onEditScores}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Sliders className="h-3.5 w-3.5" />
                {res ? txt.editScoresLabel : txt.enterScoresLabel}
              </button>
            )}
          </div>
        </footer>
      )}
    </article>
  );
};
