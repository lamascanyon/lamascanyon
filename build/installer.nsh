!include "FileFunc.nsh"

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
  ; Stop LamasCanyon and all managed server processes so no background process locks files
  nsExec::Exec 'taskkill /F /IM LamasCanyon.exe /T'
  nsExec::Exec 'taskkill /F /IM httpd.exe /T'
  nsExec::Exec 'taskkill /F /IM nginx.exe /T'
  nsExec::Exec 'taskkill /F /IM iisexpress.exe /T'
  nsExec::Exec 'taskkill /F /IM php-cgi.exe /T'
  nsExec::Exec 'taskkill /F /IM mysqld.exe /T'
  nsExec::Exec 'taskkill /F /IM postgres.exe /T'
  nsExec::Exec 'taskkill /F /IM mongod.exe /T'
  nsExec::Exec 'taskkill /F /IM redis-server.exe /T'
  nsExec::Exec 'taskkill /F /IM memcached.exe /T'
  nsExec::Exec 'taskkill /F /IM mailpit.exe /T'
  nsExec::Exec 'taskkill /F /IM ngrok.exe /T'

  ; During an in-place upgrade (--updated) or silent uninstall, ALWAYS preserve user configs, PHP versions, DBs, and projects!
  ClearErrors
  ${GetOptions} $CMDLINE "--updated" $R0
  IfErrors 0 skip_data_wipe
  IfSilent skip_data_wipe

    ; Clean LamasCanyon entries from Windows hosts file
    nsExec::Exec 'powershell.exe -NoProfile -WindowStyle Hidden -EncodedCommand JABoACAAPQAgACIAJABlAG4AdgA6AFMAeQBzAHQAZQBtAFIAbwBvAHQAXABTAHkAcwB0AGUAbQAzADIAXABkAHIAaQB2AGUAcgBzAFwAZQB0AGMAXABoAG8AcwB0AHMAIgA7ACAAaQBmACAAKABUAGUAcwB0AC0AUABhAHQAaAAgACQAaAApACAAewAgACQAYwAgAD0AIABHAGUAdAAtAEMAbwBuAHQAZQBuAHQAIAAkAGgAIAAtAFIAYQB3ADsAIAAkAGMAIAA9ACAAWwByAGUAZwBlAHgAXQA6ADoAUgBlAHAAbABhAGMAZQAoACQAYwAsACAAIgAoAD8AcwApAFwAcgA/AFwAbgA/ACMAIABCAEUARwBJAE4AIABMAGEAbQBhAHMAQwBhAG4AeQBvAG4ALgAqAD8AIwAgAEUATgBEACAATABhAG0AYQBzAEMAYQBuAHkAbwBuAFwAcgA/AFwAbgA/ACIALAAgACIAIgApADsAIABTAGUAdAAtAEMAbwBuAHQAZQBuAHQAIAAtAFAAYQB0AGgAIAAkAGgAIAAtAFYAYQBsAHUAZQAgACQAYwAgAC0ARQBuAGMAbwBkAGkAbgBnACAAQQBTAEMASQBJACAAfQA='

    ; Remove AppData, LocalAppData, and Registry traces
    RMDir /r "$APPDATA\LamasCanyon"
    RMDir /r "$LOCALAPPDATA\LamasCanyon"
    DeleteRegKey HKCU "Software\LamasCanyon"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "LamasCanyon"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.LamasCanyon"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.lamascanyon.app"

    ; Ask before wiping C:\LamasCanyon (projects, PHP versions & databases); default NO in silent mode
    IfFileExists "C:\LamasCanyon\*.*" 0 skip_data_wipe
      MessageBox MB_YESNO|MB_ICONQUESTION "C:\LamasCanyon klasörü (projeler, kurulu PHP sürümleri ve veritabanları) de tamamen silinsin mi?$\r$\n$\r$\nEvet derseniz bilgisayarda hiçbir iz bırakılmaz." /SD IDNO IDNO skip_data_wipe
      RMDir /r "C:\LamasCanyon"

  skip_data_wipe:
!macroend
