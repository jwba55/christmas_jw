# 무료 자동 배포 연결하기

처음 한 번 Azure와 GitHub를 연결하면 `main`에 푸시할 때마다 자동으로 검증하고 배포합니다. 이 안내는 기존 GitHub 저장소와 Azure 구독이 있는 경우를 기준으로 합니다. 아직 Azure 앱을 생성하지 않았다면 실제 주소는 발급 전입니다.

## 1. 무료 범위 확인

- Azure는 [Linux App Service F1](https://azure.microsoft.com/en-us/pricing/details/app-service/linux/)만 사용합니다. 개인 기념용으로 하루 CPU 60분, 1GB 저장 공간, SLA 없음이 적용됩니다. 한동안 접속하지 않으면 첫 로딩이 늦어질 수 있습니다. [Linux 컨테이너의 F1 지원](https://learn.microsoft.com/azure/app-service/containers/quickstart-docker)을 확인하세요. 구독이나 지역에서 F1을 쓸 수 없으면 배포가 실패합니다. 유료 플랜으로 바꾸는 코드는 없습니다.
- [GitHub Free의 표준 러너 무료 한도](https://docs.github.com/en/billing/concepts/product-billing/github-actions)는 비공개 저장소에서 계정당 월 2,000분입니다. 다른 프로젝트와 합산되므로 계정의 Billing & licensing에서 Actions 초과 지출을 차단하세요. [GitHub Container Registry](https://docs.github.com/en/billing/concepts/product-billing/github-packages)의 이미지 저장과 전송은 현재 무료입니다.
- 별도 도메인이나 Azure Container Registry는 구매하지 않습니다. 기본 주소는 `https://앱이름.azurewebsites.net/` 형식을 목표로 합니다. [Azure의 기본 호스트 이름 정책](https://learn.microsoft.com/azure/app-service/reference-dangling-subdomain-prevention)에 따라 표시되는 실제 호스트를 사용하세요. 짧은 영문 이름으로 `snow723`을 추천합니다. 사용 가능 여부는 생성할 때 확인됩니다.

## 기존 앱의 Azure 로그인 오류 AADSTS700213

이 저장소의 GitHub Actions 토큰에는 [소유자와 저장소의 ID](https://docs.github.com/en/actions/reference/security/oidc)가 포함됩니다. 기존 설정을 고칠 때에는 Azure Cloud Shell의 Bash에서 원래 구독을 선택하고 **최신** `infra/connect.sh`를 업로드한 뒤 아래 명령을 실행합니다. 기존에 올려 둔 파일도 최신 버전으로 교체해야 합니다.

```bash
bash ~/connect.sh --repair snow-post-rg
```

그룹 이름을 바꿨다면 마지막 인수에 실제 이름을 입력합니다. 스크립트는 관리 ID `snow-post-actions`의 `snow-main` 항목을 조회합니다. 기존 주체가 이 저장소 main 브랜치의 옛 형식일 때만 [해당 항목을 업데이트](https://learn.microsoft.com/cli/azure/identity/federated-credential#az-identity-federated-credential-update)합니다. 다른 저장소나 브랜치가 연결되어 있으면 중단합니다. 이미 정상이라면 설정을 변경하지 않습니다. 새 리소스 그룹이나 권한은 만들지 않습니다.

출력이 `OK: snow-main`으로 시작하면 잠시 기다렸다가 Actions에서 Snow Post를 다시 실행합니다. 초대 키를 교체했다면 먼저 Repository secret인 `CARD_KEY`를 갱신하고 **Run workflow**로 새 실행을 시작합니다. 기존에 공개된 키는 사용하지 마세요.

## 2. Azure에서 한 번 설정

Azure CLI에 로그인한 Bash에서 사용할 구독을 확인합니다. 새 리소스 그룹을 만들고 그 그룹 안에서 권한을 지정할 수 있어야 합니다. 구독에 Microsoft.Web과 Microsoft.ManagedIdentity 리소스 공급자가 등록되어 있어야 합니다.

```bash
az login
az account show --query "{name:name, id:id}" -o table
az appservice list-locations --sku F1 --linux-workers-enabled -o table
bash infra/connect.sh jwba55/christmas_jw koreacentral snow-post-rg
```

저장소 이름은 대소문자를 포함해 실제 소유자와 저장소 이름에 맞춥니다. 두 번째 인수에는 F1 Linux를 지원하는 지역을 지정합니다. 스크립트는 전용 리소스 그룹과 관리 ID를 만들고, 해당 그룹에만 Contributor를 할당한 후 이 저장소의 `main` 브랜치에 [OIDC 신뢰 관계](https://learn.microsoft.com/azure/developer/github/connect-from-azure-openid-connect)를 연결합니다. 이미 존재하는 그룹의 권한은 바꾸지 않습니다. 출력된 값 네 개를 아래에 사용합니다.

## 3. GitHub에 값 등록

저장소의 **Settings → Secrets and variables → Actions**에서 등록합니다. 편지나 개인 키는 커밋하지 않습니다. 아래 값은 최초 설정 후에도 수정할 수 있습니다.

| Repository secret | 넣을 값 |
| --- | --- |
| `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | 설정 스크립트가 출력한 각 값 |
| `GHCR_READ_TOKEN` | 이미지를 읽을 GitHub 계정의 [classic PAT](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry) 중 `read:packages` 권한만 부여한 토큰 |
| `CARD_KEY` | `private/invite-key.txt`의 무작위 키. 없다면 PowerShell로 `./scripts/new-key.ps1`을 실행해 생성 |
| `CARD_RECIPIENT` | `private/recipient.json` 파일 내용 전체 |
| `CARD_LETTER` | `private/letter.txt` 파일 내용 전체. 줄바꿈 포함 |

| Repository variable | 넣을 값 |
| --- | --- |
| `APP_NAME` | 아직 사용되지 않은 짧은 소문자 영문과 숫자 조합 |
| `RESOURCE_GROUP` | 설정 스크립트가 출력한 그룹 이름 |
| `REGISTRY_USER` | 위 읽기 토큰을 발급한 GitHub 사용자 이름 |
| `DEPLOY_ENABLED` | 설정을 모두 마친 다음 `true` |

GHCR 패키지에 위 사용자에게 읽기 권한이 있어야 합니다. 읽기 토큰이 만료되기 전에 갱신하세요. 워크플로가 이미지를 올릴 때는 자동 제공되는 `GITHUB_TOKEN`을 사용합니다.

## 4. 검증하고 전하기

1. 로컬에서 `git status --short`로 `private/`와 `text/`가 빠졌는지 확인한 뒤 소스를 커밋하고 `main`에 푸시합니다. 이미 푸시했다면 **Actions → Snow Post → Run workflow**에서 main을 선택합니다.
2. Docker 빌드 중 Maven 테스트와 nginx 설정 검사를 거치고, 더미 편지로 4개 화면 크기의 브라우저 테스트를 실행합니다. 검증 실패 시 배포를 중단합니다. PR에서는 검증만 합니다.
3. 배포 단계에서 Azure Bicep이 F1 플랜과 앱을 생성하거나 업데이트합니다. 새 버전의 커밋 번호와 서버 상태가 확인되면 Actions 실행 요약에 기본 주소가 표시됩니다.
4. 그 주소 뒤에 `#`과 `private/invite-key.txt`의 실제 키를 붙입니다. 예시는 `https://snow723.azurewebsites.net/#여기에실제키`입니다. 새 시크릿 창에서 이름이 보이는지, 게임과 편지가 열리는지 확인하고 완성된 주소만 개인적으로 전달합니다. 기본 주소만 열면 일반 게임이 표시됩니다.

**주의** 초대 키는 전달 가능한 열쇠입니다. 주소를 공개 채널에 올리지 마세요. 키나 편지가 바뀌면 GitHub Secrets를 수정한 뒤 워크플로를 다시 실행합니다. `DEPLOY_ENABLED`를 끄면 이후 자동 배포만 중지됩니다. 기존 사이트도 닫으려면 Azure에서 앱을 중지합니다.
