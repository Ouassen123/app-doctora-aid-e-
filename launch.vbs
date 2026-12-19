' DOCTORAL HUB — lanceur silencieux (aucune fenêtre console)
' Démarre le serveur si nécessaire puis ouvre l'app dans le navigateur.

Dim sh, http, running, i
Set sh = CreateObject("WScript.Shell")
running = False

Function AppUp()
  On Error Resume Next
  Dim h
  Set h = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  h.setTimeouts 2000, 2000, 2000, 2000
  h.Open "GET", "http://localhost:3000/connexion", False
  h.Send
  AppUp = (h.Status = 200 Or h.Status = 307 Or h.Status = 404)
  On Error GoTo 0
End Function

running = AppUp()

If Not running Then
  sh.CurrentDirectory = "C:\Users\viet\Desktop\Doctora\APPDOC~1"
  sh.Run "cmd /c pnpm dev > dev-server.log 2>&1", 0, False
  For i = 1 To 90
    WScript.Sleep 1000
    If AppUp() Then Exit For
  Next
End If

sh.Run "http://localhost:3000", 1, False
