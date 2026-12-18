# Chuyen file .xlsb -> .xlsx bang Excel tren may (giu cong thuc) de Python doc duoc. File goc mo che do CHI DOC.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/chuyen_xlsb.ps1 "<nguon.xlsb>" "<dich.xlsx>"
param([string]$src, [string]$dst)
$x = New-Object -ComObject Excel.Application
$x.Visible = $false; $x.DisplayAlerts = $false; $x.AskToUpdateLinks = $false; $x.EnableEvents = $false
try {
  $wb = $x.Workbooks.Open($src, 0, $true)
  $x.Calculation = -4135   # thu cong: khong tinh lai, giu nguyen so da chot
  $wb.SaveAs($dst, 51)
  $wb.Close($false)
  "OK $dst"
} catch { "ERR " + $_; exit 1 } finally { $x.Quit(); [System.Runtime.Interopservices.Marshal]::ReleaseComObject($x) | Out-Null }
