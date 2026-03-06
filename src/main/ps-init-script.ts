export function generatePsInitScript(localProxyUrl: string): string {
  // Configure .NET proxy for Invoke-WebRequest / Invoke-RestMethod
  // Works for both PowerShell 5.1 (WebRequest) and 7+ (HttpClient)
  return [
    `$proxyUrl = '${localProxyUrl}'`,
    `$proxy = New-Object System.Net.WebProxy($proxyUrl, $true)`,
    `[System.Net.WebRequest]::DefaultWebProxy = $proxy`,
    `try { [System.Net.Http.HttpClient]::DefaultProxy = $proxy } catch {}`,
    `$env:HTTP_PROXY = $proxyUrl`,
    `$env:HTTPS_PROXY = $proxyUrl`,
    `$env:ALL_PROXY = $proxyUrl`,
    `Write-Host "Proxy configured: $proxyUrl" -ForegroundColor Green`,
  ].join('; ');
}
