# E-Mail-Vorlagen zweisprachig (09.12.2026, Lenny; seit 15.12.2026 mit 6-stelligem Code)

Supabase schickt jede Mail mit derselben Vorlage, die Sprache des Nutzers kennt es dabei nicht. Deshalb steht Deutsch oben und Englisch darunter.
Der Link `{{ .ConfirmationURL }}` führt zurück in die Sprache, in der der Link angefordert wurde (`&lang=en` in `emailRedirectTo`, `js/community/daten.js`).

**Seit 15.12.2026 enthält jede Mail zusätzlich den 6-stelligen Code `{{ .Token }}`.** Der Link meldet nur das Gerät an, auf dem man die Mail öffnet
(z. B. Schul-Mail nur am iPad, Anmeldung am PC gestartet). Den Code gibt man im Anmelde-Blatt der App ein (`cmOtpCheck` → `verifyOtp` mit `type: 'email'`),
auf jedem Gerät. Link und Code stammen aus derselben Anforderung; wer eines davon benutzt, ist angemeldet.

Einfügen: Supabase → Authentication → Emails → Templates → jeweilige Vorlage → „Subject“ und „Message body“ (Ansicht „Source“) ersetzen → Save.
Die App nutzt nur zwei Vorlagen: **Magic Link** (bestehende Konten) und **Confirm signup** (erste Anmeldung mit einer neuen Adresse). **Beide brauchen
den Code**, sonst bekommen neue Nutzer keinen.

Gültigkeit und Länge: Supabase → Authentication → Sign In / Providers → Email → „Email OTP Expiration“ (Sekunden) und „Email OTP Length“.
- **Länge muss 6 sein** (Standard). Die App nimmt genau 6 Ziffern.
- **Gültigkeit 3600 Sekunden (1 Stunde) lassen** (Standard). Das reicht, um die Mail auf einem anderen Gerät zu öffnen; länger macht den kurzen Code
  angreifbarer (Supabase begrenzt die Versuche je IP, die App sperrt nach 5 falschen je Code). Wird sie doch geändert: `CM_CFG.otpMin` (Minuten) in
  `js/community/daten.js` gleich setzen, sonst passt die Meldung „Der Code ist abgelaufen“ nicht (Supabase meldet falsch und abgelaufen gleich,
  die App unterscheidet an der Zeit seit dem Versand). Der Text „gilt eine Stunde“ in der Vorlage ebenso.
- „Code erneut senden“ ist 60 s gesperrt (`CM_CFG.otpWait`), so lange wie Supabase zwischen zwei Mails an dieselbe Adresse wartet.

## Magic Link

Betreff:

```
Dein Anmelde-Code · Your sign-in code – Wave Checker
```

Text (HTML):

```html
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#0B1B3A;max-width:520px">
  <h2 style="margin:0 0 8px">Wave Checker</h2>
  <p>Hallo,<br>gib diesen Code in der App ein, um dich in der Wave-Checker-Community anzumelden. Das geht auf jedem Gerät, auch wenn du die Mail woanders liest:</p>
  <p style="margin:8px 0 16px;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:bold;letter-spacing:8px;color:#0B1B3A;background:#F1F4FA;border-radius:12px;padding:12px 16px;display:inline-block">{{ .Token }}</p>
  <p>Oder tippe auf dem Gerät, auf dem du diese Mail liest, auf den Knopf:</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Anmelden</a></p>
  <p style="color:#5B6478;font-size:13px">Code und Link gelten eine Stunde und nur einmal. Hast du das nicht angefordert, ignoriere diese Mail.</p>
  <hr style="border:none;border-top:1px solid #E4E6EB;margin:24px 0">
  <p>Hello,<br>enter this code in the app to sign in to the Wave Checker community. This works on any device, even if you read this email somewhere else:</p>
  <p style="margin:8px 0 16px;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:bold;letter-spacing:8px;color:#0B1B3A;background:#F1F4FA;border-radius:12px;padding:12px 16px;display:inline-block">{{ .Token }}</p>
  <p>Or tap the button on the device where you are reading this email:</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Sign in</a></p>
  <p style="color:#5B6478;font-size:13px">The code and the link are valid for one hour and work only once. If you didn't request this, you can ignore this email.</p>
</div>
```

## Confirm signup

Betreff:

```
Dein Anmelde-Code · Your sign-in code – Wave Checker
```

Text (HTML):

```html
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#0B1B3A;max-width:520px">
  <h2 style="margin:0 0 8px">Wave Checker</h2>
  <p>Willkommen!<br>Gib diesen Code in der App ein, um deine E-Mail-Adresse zu bestätigen und dein Konto für die Wave-Checker-Community anzulegen. Das geht auf jedem Gerät, auch wenn du die Mail woanders liest:</p>
  <p style="margin:8px 0 16px;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:bold;letter-spacing:8px;color:#0B1B3A;background:#F1F4FA;border-radius:12px;padding:12px 16px;display:inline-block">{{ .Token }}</p>
  <p>Oder tippe auf dem Gerät, auf dem du diese Mail liest, auf den Knopf:</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Adresse bestätigen</a></p>
  <p style="color:#5B6478;font-size:13px">Code und Link gelten eine Stunde und nur einmal. Hast du dich nicht angemeldet, ignoriere diese Mail. Es wird kein Konto angelegt.</p>
  <hr style="border:none;border-top:1px solid #E4E6EB;margin:24px 0">
  <p>Welcome!<br>Enter this code in the app to confirm your email address and create your account for the Wave Checker community. This works on any device, even if you read this email somewhere else:</p>
  <p style="margin:8px 0 16px;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:bold;letter-spacing:8px;color:#0B1B3A;background:#F1F4FA;border-radius:12px;padding:12px 16px;display:inline-block">{{ .Token }}</p>
  <p>Or tap the button on the device where you are reading this email:</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#1E5EFF;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">Confirm address</a></p>
  <p style="color:#5B6478;font-size:13px">The code and the link are valid for one hour and work only once. If you didn't sign up, you can ignore this email. No account will be created.</p>
</div>
```

## Prüfen

Nach dem Speichern in der App (einmal auf Deutsch, einmal mit `?lang=en`) eine Anmelde-Mail anfordern: Mail kommt zweisprachig mit großem Code.
1. Code: Anmeldung am PC anfordern, Mail am Handy/iPad öffnen, Code am PC eingeben → angemeldet am PC.
2. Link: Knopf in der Mail auf demselben Gerät → Community in derselben Sprache, angemeldet.
Ein alter oder schon benutzter Link zeigt „Der Anmelde-Link ist abgelaufen …“ bzw. „The sign-in link has expired …“ im Anmelde-Blatt (`CM_AUTHERR`),
ein falscher Code „Der Code stimmt nicht …“, ein alter Code „Der Code ist abgelaufen …“.

Frühere Fassung ohne Code (09.12.2026): Betreff „Dein Anmelde-Link · Your sign-in link – Wave Checker“, nur Knopf „Anmelden“ / „Sign in“.
