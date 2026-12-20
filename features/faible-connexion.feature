# language: fr
@v1.x @faible-connexion
Fonctionnalité: Utilisation avec une connexion faible ou coûteuse
  En tant que candidat avec un forfait internet limité
  Je veux que Tiguidou consomme peu de données et fonctionne hors ligne quand c'est possible
  Afin de m'entraîner sans me ruiner en data

  Scénario: Consommation estimée avant une séance orale
    Quand Aïcha s'apprête à démarrer une séance orale de 12 minutes
    Alors elle voit une estimation de la consommation de données de la séance

  Scénario: Entraînement de compréhension écrite hors ligne
    Étant donné qu'Aïcha a téléchargé un pack de compréhension écrite
    Et qu'elle n'a plus de connexion
    Quand elle répond aux questions du pack
    Alors ses réponses sont enregistrées sur son téléphone
    Et elles sont envoyées dès que la connexion revient

  Scénario: Soumission sans connexion
    Étant donné qu'Aïcha a rédigé un texte pour "TCF EE tâche 1"
    Et qu'elle perd la connexion au moment d'envoyer
    Quand la connexion revient
    Alors son texte est envoyé une seule fois
