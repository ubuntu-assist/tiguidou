# language: fr
@mvp @diagnostic
Fonctionnalité: Diagnostic NCLC gratuit
  En tant que candidat au TCF Canada
  Je veux connaître mon niveau réel dans les quatre compétences
  Afin de ne pas payer l'examen trop tôt

  Contexte:
    Étant donné qu'Aïcha est connectée
    Et qu'elle vise "TCF_CANADA" avec l'objectif "NCLC 9"
    Et que la durée minimale de parole du diagnostic oral est de 30 secondes

  Règle: Le diagnostic estime les quatre compétences

    @ui
    Scénario: Diagnostic complet
      Quand Aïcha termine le diagnostic
      Alors elle obtient une estimation pour "compréhension orale", "compréhension écrite", "expression écrite" et "expression orale"
      Et chaque estimation est une fourchette de niveaux NCLC
      Et elle voit la mention « Estimation non officielle »

    Scénario: La compétence limitante est mise en avant
      Étant donné que le diagnostic d'Aïcha donne:
        | compétence           | estimation |
        | compréhension orale  | NCLC 9–10  |
        | compréhension écrite | NCLC 9–10  |
        | expression écrite    | NCLC 6–7   |
        | expression orale     | NCLC 8–9   |
      Quand elle consulte son résultat
      Alors la compétence limitante affichée est "expression écrite"
      Et on lui propose un exercice de "TCF EE tâche 3"

  Règle: Le diagnostic gratuit est limité

    Scénario: Un seul diagnostic complet gratuit par période de 30 jours
      Étant donné qu'Aïcha a terminé un diagnostic le "2027-02-15"
      Quand elle demande un nouveau diagnostic le "2027-03-01"
      Alors le diagnostic gratuit lui est refusé jusqu'au "2027-03-17"
      Et on lui présente le "Pass 7 jours"

    Scénario: Reprise d'un diagnostic interrompu
      Étant donné qu'Aïcha a répondu à la partie "compréhension écrite" du diagnostic
      Quand elle revient le lendemain
      Alors elle reprend à la partie "compréhension orale"

  Règle: Une estimation fragile n'est pas présentée comme précise

    Scénario: Expression orale trop courte
      Étant donné qu'Aïcha parle moins de 30 secondes pendant la tâche orale du diagnostic
      Quand le diagnostic est évalué
      Alors l'expression orale est marquée "estimation impossible"
      Et on lui propose de refaire la tâche orale
