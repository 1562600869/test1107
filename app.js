function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

function saveToStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function loadFromStorage(key, defaultValue) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
}

const appState = {
    currentSet: 'all',
    practiceQuestions: [],
    currentIndex: 0,
    wrongQuestions: loadFromStorage('wrongQuestions', []),
    correctEvents: loadFromStorage('correctEvents', []),
    stats: loadFromStorage('stats', {
        totalAnswered: 0,
        totalCorrect: 0,
        totalWrong: 0,
        categories: {
            political: { correct: 0, total: 0 },
            economic: { correct: 0, total: 0 },
            cultural: { correct: 0, total: 0 },
            military: { correct: 0, total: 0 },
            diplomatic: { correct: 0, total: 0 }
        }
    }),
    isWrongPractice: false,
    wrongPracticeQuestions: []
};

document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    initPracticeMode();
    initWrongMode();
    initStats();
    drawTimeline();
});

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.dataset.tab;
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            document.getElementById(tabId).classList.add('active');
            
            if (tabId === 'timeline') {
                drawTimeline();
            } else if (tabId === 'stats') {
                updateStatsDisplay();
            } else if (tabId === 'wrong') {
                updateWrongList();
            }
        });
    });
}

function initPracticeMode() {
    const startBtn = document.getElementById('startBtn');
    const submitBtn = document.getElementById('submitBtn');
    const nextBtn = document.getElementById('nextBtn');
    const finishBtn = document.getElementById('finishBtn');
    const yearInput = document.getElementById('yearInput');

    startBtn.addEventListener('click', startPractice);
    submitBtn.addEventListener('click', submitAnswer);
    nextBtn.addEventListener('click', nextQuestion);
    finishBtn.addEventListener('click', finishPractice);

    yearInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            submitAnswer();
        }
    });
}

function startPractice() {
    const questionSet = document.getElementById('questionSet').value;
    appState.currentSet = questionSet;
    appState.isWrongPractice = false;

    let allEvents = [];
    if (questionSet === 'china' || questionSet === 'all') {
        allEvents = allEvents.concat(historicalEvents.china.map(e => ({...e, type: 'china'})));
    }
    if (questionSet === 'world' || questionSet === 'all') {
        allEvents = allEvents.concat(historicalEvents.world.map(e => ({...e, type: 'world'})));
    }

    appState.practiceQuestions = shuffleArray(allEvents).slice(0, Math.min(10, allEvents.length));
    appState.currentIndex = 0;

    document.getElementById('startBtn').parentElement.classList.add('hidden');
    document.getElementById('practiceArea').classList.remove('hidden');

    showQuestion();
}

function showQuestion() {
    const question = appState.practiceQuestions[appState.currentIndex];
    
    document.getElementById('eventDynasty').textContent = question.dynasty;
    document.getElementById('eventCategory').textContent = categoryNames[question.category];
    document.getElementById('eventName').textContent = question.name;
    document.getElementById('yearInput').value = '';
    document.getElementById('yearInput').focus();
    document.getElementById('resultArea').classList.add('hidden');
    document.getElementById('submitBtn').classList.remove('hidden');
    document.getElementById('nextBtn').classList.add('hidden');
    document.getElementById('finishBtn').classList.add('hidden');

    const progress = ((appState.currentIndex + 1) / appState.practiceQuestions.length) * 100;
    document.getElementById('progressText').textContent = `第 ${appState.currentIndex + 1} / ${appState.practiceQuestions.length} 题`;
    document.getElementById('progressFill').style.width = progress + '%';
}

function submitAnswer() {
    const yearInput = document.getElementById('yearInput');
    const userAnswer = parseInt(yearInput.value);
    const question = appState.practiceQuestions[appState.currentIndex];

    if (isNaN(userAnswer)) {
        alert('请输入有效的年份！');
        return;
    }

    const isCorrect = Math.abs(userAnswer - question.year) <= 5;
    const resultArea = document.getElementById('resultArea');
    const resultText = document.getElementById('resultText');
    const correctYearText = document.getElementById('correctYear');

    resultArea.classList.remove('hidden', 'correct', 'wrong');
    resultArea.classList.add(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
        resultText.textContent = '回答正确！';
        if (!appState.correctEvents.some(e => e.name === question.name)) {
            appState.correctEvents.push(question);
            saveToStorage('correctEvents', appState.correctEvents);
        }
        removeFromWrongList(question);
    } else {
        resultText.textContent = '回答错误！';
        addToWrongList(question);
    }

    const yearStr = question.year < 0 ? `公元前${Math.abs(question.year)}年` : `${question.year}年`;
    correctYearText.textContent = `正确答案：${yearStr}`;

    updateStats(question.category, isCorrect);

    document.getElementById('submitBtn').classList.add('hidden');
    
    if (appState.currentIndex < appState.practiceQuestions.length - 1) {
        document.getElementById('nextBtn').classList.remove('hidden');
    } else {
        document.getElementById('finishBtn').classList.remove('hidden');
    }
}

function nextQuestion() {
    appState.currentIndex++;
    showQuestion();
}

function finishPractice() {
    document.getElementById('practiceArea').classList.add('hidden');
    document.getElementById('startBtn').parentElement.classList.remove('hidden');
    alert(`练习完成！\n答对：${appState.stats.totalCorrect} 题\n答错：${appState.stats.totalWrong} 题`);
}

function addToWrongList(question) {
    if (!appState.wrongQuestions.some(q => q.name === question.name)) {
        appState.wrongQuestions.push(question);
        saveToStorage('wrongQuestions', appState.wrongQuestions);
    }
}

function removeFromWrongList(question) {
    appState.wrongQuestions = appState.wrongQuestions.filter(q => q.name !== question.name);
    saveToStorage('wrongQuestions', appState.wrongQuestions);
}

function updateStats(category, isCorrect) {
    appState.stats.totalAnswered++;
    if (isCorrect) {
        appState.stats.totalCorrect++;
    } else {
        appState.stats.totalWrong++;
    }
    
    appState.stats.categories[category].total++;
    if (isCorrect) {
        appState.stats.categories[category].correct++;
    }
    
    saveToStorage('stats', appState.stats);
}

function initWrongMode() {
    const startWrongBtn = document.getElementById('startWrongBtn');
    const clearWrongBtn = document.getElementById('clearWrongBtn');
    const wrongSubmitBtn = document.getElementById('wrongSubmitBtn');
    const wrongNextBtn = document.getElementById('wrongNextBtn');
    const wrongFinishBtn = document.getElementById('wrongFinishBtn');
    const wrongYearInput = document.getElementById('wrongYearInput');

    startWrongBtn.addEventListener('click', startWrongPractice);
    clearWrongBtn.addEventListener('click', clearWrongList);
    wrongSubmitBtn.addEventListener('click', submitWrongAnswer);
    wrongNextBtn.addEventListener('click', nextWrongQuestion);
    wrongFinishBtn.addEventListener('click', finishWrongPractice);

    wrongYearInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            submitWrongAnswer();
        }
    });

    updateWrongList();
}

function updateWrongList() {
    const wrongList = document.getElementById('wrongList');
    const wrongCount = document.getElementById('wrongCount');
    
    wrongCount.textContent = `错题数量：${appState.wrongQuestions.length}`;
    
    if (appState.wrongQuestions.length === 0) {
        wrongList.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">暂无错题，继续加油！</p>';
        document.getElementById('startWrongBtn').disabled = true;
    } else {
        document.getElementById('startWrongBtn').disabled = false;
        wrongList.innerHTML = appState.wrongQuestions.map(q => `
            <div class="wrong-item">
                <h4>${q.name}</h4>
                <p>朝代/时期：${q.dynasty}</p>
                <p>分类：${categoryNames[q.category]}</p>
                <p>年份：${q.year < 0 ? '公元前' + Math.abs(q.year) : q.year}年</p>
            </div>
        `).join('');
    }
}

function clearWrongList() {
    if (confirm('确定要清空错题库吗？')) {
        appState.wrongQuestions = [];
        saveToStorage('wrongQuestions', appState.wrongQuestions);
        updateWrongList();
    }
}

function startWrongPractice() {
    if (appState.wrongQuestions.length === 0) {
        alert('没有错题可以练习！');
        return;
    }

    appState.isWrongPractice = true;
    appState.wrongPracticeQuestions = shuffleArray([...appState.wrongQuestions]);
    appState.currentIndex = 0;

    document.getElementById('wrongList').classList.add('hidden');
    document.getElementById('wrongControls').classList.add('hidden');
    document.getElementById('wrongPracticeArea').classList.remove('hidden');

    showWrongQuestion();
}

function showWrongQuestion() {
    const question = appState.wrongPracticeQuestions[appState.currentIndex];
    
    document.getElementById('wrongEventDynasty').textContent = question.dynasty;
    document.getElementById('wrongEventCategory').textContent = categoryNames[question.category];
    document.getElementById('wrongEventName').textContent = question.name;
    document.getElementById('wrongYearInput').value = '';
    document.getElementById('wrongYearInput').focus();
    document.getElementById('wrongResultArea').classList.add('hidden');
    document.getElementById('wrongSubmitBtn').classList.remove('hidden');
    document.getElementById('wrongNextBtn').classList.add('hidden');
    document.getElementById('wrongFinishBtn').classList.add('hidden');

    const progress = ((appState.currentIndex + 1) / appState.wrongPracticeQuestions.length) * 100;
    document.getElementById('wrongProgressText').textContent = `第 ${appState.currentIndex + 1} / ${appState.wrongPracticeQuestions.length} 题`;
    document.getElementById('wrongProgressFill').style.width = progress + '%';
}

function submitWrongAnswer() {
    const yearInput = document.getElementById('wrongYearInput');
    const userAnswer = parseInt(yearInput.value);
    const question = appState.wrongPracticeQuestions[appState.currentIndex];

    if (isNaN(userAnswer)) {
        alert('请输入有效的年份！');
        return;
    }

    const isCorrect = Math.abs(userAnswer - question.year) <= 5;
    const resultArea = document.getElementById('wrongResultArea');
    const resultText = document.getElementById('wrongResultText');
    const correctYearText = document.getElementById('wrongCorrectYear');

    resultArea.classList.remove('hidden', 'correct', 'wrong');
    resultArea.classList.add(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
        resultText.textContent = '回答正确！已从错题库中移除';
        removeFromWrongList(question);
        if (!appState.correctEvents.some(e => e.name === question.name)) {
            appState.correctEvents.push(question);
            saveToStorage('correctEvents', appState.correctEvents);
        }
    } else {
        resultText.textContent = '回答错误！继续加油';
    }

    const yearStr = question.year < 0 ? `公元前${Math.abs(question.year)}年` : `${question.year}年`;
    correctYearText.textContent = `正确答案：${yearStr}`;

    updateStats(question.category, isCorrect);

    document.getElementById('wrongSubmitBtn').classList.add('hidden');
    
    if (appState.currentIndex < appState.wrongPracticeQuestions.length - 1) {
        document.getElementById('wrongNextBtn').classList.remove('hidden');
    } else {
        document.getElementById('wrongFinishBtn').classList.remove('hidden');
    }
}

function nextWrongQuestion() {
    appState.currentIndex++;
    showWrongQuestion();
}

function finishWrongPractice() {
    document.getElementById('wrongPracticeArea').classList.add('hidden');
    document.getElementById('wrongList').classList.remove('hidden');
    document.getElementById('wrongControls').classList.remove('hidden');
    updateWrongList();
    alert('错题练习完成！');
}

function initStats() {
    const resetBtn = document.getElementById('resetStatsBtn');
    resetBtn.addEventListener('click', resetAllData);
    updateStatsDisplay();
}

function updateStatsDisplay() {
    document.getElementById('totalAnswered').textContent = appState.stats.totalAnswered;
    document.getElementById('totalCorrect').textContent = appState.stats.totalCorrect;
    document.getElementById('totalWrong').textContent = appState.stats.totalWrong;

    const overallRate = appState.stats.totalAnswered > 0 
        ? Math.round((appState.stats.totalCorrect / appState.stats.totalAnswered) * 100) 
        : 0;
    document.getElementById('overallRate').textContent = overallRate + '%';

    ['political', 'economic', 'cultural', 'military', 'diplomatic'].forEach(cat => {
        const catStats = appState.stats.categories[cat];
        const rate = catStats.total > 0 ? Math.round((catStats.correct / catStats.total) * 100) : 0;
        document.getElementById(cat + 'Bar').style.width = rate + '%';
        document.getElementById(cat + 'Rate').textContent = rate + '%';
    });
}

function resetAllData() {
    if (confirm('确定要重置所有数据吗？这将清除所有练习记录、错题和统计数据！')) {
        appState.wrongQuestions = [];
        appState.correctEvents = [];
        appState.stats = {
            totalAnswered: 0,
            totalCorrect: 0,
            totalWrong: 0,
            categories: {
                political: { correct: 0, total: 0 },
                economic: { correct: 0, total: 0 },
                cultural: { correct: 0, total: 0 },
                military: { correct: 0, total: 0 },
                diplomatic: { correct: 0, total: 0 }
            }
        };
        
        saveToStorage('wrongQuestions', []);
        saveToStorage('correctEvents', []);
        saveToStorage('stats', appState.stats);
        
        updateStatsDisplay();
        updateWrongList();
        drawTimeline();
        
        alert('所有数据已重置！');
    }
}

function drawTimeline() {
    const canvas = document.getElementById('timelineCanvas');
    const ctx = canvas.getContext('2d');
    const filter = document.getElementById('timelineFilter').value;

    canvas.width = canvas.parentElement.offsetWidth - 40;
    canvas.height = 500;

    let events = appState.correctEvents;
    if (filter === 'china') {
        events = events.filter(e => e.type === 'china');
    } else if (filter === 'world') {
        events = events.filter(e => e.type === 'world');
    }

    events.sort((a, b) => a.year - b.year);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (events.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('暂无答对的事件，快去练习吧！', canvas.width / 2, canvas.height / 2);
        return;
    }

    const minYear = Math.min(...events.map(e => e.year)) - 20;
    const maxYear = Math.max(...events.map(e => e.year)) + 20;
    const yearRange = maxYear - minYear;

    const padding = { top: 50, right: 50, bottom: 80, left: 50 };
    const chartWidth = canvas.width - padding.left - padding.right;
    const chartHeight = canvas.height - padding.top - padding.bottom;

    const axisY = padding.top + chartHeight / 2;

    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding.left, axisY);
    ctx.lineTo(canvas.width - padding.right, axisY);
    ctx.stroke();

    const yearStep = Math.ceil(yearRange / 10 / 100) * 100;
    ctx.fillStyle = '#666';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';

    for (let year = Math.ceil(minYear / yearStep) * yearStep; year <= maxYear; year += yearStep) {
        const x = padding.left + ((year - minYear) / yearRange) * chartWidth;
        
        ctx.beginPath();
        ctx.moveTo(x, axisY - 10);
        ctx.lineTo(x, axisY + 10);
        ctx.stroke();
        
        const yearLabel = year < 0 ? `前${Math.abs(year)}` : `${year}`;
        ctx.fillText(yearLabel, x, axisY + 25);
    }

    const radius = 10;
    let lastX = -1;
    let offset = 0;

    events.forEach((event, index) => {
        const x = padding.left + ((event.year - minYear) / yearRange) * chartWidth;
        
        if (Math.abs(x - lastX) < 40) {
            offset = offset === 0 ? -60 : 0;
        } else {
            offset = 0;
        }
        lastX = x;

        const labelY = axisY - 35 + offset;
        const lineStartY = axisY - 15;
        const lineEndY = labelY + 17;

        ctx.beginPath();
        ctx.moveTo(x, lineStartY);
        ctx.lineTo(x, lineEndY);
        ctx.strokeStyle = categoryColors[event.category];
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(x, axisY, radius, 0, Math.PI * 2);
        ctx.fillStyle = categoryColors[event.category];
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = categoryColors[event.category];
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(event.name, x, labelY);
        
        const yearStr = event.year < 0 ? `前${Math.abs(event.year)}` : `${event.year}`;
        ctx.fillStyle = '#555';
        ctx.font = '10px Arial';
        ctx.fillText(yearStr, x, labelY + 14);
    });

    ctx.fillStyle = '#333';
    ctx.font = '14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`共 ${events.length} 个答对事件`, padding.left, 30);
}

document.getElementById('refreshTimeline').addEventListener('click', drawTimeline);
document.getElementById('timelineFilter').addEventListener('change', drawTimeline);