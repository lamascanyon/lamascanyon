!macro customHeader
  !define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
  !define MUI_LANGDLL_REGISTRY_KEY "Software\LamasCanyon"
  !define MUI_LANGDLL_REGISTRY_VALUENAME "Installer Language"
!macroend

!macro customInstall
  !insertmacro MUI_LANGDLL_SAVELANGUAGE
!macroend
