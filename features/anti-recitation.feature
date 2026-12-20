# language: fr
@mvp @oral @ia
Fonctionnalité: Détection de la récitation
  En tant que candidat
  Je veux savoir quand ma réponse sonne apprise par cœur
  Afin d'éviter une mauvaise note le jour de l'examen

  Contexte:
    Étant donné que Koffi est connecté avec un pass actif
    Et qu'il passe "TCF EO tâche 3"
    Et que le seuil de relance est 0,7
    Et que le seuil d'affichage de la section « Spontanéité » est 0,75

  Règle: Une réponse qui semble récitée déclenche une relance imprévisible

    Scénario: Relance spontanée après un passage récité
      Étant donné que le détecteur estime la récitation de la dernière réponse à 0,82
      Quand l'examinateur prépare sa question suivante
      Alors il pose une question sur un détail concret de la réponse de Koffi

    Scénario: Pas de relance spéciale sous le seuil
      Étant donné que le détecteur estime la récitation de la dernière réponse à 0,35
      Quand l'examinateur prépare sa question suivante
      Alors l'examinateur poursuit normalement

  Règle: Le rapport explique sans accuser

    Scénario: Section spontanéité dans le rapport
      Étant donné que l'analyse après la tâche estime la récitation de Koffi à 0,78
      Quand il consulte son rapport
      Alors il voit une section « Spontanéité »
      Et le passage concerné est cité
      Et le texte explicatif ne contient ni « triche » ni « fraude »

    Scénario: Répétition d'une même réponse d'une séance à l'autre
      Étant donné que Koffi a déjà prononcé le même long passage lors de 2 séances précédentes
      Quand sa nouvelle séance est analysée
      Alors la répétition est signalée dans son rapport
