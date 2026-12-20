# language: fr
@v1.x @calibration
Fonctionnalité: Résultats officiels vérifiés
  En tant que candidat qui a passé l'examen
  Je veux partager mon résultat officiel avec Tiguidou
  Afin d'aider à mesurer et améliorer la précision des estimations

  Règle: Le partage demande un consentement explicite

    Scénario: Envoi d'un résultat avec consentement
      Étant donné que Koffi a passé le TCF Canada le "2027-04-10"
      Quand il envoie la photo de son attestation de résultats
      Et qu'il accepte l'utilisation de ses résultats pour la calibration
      Alors son résultat est mis en attente de vérification

    Scénario: Envoi sans consentement
      Quand Koffi envoie son attestation sans accepter l'utilisation pour la calibration
      Alors l'envoi est refusé
      Et rien n'est conservé

  Règle: Le document n'est pas gardé plus que nécessaire

    Scénario: Suppression du document après vérification
      Étant donné que le résultat de Koffi a été vérifié le "2027-04-20"
      Quand nous sommes le "2027-05-21"
      Alors le document d'origine a été supprimé
      Et seuls les scores extraits sont conservés

  Règle: La précision est mesurée sur les résultats vérifiés

    Scénario: Comparaison avec les estimations récentes
      Étant donné que Koffi avait une estimation "NCLC 8–9" en expression orale le "2027-04-01"
      Et que son résultat officiel vérifié est "NCLC 9" en expression orale
      Quand la mesure de précision mensuelle est calculée
      Alors son cas compte comme "dans la fourchette"

    Scénario: Estimation trop ancienne exclue
      Étant donné que la dernière estimation de Koffi date de plus de 30 jours avant son examen
      Quand la mesure de précision mensuelle est calculée
      Alors son cas n'est pas pris en compte
