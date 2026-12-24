[CmdletBinding()]
param(
  [string]$Source = (Join-Path $PSScriptRoot "..\..\vaults\doom"),
  [string]$Destination = (Join-Path $env:LOCALAPPDATA "Roforge\Doom"),
  [switch]$SkipInstall,
  [switch]$SkipOpen,
  [switch]$SkipLfs,
  [switch]$ConfigureCopilot
)
$ErrorActionPreference = "Stop"
$sourcePath = (Resolve-Path -LiteralPath $Source).Path
$destinationPath = [IO.Path]::GetFullPath($Destination).TrimEnd('\')
if (-not (Test-Path -LiteralPath (Join-Path $sourcePath "content") -PathType Container)) { throw "Doom content folder not found." }
if ($destinationPath -eq $sourcePath -or $destinationPath.StartsWith($sourcePath + "\", [StringComparison]::OrdinalIgnoreCase)) {
  throw "Destination must be outside the source."
}
$marker = Join-Path $destinationPath ".roforge-doom-install"
$alreadyInstalled = Test-Path -LiteralPath $marker -PathType Leaf
if ((Test-Path -LiteralPath $destinationPath) -and -not $alreadyInstalled) {
  throw "Destination already exists without a Roforge marker. Choose a new folder; nothing was overwritten."
}
$obsidianPaths = @(
  (Join-Path $env:LOCALAPPDATA "Programs\Obsidian\Obsidian.exe"),
  (Join-Path $env:ProgramFiles "Obsidian\Obsidian.exe")
)
$obsidian = $obsidianPaths | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
if (-not $obsidian -and -not $SkipInstall) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw "Install Obsidian from https://obsidian.md/download or install winget first." }
  & winget install --id Obsidian.Obsidian --exact --accept-package-agreements --accept-source-agreements
  if ($LASTEXITCODE -ne 0) { throw "Obsidian installation failed." }
  $obsidian = $obsidianPaths | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
  if (-not $obsidian) { throw "Obsidian installed but executable was not located. Open it manually." }
}
if (-not $alreadyInstalled) {
  if (-not $SkipLfs) {
    $repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
    if (Test-Path -LiteralPath (Join-Path $repo ".git")) {
      if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw "Git is required to resolve repository LFS files." }
      & git -C $repo lfs pull --include="vaults/doom/**"
      if ($LASTEXITCODE -ne 0) { throw "Git LFS download failed. Install Git LFS or use -SkipLfs for a complete source." }
    }
  }
  # Download and verify the pinned upstream plugin before copying any files.
  $assets = @{
    "main.js" = "fbc84c28c35f16f531bfe89c8994e440613bf498bfc96fa747acd32cd653e67e"
    "manifest.json" = "0686ebfc418b54ac271ef4f1149079eddd405947614474d5c5dfb3e730b27d6a"
    "styles.css" = "86fc3abdee5de4a1b3f2b9b533a0c5483c0fd6c5dbbde244b679a63a7c679e59"
  }
  $temp = Join-Path ([IO.Path]::GetTempPath()) ("roforge-obsidian-" + [guid]::NewGuid().ToString("N"))
  New-Item -ItemType Directory -Path $temp | Out-Null
  foreach ($name in $assets.Keys) {
    $file = Join-Path $temp $name
    Invoke-WebRequest -Uri ("https://github.com/coddingtonbear/obsidian-local-rest-api/releases/download/5.6.0/" + $name) -OutFile $file -UseBasicParsing
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() -ne $assets[$name]) { throw "Plugin checksum mismatch: $name" }
  }
  New-Item -ItemType Directory -Path $destinationPath -Force | Out-Null
  & robocopy $sourcePath $destinationPath /E /XJ /XD .git /R:2 /W:2 /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "Copy failed. Inspect the destination before retrying." }
  $config = Join-Path $destinationPath "content\.obsidian"
  $plugin = Join-Path $config "plugins\obsidian-local-rest-api"
  New-Item -ItemType Directory -Path $plugin -Force | Out-Null
  foreach ($name in $assets.Keys) { Copy-Item -LiteralPath (Join-Path $temp $name) -Destination (Join-Path $plugin $name) -Force }
  $random = [byte[]]::new(32)
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($random) } finally { $rng.Dispose() }
  $key = [BitConverter]::ToString($random).Replace("-", "").ToLowerInvariant()
  $settings = @{ apiKey = $key; enableInsecureServer = $true; enableSecureServer = $false; insecurePort = 27123; port = 27124; enableSignedUrls = $false; enableConfigDirAccess = $false }
  [IO.File]::WriteAllText((Join-Path $plugin "data.json"), ($settings | ConvertTo-Json), [Text.UTF8Encoding]::new($false))
  # Existing vault plugins are copied as data but are never enabled.
  [IO.File]::WriteAllText((Join-Path $config "community-plugins.json"), '["obsidian-local-rest-api"]', [Text.UTF8Encoding]::new($false))
  [IO.File]::WriteAllText($marker, "Roforge Doom installation")
} else {
  $plugin = Join-Path $destinationPath "content\.obsidian\plugins\obsidian-local-rest-api"
  $settings = Get-Content -LiteralPath (Join-Path $plugin "data.json") -Raw | ConvertFrom-Json
  $key = $settings.apiKey
  if (-not $key) { throw "Existing installation has no MCP key." }
}
$entry = @{ type = "http"; url = "http://127.0.0.1:27123/mcp/"; headers = @{ Authorization = "Bearer " + $key }; tools = @("vault_list", "vault_read", "search_simple") }
if ($ConfigureCopilot -or (Get-Command copilot -ErrorAction SilentlyContinue)) {
  $copilotHome = if ($env:COPILOT_HOME) { $env:COPILOT_HOME } else { Join-Path $HOME ".copilot" }
  $configFile = Join-Path $copilotHome "mcp-config.json"
  New-Item -ItemType Directory -Path $copilotHome -Force | Out-Null
  $cfg = if (Test-Path -LiteralPath $configFile) { Get-Content -LiteralPath $configFile -Raw | ConvertFrom-Json } else { [pscustomobject]@{} }
  if (-not $cfg.PSObject.Properties["mcpServers"]) { $cfg | Add-Member -NotePropertyName mcpServers -NotePropertyValue ([pscustomobject]@{}) }
  if ($cfg.mcpServers.PSObject.Properties["roforge-doom-obsidian"]) {
    throw "An MCP server named roforge-doom-obsidian already exists. Existing configuration was preserved."
  }
  if (Test-Path -LiteralPath $configFile) { Copy-Item -LiteralPath $configFile -Destination ($configFile + ".backup-" + [guid]::NewGuid().ToString("N")) }
  $cfg.mcpServers | Add-Member -NotePropertyName "roforge-doom-obsidian" -NotePropertyValue $entry
  [IO.File]::WriteAllText($configFile, ($cfg | ConvertTo-Json -Depth 30), [Text.UTF8Encoding]::new($false))
  Write-Host "Copilot MCP configuration updated. Restart the client to load it."
} else {
  $privateDir = Join-Path $env:LOCALAPPDATA "Roforge\DoomConnection"
  New-Item -ItemType Directory -Path $privateDir -Force | Out-Null
  $configFile = Join-Path $privateDir "mcp-config.json"
  $cfg = @{ mcpServers = @{ "roforge-doom-obsidian" = $entry } }
  [IO.File]::WriteAllText($configFile, ($cfg | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))
  Write-Host "Private MCP configuration written to $configFile. Import it into your MCP client."
}
$vault = Join-Path $destinationPath "content"
Write-Host "Obsidian vault folder: $vault"
Write-Host "In Obsidian, choose Open folder as vault and select that folder. Enable community plugins only for this copied vault if prompted."
if (-not $SkipOpen) {
  if ($obsidian) { Start-Process -FilePath $obsidian -ArgumentList "obsidian://choose-vault" }
  else { Start-Process "obsidian://choose-vault" }
}
