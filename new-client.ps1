<#
  أداة تحضير نسخة جديدة لمشتري
  ------------------------------------------------------------
  الاستخدام:
    .\new-client.ps1 -ClientName "أحمد"

  تنشئ مجلدًا مستقلًا بجوار هذا المشروع:
    ../clients/احمد/
  وفيه كل ملفات القالب + config.js فارغ جاهز لمفاتيح Supabase الخاصة بالمشتري.

  قبل تشغيل supabase-setup.sql في مشروع المشتري:
    استبدل REPLACE_WITH_ADMIN_EMAIL@example.com ببريد المشتري.
  لا تنسخ مفاتيح المشتري السابق أبدًا.
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$ClientName
)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$slug = ($ClientName -replace '[^a-zA-Z0-9\u0600-\u06FF]+', '-').Trim('-')
if (-not $slug) { $slug = 'client' }

$parent = Split-Path -Parent $root
$dest = Join-Path $parent "clients\$slug"

if (Test-Path -LiteralPath $dest) {
  throw "المجلد موجود بالفعل: $dest — احذفه أو اختر اسمًا آخر."
}

New-Item -ItemType Directory -Path $dest -Force | Out-Null

$items = @(
  'index.html', 'styles.css', 'script.js', 'supabase-setup.sql', 'README.md',
  'config.js', '_headers', 'vercel.json', 'assets', 'admin', 'vendor'
)
foreach ($item in $items) {
  $source = Join-Path $root $item
  if (Test-Path -LiteralPath $source) {
    Copy-Item -LiteralPath $source -Destination $dest -Recurse -Force
  }
}

$safeName = ($ClientName -replace '[\r\n]+', ' ' -replace '\*/', '* /')

$config = @"
// إعدادات المشتري: $safeName
// ضع هنا بيانات مشروع Supabase الخاص بهذا المشتري فقط.
// لا تضع أبدًا مفتاح service_role — anon public كافٍ مع سياسات RLS.
window.PORTFOLIO_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  storageBucket: "portfolio",
};
"@

Set-Content -LiteralPath (Join-Path $dest 'config.js') -Value $config -Encoding UTF8

Write-Host "تم إنشاء نسخة المشتري: $dest"
Write-Host "الخطوات التالية: أنشئ مشروع Supabase جديد ← بدّل بريد المسؤول في supabase-setup.sql ← شغّل SQL ← عطّل Sign Ups ← أنشئ حسابًا ← ضع المفاتيح في config.js ← انشر المجلد على رابط مستقل."
