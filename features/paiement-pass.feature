# language: fr
@mvp @paiement
Fonctionnalité: Pass payés par Mobile Money
  En tant que candidat sans carte bancaire
  Je veux acheter un pass avec mon compte Mobile Money
  Afin d'accéder aux entraînements complets

  Contexte:
    Étant donné qu'Aïcha est connectée au Cameroun
    Et le produit "Pass 7 jours" à 2 500 FCFA pour 7 jours

  Règle: Un paiement confirmé active le pass

    @ui
    Scénario: Achat réussi avec MTN Mobile Money
      Quand Aïcha achète le "Pass 7 jours" avec "MTN Mobile Money"
      Et l'opérateur confirme le paiement
      Alors son pass est actif jusqu'au "2027-03-08 09:00"
      Et elle voit « Ton pass 7 jours est actif jusqu'au 8 mars à 9 h 00. »

    Scénario: Paiement refusé
      Quand Aïcha achète le "Pass 7 jours" avec "Orange Money"
      Et l'opérateur refuse le paiement de référence "MP-48213"
      Alors aucun pass n'est activé
      Et elle voit « Le paiement n'a pas été confirmé. Si ton compte a été débité, ton pass s'activera dès la confirmation. Sinon, réessaie ou choisis un autre moyen. Référence : MP-48213 »

    Scénario: Le montant est dans la devise du pays
      Étant donné que Koffi est connecté en Côte d'Ivoire
      Quand Koffi achète le "Pass 7 jours"
      Alors le paiement demandé est de 2 500 en "XOF"

  Règle: Les dates sont affichées dans le fuseau du pays du candidat

    Scénario: Activation d'un pass en Côte d'Ivoire
      Étant donné que Koffi est connecté en Côte d'Ivoire
      Quand Koffi achète le "Pass 7 jours" avec "Wave"
      Et l'opérateur confirme le paiement
      Alors il voit « Ton pass 7 jours est actif jusqu'au 8 mars à 8 h 00. »

  Règle: Les notifications de paiement sont fiables

    Contexte:
      Étant donné que la vérification automatique interroge l'agrégateur toutes les 15 minutes pendant 24 heures

    Scénario: Notification reçue deux fois
      Étant donné qu'Aïcha a payé le "Pass 7 jours"
      Quand l'agrégateur envoie deux fois la même confirmation
      Alors un seul pass est activé

    Scénario: Notification non confirmée par l'agrégateur
      Quand une notification de paiement réussi arrive mais que l'agrégateur indique le paiement en attente
      Alors aucun pass n'est activé

    Scénario: Paiement resté en attente
      Étant donné qu'Aïcha a lancé un paiement il y a 16 minutes sans confirmation
      Quand la vérification automatique interroge l'agrégateur qui confirme le paiement
      Alors son pass est activé

    Scénario: Paiement abandonné
      Étant donné qu'Aïcha a lancé un paiement il y a 25 heures sans confirmation
      Quand la vérification automatique s'exécute
      Alors le paiement est marqué "expiré"

  Règle: Un nouvel achat prolonge le pass sans perdre de jours

    Scénario: Achat pendant un pass actif
      Étant donné qu'Aïcha a un pass actif jusqu'au "2027-03-04 09:00"
      Quand elle achète un nouveau "Pass 7 jours" le "2027-03-01 09:00"
      Alors son pass est actif jusqu'au "2027-03-11 09:00"

  Règle: Un remboursement retire uniquement la durée du pass remboursé

    Scénario: Remboursement d'un pass unique
      Étant donné qu'Aïcha a acheté un "Pass 7 jours" le "2027-02-27 09:00"
      Quand un administrateur rembourse cet achat le "2027-03-01 09:00"
      Alors elle n'a plus de pass actif

    Scénario: Remboursement d'un pass cumulé
      Étant donné qu'Aïcha a acheté un "Pass 7 jours" le "2027-02-25 09:00"
      Et qu'elle a acheté un second "Pass 7 jours" le "2027-03-01 09:00"
      Quand un administrateur rembourse le second achat
      Alors son pass est actif jusqu'au "2027-03-04 09:00"

  Règle: L'accès est vérifié au démarrage d'une tâche

    Scénario: Tâche commencée avant l'expiration
      Étant donné qu'Aïcha a un pass actif jusqu'au "2027-03-01 09:05"
      Et qu'elle commence "TCF EO tâche 3" le "2027-03-01 09:02"
      Quand le pass expire pendant la tâche
      Alors elle termine la tâche et reçoit son rapport

    Scénario: Tâche payante sans pass
      Étant donné qu'Aïcha n'a pas de pass actif
      Quand elle veut commencer "TCF EO tâche 2"
      Alors on lui propose le "Pass 7 jours"

  Règle: L'usage d'un pass est plafonné chaque jour

    Contexte:
      Étant donné que la limite d'usage raisonnable est de 20 tâches orales et 20 corrections écrites par jour

    Plan du scénario: Limite journalière atteinte
      Étant donné qu'Aïcha a un pass actif
      Et qu'elle a déjà fait 20 <activité> aujourd'hui
      Quand elle veut commencer "<tâche>"
      Alors la tâche ne démarre pas
      Et on lui indique qu'elle pourra reprendre demain

      Exemples:
        | activité            | tâche          |
        | tâches orales       | TCF EO tâche 1 |
        | corrections écrites | TCF EE tâche 2 |

    Scénario: Sous la limite journalière
      Étant donné qu'Aïcha a un pass actif
      Et qu'elle a déjà fait 19 tâches orales aujourd'hui
      Quand elle veut commencer "TCF EO tâche 1"
      Alors la tâche démarre
