// [수정] firebase-config.js에서 필요한 모든 Firebase 함수를 가져오도록 구조 변경
import { 
    auth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    signOut,
    onAuthStateChanged
} from './firebase-config.js';

// DOM이 완전히 로드된 후 스크립트 실행
document.addEventListener('DOMContentLoaded', () => {
    // 로그인 페이지에만 해당하는 이벤트 리스너들을 여기서 설정
    if (window.location.pathname.includes('/login.html')) {
        document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
        document.getElementById('registerForm')?.addEventListener('submit', handleRegister);
        document.getElementById('googleLoginBtn')?.addEventListener('click', handleGoogleLogin);
        
        // Facebook, Instagram 버튼에 임시 알림 추가
        document.getElementById('facebookLoginBtn')?.addEventListener('click', () => alert('Facebook 로그인은 현재 지원되지 않습니다.'));
        document.getElementById('instagramLoginBtn')?.addEventListener('click', () => alert('Instagram 로그인은 현재 지원되지 않습니다.'));
    }
});

// 인증 상태 변경 감지 (모든 페이지에서 공통으로 필요)
onAuthStateChanged(auth, (user) => {
    if (user) {
        // 사용자가 로그인되어 있고, 현재 페이지가 로그인 페이지라면 메인으로 이동
        if (window.location.pathname.includes('/login.html')) {
            window.location.href = '/index.html'; // [수정] 절대 경로
        }
    } else {
        // 사용자가 로그아웃되어 있고, 게시판/급식 등 로그인이 필요한 페이지에 있다면 로그인 페이지로 안내
        const protectedPages = ['/board.html', '/meal.html'];
        if (protectedPages.some(page => window.location.pathname.includes(page))) {
            // 이 부분은 main.js에서 로그인 버튼을 업데이트하므로 auth.js에서는 직접적인 리디렉션을 하지 않을 수 있습니다.
            // main.js의 onAuthStateChanged가 이 역할을 대신합니다.
        }
    }
});

// 이메일/비밀번호 로그인 처리
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    try {
        await signInWithEmailAndPassword(auth, email, password);
        // 성공 시 onAuthStateChanged가 감지하여 페이지를 이동시킴
    } catch (error) {
        console.error("Login Error:", error);
        alert(getAuthErrorMessage(error.code));
    }
}

// 이메일/비밀번호 회원가입 처리
async function handleRegister(e) {
    e.preventDefault();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;

    if (password !== confirmPassword) {
        return alert('비밀번호가 일치하지 않습니다.');
    }
    if (password.length < 6) {
        return alert('비밀번호는 6자리 이상이어야 합니다.');
    }

    try {
        await createUserWithEmailAndPassword(auth, email, password);
        alert('회원가입에 성공했습니다! 자동으로 로그인됩니다.');
        // 성공 시 onAuthStateChanged가 감지하여 페이지를 이동시킴
    } catch (error) {
        console.error("Register Error:", error);
        alert(getAuthErrorMessage(error.code));
    }
}

// 구글 로그인 처리
async function handleGoogleLogin() {
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
        // 성공 시 onAuthStateChanged가 감지하여 페이지를 이동시킴
    } catch (error) {
        console.error("Google Login Error:", error);
        alert(getAuthErrorMessage(error.code));
    }
}

// Firebase Auth 에러 코드에 따른 한글 메시지 반환
function getAuthErrorMessage(errorCode) {
    switch (errorCode) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
            return '이메일 또는 비밀번호가 잘못되었습니다.';
        case 'auth/email-already-in-use':
            return '이미 사용 중인 이메일입니다.';
        case 'auth/weak-password':
            return '비밀번호는 6자리 이상이어야 합니다.';
        case 'auth/network-request-failed':
            return '네트워크 연결에 실패했습니다. 인터넷 연결을 확인해주세요.';
        case 'auth/popup-closed-by-user':
            return '로그인 팝업이 닫혔습니다. 다시 시도해주세요.';
        default:
            return '로그인 중 알 수 없는 오류가 발생했습니다.';
    }
}