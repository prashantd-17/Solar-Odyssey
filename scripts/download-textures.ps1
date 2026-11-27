# SOLAR ODYSSEY — PowerShell Planetary Texture Upgrade Script
# Fetches optional 2K photographic textures from Solar System Scope (CC BY 4.0)
# while preserving bundled offline-ready textures if offline.

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot

$Assets = @(
    @{ Dest = "src/assets/textures/sun/sun_albedo.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_sun.jpg" },
    @{ Dest = "src/assets/textures/earth/earth_day.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg" },
    @{ Dest = "src/assets/textures/earth/earth_night.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_earth_nightmap.jpg" },
    @{ Dest = "src/assets/textures/mercury/mercury_albedo.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_mercury.jpg" },
    @{ Dest = "src/assets/textures/venus/venus_atmosphere.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg" },
    @{ Dest = "src/assets/textures/venus/venus_surface.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_venus_surface.jpg" },
    @{ Dest = "src/assets/textures/mars/mars_albedo.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_mars.jpg" },
    @{ Dest = "src/assets/textures/jupiter/jupiter_albedo.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_jupiter.jpg" },
    @{ Dest = "src/assets/textures/saturn/saturn_albedo.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_saturn.jpg" },
    @{ Dest = "src/assets/textures/saturn/saturn_ring.png"; Url = "https://www.solarsystemscope.com/textures/download/2k_saturn_ring_alpha.png" },
    @{ Dest = "src/assets/textures/uranus/uranus_albedo.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_uranus.jpg" },
    @{ Dest = "src/assets/textures/neptune/neptune_albedo.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_neptune.jpg" },
    @{ Dest = "src/assets/textures/environment/deep_space_nebula.jpg"; Url = "https://www.solarsystemscope.com/textures/download/2k_stars_milky_way.jpg" }
)

Write-Host "SOLAR ODYSSEY — Downloading 2K planetary texture maps..." -ForegroundColor Cyan

foreach ($Item in $Assets) {
    $Target = Join-Path $ProjectRoot $Item.Dest
    $Dir = Split-Path -Parent $Target
    if (-not (Test-Path $Dir)) {
        New-Item -ItemType Directory -Path $Dir -Force | Out-Null
    }
    try {
        Invoke-WebRequest -Uri $Item.Url -OutFile $Target -UseBasicParsing
        Write-Host "[OK] $($Item.Dest)" -ForegroundColor Green
    } catch {
        Write-Warning "[WARN] Failed to fetch $($Item.Url). Keeping bundled texture."
    }
}

Write-Host "Texture update routine finished." -ForegroundColor Cyan
