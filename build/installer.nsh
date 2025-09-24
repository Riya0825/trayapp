!include "MUI2.nsh"
!include "LogicLib.nsh"
RequestExecutionLevel admin

Section "Install"
  SetRegView 64
  WriteRegStr HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\PersonalizationCSP" "LockScreenImagePath" "C:\Users\Public\QcommClient\lockscreen\lockscreen.jpg"
  WriteRegStr HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\PersonalizationCSP" "LockScreenImageUrl" "C:\Users\Public\QcommClient\lockscreen\lockscreen.jpg"
  WriteRegDWORD HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\PersonalizationCSP" "LockScreenImageStatus" 1
  DetailPrint "Registry entry written successfully."
SectionEnd
