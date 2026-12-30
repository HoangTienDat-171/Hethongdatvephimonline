$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
node setup.cjs
if($LASTEXITCODE){throw 'setup'}
docker compose run --rm install
if($LASTEXITCODE){throw 'build'}
docker compose up -d --no-deps postgres redis rabbit minio
if($LASTEXITCODE){throw 'infra'}
docker compose up -d --no-deps --force-recreate gateway0 gateway6 movie seat booking payment ticket nginx
if($LASTEXITCODE){throw 'apps'}
Write-Output 'http://localhost:8080'
