# language: fr
@mvp @conformite
Fonctionnalité: Consentements facultatifs et conservation des données
  En tant que candidat
  Je veux choisir ce que Tiguidou fait de mes données et pouvoir changer d'avis
  Afin de garder le contrôle sur ma voix et mon numéro

  Contexte:
    Étant donné qu'Aïcha est connectée

  Règle: Les consentements « calibration » et « marketing » sont séparés, facultatifs, désactivés par défaut et révocables

    Scénario: Aucun consentement facultatif par défaut
      Étant donné qu'Aïcha vient de créer son compte
      Quand elle consulte ses consentements
      Alors ses consentements "calibration" et "marketing" sont inactifs

    Scénario: Accepter l'un n'accepte pas l'autre
      Quand Aïcha accepte l'utilisation de ses données pour la calibration
      Alors son consentement "calibration" est actif
      Et son consentement "marketing" reste inactif

    Scénario: Le service fonctionne sans consentement facultatif
      Étant donné qu'Aïcha a un pass actif
      Et qu'elle a accepté l'enregistrement de sa voix
      Mais qu'elle a refusé les consentements "calibration" et "marketing"
      Quand elle démarre "TCF EO tâche 1"
      Alors la tâche démarre

    Scénario: Retrait du consentement marketing
      Étant donné qu'Aïcha a accepté les messages promotionnels
      Quand elle retire son consentement "marketing"
      Et qu'une campagne promotionnelle est envoyée sur WhatsApp
      Alors Aïcha ne reçoit pas la campagne

    Plan du scénario: Les messages de service restent envoyés sans consentement marketing
      Étant donné qu'Aïcha a retiré son consentement "marketing"
      Quand un message "<message>" doit lui être envoyé
      Alors elle le reçoit

      Exemples:
        | message            |
        | code de connexion  |
        | activation du pass |

  Règle: Après un retrait du consentement « calibration », les données ne servent plus aux prochains ajustements

    # TODO(verify) avec l'avocat : maintien des correspondances déjà ajustées
    Scénario: Exclusion des prochains ajustements
      Étant donné qu'Aïcha a accepté l'utilisation de ses données pour la calibration
      Et que 2 de ses oraux font partie du jeu de calibration
      Quand elle retire son consentement "calibration" le "2027-03-01"
      Et que la correspondance est ajustée à nouveau le "2027-03-15"
      Alors aucun de ses oraux n'entre dans le nouvel ajustement
      Et la correspondance ajustée avant son retrait reste disponible

  Règle: Les enregistrements de voix sont supprimés après 90 jours, ou 24 mois au plus avec le consentement « calibration »

    Plan du scénario: Durée de conservation d'un enregistrement
      Étant donné qu'Aïcha a un enregistrement de voix datant d'il y a <âge>
      Et que son consentement "calibration" est "<consentement>"
      Quand la purge des enregistrements s'exécute
      Alors l'enregistrement est "<résultat>"

      Exemples:
        | âge               | consentement | résultat |
        | 89 jours          | inactif      | conservé |
        | 91 jours          | inactif      | supprimé |
        | 91 jours          | actif        | conservé |
        | 24 mois et 1 jour | actif        | supprimé |

    Scénario: Retour à la règle des 90 jours après un retrait
      Étant donné qu'Aïcha a un enregistrement de voix datant d'il y a 120 jours
      Et que son consentement "calibration" était actif
      Quand elle retire son consentement "calibration"
      Et que la purge des enregistrements s'exécute
      Alors l'enregistrement est "supprimé"

  Règle: À la suppression du compte, le numéro disparaît et seule une empreinte est gardée 12 mois

    Scénario: Le numéro est supprimé sous 24 heures
      Étant donné qu'Aïcha a le numéro "6 77 12 34 56" au Cameroun
      Quand elle demande la suppression de son compte le "2027-03-01 09:00"
      Alors son numéro de téléphone n'est plus conservé au plus tard le "2027-03-02 09:00"
      Et seule une empreinte non réversible de son numéro est conservée jusqu'au "2028-03-01"

    Scénario: Le diagnostic gratuit reste limité après une réinscription
      Étant donné qu'Aïcha a terminé un diagnostic le "2027-02-15"
      Et qu'elle a supprimé son compte le "2027-02-20"
      Quand elle se réinscrit avec le même numéro le "2027-03-01"
      Et qu'elle demande un nouveau diagnostic
      Alors le diagnostic gratuit lui est refusé jusqu'au "2027-03-17"

    Scénario: L'empreinte est supprimée après 12 mois
      Étant donné qu'Aïcha a supprimé son compte le "2027-03-01"
      Quand nous sommes le "2028-03-02"
      Alors aucune empreinte de son numéro n'est conservée

    Scénario: Les journaux d'analyse IA des passations sont purgés sous 7 jours
      Étant donné qu'Aïcha a 4 passations analysées par l'IA
      Et que Koffi a 2 passations analysées par l'IA
      Quand Aïcha demande la suppression de son compte
      Alors les journaux d'analyse IA de ses 4 passations sont supprimés au plus tard 7 jours après
      Et les journaux des passations de Koffi sont conservés
