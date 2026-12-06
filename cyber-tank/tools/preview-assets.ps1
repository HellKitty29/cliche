$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$header = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '..\CyberTank_Opening\Assets.h'))
$names = @('Wave','RedFish','BlackFish','ClownFish','Saury','Lobster')
$sheet = [Drawing.Bitmap]::new(960,480)
$g = [Drawing.Graphics]::FromImage($sheet)
$g.Clear([Drawing.Color]::Black)
$font = [Drawing.Font]::new('Consolas',11)
for ($i=0; $i -lt $names.Count; $i++) {
    $name = $names[$i]
    $dims = [regex]::Match($header, "PixelAsset $name = \{(\d+), (\d+),")
    $w = [int]$dims.Groups[1].Value; $h = [int]$dims.Groups[2].Value
    $data = [regex]::Match($header, "$($name)Pixels\[\] PROGMEM = \{([\s\S]*?)\};").Groups[1].Value
    $colors = [regex]::Matches($data,'0x[0-9A-F]{4}')
    $scale = if ($name -eq 'Saury') {2} else {3}
    $ox = ($i%3)*320 + [int]((320-$w*$scale)/2)
    $oy = [int][Math]::Floor($i/3)*240 + [int]((210-$h*$scale)/2)
    for ($y=0; $y -lt $h; $y++) { for ($x=0; $x -lt $w; $x++) {
        $c = [Convert]::ToInt32($colors[$y*$w+$x].Value,16)
        if ($c -eq 0) { continue }
        $color = [Drawing.Color]::FromArgb([int]((($c -shr 11)-band 31)*255/31),[int]((($c -shr 5)-band 63)*255/63),[int](($c-band 31)*255/31))
        $brush = [Drawing.SolidBrush]::new($color)
        $g.FillRectangle($brush,$ox+$x*$scale,$oy+$y*$scale,$scale,$scale)
        $brush.Dispose()
    } }
    $g.DrawString($name,$font,[Drawing.Brushes]::LightGray,($i%3)*320+20,[int][Math]::Floor($i/3)*240+215)
}
$sheet.Save((Join-Path $PSScriptRoot '..\asset-preview.png'),[Drawing.Imaging.ImageFormat]::Png)
$font.Dispose(); $g.Dispose(); $sheet.Dispose()
