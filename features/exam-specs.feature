# language: fr
@mvp @specs
Fonctionnalité: Spécifications d'examen versionnées
  En tant qu'équipe Tiguidou
  Je veux que les formats d'examen et les tables NCLC soient des données vérifiées et versionnées
  Afin que chaque estimation repose sur des règles exactes et traçables

  Règle: Une spécification non vérifiée ne peut pas servir en production

    Plan du scénario: Refus d'une table NCLC sans date de vérification en production et en préproduction
      Étant donné une spécification "TCF_CANADA" version "2026-01" sans date de vérification
      Et l'environnement "<environnement>"
      Quand le système charge les spécifications d'examen
      Alors le chargement échoue avec le motif "spécification non vérifiée : TCF_CANADA 2026-01"

      Exemples:
        | environnement |
        | production    |
        | préproduction |

    Scénario: Une spécification non vérifiée reste utilisable en développement avec un avertissement
      Étant donné une spécification "TCF_CANADA" version "2026-01" sans date de vérification
      Et l'environnement "développement"
      Quand le système charge les spécifications d'examen
      Alors le chargement réussit
      Et un avertissement "spécification non vérifiée" est journalisé

  Règle: Une table NCLC incohérente est refusée au chargement

    Plan du scénario: Refus d'une table NCLC avec un trou ou un chevauchement, même en développement
      Étant donné une spécification "TCF_CANADA" version "2026-01" dont la table NCLC en "EO" est:
        | nclc | min     | max     |
        | 10   | 16      | 20      |
        | 9    | <min_9> | 15      |
        | 8    | 12      | <max_8> |
        | 7    | 10      | 11      |
      Et l'environnement "développement"
      Quand le système charge les spécifications d'examen
      Alors le chargement échoue avec le motif "table NCLC invalide : TCF_CANADA 2026-01 EO, <défaut>"

      Exemples:
        | cas           | min_9 | max_8 | défaut                       |
        | trou          | 14    | 12    | la note 13 n'a pas de niveau |
        | chevauchement | 13    | 13    | la note 13 a deux niveaux    |

  Règle: La conversion note → NCLC suit la table de la version utilisée

    Plan du scénario: Conversion d'une note brute en NCLC
      Étant donné la table NCLC de test suivante pour "TCF_CANADA" en "EO":
        | nclc | min | max |
        | 10   | 16  | 20  |
        | 9    | 14  | 15  |
        | 8    | 12  | 13  |
        | 7    | 10  | 11  |
      Quand je convertis la note brute <note> sur 20
      Alors le niveau obtenu est "<niveau>"

      Exemples:
        | note | niveau   |
        | 20   | NCLC 10  |
        | 15   | NCLC 9   |
        | 14   | NCLC 9   |
        | 13   | NCLC 8   |
        | 9    | sous NCLC 7 |

    @wip
    Plan du scénario: Une note brute décimale est arrondie à l'entier le plus proche avant la conversion
      Étant donné la table NCLC de test suivante pour "TCF_CANADA" en "EO":
        | nclc | min | max |
        | 10   | 16  | 20  |
        | 9    | 14  | 15  |
        | 8    | 12  | 13  |
        | 7    | 10  | 11  |
      Quand je convertis la note brute <note> sur 20
      Alors le niveau obtenu est "<niveau>"

      Exemples:
        | note | niveau      |
        | 13,4 | NCLC 8      |
        | 13,5 | NCLC 9      |
        | 15,9 | NCLC 10     |
        | 9,4  | sous NCLC 7 |

    Scénario: Chaque évaluation garde la version de spécification utilisée
      Étant donné qu'Aïcha a terminé une tâche d'expression orale évaluée avec la spécification "2026-01"
      Quand la table passe à la version "2027-02"
      Alors l'évaluation d'Aïcha indique toujours la version "2026-01"

  Règle: Une passation utilise la dernière spécification en vigueur à son début

    Plan du scénario: Choix de la version de spécification selon la date de début de la passation
      Étant donné une spécification "TCF_CANADA" version "2026-01" en vigueur depuis le "2026-01-15"
      Et une spécification "TCF_CANADA" version "2027-02" en vigueur depuis le "2027-03-10"
      Quand une passation "TCF_CANADA" commence le "<date>"
      Alors elle utilise la spécification "<version>"

      Exemples:
        | date       | version |
        | 2027-03-09 | 2026-01 |
        | 2027-03-10 | 2027-02 |

    Scénario: Aucune spécification n'est encore en vigueur
      Étant donné une spécification "TCF_CANADA" version "2026-01" en vigueur depuis le "2026-01-15"
      Quand une passation "TCF_CANADA" commence le "2026-01-14"
      Alors la passation est refusée avec le motif "aucune spécification en vigueur : TCF_CANADA au 2026-01-14"
