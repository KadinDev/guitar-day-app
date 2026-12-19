Add-Type -AssemblyName System.Drawing

$size = 1024
$mark = [System.Drawing.Image]::FromFile((Resolve-Path 'assets/guitarday-mark.png'))
$quality = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

function New-Canvas {
  return [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
}

function Set-HighQuality($graphics) {
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
}

# Store icon: dark guitar-stage background with the existing golden pick mark.
$icon = New-Canvas
$g = [System.Drawing.Graphics]::FromImage($icon)
Set-HighQuality $g
$background = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
  [System.Drawing.Rectangle]::new(0, 0, $size, $size),
  [System.Drawing.Color]::FromArgb(255, 18, 27, 32),
  [System.Drawing.Color]::FromArgb(255, 5, 9, 12),
  45
)
$g.FillRectangle($background, 0, 0, $size, $size)
$glow = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(18, 255, 187, 54))
$g.FillEllipse($glow, 256, 256, 512, 512)
$ring = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(42, 255, 191, 66), 3)
$g.DrawEllipse($ring, 179, 179, 666, 666)
$g.DrawImage($mark, 152, 152, 720, 720)
$icon.Save('assets/icon.png', [System.Drawing.Imaging.ImageFormat]::Png)
$glow.Dispose(); $ring.Dispose(); $background.Dispose(); $g.Dispose(); $icon.Dispose()

# Android adaptive foreground: transparent safe-area artwork for system masking.
$adaptive = New-Canvas
$g = [System.Drawing.Graphics]::FromImage($adaptive)
Set-HighQuality $g
$g.DrawImage($mark, 152, 152, 720, 720)
$adaptive.Save('assets/android-adaptive-foreground.png', [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $adaptive.Dispose()

# Native splash artwork: transparent centered brand lockup, with the native screen color behind it.
$splash = New-Canvas
$g = [System.Drawing.Graphics]::FromImage($splash)
Set-HighQuality $g
$g.DrawImage($mark, 52, 310, 370, 370)
$wordFont = [System.Drawing.Font]::new('Segoe UI', 88, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$guitarSize = $g.MeasureString('Guitar', $wordFont)
$wordX = 364.0
$wordY = 424.0
$white = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 246, 247, 248))
$gold = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 255, 191, 66))
$g.DrawString('Guitar', $wordFont, $white, $wordX, $wordY)
$g.DrawString('Day', $wordFont, $gold, $wordX + $guitarSize.Width - 8, $wordY)
$underline = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(210, 255, 191, 66), 5)
$g.DrawLine($underline, 367, 553, 632, 553)
$splash.Save('assets/splash-icon.png', [System.Drawing.Imaging.ImageFormat]::Png)
$underline.Dispose(); $white.Dispose(); $gold.Dispose(); $wordFont.Dispose(); $g.Dispose(); $splash.Dispose()
$mark.Dispose()
