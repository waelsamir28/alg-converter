Unicode True
!include "MUI2.nsh"
Name "ALG-CONVERT"
OutFile "..\ALG-CONVERT-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\ALG-CONVERT"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "مرحباً بك في تثبيت ALG-CONVERT"
!define MUI_WELCOMEPAGE_TEXT "محول الملفات المحلي الشامل$\r$\nم/ وائل الجمال | 01222355769$\r$\nيتطلب Microsoft Edge WebView2 Runtime."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Arabic"
Section
 SetOutPath "$INSTDIR"
 File /r "..\publish\*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\ALG-CONVERT.lnk" "$INSTDIR\alg-convert.exe"
 CreateShortcut "$DESKTOP\ALG-CONVERT.lnk" "$INSTDIR\alg-convert.exe"
 WriteRegStr HKCU "Software\Classes\SystemFileAssociations\image\shell\ALG-CONVERT" "" "تحويل بواسطة ALG-CONVERT"
 WriteRegStr HKCU "Software\Classes\SystemFileAssociations\image\shell\ALG-CONVERT\command" "" '"$INSTDIR\alg-convert.exe" --wheel "%1"'
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ALG-CONVERT" "DisplayName" "ALG-CONVERT"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ALG-CONVERT" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\image\shell\ALG-CONVERT"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\ALG-CONVERT"
 Delete "$SMPROGRAMS\ALG-CONVERT.lnk"
 Delete "$DESKTOP\ALG-CONVERT.lnk"
 !include "remove-files.nsh"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
