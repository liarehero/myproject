import hashlib
import hmac
import os
import sqlite3
from pathlib import Path

import streamlit as st


# =========================================================
# 1. 페이지 설정
# 반드시 첫 번째 Streamlit 명령이어야 합니다.
# =========================================================
st.set_page_config(
    page_title="머신러닝 학습 웹앱",
    page_icon="🤖",
    layout="wide",
)


# =========================================================
# 2. 경로 및 데이터베이스 설정
# =========================================================
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "myproject.db"
IMAGE_PATH = BASE_DIR / "img" / "maxresdefault.jpg"


# =========================================================
# 3. 데이터베이스 연결
# =========================================================
def get_connection():
    """
    SQLite 데이터베이스 연결을 생성합니다.
    row_factory를 설정하여 조회 결과를 딕셔너리처럼 사용할 수 있습니다.
    """
    connection = sqlite3.connect(
        DB_PATH,
        timeout=10,
    )

    connection.row_factory = sqlite3.Row

    # 외래키 기능 활성화
    connection.execute("PRAGMA foreign_keys = ON")

    return connection


# =========================================================
# 4. 데이터베이스 및 테이블 생성
# =========================================================
def initialize_database():
    """
    users 테이블과 learning_history 테이블을 생성합니다.
    이미 존재하는 경우에는 다시 생성하지 않습니다.
    """

    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userid TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS learning_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userid TEXT NOT NULL,
                m1 INTEGER NOT NULL CHECK (m1 BETWEEN 1 AND 5),
                m2 INTEGER NOT NULL CHECK (m2 BETWEEN 1 AND 5),
                m3 INTEGER NOT NULL CHECK (m3 BETWEEN 1 AND 5),
                m4 INTEGER NOT NULL CHECK (m4 BETWEEN 1 AND 5),
                m5 INTEGER NOT NULL CHECK (m5 BETWEEN 1 AND 5),
                m6 INTEGER NOT NULL CHECK (m6 BETWEEN 1 AND 5),
                m7 INTEGER NOT NULL CHECK (m7 BETWEEN 1 AND 5),
                m8 INTEGER NOT NULL CHECK (m8 BETWEEN 1 AND 5),
                m9 INTEGER NOT NULL CHECK (m9 BETWEEN 1 AND 5),
                m10 INTEGER NOT NULL CHECK (m10 BETWEEN 1 AND 5),
                score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (userid)
                    REFERENCES users(userid)
                    ON UPDATE CASCADE
                    ON DELETE CASCADE
            )
            """
        )

        # 학습 이력 조회 속도를 높이기 위한 인덱스
        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS
            idx_learning_history_userid
            ON learning_history(userid)
            """
        )

        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS
            idx_learning_history_created_at
            ON learning_history(created_at)
            """
        )

        connection.commit()


# =========================================================
# 5. 비밀번호 암호화
# =========================================================
def hash_password(password):
    """
    비밀번호를 PBKDF2 방식으로 암호화합니다.

    데이터베이스 저장 형태:
    pbkdf2_sha256$반복횟수$salt$암호화값
    """

    iterations = 200_000
    salt = os.urandom(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations,
    )

    return (
        f"pbkdf2_sha256$"
        f"{iterations}$"
        f"{salt.hex()}$"
        f"{password_hash.hex()}"
    )


def verify_password(password, stored_password):
    """
    입력한 비밀번호와 데이터베이스의 암호화 비밀번호를 비교합니다.
    """

    try:
        algorithm, iterations, salt_hex, hash_hex = (
            stored_password.split("$")
        )

        if algorithm != "pbkdf2_sha256":
            return False

        calculated_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt_hex),
            int(iterations),
        )

        return hmac.compare_digest(
            calculated_hash.hex(),
            hash_hex,
        )

    except (ValueError, TypeError):
        return False


# =========================================================
# 6. 회원가입 처리
# =========================================================
def create_user(userid, password):
    """
    새로운 사용자를 users 테이블에 등록합니다.

    반환값:
    (성공 여부, 안내 메시지)
    """

    userid = userid.strip()

    if not userid:
        return False, "아이디를 입력해 주세요."

    if len(userid) < 4:
        return False, "아이디는 4자 이상이어야 합니다."

    if len(userid) > 30:
        return False, "아이디는 30자 이하여야 합니다."

    if not userid.replace("_", "").isalnum():
        return (
            False,
            "아이디는 영문, 숫자, 밑줄만 사용할 수 있습니다.",
        )

    if len(password) < 6:
        return False, "비밀번호는 6자 이상이어야 합니다."

    encrypted_password = hash_password(password)

    try:
        with get_connection() as connection:
            connection.execute(
                """
                INSERT INTO users (
                    userid,
                    password
                )
                VALUES (?, ?)
                """,
                (
                    userid,
                    encrypted_password,
                ),
            )

            connection.commit()

        return True, "회원가입이 완료되었습니다."

    except sqlite3.IntegrityError:
        return False, "이미 사용 중인 아이디입니다."

    except sqlite3.Error as error:
        return False, f"데이터베이스 처리 오류: {error}"


# =========================================================
# 7. 로그인 처리
# =========================================================
def authenticate_user(userid, password):
    """
    아이디와 비밀번호를 확인합니다.
    """

    userid = userid.strip()

    with get_connection() as connection:
        user = connection.execute(
            """
            SELECT
                id,
                userid,
                password,
                created_at
            FROM users
            WHERE userid = ?
            """,
            (userid,),
        ).fetchone()

    if user is None:
        return False

    return verify_password(
        password,
        user["password"],
    )


# =========================================================
# 8. 로그인 상태 초기화
# =========================================================
def initialize_session():
    """
    Streamlit 세션 상태를 초기화합니다.
    """

    default_values = {
        "logged_in": False,
        "userid": None,
    }

    for key, value in default_values.items():
        if key not in st.session_state:
            st.session_state[key] = value


def logout():
    """
    로그아웃하고 평가 관련 세션도 초기화합니다.
    """

    keys_to_delete = [
        "logged_in",
        "userid",
        "quiz_submitted",
        "quiz_saved",
        "quiz_score",
        "user_answer_numbers",
        "user_answers",
    ]

    for key in keys_to_delete:
        if key in st.session_state:
            del st.session_state[key]

    st.session_state.logged_in = False
    st.session_state.userid = None


# =========================================================
# 9. 데이터베이스 초기화 실행
# =========================================================
initialize_database()
initialize_session()


# =========================================================
# 10. 로그인하지 않은 사용자 화면
# =========================================================
if not st.session_state.logged_in:
    st.title("🤖 머신러닝 학습 웹앱")
    st.write(
        "학습 콘텐츠와 형성평가를 이용하려면 "
        "로그인하거나 회원가입을 진행해 주세요."
    )

    login_tab, signup_tab = st.tabs(
        [
            "🔐 로그인",
            "📝 회원가입",
        ]
    )

    # -----------------------------------------------------
    # 로그인
    # -----------------------------------------------------
    with login_tab:
        st.subheader("로그인")

        with st.form("login_form"):
            login_userid = st.text_input(
                "아이디",
                placeholder="아이디를 입력하세요.",
                max_chars=30,
            )

            login_password = st.text_input(
                "비밀번호",
                type="password",
                placeholder="비밀번호를 입력하세요.",
            )

            login_button = st.form_submit_button(
                "로그인",
                type="primary",
                use_container_width=True,
            )

        if login_button:
            if not login_userid.strip():
                st.warning("아이디를 입력해 주세요.")

            elif not login_password:
                st.warning("비밀번호를 입력해 주세요.")

            elif authenticate_user(
                login_userid,
                login_password,
            ):
                st.session_state.logged_in = True
                st.session_state.userid = login_userid.strip()

                st.success("로그인되었습니다.")
                st.rerun()

            else:
                st.error(
                    "아이디 또는 비밀번호가 올바르지 않습니다."
                )

    # -----------------------------------------------------
    # 회원가입
    # -----------------------------------------------------
    with signup_tab:
        st.subheader("회원가입")

        with st.form("signup_form"):
            signup_userid = st.text_input(
                "사용할 아이디",
                placeholder="영문·숫자·밑줄, 4~30자",
                max_chars=30,
            )

            signup_password = st.text_input(
                "비밀번호",
                type="password",
                placeholder="6자 이상 입력하세요.",
            )

            signup_password_confirm = st.text_input(
                "비밀번호 확인",
                type="password",
                placeholder="비밀번호를 다시 입력하세요.",
            )

            signup_button = st.form_submit_button(
                "회원가입",
                type="primary",
                use_container_width=True,
            )

        if signup_button:
            if signup_password != signup_password_confirm:
                st.error("비밀번호가 서로 일치하지 않습니다.")

            else:
                success, message = create_user(
                    signup_userid,
                    signup_password,
                )

                if success:
                    st.success(message)
                    st.info(
                        "회원가입한 아이디로 로그인해 주세요."
                    )

                else:
                    st.error(message)

    st.stop()


# =========================================================
# 11. 로그인한 사용자 사이드바
# =========================================================
with st.sidebar:
    st.success(
        f"👤 {st.session_state.userid}님 로그인 중"
    )

    if st.button(
        "로그아웃",
        use_container_width=True,
    ):
        logout()
        st.rerun()

    st.divider()

    st.caption(
        "형성평가 결과는 사용자별로 "
        "myproject.db에 저장됩니다."
    )


# =========================================================
# 12. 메인 학습 콘텐츠
# =========================================================
st.title("🤖 머신러닝 학습 웹앱")
st.subheader("머신러닝 개념 학습")

st.info(
    f"현재 로그인 계정: **{st.session_state.userid}**"
)

col1, col2 = st.columns((4, 1))

with col1:
    with st.expander(
        "1차시 · 동영상",
        expanded=False,
    ):
        st.title("동영상 시청")

        video_url = (
            "https://www.youtube.com/watch?v=U57LVkQVf4o"
        )

        st.video(video_url)

with col2:
    with st.expander(
        "Tips",
        expanded=False,
    ):
        st.subheader("학습 도움말")

        image_url = (
            "https://i.ytimg.com/vi/"
            "MP8R6kBykzE/hqdefault.jpg"
        )

        st.image(image_url)
        st.write("동영상을 시청하며 핵심 용어를 정리해 보세요.")


# =========================================================
# 13. 머신러닝과 전통적 프로그래밍
# =========================================================
second_col1, second_col2 = st.columns((4, 1))

with second_col1:
    with st.expander(
        "2차시 · 머신러닝과 전통적 프로그래밍",
        expanded=False,
    ):
        st.title("머신러닝과 전통적 프로그래밍의 차이")

        st.markdown(
            """
            ### 전통적 프로그래밍

            사람이 규칙을 직접 작성합니다.

            `데이터 + 사람이 만든 규칙 → 결과`

            ### 머신러닝

            컴퓨터가 데이터에서 규칙을 찾아냅니다.

            `데이터 + 정답 → 학습된 모델`
            """
        )

        if IMAGE_PATH.exists():
            st.image(
                str(IMAGE_PATH),
                use_container_width=True,
            )
        else:
            st.warning(
                "이미지 파일을 찾을 수 없습니다: "
                "img/maxresdefault.jpg"
            )

with second_col2:
    with st.expander(
        "Tips",
        expanded=False,
    ):
        st.subheader("비교 기준")

        st.markdown(
            """
            - 규칙을 누가 만드는가?
            - 데이터를 어떻게 사용하는가?
            - 새로운 사례를 어떻게 처리하는가?
            """
        )


# =========================================================
# 14. 머신러닝 개념 설명
# =========================================================
third_col1, third_col2 = st.columns((4, 1))

with third_col1:
    with st.expander(
        "3차시 · 머신러닝의 개념",
        expanded=True,
    ):
        st.title("머신러닝의 개념")

        st.markdown(
            """
            #### 📌 머신러닝이란?

            - 사람이 모든 규칙을 직접 작성하지 않습니다.
            - 컴퓨터가 데이터에서 패턴을 찾습니다.
            - 학습한 모델로 새로운 데이터를 예측합니다.

            #### 📌 전통적 프로그래밍과의 차이

            - **전통 방식**  
              `데이터 + 규칙 → 결과`

            - **머신러닝 방식**  
              `데이터 + 정답 → 규칙 또는 모델`

            #### 📌 핵심 과정

            1. 데이터 수집
            2. 데이터 전처리
            3. 모델 학습
            4. 모델 평가
            5. 새로운 데이터 예측
            """
        )

        if IMAGE_PATH.exists():
            st.image(
                str(IMAGE_PATH),
                use_container_width=True,
            )

with third_col2:
    with st.expander(
        "Tips",
        expanded=True,
    ):
        st.subheader("머신러닝 학습 유형")

        st.markdown(
            """
            ### 1. 지도학습

            정답이 있는 데이터로 학습합니다.

            - 분류
            - 회귀

            ### 2. 비지도학습

            정답 없이 데이터의 구조를 찾습니다.

            - 군집화
            - 차원 축소

            ### 3. 강화학습

            행동에 따른 보상을 이용합니다.

            - 게임
            - 자율주행
            - 로봇 제어

            ---

            ### 핵심 용어

            - **특성**: 예측에 사용하는 속성
            - **라벨**: 모델이 맞혀야 하는 정답
            - **과적합**: 학습 데이터만 지나치게 외운 상태
            """
        )


# =========================================================
# 15. 학습 진행 안내
# =========================================================
st.divider()

st.success(
    """
    왼쪽 페이지 메뉴에서 **3_형성평가**를 선택하면  
    로그인한 계정으로 형성평가에 응시할 수 있습니다.
    """
)