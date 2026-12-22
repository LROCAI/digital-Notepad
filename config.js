// Digital Notepad – Konfiguration für den OneDrive-Sync
// Anwendungs-ID (Client-ID) aus der Microsoft-App-Registrierung zwischen die Anführungszeichen einfügen
window.NOTIZBLOCK_CONFIG = {
  clientId: '9f7d6987-7e37-49cd-93ef-90992f759824',                                      // z. B. '1a2b3c4d-....'
  tenant: 'consumers',                                 // nur private Microsoft-Konten (outlook.com, hotmail, live)
  redirectUri: 'https://lrocai.github.io/digital-Notepad/',
  folder: 'Apps/Digital Notepad'                       // Ordner im OneDrive
};
