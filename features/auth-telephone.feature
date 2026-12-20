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
