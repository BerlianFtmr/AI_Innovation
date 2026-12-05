# Cek pra-demo AI-UMKM (6 Des) - jalankan SEBELUM demo:
#   powershell -ExecutionPolicy Bypass -File scripts\demo-check.ps1
# Aman dijalankan berulang kali; tidak merestart container yang sudah sehat.

$root = $PSScriptRoot
$compose = Join-Path $root "..\docker-compose.yml"

Write-Host "== 1. Pastikan semua container jalan (up -d = no-op bila sudah jalan)"
docker compose -f $compose up -d
Write-Host ""

Write-Host "== 2. Tunggu engine Docker siap"
$ok = $false
foreach ($i in 1..12) {
    Start-Sleep -Seconds 5
    docker version --format "{{.Server.Version}}" 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $ok = $true; break }
}
if (-not $ok) { Write-Host ">> Docker engine belum siap - buka Docker Desktop manual dulu!"; exit 1 }
Write-Host "engine siap"
Write-Host ""

Write-Host "== 3. Status container"
docker compose -f $compose ps
Write-Host ""

Write-Host "== 4. Health backend (harus mongo: connected)"
try {
    $h = Invoke-RestMethod -Uri "http://localhost:8000/health" -TimeoutSec 10
    Write-Host "backend: $($h.status) | mongo: $($h.mongo)"
} catch {
    Write-Host ">> backend BELUM siap: $($_.Exception.Message)"
}
Write-Host ""

Write-Host "== 5. Sesi WAHA (harus WORKING + engine GOWS)"
$key = (Get-Content (Join-Path $root "..\.env") | Where-Object { $_ -match '^WAHA_API_KEY=' }) -replace '^WAHA_API_KEY=', ''
try {
    $s = Invoke-RestMethod -Uri "http://localhost:3001/api/sessions/default" -Headers @{ "X-Api-Key" = $key } -TimeoutSec 15
    Write-Host "WAHA: status=$($s.status) engine=$($s.engine.engine) login=$($s.me.id)"
    if ($s.status -ne "WORKING") {
        Write-Host ">> belum WORKING - coba start otomatis..."
        try {
            Invoke-RestMethod -Uri "http://localhost:3001/api/sessions/default/start" -Method Post -Headers @{ "X-Api-Key" = $key } -ContentType "application/json" -TimeoutSec 20 | Out-Null
            Start-Sleep -Seconds 15
            $s = Invoke-RestMethod -Uri "http://localhost:3001/api/sessions/default" -Headers @{ "X-Api-Key" = $key } -TimeoutSec 15
            Write-Host "WAHA sekarang: status=$($s.status)"
        } catch { Write-Host ">> start gagal: $($_.Exception.Message)" }
    }
    if ($s.status -eq "SCAN_QR_CODE") {
        Write-Host ">> Perlu scan QR ulang: buka WhatsApp HP operator > Perangkat Tertaut > Tautkan Perangkat"
        Write-Host ">> QR: buka http://localhost:3001/api/default/auth/qr?xdirect=1 di browser (atau minta agent ambilkan QR)"
    }
} catch {
    Write-Host ">> WAHA belum merespon: $($_.Exception.Message)"
}
Write-Host ""

Write-Host "== 6. Tes kirim 1 pesan ke chat self bot (cek HP operator)"
docker cp (Join-Path $root "send_test_text.py") umkm-backend:/tmp/send_test_text.py
docker exec -e WAHA_API_KEY="$key" umkm-backend python /tmp/send_test_text.py
Write-Host ""
Write-Host "== SELESAI. Bila semua oke: bot siap demo."
Write-Host "   (Opsional) jalankan watchdog di jendela terpisah:"
Write-Host "   powershell -ExecutionPolicy Bypass -File scripts\waha-watchdog.ps1"
