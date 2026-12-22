# language: fr
@mvp @config
Fonctionnalité: Configuration de l'environnement
  En tant qu'équipe Tiguidou
  Je veux que le système refuse de démarrer sans environnement connu
  Afin qu'une installation mal configurée n'applique jamais les règles plus souples du développement

  Règle: Le système ne démarre que dans un environnement connu

    Plan du scénario: Refus de démarrer avec un environnement absent ou inconnu
      Étant donné l'environnement "<environnement>"
      Quand le système démarre
      Alors le démarrage échoue avec le motif "<motif>"

      Exemples:
        | environnement | motif                              |
        |               | environnement non défini           |
        | recette       | environnement inconnu : recette    |
        | Production    | environnement inconnu : Production |

    Plan du scénario: Démarrage dans un environnement connu
      Étant donné l'environnement "<environnement>"
      Quand le système démarre
      Alors le démarrage réussit

      Exemples:
        | environnement |
        | développement |
        | préproduction |
        | production    |
