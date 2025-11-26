// 练习功能
const initPracticeFunctionality = () => {
    // 变量初始化
    let questions = [];
    let currentReviewQuestions = []; // 用于错题复习的临时数组
    let currentQuestionIndex = 0;
    let userAnswers = {};
    let timerInterval = null;
    let elapsedSeconds = 0;
    let isPracticeStarted = false;
    let isReviewMode = false; // 标识是否处于复习模式

    // DOM元素
    const questionContainer = document.getElementById('question-container');
    const timerElement = document.getElementById('timer');
    const currentQuestionElement = document.getElementById('current-question');
    const totalQuestionsElement = document.getElementById('total-questions');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const submitBtn = document.getElementById('submit-btn');
    const wrongQuestionsList = document.getElementById('wrong-questions-list');
    const wrongQuestionsLink = document.getElementById('wrong-questions-link');
    const wrongQuestionsSection = document.getElementById('wrong-questions-section');
    const explanationSection = document.getElementById('explanation-section');
    const practiceTitle = document.getElementById('practice-title');

    // 初始化练习功能
    const initPractice = () => {
        // 从本地存储加载数据
        loadStoredData();
        loadTimerState(); // 加载计时器状态
        
        // 绑定导航到错题本的事件
        if (wrongQuestionsLink) {
            wrongQuestionsLink.addEventListener('click', (e) => {
                e.preventDefault();
                pauseTimer(); // 切换前暂停计时器
                renderWrongQuestions();
            });
        }

        // 为所有导航链接添加事件，切换页面时暂停计时器
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', () => {
                // 只有当点击的不是练习页面链接时才暂停计时器
                if (!link.id || link.id !== 'practice-link') {
                    pauseTimer();
                }
            });
        });

        // 当切换到练习部分时初始化
        const practiceSection = document.getElementById('practice-section');
        const observer = new MutationObserver(mutations => {
            mutations.forEach(mutation => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (practiceSection.classList.contains('active')) {
                        resumeTimer(); // 切换到练习页面时恢复计时器
                        if (!isPracticeStarted && questions.length > 0) {
                            startPractice();
                        }
                    } else {
                        pauseTimer(); // 离开练习页面时暂停计时器
                    }
                }
            });
        });
        
        observer.observe(practiceSection, { attributes: true });

        // 监听页面可见性变化，在页面不可见时暂停计时器，可见时恢复
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                pauseTimer();
            } else if (practiceSection.classList.contains('active')) {
                resumeTimer();
            }
        });

        // 绑定按钮事件
        prevBtn.addEventListener('click', goToPreviousQuestion);
        nextBtn.addEventListener('click', goToNextQuestion);
        submitBtn.addEventListener('click', submitAnswer);
    };

    // 加载存储的数据
    const loadStoredData = () => {
        questions = StorageManager.getQuestions() || [];
        currentQuestionIndex = StorageManager.getProgress() || 0;
        userAnswers = StorageManager.getUserAnswers() || {};
        
        if (questions.length > 0) {
            totalQuestionsElement.textContent = questions.length;
        }
    };

    // 开始练习
    const startPractice = () => {
        isPracticeStarted = true;
        
        if (questions.length === 0) {
            questionContainer.innerHTML = `
                <div class="empty-state">
                    <h3>暂无题库</h3>
                    <p>请先导入题库后再开始练习</p>
                    <button id="go-import-btn" class="btn-primary">去导入</button>
                </div>
            `;
            
            document.getElementById('go-import-btn').addEventListener('click', () => {
                document.getElementById('import-section').classList.add('active');
                document.getElementById('practice-section').classList.remove('active');
            });
            
            return;
        }
        
        // 开始计时
        startTimer();
        
        // 渲染当前题目
        renderCurrentQuestion();
    };

    // 开始计时器
    const startTimer = () => {
        // 清除现有计时器
        if (timerInterval) {
            clearInterval(timerInterval);
        }
        
        timerInterval = setInterval(() => {
            elapsedSeconds++;
            updateTimerDisplay();
            // 定期保存计时状态
            if (elapsedSeconds % 5 === 0) {
                saveTimerState();
            }
            
            // 当超过10分钟时改变颜色提醒
            if (elapsedSeconds > 600) {
                timerElement.classList.add('warning');
            }
        }, 1000);
    };

    // 暂停计时器
    const pauseTimer = () => {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
            saveTimerState(); // 暂停时保存状态
        }
    };

    // 恢复计时器
    const resumeTimer = () => {
        if (!timerInterval) {
            startTimer();
        }
    };

    // 保存计时器状态
    const saveTimerState = () => {
        localStorage.setItem('elapsedSeconds', elapsedSeconds.toString());
    };

    // 加载计时器状态
    const loadTimerState = () => {
        const savedSeconds = localStorage.getItem('elapsedSeconds');
        if (savedSeconds) {
            elapsedSeconds = parseInt(savedSeconds, 10);
            updateTimerDisplay();
            
            // 如果超过10分钟，添加警告样式
            if (elapsedSeconds > 600) {
                timerElement.classList.add('warning');
            }
        }
    };

    // 重置计时器
    const resetTimer = () => {
        pauseTimer();
        elapsedSeconds = 0;
        updateTimerDisplay();
        timerElement.classList.remove('warning');
        localStorage.removeItem('elapsedSeconds');
    };

    // 更新计时器显示
    const updateTimerDisplay = () => {
        const minutes = Math.floor(elapsedSeconds / 60).toString().padStart(2, '0');
        const seconds = (elapsedSeconds % 60).toString().padStart(2, '0');
        timerElement.textContent = `${minutes}:${seconds}`;
        
        // 添加动画效果
        timerElement.classList.add('timer-update');
        setTimeout(() => {
            timerElement.classList.remove('timer-update');
        }, 100);
    };

    // 渲染当前题目
    const renderCurrentQuestion = () => {
        // 确定当前使用的题目数组
        const currentQuestions = isReviewMode ? currentReviewQuestions : questions;
        
        if (currentQuestions.length === 0 || currentQuestionIndex >= currentQuestions.length) {
            return;
        }
        
        const question = currentQuestions[currentQuestionIndex];
        const userAnswer = userAnswers[question.id];
        
        // 更新进度显示
        currentQuestionElement.textContent = currentQuestionIndex + 1;
        
        // 生成题目HTML
        let optionsHtml = '';
        question.options.forEach(option => {
            const isSelected = userAnswer && userAnswer.includes(option.id);
            optionsHtml += `
                <li class="option-item ${isSelected ? 'selected' : ''}" data-option="${option.id}">
                    <span class="option-id">${option.id}.</span>
                    <span class="option-text">${option.text}</span>
                </li>
            `;
        });
        
        const questionHtml = `
            <div class="question-wrapper">
                <div class="question-title">
                    <span class="question-type">${getQuestionTypeName(question.type)} </span>
                    ${question.title}
                </div>
                <ul class="options-list">
                    ${optionsHtml}
                </ul>
                ${question.explanation && userAnswer ? 
                    `<div class="explanation">
                        <h4>解析：</h4>
                        <p>${question.explanation}</p>
                    </div>` : ''}
            </div>
        `;
        
        questionContainer.innerHTML = questionHtml;
        
        // 绑定选项点击事件
        bindOptionClickEvents(question.type);
        
        // 更新按钮状态
        updateNavigationButtons();
        
        // 初始化提交按钮状态
        submitBtn.disabled = !userAnswer || userAnswer.length === 0;
    };

    // 获取题目类型名称
    const getQuestionTypeName = (type) => {
        switch (type) {
            case 'single': return '单选题';
            case 'multiple': return '多选题';
            case 'judgment': return '判断题';
            default: return '未知题型';
        }
    };

    // 绑定选项点击事件
    const bindOptionClickEvents = (questionType) => {
        const optionItems = document.querySelectorAll('.option-item');
        
        optionItems.forEach(item => {
            item.addEventListener('click', () => {
                const optionId = item.getAttribute('data-option');
                
                if (questionType === 'single' || questionType === 'judgment') {
                    // 单选题/判断题：单选
                    optionItems.forEach(opt => opt.classList.remove('selected'));
                    item.classList.add('selected');
                    userAnswers[questions[currentQuestionIndex].id] = [optionId];
                } else if (questionType === 'multiple') {
                    // 多选题：多选
                    item.classList.toggle('selected');
                    
                    // 收集所有选中的选项
                    const selectedOptions = [];
                    document.querySelectorAll('.option-item.selected').forEach(opt => {
                        selectedOptions.push(opt.getAttribute('data-option'));
                    });
                    
                    userAnswers[questions[currentQuestionIndex].id] = selectedOptions;
                }
                
                // 保存用户答案
                StorageManager.saveUserAnswers(userAnswers);
            });
        });
    };

    // 更新导航按钮状态
    const updateNavigationButtons = () => {
        const currentQuestions = isReviewMode ? currentReviewQuestions : questions;
        prevBtn.disabled = currentQuestionIndex === 0;
        nextBtn.disabled = currentQuestionIndex === currentQuestions.length - 1;
    };

    // 上一题
    const goToPreviousQuestion = () => {
        if (currentQuestionIndex > 0) {
            currentQuestionIndex--;
            // 只有在非复习模式下保存进度
            if (!isReviewMode) {
                StorageManager.saveProgress(currentQuestionIndex);
            }
            renderCurrentQuestion();
        }
    };

    // 下一题
    const goToNextQuestion = () => {
        const currentQuestions = isReviewMode ? currentReviewQuestions : questions;
        
        if (currentQuestionIndex < currentQuestions.length - 1) {
            currentQuestionIndex++;
            // 只有在非复习模式下保存进度
            if (!isReviewMode) {
                StorageManager.saveProgress(currentQuestionIndex);
            }
            renderCurrentQuestion();
        } else {
            // 如果是最后一题，显示结果摘要
            showResultSummary();
        }
    };

    // 提交答案
    const submitAnswer = () => {
        const question = questions[currentQuestionIndex];
        const userAnswer = userAnswers[question.id] || [];
        
        if (userAnswer.length === 0) {
            showModal('提示', '请先选择答案');
            return;
        }
        
        // 检查答案是否正确
        const isCorrect = checkAnswer(userAnswer, question.answer);
        
        // 更新UI显示结果
        highlightAnswer(isCorrect, userAnswer, question.answer);
        
        // 添加答题时间记录
        const questionData = {
            ...question,
            userAnswer: userAnswer,
            isCorrect: isCorrect,
            answerTime: elapsedSeconds
        };
        
        // 如果答错了，添加到错题本
        if (!isCorrect) {
            StorageManager.addWrongQuestion(questionData);
        }
        
        // 保存答题记录
        let answerRecords = JSON.parse(localStorage.getItem('answerRecords') || '{}');
        answerRecords[question.id] = questionData;
        localStorage.setItem('answerRecords', JSON.stringify(answerRecords));
        
        // 禁用提交按钮，防止重复提交
        submitBtn.disabled = true;
        
        // 如果是最后一题，显示结果摘要
        if (currentQuestionIndex === questions.length - 1) {
            setTimeout(() => {
                showResultSummary();
            }, 2000);
        } else {
            // 启用下一题按钮
            nextBtn.disabled = false;
        }
    };

    // 检查答案是否正确
    const checkAnswer = (userAnswer, correctAnswer) => {
        // 转换为字符串进行比较（处理多选情况）
        const userAnswerStr = Array.isArray(userAnswer) ? userAnswer.sort().join(',') : userAnswer;
        // 假设正确答案可能是字符串或数组
        const correctAnswerStr = Array.isArray(correctAnswer) ? correctAnswer.sort().join(',') : 
                               (typeof correctAnswer === 'string' ? correctAnswer.replace(/\s/g, '') : correctAnswer);
        
        return userAnswerStr === correctAnswerStr;
    };

    // 高亮显示答案
    const highlightAnswer = (isCorrect, userAnswer, correctAnswer) => {
        const optionItems = document.querySelectorAll('.option-item');
        // 处理正确答案格式，支持字符串或数组
        let correctAnswersArray;
        if (Array.isArray(correctAnswer)) {
            correctAnswersArray = correctAnswer;
        } else if (typeof correctAnswer === 'string') {
            // 如果是字符串，拆分为单个字符数组（处理多选题答案如"ACD"）
            correctAnswersArray = correctAnswer.split('');
        } else {
            correctAnswersArray = [correctAnswer];
        }
        
        optionItems.forEach(item => {
            const optionId = item.getAttribute('data-option');
            
            // 标记正确答案
            if (correctAnswersArray.includes(optionId)) {
                item.classList.add('correct');
            }
            
            // 标记错误答案
            if (userAnswer.includes(optionId) && !correctAnswersArray.includes(optionId)) {
                item.classList.add('incorrect');
            }
        });
        
        // 禁用所有选项，防止再次选择
        optionItems.forEach(item => {
            item.style.pointerEvents = 'none';
            item.style.cursor = 'default';
        });
        
        // 显示结果消息
        const resultMessage = isCorrect ? 
            '<div class="result correct">✅ 回答正确！</div>' : 
            '<div class="result incorrect">❌ 回答错误！</div>';
        
        // 找到question-wrapper元素并添加结果
        const questionWrapper = document.querySelector('.question-wrapper');
        if (questionWrapper) {
            questionWrapper.insertAdjacentHTML('beforeend', resultMessage);
        } else {
            questionContainer.insertAdjacentHTML('beforeend', resultMessage);
        }
    };

    // 显示结果摘要
    const showResultSummary = () => {
        // 停止计时器
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
        
        // 计算得分
        let correctCount = 0;
        questions.forEach(question => {
            const userAnswer = userAnswers[question.id] || [];
            if (userAnswer.length > 0 && checkAnswer(userAnswer, question.answer)) {
                correctCount++;
            }
        });
        
        const incorrectCount = questions.length - correctCount;
        const score = Math.round((correctCount / questions.length) * 100);
        
        // 生成结果HTML
        const resultHtml = `
            <div class="result-summary">
                <div class="result-item">
                    <h3>总题数</h3>
                    <p>${questions.length}</p>
                </div>
                <div class="result-item">
                    <h3>答对</h3>
                    <p class="correct-answer">${correctCount}</p>
                </div>
                <div class="result-item">
                    <h3>答错</h3>
                    <p class="incorrect-answer">${incorrectCount}</p>
                </div>
                <div class="result-item">
                    <h3>得分</h3>
                    <p>${score}分</p>
                </div>
            </div>
            <div class="result-actions">
                <button id="review-btn" class="btn-primary">查看错题</button>
                <button id="restart-btn" class="btn-secondary">重新练习</button>
            </div>
        `;
        
        showModal('练习完成', resultHtml);
        
        // 绑定结果按钮事件
        document.getElementById('review-btn').addEventListener('click', () => {
            document.getElementById('modal').style.display = 'none';
            document.getElementById('wrong-questions-section').classList.add('active');
            document.getElementById('practice-section').classList.remove('active');
            renderWrongQuestions();
        });
        
        document.getElementById('restart-btn').addEventListener('click', () => {
            document.getElementById('modal').style.display = 'none';
            restartPractice();
        });
    };

    // 渲染错题本
    const renderWrongQuestions = () => {
        // 隐藏其他部分，显示错题本部分
        document.querySelectorAll('section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById('wrong-questions-section').classList.add('active');
        
        // 更新导航状态
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.classList.remove('active');
        });
        if (document.getElementById('wrong-questions-link')) {
            document.getElementById('wrong-questions-link').classList.add('active');
        }
        
        // 获取错题列表
        const wrongQuestions = StorageManager.getWrongQuestions();
        const wrongQuestionsList = document.getElementById('wrong-questions-list');
        const wrongQuestionsHeader = document.getElementById('wrong-questions-header');
        
        // 清空现有内容
        wrongQuestionsList.innerHTML = '';
        wrongQuestionsHeader.innerHTML = '';
        
        // 如果没有错题，显示空状态
        if (!wrongQuestions || wrongQuestions.length === 0) {
            wrongQuestionsList.innerHTML = `
                <div class="empty-wrong-questions">
                    <p>暂无错题记录</p>
                    <p>开始练习吧！</p>
                </div>
            `;
            return;
        }
        
        // 计算统计信息
        const totalQuestions = wrongQuestions.length;
        const byType = wrongQuestions.reduce((acc, q) => {
            acc[q.type] = (acc[q.type] || 0) + 1;
            return acc;
        }, {});
        
        // 渲染统计信息
        wrongQuestionsHeader.innerHTML = `
            <div class="wrong-questions-stats">
                <div class="stat-item">
                    <span class="stat-number">${totalQuestions}</span>
                    <span class="stat-label">错题总数</span>
                </div>
                <div class="stat-item">
                    <span class="stat-number">${byType.single || 0}</span>
                    <span class="stat-label">单选题</span>
                </div>
                <div class="stat-item">
                    <span class="stat-number">${byType.multiple || 0}</span>
                    <span class="stat-label">多选题</span>
                </div>
                <div class="stat-item">
                    <span class="stat-number">${byType.judge || 0}</span>
                    <span class="stat-label">判断题</span>
                </div>
            </div>
            <div class="wrong-questions-actions">
                <button id="clear-wrong-questions" class="btn btn-danger">清空错题本</button>
                <button id="review-all-wrong" class="btn btn-info">全部复习</button>
            </div>
        `;
        
        // 添加清空错题本事件
        document.getElementById('clear-wrong-questions').addEventListener('click', () => {
            if (confirm('确定要清空所有错题记录吗？此操作不可恢复。')) {
                StorageManager.clearWrongQuestions();
                renderWrongQuestions();
            }
        });
        
        // 添加全部复习事件
        document.getElementById('review-all-wrong').addEventListener('click', () => {
            startWrongQuestionsReview();
        });
        
        // 渲染错题列表
        wrongQuestions.forEach((question, index) => {
            const questionCard = document.createElement('div');
            questionCard.className = 'wrong-question-card';
            questionCard.setAttribute('data-id', question.id);
            
            // 格式化选项
            let optionsHtml = '';
            if (question.options) {
                optionsHtml = Object.entries(question.options).map(([key, value]) => {
                    let classes = 'option';
                    // 标记用户的答案
                    if (Array.isArray(question.userAnswer) && question.userAnswer.includes(key)) {
                        classes += ' user-answer';
                    }
                    // 标记正确答案
                    if (Array.isArray(question.answer) && question.answer.includes(key)) {
                        classes += ' correct-answer';
                    }
                    return `<div class="${classes}">${key}. ${value}</div>`;
                }).join('');
            }
            
            questionCard.innerHTML = `
                <div class="question-header">
                    <span class="question-type">${getQuestionTypeName(question.type)}</span>
                    <div class="question-actions">
                        <button class="review-btn" data-id="${question.id}">复习</button>
                        <button class="remove-btn" data-id="${question.id}">删除</button>
                    </div>
                </div>
                <div class="question-content">${index + 1}. ${question.title}</div>
                ${optionsHtml ? `<div class="question-options">${optionsHtml}</div>` : ''}
                ${question.explanation ? `<div class="explanation">${question.explanation}</div>` : ''}
            `;
            
            wrongQuestionsList.appendChild(questionCard);
        });
        
        // 添加删除按钮事件
        document.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const questionId = e.target.getAttribute('data-id');
                StorageManager.removeWrongQuestion(questionId);
                // 从DOM中移除该错题卡片
                const card = e.target.closest('.wrong-question-card');
                if (card) {
                    card.remove();
                }
                // 如果错题本为空，重新渲染
                if (StorageManager.getWrongQuestions().length === 0) {
                    renderWrongQuestions();
                }
            });
        });
        
        // 添加复习按钮事件
        document.querySelectorAll('.review-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const questionId = e.target.getAttribute('data-id');
                const question = wrongQuestions.find(q => q.id === questionId);
                if (question) {
                    reviewSingleQuestion(question);
                }
            });
        });
    };
    
    // 开始错题复习
    const startWrongQuestionsReview = () => {
        const wrongQuestions = StorageManager.getWrongQuestions();
        if (!wrongQuestions || wrongQuestions.length === 0) return;
        
        // 创建临时错题集
        currentReviewQuestions = [...wrongQuestions];
        isReviewMode = true;
        currentQuestionIndex = 0;
        userAnswers = {};
        
        // 隐藏错题本，显示练习页面
        document.getElementById('wrong-questions-section').classList.remove('active');
        document.getElementById('practice-section').classList.add('active');
        
        // 更新标题为复习模式
        document.getElementById('practice-title').textContent = '错题复习';
        
        // 重置计时器
        resetTimer();
        startTimer();
        
        // 渲染第一个错题
        renderCurrentQuestion();
    };
    
    // 单个错题复习
    const reviewSingleQuestion = (question) => {
        currentReviewQuestions = [question];
        isReviewMode = true;
        currentQuestionIndex = 0;
        userAnswers = {};
        
        // 隐藏错题本，显示练习页面
        wrongQuestionsSection.classList.remove('active');
        document.getElementById('practice-section').classList.add('active');
        
        // 更新标题为复习模式
        if (practiceTitle) {
            practiceTitle.textContent = '错题复习';
        }
        
        // 重置计时器
        resetTimer();
        startTimer();
        
        // 渲染错题
        renderCurrentQuestion();
    };

    // 重新开始练习
    const restartPractice = () => {
        currentQuestionIndex = 0;
        userAnswers = {};
        isPracticeStarted = false;
        
        // 清除存储的进度和答案
        StorageManager.saveProgress(currentQuestionIndex);
        StorageManager.saveUserAnswers(userAnswers);
        localStorage.removeItem('answerRecords');
        
        // 重置计时器
        resetTimer();
        
        // 更新UI
        renderCurrentQuestion();
        startTimer();
        
        // 启用提交按钮
        submitBtn.disabled = false;
    };

    // 导出功能
    const initExportFunctionality = () => {
        // 如果需要添加导出功能，可以在这里实现
    };

    // 当StorageManager加载完成后初始化练习功能
    if (typeof StorageManager !== 'undefined') {
        initPractice();
        initExportFunctionality();
    } else {
        // 如果StorageManager未加载，稍后再试
        setTimeout(() => {
            if (typeof StorageManager !== 'undefined') {
                initPractice();
                initExportFunctionality();
            } else {
                console.error('StorageManager未定义，无法初始化练习功能');
            }
        }, 100);
    }
};

// 当页面加载完成后初始化练习功能
document.addEventListener('DOMContentLoaded', initPracticeFunctionality);