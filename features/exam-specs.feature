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

    Scénario: Chaque évaluation garde la version de spécification utilisée
      Étant donné qu'Aïcha a terminé une tâche d'expression orale évaluée avec la spécification "2026-01"
      Quand la table passe à la version "2027-02"
      Alors l'évaluation d'Aïcha indique toujours la version "2026-01"
