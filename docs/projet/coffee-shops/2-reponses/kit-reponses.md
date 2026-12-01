# Kit de réponses aux cafés

Copier, adapter le prénom et le nom du café, envoyer dans le même fil Gmail (Benjamin en copie cachée).
Ton : simple, chaleureux, on tutoie jamais en premier. Signature : Emil.

**Prix indicatifs, à valider avec Benjamin avant le premier envoi :**
- Site : 490 € la création, puis 29 €/mois (hébergement, mises à jour, petites modifications).
- Tableau de bord : 39 €/mois, premier mois offert, sans engagement.
- Publicité Instagram/Facebook + suivi Google Tag Manager : 150 €/mois de gestion, plus le budget pub choisi par le café (conseillé : 100 à 200 €/mois).
- Pack site + tableau de bord : 490 € puis 59 €/mois.

---

## 1. « Intéressé, dites-m'en plus »
> Bonjour [Prénom],
> Merci beaucoup pour votre retour, ça nous fait vraiment plaisir.
> Le plus simple serait de passer vous voir 20 minutes au café, à l'heure la plus calme pour vous. On vous montre le tableau de bord en vrai, et si vous avez accès à votre espace Enedis, on peut même afficher vos propres chiffres sur place.
> Au passage, quel logiciel de caisse utilisez-vous ? Selon le cas, vos ventes peuvent remonter automatiquement dans le tableau de bord.
> Est-ce qu'un créneau [jour] ou [jour] en milieu d'après-midi vous irait ?
> Belle journée,
> Emil

## 2. « Combien ça coûte ? »
> Bonjour [Prénom],
> Bien sûr. Pour le tableau de bord, c'est 39 € par mois, sans engagement, et le premier mois est offert : vous voyez ce qu'il vous fait économiser avant de payer quoi que ce soit.
> Pour le site, c'est 490 € pour la création, puis 29 € par mois pour l'hébergement et les mises à jour.
> Dans les cafés qu'on a étudiés, la machine allumée la nuit et un abonnement électrique trop puissant représentent souvent 400 à 700 € par an : le tableau de bord se rembourse en général tout seul.
> On peut en parler 20 minutes au café si vous voulez ?
> Emil

## 3. « On a déjà un site »
> Bonjour [Prénom],
> Pas de souci, et il est très bien ! Dans ce cas, le tableau de bord est sûrement le plus utile pour vous : il ne touche pas à votre site, il vous dit simplement ce que vous coûte chaque boisson et où part l'électricité.
> Et si un jour vous voulez savoir combien de personnes trouvent le café grâce au site, on peut y ajouter un suivi des visites (Google Tag Manager) sans rien changer au design.
> Emil

## 4. « Seulement le site m'intéresse »
> Bonjour [Prénom],
> Parfait. Pour démarrer, il nous faudrait : 5 à 10 photos du café et des boissons, votre carte avec les prix, vos horaires, et votre logo si vous en avez un.
> On vous envoie une première version sous 7 jours, vous la corrigez autant que nécessaire, et on la met en ligne quand vous êtes satisfait.
> Emil

## 5. « Seulement le tableau de bord m'intéresse »
> Bonjour [Prénom],
> Super. Pour le mettre en place, il nous faut :
> 1. votre accord pour lire vos données de consommation Linky (un simple formulaire à signer, rien à installer) ;
> 2. vos derniers prix d'achat : café, lait, gobelets ;
> 3. vos prix de vente ;
> 4. le nom de votre logiciel de caisse (SumUp, Zelty, Lightspeed…) : si on peut s'y brancher, vos ventes remontent toutes seules, sans rien saisir.
> On s'occupe du reste, et vous recevez votre premier bilan sous une semaine.
> Emil

## 6. « Pas le temps en ce moment »
> Bonjour [Prénom],
> Je comprends tout à fait, surtout en cette période. Je vous recontacte en janvier si ça vous va ? D'ici là, si vous avez une question sur votre facture d'électricité, n'hésitez pas, on regarde avec plaisir.
> Belle fin d'année,
> Emil

## 7. « Non merci »
> Bonjour [Prénom],
> Merci d'avoir pris le temps de répondre, c'est déjà beaucoup. Et si vous avez une seconde : qu'est-ce qui vous ferait dire oui à un outil comme celui-là ? Votre avis nous aide vraiment à l'améliorer.
> Bonne continuation et à bientôt au comptoir,
> Emil

## 8. « Comment vous accédez à mes données ? C'est sûr ? »
> Bonjour [Prénom],
> Bonne question. Les données viennent d'Enedis, le gestionnaire du compteur Linky. Elles ne sont accessibles qu'avec votre accord écrit, que vous pouvez retirer à tout moment. On ne voit que votre consommation électrique, rien d'autre (pas vos factures bancaires, pas vos clients), et on ne la partage avec personne.
> Emil

## 9. « Qui êtes-vous ? »
> Bonjour [Prénom],
> On est deux frères, Emil et Benjamin, passionnés de café. On a remarqué que beaucoup de coffee shops ne savent pas exactement ce que leur coûte chaque tasse, ni combien leur machine consomme la nuit. On a donc créé un outil simple pour le voir en un coup d'œil, et on propose aussi des sites pour les cafés qui n'en ont pas.
> Emil

## 10. Relance unique (pas de réponse après 7 jours)
> Bonjour,
> Je me permets une petite relance au cas où mon message serait passé sous la pile. Pas de souci si ce n'est pas le moment, une réponse en un mot nous aide déjà beaucoup.
> Belle journée,
> Emil

---

## Pendant le rendez-vous au café (20 min)
1. Montrer le tableau de bord de démo (`3-demo/demo-linky.html`) et, si possible, charger leur vrai relevé Linky.
2. Poser 4 questions : combien de tasses par jour ? quels horaires ? qui gère les commandes de café et de lait ? **quelle caisse utilisez-vous ?** (SumUp, Zelty, Lightspeed, L'Addition… : on vérifie ensuite si son API donne les ventes article par article)
3. Proposer le premier mois offert. Ne rien faire signer le jour même, envoyer le devis le soir (`4-admin/`).
