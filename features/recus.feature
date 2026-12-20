# language: fr
@mvp @paiement
Fonctionnalité: Reçus de paiement
  En tant que candidat qui paie par Mobile Money
  Je veux un reçu pour chaque paiement
  Afin de prouver mon achat en cas de problème avec l'opérateur

  Contexte:
    Étant donné qu'Aïcha est connectée au Cameroun
    Et le produit "Pass 7 jours" à 2 500 FCFA pour 7 jours

  Règle: Chaque paiement confirmé produit un seul reçu, daté de la confirmation

    Scénario: Reçu d'un achat confirmé
      Étant donné que le paiement d'Aïcha pour le "Pass 7 jours" a été confirmé le "2027-03-01 08:00 UTC" avec la référence de l'agrégateur "REF-TEST-0001"
      Quand elle ouvre le reçu de ce paiement
      Alors le reçu indique:
        | produit   | Pass 7 jours           |
        | montant   | 2 500 FCFA (XAF)       |
        | date      | 1er mars 2027 à 9 h 00 |
        | référence | REF-TEST-0001          |
      Et le reçu ne mentionne aucune taxe

    Scénario: Paiement confirmé en retard
      Étant donné qu'Aïcha a lancé le paiement du "Pass 7 jours" le "2027-03-01 08:00 UTC"
      Et que la vérification automatique l'a confirmé le "2027-03-01 08:20 UTC"
      Quand elle ouvre le reçu de ce paiement
      Alors le reçu indique la date « 1er mars 2027 à 9 h 20 »

    Plan du scénario: Pas de reçu sans paiement confirmé
      Quand Aïcha achète le "Pass 7 jours" avec "MTN Mobile Money"
      Et que le paiement est "<état>"
      Alors aucun reçu n'est créé

      Exemples:
        | état       |
        | refusé     |
        | en attente |
        | expiré     |

    Scénario: Confirmation reçue deux fois
      Étant donné qu'Aïcha a payé le "Pass 7 jours"
      Quand l'agrégateur envoie deux fois la même confirmation
      Alors elle a un seul reçu pour ce paiement

  Règle: Le reçu est dans la devise et le fuseau du pays du candidat

    Scénario: Koffi en Côte d'Ivoire
      Étant donné que Koffi est connecté en Côte d'Ivoire
      Et que son paiement du "Pass 7 jours" a été confirmé le "2027-03-01 08:00 UTC"
      Quand il ouvre le reçu de ce paiement
      Alors le reçu indique le montant « 2 500 FCFA (XOF) »
      Et la date « 1er mars 2027 à 8 h 00 »

    Scénario: Un paiement confirmé tard le soir change de date au Cameroun
      Étant donné que le paiement d'Aïcha pour le "Pass 7 jours" a été confirmé le "2027-02-28 23:30 UTC"
      Quand elle ouvre le reçu de ce paiement
      Alors le reçu indique la date « 1er mars 2027 à 0 h 30 »

  Règle: Le candidat retrouve tous ses reçus dans son compte, et seulement les siens

    Scénario: Liste des reçus
      Étant donné qu'Aïcha a payé un "Pass 7 jours" le "2027-02-01", le "2027-02-15" et le "2027-03-01"
      Et que Koffi a payé un "Pass 7 jours" le "2027-02-20"
      Quand Aïcha consulte ses reçus
      Alors elle voit 3 reçus
      Et aucun reçu de Koffi

  Règle: Un paiement remboursé apparaît comme tel sur son reçu

    Scénario: Remboursement manuel
      Étant donné que le paiement d'Aïcha pour le "Pass 7 jours" a été confirmé le "2027-03-01 08:00 UTC"
      Quand un administrateur rembourse ce paiement le "2027-03-02"
      Alors le reçu de ce paiement est marqué "remboursé"
      Et il reste dans la liste de ses reçus

  Règle: À la suppression du compte, les reçus disparaissent de l'application mais les paiements restent tracés pour la comptabilité

    Scénario: Suppression du compte avec des paiements
      Étant donné qu'Aïcha a payé un "Pass 7 jours" le "2027-02-01"
      Quand la suppression de son compte est effectuée
      Alors ses reçus ne sont plus visibles dans l'application
      Et son paiement reste conservé sous forme pseudonymisée, consultable uniquement par la comptabilité
