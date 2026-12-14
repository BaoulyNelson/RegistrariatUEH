// Module Publications, Articles & Revue Académique (GP7 Web - UEH)
import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  MessageSquare,
  Newspaper,
  PenSquare,
  Plus,
  Send,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { FR } from '../i18n/fr';
import { AcademicArticle, EntityCode } from '../types/academic';
import {
  EmptyState,
  KpiCard,
  Modal,
  PageHeader,
  StatusBadge,
} from '../components/ui/CommonUI';

const CATEGORY_LABELS: Record<AcademicArticle['categorie'], string> = {
  RECHERCHE: 'Recherche scientifique',
  COLLOQUE: 'Colloque & Séminaire',
  NOTE_PEDAGOGIQUE: 'Note pédagogique',
  TRIBUNE: 'Tribune universitaire',
};

export const ArticlesModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    getModuleMeta,
    createAcademicArticle,
    toggleArticleStatus,
    addArticleComment,
  } = useGP7();

  const meta = getModuleMeta('articles');
  const isAuditor = activeRole === 'AUDITEUR';
  const editorialRole = currentUser.roleEditorial || 'LECTEUR';
  const canAuthor =
    !isAuditor &&
    (editorialRole === 'AUTEUR' ||
      editorialRole === 'EDITEUR' ||
      ['ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN'].includes(activeRole));
  const canPublish =
    !isAuditor &&
    (editorialRole === 'EDITEUR' ||
      ['ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN'].includes(activeRole));

  const [catFilter, setCatFilter] = useState<'TOUS' | AcademicArticle['categorie']>('TOUS');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || 'FAMV';

  // Modale rédaction
  const [writeOpen, setWriteOpen] = useState(false);
  const [artEntity, setArtEntity] = useState<EntityCode>(
    activeScope === 'DREG' ? firstEntityId : activeScope
  );
  const [artCategory, setArtCategory] = useState<AcademicArticle['categorie']>('RECHERCHE');
  const [artTitle, setArtTitle] = useState('');
  const [artSummary, setArtSummary] = useState('');
  const [artContent, setArtContent] = useState('');
  const [artStatus, setArtStatus] = useState<'BROUILLON' | 'PUBLIE'>('BROUILLON');

  useEffect(() => {
    if (activeScope !== 'DREG') {
      setArtEntity(activeScope);
    }
    setSelectedId(null);
  }, [activeScope]);

  const visibleArticles = useMemo(() => {
    return db.academicArticles
      .filter((a) => {
        if (
          currentUser.entityId !== 'DREG' &&
          a.entityId !== currentUser.entityId
        ) {
          return false;
        }
        if (activeScope !== 'DREG' && a.entityId !== activeScope) return false;
        if (a.statut === 'BROUILLON') {
          const isOwnDraft = a.auteurId === currentUser.id;
          if (!isOwnDraft && !canPublish) return false;
        }
        if (catFilter !== 'TOUS' && a.categorie !== catFilter) return false;
        return true;
      })
      .sort((a, b) => b.datePublication.localeCompare(a.datePublication));
  }, [
    db.academicArticles,
    currentUser.entityId,
    currentUser.id,
    activeScope,
    canPublish,
    catFilter,
  ]);

  const selectedArticle = useMemo(() => {
    if (!selectedId) return visibleArticles[0] || null;
    return visibleArticles.find((a) => a.id === selectedId) || visibleArticles[0] || null;
  }, [visibleArticles, selectedId]);

  const articleComments = useMemo(() => {
    if (!selectedArticle) return [];
    return db.articleComments.filter((c) => c.articleId === selectedArticle.id);
  }, [db.articleComments, selectedArticle]);

  const stats = useMemo(() => {
    const publishedCount = visibleArticles.filter((a) => a.statut === 'PUBLIE').length;
    const draftCount = visibleArticles.filter((a) => a.statut === 'BROUILLON').length;
    const totalViews = visibleArticles.reduce((acc, a) => acc + a.vues, 0);
    return { publishedCount, draftCount, totalViews };
  }, [visibleArticles]);

  const openWriteModal = () => {
    const defaultEnt: EntityCode =
      currentUser.entityId !== 'DREG'
        ? currentUser.entityId
        : activeScope !== 'DREG'
          ? activeScope
          : firstEntityId;
    setArtEntity(defaultEnt);
    setArtCategory('RECHERCHE');
    setArtTitle('');
    setArtSummary('');
    setArtContent('');
    setArtStatus(canPublish ? 'PUBLIE' : 'BROUILLON');
    setWriteOpen(true);
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createAcademicArticle({
      entityId: artEntity,
      titre: artTitle,
      categorie: artCategory,
      resume: artSummary,
      contenu: artContent,
      statut: canPublish ? artStatus : 'BROUILLON',
    });
    if (res.ok) {
      setWriteOpen(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedArticle || !commentText.trim()) return;
    const res = await addArticleComment(selectedArticle.id, commentText);
    if (res.ok) {
      setCommentText('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={meta.titre}
        description={meta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300">
              Statut éditorial :{' '}
              <strong className="text-[#14307A] dark:text-blue-300">
                {FR.rolesEditoriaux[editorialRole]}
              </strong>
            </span>
            {canAuthor && (
              <button
                type="button"
                onClick={openWriteModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
              >
                <Plus className="h-3.5 w-3.5" />
                Rédiger un article
              </button>
            )}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <KpiCard
          label="Articles publiés"
          value={stats.publishedCount}
          subtext="Disponibles dans la revue"
          icon={<Newspaper className="h-4 w-4" />}
        />
        <KpiCard
          label="Brouillons en révision"
          value={stats.draftCount}
          subtext="Soumis à validation éditoriale"
          icon={<PenSquare className="h-4 w-4" />}
        />
        <KpiCard
          label="Lectures cumulées"
          value={stats.totalViews}
          subtext="Consultations académiques"
          icon={<Eye className="h-4 w-4" />}
        />
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['TOUS', 'Toutes les rubriques'],
              ['RECHERCHE', 'Recherche'],
              ['COLLOQUE', 'Colloques'],
              ['NOTE_PEDAGOGIQUE', 'Notes pédagogiques'],
              ['TRIBUNE', 'Tribunes'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setCatFilter(val)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                catFilter === val
                  ? 'bg-[#14307A] text-white'
                  : 'border border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
          {visibleArticles.length} publication(s)
        </span>
      </div>

      {visibleArticles.length === 0 ? (
        <EmptyState
          icon={<Newspaper className="h-5 w-5" />}
          title="Aucun article dans cette rubrique"
          description="Sélectionnez une autre rubrique ou rédigez une nouvelle contribution académique."
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Liste des articles */}
          <div className="space-y-2.5 lg:col-span-5">
            {visibleArticles.map((art) => {
              const isSelected = selectedArticle?.id === art.id;
              const comCount = db.articleComments.filter(
                (c) => c.articleId === art.id
              ).length;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setSelectedId(art.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-[#14307A] bg-[#F4F7FC] dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-[#E3E8EF] bg-white hover:border-[#CBD5E1] dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wide text-[#14307A] uppercase dark:text-blue-400">
                      {art.entityId} · {CATEGORY_LABELS[art.categorie]}
                    </span>
                    <StatusBadge status={art.statut} />
                  </div>
                  <h3 className="font-serif-official mt-1.5 text-base font-bold text-[#0F172A] dark:text-white">
                    {art.titre}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#475569] dark:text-slate-400">
                    {art.resume}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E3E8EF] pt-2 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                    <span>{art.auteurNom}</span>
                    <span className="font-mono-tabular">
                      {art.datePublication} · {comCount} comm.
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Lecture éditoriale */}
          {selectedArticle && (
            <div className="space-y-5 rounded-xl border border-[#E3E8EF] bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#14307A] dark:text-blue-400">
                    {selectedArticle.entityId} · {CATEGORY_LABELS[selectedArticle.categorie]}
                  </div>
                  <h2 className="font-serif-official mt-1.5 text-2xl font-bold leading-snug text-[#0F172A] dark:text-white">
                    {selectedArticle.titre}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
                    <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                      Par {selectedArticle.auteurNom}
                    </span>
                    <span>·</span>
                    <span className="font-mono-tabular">{selectedArticle.datePublication}</span>
                    <span>·</span>
                    <span className="font-mono-tabular">{selectedArticle.vues} lectures</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={selectedArticle.statut} />
                  {canPublish && (
                    <button
                      type="button"
                      onClick={() => toggleArticleStatus(selectedArticle.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1222] dark:text-blue-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {selectedArticle.statut === 'PUBLIE' ? 'Repasser en brouillon' : 'Publier'}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs font-medium italic text-[#334155] dark:border-slate-800 dark:bg-[#0B1222] dark:text-slate-300">
                {selectedArticle.resume}
              </div>

              <article className="font-serif-official space-y-4 text-[15px] leading-relaxed text-[#0F172A] dark:text-slate-200">
                {selectedArticle.contenu.split('\n\n').map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </article>

              {/* Commentaires académiques */}
              <div className="space-y-4 border-t border-[#E3E8EF] pt-5 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Échanges et commentaires ({articleComments.length})
                  </h3>
                </div>

                {articleComments.length > 0 ? (
                  <div className="space-y-2.5">
                    {articleComments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-[#0B1222]"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                            {c.auteurNom}{' '}
                            <span className="font-normal text-[#64748B] dark:text-slate-400">
                              ({FR.roles[c.auteurRole]})
                            </span>
                          </span>
                          <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                            {c.dateCreation}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                          {c.contenu}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Aucun commentaire sur cet article pour le moment.
                  </p>
                )}

                {!isAuditor && selectedArticle.statut === 'PUBLIE' && (
                  <form onSubmit={handleCommentSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Ajouter un commentaire scientifique ou pédagogique..."
                      className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      disabled={!commentText.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Publier
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modale rédaction d'article */}
      <Modal
        open={writeOpen}
        onClose={() => setWriteOpen(false)}
        title="Rédiger un article académique"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateArticle} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Entité de rattachement *
              </label>
              <select
                value={artEntity}
                disabled={currentUser.entityId !== 'DREG' || activeScope !== 'DREG'}
                onChange={(e) => setArtEntity(e.target.value as EntityCode)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                {Object.values(db.entityConfigs).map((cfg) => (
                  <option key={cfg.id} value={cfg.id}>
                    {cfg.sigle}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Rubrique *
              </label>
              <select
                value={artCategory}
                onChange={(e) =>
                  setArtCategory(e.target.value as AcademicArticle['categorie'])
                }
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                <option value="RECHERCHE">Recherche scientifique</option>
                <option value="COLLOQUE">Colloque & Séminaire</option>
                <option value="NOTE_PEDAGOGIQUE">Note pédagogique</option>
                <option value="TRIBUNE">Tribune universitaire</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Titre de la publication *
            </label>
            <input
              type="text"
              required
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Résumé / chapeau *
            </label>
            <textarea
              required
              rows={2}
              value={artSummary}
              onChange={(e) => setArtSummary(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Corps de l’article *
            </label>
            <textarea
              required
              rows={6}
              value={artContent}
              onChange={(e) => setArtContent(e.target.value)}
              placeholder="Rédigez le texte complet (séparez les paragraphes par une ligne vide)..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>
          {canPublish && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Statut à l’enregistrement
              </label>
              <select
                value={artStatus}
                onChange={(e) => setArtStatus(e.target.value as 'BROUILLON' | 'PUBLIE')}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                <option value="PUBLIE">Publier immédiatement</option>
                <option value="BROUILLON">Enregistrer en brouillon</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setWriteOpen(false)}
              className="rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-medium text-[#334155] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              {canPublish && artStatus === 'PUBLIE' ? 'Publier l’article' : 'Enregistrer en brouillon'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
