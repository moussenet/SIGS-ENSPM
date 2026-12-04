from campaigns.models import Campagne

from .models import Dossier, TypeDocument


def campagne_ouverte(candidat):
    """Campagne ouverte aux inscriptions pour le département du candidat."""
    return (
        Campagne.objects.filter(
            inscriptions_ouvertes=True,
            departements=candidat.filiere.departement,
        )
        .order_by('-date_debut')
        .first()
    )


def contexte(candidat):
    """Retourne (campagne, dossier) à afficher pour ce candidat."""
    campagne = campagne_ouverte(candidat)
    if campagne is not None:
        dossier = Dossier.objects.filter(candidat=candidat, campagne=campagne).first()
        return campagne, dossier

    # Aucune campagne ouverte : on montre le dernier dossier, en lecture seule
    dossier = (
        Dossier.objects.select_related('campagne')
        .filter(candidat=candidat)
        .order_by('-campagne__date_debut')
        .first()
    )
    return (dossier.campagne if dossier else None), dossier


def verifier_conformite(dossier):
    """Retourne la liste des motifs de non-conformité (vide si conforme) : RB-09."""
    motifs = []
    if not dossier.titre.strip():
        motifs.append('Le titre du mémoire est obligatoire.')
    if not dossier.documents.filter(type=TypeDocument.MEMOIRE).exists():
        motifs.append("Le mémoire au format PDF n'a pas été déposé.")
    return motifs


def construire_reponse(candidat):
    from .models import StatutDossier

    campagne, dossier = contexte(candidat)
    ouverte = bool(campagne and campagne.inscriptions_ouvertes)
    modifiable = ouverte and (
        dossier is None or dossier.statut != StatutDossier.CONFORME
    )

    return {
        'candidat': {
            'matricule': candidat.matricule,
            'nom': candidat.nom,
            'prenom': candidat.prenom,
            'filiere': candidat.filiere.nom,
            'niveau': candidat.niveau,
        },
        'campagne': (
            {
                'annee_academique': campagne.annee_academique,
                'date_debut': campagne.date_debut,
                'date_fin': campagne.date_fin,
                'ouverte': ouverte,
            }
            if campagne
            else None
        ),
        'dossier': (
            {
                'titre': dossier.titre,
                'description': dossier.description,
                'statut': dossier.statut,
                'motif_rejet': dossier.motif_rejet,
                'date_soumission': dossier.date_soumission,
                'documents': [
                    {
                        'id': d.id,
                        'type': d.type,
                        'nom_original': d.nom_original,
                        'taille_octets': d.taille_octets,
                        'sha256': d.sha256,
                        'date_depot': d.date_depot,
                    }
                    for d in dossier.documents.all()
                ],
            }
            if dossier
            else None
        ),
        'modifiable': modifiable,
    }