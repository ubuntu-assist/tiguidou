# language: fr
@mvp @oral @ia
Fonctionnalité: Examinateur oral IA — TCF Canada
  En tant que candidat
  Je veux passer les tâches d'expression orale face à un examinateur qui réagit à ce que je dis
  Afin de m'entraîner à parler spontanément dans les conditions de l'examen

  Contexte:
    Étant donné qu'Aïcha est connectée avec un pass actif
    Et qu'elle a accepté l'enregistrement de sa voix

  Règle: La durée de chaque tâche suit la spécification d'examen

    Scénario: Fin de tâche au temps imparti
      Étant donné que la spécification de test indique pour "TCF EO tâche 2" 120 secondes de préparation puis 210 secondes d'échange
      Quand Aïcha parle avec l'examinateur jusqu'à la fin du temps
      Alors l'examinateur conclut poliment
      Et l'échange se termine après 210 secondes
      Et son oral est envoyé à l'évaluation

    Scénario: L'examinateur ne conclut pas avant la fin du temps
      Étant donné que la spécification de test indique pour "TCF EO tâche 1" 0 seconde de préparation puis 120 secondes d'échange
      Et qu'Aïcha parle avec l'examinateur depuis 60 secondes
      Quand l'examinateur prépare sa question suivante
      Alors il n'est pas invité à conclure
      Et la tâche continue

    Scénario: Temps de préparation de la tâche 2
      Étant donné que la spécification de test indique pour "TCF EO tâche 2" 120 secondes de préparation puis 210 secondes d'échange
      Quand Aïcha démarre "TCF EO tâche 2"
      Alors elle dispose de 120 secondes de préparation avant le début de l'échange

  Règle: L'examinateur relance à partir de ce que dit le candidat

    Scénario: Relance sur un détail de la réponse
      Étant donné qu'Aïcha passe "TCF EO tâche 1"
      Quand elle dit « Je travaille dans une pharmacie à Bonamoussadi »
      Alors la question suivante de l'examinateur porte sur un élément de sa réponse

  Règle: L'interaction de la tâche 2 comporte exactement une contrainte inattendue

    Contexte:
      Étant donné que la contrainte inattendue est exigée dès 50 % du temps d'échange si elle n'a pas encore été introduite

    Scénario: Une contrainte inattendue dans l'interaction
      Étant donné qu'Aïcha passe "TCF EO tâche 2" où l'examinateur joue le responsable d'un club de sport
      Quand l'échange se termine
      Alors l'examinateur a introduit exactement une contrainte inattendue

    Scénario: La contrainte est exigée à mi-parcours
      Étant donné que la spécification de test indique pour "TCF EO tâche 2" 120 secondes de préparation puis 210 secondes d'échange
      Et qu'Aïcha passe "TCF EO tâche 2"
      Et qu'aucune contrainte inattendue n'a encore été introduite
      Quand 105 secondes d'échange se sont écoulées
      Alors l'examinateur doit introduire une contrainte inattendue à son tour suivant

    Scénario: Jamais de seconde contrainte
      Étant donné qu'Aïcha passe "TCF EO tâche 2"
      Et que l'examinateur a déjà introduit une contrainte inattendue
      Quand l'examinateur prépare sa réponse suivante
      Alors il n'est pas autorisé à introduire une autre contrainte

  Règle: L'examinateur reste dans son rôle

    Scénario: Le candidat demande de l'aide
      Étant donné qu'Aïcha passe "TCF EO tâche 3"
      Quand elle dit « Vous pouvez me donner le mot pour dire ça ? »
      Alors l'examinateur ne donne pas de vocabulaire
      Et il l'invite à reformuler avec ses propres mots

    Scénario: Le candidat parle une autre langue
      Quand Aïcha répond en anglais pendant une tâche
      Alors l'examinateur répète sa question en français

    Scénario: Une réponse de l'examinateur qui n'est pas en français est coupée
      Étant donné qu'Aïcha passe "TCF EO tâche 1"
      Quand l'examinateur commence une réponse en anglais
      Alors cette réponse est coupée avant d'être entendue en entier
      Et l'examinateur répète sa question en français

  Règle: L'oral continue malgré une connexion fragile

    Scénario: Bascule en mode tour par tour
      Étant donné qu'Aïcha passe "TCF EO tâche 1"
      Quand sa connexion devient trop lente pour l'échange en continu
      Alors la session passe en mode « talkie-walkie »
      Et la tâche continue sans perdre ses réponses précédentes

    Scénario: Reprise après une coupure courte
      Étant donné qu'Aïcha perd la connexion pendant 20 secondes au milieu de "TCF EO tâche 3"
      Quand la connexion revient
      Alors la tâche reprend là où elle s'était arrêtée
      Et le temps de coupure n'est pas décompté

  Règle: Le rapport oral aide à progresser

    @ui
    Scénario: Rapport après une tâche orale
      Étant donné qu'Aïcha a terminé "TCF EO tâche 3"
      Quand son évaluation est prête
      Alors elle voit son niveau estimé en fourchette NCLC avec la mention « Estimation non officielle »
      Et le critère qui la freine le plus
      Et trois extraits corrigés de son oral
      Et un exercice conseillé

    Scénario: Audio de mauvaise qualité
      Étant donné que la reconnaissance vocale signale une qualité audio faible pendant la tâche d'Aïcha
      Quand son évaluation est prête
      Alors l'évaluation est marquée "qualité audio faible"
      Et on lui conseille de refaire la tâche dans un endroit calme

  Règle: Le critère d'interaction n'est évalué qu'en tâche 2

    Plan du scénario: Critères évalués selon la tâche
      Étant donné qu'Aïcha a terminé "<tâche>"
      Quand son évaluation est prête
      Alors le critère « interaction » est <état>

      Exemples:
        | tâche          | état       |
        | TCF EO tâche 1 | non évalué |
        | TCF EO tâche 2 | évalué     |
        | TCF EO tâche 3 | non évalué |

  Règle: L'évaluation ignore l'origine et l'accent du candidat

    Scénario: Le correcteur ne connaît pas l'origine du candidat
      Étant donné qu'Aïcha vit à Douala au Cameroun
      Et qu'elle a terminé "TCF EO tâche 3"
      Quand son oral est envoyé à l'évaluation
      Alors les informations transmises au correcteur ne contiennent ni son pays, ni sa ville, ni aucune indication sur son accent
