// board.js - 게시판 기능

import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import { 
    collection, 
    addDoc, 
    getDocs, 
    query, 
    orderBy, 
    limit, 
    startAfter,
    where,
    serverTimestamp,
    onSnapshot
} from "firebase/firestore";

// 전역 변수
let currentUser = null;
let posts = [];
let currentPage = 1;
const postsPerPage = 10;
let lastVisible = null;
let searchQuery = '';

// DOM 요소들
const writeBtn = document.getElementById('writeBtn');
const writeModal = document.getElementById('writeModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const writeForm = document.getElementById('writeForm');
const postsContainer = document.getElementById('postsContainer');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const pagination = document.getElementById('pagination');

// 인증 상태 감시
onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (user) {
        writeBtn.disabled = false;
        writeBtn.innerHTML = '<i class="fas fa-edit"></i> 글쓰기';
        console.log('사용자 로그인됨:', user.email);
    } else {
        writeBtn.disabled = true;
        writeBtn.innerHTML = '<i class="fas fa-lock"></i> 로그인 필요';
        console.log('사용자 로그아웃됨');
    }
    
    // 게시글 불러오기
    loadPosts();
});

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    loadPosts();
});

// 이벤트 리스너 초기화
function initializeEventListeners() {
    // 글쓰기 버튼
    writeBtn.addEventListener('click', () => {
        if (!currentUser) {
            alert('로그인이 필요합니다.');
            window.location.href = 'login.html';
            return;
        }
        openWriteModal();
    });

    // 모달 닫기
    closeModal.addEventListener('click', closeWriteModal);
    cancelBtn.addEventListener('click', closeWriteModal);
    
    // 모달 오버레이 클릭 시 닫기
    writeModal.addEventListener('click', (e) => {
        if (e.target === writeModal) {
            closeWriteModal();
        }
    });

    // 글쓰기 폼 제출
    writeForm.addEventListener('submit', handleSubmitPost);

    // 검색 기능
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });

    // 검색어 실시간 변화 감지
    searchInput.addEventListener('input', () => {
        if (searchInput.value.trim() === '') {
            searchQuery = '';
            loadPosts();
        }
    });
}

// 게시글 불러오기
async function loadPosts(isSearch = false) {
    try {
        showLoading(true);
        
        let q;
        if (searchQuery && isSearch) {
            // 검색 쿼리 (제목에서 검색)
            q = query(
                collection(db, 'posts'),
                where('title', '>=', searchQuery),
                where('title', '<=', searchQuery + '\uf8ff'),
                orderBy('title'),
                orderBy('createdAt', 'desc'),
                limit(postsPerPage)
            );
        } else {
            // 일반 쿼리
            q = query(
                collection(db, 'posts'),
                orderBy('createdAt', 'desc'),
                limit(postsPerPage)
            );
        }

        const querySnapshot = await getDocs(q);
        posts = [];
        
        querySnapshot.forEach((doc) => {
            posts.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // 마지막 문서 저장 (페이지네이션용)
        lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
        
        displayPosts();
        updatePagination();
        
    } catch (error) {
        console.error('게시글 불러오기 오류:', error);
        showError('게시글을 불러오는 중 오류가 발생했습니다.');
    } finally {
        showLoading(false);
    }
}

// 게시글 표시
function displayPosts() {
    if (posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="no-posts">
                <i class="fas fa-comments"></i>
                <h3>게시글이 없습니다</h3>
                <p>${searchQuery ? '검색 결과가 없습니다.' : '첫 번째 게시글을 작성해보세요!'}</p>
            </div>
        `;
        return;
    }

    postsContainer.innerHTML = posts.map(post => {
        const createdAt = post.createdAt?.toDate();
        const isNew = createdAt && (Date.now() - createdAt.getTime()) < 24 * 60 * 60 * 1000; // 24시간 이내
        
        return `
            <div class="post-item" data-id="${post.id}">
                <div class="post-title">
                    ${post.title}
                    ${isNew ? '<span class="new-badge">NEW</span>' : ''}
                </div>
                <div class="post-author">${post.authorEmail ? post.authorEmail.split('@')[0] : '익명'}</div>
                <div class="post-comments">
                    <i class="fas fa-comment"></i>
                    ${post.commentCount || 0}
                </div>
                <div class="post-date">${formatDate(createdAt)}</div>
            </div>
        `;
    }).join('');

    // 게시글 클릭 이벤트
    document.querySelectorAll('.post-item').forEach(item => {
        item.addEventListener('click', () => {
            const postId = item.dataset.id;
            // 추후 게시글 상세 페이지로 이동
            alert(`게시글 상세 페이지 (ID: ${postId}) - 추후 구현 예정`);
        });
    });
}

// 날짜 포맷팅
function formatDate(date) {
    if (!date) return '방금 전';
    
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '방금 전';
    if (minutes < 60) return `${minutes}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    if (days < 7) return `${days}일 전`;
    
    return date.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// 글쓰기 모달 열기
function openWriteModal() {
    writeModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    document.getElementById('postTitle').focus();
}

// 글쓰기 모달 닫기
function closeWriteModal() {
    writeModal.classList.remove('active');
    document.body.style.overflow = 'auto';
    writeForm.reset();
}

// 게시글 작성
async function handleSubmitPost(e) {
    e.preventDefault();
    
    if (!currentUser) {
        alert('로그인이 필요합니다.');
        return;
    }

    const title = document.getElementById('postTitle').value.trim();
    const content = document.getElementById('postContent').value.trim();

    if (!title || !content) {
        alert('제목과 내용을 모두 입력해주세요.');
        return;
    }

    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.textContent;
    
    try {
        submitBtn.disabled = true;
        submitBtn.textContent = '게시 중...';

        // Firestore에 게시글 추가
        const docRef = await addDoc(collection(db, 'posts'), {
            title: title,
            content: content,
            authorEmail: currentUser.email,
            authorUid: currentUser.uid,
            createdAt: serverTimestamp(),
            commentCount: 0,
            likeCount: 0,
            viewCount: 0
        });

        console.log('게시글 작성 완료:', docRef.id);
        
        // 모달 닫기
        closeWriteModal();
        
        // 성공 메시지
        showSuccessMessage('게시글이 성공적으로 작성되었습니다!');
        
        // 게시글 목록 새로고침
        loadPosts();

    } catch (error) {
        console.error('게시글 작성 오류:', error);
        alert('게시글 작성 중 오류가 발생했습니다.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// 검색 처리
function handleSearch() {
    const query = searchInput.value.trim();
    if (query === '') {
        searchQuery = '';
        loadPosts();
        return;
    }
    
    searchQuery = query;
    currentPage = 1;
    loadPosts(true);
}

// 페이지네이션 업데이트
function updatePagination() {
    // 간단한 페이지네이션 (실제로는 더 복잡한 로직 필요)
    const pageNumbers = document.getElementById('pageNumbers');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    if (posts.length > 0) {
        pagination.style.display = 'flex';
        
        // 페이지 번호 표시 (간단한 버전)
        pageNumbers.innerHTML = `
            <span class="page-btn active">${currentPage}</span>
        `;
        
        // 이전/다음 버튼 상태
        prevBtn.disabled = currentPage === 1;
        nextBtn.disabled = posts.length < postsPerPage;
        
    } else {
        pagination.style.display = 'none';
    }
}

// 로딩 표시
function showLoading(show) {
    if (show) {
        postsContainer.innerHTML = `
            <div class="loading">
                <i class="fas fa-spinner"></i>
                <span style="margin-left: 0.5rem;">게시글을 불러오는 중...</span>
            </div>
        `;
    }
}

// 에러 메시지 표시
function showError(message) {
    postsContainer.innerHTML = `
        <div class="no-posts">
            <i class="fas fa-exclamation-triangle" style="color: var(--danger-color);"></i>
            <h3>오류 발생</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="loadPosts()">다시 시도</button>
        </div>
    `;
}

// 성공 메시지 표시
function showSuccessMessage(message) {
    // 임시 성공 메시지 (실제로는 토스트 알림을 구현할 수 있음)
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--success-color);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: var(--border-radius);
        box-shadow: var(--shadow-lg);
        z-index: 3000;
        opacity: 0;
        transform: translateX(100px);
        transition: all 0.3s ease;
    `;
    successDiv.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span style="margin-left: 0.5rem;">${message}</span>
    `;
    
    document.body.appendChild(successDiv);
    
    // 애니메이션
    setTimeout(() => {
        successDiv.style.opacity = '1';
        successDiv.style.transform = 'translateX(0)';
    }, 100);
    
    // 3초 후 제거
    setTimeout(() => {
        successDiv.style.opacity = '0';
        successDiv.style.transform = 'translateX(100px)';
        setTimeout(() => {
            document.body.removeChild(successDiv);
        }, 300);
    }, 3000);
}

// 실시간 게시글 업데이트 (선택사항)
function setupRealTimeUpdates() {
    const q = query(
        collection(db, 'posts'),
        orderBy('createdAt', 'desc'),
        limit(postsPerPage)
    );
    
    onSnapshot(q, (querySnapshot) => {
        posts = [];
        querySnapshot.forEach((doc) => {
            posts.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        displayPosts();
    }, (error) => {
        console.error('실시간 업데이트 오류:', error);
    });
}

// 키보드 단축키
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter로 게시글 작성
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (writeModal.classList.contains('active')) {
            e.preventDefault();
            writeForm.dispatchEvent(new Event('submit'));
        }
    }
    
    // ESC로 모달 닫기
    if (e.key === 'Escape') {
        if (writeModal.classList.contains('active')) {
            closeWriteModal();
        }
    }
});

// 전역 함수로 노출
window.loadPosts = loadPosts;