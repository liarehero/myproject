# 진형쌤 소통방

학생·학부모와 이름을 밝히고 소통하는 채팅방 (1:1 비공개 + 단체방 + 공지)

- 학생·학부모: https://liarehero.github.io/myproject/sotongbang/
- 선생님: https://liarehero.github.io/myproject/sotongbang/admin.html

화면은 GitHub Pages, 대화 저장과 메일 알림은 구글 Apps Script + 구글시트가 맡습니다.

## 처음 한 번 설정

1. 새 구글시트 → 확장 프로그램 → Apps Script
2. `apps-script/Code.gs` 내용을 붙여넣고, `change-me-1234`를 관리자 비밀번호로 변경
3. 함수 `setup` 실행 → 권한 허용, 이어서 `testNotify` 실행 → 테스트 메일 확인
4. 배포 → 새 배포 → 웹 앱 (실행: 나 / 액세스: 모든 사용자) → 나온 `…/exec` 주소 복사
5. 이 폴더의 `config.js`에 그 주소를 붙여넣고 커밋

Code.gs를 고친 뒤에는 배포 관리 → 수정 → 새 버전으로 다시 배포해야 반영됩니다.
