# language: fr
@mvp @auth
Fonctionnalité: Connexion par numéro de téléphone
  En tant que candidat sans adresse e-mail habituelle
  Je veux me connecter avec mon numéro de téléphone
  Afin d'accéder à mes résultats sur n'importe quel téléphone

  Contexte:
    Étant donné qu'Aïcha a le numéro "6 77 12 34 56" au Cameroun

  Règle: Le numéro est normalisé au format international

    Scénario: Normalisation d'un numéro camerounais
      Quand Aïcha saisit son numéro
      Alors le numéro enregistré est "+237677123456"

    Scénario: Normalisation d'un numéro ivoirien
      Étant donné que Koffi a le numéro "07 08 12 34 56" en Côte d'Ivoire
      Quand Koffi saisit son numéro
      Alors le numéro enregistré est "+2250708123456"

    @wip
    Plan du scénario: Variantes de saisie d'un numéro camerounais
      Quand Aïcha saisit le numéro "<saisie>"
      Alors le numéro enregistré est "+237677123456"

      Exemples:
        | saisie              |
        | +237 6 77 12 34 56  |
        | +237677123456       |
        | 00237 6 77 12 34 56 |
        | 677.12.34.56        |
        | 6-77-12-34-56       |
        | +237.677.12.34.56   |
        | 237677123456        |
        | 237 6 77 12 34 56   |

    @wip
    Plan du scénario: Variantes de saisie d'un numéro ivoirien
      Étant donné que Koffi a le numéro "07 08 12 34 56" en Côte d'Ivoire
      Quand Koffi saisit le numéro "<saisie>"
      Alors le numéro enregistré est "+2250708123456"

      Exemples:
        | saisie               |
        | +225 07 08 12 34 56  |
        | +2250708123456       |
        | 00225 07 08 12 34 56 |
        | 07.08.12.34.56       |
        | 07-08-12-34-56       |
        | 2250708123456        |
        | 225 07 08 12 34 56   |

    Scénario: Numéro de l'autre pays de lancement
      Quand Aïcha saisit le numéro "+225 07 08 12 34 56"
      Alors le numéro enregistré est "+2250708123456"

  Règle: Seuls les numéros du Cameroun et de la Côte d'Ivoire sont acceptés

    Plan du scénario: Numéro camerounais invalide
      Quand Aïcha saisit le numéro "<saisie>"
      Alors le numéro est refusé avec le message « Ce numéro n'est pas valide. »

      Exemples:
        | saisie          |
        | 6 77 12 34 5    |
        | 6 77 12 34 567  |
        | 6 77 12 AB 56   |
        | +237 6 77 12 34 |

    Plan du scénario: Numéro ivoirien invalide
      Étant donné que Koffi a le numéro "07 08 12 34 56" en Côte d'Ivoire
      Quand Koffi saisit le numéro "<saisie>"
      Alors le numéro est refusé avec le message « Ce numéro n'est pas valide. »

      Exemples:
        | saisie             |
        | 07 08 12 34 5      |
        | +225 7 08 12 34 56 |
        | 07 08 12 34 567    |
        | 07 O8 12 34 56     |

    Plan du scénario: Numéro d'un autre pays
      Quand Aïcha saisit le numéro "<saisie>"
      Alors le numéro est refusé avec le message « Tiguidou est disponible au Cameroun et en Côte d'Ivoire pour l'instant. »

      Exemples:
        | saisie             |
        | +33 6 12 34 56 78  |
        | 0033 6 12 34 56 78 |
        | +221 77 123 45 67  |

  Règle: Un code à usage unique confirme le numéro

    Contexte:
      Étant donné qu'un code de connexion expire après 5 minutes
      Et qu'après 5 codes erronés le numéro est bloqué pendant 15 minutes

    @ui
    Scénario: Connexion réussie avec le code reçu
      Quand Aïcha demande un code de connexion par "SMS"
      Et elle saisit le code reçu
      Alors elle est connectée

    Scénario: Le code est envoyé sur WhatsApp par défaut
      Quand Aïcha demande un code de connexion
      Alors un code lui est envoyé sur WhatsApp

    Scénario: Code envoyé par WhatsApp
      Quand Aïcha demande un code de connexion par "WhatsApp"
      Alors un code lui est envoyé sur WhatsApp

    @wip
    Scénario: Le message du code met en garde contre le partage
      Étant donné que le prochain code de connexion généré est "482913"
      Quand Aïcha demande un code de connexion
      # WhatsApp : espace insécable avant « : » (docs/12)
      Alors le message envoyé est « Ton code Tiguidou : 482913. Il expire dans 5 minutes. Ne le partage avec personne, y compris quelqu'un qui dit travailler pour Tiguidou. »
      Et la vérification de contenu l'accepte

    @wip
    Scénario: Le message SMS du code tient en un seul SMS
      Étant donné que le prochain code de connexion généré est "482913"
      Quand Aïcha demande un code de connexion par "SMS"
      # SMS : espaces simples, alphabet GSM 7 bits uniquement
      Alors le message envoyé est « Ton code Tiguidou : 482913. Il expire dans 5 minutes. Ne le partage avec personne, y compris quelqu'un qui dit travailler pour Tiguidou. »
      Et il n'utilise que l'alphabet SMS standard, en 160 caractères au plus
      Et la vérification de contenu l'accepte

    Plan du scénario: Code erroné avant la limite
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit <saisie>
      Alors la connexion est refusée avec le message « Code incorrect. Il te reste <restants> essais. »

      Exemples:
        | saisie          | restants |
        | 1 code erroné   | 4        |
        | 3 codes erronés | 2        |

    Scénario: Le bon code est accepté après des codes erronés
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit 4 codes erronés
      Et elle saisit le code reçu
      Alors elle est connectée

    Scénario: Code saisi juste avant l'expiration
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit le code 4 minutes et 59 secondes plus tard
      Alors elle est connectée

    Scénario: Code saisi à l'instant de l'expiration
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit le code 5 minutes plus tard
      Alors la connexion est refusée avec le message « Ce code a expiré. Demande un nouveau code. »

    Scénario: Code expiré
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit le code 6 minutes plus tard
      Alors la connexion est refusée avec le message « Ce code a expiré. Demande un nouveau code. »

    @wip
    Scénario: Un code ne sert qu'une seule fois
      Étant donné qu'Aïcha s'est connectée avec le code reçu
      Quand ce même code est saisi à nouveau pour son numéro
      Alors la connexion est refusée avec le message « Ce code n'est plus valable. Demande un nouveau code. »

    @wip
    Scénario: Un nouveau code remplace le précédent
      Étant donné qu'Aïcha a demandé un code de connexion à 9 h 00
      Et qu'elle a demandé un nouveau code à 9 h 02
      Quand elle saisit le premier code à 9 h 03
      Alors la connexion est refusée avec le message « Ce code n'est plus valable. Demande un nouveau code. »
      Et le second code reste valable

    Scénario: Trop de tentatives
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit 5 codes erronés
      Alors le code est invalidé
      Et elle doit attendre 15 minutes avant d'en demander un autre

    Plan du scénario: Demande de code pendant le blocage
      Étant donné qu'Aïcha a saisi 5 codes erronés à 9 h 10
      Quand elle demande un code de connexion par "<canal>" à <heure>
      Alors aucun code n'est envoyé
      Et on lui indique « Trop d'essais. Réessaie dans <restantes> minutes. »

      Exemples:
        | canal    | heure  | restantes |
        | WhatsApp | 9 h 20 | 5         |
        | SMS      | 9 h 11 | 14        |

    Scénario: Nouvelle demande dès la fin du blocage
      Étant donné qu'Aïcha a saisi 5 codes erronés à 9 h 10
      Quand elle demande un code de connexion à 9 h 25
      Alors un code lui est envoyé sur WhatsApp

    Scénario: Le SMS est proposé si WhatsApp ne peut pas livrer le code
      Étant donné que le numéro d'Aïcha ne peut pas recevoir de message WhatsApp
      Quand Aïcha demande un code de connexion
      Alors on lui propose « Recevoir le code par SMS »
      Et aucun code ne lui est envoyé par SMS sans son accord

    Scénario: Code reçu par SMS après un échec WhatsApp
      Étant donné que la livraison WhatsApp du code d'Aïcha a échoué
      Quand elle choisit « Recevoir le code par SMS »
      Et elle saisit le code reçu
      Alors elle est connectée

  Règle: Les demandes de code sont limitées

    Contexte:
      Étant donné que les demandes de code sont limitées à 3 par numéro et à 60 par connexion internet, par heure

    Scénario: Trop de codes demandés pour un même numéro
      Étant donné qu'Aïcha a demandé 3 codes de connexion entre 9 h 00 et 9 h 20
      Quand elle demande un quatrième code à 9 h 40
      Alors aucun code n'est envoyé
      Et on lui indique qu'elle pourra en redemander un à 10 h 00

    Scénario: Un envoi échoué ne compte pas dans la limite
      Étant donné qu'Aïcha a reçu 2 codes de connexion à 9 h 00 et à 9 h 10
      Et que l'envoi WhatsApp d'un troisième code a échoué à 9 h 20
      Quand elle choisit « Recevoir le code par SMS » à 9 h 40
      Alors un code lui est envoyé par SMS

    Scénario: Le renvoi par SMS compte comme une nouvelle demande
      Étant donné qu'Aïcha a reçu 2 codes de connexion à 9 h 00 et à 9 h 10
      Et que l'envoi WhatsApp d'un troisième code a échoué à 9 h 20
      Et qu'elle a reçu le code par SMS à 9 h 40
      Quand elle demande un code de connexion à 9 h 50
      Alors aucun code n'est envoyé
      Et on lui indique qu'elle pourra en redemander un à 10 h 00

    Scénario: Trop de codes demandés depuis une même connexion internet
      Étant donné que 60 codes ont été demandés dans la dernière heure depuis la connexion internet d'Aïcha pour d'autres numéros
      Quand Aïcha demande un code de connexion
      Alors aucun code n'est envoyé
      Et on lui indique « Trop de demandes depuis cette connexion. Réessaie un peu plus tard. »

    Scénario: Une connexion internet partagée reste utilisable sous la limite
      Étant donné que 59 codes ont été demandés dans la dernière heure depuis la connexion internet d'Aïcha pour d'autres numéros
      Quand Aïcha demande un code de connexion
      Alors un code lui est envoyé sur WhatsApp

  Règle: La première connexion confirmée crée le compte du candidat

    Scénario: Première connexion avec un numéro inconnu
      Étant donné qu'aucun compte n'existe pour le numéro d'Aïcha
      Quand Aïcha demande un code de connexion
      Et elle saisit le code reçu
      Alors un compte candidat est créé pour le numéro "+237677123456" au Cameroun
      Et son nom, son examen visé et son objectif NCLC restent à renseigner

    Scénario: Première connexion avec un numéro de l'autre pays de lancement
      Étant donné que Moussa a le numéro "+225 07 08 12 34 56" au Cameroun
      Quand Moussa demande un code de connexion
      Et il saisit le code reçu
      Alors un compte candidat est créé pour le numéro "+2250708123456" en Côte d'Ivoire

    Scénario: Aucun compte sans code confirmé
      Étant donné qu'aucun compte n'existe pour le numéro d'Aïcha
      Quand Aïcha demande un code de connexion
      Et elle ne saisit pas le code
      Alors aucun compte n'est créé

    Scénario: Connexion avec un numéro déjà connu
      Étant donné qu'Aïcha a déjà un compte
      Quand Aïcha demande un code de connexion
      Et elle saisit le code reçu
      Alors elle est connectée à son compte existant
      Et aucun nouveau compte n'est créé
