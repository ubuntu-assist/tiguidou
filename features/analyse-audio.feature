# language: fr
@mvp @oral @py
Fonctionnalité: Mesures audio de l'expression orale
  En tant qu'équipe Tiguidou
  Je veux mesurer objectivement le débit, les pauses et les hésitations
  Afin que l'évaluation de l'aisance repose sur des mesures et non sur une impression de l'IA

  Règle: Les mesures sont fiables sur des enregistrements de référence

    Plan du scénario: Débit de parole mesuré sur un extrait de référence
      Étant donné l'extrait de référence "<extrait>" dont le débit mesuré à la main est de <débit> syllabes par seconde
      Quand le service d'analyse audio mesure l'extrait
      Alors le débit calculé est à plus ou moins 0,3 syllabe par seconde de <débit>

      Exemples:
        | extrait              | débit |
        | lent-douala.opus     | 2,8   |
        | moyen-abidjan.opus   | 4,1   |
        | rapide-paris.opus    | 5,3   |

    Scénario: Les pauses longues sont comptées
      Étant donné l'extrait de référence "pauses.opus" qui contient 4 silences de plus de 2 secondes
      Quand le service d'analyse audio mesure l'extrait
      Alors il compte 4 pauses longues

  Règle: Un audio inexploitable est signalé

    Scénario: Enregistrement trop bruité
      Étant donné l'extrait de référence "bruit-marche.opus" avec un rapport signal sur bruit inférieur à 5 dB
      Quand le service d'analyse audio mesure l'extrait
      Alors les mesures sont marquées "qualité audio faible"

  Règle: L'accent ne modifie pas les mesures d'aisance

    Scénario: Même texte, accents différents
      Étant donné deux extraits de référence du même texte lu au même débit par une locutrice de Yaoundé et une locutrice de Montréal
      Quand le service d'analyse audio mesure les deux extraits
      Alors l'écart de débit calculé est inférieur à 0,3 syllabe par seconde
