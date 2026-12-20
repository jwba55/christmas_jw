@minLength(2)
@maxLength(45)
param appName string
param image string
param registryUser string
@secure()
param registryToken string
@secure()
@minLength(16)
param cardKey string
@secure()
param cardLetter string
@secure()
param recipient string

resource plan 'Microsoft.Web/serverfarms@2024-11-01' = {
  name: '${appName}-free'
  location: resourceGroup().location
  kind: 'linux'
  sku: {
    name: 'F1'
    tier: 'Free'
  }
  properties: {
    reserved: true
  }
}

resource app 'Microsoft.Web/sites@2024-11-01' = {
  name: appName
  location: resourceGroup().location
  kind: 'app,linux,container'
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOCKER|${image}'
      alwaysOn: false
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      http20Enabled: true
      appSettings: [
        { name: 'DOCKER_REGISTRY_SERVER_URL', value: 'https://ghcr.io' }
        { name: 'DOCKER_REGISTRY_SERVER_USERNAME', value: registryUser }
        { name: 'DOCKER_REGISTRY_SERVER_PASSWORD', value: registryToken }
        { name: 'WEBSITES_PORT', value: '8080' }
        { name: 'WEBSITE_WARMUP_PATH', value: '/api/health' }
        { name: 'WEBSITE_WARMUP_STATUSES', value: '200' }
        { name: 'WEBSITES_ENABLE_APP_SERVICE_STORAGE', value: 'false' }
        { name: 'CARD_KEY', value: cardKey }
        { name: 'CARD_LETTER', value: cardLetter }
        { name: 'CARD_RECIPIENT', value: recipient }
      ]
    }
  }
}

output host string = app.properties.defaultHostName
