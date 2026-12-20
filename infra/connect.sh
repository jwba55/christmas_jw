#!/bin/bash
# One-time Azure setup. Run in Bash after selecting your Azure subscription.
set -euo pipefail
repository=${1:?Pass GitHub owner/repository}
region=${2:-koreacentral}
group=${3:-snow-post-rg}
identity=snow-post-actions
[[ "$repository" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || exit 2
if [[ $(az group exists --name "$group") == true ]]; then
  echo "Use a new resource group dedicated to this card." >&2
  exit 1
fi
scope=$(az group create --name "$group" --location "$region" --query id -o tsv)
az identity create --resource-group "$group" --name "$identity" -o none
principal=$(az identity show -g "$group" -n "$identity" --query principalId -o tsv)
az role assignment create --assignee-object-id "$principal" --assignee-principal-type ServicePrincipal \
  --role Contributor --scope "$scope" -o none
az identity federated-credential create --name snow-main --identity-name "$identity" \
  --resource-group "$group" --issuer https://token.actions.githubusercontent.com \
  --subject "repo:$repository:ref:refs/heads/main" --audiences api://AzureADTokenExchange -o none
echo "RESOURCE_GROUP=$group"
echo "AZURE_CLIENT_ID=$(az identity show -g "$group" -n "$identity" --query clientId -o tsv)"
echo "AZURE_TENANT_ID=$(az account show --query tenantId -o tsv)"
echo "AZURE_SUBSCRIPTION_ID=$(az account show --query id -o tsv)"
