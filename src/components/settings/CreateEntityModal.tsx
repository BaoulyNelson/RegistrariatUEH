// Modale réutilisable de création d'une nouvelle entité académique UEH
import React, { useEffect, useState } from 'react';
import { Plus, ShieldAlert } from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { AcademicSystem, EntityCode } from '../../types/academic';
import { Modal } from '../ui/CommonUI';

interface CreateEntityModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (entityId: EntityCode) => void;
}

export const CreateEntityModal: React.FC<CreateEntityModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const { createEntity } = useGP7();

  const [createError, setCreateError] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newSigle, setNewSigle] = useState('');
  const [newNomComplet, setNewNomComplet] = useState('');
  const [newSysteme, setNewSysteme] = useState<AcademicSystem>('CREDIT');
  const [newAdresse, setNewAdresse] = useState('Port-au-Prince, Haïti');
  const [newTelephone, setNewTelephone] = useState('+509 2222-0000');
  const [newEmail, setNewEmail] = useState('');
  const [newDoyen, setNewDoyen] = useState('');
  const [newRegistraire, setNewRegistraire] = useState('');
  const [newSeuilSucces, setNewSeuilSucces] = useState(60);
  const [newSeuilRepriseMin, setNewSeuilRepriseMin] = useState(40);
  const [newNoteEliminatoire, setNewNoteEliminatoire] = useState(35);
  const [newCreditsRequis, setNewCreditsRequis] = useState(30);
  const [newMaxReprises, setNewMaxReprises] = useState(3);
  const [newFraisHTG, setNewFraisHTG] = useState(1250);
  const [newProgCode, setNewProgCode] = useState('');
  const [newProgNom, setNewProgNom] = useState('');
  const [newDevise, setNewDevise] = useState('');
  const [newAccent, setNewAccent] = useState('#14307A');

  useEffect(() => {
    if (open) {
      setCreateError('');
      setNewCode('');
      setNewSigle('');
      setNewNomComplet('');
      setNewSysteme('CREDIT');
      setNewAdresse('Port-au-Prince, Haïti');
      setNewTelephone('+509 2222-0000');
      setNewEmail('');
      setNewDoyen('');
      setNewRegistraire('');
      setNewSeuilSucces(60);
      setNewSeuilRepriseMin(40);
      setNewNoteEliminatoire(35);
      setNewCreditsRequis(30);
      setNewMaxReprises(3);
      setNewFraisHTG(1250);
      setNewProgCode('');
      setNewProgNom('');
      setNewDevise('');
      setNewAccent('#14307A');
    }
  }, [open]);

  const handleCreateEntitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    const normalizedCode = newCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (normalizedCode.length < 2 || normalizedCode.length > 12) {
      setCreateError(
        'Le code de l’entité doit comporter entre 2 et 12 caractères alphanumériques.'
      );
      return;
    }
    if (newNomComplet.trim().length < 4) {
      setCreateError(
        'Veuillez saisir la dénomination officielle complète de l’entité.'
      );
      return;
    }
    const res = await createEntity({
      code: normalizedCode,
      sigle: newSigle.trim() || normalizedCode,
      nomComplet: newNomComplet.trim(),
      systeme: newSysteme,
      adresse: newAdresse.trim() || 'Port-au-Prince, Haïti',
      telephone: newTelephone.trim() || '+509 2222-0000',
      email:
        newEmail.trim() ||
        `registraire.${normalizedCode.toLowerCase()}@ueh.edu.ht`,
      doyen: newDoyen.trim() || `Doyen ${normalizedCode}`,
      registraireEntite:
        newRegistraire.trim() || `Registraire ${normalizedCode}`,
      seuilSucces: Number(newSeuilSucces),
      seuilRepriseMin: Number(newSeuilRepriseMin),
      noteEliminatoire: Number(newNoteEliminatoire),
      creditsRequisNiveau: Number(newCreditsRequis),
      maxReprisesParCours: Number(newMaxReprises),
      fraisScolariteAnnuelHTG: Number(newFraisHTG),
      programmeInitialCode: newProgCode.trim() || undefined,
      programmeInitialNom: newProgNom.trim() || undefined,
      couleurAccent: newAccent,
      deviseEntite: newDevise.trim() || undefined,
    });
    if (!res.ok) {
      setCreateError(res.message);
      return;
    }
    if (res.entityId && onCreated) {
      onCreated(res.entityId);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Créer une nouvelle entité académique UEH"
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleCreateEntitySubmit} className="space-y-4">
        <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
          La nouvelle entité sera immédiatement intégrée au moteur de règles académiques, aux sélecteurs de périmètre, aux imports Excel et recevra une période active ainsi qu’un programme initial.
        </div>

        {createError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{createError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Code interne * (ex. FDSE)
            </label>
            <input
              type="text"
              required
              maxLength={12}
              value={newCode}
              onChange={(e) => {
                const val = e.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9_-]/g, '');
                setNewCode(val);
                if (!newSigle || newSigle === newCode) {
                  setNewSigle(val);
                }
              }}
              placeholder="FDSE"
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Sigle officiel *
            </label>
            <input
              type="text"
              required
              maxLength={20}
              value={newSigle}
              onChange={(e) => setNewSigle(e.target.value.toUpperCase())}
              placeholder="FDSE"
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Régime académique *
            </label>
            <select
              value={newSysteme}
              onChange={(e) => {
                const sys = e.target.value as AcademicSystem;
                setNewSysteme(sys);
                if (sys === 'COHORTE') {
                  setNewSeuilSucces(65);
                  setNewSeuilRepriseMin(50);
                  setNewNoteEliminatoire(40);
                  setNewMaxReprises(2);
                } else {
                  setNewSeuilSucces(60);
                  setNewSeuilRepriseMin(40);
                  setNewNoteEliminatoire(35);
                  setNewMaxReprises(3);
                }
              }}
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="CREDIT">CREDIT — Système par crédits capitalisés</option>
              <option value="COHORTE">COHORTE — Moyenne annuelle de promotion</option>
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Nom complet officiel *
            </label>
            <input
              type="text"
              required
              value={newNomComplet}
              onChange={(e) => setNewNomComplet(e.target.value)}
              placeholder="Ex. Faculté de Droit et des Sciences Économiques"
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 border-t border-[#E3E8EF] pt-3.5 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Doyen / Directeur d’entité
            </label>
            <input
              type="text"
              value={newDoyen}
              onChange={(e) => setNewDoyen(e.target.value)}
              placeholder="Ex. Prof. Jean-Marc Pierre"
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Registraire d’entité
            </label>
            <input
              type="text"
              value={newRegistraire}
              onChange={(e) => setNewRegistraire(e.target.value)}
              placeholder="Ex. Mme Marie-Claire Joseph"
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Courriel du registrariat
            </label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="registraire.fdse@ueh.edu.ht"
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Téléphone officiel
            </label>
            <input
              type="text"
              value={newTelephone}
              onChange={(e) => setNewTelephone(e.target.value)}
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Adresse physique du campus
            </label>
            <input
              type="text"
              value={newAdresse}
              onChange={(e) => setNewAdresse(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 border-t border-[#E3E8EF] pt-3.5 sm:grid-cols-3 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Seuil succès (/100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={newSeuilSucces}
              onChange={(e) => setNewSeuilSucces(Number(e.target.value))}
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Plancher reprise (/100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={newSeuilRepriseMin}
              onChange={(e) => setNewSeuilRepriseMin(Number(e.target.value))}
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Note éliminatoire
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={newNoteEliminatoire}
              onChange={(e) => setNewNoteEliminatoire(Number(e.target.value))}
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Crédits requis / niveau
            </label>
            <input
              type="number"
              min={1}
              max={240}
              value={newCreditsRequis}
              onChange={(e) => setNewCreditsRequis(Number(e.target.value))}
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Max. reprises / cours
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={newMaxReprises}
              onChange={(e) => setNewMaxReprises(Number(e.target.value))}
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Frais annuels (HTG)
            </label>
            <input
              type="number"
              min={0}
              value={newFraisHTG}
              onChange={(e) => setNewFraisHTG(Number(e.target.value))}
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 border-t border-[#E3E8EF] pt-3.5 sm:grid-cols-3 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Code programme initial (opt.)
            </label>
            <input
              type="text"
              value={newProgCode}
              onChange={(e) => setNewProgCode(e.target.value.toUpperCase())}
              placeholder="Ex. FDSE-DROIT"
              className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Nom programme initial (opt.)
            </label>
            <input
              type="text"
              value={newProgNom}
              onChange={(e) => setNewProgNom(e.target.value)}
              placeholder="Ex. Licence en Sciences Juridiques"
              className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
              Couleur d’accent & devise
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={newAccent}
                onChange={(e) => setNewAccent(e.target.value)}
                className="h-9 w-11 cursor-pointer rounded border border-[#E3E8EF] bg-transparent p-0.5 dark:border-slate-700"
              />
              <input
                type="text"
                value={newDevise}
                onChange={(e) => setNewDevise(e.target.value)}
                placeholder="Devise (opt.)"
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E3E8EF] pt-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Créer et activer l’entité</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
