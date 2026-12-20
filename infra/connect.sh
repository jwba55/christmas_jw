#!/bin/bash
# Run in Azure Cloud Shell (Bash) after selecting the intended subscription.
set -euo pipefail
identity=snow-post-actions
issuer=https://token.actions.githubusercontent.com
audience=api://AzureADTokenExchange
# Exact subject emitted for this repository by GitHub Actions on main.
subject='repo:jwba55@118268966/christmas_jw@1504598683:ref:refs/heads/main'

if [[ ${1:-} == --repair ]]; then
  group=${2:-snow-post-rg}
  credential=(--resource-group "$group" --identity-name "$identity" --name snow-main)
  current=$(az identity federated-credential show "${credential[@]}" --query subject -o tsv)
  case "$current" in
    "$subject") echo "The main branch subject is already configured." ;;
    'repo:jwba55/christmas_jw:ref:refs/heads/main')
      az identity federated-credential update "${credential[@]}" \
        --issuer "$issuer" --subject "$subject" --audiences "$audience" -o none ;;
    *) echo "Unexpected subject on snow-main. Nothing changed." >&2; exit 1 ;;
  esac
  actual=$(az identity federated-credential show "${credential[@]}" \
    --query "subject == '$subject' && issuer == '$issuer' && audiences[0] == '$audience'" -o tsv)
  [[ ${actual,,} == true ]] || { echo 'Check the issuer, audience and subject.' >&2; exit 1; }
  echo 'OK: snow-main matches the GitHub Actions login for this repository.'
  exit 0
fi

repository=${1:?Pass jwba55/christmas_jw or --repair}
region=${2:-koreacentral}
group=${3:-snow-post-rg}
if [[ "$repository" != jwba55/christmas_jw ]]; then
  echo "Set the exact OIDC subject and repository in this script before using a different repository." >&2
  exit 2
fi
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
  --resource-group "$group" --issuer "$issuer" \
  --subject "$subject" --audiences "$audience" -o none
echo "RESOURCE_GROUP=$group"
echo "AZURE_CLIENT_ID=$(az identity show -g "$group" -n "$identity" --query clientId -o tsv)"
echo "AZURE_TENANT_ID=$(az account show --query tenantId -o tsv)"
echo "AZURE_SUBSCRIPTION_ID=$(az account show --query id -o tsv)"
