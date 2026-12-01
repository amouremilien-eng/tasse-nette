# E-mails Supabase en français (à coller dans Authentication › Email Templates)

## Confirm signup
**Objet :** Votre fiche Tasse Nette

```html
<p>Bonjour,</p>
<p>Votre fiche de rentabilité est prête. Cliquez ci-dessous pour l'ouvrir et la garder dans votre compte Tasse Nette gratuit :</p>
<p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#6b4226;color:#fff8ee;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">Ouvrir ma fiche</a></p>
<p>Vous n'avez rien demandé ? Ignorez simplement cet e-mail.</p>
<p>Emilien Amour — <a href="https://www.tassenette.fr">tassenette.fr</a></p>
```

## Magic Link
**Objet :** Votre lien de connexion Tasse Nette

```html
<p>Bonjour,</p>
<p>Voici votre lien pour retrouver votre fiche et votre espace Tasse Nette :</p>
<p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#6b4226;color:#fff8ee;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">Ouvrir ma fiche</a></p>
<p>Ce lien n'est valable qu'une fois. Vous n'avez rien demandé ? Ignorez cet e-mail.</p>
<p>Emilien Amour — <a href="https://www.tassenette.fr">tassenette.fr</a></p>
```
