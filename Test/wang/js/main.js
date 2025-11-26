// 页面导航功能
const initNavigation = () => {
    const sections = document.querySelectorAll('.section');
    const navLinks = document.querySelectorAll('.nav-links a');
    const startPracticeBtn = document.getElementById('start-practice-btn');
    const importBtn = document.getElementById('import-btn');

    // 切换到指定部分
    const showSection = (sectionId) => {
        // 隐藏所有部分
        sections.forEach(section => {
            section.classList.remove('active');
            // 添加淡出效果
            section.style.opacity = '0';
            section.style.transition = 'opacity 0.3s ease';
        });
        
        // 移除所有导航链接的活动状态
        navLinks.forEach(link => {
            link.classList.remove('active');
        });
        
        // 设置目标导航链接为活动状态
        const targetLink = document.getElementById(`${sectionId.replace('-section', '-link')}`);
        if (targetLink) {
            targetLink.classList.add('active');
        }
        
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            setTimeout(() => {
                targetSection.classList.add('active');
                targetSection.style.opacity = '1';
                
                // 平滑滚动到顶部
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
                
                // 如果是练习部分，初始化练习
                if (sectionId === 'practice-section' && typeof initPractice === 'function') {
                    initPractice();
                }
                // 如果是错题本部分，渲染错题
                else if (sectionId === 'wrong-questions-section' && typeof renderWrongQuestions === 'function') {
                    renderWrongQuestions();
                }
            }, 200);
        }
    };

    // 导航链接点击事件
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = link.id.replace('-link', '-section');
            showSection(sectionId);
        });
    });

    // 首页按钮点击事件
    if (startPracticeBtn) {
        startPracticeBtn.addEventListener('click', () => {
            showSection('practice-section');
        });
    }

    if (importBtn) {
        importBtn.addEventListener('click', () => {
            showSection('import-section');
        });
    }
    
    // 添加键盘导航支持
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            // ESC键返回首页
            showSection('home-section');
        }
    });
    
    // 添加页面可见性变化处理
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            // 页面变为可见时，更新当前活动部分的导航状态
            const activeSection = document.querySelector('.section.active');
            if (activeSection) {
                const sectionId = activeSection.id;
                const linkId = sectionId.replace('-section', '-link');
                const link = document.getElementById(linkId);
                
                if (link) {
                    navLinks.forEach(l => l.classList.remove('active'));
                    link.classList.add('active');
                }
            }
        }
    });
};

// 模态框功能
const initModal = () => {
    const modal = document.getElementById('modal');
    const modalBody = document.getElementById('modal-body');
    const modalFooter = document.getElementById('modal-footer');
    const closeBtn = document.getElementsByClassName('close')[0];

    // 显示模态框
    window.showModal = (title, content, buttons = []) => {
        // 清空按钮区域
        modalFooter.innerHTML = '';
        
        // 设置模态框内容
        modalBody.innerHTML = `
            <h2>${title}</h2>
            <div>${content}</div>
        `;
        
        // 添加按钮
        buttons.forEach(button => {
            const btnElement = document.createElement('button');
            btnElement.textContent = button.text;
            btnElement.className = button.className || 'btn';
            
            // 添加点击事件
            btnElement.addEventListener('click', () => {
                if (typeof button.callback === 'function') {
                    button.callback();
                }
            });
            
            modalFooter.appendChild(btnElement);
        });
        
        // 显示模态框
        modal.style.display = 'block';
        
        // 添加淡入动画
        setTimeout(() => {
            modal.classList.add('modal-visible');
        }, 10);
    };

    // 关闭模态框
    const closeModal = () => {
        // 添加淡出动画
        modal.classList.remove('modal-visible');
        
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    };
    
    // 暴露关闭函数到全局
    window.hideModal = closeModal;

    closeBtn.addEventListener('click', closeModal);

    // 点击模态框外部关闭
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // 按ESC键关闭模态框
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'block') {
            closeModal();
        }
    });
};

// 初始化主题设置
function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    
    // 从本地存储加载主题偏好
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }
    
    // 添加主题切换事件
    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDarkMode = document.body.classList.contains('dark-mode');
        
        // 更新图标
        themeToggle.textContent = isDarkMode ? '☀️' : '🌙';
        
        // 保存主题偏好到本地存储
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    });
}

// 初始化应用
const initApp = () => {
    // 初始化主题设置
    initTheme();
    
    initNavigation();
    initModal();
    
    // 检查是否有已保存的题库
    const questions = StorageManager.getQuestions();
    if (questions && questions.length > 0) {
        const totalQuestionsEl = document.getElementById('total-questions');
        if (totalQuestionsEl) {
            totalQuestionsEl.textContent = questions.length;
        }
        
        // 检查是否有待处理的练习
        const lastProgress = StorageManager.getProgress();
        if (lastProgress > 0 && lastProgress < questions.length) {
            showResumePracticePrompt();
        }
    }
};

// 初始化导入功能
function initImportFunctionality() {
    const fileInput = document.getElementById('file-upload');
    const importButton = document.getElementById('import-questions-btn');
    const importStatus = document.getElementById('import-status');
    
    importButton.addEventListener('click', () => {
        const file = fileInput.files[0];
        if (!file) {
            importStatus.textContent = '请选择一个文件';
            importStatus.className = 'status-message error';
            return;
        }
        
        const reader = new FileReader();
        
        reader.onload = function(event) {
            try {
                let questions;
                
                if (file.name.endsWith('.json')) {
                    questions = JSON.parse(event.target.result);
                } else if (file.name.endsWith('.csv')) {
                    // 简单的CSV解析
                    const csvText = event.target.result;
                    const lines = csvText.split('\n').filter(line => line.trim());
                    const headers = lines[0].split(',').map(h => h.trim());
                    
                    questions = lines.slice(1).map(line => {
                        const values = line.split(',');
                        const question = {};
                        
                        headers.forEach((header, index) => {
                            question[header] = values[index] ? values[index].trim() : '';
                        });
                        
                        // 确保选项是数组格式
                        if (question.options && typeof question.options === 'string') {
                            question.options = question.options.split(';').map(opt => opt.trim());
                        }
                        
                        // 确保答案是数组格式
                        if (question.answer && !Array.isArray(question.answer)) {
                            if (typeof question.answer === 'string' && question.answer.includes(';')) {
                                question.answer = question.answer.split(';').map(a => a.trim());
                            } else {
                                question.answer = [question.answer];
                            }
                        }
                        
                        return question;
                    });
                } else {
                    importStatus.textContent = '不支持的文件格式，请使用JSON或CSV文件';
                    importStatus.className = 'status-message error';
                    return;
                }
                
                if (questions && questions.length > 0) {
                    // 保存题库
                    StorageManager.saveQuestions(questions);
                    importStatus.textContent = `成功导入 ${questions.length} 道题目`;
                    importStatus.className = 'status-message success';
                    
                    // 更新首页的题目数量显示
                    const totalQuestionsEl = document.getElementById('total-questions');
                    if (totalQuestionsEl) {
                        totalQuestionsEl.textContent = questions.length;
                    }
                    
                    // 清空文件输入
                    fileInput.value = '';
                    
                    // 显示成功提示
                    setTimeout(() => {
                        showModal('导入成功', `已成功导入 ${questions.length} 道题目，您现在可以开始练习了。`);
                    }, 500);
                } else {
                    importStatus.textContent = '题库为空或格式不正确';
                    importStatus.className = 'status-message error';
                }
            } catch (error) {
                console.error('导入题库失败:', error);
                importStatus.textContent = '导入失败，请检查文件格式';
                importStatus.className = 'status-message error';
            }
        };
        
        reader.onerror = function() {
            importStatus.textContent = '文件读取失败';
            importStatus.className = 'status-message error';
        };
        
        // 读取文件
        if (file.name.endsWith('.json')) {
            reader.readAsText(file);
        } else if (file.name.endsWith('.csv')) {
            reader.readAsText(file);
        }
    });
}

// 显示恢复练习提示
function showResumePracticePrompt() {
    showModal(
        '继续练习',
        '检测到您有未完成的练习，是否要继续上次的练习进度？',
        [
            {
                text: '从头开始',
                className: 'btn secondary',
                callback: () => {
                    // 重置进度
                    StorageManager.saveProgress(0);
                    // 隐藏模态框
                    hideModal();
                }
            },
            {
                text: '继续练习',
                className: 'btn primary',
                callback: () => {
                    // 隐藏模态框
                    hideModal();
                    // 切换到练习页面
                    const sections = document.querySelectorAll('.section');
                    sections.forEach(section => section.classList.remove('active'));
                    document.getElementById('practice-section').classList.add('active');
                    // 初始化练习
                    if (typeof initPractice === 'function') {
                        initPractice();
                    }
                }
            }
        ]
    );
}

// 当页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', initApp);