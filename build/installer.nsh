; Leaves Windows clean on removal: no start-up entry, and the screensaver that was set before the app replaced it.
!macro restoreDesktopValue NAME
  ReadRegStr $1 HKCU "Software\AmbientDisplay" "${NAME}"
  ${if} $1 == ""
    DeleteRegValue HKCU "Control Panel\Desktop" "${NAME}"
  ${else}
    WriteRegStr HKCU "Control Panel\Desktop" "${NAME}" $1
  ${endIf}
!macroend
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ReadRegStr $0 HKCU "Control Panel\Desktop" "SCRNSAVE.EXE"
    ${if} $0 == "$INSTDIR\AmbientDisplay.scr"
      !insertmacro restoreDesktopValue "SCRNSAVE.EXE"
      !insertmacro restoreDesktopValue "ScreenSaveActive"
      !insertmacro restoreDesktopValue "ScreenSaveTimeOut"
      !insertmacro restoreDesktopValue "ScreenSaverIsSecure"
      ; Tells Windows about the restored values, so that a screensaver that locks the PC works at once.
      ReadRegStr $1 HKCU "Control Panel\Desktop" "ScreenSaveTimeOut"
      ${if} $1 != ""
        System::Call 'user32::SystemParametersInfoW(i 15, i r1, p 0, i 3)'
      ${endIf}
      ReadRegStr $1 HKCU "Control Panel\Desktop" "ScreenSaverIsSecure"
      System::Call 'user32::SystemParametersInfoW(i 119, i r1, p 0, i 3)'
    ${endIf}
    DeleteRegKey HKCU "Software\AmbientDisplay"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.farzine.ambientdisplay"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "com.farzine.ambientdisplay"
  ${endIf}
!macroend
