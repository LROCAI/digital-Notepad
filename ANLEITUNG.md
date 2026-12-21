# Digital Notepad auf Android installieren (ohne Microsoft-Registrierung)

Du brauchst nur ein kostenloses GitHub-Konto. Dort liegt die App, damit Chrome sie installieren kann. Eine Azure- oder Microsoft-Registrierung ist nicht nötig.

## 1. App online stellen (einmalig, am PC, ca. 10 Minuten)
1. Auf https://github.com ein Konto anlegen.
2. Oben rechts **+ › New repository** wählen:
   - Name: `notizblock`
   - **Public** auswählen. Öffentlich ist nur der Programmcode, deine Notizen bleiben auf deinem Gerät.
   - **Create repository** klicken.
3. **uploading an existing file** anklicken, den *Inhalt* dieses ZIP-Ordners hineinziehen und **Commit changes** klicken.
4. **Settings › Pages** öffnen:
   - Source: **Deploy from a branch**
   - Branch: **main**, Ordner **/ (root)**
   - Mit **Save** speichern.
5. Nach 1–2 Minuten ist die App unter `https://DEINNAME.github.io/notizblock/` erreichbar.

## 2. Auf dem Android-Gerät installieren
1. Die Adresse in **Chrome** öffnen.
2. Im Menü **⋮** auf **App installieren** tippen. Je nach Version heisst es auch «Zum Startbildschirm hinzufügen».
3. Fertig: Digital Notepad erscheint mit eigenem Icon im Startbildschirm und in der App-Übersicht. Die App öffnet sich im Vollbild und funktioniert auch offline.

## Sichern in OneDrive
- In der Bibliothek auf **Sichern** tippen. Es öffnet sich das Android-Teilen-Menü. Dort **OneDrive** wählen und den Zielordner bestätigen.
- Zum Wiederherstellen auf **Wiederherstellen** tippen und die Sicherungsdatei auswählen. Im Dateiauswahl-Dialog ist OneDrive als Quelle aufgeführt, wenn die OneDrive-App installiert ist.

## Updates
Neue Dateien im GitHub-Repository hochladen und die bestehenden überschreiben. Die App holt sich die neue Version beim nächsten Start.

## Wichtig
- Die Notizen liegen in der App auf dem Gerät. Wenn du die App deinstallierst oder die Chrome-Daten löschst, sind sie weg. Mache deshalb regelmässig eine **Sicherung**.
- `config.js` bleibt leer. Sie wird nur für einen späteren automatischen OneDrive-Sync gebraucht.

© Rocco Lauria 2027
