// 本地存储管理
const StorageManager = {
    // 存储键名常量
    STORAGE_KEYS: {
        QUESTIONS: 'questions',
        PROGRESS: 'currentQuestionIndex',
        USER_ANSWERS: 'userAnswers',
        WRONG_QUESTIONS: 'wrongQuestions',
        TIMER_STATE: 'timerState',
        SETTINGS: 'practiceSettings',
        SESSION_INFO: 'practiceSessionInfo',
        ANSWER_RECORDS: 'answerRecords'
    },
    
    // 保存题库
    saveQuestions: function(questions) {
        try {
            // 验证数据
            if (!Array.isArray(questions)) {
                throw new Error('题库数据必须是数组格式');
            }
            
            localStorage.setItem(this.STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
            
            // 记录保存时间
            const sessionInfo = this.getSessionInfo();
            sessionInfo.lastQuestionUpdate = new Date().toISOString();
            localStorage.setItem(this.STORAGE_KEYS.SESSION_INFO, JSON.stringify(sessionInfo));
            
            return true;
        } catch (error) {
            console.error('保存题库失败:', error);
            return false;
        }
    },
    
    // 获取题库
    getQuestions: function() {
        try {
            const questions = localStorage.getItem(this.STORAGE_KEYS.QUESTIONS);
            return questions ? JSON.parse(questions) : null;
        } catch (error) {
            console.error('获取题库失败:', error);
            return null;
        }
    },
    
    // 保存答题进度
    saveProgress: function(currentQuestionIndex) {
        try {
            // 验证数据
            if (typeof currentQuestionIndex !== 'number' || isNaN(currentQuestionIndex)) {
                throw new Error('进度必须是有效数字');
            }
            
            localStorage.setItem(this.STORAGE_KEYS.PROGRESS, Math.max(0, currentQuestionIndex).toString());
            
            // 更新会话信息
            this.updateSessionActivity();
            
            return true;
        } catch (error) {
            console.error('保存答题进度失败:', error);
            return false;
        }
    },
    
    // 获取答题进度
    getProgress: function() {
        try {
            const index = localStorage.getItem(this.STORAGE_KEYS.PROGRESS);
            return index ? Math.max(0, parseInt(index)) : 0;
        } catch (error) {
            console.error('获取答题进度失败:', error);
            return 0;
        }
    },
    
    // 保存用户答案
    saveUserAnswers: function(userAnswers) {
        try {
            // 验证数据
            if (typeof userAnswers !== 'object' || userAnswers === null) {
                throw new Error('答案数据必须是对象格式');
            }
            
            localStorage.setItem(this.STORAGE_KEYS.USER_ANSWERS, JSON.stringify(userAnswers));
            
            // 更新会话信息
            this.updateSessionActivity();
            
            return true;
        } catch (error) {
            console.error('保存用户答案失败:', error);
            return false;
        }
    },
    
    // 获取用户答案
    getUserAnswers: function() {
        try {
            const answers = localStorage.getItem(this.STORAGE_KEYS.USER_ANSWERS);
            return answers ? JSON.parse(answers) : {};
        } catch (error) {
            console.error('获取用户答案失败:', error);
            return {};
        }
    },
    
    // 添加错题
    addWrongQuestion: function(question) {
        try {
            // 验证数据
            if (!question || !question.id) {
                throw new Error('错题数据不完整');
            }
            
            const wrongQuestions = this.getWrongQuestions();
            // 检查是否已经存在
            const existingIndex = wrongQuestions.findIndex(q => q.id === question.id);
            
            // 添加或更新错题信息
            const timestamp = new Date().toISOString();
            const questionToAdd = {
                ...question,
                addedTime: question.addedTime || timestamp,
                lastAttemptTime: timestamp,
                attemptCount: existingIndex >= 0 ? (wrongQuestions[existingIndex].attemptCount || 0) + 1 : 1
            };
            
            if (existingIndex >= 0) {
                wrongQuestions[existingIndex] = questionToAdd;
            } else {
                wrongQuestions.push(questionToAdd);
            }
            
            localStorage.setItem(this.STORAGE_KEYS.WRONG_QUESTIONS, JSON.stringify(wrongQuestions));
            
            // 更新会话信息
            this.updateSessionActivity();
            
            return true;
        } catch (error) {
            console.error('添加错题失败:', error);
            return false;
        }
    },
    
    // 获取错题本
    getWrongQuestions: function() {
        try {
            const wrongQuestions = localStorage.getItem(this.STORAGE_KEYS.WRONG_QUESTIONS);
            return wrongQuestions ? JSON.parse(wrongQuestions) : [];
        } catch (error) {
            console.error('获取错题本失败:', error);
            return [];
        }
    },
    
    // 从错题本中移除题目
    removeWrongQuestion: function(questionId) {
        try {
            let wrongQuestions = this.getWrongQuestions();
            wrongQuestions = wrongQuestions.filter(q => q.id !== questionId);
            localStorage.setItem(this.STORAGE_KEYS.WRONG_QUESTIONS, JSON.stringify(wrongQuestions));
            
            // 更新会话信息
            this.updateSessionActivity();
            
            return true;
        } catch (error) {
            console.error('移除错题失败:', error);
            return false;
        }
    },
    
    // 清空错题本
    clearWrongQuestions: function() {
        try {
            localStorage.removeItem(this.STORAGE_KEYS.WRONG_QUESTIONS);
            return true;
        } catch (error) {
            console.error('清空错题本失败:', error);
            return false;
        }
    },
    
    // 保存计时器状态
    saveTimerState: function(seconds) {
        try {
            const timerState = {
                seconds: seconds,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem(this.STORAGE_KEYS.TIMER_STATE, JSON.stringify(timerState));
            return true;
        } catch (error) {
            console.error('保存计时器状态失败:', error);
            return false;
        }
    },
    
    // 获取计时器状态
    getTimerState: function() {
        try {
            const timerState = localStorage.getItem(this.STORAGE_KEYS.TIMER_STATE);
            return timerState ? JSON.parse(timerState) : null;
        } catch (error) {
            console.error('获取计时器状态失败:', error);
            return null;
        }
    },
    
    // 清除计时器状态
    clearTimerState: function() {
        try {
            localStorage.removeItem(this.STORAGE_KEYS.TIMER_STATE);
            return true;
        } catch (error) {
            console.error('清除计时器状态失败:', error);
            return false;
        }
    },
    
    // 获取会话信息
    getSessionInfo: function() {
        try {
            const sessionInfo = localStorage.getItem(this.STORAGE_KEYS.SESSION_INFO);
            return sessionInfo ? JSON.parse(sessionInfo) : {
                startTime: new Date().toISOString(),
                lastActivity: new Date().toISOString(),
                totalSessions: 1
            };
        } catch (error) {
            console.error('获取会话信息失败:', error);
            return {
                startTime: new Date().toISOString(),
                lastActivity: new Date().toISOString(),
                totalSessions: 1
            };
        }
    },
    
    // 更新会话活动时间
    updateSessionActivity: function() {
        try {
            const sessionInfo = this.getSessionInfo();
            sessionInfo.lastActivity = new Date().toISOString();
            localStorage.setItem(this.STORAGE_KEYS.SESSION_INFO, JSON.stringify(sessionInfo));
            return true;
        } catch (error) {
            console.error('更新会话活动失败:', error);
            return false;
        }
    },
    
    // 导出用户数据
    exportUserData: function() {
        try {
            const userData = {
                exportDate: new Date().toISOString(),
                questions: this.getQuestions(),
                userAnswers: this.getUserAnswers(),
                wrongQuestions: this.getWrongQuestions(),
                sessionInfo: this.getSessionInfo()
            };
            
            const dataStr = JSON.stringify(userData, null, 2);
            const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
            
            // 创建下载链接
            const exportFileName = 'practice_data_' + new Date().toISOString().split('T')[0] + '.json';
            const linkElement = document.createElement('a');
            linkElement.setAttribute('href', dataUri);
            linkElement.setAttribute('download', exportFileName);
            linkElement.click();
            
            return true;
        } catch (error) {
            console.error('导出用户数据失败:', error);
            return false;
        }
    },
    
    // 导入用户数据
    importUserData: function(jsonData) {
        try {
            const userData = JSON.parse(jsonData);
            
            // 验证导入数据
            if (!userData || typeof userData !== 'object') {
                throw new Error('无效的导入数据格式');
            }
            
            // 导入数据
            if (userData.questions) this.saveQuestions(userData.questions);
            if (userData.userAnswers) this.saveUserAnswers(userData.userAnswers);
            if (userData.wrongQuestions) {
                localStorage.setItem(this.STORAGE_KEYS.WRONG_QUESTIONS, JSON.stringify(userData.wrongQuestions));
            }
            
            // 更新会话信息
            const sessionInfo = this.getSessionInfo();
            sessionInfo.lastImport = new Date().toISOString();
            this.updateSessionActivity();
            
            return true;
        } catch (error) {
            console.error('导入用户数据失败:', error);
            return false;
        }
    },
    
    // 清除所有数据
    clearAllData: function() {
        try {
            // 清除所有存储的数据
            Object.values(this.STORAGE_KEYS).forEach(key => {
                localStorage.removeItem(key);
            });
            
            // 记录清除操作
            localStorage.setItem(this.STORAGE_KEYS.SESSION_INFO, JSON.stringify({
                startTime: new Date().toISOString(),
                lastActivity: new Date().toISOString(),
                totalSessions: 1,
                lastCleared: new Date().toISOString()
            }));
            
            return true;
        } catch (error) {
            console.error('清除数据失败:', error);
            return false;
        }
    },
    
    // 获取存储统计信息
    getStorageStats: function() {
        try {
            let totalSize = 0;
            const stats = {};
            
            // 计算每个键的大小
            Object.entries(this.STORAGE_KEYS).forEach(([name, key]) => {
                const value = localStorage.getItem(key);
                const size = value ? new Blob([value]).size : 0;
                totalSize += size;
                stats[name.toLowerCase()] = {
                    key: key,
                    size: size,
                    sizeFormatted: this.formatBytes(size)
                };
            });
            
            return {
                totalSize: totalSize,
                totalSizeFormatted: this.formatBytes(totalSize),
                items: stats
            };
        } catch (error) {
            console.error('获取存储统计失败:', error);
            return null;
        }
    },
    
    // 格式化字节大小
    formatBytes: function(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }
};

// 初始化会话信息
StorageManager.getSessionInfo();