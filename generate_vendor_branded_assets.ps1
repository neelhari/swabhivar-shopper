Add-Type -AssemblyName System.Drawing

$outputDir = "C:\Users\dache\Desktop\shooppp\play-store-assets-vendor"
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}

$logoPath = "C:\Users\dache\Desktop\shooppp\shopper\src\assets\logo.png"
$fgPath = "C:\Users\dache\Desktop\shooppp\shopper\android-vendor\app\src\main\res\mipmap-xxxhdpi\ic_launcher_foreground.png"

# =========================================================================
# 1. VENDOR APP ICON (512 x 512 px) - Crisp White with Official Brand Emblem
# =========================================================================
$iconBitmap = New-Object System.Drawing.Bitmap(512, 512, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gIcon = [System.Drawing.Graphics]::FromImage($iconBitmap)
$gIcon.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$gIcon.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gIcon.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$gIcon.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

# Crisp White background
$whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$gIcon.FillRectangle($whiteBrush, 0, 0, 512, 512)

# Official foreground emblem
if (Test-Path $fgPath) {
    $fgImg = [System.Drawing.Bitmap]::FromFile($fgPath)
    $targetSize = 410
    $destX = [int]((512 - $targetSize) / 2)
    $destY = 20
    $gIcon.DrawImage($fgImg, $destX, $destY, $targetSize, $targetSize)
    $fgImg.Dispose()
}

# Elegant "VENDOR" label badge at bottom
$badgeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#FE6603"))
$badgeRect = New-Object System.Drawing.Rectangle(156, 435, 200, 50)
$gIcon.FillRectangle($badgeBrush, $badgeRect)

$badgePen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#012980"), 2)
$gIcon.DrawRectangle($badgePen, $badgeRect)

$sfCenter = New-Object System.Drawing.StringFormat
$sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
$sfCenter.LineAlignment = [System.Drawing.StringAlignment]::Center

$badgeFont = New-Object System.Drawing.Font("Segoe UI", 20, [System.Drawing.FontStyle]::Bold)
$gIcon.DrawString("VENDOR", $badgeFont, $whiteBrush, (New-Object System.Drawing.RectangleF(156, 435, 200, 50)), $sfCenter)

$iconSavePath = Join-Path $outputDir "vendor_icon_512x512.png"
$iconBitmap.Save($iconSavePath, [System.Drawing.Imaging.ImageFormat]::Png)
$gIcon.Dispose()
$iconBitmap.Dispose()
Write-Host "Created $iconSavePath"

# =========================================================================
# 2. FEATURE GRAPHIC (1024 x 500 px) - Identical Brand Navy & Orange Styling
# =========================================================================
$featBitmap = New-Object System.Drawing.Bitmap(1024, 500, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gFeat = [System.Drawing.Graphics]::FromImage($featBitmap)
$gFeat.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$gFeat.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gFeat.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$gFeat.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

# Swabhivar Navy Gradient
$cTop = [System.Drawing.ColorTranslator]::FromHtml("#012980")
$cBottom = [System.Drawing.ColorTranslator]::FromHtml("#00133d")
$gradRect = New-Object System.Drawing.Rectangle(0, 0, 1024, 500)
$linBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($gradRect, $cTop, $cBottom, [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal)
$gFeat.FillRectangle($linBrush, $gradRect)

# Decorative Orange Accents
$orangeAccent = [System.Drawing.Color]::FromArgb(40, 254, 102, 3)
$accentBrush = New-Object System.Drawing.SolidBrush($orangeAccent)
$gFeat.FillEllipse($accentBrush, 750, -80, 450, 450)
$gFeat.FillEllipse($accentBrush, -100, 250, 350, 350)

# Draw Official Logo on White Card Backdrop
if (Test-Path $logoPath) {
    $logoImg = [System.Drawing.Bitmap]::FromFile($logoPath)
    $scaledW = 420
    $scaledH = [int](350 * ($scaledW / 713))
    $logoX = [int]((1024 - $scaledW) / 2)
    $logoY = 70

    $cardPaddingX = 35
    $cardPaddingY = 16
    $cardX = $logoX - $cardPaddingX
    $cardY = $logoY - $cardPaddingY
    $cardW = $scaledW + ($cardPaddingX * 2)
    $cardH = $scaledH + ($cardPaddingY * 2)

    $cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $gFeat.FillRectangle($cardBrush, $cardX, $cardY, $cardW, $cardH)

    $orangePen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#FE6603"), 4)
    $gFeat.DrawRectangle($orangePen, $cardX, $cardY, $cardW, $cardH)

    $gFeat.DrawImage($logoImg, $logoX, $logoY, $scaledW, $scaledH)
    $logoImg.Dispose()
}

# Vendor Partner Tagline
$vendorTagFont = New-Object System.Drawing.Font("Segoe UI", 24, [System.Drawing.FontStyle]::Bold)
$orangeSolidBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#FE6603"))
$gFeat.DrawString("VENDOR PARTNER APP", $vendorTagFont, $orangeSolidBrush, (New-Object System.Drawing.RectangleF(0, 330, 1024, 45)), $sfCenter)

$subTagFont = New-Object System.Drawing.Font("Segoe UI", 18, [System.Drawing.FontStyle]::Regular)
$gFeat.DrawString("Manage Products  •  Live Order Alerts  •  Fast Settlements", $subTagFont, $whiteBrush, (New-Object System.Drawing.RectangleF(0, 385, 1024, 40)), $sfCenter)

$badgeFont = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
$gFeat.DrawString("SWABHIVAR (OPC) PRIVATE LIMITED", $badgeFont, $orangeSolidBrush, (New-Object System.Drawing.RectangleF(0, 445, 1024, 30)), $sfCenter)

$featSavePath = Join-Path $outputDir "vendor_feature_graphic_1024x500.png"
$featBitmap.Save($featSavePath, [System.Drawing.Imaging.ImageFormat]::Png)
$gFeat.Dispose()
$featBitmap.Dispose()
Write-Host "Created $featSavePath"

# =========================================================================
# 3. SCREENSHOT 1: Order Dashboard (1080 x 1920 px) - Exact Match to Brand UI
# =========================================================================
$bmpS1 = New-Object System.Drawing.Bitmap(1080, 1920, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gS1 = [System.Drawing.Graphics]::FromImage($bmpS1)
$gS1.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$gS1.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$bgLight = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#F8FAFC"))
$gS1.FillRectangle($bgLight, 0, 0, 1080, 1920)

# Navy Top Header
$navyHeader = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#012980"))
$gS1.FillRectangle($navyHeader, 0, 0, 1080, 320)

$headFont = New-Object System.Drawing.Font("Segoe UI", 36, [System.Drawing.FontStyle]::Bold)
$subHeadFont = New-Object System.Drawing.Font("Segoe UI", 20, [System.Drawing.FontStyle]::Regular)
$gS1.DrawString("Swabhivar Vendor", $headFont, $whiteBrush, (New-Object System.Drawing.RectangleF(0, 120, 1080, 70)), $sfCenter)
$gS1.DrawString("Merchant Partner Business Portal", $subHeadFont, $whiteBrush, (New-Object System.Drawing.RectangleF(0, 200, 1080, 50)), $sfCenter)

# Metric Summary Cards (Row of 3)
$metrics = @(
    @{ Title = "TODAY'S ORDERS"; Val = "24"; Color = "#012980" },
    @{ Title = "TODAY'S SALES"; Val = "₹18,450"; Color = "#16A34A" },
    @{ Title = "PENDING DISPATCH"; Val = "4"; Color = "#FE6603" }
)
$mBorder = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#E2E8F0"), 3)
$mTitleFont = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Bold)
$mValFont = New-Object System.Drawing.Font("Segoe UI", 28, [System.Drawing.FontStyle]::Bold)
$grayBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#64748B"))
$darkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#1E293B"))

for ($i = 0; $i -lt 3; $i++) {
    $mX = 60 + ($i * 330)
    $mRect = New-Object System.Drawing.Rectangle($mX, 360, 300, 160)
    $gS1.FillRectangle($whiteBrush, $mRect)
    $gS1.DrawRectangle($mBorder, $mRect)

    $gS1.DrawString($metrics[$i].Title, $mTitleFont, $grayBrush, (New-Object System.Drawing.RectangleF($mX, 385, 300, 35)), $sfCenter)
    $vBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($metrics[$i].Color))
    $gS1.DrawString($metrics[$i].Val, $mValFont, $vBrush, (New-Object System.Drawing.RectangleF($mX, 430, 300, 60)), $sfCenter)
}

# Section Header
$secFont = New-Object System.Drawing.Font("Segoe UI", 26, [System.Drawing.FontStyle]::Bold)
$sfLeft = New-Object System.Drawing.StringFormat
$sfLeft.LineAlignment = [System.Drawing.StringAlignment]::Center
$gS1.DrawString("Incoming Customer Orders", $secFont, $darkBrush, (New-Object System.Drawing.RectangleF(60, 550, 960, 50)), $sfLeft)

# Orders List (Card 1)
function Draw-OrderCard($g, $y, $orderNum, $items, $total, $status, $statusColor, $btnText) {
    $cRect = New-Object System.Drawing.Rectangle(60, $y, 960, 280)
    $g.FillRectangle($whiteBrush, $cRect)
    $g.DrawRectangle($mBorder, $cRect)

    $tFont = New-Object System.Drawing.Font("Segoe UI", 22, [System.Drawing.FontStyle]::Bold)
    $dFont = New-Object System.Drawing.Font("Segoe UI", 18, [System.Drawing.FontStyle]::Regular)
    $amtFont = New-Object System.Drawing.Font("Segoe UI", 24, [System.Drawing.FontStyle]::Bold)

    $g.DrawString($orderNum, $tFont, $navyHeader, (New-Object System.Drawing.RectangleF(90, ($y + 25), 500, 40)), $sfLeft)

    # Status Pill
    $sBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($statusColor))
    $g.FillRectangle($sBrush, 750, ($y + 25), 230, 45)
    $sFont = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($status, $sFont, $whiteBrush, (New-Object System.Drawing.RectangleF(750, ($y + 25), 230, 45)), $sfCenter)

    $g.DrawString($items, $dFont, $grayBrush, (New-Object System.Drawing.RectangleF(90, ($y + 80), 880, 50)), $sfLeft)
    $g.DrawString($total, $amtFont, $orangeSolidBrush, (New-Object System.Drawing.RectangleF(90, ($y + 140), 400, 50)), $sfLeft)

    # Action Button
    $btnRect = New-Object System.Drawing.Rectangle(680, ($y + 185), 300, 70)
    $g.FillRectangle($orangeSolidBrush, $btnRect)
    $btnFont = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($btnText, $btnFont, $whiteBrush, [System.Drawing.RectangleF]$btnRect, $sfCenter)
}

Draw-OrderCard $gS1 620 "ORDER #SW-9042" "• Premium Basmati Rice (5kg)  • Pure Desi Ghee (1L)" "₹1,450" "NEW ORDER" "#FE6603" "ACCEPT & PACK"
Draw-OrderCard $gS1 930 "ORDER #SW-9039" "• Aashirvaad Atta (10kg)  • Sunflower Oil (1L)" "₹890" "READY FOR DISPATCH" "#16A34A" "HANDOVER TO RIDER"
Draw-OrderCard $gS1 1240 "ORDER #SW-9035" "• Pooja Samagri Kit  • Brass Diya (Pack of 2)" "₹738" "IN TRANSIT" "#012980" "VIEW DETAILS"

# Delivery Notice Card
$ntRect = New-Object System.Drawing.Rectangle(60, 1550, 960, 180)
$ntBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#EFF6FF"))
$gS1.FillRectangle($ntBrush, $ntRect)
$ntPen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#BFDBFE"), 2)
$gS1.DrawRectangle($ntPen, $ntRect)
$ntTitleFont = New-Object System.Drawing.Font("Segoe UI", 20, [System.Drawing.FontStyle]::Bold)
$ntDescFont = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Regular)
$gS1.DrawString("⚡ Fast Rider Pickup Guarantee", $ntTitleFont, $navyHeader, (New-Object System.Drawing.RectangleF(100, 1575, 880, 40)), $sfLeft)
$gS1.DrawString("Swabhivar delivery partners arrive within 15 minutes once you tap 'Ready for Dispatch'.", $ntDescFont, $darkBrush, (New-Object System.Drawing.RectangleF(100, 1630, 880, 70)), $sfLeft)

# Bottom Nav
$gS1.FillRectangle($whiteBrush, 0, 1800, 1080, 120)
$gS1.DrawLine($mBorder, 0, 1800, 1080, 1800)
$navFont = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
$navItems = @("📊 Overview", "📦 Orders", "🏷️ Catalog", "💰 Payouts")
for ($i = 0; $i -lt 4; $i++) {
    $nRect = New-Object System.Drawing.RectangleF(($i * 270), 1800, 270, 120)
    $brush = if ($i -eq 1) { $orangeSolidBrush } else { $grayBrush }
    $gS1.DrawString($navItems[$i], $navFont, $brush, $nRect, $sfCenter)
}

$s1Path = Join-Path $outputDir "vendor_screenshot_1.png"
$bmpS1.Save($s1Path, [System.Drawing.Imaging.ImageFormat]::Png)
$gS1.Dispose()
$bmpS1.Dispose()
Write-Host "Created $s1Path"

# =========================================================================
# 4. SCREENSHOT 2: Inventory & Direct Settlements (1080 x 1920 px)
# =========================================================================
$bmpS2 = New-Object System.Drawing.Bitmap(1080, 1920, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gS2 = [System.Drawing.Graphics]::FromImage($bmpS2)
$gS2.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$gS2.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$gS2.FillRectangle($bgLight, 0, 0, 1080, 1920)
$gS2.FillRectangle($navyHeader, 0, 0, 1080, 320)
$gS2.DrawString("Store Inventory & Settlements", $headFont, $whiteBrush, (New-Object System.Drawing.RectangleF(0, 120, 1080, 70)), $sfCenter)
$gS2.DrawString("Real-Time Stock & Transparent Bank Payouts", $subHeadFont, $whiteBrush, (New-Object System.Drawing.RectangleF(0, 200, 1080, 50)), $sfCenter)

# Settlement Highlight Card
$pCardRect = New-Object System.Drawing.Rectangle(60, 360, 960, 240)
$gS2.FillRectangle($whiteBrush, $pCardRect)
$gS2.DrawRectangle($mBorder, $pCardRect)

$pTitleFont = New-Object System.Drawing.Font("Segoe UI", 18, [System.Drawing.FontStyle]::Bold)
$pAmtFont = New-Object System.Drawing.Font("Segoe UI", 38, [System.Drawing.FontStyle]::Bold)
$pGreen = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#16A34A"))

$gS2.DrawString("AVAILABLE FOR SETTLEMENT", $pTitleFont, $grayBrush, (New-Object System.Drawing.RectangleF(100, 390, 600, 40)), $sfLeft)
$gS2.DrawString("₹48,250.00", $pAmtFont, $pGreen, (New-Object System.Drawing.RectangleF(100, 440, 600, 70)), $sfLeft)
$gS2.DrawString("Next Auto-Transfer: Friday directly to HDFC Bank ****5892", $subHeadFont, $darkBrush, (New-Object System.Drawing.RectangleF(100, 520, 880, 45)), $sfLeft)

# Section: Product Stock Control
$gS2.DrawString("Manage Product Availability", $secFont, $darkBrush, (New-Object System.Drawing.RectangleF(60, 640, 960, 50)), $sfLeft)

function Draw-ProductRow($g, $y, $name, $variant, $price, $stockStatus, $isInStock) {
    $rowRect = New-Object System.Drawing.Rectangle(60, $y, 960, 190)
    $g.FillRectangle($whiteBrush, $rowRect)
    $g.DrawRectangle($mBorder, $rowRect)

    $nameFont = New-Object System.Drawing.Font("Segoe UI", 22, [System.Drawing.FontStyle]::Bold)
    $varFont = New-Object System.Drawing.Font("Segoe UI", 18, [System.Drawing.FontStyle]::Regular)
    $prFont = New-Object System.Drawing.Font("Segoe UI", 22, [System.Drawing.FontStyle]::Bold)

    $g.DrawString($name, $nameFont, $navyHeader, (New-Object System.Drawing.RectangleF(100, ($y + 25), 600, 40)), $sfLeft)
    $g.DrawString($variant, $varFont, $grayBrush, (New-Object System.Drawing.RectangleF(100, ($y + 75), 600, 35)), $sfLeft)
    $g.DrawString($price, $prFont, $orangeSolidBrush, (New-Object System.Drawing.RectangleF(100, ($y + 120), 400, 40)), $sfLeft)

    # In Stock Toggle Button
    $btnBg = if ($isInStock) { [System.Drawing.ColorTranslator]::FromHtml("#DCFCE7") } else { [System.Drawing.ColorTranslator]::FromHtml("#FEE2E2") }
    $btnTextCol = if ($isInStock) { [System.Drawing.ColorTranslator]::FromHtml("#166534") } else { [System.Drawing.ColorTranslator]::FromHtml("#991B1B") }
    $tRect = New-Object System.Drawing.Rectangle(740, ($y + 60), 230, 60)
    $g.FillRectangle((New-Object System.Drawing.SolidBrush($btnBg)), $tRect)
    $tPen = New-Object System.Drawing.Pen((New-Object System.Drawing.SolidBrush($btnTextCol)), 2)
    $g.DrawRectangle($tPen, $tRect)
    $tFont = New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)
    $g.DrawString($stockStatus, $tFont, (New-Object System.Drawing.SolidBrush($btnTextCol)), [System.Drawing.RectangleF]$tRect, $sfCenter)
}

Draw-ProductRow $gS2 710 "Aashirvaad Shudh Chakki Atta" "Pack: 10kg Bag  •  SKU: AASH-10K" "₹495" "✓ IN STOCK" $true
Draw-ProductRow $gS2 920 "Fortune Sunlite Refined Oil" "Pack: 1L Pouch  •  SKU: FORT-01L" "₹135" "✓ IN STOCK" $true
Draw-ProductRow $gS2 1130 "Pure Gold Diya Set (Pack of 4)" "Category: Puja Essentials  •  SKU: PUJA-04D" "₹840" "✓ IN STOCK" $true
Draw-ProductRow $gS2 1340 "Tata Sampann Toor Dal" "Pack: 1kg  •  SKU: TATA-01T" "₹180" "✕ OUT OF STOCK" $false

# Security & Verification Badge
$secRect = New-Object System.Drawing.Rectangle(60, 1560, 960, 180)
$gS2.FillRectangle($ntBrush, $secRect)
$gS2.DrawRectangle($ntPen, $secRect)
$gS2.DrawString("🔒 RBI & Banking Compliant Merchant Settlements", $ntTitleFont, $navyHeader, (New-Object System.Drawing.RectangleF(100, 1585, 880, 40)), $sfLeft)
$gS2.DrawString("All store payouts are processed securely via automated bank settlement protocols with 0% hidden fees.", $ntDescFont, $darkBrush, (New-Object System.Drawing.RectangleF(100, 1640, 880, 70)), $sfLeft)

# Bottom Nav
$gS2.FillRectangle($whiteBrush, 0, 1800, 1080, 120)
$gS2.DrawLine($mBorder, 0, 1800, 1080, 1800)
for ($i = 0; $i -lt 4; $i++) {
    $nRect = New-Object System.Drawing.RectangleF(($i * 270), 1800, 270, 120)
    $brush = if ($i -eq 2) { $orangeSolidBrush } else { $grayBrush }
    $gS2.DrawString($navItems[$i], $navFont, $brush, $nRect, $sfCenter)
}

$s2Path = Join-Path $outputDir "vendor_screenshot_2.png"
$bmpS2.Save($s2Path, [System.Drawing.Imaging.ImageFormat]::Png)
$gS2.Dispose()
$bmpS2.Dispose()
Write-Host "Created $s2Path"

Write-Host "All official branded vendor assets generated successfully!"
