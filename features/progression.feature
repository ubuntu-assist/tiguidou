# language: fr
@mvp @progression
Fonctionnalité: Tableau de bord de progression
  En tant que candidat qui vise NCLC 9 dans chaque compétence
  Je veux voir où j'en suis dans les quatre compétences
  Afin de travailler en priorité celle qui me freine

  Contexte:
    Étant donné qu'Aïcha est connectée
    Et qu'elle vise "TCF_CANADA" avec l'objectif "NCLC 9"

  Règle: Le tableau de bord montre la dernière estimation de chaque compétence, avec sa date

    Scénario: Seule la dernière estimation est affichée
      Étant donné que les estimations d'Aïcha en "expression orale" sont:
        | date       | estimation |
        | 2027-02-10 | NCLC 7–8   |
        | 2027-02-25 | NCLC 8–9   |
      Quand elle consulte sa progression
      Alors elle voit pour "expression orale" l'estimation "NCLC 8–9" du « 25 février 2027 »
      Et elle voit la mention « Estimation non officielle »

    Scénario: Compétence sans estimation, diagnostic gratuit disponible
      Étant donné qu'Aïcha n'a jamais fait le diagnostic
      Quand elle consulte sa progression
      Alors elle voit « Pas encore d'estimation » pour "compréhension orale"
      Et on lui propose la partie "compréhension orale" du diagnostic

    Plan du scénario: Compétence sans estimation, diagnostic gratuit déjà utilisé
      Étant donné qu'Aïcha a terminé un diagnostic le "2027-02-15" sans estimation en "expression orale"
      Et qu'elle <pass>
      Quand elle consulte sa progression
      Alors elle voit « Pas encore d'estimation » pour "expression orale"
      Et on lui propose un exercice d'"expression orale"
      Et l'offre du "Pass 7 jours" est <offre>

      Exemples:
        | pass                  | offre     |
        | n'a pas de pass actif | présentée |
        | a un pass actif       | absente   |

  Règle: L'objectif d'une compétence est atteint quand la borne basse de la fourchette l'atteint

    Scénario: Les objectifs par compétence reprennent l'objectif global
      Quand Aïcha consulte sa progression
      Alors l'objectif affiché est "NCLC 9" pour chacune des quatre compétences

    Plan du scénario: Objectif atteint ou non
      Étant donné qu'Aïcha vise "<objectif>" en expression orale
      Et que sa dernière estimation est "<estimation>"
      Quand elle consulte sa progression
      Alors l'objectif en "expression orale" est indiqué comme "<état>"

      Exemples:
        | objectif | estimation | état               |
        | NCLC 9   | NCLC 9–10  | atteint            |
        | NCLC 9   | NCLC 8–9   | pas encore atteint |
        | NCLC 7   | NCLC 8–9   | atteint            |
        | NCLC 7   | NCLC 8–10  | pas encore atteint |

  Règle: La compétence limitante est choisie sans ambiguïté parmi les estimations valides

    Plan du scénario: Borne basse, puis borne haute, puis ordre EO, EE, CO, CE
      Étant donné que les dernières estimations d'Aïcha sont:
        | compétence           | estimation |
        | compréhension orale  | <CO>       |
        | compréhension écrite | <CE>       |
        | expression écrite    | <EE>       |
        | expression orale     | <EO>       |
      Quand elle consulte sa progression
      Alors la compétence limitante affichée est "<limitante>"

      Exemples:
        | CO        | CE        | EE        | EO        | limitante            |
        | NCLC 9–10 | NCLC 9–10 | NCLC 6–7  | NCLC 8–9  | expression écrite    |
        | NCLC 8–9  | NCLC 8    | NCLC 9–10 | NCLC 9–10 | compréhension écrite |
        | NCLC 8–9  | NCLC 8–9  | NCLC 8–9  | NCLC 8–9  | expression orale     |
        | NCLC 7–8  | NCLC 7–8  | NCLC 7–8  | NCLC 9–10 | expression écrite    |
        | NCLC 7–8  | NCLC 7–8  | NCLC 9–10 | NCLC 9–10 | compréhension orale  |

    Scénario: Une estimation trop incertaine est à préciser et n'est pas limitante
      Étant donné que les dernières estimations d'Aïcha sont:
        | compétence           | estimation |
        | compréhension orale  | NCLC 7–8   |
        | compréhension écrite | NCLC 9–10  |
        | expression écrite    | NCLC 5–8   |
        | expression orale     | NCLC 8–9   |
      Quand elle consulte sa progression
      Alors "expression écrite" est affichée en premier comme « À préciser » avec une proposition de refaire la tâche
      Et la compétence limitante affichée est "compréhension orale"

  Règle: L'exercice suggéré vient de la table de suggestions, selon la compétence limitante et la borne basse de sa fourchette

    Scénario: Suggestion pour la compétence limitante
      Étant donné la table de suggestions de test suivante:
        | compétence        | niveau | tâche          |
        | expression écrite | NCLC 6 | TCF EE tâche 1 |
        | expression écrite | NCLC 7 | TCF EE tâche 3 |
      Et que la compétence limitante d'Aïcha est "expression écrite" estimée à "NCLC 7–8"
      Quand elle consulte sa progression
      Alors on lui propose un exercice de "TCF EE tâche 3"
