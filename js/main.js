// main.js - 메인 페이지 기본 기능
import { auth } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "firebase/auth";

// DOM 요소
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const noticeCard = document.getElementById('noticeCard');
const navbar = document.querySelector('.navbar');
const loginBtn = document.querySelector('.login-btn');

// 사용자 인증 상태 처리
onAuthStateChanged(auth, (user) => {
    if (user) {
        // 사용자가 로그인한 경우
        console.log('User is logged in:', user);
        if (loginBtn) {
            loginBtn.textContent = '로그아웃';
            loginBtn.href = '#';
            loginBtn.addEventListener('click', (e) => {
                e.preventDefault();
                signOut(auth).then(() => {
                    console.log('User signed out');
                    window.location.reload(); // 로그아웃 후 페이지 새로고침
                }).catch((error) => {
                    console.error('Sign out error', error);
                });
            });
        }
    } else {
        // 사용자가 로그아웃한 경우
        console.log('User is logged out');
        if (loginBtn) {
            loginBtn.textContent = '로그인';
            loginBtn.href = 'login.html';
        }
    }
});

// 이벤트 리스너 설정
function setupEventListeners() {
    // 햄버거 메뉴 토글
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', toggleMobileMenu);
    }

    // 모바일 메뉴 링크 클릭 시 메뉴 닫기
    document.querySelectorAll('.nav-link').forEach(link => {
        // 로그아웃 버튼은 이 로직에서 제외
        if (!link.classList.contains('login-btn')) {
            link.addEventListener('click', closeMobileMenu);
        }
    });

    // 공지사항 카드 클릭 이벤트
    if (noticeCard) {
        noticeCard.addEventListener('click', (e) => {
            e.preventDefault(); // 기본 동작 방지
            window.location.href = 'board.html'; // 게시판으로 이동
        });
    }

    // 스크롤 시 네비게이션 바 그림자 효과
    window.addEventListener('scroll', handleNavbarShadow);
}

// 모바일 메뉴 토글
function toggleMobileMenu() {
    navMenu.classList.toggle('active');
    hamburger.classList.toggle('active');
}

// 모바일 메뉴 닫기
function closeMobileMenu() {
    if (navMenu.classList.contains('active')) {
        navMenu.classList.remove('active');
        hamburger.classList.remove('active');
    }
}

// 네비게이션 바 그림자 처리
function handleNavbarShadow() {
    if (window.scrollY > 10) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
}

// 페이지 초기화
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    handleNavbarShadow(); // 초기 로드 시에도 실행
});