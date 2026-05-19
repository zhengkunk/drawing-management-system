param(
    [string]$DbPassword = "kangkang",
    [string]$DbHost = "localhost",
    [string]$DbPort = "5432",
    [string]$DbName = "drawing_management",
    [string]$DbUser = "postgres",
    [string]$AdminEmail = "admin@example.com",
    [string]$AdminUsername = "admin",
    [string]$AdminPassword = "admin123",
    [string]$JwtSecret = "",
    [int]$ServerPort = 3000
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  $Message" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
}

function Write-Ok {
    param([string]$Message)
    Write-Host "  [OK] $Message" -ForegroundColor Green
}

function Write-Warn {
    param([string]$Message)
    Write-Host "  [WARN] $Message" -ForegroundColor Yellow
}

function Write-Fail {
    param([string]$Message)
    Write-Host "  [FAIL] $Message" -ForegroundColor Red
}

$ProjectRoot = $PSScriptRoot
$ServerDir = Join-Path $ProjectRoot "server"
$ClientDir = Join-Path $ProjectRoot "client"

# Auto-detect psql path if not in PATH
$psqlCmd = $null
try {
    $psqlCmd = (Get-Command psql -ErrorAction SilentlyContinue).Source
} catch {}

if (-not $psqlCmd) {
    $pgReg = Get-ItemProperty "HKLM:\SOFTWARE\PostgreSQL\Installations\*" -ErrorAction SilentlyContinue
    if ($pgReg) {
        $pgBaseDir = $pgReg.'Base Directory'
        if ($pgBaseDir) {
            $candidatePsql = Join-Path $pgBaseDir "bin\psql.exe"
            if (Test-Path $candidatePsql) {
                $psqlCmd = $candidatePsql
                Write-Host "  Detected psql at: $psqlCmd" -ForegroundColor Gray
            }
        }
    }
}

if (-not $psqlCmd) {
    $commonPaths = @(
        "C:\Program Files\PostgreSQL\18\bin\psql.exe",
        "C:\Program Files\PostgreSQL\17\bin\psql.exe",
        "C:\Program Files\PostgreSQL\16\bin\psql.exe",
        "C:\Program Files\PostgreSQL\15\bin\psql.exe",
        "D:\PostgreSQL\bin\psql.exe"
    )
    foreach ($p in $commonPaths) {
        if (Test-Path $p) {
            $psqlCmd = $p
            Write-Host "  Detected psql at: $psqlCmd" -ForegroundColor Gray
            break
        }
    }
}

if (-not $psqlCmd) {
    Write-Fail "psql not found. Please add PostgreSQL bin directory to PATH."
    Write-Host "  Or install PostgreSQL: https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "  =====================================" -ForegroundColor White
Write-Host "  Drawing Management System - Init" -ForegroundColor White
Write-Host "  =====================================" -ForegroundColor White
Write-Host "  DB:      ${DbHost}:${DbPort}/${DbName}" -ForegroundColor Gray
Write-Host "  Admin:   ${AdminUsername} / ${AdminEmail}" -ForegroundColor Gray
Write-Host ""

# Step 1: Check PostgreSQL
Write-Step "Step 1/8: Check PostgreSQL service"

$pgReady = $false
$env:PGPASSWORD = $DbPassword
try {
    $null = & $psqlCmd -U $DbUser -h $DbHost -p $DbPort -c "SELECT 1" -t 2>&1
    if ($LASTEXITCODE -eq 0) {
        $pgReady = $true
        Write-Ok "PostgreSQL is running"
    }
} catch {
    $null = $_
}
Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue

if (-not $pgReady) {
    Write-Warn "Cannot connect to PostgreSQL, trying to start service..."
    try {
        $svc = Get-Service -Name "postgresql*" | Where-Object { $_.Status -ne 'Running' } | Select-Object -First 1
        if ($svc) {
            Start-Service -Name $svc.Name
            Write-Ok "Started PostgreSQL service: $($svc.Name)"
            Start-Sleep -Seconds 3
        } else {
            Write-Fail "PostgreSQL service not found. Please install PostgreSQL first."
            Write-Host "  Download: https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
            exit 1
        }
    } catch {
        Write-Fail "Failed to start PostgreSQL: $_"
        Write-Host "  Please start PostgreSQL manually and re-run this script." -ForegroundColor Yellow
        exit 1
    }
}

# Step 2: Create database
Write-Step "Step 2/8: Create database"

$env:PGPASSWORD = $DbPassword

$dbExists = $false
try {
    $result = & $psqlCmd -U $DbUser -h $DbHost -p $DbPort -lqt 2>$null
    $matched = $result | Select-String -Pattern "^\s*$DbName\s"
    if ($matched) {
        $dbExists = $true
        Write-Ok "Database '$DbName' already exists"
    }
} catch {
    $null = $_
}

if (-not $dbExists) {
    try {
        & $psqlCmd -U $DbUser -h $DbHost -p $DbPort -c "CREATE DATABASE `"$DbName`";" 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Ok "Database '$DbName' created"
        } else {
            throw "psql exit code: $LASTEXITCODE"
        }
    } catch {
        Write-Fail "Failed to create database: $_"
        Write-Host "  Make sure user '$DbUser' has CREATE DATABASE permission." -ForegroundColor Yellow
        Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
        exit 1
    }
}

Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue

# Step 3: Configure server .env
Write-Step "Step 3/8: Configure server environment"

$serverEnvPath = Join-Path $ServerDir ".env"
$databaseUrl = "postgresql://${DbUser}:${DbPassword}@${DbHost}:${DbPort}/${DbName}?schema=public"

if (-not $JwtSecret) {
    $JwtSecret = -join ((1..64) | ForEach-Object { [char]((48..57) + (65..90) + (97..122) | Get-Random) })
}

$envLines = @()
$envLines += "PORT=$ServerPort"
$envLines += "FRONTEND_URL=http://localhost:5173"
$envLines += "DATABASE_URL=$databaseUrl"
$envLines += "JWT_SECRET=$JwtSecret"
$envLines += "UPLOAD_DIR=./uploads"
$envLines += "MAX_FILE_SIZE=52428800"

Set-Content -Path $serverEnvPath -Value $envLines -Encoding UTF8
Write-Ok "Server .env file generated"
Write-Host "  DATABASE_URL: $databaseUrl" -ForegroundColor Gray
Write-Host "  JWT_SECRET:   $($JwtSecret.Substring(0,8))..." -ForegroundColor Gray

# Step 4: Install server dependencies
Write-Step "Step 4/8: Install server dependencies"

Push-Location $ServerDir
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "  Installing server dependencies..." -ForegroundColor White
        & npm install 2>&1 | ForEach-Object { $null = $_ }
        Write-Ok "Server dependencies installed"
    } else {
        Write-Ok "Server dependencies already installed"
    }
} catch {
    Write-Fail "Failed to install server dependencies: $_"
    Pop-Location
    exit 1
}
Pop-Location

# Step 5: Prisma generate & db push
Write-Step "Step 5/8: Initialize database schema"

Push-Location $ServerDir
Write-Host "  Generating Prisma client..." -ForegroundColor White
$prevPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& npx prisma generate 2>&1 | ForEach-Object { $null = $_ }
$genCode = $LASTEXITCODE
$ErrorActionPreference = $prevPref
if ($genCode -ne 0) {
    Write-Fail "Prisma generate failed (exit code: $genCode)"
    Pop-Location
    exit 1
}
Write-Ok "Prisma client generated"

Write-Host "  Syncing database schema..." -ForegroundColor White
$env:DATABASE_URL = $databaseUrl
$ErrorActionPreference = "Continue"
& npx prisma db push --accept-data-loss 2>&1 | ForEach-Object { $null = $_ }
$pushCode = $LASTEXITCODE
$ErrorActionPreference = $prevPref
Remove-Item Env:\DATABASE_URL -ErrorAction SilentlyContinue
if ($pushCode -ne 0) {
    Write-Fail "Database schema sync failed (exit code: $pushCode)"
    Pop-Location
    exit 1
}
Write-Ok "Database schema synced"
Pop-Location

# Step 6: Seed data
Write-Step "Step 6/8: Insert seed data (admin + categories)"

Push-Location $ServerDir
$env:DATABASE_URL = $databaseUrl
$env:ADMIN_EMAIL = $AdminEmail
$env:ADMIN_USERNAME = $AdminUsername
$env:ADMIN_PASSWORD = $AdminPassword

$prevPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& npx tsx prisma/seed.ts 2>&1
$seedCode = $LASTEXITCODE
$ErrorActionPreference = $prevPref

Remove-Item Env:\DATABASE_URL -ErrorAction SilentlyContinue
Remove-Item Env:\ADMIN_EMAIL -ErrorAction SilentlyContinue
Remove-Item Env:\ADMIN_USERNAME -ErrorAction SilentlyContinue
Remove-Item Env:\ADMIN_PASSWORD -ErrorAction SilentlyContinue

if ($seedCode -eq 0) {
    Write-Ok "Seed data inserted"
} else {
    Write-Warn "Seed data may have issues, check output above"
}
Pop-Location

# Step 7: Install client dependencies
Write-Step "Step 7/8: Install client dependencies"

Push-Location $ClientDir
try {
    if (-not (Test-Path "node_modules")) {
        Write-Host "  Installing client dependencies..." -ForegroundColor White
        & npm install 2>&1 | ForEach-Object { $null = $_ }
        Write-Ok "Client dependencies installed"
    } else {
        Write-Ok "Client dependencies already installed"
    }
} catch {
    Write-Fail "Failed to install client dependencies: $_"
    Pop-Location
    exit 1
}
Pop-Location

# Step 8: Configure client .env
Write-Step "Step 8/8: Configure client environment"

$clientEnvPath = Join-Path $ClientDir ".env"
$clientEnvContent = "VITE_API_BASE_URL=http://localhost:${ServerPort}/api"

Set-Content -Path $clientEnvPath -Value $clientEnvContent -Encoding UTF8
Write-Ok "Client .env file generated"
Write-Host "  VITE_API_BASE_URL: http://localhost:${ServerPort}/api" -ForegroundColor Gray

# Done
Write-Host ""
Write-Host "  =====================================" -ForegroundColor Green
Write-Host "  Initialization Complete!" -ForegroundColor Green
Write-Host "  =====================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Admin login:" -ForegroundColor White
Write-Host "    Email:    $AdminEmail" -ForegroundColor White
Write-Host "    Username: $AdminUsername" -ForegroundColor White
Write-Host "    Password: $AdminPassword" -ForegroundColor White
Write-Host "    (Please change the default password after login!)" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Start dev servers:" -ForegroundColor White
Write-Host "    Server: cd server; npm run dev" -ForegroundColor Gray
Write-Host "    Client: cd client; npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "  Access:" -ForegroundColor White
Write-Host "    Frontend: http://localhost:5173" -ForegroundColor Gray
Write-Host "    Backend:  http://localhost:$ServerPort/api/health" -ForegroundColor Gray
Write-Host ""
