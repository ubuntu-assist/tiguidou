# language: fr
@mvp @diagnostic
Fonctionnalité: Diagnostic de compréhension écrite et orale
  En tant que candidat au TCF Canada
  Je veux une estimation fiable de ma compréhension écrite et orale
  Afin de savoir où j'en suis avant de payer l'examen

  Contexte:
    Étant donné qu'Aïcha est connectée
    Et qu'elle vise "TCF_CANADA" avec l'objectif "NCLC 9"

  Règle: Seuls les items relus et rattachés à un niveau CECR sont proposés

    Plan du scénario: Un item non validé n'est jamais proposé
      Étant donné que la banque de compréhension écrite contient 40 items relus et 5 items "<statut>"
      Quand Aïcha passe la partie "compréhension écrite" du diagnostic
      Alors aucun des 5 items "<statut>" ne lui est proposé

      Exemples:
        | statut                  |
        | en attente de relecture |
        | refusés à la relecture  |

    Scénario: Un item sans niveau CECR n'est jamais proposé
      Étant donné qu'un item relu de compréhension orale n'a pas de niveau CECR
      Quand Aïcha passe la partie "compréhension orale" du diagnostic
      Alors cet item ne lui est pas proposé

  Règle: Le diagnostic suit l'ordre compréhension écrite, compréhension orale, expression écrite, expression orale

    Scénario: Ordre des parties du diagnostic
      Quand Aïcha commence le diagnostic
      Alors les parties lui sont proposées dans l'ordre "compréhension écrite", "compréhension orale", "expression écrite", "expression orale"

  Règle: Chaque partie de compréhension se passe en deux étapes de 8 items, la seconde orientée par la première

    Contexte:
      Étant donné les règles d'orientation de test suivantes:
        | étape 1                 | bonnes réponses à l'étape 1 | niveau de l'étape 2 |
        | 8 items de niveau B2    | 6 à 8                       | C1                  |
        | 8 items de niveau B2    | 4 à 5                       | B2                  |
        | 8 items de niveau B2    | 0 à 3                       | B1                  |

    Scénario: Deux étapes de 8 items
      Quand Aïcha termine la partie "compréhension écrite" du diagnostic
      Alors elle a répondu à 2 étapes de 8 items
      Et la première étape était de niveau "B2"

    Plan du scénario: Orientation vers la deuxième étape
      Quand Aïcha obtient <bonnes> bonnes réponses sur 8 à la première étape de "<partie>"
      Alors la deuxième étape lui propose 8 items de niveau "<niveau>"

      Exemples:
        | partie               | bonnes | niveau |
        | compréhension écrite | 6      | C1     |
        | compréhension écrite | 5      | B2     |
        | compréhension écrite | 4      | B2     |
        | compréhension écrite | 3      | B1     |
        | compréhension orale  | 8      | C1     |
        | compréhension orale  | 0      | B1     |

  Règle: L'estimation est le plus haut niveau réussi à au moins 70 %, tous les niveaux inférieurs testés étant aussi réussis

    Contexte:
      Étant donné que le seuil de réussite d'un niveau est de 70 % de bonnes réponses
      Et la table de correspondance CECR → NCLC de test suivante:
        | cecr | fourchette |
        | B1   | NCLC 5–6   |
        | B2   | NCLC 7–8   |
        | C1   | NCLC 9–10  |

    Plan du scénario: Estimation selon les niveaux réussis
      Étant donné que les réponses d'Aïcha en "compréhension écrite" sont:
        | niveau CECR | items      | bonnes réponses |
        | B2          | <items B2> | <bonnes B2>     |
        | <niveau 2>  | 8          | <bonnes 2>      |
      Quand la partie "compréhension écrite" est évaluée
      Alors son estimation en "compréhension écrite" est "<estimation>"

      Exemples:
        | items B2 | bonnes B2 | niveau 2 | bonnes 2 | estimation |
        | 8        | 7         | C1       | 6        | NCLC 9–10  |
        | 8        | 7         | C1       | 5        | NCLC 7–8   |
        | 8        | 3         | B1       | 6        | NCLC 5–6   |

    Plan du scénario: Seuil de 70 % sur tous les items d'un niveau
      Étant donné qu'Aïcha a répondu à 16 items de niveau B2 en "compréhension orale" avec <bonnes> bonnes réponses
      Quand la partie "compréhension orale" est évaluée
      Alors son estimation en "compréhension orale" est "<estimation>"

      Exemples:
        | bonnes | estimation           |
        | 12     | NCLC 7–8             |
        | 11     | En dessous de NCLC 7 |

    Scénario: Aucun niveau réussi
      Étant donné que les réponses d'Aïcha en "compréhension orale" sont:
        | niveau CECR | items | bonnes réponses |
        | B2          | 8     | 3               |
        | B1          | 8     | 5               |
      Quand la partie "compréhension orale" est évaluée
      Alors elle voit « En dessous de NCLC 5 » en "compréhension orale"
      Et on lui propose un exercice de départ en "compréhension orale"
      Et elle voit la mention « Estimation non officielle »
