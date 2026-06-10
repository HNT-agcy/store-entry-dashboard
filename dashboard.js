// 초기화: 문서가 로드되면 실행됩니다.
document.addEventListener('DOMContentLoaded', () => {
    initDashboard();
});

// 전체 데이터를 저장할 전역 변수 (검색 기능을 위해)
let storesData = [];
let currentFilteredData = []; // 현재 필터링된 데이터를 저장하는 변수

// 대시보드 초기화 함수
async function initDashboard() {
    try {
        // 1. 데이터 가져오기 (병렬 처리로 속도 향상)
        const [summary, trends, departments, channels, stores] = await Promise.all([
            fetchData('./data/summary.json'),
            fetchData('./data/trends.json'),
            fetchData('./data/departments.json'),
            fetchData('./data/channels.json'),
            fetchData('./data/stores.json')
        ]);

        // 2. 상단 KPI 업데이트 (stores.json 기준으로 자동 계산)
        updateKPI(summary, stores);

        // 3. 차트 렌더링
        renderTrendChart(trends);
        
        // 부서별 데이터를 stores.json 기준으로 자동 계산
        const calculatedDepts = calculateDepartments(stores);
        renderDeptChart(calculatedDepts);
        
        renderChannelChart(channels);

        // 4. 테이블 초기 렌더링 및 검색 이벤트 바인딩
        storesData = stores; // 가져온 점포 데이터를 전역에 저장
        currentFilteredData = stores; // 초기 필터 데이터 설정
        initFilters(storesData); // 동적 필터 옵션 생성
        renderTable(storesData);
        bindFilterEvents(); // 검색 및 필터 이벤트 바인딩
        bindDownloadEvent(); // CSV 다운로드 이벤트 바인딩

    } catch (error) {
        console.error('대시보드 데이터를 불러오는 중 오류가 발생했습니다:', error);
        alert('데이터를 불러오는데 실패했습니다.');
    }
}

// JSON 데이터를 fetch API로 가져오는 유틸리티 함수
async function fetchData(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
}

// KPI 카드를 업데이트하는 함수 (stores.json 기반 자동 계산)
function updateKPI(summary, stores) {
    // 1. 신규 입점 가능 = stores 전체 개수
    const newPossible = stores.length;
    // 2. 신규 입점 완료 = entryYn이 "O"인 개수
    const newCompleted = stores.filter(store => store.entryYn === 'O').length;
    // 3. 신규 잔여 = 가능 - 완료
    const newRemaining = newPossible - newCompleted;
    // 4. 신규 입점률 = 완료 / 가능 * 100
    const newEntryRate = newPossible > 0 ? (newCompleted / newPossible * 100).toFixed(1) : 0;
    
    const totalStores = summary.totalStores || summary.totalEntries || 0;

    // 숫자를 천 단위 콤마 형식으로 변환하는 함수
    const formatNumber = (num) => typeof num === 'number' ? num.toLocaleString('ko-KR') : num;

    document.getElementById('base-date-display').textContent = `기준일: ${summary.baseDate}`;
    document.getElementById('kpi-possible').textContent = formatNumber(newPossible);
    document.getElementById('kpi-completed').textContent = formatNumber(newCompleted);
    document.getElementById('kpi-remaining').textContent = formatNumber(newRemaining);
    document.getElementById('kpi-rate').textContent = `${newEntryRate}%`;
    document.getElementById('kpi-total').textContent = formatNumber(totalStores);
}

// 부서별 데이터를 stores.json 기준으로 자동 계산하는 함수
function calculateDepartments(stores) {
    const deptMap = {};

    stores.forEach(store => {
        const dept = store.department;
        if (!dept) return;

        if (!deptMap[dept]) {
            deptMap[dept] = { possible: 0, completed: 0 };
        }

        deptMap[dept].possible += 1;
        if (store.entryYn === 'O') {
            deptMap[dept].completed += 1;
        }
    });

    const calculatedDepts = Object.keys(deptMap).map(dept => {
        const possible = deptMap[dept].possible;
        const completed = deptMap[dept].completed;
        const remaining = possible - completed;
        const entryRate = possible > 0 ? parseFloat((completed / possible * 100).toFixed(1)) : 0;

        return {
            department: dept,
            possible: possible,
            completed: completed,
            remaining: remaining,
            entryRate: entryRate
        };
    });

    // 부서명으로 정렬
    calculatedDepts.sort((a, b) => a.department.localeCompare(b.department));

    return calculatedDepts;
}

// 1. 전체 입점 추이 라인 차트
function renderTrendChart(trends) {
    const ctx = document.getElementById('trendChart').getContext('2d');
    
    // x축(날짜)과 y축(수치) 데이터 분리
    const labels = trends.map(item => item.label || item.month);
    const data = trends.map(item => item.totalStores || item.total);

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: '전체 입점 수',
                data: data,
                borderColor: '#4a90e2',
                backgroundColor: 'rgba(74, 144, 226, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#4a90e2',
                fill: true,
                tension: 0.3 // 부드러운 곡선
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: false }
            }
        }
    });
}

// 2. 부서별 신규 입점률 막대 차트
function renderDeptChart(departments) {
    const ctx = document.getElementById('deptChart').getContext('2d');
    
    const labels = departments.map(item => item.department);
    const data = departments.map(item => item.entryRate !== undefined ? item.entryRate : item.rate);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '입점률 (%)',
                data: data,
                backgroundColor: '#50e3c2',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true, max: 100 }
            }
        }
    });
}

// 3. 채널별 하나투어/타사 입점 비교 묶은 막대(Grouped Bar) 차트
function renderChannelChart(channels) {
    const ctx = document.getElementById('channelChart').getContext('2d');
    
    const labels = channels.map(item => item.channel);
    const hanatourData = channels.map(item => item.hanatour);
    const othersData = channels.map(item => item.competitor !== undefined ? item.competitor : item.others);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '하나투어',
                    data: hanatourData,
                    backgroundColor: '#4a90e2',
                    borderRadius: 4
                },
                {
                    label: '타사',
                    data: othersData,
                    backgroundColor: '#e1e4e8',
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

// 필터 옵션을 동적으로 생성하는 함수
function initFilters(data) {
    const channels = new Set();
    const depts = new Set();
    const statuses = new Set();
    const entries = new Set();

    data.forEach(store => {
        if(store.channel) channels.add(store.channel);
        if(store.department) depts.add(store.department);
        if(store.storeStatus) statuses.add(store.storeStatus);
        if(store.entryYn) entries.add(store.entryYn);
    });

    const createOptions = (set, selectId) => {
        const select = document.getElementById(selectId);
        Array.from(set).sort().forEach(value => {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = value;
            select.appendChild(option);
        });
    };

    createOptions(channels, 'filterChannel');
    createOptions(depts, 'filterDept');
    createOptions(statuses, 'filterStatus');
    createOptions(entries, 'filterEntry');
}

// 테이블 및 카드 리스트 데이터를 HTML에 렌더링하는 함수
function renderTable(data) {
    const tbody = document.getElementById('storesTableBody');
    const cardList = document.getElementById('storesCardList');

    tbody.innerHTML = ''; // 기존 데이터 지우기
    cardList.innerHTML = '';

    if(data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;">검색 결과가 없습니다.</td></tr>';
        cardList.innerHTML = '<div style="text-align:center; padding: 20px; color: #777;">검색 결과가 없습니다.</div>';
        return;
    }

    // 숫자를 천 단위 콤마 형식으로 변환하는 함수
    const formatNumber = (num) => typeof num === 'number' ? num.toLocaleString('ko-KR') : num;

    data.forEach(store => {
        // 상태별 CSS 클래스 부여
        let statusClass = 'status-none';
        if(store.storeStatus === '입점 완료') statusClass = 'status-done';
        else if(store.storeStatus === '진행중') statusClass = 'status-progress';

        // 1. 데스크탑 테이블 행 추가
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${store.storeName || ''}</td>
            <td>${store.channel || ''}</td>
            <td>${store.department || ''}</td>
            <td>${store.team || ''}</td>
            <td>${formatNumber(store.deposit)}</td>
            <td>${formatNumber(store.rent)}</td>
            <td>${formatNumber(store.maintenanceFee)}</td>
            <td><span class="status-label ${statusClass}">${store.storeStatus || ''}</span></td>
            <td>${store.entryYn || ''}</td>
        `;
        tbody.appendChild(tr);

        // 2. 모바일 카드 리스트 아이템 추가
        const card = document.createElement('div');
        card.className = 'store-card';
        card.innerHTML = `
            <div class="store-card-header">
                <span class="store-card-title">${store.storeName || ''}</span>
                <span class="status-label ${statusClass}">${store.storeStatus || ''}</span>
            </div>
            <div class="store-card-body">
                <div class="store-card-item">
                    <span class="store-card-label">채널명</span>
                    <span class="store-card-value">${store.channel || ''}</span>
                </div>
                <div class="store-card-item">
                    <span class="store-card-label">부서 / 팀</span>
                    <span class="store-card-value">${store.department || ''} ${store.team ? '/ ' + store.team : ''}</span>
                </div>
                <div class="store-card-item full-width">
                    <span class="store-card-label">금액 (보증금 / 임대료 / 관리비)</span>
                    <span class="store-card-value">${formatNumber(store.deposit)} / ${formatNumber(store.rent)} / ${formatNumber(store.maintenanceFee)}</span>
                </div>
                <div class="store-card-item">
                    <span class="store-card-label">입점 여부</span>
                    <span class="store-card-value">${store.entryYn || ''}</span>
                </div>
            </div>
        `;
        cardList.appendChild(card);
    });
}

// 검색 및 필터 이벤트 바인딩
function bindFilterEvents() {
    const searchInput = document.getElementById('searchInput');
    const filterChannel = document.getElementById('filterChannel');
    const filterDept = document.getElementById('filterDept');
    const filterStatus = document.getElementById('filterStatus');
    const filterEntry = document.getElementById('filterEntry');

    const applyFilters = () => {
        const keyword = searchInput.value.toLowerCase();
        const channelVal = filterChannel.value;
        const deptVal = filterDept.value;
        const statusVal = filterStatus.value;
        const entryVal = filterEntry.value;

        const filteredData = storesData.filter(store => {
            // 텍스트 검색 조건
            const matchKeyword = !keyword || 
                   (store.storeName && store.storeName.toLowerCase().includes(keyword)) ||
                   (store.channel && store.channel.toLowerCase().includes(keyword)) ||
                   (store.department && store.department.toLowerCase().includes(keyword)) ||
                   (store.team && store.team.toLowerCase().includes(keyword));

            // 셀렉트 필터 조건
            const matchChannel = channelVal === 'all' || store.channel === channelVal;
            const matchDept = deptVal === 'all' || store.department === deptVal;
            const matchStatus = statusVal === 'all' || store.storeStatus === statusVal;
            const matchEntry = entryVal === 'all' || store.entryYn === entryVal;

            return matchKeyword && matchChannel && matchDept && matchStatus && matchEntry;
        });

        currentFilteredData = filteredData; // 필터링된 데이터 전역 변수 업데이트
        renderTable(filteredData);
    };

    // 모든 입력 요소에 이벤트 리스너 추가
    searchInput.addEventListener('input', applyFilters);
    filterChannel.addEventListener('change', applyFilters);
    filterDept.addEventListener('change', applyFilters);
    filterStatus.addEventListener('change', applyFilters);
    filterEntry.addEventListener('change', applyFilters);
}

// CSV 다운로드 이벤트 바인딩
function bindDownloadEvent() {
    const downloadBtn = document.getElementById('downloadCsvBtn');
    
    downloadBtn.addEventListener('click', () => {
        if (currentFilteredData.length === 0) {
            alert('다운로드할 데이터가 없습니다.');
            return;
        }

        // CSV 헤더
        const headers = ['점포명', '채널명', '담당부서', '담당팀', '보증금', '임대료', '관리비', '점포 상황', '입점 여부'];
        
        // 데이터 행 생성
        const rows = currentFilteredData.map(store => {
            return [
                `"${store.storeName || ''}"`,
                `"${store.channel || ''}"`,
                `"${store.department || ''}"`,
                `"${store.team || ''}"`,
                store.deposit || 0,
                store.rent || 0,
                store.maintenanceFee || 0,
                `"${store.storeStatus || ''}"`,
                `"${store.entryYn || ''}"`
            ].join(',');
        });

        // 헤더와 데이터 결합
        const csvContent = [headers.join(','), ...rows].join('\n');
        
        // UTF-8 BOM 추가 (엑셀 한글 깨짐 방지)
        const BOM = '\uFEFF';
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
        
        // 다운로드 링크 생성 및 클릭 유도
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'store-entry-list.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });
}
