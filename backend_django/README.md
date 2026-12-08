# GP7 Web — Backend Django & Django REST Framework (UEH / DReg)

Architecture backend Django 4.2 + DRF alignée sur les modèles TypeScript, règles académiques (Notes 1 à 8), gestion multi-entités dynamique (`COHORTE` / `CREDIT`), module **Concours & Admissions** (`apps.admissions`), module devoirs (upload de fichiers) et permissions RBAC (7 rôles) du frontend React **GP7 Web**.

## Structure

```
backend_django/
├── manage.py
├── requirements.txt
├── .env.example
├── config/                  # Settings (charge le .env racine, MySQL par défaut), URLs racine, OpenAPI (/api/docs/)
├── core/                    # RBAC, isolation entité/étudiant, validateurs NIF/CIN, moteur de règles UEH
└── apps/
    ├── entites/             # Entités académiques dynamiques & PlatformConfig
    ├── comptes/             # Utilisateurs, JWT, 1re connexion MDP, 2FA, Google OAuth, RBAC
    ├── admissions/          # Concours & Admissions (profils, pièces, brouillons, salles AM/PM, notes, tests, import_admission_ueh)
    ├── etudiants/           # Dossiers étudiants, Inscriptions (Notes 1,2,3,5), Mouvements, Passerelle Admissions
    ├── cours/               # Programmes, Cours, Professeurs, Périodes, Examens, Emplois du temps
    ├── notes/               # Notes, Audit des notes (Notes 4 & 6), Délibérations, Palmarès, Mémoires
    ├── devoirs/             # Devoirs, Barèmes, Remises + upload fichiers, Commentaires classe/privés
    ├── actes_paiements/     # Actes académiques + vérif. QR publique, Paiements BNC/MonCash/NatCash
    └── portail/             # Bibliothèque, Emprunts, Revue académique, Journal d'audit, Annonces, Notifications
```

## Démarrage rapide (MySQL & .env racine)

```bash
cp .env.example .env
# Configurer DB_NAME, DB_USER, DB_PASSWORD, DJANGO_SECRET_KEY dans le .env racine
# Activer VITE_USE_BACKEND_API=true dans le .env racine pour connecter le frontend sans localStorage

cd backend_django
python -m venv venv
source venv/bin/activate  # Windows : venv\Scripts\activate
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py test apps.admissions
python manage.py createsuperuser
python manage.py runserver 8001
```

## Migration depuis le portail séparé `admission_ueh`

```bash
# Depuis une base MySQL configurée via ADMISSION_UEH_DB_* dans le .env racine :
python manage.py import_admission_ueh --dry-run
python manage.py import_admission_ueh

# Ou depuis un dump JSON (python manage.py dumpdata > admission_dump.json) :
python manage.py import_admission_ueh --json-file /chemin/admission_dump.json
```

Documentation interactive OpenAPI : `http://127.0.0.1:8001/api/docs/`
