# Reset data Docker (hapus vhdx WSL) — JALANKAN SEBAGAI ADMINISTRATOR
# Klik kanan -> Run with PowerShell (Administrator)
# Tujuan: bebaskan disk & bersihkan data Docker yang korup.

Write-Host "Menghentikan Docker Desktop..." -ForegroundColor Cyan
Get-Process -Name "Docker Desktop","com.docker.backend","com.docker.build","com.docker.service" -ErrorAction SilentlyContinue | Stop-Process -Force

Write-Host "Menonaktifkan layanan WSL & VM..." -ForegroundColor Cyan
Stop-Service -Name "LxssManager" -Force -ErrorAction SilentlyContinue
Stop-Service -Name "com.docker.service" -Force -ErrorAction SilentlyContinue
& wsl --shutdown 2>$null
Start-Sleep -Seconds 5

$v1 = "$env:LOCALAPPDATA\Docker\wsl\disk\docker_data.vhdx"
$v2 = "$env:LOCALAPPDATA\Docker\wsl\main\ext4.vhdx"

Write-Host "Menghapus vhdx Docker..." -ForegroundColor Cyan
foreach ($v in @($v1,$v2)) {
    if (Test-Path $v) {
        Remove-Item $v -Force -ErrorAction SilentlyContinue
        if (Test-Path $v) {
            Write-Host "  GAGAL hapus: $v (masih terkunci)" -ForegroundColor Red
        } else {
            Write-Host "  OK hapus: $v" -ForegroundColor Green
        }
    }
}

$free = [math]::Round((Get-PSDrive C).Free/1GB,1)
Write-Host "Disk C: bebas = $free GB" -ForegroundColor Yellow
Write-Host "Selesai. Sekarang buka Docker Desktop, tunggu engine siap." -ForegroundColor Green
