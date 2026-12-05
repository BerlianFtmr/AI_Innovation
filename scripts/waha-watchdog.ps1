# WAHA Watchdog — jaga engine tetap hidup saat demo.
# Pakai: powershell -File scripts\waha-watchdog.ps1   (jalankan di host, biarkan berjalan)
# Tiap 60 dtk kirim heartbeat ke chat bot sendiri; 2x gagal berturut-turut
# => `docker restart umkm-waha`, tunggu WORKING, lanjut.

$ErrorActionPreference = "SilentlyContinue"

# Ambil API key dari .env
$wahaKey = (Get-Content "$PSScriptRoot\..\.env" | Where-Object { $_ -match '^WAHA_API_KEY=' }) -replace '^WAHA_API_KEY=', ''
$selfChat = "6285837737400@c.us"
$failStreak = 0

function Write-Log($msg) {
    $ts = Get-Date -Format "HH:mm:ss"
    Write-Output "[$ts] $msg"
}

Write-Log "watchdog mulai (heartbeat 60 dtk ke $selfChat)"

while ($true) {
    Start-Sleep -Seconds 60
    $ok = $false
    try {
        $body = @{ session = "default"; chatId = $selfChat; text = "heartbeat $(Get-Date -Format HH:mm)" } | ConvertTo-Json
        $r = Invoke-RestMethod -Uri "http://localhost:3001/api/sendText" -Method Post -Headers @{ "X-Api-Key" = $wahaKey } -ContentType "application/json" -Body $body -TimeoutSec 20
        if ($r.key.id) { $ok = $true }
    } catch { $ok = $false }

    if ($ok) {
        if ($failStreak -gt 0) { Write-Log "heartbeat OK kembali (sebelumnya gagal $failStreakx)" }
        $failStreak = 0
    } else {
        $failStreak++
        Write-Log "heartbeat GAGAL ($failStreakx berturut-turut)"
        if ($failStreak -ge 2) {
            Write-Log ">>> engine macet - RESTART umkm-waha"
            docker restart umkm-waha | Out-Null
            Start-Sleep -Seconds 25
            foreach ($i in 1..12) {
                try {
                    $s = Invoke-RestMethod -Uri "http://localhost:3001/api/sessions/default" -Headers @{ "X-Api-Key" = $wahaKey } -TimeoutSec 10
                    if ($s.status -eq "WORKING") { Write-Log ">>> WAHA WORKING kembali"; break }
                } catch {}
                Start-Sleep -Seconds 10
            }
            $failStreak = 0
        }
    }
}
