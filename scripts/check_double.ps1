# Diagnosa "double" compose project: siapa yang membuat tiap container & dari folder mana
Write-Output "== Kepemilikan container =="
docker inspect umkm-backend umkm-n8n umkm-mongodb umkm-waha | ConvertFrom-Json | ForEach-Object {
    $cfg = $_.Config.Labels."com.docker.compose.project.config_files"
    $dir = $_.Config.Labels."com.docker.compose.project.working_dir"
    "{0,-14} dibuat: {1}" -f $_.Name, $_.Created
    "   config_file: $cfg"
    "   working_dir : $dir"
    ""
}
Write-Output "== Image terkait 'umkm' =="
docker images --format "{{.Repository}}:{{.Tag}} | {{.ID}} | dibuat {{.CreatedSince}}" | Select-String "umkm"
Write-Output ""
Write-Output "== Verifikasi fix di container backend yang JALAN saat ini =="
docker exec umkm-backend sh -c "grep -c _now_context /app/app/llm.py; grep -c _key_skip_until /app/app/llm.py; grep -c AI-UMKM /app/app/llm.py"
