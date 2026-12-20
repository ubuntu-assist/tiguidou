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
      Et l'opérateur refuse le paiement
      Alors aucun pass n'est activé
      Et elle voit « Le paiement n'est pas passé. Aucun montant n'a été débité de notre côté. Réessaie ou choisis un autre moyen. »

    Scénario: Le montant est dans la devise du pays
      Étant donné que Koffi est connecté en Côte d'Ivoire
      Quand Koffi achète le "Pass 7 jours"
      Alors le paiement demandé est de 2 500 en "XOF"

  Règle: Les notifications de paiement sont fiables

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
