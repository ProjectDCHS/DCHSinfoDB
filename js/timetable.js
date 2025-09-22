// 페이지의 모든 HTML 요소가 로드된 후 스크립트 실행
document.addEventListener('DOMContentLoaded', () => {
    const timetableBody = document.querySelector('.timetable-table tbody');

    // 교시 정보
    const periods = [
        { time: '1교시 (09:00-09:50)', subjects: ['국어', '수학', '영어', '과학', '사회'] },
        { time: '2교시 (10:00-10:50)', subjects: ['수학', '국어', '과학', '영어', '체육'] },
        { time: '3교시 (11:00-11:50)', subjects: ['영어', '사회', '수학', '국어', '음악'] },
        { time: '4교시 (12:00-12:50)', subjects: ['과학', '체육', '사회', '수학', '미술'] },
        { time: '점심시간', subjects: [], isBreak: true },
        { time: '5교시 (13:50-14:40)', subjects: ['사회', '과학', '국어', '체육', '영어'] },
        { time: '6교시 (14:50-15:40)', subjects: ['체육', '영어', '음악', '사회', '국어'] },
        { time: '7교시 (15:50-16:40)', subjects: ['HR', '동아리', '자습', '진로', '청소'] }
    ];

    // 샘플 시간표 테이블 생성
    if (timetableBody) {
        periods.forEach(period => {
            const row = document.createElement('tr');
            if (period.isBreak) {
                row.innerHTML = `<td colspan="6" class="break-time">🍽️ ${period.time}</td>`;
            } else {
                let cells = `<td class="period-time">${period.time.replace(' (', '<br><small>(').replace(')', ')</small>')}</td>`;
                period.subjects.forEach(subject => {
                    cells += `<td><span class="subject">${subject}</span></td>`;
                });
                row.innerHTML = cells;
            }
            timetableBody.appendChild(row);
        });
    }

    // 현재 시간과 비교하여 현재 교시 하이라이트
    function highlightCurrentPeriod() {
        const now = new Date();
        // 주말(토:6, 일:0)에는 실행 안 함
        if (now.getDay() === 0 || now.getDay() === 6) return; 

        const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
        const periodTimes = [
            { start: 9*60, end: 9*60+50 }, // 1교시
            { start: 10*60, end: 10*60+50 }, // 2교시
            { start: 11*60, end: 11*60+50 }, // 3교시
            { start: 12*60, end: 12*60+50 }, // 4교시
            null, // 점심시간
            { start: 13*60+50, end: 14*60+40 }, // 5교시
            { start: 14*60+50, end: 15*60+40 }, // 6교시
            { start: 15*60+50, end: 16*60+40 }  // 7교시
        ];

        const rows = document.querySelectorAll('.timetable-table tbody tr');
        rows.forEach((row, index) => {
            row.classList.remove('current-period');
            const period = periodTimes[index];
            if (period && currentTimeInMinutes >= period.start && currentTimeInMinutes <= period.end) {
                row.classList.add('current-period');
            }
        });
    }

    // 최초 로드 시 실행 및 1분마다 반복 실행
    highlightCurrentPeriod();
    setInterval(highlightCurrentPeriod, 60000);
});