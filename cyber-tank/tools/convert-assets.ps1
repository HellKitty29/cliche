$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$outputDir = Join-Path $PSScriptRoot '..\CyberTank_Opening'
$items = @(
    @('Wave', 'C:\Users\Xk\AppData\Local\Temp\codex-clipboard-57d3d1ce-3a2f-4599-b2f7-2a1cffbe805d.png', 48),
    @('BlackFish', 'C:\Users\Xk\Downloads\黒い金魚.png', 36),
    @('ClownFish', 'C:\Users\Xk\Downloads\カクレクマノミ.png', 36),
    @('RedFish', 'C:\Users\Xk\Downloads\赤の金魚.png', 36),
    @('Saury', 'C:\Users\Xk\AppData\Local\Temp\codex-clipboard-9a1904f0-b2a7-48e5-900d-f6b07ca8377b.png', 112),
    @('Lobster', 'C:\Users\Xk\Downloads\伊勢海老.png', 36)
)
$lines = [System.Collections.Generic.List[string]]::new()
$lines.Add('// Generated from the supplied PNG files. RGB565; 0 is transparent/black.')
$lines.Add('#pragma once')
$lines.Add('#include <Arduino.h>')
$lines.Add('struct PixelAsset { uint16_t width, height; const uint16_t* pixels; };')
foreach ($item in $items) {
    $blackThreshold = if ($item[0] -eq 'Wave' -or $item[0] -eq 'Saury') { 35 } else { 0 }
    $bitmap = [System.Drawing.Bitmap]::new($item[1])
    try {
        $left = $bitmap.Width; $top = $bitmap.Height; $right = 0; $bottom = 0
        for ($y = 0; $y -lt $bitmap.Height; $y++) {
            for ($x = 0; $x -lt $bitmap.Width; $x++) {
                $c = $bitmap.GetPixel($x, $y)
                if ($c.A -ge 128 -and [Math]::Max($c.R, [Math]::Max($c.G, $c.B)) -gt $blackThreshold) {
                    $left = [Math]::Min($left,$x); $right = [Math]::Max($right,$x)
                    $top = [Math]::Min($top,$y); $bottom = [Math]::Max($bottom,$y)
                }
            }
        }
        $w = [int]$item[2]; $h = [int][Math]::Max(1,[Math]::Round(($bottom-$top+1)*$w/($right-$left+1)))
        $lines.Add("static const uint16_t $($item[0])Pixels[] PROGMEM = {")
        for ($y = 0; $y -lt $h; $y++) {
            $row = for ($x = 0; $x -lt $w; $x++) {
                $sx = $left + [int][Math]::Floor(($x+0.5)*($right-$left+1)/$w)
                $sy = $top + [int][Math]::Floor(($y+0.5)*($bottom-$top+1)/$h)
                $c = $bitmap.GetPixel($sx,$sy)
                $rgb = 0
                if ($c.A -ge 128 -and [Math]::Max($c.R,[Math]::Max($c.G,$c.B)) -gt $blackThreshold) {
                    $rgb = (([int]$c.R -shr 3) -shl 11) -bor (([int]$c.G -shr 2) -shl 5) -bor ([int]$c.B -shr 3)
                }
                '0x{0:X4}' -f $rgb
            }
            $lines.Add(($row -join ',') + ',')
        }
        $lines.Add('};')
        $lines.Add("static const PixelAsset $($item[0]) = {$w, $h, $($item[0])Pixels};")
        Write-Output "$($item[0]): $w x $h"
    } finally { $bitmap.Dispose() }
}
[System.IO.File]::WriteAllLines((Join-Path $outputDir 'Assets.h'), $lines)
