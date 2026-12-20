# language: fr
@mvp @partage
Fonctionnalité: Partager son verdict sur WhatsApp
  En tant que candidat fier de sa progression
  Je veux partager mon résultat dans mes groupes WhatsApp
  Afin de motiver mes amis et de montrer mon niveau

  Règle: La carte de verdict dépend de l'objectif

    Scénario: Objectif atteint
      Étant donné qu'Aïcha vise "NCLC 9" en expression orale
      Et que sa dernière estimation est "NCLC 9–10"
      Quand elle crée sa carte de verdict
      Alors la carte affiche « C'est tiguidou ! »
      Et la mention « Estimation non officielle »

    Scénario: Objectif pas encore atteint
      Étant donné qu'Aïcha vise "NCLC 9" en expression orale
      Et que sa dernière estimation est "NCLC 7–8"
      Quand elle crée sa carte de verdict
      Alors la carte affiche « En route vers NCLC 9 »

    Scénario: Objectif atteint seulement par la borne haute
      Étant donné qu'Aïcha vise "NCLC 9" en expression orale
      Et que sa dernière estimation est "NCLC 8–9"
      Quand elle crée sa carte de verdict
      Alors la carte affiche « En route vers NCLC 9 »

  Règle: Le partage protège la vie privée

    Scénario: Pas de numéro de téléphone sur la carte
      Quand Aïcha crée sa carte de verdict
      Alors la carte n'affiche ni son numéro de téléphone ni son nom complet
      Et elle peut choisir d'afficher son prénom

    @ui
    Scénario: Lien de partage WhatsApp
      Quand Aïcha partage sa carte sur WhatsApp
      Alors un message prêt à envoyer contient le lien public de sa carte et l'invitation au diagnostic gratuit
