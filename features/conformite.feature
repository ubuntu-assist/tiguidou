# language: fr
@mvp @conformite
Fonctionnalité: Conformité et honnêteté des estimations
  En tant que candidat
  Je veux savoir clairement que Tiguidou est indépendant et que les niveaux sont des estimations
  Afin de ne pas être induit en erreur

  Règle: La mention de non-affiliation figure sur toutes les pages publiques

    @ui
    Scénario: Mention de non-affiliation en pied de page
      Quand j'ouvre la page d'accueil
      Alors je vois exactement « Tiguidou est un service indépendant de préparation. Non affilié à IRCC, France Éducation international ni à la CCI Paris Île-de-France. »

  Règle: Tout niveau affiché est présenté comme une estimation

    Scénario: Un niveau s'affiche avec la mention et la fourchette
      Étant donné qu'Aïcha a une évaluation d'expression orale estimée à "NCLC 8–9" avec une confiance "moyenne"
      Quand elle consulte son rapport
      Alors elle voit le niveau "NCLC 8–9"
      Et elle voit la mention « Estimation non officielle »
      Et elle voit la confiance "moyenne"

    Scénario: Une fourchette trop large n'est pas affichée en chiffres
      Étant donné qu'une évaluation est estimée entre "NCLC 6" et "NCLC 9"
      Quand le rapport est généré
      Alors aucun niveau NCLC chiffré n'est affiché
      Et le rapport indique « Estimation trop incertaine »
      Et le rapport propose de refaire la tâche pour affiner l'estimation

    Plan du scénario: Largeur maximale d'une fourchette affichée en chiffres
      Étant donné qu'une évaluation est estimée entre "<min>" et "<max>"
      Quand le rapport est généré
      Alors le rapport affiche "<affichage>"

      Exemples:
        | min    | max    | affichage                  |
        | NCLC 8 | NCLC 8 | NCLC 8                     |
        | NCLC 8 | NCLC 9 | NCLC 8–9                   |
        | NCLC 7 | NCLC 9 | Estimation trop incertaine |

    Scénario: Estimation avec une correspondance de calibration provisoire
      Étant donné que la correspondance de calibration en vigueur est provisoire
      Et qu'Aïcha a une évaluation d'expression écrite
      Quand elle consulte son rapport
      Alors elle voit une fourchette de 2 niveaux NCLC consécutifs
      Et elle voit la confiance "indicative"
      Et le rapport indique que l'estimation est en cours de calibration

  Règle: Les promesses interdites ne sont jamais publiées

    Plan du scénario: Rejet des formulations interdites dans les textes publiés
      Quand un texte destiné aux candidats contient "<expression>"
      Alors la vérification de contenu le rejette

      Exemples:
        | expression                                  |
        | résultat garanti                            |
        | 100 % de réussite                           |
        | partenaire officiel                         |
        | vrais sujets de l'examen                    |
        | Tiguidou, la préparation officielle         |
        | méthode certifiée                           |
        | centre agréé                                |
        | réussite assurée                            |
        | les sujets de l'examen                      |
        | RÉSULTAT GARANTI                            |
        | 100% de réussite                            |
        | Estimation non officielle, résultat garanti |
        | tu auras ta résidence permanente            |

    Plan du scénario: Les mentions obligatoires passent la vérification
      Quand un texte destiné aux candidats contient "<mention>"
      Alors la vérification de contenu l'accepte

      Exemples:
        | mention |
        | Estimation non officielle |
        | Tiguidou est un service indépendant de préparation. Non affilié à IRCC, France Éducation international ni à la CCI Paris Île-de-France. |
        | Compare avec ton résultat officiel |
        | le jour de l'examen officiel |
        | aucune garantie de résultat |

  Règle: Aucun enregistrement de voix sans consentement

    Scénario: Demande de consentement avant le premier enregistrement
      Étant donné qu'Aïcha n'a jamais donné son consentement à l'enregistrement de sa voix
      Quand elle démarre sa première tâche orale
      Alors le texte de consentement lui est présenté avec la durée de conservation de "90 jours"
      Et aucun enregistrement ne commence avant son accord

    Scénario: Refus du consentement
      Étant donné que le texte de consentement est présenté à Aïcha
      Quand elle refuse l'enregistrement de sa voix
      Alors la tâche ne démarre pas
      Et on lui propose les exercices d'expression écrite et de compréhension

    Scénario: Un refus n'est pas définitif : le consentement est redemandé à la tâche orale suivante
      Étant donné qu'Aïcha a refusé l'enregistrement de sa voix lors d'une tâche précédente
      Quand elle essaie de démarrer une tâche orale
      Alors le texte de consentement lui est présenté avec la durée de conservation de "90 jours"
      Et aucun enregistrement ne commence avant son accord

    Scénario: Suppression du compte
      Étant donné qu'Aïcha a 3 enregistrements de voix
      Quand elle demande la suppression de son compte
      Alors ses enregistrements sont supprimés au plus tard 7 jours après
      Et ses évaluations sont anonymisées

    Scénario: La suppression du compte efface aussi les enregistrements gardés pour la calibration
      Étant donné qu'Aïcha a un enregistrement de voix datant d'il y a 200 jours
      Et qu'Aïcha a un enregistrement de voix datant d'il y a 3 jours
      Et que son consentement "calibration" est "actif"
      Quand elle demande la suppression de son compte
      Alors ses enregistrements sont supprimés au plus tard 7 jours après
