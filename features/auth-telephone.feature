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

  Règle: Un code à usage unique confirme le numéro

    Contexte:
      Étant donné qu'un code de connexion expire après 5 minutes
      Et qu'après 5 codes erronés le numéro est bloqué pendant 15 minutes

    @ui
    Scénario: Connexion réussie avec le code reçu
      Quand Aïcha demande un code de connexion par "SMS"
      Et elle saisit le code reçu
      Alors elle est connectée

    Scénario: Code expiré
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit le code 6 minutes plus tard
      Alors la connexion est refusée avec le message « Ce code a expiré. Demande un nouveau code. »

    Scénario: Trop de tentatives
      Étant donné qu'Aïcha a demandé un code de connexion
      Quand elle saisit 5 codes erronés
      Alors le code est invalidé
      Et elle doit attendre 15 minutes avant d'en demander un autre

    Scénario: Code envoyé par WhatsApp
      Quand Aïcha demande un code de connexion par "WhatsApp"
      Alors un code lui est envoyé sur WhatsApp

  Règle: Les demandes de code sont limitées

    Contexte:
      Étant donné que les demandes de code sont limitées à 3 par numéro et à 10 par connexion internet, par heure

    Scénario: Trop de codes demandés pour un même numéro
      Étant donné qu'Aïcha a demandé 3 codes de connexion entre 9 h 00 et 9 h 20
      Quand elle demande un quatrième code à 9 h 40
      Alors aucun code n'est envoyé
      Et on lui indique qu'elle pourra en redemander un à 10 h 00

    Scénario: Trop de codes demandés depuis une même connexion internet
      Étant donné que 10 codes ont été demandés dans la dernière heure depuis la connexion internet d'Aïcha pour d'autres numéros
      Quand Aïcha demande un code de connexion
      Alors aucun code n'est envoyé
