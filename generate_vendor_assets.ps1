Add-Type -AssemblyName System.Drawing

$outputDir = "C:\Users\dache\Desktop\shooppp\play-store-assets-vendor"
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}

# 1. Vendor Icon (512x512)
$bmpIcon = New-Object System.Drawing.Bitmap(512, 512)
$gIcon = [System.Drawing.Graphics]::FromImage($bmpIcon)
$gIcon.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$gIcon.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias

# Gradient background (Vendor Purple/Indigo)
$rectIcon = New-Object System.Drawing.Rectangle(0, 0, 512, 512)
$brushIcon = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rectIcon, [System.Drawing.Color]::FromArgb(79, 70, 229), [System.Drawing.Color]::FromArgb(30, 27, 75), 45.0)
$gIcon.FillRectangle($brushIcon, $rectIcon)

# Inner Badge Circle
$badgeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(67, 56, 202))
$gIcon.FillEllipse($badgeBrush, 40, 40, 432, 432)
$borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(129, 140, 248), 6)
$gIcon.DrawEllipse($borderPen, 40, 40, 432, 432)

# Vendor Text
$fontBig = New-Object System.Drawing.Font("Arial", 80, [System.Drawing.FontStyle]::Bold)
$fontSub = New-Object System.Drawing.Font("Arial", 34, [System.Drawing.FontStyle]::Bold)
$fontTag = New-Object System.Drawing.Font("Arial", 22, [System.Drawing.FontStyle]::Regular)
$brushWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$brushGold = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(250, 204, 21))
$brushTag = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(199, 210, 254))

$sfCenter = New-Object System.Drawing.StringFormat
$sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
$sfCenter.LineAlignment = [System.Drawing.StringAlignment]::Center

$rect1 = New-Object System.Drawing.RectangleF(0, 160, 512, 50)
$rect2 = New-Object System.Drawing.RectangleF(0, 220, 512, 100)
$rect3 = New-Object System.Drawing.RectangleF(0, 340, 512, 40)

$gIcon.DrawString("SWABHIVAR", $fontSub, $brushGold, $rect1, $sfCenter)
$gIcon.DrawString("VENDOR", $fontBig, $brushWhite, $rect2, $sfCenter)
$gIcon.DrawString("Partner Business Portal", $fontTag, $brushTag, $rect3, $sfCenter)

$iconPath = Join-Path $outputDir "vendor_icon_512x512.png"
$bmpIcon.Save($iconPath, [System.Drawing.Imaging.ImageFormat]::Png)
$gIcon.Dispose()
$bmpIcon.Dispose()

# 2. Feature Graphic (1024x500)
$bmpFG = New-Object System.Drawing.Bitmap(1024, 500)
$gFG = [System.Drawing.Graphics]::FromImage($bmpFG)
$gFG.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$gFG.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias

$rectFG = New-Object System.Drawing.Rectangle(0, 0, 1024, 500)
$brushFG = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rectFG, [System.Drawing.Color]::FromArgb(67, 56, 202), [System.Drawing.Color]::FromArgb(17, 24, 39), 30.0)
$gFG.FillRectangle($brushFG, $rectFG)

$fontFGTitle = New-Object System.Drawing.Font("Arial", 48, [System.Drawing.FontStyle]::Bold)
$fontFGSub = New-Object System.Drawing.Font("Arial", 26, [System.Drawing.FontStyle]::Bold)
$fontFGDesc = New-Object System.Drawing.Font("Arial", 20, [System.Drawing.FontStyle]::Regular)
$brushDesc = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(224, 231, 255))

$rectFG1 = New-Object System.Drawing.RectangleF(40, 100, 944, 70)
$rectFG2 = New-Object System.Drawing.RectangleF(40, 185, 944, 50)
$rectFG3 = New-Object System.Drawing.RectangleF(40, 260, 944, 40)

$gFG.DrawString("SWABHIVAR VENDOR", $fontFGTitle, $brushGold, $rectFG1, $sfCenter)
$gFG.DrawString("Manage Products • Track Orders • Grow Sales", $fontFGSub, $brushWhite, $rectFG2, $sfCenter)
$gFG.DrawString("Real-time Order Alerts • Instant Inventory Management • Direct Settlements", $fontFGDesc, $brushDesc, $rectFG3, $sfCenter)

$fgPath = Join-Path $outputDir "vendor_feature_graphic_1024x500.png"
$bmpFG.Save($fgPath, [System.Drawing.Imaging.ImageFormat]::Png)
$gFG.Dispose()
$bmpFG.Dispose()

# 3. Phone Screenshots (1080x1920)
function Generate-Screenshot($filename, $title, $subtitle, $items) {
    $bmp = New-Object System.Drawing.Bitmap(1080, 1920)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias

    $rect = New-Object System.Drawing.Rectangle(0, 0, 1080, 1920)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.Color]::FromArgb(49, 46, 129), [System.Drawing.Color]::FromArgb(15, 23, 42), 90.0)
    $g.FillRectangle($bgBrush, $rect)

    # Top Header
    $fHead = New-Object System.Drawing.Font("Arial", 55, [System.Drawing.FontStyle]::Bold)
    $fSub = New-Object System.Drawing.Font("Arial", 30, [System.Drawing.FontStyle]::Regular)
    $goldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(250, 204, 21))
    $wBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)

    $rHead = New-Object System.Drawing.RectangleF(60, 150, 960, 90)
    $rSub = New-Object System.Drawing.RectangleF(60, 250, 960, 60)
    $g.DrawString($title, $fHead, $goldBrush, $rHead, $sfCenter)
    $g.DrawString($subtitle, $fSub, $wBrush, $rSub, $sfCenter)

    # Central Card Mockup
    $cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 41, 59))
    $cardBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(99, 102, 241), 4)
    $g.FillRectangle($cardBrush, 80, 400, 920, 1340)
    $g.DrawRectangle($cardBorder, 80, 400, 920, 1340)

    # Inner Items
    $y = 460
    $fItemT = New-Object System.Drawing.Font("Arial", 34, [System.Drawing.FontStyle]::Bold)
    $fItemD = New-Object System.Drawing.Font("Arial", 24, [System.Drawing.FontStyle]::Regular)
    $itemBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(51, 65, 85))
    $itemBorder = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(148, 163, 184), 2)
    $descBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(199, 210, 254))

    foreach ($item in $items) {
        $itemRect = New-Object System.Drawing.Rectangle(120, $y, 840, 210)
        $g.FillRectangle($itemBg, $itemRect)
        $g.DrawRectangle($itemBorder, $itemRect)

        $ptT = New-Object System.Drawing.PointF(150, ($y + 35))
        $ptD = New-Object System.Drawing.PointF(150, ($y + 110))
        $g.DrawString($item.Title, $fItemT, $wBrush, $ptT)
        $g.DrawString($item.Desc, $fItemD, $descBrush, $ptD)
        $y += 250
    }

    $filePath = Join-Path $outputDir $filename
    $bmp.Save($filePath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
}

$screen1Items = @(
    @{ Title = "Real-Time Order Management"; Desc = "Accept, pack, and dispatch incoming orders instantly." },
    @{ Title = "Live Push Notifications"; Desc = "Never miss an order with sound and banner alerts." },
    @{ Title = "Business Analytics"; Desc = "Track daily revenue, item sales, and total customer reach." },
    @{ Title = "Quick Dispatch Update"; Desc = "Mark orders ready for courier pickup in one click." }
)
Generate-Screenshot "vendor_screenshot_1.png" "SWABHIVAR VENDOR" "Order Management Dashboard" $screen1Items

$screen2Items = @(
    @{ Title = "Instant Product Catalog"; Desc = "Add, edit, or toggle product availability anytime." },
    @{ Title = "Transparent Earnings"; Desc = "Track net payouts and settlements directly to bank." },
    @{ Title = "Delivery Dispatch Tracking"; Desc = "Coordinate handovers with delivery riders smoothly." },
    @{ Title = "100% Secure Vendor Portal"; Desc = "Protected sessions and verified merchant access." }
)
Generate-Screenshot "vendor_screenshot_2.png" "GROW YOUR STORE" "Inventory & Settlement Control" $screen2Items

Write-Host "Vendor assets generated successfully in $outputDir"
