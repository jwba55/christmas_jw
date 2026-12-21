# Snow Post

눈 내리는 마을에서 우편 배달 고양이와 함께 크리스마스 편지를 찾는 작은 기억력 게임입니다. 카드 네 쌍을 맞추면 봉투가 도착합니다. 고양이를 누르면 인사하고, 오른쪽 위 스피커로 직접 만든 오르골 선율과 효과음을 켤 수 있습니다.

## 내 컴퓨터에서 보기

**`private/preview/index.html`을 열면 바로 플레이할 수 있습니다.** 이 미리보기에는 편지 원문이 들어 있습니다. 개인 확인용이므로 폴더째 호스팅하거나 소스 저장소에 올리지 마세요.

- 내용이나 화면을 수정했다면 프로젝트 루트에서 PowerShell로 `./scripts/make-preview.ps1`을 실행해 미리보기를 갱신합니다.
- 서버로 확인하려면 Java 21과 Maven 3.9 이상에서 `mvn clean verify` 후 `java -jar target/snow-post.jar`를 실행하고 [로컬 카드](http://127.0.0.1:8080/)를 엽니다. 기본 서버는 이 컴퓨터에서만 접근할 수 있습니다.
- Git으로 새로 받은 경우 `private/letter.txt`와 `private/recipient.json`을 따로 복원합니다. 두 파일은 UTF-8입니다. 받는 사람 정보는 아래 형식을 따릅니다.

```json
{"name":"홍길동","nickname":"길동이 누나","birthday":"12월 25일","type":"ISTP"}
```

## 게임과 편지

마우스나 터치로 카드를 두 장씩 선택합니다. 키보드에서는 Tab으로 카드에 들어간 다음 방향키로 이동하고 Enter로 뒤집습니다. 시간 제한이나 점수 감점은 없습니다. 편지를 한 번 열면 같은 페이지에서 다시 볼 수 있습니다. **편지 저장**을 누르면 눈 내리는 마을, 고양이 우표, 편지 전문과 마지막 하트를 담은 `크리스마스 편지.png`가 만들어집니다. 스크롤 위치와 관계없이 본문을 모두 담고 조작 버튼과 스크롤바는 제외합니다. 이미지는 브라우저 안에서 생성합니다.

## 코드 위치

| 경로 | 역할 |
| --- | --- |
| `src/main/resources/static/index.html` | 화면 구조와 접근성 레이블 |
| `static/css`, `static/js`, `static/img`, `static/fonts` | 화면별 스타일, 게임과 소리, 픽셀 아트, 로컬 글꼴 |
| `src/main/java/dev/snowpost/Mailbox.java` | 받는 사람과 편지를 키로 확인한 뒤 전달 |
| `docker/`, `Dockerfile` | nginx가 정적 파일을 제공하고 API만 내부 Spring Boot로 전달 |
| `infra/`, `.github/workflows/card.yml` | Azure 무료 플랜과 자동 배포 |
| `tests/card.cjs` | PC, 작은 스마트폰, 일반 스마트폰, 가로 화면에서 Chrome으로 검증 |

`private/`와 원본 기획서가 든 `text/`는 Git과 Docker 빌드에서 제외합니다. 편지와 수신인 정보는 정적 파일과 JAR에 포함되지 않습니다. 실제 배포 환경에서는 HTTPS 초대 주소의 `#` 뒤에 붙는 무작위 키를 사용합니다. 이 주소를 가진 사람이면 누구나 열 수 있습니다. 게임은 편지를 여는 연출이며 접근 권한은 서버가 키로 확인합니다.

[Azure 무료 자동 배포 설정](docs/deploy.md) · [이미지 제작 기록](docs/art.md) · [Galmuri 글꼴 라이선스](src/main/resources/static/fonts/LICENSE.txt)
