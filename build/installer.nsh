!macro customHeader
  !define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
  !define MUI_LANGDLL_REGISTRY_KEY "Software\LamasCanyon"
  !define MUI_LANGDLL_REGISTRY_VALUENAME "Installer Language"
!macroend

!macro customInstall
  !insertmacro MUI_LANGDLL_SAVELANGUAGE
  IfSilent 0 skip_silent_relaunch
    Exec '"$INSTDIR\LamasCanyon.exe"'
  skip_silent_relaunch:
!macroend

!macro customUnInstall
  ; Stop LamasCanyon and all managed server processes so no background process remains
  nsExec::Exec 'taskkill /F /IM LamasCanyon.exe /T'
  nsExec::Exec 'taskkill /F /IM httpd.exe /T'
  nsExec::Exec 'taskkill /F /IM nginx.exe /T'
  nsExec::Exec 'taskkill /F /IM php-cgi.exe /T'
  nsExec::Exec 'taskkill /F /IM mysqld.exe /T'
  nsExec::Exec 'taskkill /F /IM postgres.exe /T'
  nsExec::Exec 'taskkill /F /IM mongod.exe /T'
  nsExec::Exec 'taskkill /F /IM redis-server.exe /T'
  nsExec::Exec 'taskkill /F /IM memcached.exe /T'
  nsExec::Exec 'taskkill /F /IM mailpit.exe /T'
  nsExec::Exec 'taskkill /F /IM ngrok.exe /T'

  ; Clean LamasCanyon entries from Windows hosts file
  nsExec::Exec 'powershell.exe -NoProfile -WindowStyle Hidden -EncodedCommand JABoACAAPQAgACIAJABlAG4AdgA6AFMAeQBzAHQAZQBtAFIAbwBvAHQAXABTAHkAcwB0AGUAbQAzADIAXABkAHIAaQB2AGUAcgBzAFwAZQB0AGMAXABoAG8AcwB0AHMAIgA7ACAAaQBmACAAKABUAGUAcwB0AC0AUABhAHQAaAAgACQAaAApACAAewAgACQAYwAgAD0AIABHAGUAdAAtAEMAbwBuAHQAZQBuAHQAIAAkAGgAIAAtAFIAYQB3ADsAIAAkAGMAIAA9ACAAWwByAGUAZwBlAHgAXQA6ADoAUgBlAHAAbABhAGMAZQAoACQAYwAsACAAIgAoAD8AcwApAFwAcgA/AFwAbgA/ACMAIABCAEUARwBJAE4AIABMAGEAbQBhAHMAQwBhAG4AeQBvAG4ALgAqAD8AIwAgAEUATgBEACAATABhAG0AYQBzAEMAYQBuAHkAbwBuAFwAcgA/AFwAbgA/ACIALAAgACIAIgApADsAIABTAGUAdAAtAEMAbwBuAHQAZQBuAHQAIAAtAFAAYQB0AGgAIAAkAGgAIAAtAFYAYQBsAHUAZQAgACQAYwAgAC0ARQBuAGMAbwBkAGkAbgBnACAAQQBTAEMASQBJACAAfQA='

  ; Remove AppData, LocalAppData, and Registry traces
  RMDir /r "$APPDATA\LamasCanyon"
  RMDir /r "$LOCALAPPDATA\LamasCanyon"
  DeleteRegKey HKCU "Software\LamasCanyon"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "LamasCanyon"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.LamasCanyon"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.lamascanyon.app"

  ; Ask before wiping C:\LamasCanyon (projects & databases), default YES in silent uninstall
  IfFileExists "C:\LamasCanyon\*.*" 0 skip_root_wipe
    MessageBox MB_YESNO|MB_ICONQUESTION "C:\LamasCanyon klasörü (projeler, veritabanları ve kurulu paketler) de tamamen silinsin mi?$\r$\n$\r$\nEvet derseniz bilgisayarda hiçbir iz bırakılmaz." /SD IDYES IDNO skip_root_wipe
    RMDir /r "C:\LamasCanyon"
  skip_root_wipe:
!macroend
