!macro customHeader
  !define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
  !define MUI_LANGDLL_REGISTRY_KEY "Software\LamasCanyon"
  !define MUI_LANGDLL_REGISTRY_VALUENAME "Installer Language"
!macroend

!macro customInstall
  !insertmacro MUI_LANGDLL_SAVELANGUAGE
!macroend

!macro customUnInstall
  ; Stop LamasCanyon and all managed server processes so no background process remains
  nsExec::ExecToLog 'taskkill /F /IM LamasCanyon.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM httpd.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM nginx.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM php-cgi.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM mysqld.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM postgres.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM mongod.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM redis-server.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM memcached.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM mailpit.exe /T'
  nsExec::ExecToLog 'taskkill /F /IM ngrok.exe /T'

  ; Clean LamasCanyon entries from Windows hosts file
  nsExec::ExecToLog 'powershell.exe -NoProfile -WindowStyle Hidden -Command "$h = \"$env:SystemRoot\System32\drivers\etc\hosts\"; if (Test-Path $h) { $c = Get-Content $h -Raw; $c = [regex]::Replace($c, \"(?s)\r?\n?# BEGIN LamasCanyon.*?# END LamasCanyon\r?\n?\", \"\"); Set-Content -Path $h -Value $c -Encoding ASCII }"'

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
