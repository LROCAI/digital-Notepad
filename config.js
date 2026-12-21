// Digital Notepad – Konfiguration für den OneDrive-Sync
// 1) In der Microsoft-App-Registrierung die «Anwendungs-ID (Client-ID)» kopieren
// 2) Hier zwischen die Anführungszeichen einfügen und die Datei wieder hochladen
window.NOTIZBLOCK_CONFIG = {
  clientId: '',              // z. B. '1a2b3c4d-....'
  tenant: 'common',          // 'common' = private Microsoft-Konten und Geschäftskonten
  folder: 'Apps/Notizblock'  // Ordner im OneDrive, in dem die Notizen liegen
};
