from collections import Counter

from django.apps import apps
from django.conf import settings
from django.core.management import call_command
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.urls import Resolver404, resolve

problemes = []


def ok(message):
    print('  [OK]  ' + message)


def ko(message):
    problemes.append(message)
    print('  [!!]  ' + message)


def info(message):
    print('  [..]  ' + message)


def titre(texte):
    print('\n== ' + texte + ' ==')


# 1. Applications ---------------------------------------------------------
titre('1. Applications installées')
for app in ['accounts', 'academics', 'candidates', 'teachers',
            'campaigns', 'dossiers', 'rest_framework', 'corsheaders',
            'rest_framework_simplejwt.token_blacklist']:
    if app in settings.INSTALLED_APPS:
        ok(app)
    else:
        ko(f"'{app}' absent de INSTALLED_APPS")

# 2. Réglages -------------------------------------------------------------
titre('2. Réglages')
if settings.AUTH_USER_MODEL == 'accounts.User':
    ok('AUTH_USER_MODEL = accounts.User')
else:
    ko('AUTH_USER_MODEL incorrect')

taux = (
    getattr(settings, 'REST_FRAMEWORK', {})
    .get('DEFAULT_THROTTLE_RATES', {})
    .get('activation')
)
if taux:
    ok(f"limite d'essais d'activation : {taux}")
else:
    ko("limite d'essais 'activation' absente de REST_FRAMEWORK (l'activation plantera en 500)")

if getattr(settings, 'MEDIA_ROOT', ''):
    ok(f'MEDIA_ROOT = {settings.MEDIA_ROOT}')
else:
    ko('MEDIA_ROOT non défini (le dépôt de PDF échouera)')

# 3. Migrations -----------------------------------------------------------
titre('3. Migrations')
try:
    executeur = MigrationExecutor(connection)
    plan = executeur.migration_plan(executeur.loader.graph.leaf_nodes())
    if plan:
        ko(f'{len(plan)} migration(s) non appliquée(s) : lancez "python manage.py migrate"')
    else:
        ok('toutes les migrations sont appliquées')
except Exception as e:
    ko(f'lecture des migrations impossible ({type(e).__name__})')

try:
    call_command('makemigrations', check=True, dry_run=True, verbosity=0)
    ok('modèles et migrations synchronisés')
except SystemExit:
    ko('des modèles ont changé sans migration : lancez "python manage.py makemigrations"')

# 4. Champs clés ----------------------------------------------------------
titre('4. Champs clés')
for label, champ in [('accounts.User', 'pseudo'),
                     ('candidates.Candidat', 'retire'),
                     ('candidates.Candidat', 'date_naissance'),
                     ('teachers.Enseignant', 'retire'),
                     ('dossiers.Dossier', 'statut')]:
    try:
        apps.get_model(label)._meta.get_field(champ)
        ok(f'{label}.{champ}')
    except Exception:
        ko(f'{label}.{champ} introuvable')

# 5. Tables ---------------------------------------------------------------
titre('5. Tables et nombre de lignes')
for label in ['accounts.User', 'academics.Departement', 'academics.Filiere',
              'candidates.Candidat', 'teachers.Enseignant',
              'campaigns.Campagne', 'dossiers.Dossier', 'dossiers.Document']:
    try:
        modele = apps.get_model(label)
        ok(f'{label} : {modele.objects.count()} ligne(s)')
    except LookupError:
        ko(f'{label} : modèle introuvable')
    except Exception as e:
        ko(f'{label} : table illisible ({type(e).__name__}), migration manquante ?')

# 6. Routes ---------------------------------------------------------------
titre('6. Routes de l\'API')
for chemin in [
    '/api/v1/auth/login/', '/api/v1/auth/refresh/', '/api/v1/auth/logout/',
    '/api/v1/auth/me/', '/api/v1/users/', '/api/v1/departments/',
    '/api/v1/programs/', '/api/v1/candidates/', '/api/v1/candidates/import/',
    '/api/v1/auth/activation/verifier/', '/api/v1/auth/activation/creer/',
    '/api/v1/teachers/', '/api/v1/teachers/import/',
    '/api/v1/auth/activation-enseignant/verifier/',
    '/api/v1/auth/activation-enseignant/creer/',
    '/api/v1/dossiers/me/', '/api/v1/dossiers/me/documents/',
    '/api/v1/dossiers/me/submit/',
]:
    try:
        resolve(chemin)
        ok(chemin)
    except Resolver404:
        ko(f'route absente : {chemin}')

# 7. Données de test ------------------------------------------------------
titre('7. Données de test (informatif)')
try:
    Departement = apps.get_model('academics.Departement')
    sans_chef = [d.code for d in Departement.objects.filter(chef__isnull=True)]
    info('départements sans chef : ' + (', '.join(sans_chef) or 'aucun'))

    User = apps.get_model('accounts.User')
    info('comptes par rôle : ' + str(dict(Counter(User.objects.values_list('role', flat=True)))))

    Candidat = apps.get_model('candidates.Candidat')
    info(
        f"candidats : {Candidat.objects.count()} dont "
        f"{Candidat.objects.exclude(utilisateur=None).count()} activé(s), "
        f"{Candidat.objects.filter(retire=True).count()} retiré(s)"
    )

    Enseignant = apps.get_model('teachers.Enseignant')
    info(
        f"enseignants : {Enseignant.objects.count()} dont "
        f"{Enseignant.objects.exclude(utilisateur=None).count()} activé(s)"
    )

    Campagne = apps.get_model('campaigns.Campagne')
    info(
        f"campagnes : {Campagne.objects.count()} dont "
        f"{Campagne.objects.filter(inscriptions_ouvertes=True).count()} ouverte(s)"
    )
except Exception as e:
    info(f'lecture impossible ({type(e).__name__}) : migrations à appliquer ?')

# Bilan -------------------------------------------------------------------
print('\n' + '=' * 50)
if problemes:
    print(f'{len(problemes)} point(s) à corriger :')
    for p in problemes:
        print('  -', p)
else:
    print('Aucun problème détecté côté back.')