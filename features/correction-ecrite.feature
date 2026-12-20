# language: fr
@mvp @ecrit
Fonctionnalité: Correction calibrée de l'expression écrite
  En tant que candidat
  Je veux une correction précise de mes textes avec une estimation de niveau
  Afin de savoir quoi corriger pour atteindre NCLC 9

  Contexte:
    Étant donné qu'Aïcha a un pass actif
    Et la tâche "TCF EE tâche 2" avec une longueur attendue de 120 à 150 mots

  Règle: Le texte est évalué critère par critère avec des preuves

    Scénario: Rapport de correction complet
      Étant donné que le correcteur évalue chaque critère avec des extraits du texte
      Quand Aïcha soumet un texte de 138 mots
      Alors elle reçoit une note par critère avec au moins un extrait cité
      Et des corrections dans son texte
      Et une estimation de niveau en fourchette NCLC
      Et une priorité de travail pour la semaine

    Scénario: Le niveau est calculé par les règles, pas par l'IA
      Étant donné que le correcteur attribue les bandes suivantes:
        | critère          | bande |
        | tâche            | 4     |
        | cohérence        | 4     |
        | lexique          | 3     |
        | grammaire        | 3     |
        | registre         | 4     |
      Quand l'évaluation est finalisée
      Alors la note et le niveau sont obtenus avec la table de calibration en vigueur
      Et l'évaluation enregistre la version du prompt, du modèle et de la spécification

  Règle: La longueur du texte est vérifiée par le système

    Plan du scénario: Avertissement sur la longueur
      Quand Aïcha soumet un texte de <mots> mots
      Alors elle voit l'avertissement "<avertissement>"

      Exemples:
        | mots | avertissement                                   |
        | 95   | Ton texte est trop court pour cette tâche.       |
        | 175  | Ton texte dépasse la longueur demandée.          |
        | 138  | aucun                                            |

  Règle: Une réponse invalide du correcteur n'atteint jamais le candidat

    Scénario: Réponse invalide puis valide
      Étant donné que le correcteur renvoie d'abord une réponse mal formée puis une réponse valide
      Quand Aïcha soumet son texte
      Alors elle reçoit un rapport valide

    Scénario: Deux réponses invalides
      Étant donné que le correcteur renvoie deux réponses mal formées
      Quand Aïcha soumet son texte
      Alors son texte est mis en attente de vérification
      Et elle voit « Ta correction prend un peu plus de temps. On te prévient dès qu'elle est prête. »
