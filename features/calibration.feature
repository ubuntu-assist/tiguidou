# language: fr
@v1.x @calibration @py
Fonctionnalité: Calibration des estimations
  En tant qu'équipe Tiguidou
  Je veux ajuster la correspondance entre les critères notés par l'IA et les notes réelles
  Afin que les niveaux affichés soient aussi justes que possible

  Règle: La correspondance est monotone

    Scénario: Une meilleure bande ne donne jamais une note plus basse
      Étant donné un jeu de calibration de 150 oraux notés par deux évaluateurs
      Quand la correspondance est ajustée
      Alors la note estimée ne diminue jamais quand la moyenne pondérée des bandes augmente

  Règle: La fourchette affichée couvre la réalité dans au moins 80 % des cas

    Scénario: Couverture des fourchettes en validation croisée
      Étant donné un jeu de calibration de 150 oraux notés par deux évaluateurs
      Quand la correspondance est ajustée en validation croisée à 5 plis
      Alors la note réelle se trouve dans la fourchette estimée pour au moins 80 % des oraux

  Règle: Une nouvelle correspondance est versionnée

    Scénario: Export d'une correspondance
      Quand la correspondance pour "grader.oral.v1" et le modèle "correcteur" est ajustée
      Alors un fichier de correspondance versionné est produit avec la taille du jeu, la date, les poids des critères et les métriques
      Et l'ancienne version reste disponible
