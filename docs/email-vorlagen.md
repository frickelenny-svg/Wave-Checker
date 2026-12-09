# E-Mail-Vorlagen zweisprachig (09.12.2026, Lenny)

Supabase schickt jede Mail mit derselben Vorlage, die Sprache des Nutzers kennt es dabei nicht. Deshalb steht Deutsch oben und Englisch darunter.
Der Link `{{ .ConfirmationURL }}` führt zurück in die Sprache, in der der Link angefordert wurde (`&lang=en` in `emailRedirectTo`, `js/community/daten.js`).

Einfügen: Supabase → Authentication → Emails → Templates → jeweilige Vorlage → „Subject“ und „Message body“ (Ansicht „Source“) ersetzen → Save.
Die App nutzt nur zwei Vorlagen: **Magic Link** (bestehende Konten) und **Confirm signup** (erste Anmeldung mit einer neuen Adresse).

## Magic Link

Betreff:

```
Dein Anmelde-Link · Your sign-in link – Wave Checker
```

Text (HTML):

```html
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#0B1B3A;max-width:520px">
  <h2 style="margin:0 0 8px">Wave Checker</h2>
  <p>Hallo,<br>tippe auf den Knopf, um dich in der Wave-Checker-Community anzumelden. Der Link gilt eine Stunde und nur einmal.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Anmelden</a></p>
  <p style="color:#5B6478;font-size:13px">Hast du das nicht angefordert, ignoriere diese Mail.</p>
  <hr style="border:none;border-top:1px solid #E4E6EB;margin:24px 0">
  <p>Hello,<br>tap the button to sign in to the Wave Checker community. The link is valid for one hour and works only once.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Sign in</a></p>
  <p style="color:#5B6478;font-size:13px">If you didn't request this, you can ignore this email.</p>
</div>
```

## Confirm signup

Betreff:

```
Bestätige deine Anmeldung · Confirm your sign-up – Wave Checker
```

Text (HTML):

```html
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#0B1B3A;max-width:520px">
  <h2 style="margin:0 0 8px">Wave Checker</h2>
  <p>Willkommen!<br>Tippe auf den Knopf, um deine E-Mail-Adresse zu bestätigen und dein Konto für die Wave-Checker-Community anzulegen.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Adresse bestätigen</a></p>
  <p style="color:#5B6478;font-size:13px">Hast du dich nicht angemeldet, ignoriere diese Mail. Es wird kein Konto angelegt.</p>
  <hr style="border:none;border-top:1px solid #E4E6EB;margin:24px 0">
  <p>Welcome!<br>Tap the button to confirm your email address and create your account for the Wave Checker community.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Confirm address</a></p>
  <p style="color:#5B6478;font-size:13px">If you didn't sign up, you can ignore this email. No account will be created.</p>
</div>
```

## Prüfen

Nach dem Speichern in der App (einmal auf Deutsch, einmal mit `?lang=en`) einen Anmelde-Link anfordern: Mail kommt zweisprachig, der Knopf öffnet die
Community in derselben Sprache. Ein alter oder schon benutzter Link zeigt „Der Anmelde-Link ist abgelaufen …“ bzw. „The sign-in link has expired …“
im Anmelde-Blatt (`CM_AUTHERR`).
