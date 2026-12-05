# Uji integrasi FE<->Backend TANPA LLM (0 kuota) — payload JSON via file (aman dari mangling PS)
$ErrorActionPreference = "Continue"
$B = "http://localhost:8000"
$T = "$env:TEMP\opencode"
New-Item -ItemType Directory -Force -Path $T | Out-Null

Write-Output "== 2. POST produk dengan field FE (colors/print_cost/capacity/image):"
@'
{"sku":"TEST-FE-01","name":"Kaos Uji FE","category":"garment","size_type":["M","L"],"base_price_per_piece":32000,"description":"uji","active":true,"colors":["Hitam","Putih"],"print_cost_per_piece":5000,"daily_capacity":150,"image":"data:image/png;base64,xxx"}
'@ | Set-Content "$T\prod.json" -Encoding UTF8
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$B/api/products" -H "Content-Type: application/json" -d "@$T\prod.json"

Write-Output "== 3. GET produk itu (field FE harus persist):"
$prod = curl.exe -s "$B/api/products/TEST-FE-01" | ConvertFrom-Json
Write-Output ("colors={0} print_cost={1} capacity={2} image_len={3}" -f ($prod.colors -join ","), $prod.print_cost_per_piece, $prod.daily_capacity, $prod.image.Length)

Write-Output "== 4. POST order uji (dengan customer_name):"
@'
{"customer_wa":"6281234500009","customer_name":"Siti Uji FE","lines":[{"product_id":"TEST-FE-01","size_breakdown":{"M":5},"color_count":2,"print_type":"rubber"}],"target_deadline":"2026-12-20"}
'@ | Set-Content "$T\order.json" -Encoding UTF8
$o = curl.exe -s -X POST "$B/api/orders" -H "Content-Type: application/json" -d "@$T\order.json" | ConvertFrom-Json
$ono = $o.order_no
Write-Output "order_no=$ono customer_name=$($o.customer_name) total=$($o.total_amount) status=$($o.status)"

Write-Output "== 5. PATCH status -> accepted (nota+QRIS dibuat, WA notif ke dummy):"
@'
{"to":"accepted","by":"admin"}
'@ | Set-Content "$T\acc.json" -Encoding UTF8
$a = curl.exe -s -X PATCH "$B/api/orders/$ono/status" -H "Content-Type: application/json" -d "@$T\acc.json" | ConvertFrom-Json
Write-Output "status=$($a.status) invoice_pdf=$($a.invoice_pdf) reply_len=$($a.reply.Length)"

Write-Output "== 6. GET invoice (harus PDF 200):"
curl.exe -s -o "$T\test-invoice.pdf" -w "HTTP %{http_code} size=%{size_download}`n" "$B/api/orders/$ono/invoice"

Write-Output "== 7. PATCH status -> rejected dengan reason (reject_reason harus tersimpan):"
@'
{"to":"rejected","by":"admin","reason":"uji alasan FE"}
'@ | Set-Content "$T\rej.json" -Encoding UTF8
$r = curl.exe -s -X PATCH "$B/api/orders/$ono/status" -H "Content-Type: application/json" -d "@$T\rej.json" | ConvertFrom-Json
Write-Output "status=$($r.status) reject_reason=$($r.reject_reason)"

Write-Output "== 8. PATCH seen (new/pending -> is_seen=true):"
$s = curl.exe -s -X PATCH "$B/api/orders/$ono/seen" | ConvertFrom-Json
Write-Output "is_seen=$($s.is_seen) status=$($s.status)"

Write-Output "== 9. CLEANUP (hapus order + produk uji):"
curl.exe -s -X DELETE "$B/api/products/TEST-FE-01" -w " (produk HTTP %{http_code})`n" | Out-String
$pw = (Get-Content "H:\Project\AI-innovation\.env" | Select-String "^MONGO_INITDB_ROOT_PASSWORD=").Line.Split("=")[1].Trim()
docker exec umkm-mongodb mongosh -u umkm -p $pw --authenticationDatabase admin umkm_sablon --quiet --eval "db.orders.deleteMany({customer_wa:'6281234500009'}); db.orders.countDocuments({})" 2>&1 | Select-Object -Last 2 | Out-String
