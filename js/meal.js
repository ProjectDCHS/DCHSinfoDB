// 나이스 API 설정
const NEIS_CONFIG = {
    baseUrl: 'https://open.neis.go.kr/hub',
    // ⚠️ 보안 경고: 이 API 키를 절대로 외부에 공개하거나 Git에 올리면 안 됩니다.
    // 본인의 나이스 API 키로 교체해주세요.
    apiKey: 'YOUR_NEIS_API_KEY_HERE', 
    schoolCode: 'J100005775', // 안산동산고등학교 표준학교코드
    officeCode: 'J10', // 경기도교육청 교육청코드
};

// 전역 변수
let currentDate = new Date();

// DOM이 완전히 로드된 후 스크립트 실행
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('/meal.html')) {
        updateDateDisplay();
        loadMealData();
        setupEventListeners();
    }
});

// 이벤트 리스너 설정
function setupEventListeners() {
    document.getElementById('prevBtn')?.addEventListener('click', () => changeDateBy(-1));
    document.getElementById('nextBtn')?.addEventListener('click', () => changeDateBy(1));
    document.getElementById('todayBtn')?.addEventListener('click', goToToday);
    document.getElementById('dateInput')?.addEventListener('change', (e) => {
        currentDate = new Date(e.target.value);
        updateDateDisplay();
        loadMealData();
    });
}

// 날짜 변경 함수
function changeDateBy(days) {
    currentDate.setDate(currentDate.getDate() + days);
    updateDateDisplay();
    loadMealData();
}

function goToToday() {
    currentDate = new Date();
    updateDateDisplay();
    loadMealData();
}

// 날짜 표시 업데이트
function updateDateDisplay() {
    const isToday = new Date().toDateString() === currentDate.toDateString();
    const dateStr = currentDate.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    
    const currentDateEl = document.getElementById('currentDate');
    const todayBadgeEl = document.getElementById('todayBadge');
    const dateInput = document.getElementById('dateInput');

    if(currentDateEl) currentDateEl.textContent = isToday ? '오늘의 급식' : dateStr;
    if(todayBadgeEl) todayBadgeEl.style.display = isToday ? 'inline-block' : 'none';
    if(dateInput) dateInput.value = currentDate.toISOString().split('T')[0];
}

// 급식 데이터 로드
async function loadMealData() {
    showLoadingState(true);
    
    if (NEIS_CONFIG.apiKey === 'YOUR_NEIS_API_KEY_HERE') {
        displayError('나이스 API 키가 설정되지 않았습니다. js/meal.js 파일을 확인해주세요.');
        return;
    }
    
    try {
        const dateStr = formatDateForAPI(currentDate);
        const url = `${NEIS_CONFIG.baseUrl}/mealServiceDietInfo?KEY=${NEIS_CONFIG.apiKey}&Type=json&ATPT_OFCDC_SC_CODE=${NEIS_CONFIG.officeCode}&SD_SCHUL_CODE=${NEIS_CONFIG.schoolCode}&MLSV_YMD=${dateStr}`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        
        if (data.RESULT && data.RESULT.CODE === "INFO-200") { // 데이터가 없는 경우
            displayMealData(null);
        } else if (data.mealServiceDietInfo && data.mealServiceDietInfo[1] && data.mealServiceDietInfo[1].row) {
            const parsedData = parseMealData(data.mealServiceDietInfo[1].row);
            displayMealData(parsedData);
        } else {
            throw new Error('API 응답 형식이 올바르지 않습니다.');
        }
    } catch (error) {
        console.error('급식 데이터 로드 오류:', error);
        displayError('급식 정보를 불러오는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
        showLoadingState(false);
    }
}

// API 데이터 파싱
function parseMealData(rows) {
    const meals = {};
    rows.forEach(row => {
        const mealType = row.MMEAL_SC_CODE; // 1: 조식, 2: 중식, 3: 석식
        const menu = row.DDISH_NM.replace(/\([^)]*\)/g, '').split('<br/>').map(item => item.trim());
        
        meals[mealType] = {
            menu,
            calories: row.CAL_INFO || '정보 없음',
        };
    });
    return meals;
}

// 급식 데이터 화면에 표시
function displayMealData(meals) {
    const mealTypes = [
        { code: '1', name: '조식', elementId: 'breakfastLoading' },
        { code: '2', name: '중식', elementId: 'lunchLoading' },
        { code: '3', name: '석식', elementId: 'dinnerLoading' }
    ];

    mealTypes.forEach(type => {
        const container = document.getElementById(type.elementId)?.parentElement;
        if (!container) return;

        const meal = meals ? meals[type.code] : null;
        if (meal) {
            container.innerHTML = `
                <ul class="meal-menu">
                    ${meal.menu.map(item => `<li>${item}</li>`).join('')}
                </ul>
                <div class="meal-calories">📊 ${meal.calories}</div>
            `;
        } else {
            container.innerHTML = `<div class="no-meal"><p>${type.name} 정보가 없습니다.</p></div>`;
        }
    });
}

// 로딩 상태 표시
function showLoadingState(isLoading) {
    const mealContent = document.getElementById('mealContent');
    if (!mealContent) return;
    
    if (isLoading) {
        mealContent.innerHTML = `
            <div class="loading-meal" style="grid-column: 1 / -1;">
                <i class="fas fa-spinner fa-spin"></i>
                <span>급식 정보를 불러오는 중...</span>
            </div>`;
    }
}

// 에러 메시지 표시
function displayError(message) {
    const mealContent = document.getElementById('mealContent');
    if (mealContent) {
        mealContent.innerHTML = `
            <div class="error-message">
                <h3>오류</h3>
                <p>${message}</p>
                <button class="retry-btn" onclick="location.reload()">새로고침</button>
            </div>`;
    }
}

// API 요청용 날짜 포맷 YYYYMMDD
function formatDateForAPI(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
}