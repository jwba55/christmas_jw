using './main.bicep'

param appName = readEnvironmentVariable('APP_NAME')
param image = readEnvironmentVariable('IMAGE')
param registryUser = readEnvironmentVariable('REGISTRY_USER')
param registryToken = readEnvironmentVariable('REGISTRY_TOKEN')
param cardKey = readEnvironmentVariable('CARD_KEY')
param cardLetter = readEnvironmentVariable('CARD_LETTER')
param recipient = readEnvironmentVariable('CARD_RECIPIENT')
