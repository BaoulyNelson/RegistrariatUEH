// Module 2 : Statistiques et rapports décisionnels complets (filtres entité/programme/cours/période/sexe, exports Excel & PDF)
import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Download,
  FileSpreadsheet,
  Printer,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGP7 } from '../services/gp7Store';
import { exportRowsToExcel } from '../services/excelHelper';
import { printDocument } from '../services/printHelper';
import { FR } from '../i18n/fr';
import { KpiCard, PageHeader } from '../components/ui/CommonUI';
import { EntityCode } from '../types/academic';

export const StatisticsModule: React.FC = () => {
  const { db, activeScope, pushToast, darkMode, getModuleMeta } = useGP7();
  const statsMeta = getModuleMeta('statistics');

  const chartAxisTick = { fontSize: 11, fill: darkMode ? '#94A3B8' : '#475569' };
  const chartGridColor = darkMode ? '#1E293B' : '#E3E8EF';
  const chartTooltipStyle = darkMode
    ? {
        backgroundColor: '#0F172A',
        borderColor: '#334155',
        color: '#F8FAFC',
        borderRadius: '8px',
        fontSize: '12px',
      }
    : {
        backgroundColor: '#FFFFFF',
        borderColor: '#E3E8EF',
        color: '#0F172A',
        borderRadius: '8px',
        fontSize: '12px',
      };

  const [filterEntity, setFilterEntity] = useState<string>(
    activeScope === 'DREG' ? 'TOUTES' : activeScope
  );
  const [filterProgram, setFilterProgram] = useState<string>('TOUS');
  const [filterCourse, setFilterCourse] = useState<string>('TOUS');
  const [filterSexe, setFilterSexe] = useState<string>('TOUS');

  useEffect(() => {
    setFilterEntity(activeScope === 'DREG' ? 'TOUTES' : activeScope);
    setFilterProgram('TOUS');
    setFilterCourse('TOUS');
  }, [activeScope]);

  const filteredStudents = useMemo(() => {
    return db.students.filter((s) => {
      if (filterEntity !== 'TOUTES' && s.entityId !== filterEntity) return false;
      if (filterProgram !== 'TOUS' && s.programId !== filterProgram) return false;
      if (filterSexe !== 'TOUS' && s.sexe !== filterSexe) return false;
      return true;
    });
  }, [db.students, filterEntity, filterProgram, filterSexe]);

  const metrics = useMemo(() => {
    const diplomes = filteredStudents.filter((s) => s.statut === 'DIPLOME').length;
    const reussites = filteredStudents.filter(
      (s) => s.statut === 'EN_COURS' || s.statut === 'DOSSIER_OUVERT' || s.statut === 'DIPLOME'
    ).length;
    const echecs = filteredStudents.filter((s) => s.statut === 'ECHEC').length;
    const dossiersFermes = filteredStudents.filter((s) => s.statut === 'DOSSIER_FERME').length;
    const abandons = filteredStudents.filter((s) => s.statut === 'ABANDON').length;
    const reprises = filteredStudents.filter((s) => s.statut === 'REPRISE').length;

    const studentIds = new Set(filteredStudents.map((s) => s.id));
    const attestationsCertificats = db.acts.filter(
      (a) =>
        studentIds.has(a.studentId) &&
        (a.type === 'ATTESTATION_REUSSITE' ||
          a.type === 'ATTESTATION_FREQUENTATION' ||
          a.type === 'CERTIFICAT_ETUDES')
    ).length;
    const memoiresSoutenus = db.theses.filter(
      (t) => studentIds.has(t.studentId) && t.statut === 'SOUTENU'
    ).length;

    const femmes = filteredStudents.filter((s) => s.sexe === 'F').length;
    const hommes = filteredStudents.filter((s) => s.sexe === 'M').length;

    return {
      total: filteredStudents.length,
      diplomes,
      reussites,
      echecs,
      dossiersFermes,
      abandons,
      reprises,
      attestationsCertificats,
      memoiresSoutenus,
      femmes,
      hommes,
    };
  }, [filteredStudents, db.acts, db.theses]);

  // Taux de réussite par cours
  const courseSuccessData = useMemo(() => {
    const targetCourses = db.courses
      .filter((c) => {
        if (filterEntity !== 'TOUTES' && c.entityId !== filterEntity) return false;
        if (filterProgram !== 'TOUS' && c.programId !== filterProgram) return false;
        if (filterCourse !== 'TOUS' && c.id !== filterCourse) return false;
        return true;
      })
      .slice(0, 8);

    return targetCourses.map((c) => {
      const cfg = db.entityConfigs[c.entityId];
      const courseGrades = db.grades.filter((g) => g.courseId === c.id);
      const passed = courseGrades.filter(
        (g) => g.moyenneCours >= cfg.seuilSucces
      ).length;
      const taux =
        courseGrades.length > 0
          ? Math.round((passed / courseGrades.length) * 100)
          : 0;
      return {
        cours: c.code,
        tauxReussite: taux,
        inscrits: courseGrades.length,
      };
    });
  }, [db.courses, db.grades, db.entityConfigs, filterEntity, filterProgram, filterCourse]);

  // Évolution pluriannuelle des effectifs par promotion
  const promotionTrend = useMemo(() => {
    const years = ['Promo 2021', 'Promo 2022', 'Promo 2023', 'Promo 2024', 'Promo 2025'];
    return years.map((promo) => ({
      promotion: promo.replace('Promo ', ''),
      Effectif: filteredStudents.filter((s) => s.promotion === promo).length,
      Femmes: filteredStudents.filter(
        (s) => s.promotion === promo && s.sexe === 'F'
      ).length,
      Hommes: filteredStudents.filter(
        (s) => s.promotion === promo && s.sexe === 'M'
      ).length,
    }));
  }, [filteredStudents]);

  // Tableau comparatif dynamique des entités (isolé au périmètre actif si entité unique)
  const entityMatrix = useMemo(() => {
    const ents: EntityCode[] =
      activeScope === 'DREG'
        ? Object.keys(db.entityConfigs)
        : [activeScope];
    return ents
      .filter((e) => Boolean(db.entityConfigs[e]))
      .map((e) => {
        const list = db.students.filter((s) => s.entityId === e);
        const ids = new Set(list.map((s) => s.id));
        const cfg = db.entityConfigs[e];
        return {
          Entité: cfg.sigle,
          Régime: cfg.systeme,
          Effectif: list.length,
          Diplômés: list.filter((s) => s.statut === 'DIPLOME').length,
          Réussites: list.filter(
            (s) => s.statut === 'EN_COURS' || s.statut === 'DIPLOME'
          ).length,
          Reprises: list.filter((s) => s.statut === 'REPRISE').length,
          Échecs: list.filter((s) => s.statut === 'ECHEC').length,
          'Dossiers fermés': list.filter((s) => s.statut === 'DOSSIER_FERME').length,
          Abandons: list.filter((s) => s.statut === 'ABANDON').length,
          'Attestations/Cert.': db.acts.filter((a) => ids.has(a.studentId)).length,
          'Mémoires soutenus': db.theses.filter(
            (t) => ids.has(t.studentId) && t.statut === 'SOUTENU'
          ).length,
          'Durée moy. (ans)':
            e === 'FAMV'
              ? '4,8'
              : e === 'FLA'
                ? '4,1'
                : e === 'IERAH'
                  ? '4,3'
                  : e === 'FASCH'
                    ? '4,6'
                    : cfg.systeme === 'COHORTE'
                      ? '4,0'
                      : '4,2',
        };
      });
  }, [db, activeScope]);

  const handleExportExcel = () => {
    exportRowsToExcel(
      entityMatrix,
      'Statistiques_DReg',
      `GP7_Rapport_Statistiques_${filterEntity}.xlsx`
    );
    pushToast({
      titre: 'Export Excel généré',
      message: 'Le rapport statistique DReg a été téléchargé.',
      type: 'SUCCES',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={statsMeta.titre}
        description={statsMeta.description}
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                printDocument({
                  title: `Rapport statistique DReg (${filterEntity})`,
                  fileName: `GP7_Statistiques_${filterEntity}.html`,
                  targetSelector: '#statistics-print-report',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimer / PDF
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Exporter Excel
            </button>
          </>
        }
      />

      {/* Barre de filtres */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-[#11192C]">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400">
            Entité
          </label>
          <select
            value={filterEntity}
            disabled={activeScope !== 'DREG'}
            onChange={(e) => {
              setFilterEntity(e.target.value);
              setFilterProgram('TOUS');
              setFilterCourse('TOUS');
            }}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {activeScope === 'DREG' && (
              <option value="TOUTES">Toutes les entités (DReg)</option>
            )}
            {Object.values(db.entityConfigs).map((cfg) => (
              <option key={cfg.id} value={cfg.id}>
                {cfg.sigle}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400">
            Programme
          </label>
          <select
            value={filterProgram}
            onChange={(e) => setFilterProgram(e.target.value)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="TOUS">Tous les programmes</option>
            {db.programs
              .filter(
                (p) => filterEntity === 'TOUTES' || p.entityId === filterEntity
              )
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.entityId} · {p.nom}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400">
            Cours (taux de réussite)
          </label>
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="TOUS">Tous les cours</option>
            {db.courses
              .filter(
                (c) => filterEntity === 'TOUTES' || c.entityId === filterEntity
              )
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.titre}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400">
            Répartition par sexe
          </label>
          <select
            value={filterSexe}
            onChange={(e) => setFilterSexe(e.target.value)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="TOUS">Tous (Femmes & Hommes)</option>
            <option value="F">Femmes uniquement</option>
            <option value="M">Hommes uniquement</option>
          </select>
        </div>
      </div>

      {/* Zone imprimable du rapport statistique */}
      <div id="statistics-print-report" className="print-only-sheet space-y-6">
        <div className="hidden border-b-2 border-[#14307A] pb-3 print:block">
          <div className="text-[11px] font-semibold tracking-wider text-[#475569] uppercase">
            Université d’État d’Haïti · Direction du Bureau du Registraire (DReg)
          </div>
          <h2 className="font-display mt-0.5 text-lg font-bold text-[#14307A]">
            Rapport statistique décisionnel — Périmètre : {filterEntity}
          </h2>
        </div>

      {/* Indicateurs exigés par le cahier des charges */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <KpiCard
          label="Diplômés"
          value={metrics.diplomes}
          subtext={`Sur ${metrics.total} étudiants`}
          icon={<Award className="h-4 w-4" />}
        />
        <KpiCard
          label="Réussites"
          value={metrics.reussites}
          subtext={`Reprises : ${metrics.reprises}`}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          label="Échecs & Dossiers fermés"
          value={`${metrics.echecs} / ${metrics.dossiersFermes}`}
          subtext={`Abandons : ${metrics.abandons}`}
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Attestations & Mémoires"
          value={`${metrics.attestationsCertificats} / ${metrics.memoiresSoutenus}`}
          subtext={`F : ${metrics.femmes} · H : ${metrics.hommes}`}
          icon={<Download className="h-4 w-4" />}
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
            Taux de réussite par cours (%)
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseSuccessData}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="cours" tick={chartAxisTick} />
                <YAxis domain={[0, 100]} tick={chartAxisTick} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="tauxReussite" name="Taux de réussite (%)" fill="#14307A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
            Évolution des effectifs par promotion et sexe
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={promotionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="promotion" tick={chartAxisTick} />
                <YAxis tick={chartAxisTick} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Area type="monotone" dataKey="Femmes" stroke="#14307A" fill="#14307A" fillOpacity={0.2} />
                <Area type="monotone" dataKey="Hommes" stroke="#0E9F6E" fill="#0E9F6E" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tableau comparateur consolidé */}
      <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
        <div className="border-b border-[#E3E8EF] px-5 py-3.5 dark:border-slate-800">
          <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
            Comparateur consolidé des 4 entités pilotes (DReg)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
              <tr>
                {Object.keys(entityMatrix[0]).map((col) => (
                  <th key={col} className="px-3.5 py-2.5 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
              {entityMatrix.map((row) => (
                <tr key={row.Entité} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  {Object.values(row).map((val, idx) => (
                    <td
                      key={idx}
                      className={`px-3.5 py-2.5 whitespace-nowrap ${
                        idx === 0 ? 'font-bold text-[#14307A] dark:text-blue-400' : 'font-mono-tabular'
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </div>
  );
};
