// 题库导入功能
const initImportFunctionality = () => {
    const fileInput = document.getElementById('file-input');
    const fileInfo = document.getElementById('file-info');
    const uploadBtn = document.getElementById('upload-btn');
    const importStatus = document.getElementById('import-status');

    // 文件选择处理
    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            fileInfo.textContent = `选择的文件: ${file.name}`;
            fileInfo.style.backgroundColor = '#e8f4f8';
            fileInfo.style.color = '#2c3e50';
        } else {
            fileInfo.textContent = '';
        }
    });

    // 上传按钮点击处理
    uploadBtn.addEventListener('click', () => {
        if (!fileInput.files.length) {
            showImportStatus('请选择一个文件', false);
            return;
        }

        const file = fileInput.files[0];
        const fileExtension = file.name.split('.').pop().toLowerCase();

        if (fileExtension === 'json') {
            handleJsonFile(file);
        } else if (fileExtension === 'csv') {
            handleCsvFile(file);
        } else {
            showImportStatus('不支持的文件格式，请选择JSON或CSV文件', false);
        }
    });

    // 处理JSON文件
    const handleJsonFile = (file) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const jsonData = JSON.parse(e.target.result);
                
                // 验证JSON格式
                if (!Array.isArray(jsonData)) {
                    showImportStatus('JSON文件格式不正确，应包含一个题目数组', false);
                    return;
                }

                // 验证题目格式
                const validatedQuestions = validateQuestions(jsonData);
                if (validatedQuestions.length === 0) {
                    showImportStatus('题库中没有有效的题目', false);
                    return;
                }

                // 保存题库
                if (StorageManager.saveQuestions(validatedQuestions)) {
                    showImportStatus(`成功导入 ${validatedQuestions.length} 道题目`, true);
                    // 更新总题数显示
                    document.getElementById('total-questions').textContent = validatedQuestions.length;
                    // 清空文件选择
                    fileInput.value = '';
                    fileInfo.textContent = '';
                } else {
                    showImportStatus('保存题库失败', false);
                }
            } catch (error) {
                console.error('JSON解析错误:', error);
                showImportStatus('JSON文件解析失败，请检查文件格式', false);
            }
        };

        reader.onerror = () => {
            showImportStatus('文件读取失败', false);
        };

        reader.readAsText(file);
    };

    // 处理CSV文件
    const handleCsvFile = (file) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const csvData = e.target.result;
                const questions = parseCsvToQuestions(csvData);

                // 验证题目格式
                const validatedQuestions = validateQuestions(questions);
                if (validatedQuestions.length === 0) {
                    showImportStatus('题库中没有有效的题目', false);
                    return;
                }

                // 保存题库
                if (StorageManager.saveQuestions(validatedQuestions)) {
                    showImportStatus(`成功导入 ${validatedQuestions.length} 道题目`, true);
                    // 更新总题数显示
                    document.getElementById('total-questions').textContent = validatedQuestions.length;
                    // 清空文件选择
                    fileInput.value = '';
                    fileInfo.textContent = '';
                } else {
                    showImportStatus('保存题库失败', false);
                }
            } catch (error) {
                console.error('CSV解析错误:', error);
                showImportStatus('CSV文件解析失败，请检查文件格式', false);
            }
        };

        reader.onerror = () => {
            showImportStatus('文件读取失败', false);
        };

        reader.readAsText(file);
    };

    // 解析CSV为题目对象
    const parseCsvToQuestions = (csvData) => {
        const lines = csvData.split('\n');
        const headers = lines[0].split(',').map(header => header.trim());
        const questions = [];

        // 假设CSV格式: id,type,title,optionA,optionB,optionC,optionD,answer,explanation
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;

            const values = lines[i].split(',').map(value => value.trim());
            const question = {};

            headers.forEach((header, index) => {
                question[header.toLowerCase()] = values[index] || '';
            });

            // 处理选项
            if (question['optiona'] || question['optionb'] || question['optionc'] || question['optiond']) {
                question.options = [];
                if (question['optiona']) question.options.push({ id: 'A', text: question['optiona'] });
                if (question['optionb']) question.options.push({ id: 'B', text: question['optionb'] });
                if (question['optionc']) question.options.push({ id: 'C', text: question['optionc'] });
                if (question['optiond']) question.options.push({ id: 'D', text: question['optiond'] });
            }

            // 添加类型，默认为单选题
            if (!question.type) question.type = 'single';
            
            // 确保有ID
            if (!question.id) question.id = i;

            questions.push(question);
        }

        return questions;
    };

    // 验证题目格式
    const validateQuestions = (questions) => {
        const validatedQuestions = [];

        questions.forEach((question, index) => {
            // 基本验证
            if (!question.title) {
                console.warn(`第 ${index + 1} 题缺少标题，已跳过`);
                return;
            }

            if (!question.answer) {
                console.warn(`第 ${index + 1} 题缺少答案，已跳过`);
                return;
            }

            // 验证选项
            if (!question.options || !Array.isArray(question.options) || question.options.length === 0) {
                console.warn(`第 ${index + 1} 题缺少选项，已跳过`);
                return;
            }

            // 确保ID唯一
            if (!question.id) {
                question.id = Date.now() + '_' + index;
            }

            // 默认类型为单选题
            if (!question.type) {
                question.type = 'single';
            }

            validatedQuestions.push(question);
        });

        return validatedQuestions;
    };

    // 显示导入状态
    const showImportStatus = (message, isSuccess) => {
        importStatus.textContent = message;
        importStatus.className = isSuccess ? 'status-message status-success' : 'status-message status-error';
        importStatus.style.display = 'block';

        // 3秒后隐藏状态消息
        setTimeout(() => {
            importStatus.style.display = 'none';
        }, 3000);
    };
};

// 当页面加载完成后初始化导入功能
document.addEventListener('DOMContentLoaded', () => {
    // 检查StorageManager是否已定义
    if (typeof StorageManager !== 'undefined') {
        initImportFunctionality();
    } else {
        console.error('StorageManager未定义，无法初始化导入功能');
    }
});