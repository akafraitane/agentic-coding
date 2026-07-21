[CmdletBinding()]
param(
    [ValidateSet('check', 'install', 'update')]
    [string]$Action = 'check',

    [ValidatePattern('^[0-9a-f]{40}$')]
    [string]$Pin = 'ecf0f5a9f4b014d2e0f5e3c1cec55b4e7792ed8a',

    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$minimumGhVersion = [version]'2.90.0'
$source = 'github/awesome-copilot'
$sourceUrl = 'https://github.com/github/awesome-copilot'
$skillNames = @('steno-mode', 'acquire-codebase-knowledge', 'agent-supply-chain')
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$integrityPath = Join-Path $repositoryRoot '.agents/skills/INTEGRITY.json'

function Assert-GitHubCli {
    $command = Get-Command gh -ErrorAction SilentlyContinue
    if ($null -eq $command) {
        throw 'GitHub CLI is required. Install gh 2.90.0 or newer.'
    }

    $versionLine = & gh --version | Select-Object -First 1
    if ($versionLine -notmatch '^gh version (\d+\.\d+\.\d+)') {
        throw "Could not parse GitHub CLI version from: $versionLine"
    }

    $currentVersion = [version]$Matches[1]
    if ($currentVersion -lt $minimumGhVersion) {
        throw "GitHub CLI $minimumGhVersion or newer is required; found $currentVersion."
    }
}

function Invoke-GitHubCli {
    param([Parameter(Mandatory)][string[]]$Arguments)

    & gh @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "gh $($Arguments -join ' ') failed with exit code $LASTEXITCODE."
    }
}

function Assert-SkillMetadata {
    param(
        [Parameter(Mandatory)][string]$SkillName,
        [Parameter(Mandatory)][string]$ExpectedPin
    )

    $skillFile = Join-Path $repositoryRoot ".agents/skills/$SkillName/SKILL.md"
    if (-not (Test-Path $skillFile -PathType Leaf)) {
        throw "Missing installed skill: $skillFile"
    }

    $content = Get-Content $skillFile -Raw
    $requiredValues = @(
        "name: $SkillName",
        "github-repo: $sourceUrl",
        "github-pinned: $ExpectedPin",
        "github-ref: $ExpectedPin",
        'github-tree-sha:'
    )

    foreach ($requiredValue in $requiredValues) {
        if (-not $content.Contains($requiredValue)) {
            throw "$SkillName is missing expected metadata: $requiredValue"
        }
    }
}

function Preview-Skill {
    param(
        [Parameter(Mandatory)][string]$SkillName,
        [Parameter(Mandatory)][string]$ExpectedPin
    )

    & gh skill preview $source "skills/$SkillName@$ExpectedPin" | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Could not preview $SkillName at $ExpectedPin."
    }
}

function Get-SkillIntegrityEntries {
    $entries = [ordered]@{}
    foreach ($skillName in $skillNames) {
        $skillDirectory = Join-Path $repositoryRoot ".agents/skills/$skillName"
        Get-ChildItem $skillDirectory -Recurse -File | Sort-Object FullName | ForEach-Object {
            $relativePath = [IO.Path]::GetRelativePath($repositoryRoot, $_.FullName).Replace('\', '/')
            $entries[$relativePath] = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
        }
    }
    return $entries
}

function Assert-SkillIntegrity {
    param([Parameter(Mandatory)][string]$ExpectedPin)

    if (-not (Test-Path $integrityPath -PathType Leaf)) {
        throw "Missing skill integrity manifest: $integrityPath"
    }

    $manifest = Get-Content $integrityPath -Raw | ConvertFrom-Json
    if ($manifest.schemaVersion -ne 1 -or $manifest.algorithm -ne 'sha256') {
        throw 'Unsupported skill integrity manifest format.'
    }
    if ($manifest.source -ne $source -or $manifest.pin -ne $ExpectedPin) {
        throw 'Skill integrity manifest source or pin does not match the requested source.'
    }

    $currentEntries = Get-SkillIntegrityEntries
    $expectedEntries = @($manifest.files.PSObject.Properties)
    if ($currentEntries.Count -ne $expectedEntries.Count) {
        throw "Skill file count mismatch: expected $($expectedEntries.Count), found $($currentEntries.Count)."
    }

    foreach ($entry in $expectedEntries) {
        if (-not $currentEntries.Contains($entry.Name)) {
            throw "Unexpected skill file set; missing expected path: $($entry.Name)"
        }
        if ($currentEntries[$entry.Name] -ne $entry.Value) {
            throw "Skill integrity mismatch: $($entry.Name)"
        }
    }
}

function Write-SkillIntegrity {
    param([Parameter(Mandatory)][string]$ExpectedPin)

    $manifest = [ordered]@{
        schemaVersion = 1
        algorithm = 'sha256'
        source = $source
        pin = $ExpectedPin
        files = Get-SkillIntegrityEntries
    }
    $json = $manifest | ConvertTo-Json -Depth 8
    [IO.File]::WriteAllText($integrityPath, "$json`n", [Text.UTF8Encoding]::new($false))
}

Assert-GitHubCli
Push-Location $repositoryRoot
try {
    switch ($Action) {
        'check' {
            foreach ($skillName in $skillNames) {
                Assert-SkillMetadata -SkillName $skillName -ExpectedPin $Pin
            }
            Assert-SkillIntegrity -ExpectedPin $Pin
            Invoke-GitHubCli -Arguments (@('skill', 'update') + $skillNames + @('--dry-run'))
            Write-Output "Verified metadata and SHA-256 integrity for $($skillNames.Count) pinned skill(s) at $Pin."
        }
        'install' {
            foreach ($skillName in $skillNames) {
                $skillFile = Join-Path $repositoryRoot ".agents/skills/$skillName/SKILL.md"
                if (Test-Path $skillFile -PathType Leaf) {
                    Assert-SkillMetadata -SkillName $skillName -ExpectedPin $Pin
                    Write-Output "$skillName is already installed at the expected pin."
                    continue
                }

                Preview-Skill -SkillName $skillName -ExpectedPin $Pin
                Invoke-GitHubCli -Arguments @(
                    'skill', 'install', $source, "skills/$skillName",
                    '--agent', 'github-copilot', '--scope', 'project', '--pin', $Pin
                )
            }
            Assert-SkillIntegrity -ExpectedPin $Pin
        }
        'update' {
            if (-not $Force) {
                throw 'The update action overwrites vendored skills. Review previews, then rerun with -Force.'
            }

            foreach ($skillName in $skillNames) {
                Preview-Skill -SkillName $skillName -ExpectedPin $Pin
                Invoke-GitHubCli -Arguments @(
                    'skill', 'install', $source, "skills/$skillName",
                    '--agent', 'github-copilot', '--scope', 'project', '--pin', $Pin, '--force'
                )
                Assert-SkillMetadata -SkillName $skillName -ExpectedPin $Pin
            }
            Write-SkillIntegrity -ExpectedPin $Pin
            Assert-SkillIntegrity -ExpectedPin $Pin
        }
    }
}
finally {
    Pop-Location
}