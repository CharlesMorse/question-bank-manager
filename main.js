const { Plugin, MarkdownRenderer, TFile, ItemView, Notice } = require("obsidian");

// 题库查询工具视图
class QuestionBankQueryView extends ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
        this.questions = [];
        this.filteredQuestions = [];
    }

    getViewType() {
        return 'question-bank-query';
    }

    getDisplayText() {
        return '小镇做题家 - 查询工具 by Fan Zhiyi';
    }

    getIcon() {
        return 'search';
    }

    async onOpen() {
        const { contentEl } = this;
        contentEl.empty();
        
        this.addStyles();
        await this.loadQuestions();
        this.renderInterface();
        this.populateAllFilters();
    }

    renderInterface() {
        const { contentEl } = this;
        
        // 创建主容器
        const container = contentEl.createEl('div', {
            cls: 'query-container'
        });

        // 标题
        container.createEl('h1', {
            text: '🔍 小镇做题家 - 查询工具',
            cls: 'query-title'
        });

        // 固定的搜索和过滤区域
        const searchFilterSection = container.createEl('div', {
            cls: 'search-filter-section fixed'
        });

        // 搜索输入框
        const searchDiv = searchFilterSection.createEl('div', { cls: 'search-div' });
        searchDiv.createEl('label', { text: '搜索题目:', cls: 'filter-label' });
        this.searchInput = searchDiv.createEl('input', {
            type: 'text',
            placeholder: '输入关键词搜索题目...',
            cls: 'search-input'
        });
        
        // 添加刷新按钮
        const refreshBtn = searchDiv.createEl('button', {
            text: '🔄 刷新',
            cls: 'refresh-btn'
        });
        refreshBtn.addEventListener('click', () => this.refreshContent());

        // 过滤选项
        const filterDiv = searchFilterSection.createEl('div', { cls: 'filter-div' });
        
        // 题型过滤
        const typeDiv = filterDiv.createEl('div', { cls: 'filter-item' });
        typeDiv.createEl('label', { text: '题型:', cls: 'filter-label' });
        this.typeSelect = typeDiv.createEl('select', { cls: 'filter-select' });
        this.typeSelect.createEl('option', { text: '全部', value: '' });

        // 知识点过滤
        const knowledgeDiv = filterDiv.createEl('div', { cls: 'filter-item' });
        knowledgeDiv.createEl('label', { text: '知识点:', cls: 'filter-label' });
        this.knowledgeSelect = knowledgeDiv.createEl('select', { cls: 'filter-select' });
        this.knowledgeSelect.createEl('option', { text: '全部', value: '' });

        // 分类过滤
        const categoryDiv = filterDiv.createEl('div', { cls: 'filter-item' });
        categoryDiv.createEl('label', { text: '分类:', cls: 'filter-label' });
        this.categorySelect = categoryDiv.createEl('select', { cls: 'filter-select' });
        this.categorySelect.createEl('option', { text: '全部', value: '' });

        // 评价过滤
        const evaluationDiv = filterDiv.createEl('div', { cls: 'filter-item' });
        evaluationDiv.createEl('label', { text: '评价:', cls: 'filter-label' });
        this.evaluationSelect = evaluationDiv.createEl('select', { cls: 'filter-select' });
        this.evaluationSelect.createEl('option', { text: '全部', value: '' });

        // 难度过滤
        const ratesDiv = filterDiv.createEl('div', { cls: 'filter-item' });
        ratesDiv.createEl('label', { text: '难度:', cls: 'filter-label' });
        this.ratesSelect = ratesDiv.createEl('select', { cls: 'filter-select' });
        this.ratesSelect.createEl('option', { text: '全部', value: '' });

        // 结果显示区域
        this.resultsContainer = container.createEl('div', {
            cls: 'results-container'
        });

        // 绑定事件
        this.bindEvents();
    }

    bindEvents() {
        this.searchInput.addEventListener('input', () => this.performSearch());
        this.typeSelect.addEventListener('change', () => this.performSearch());
        this.knowledgeSelect.addEventListener('change', () => this.performSearch());
        this.categorySelect.addEventListener('change', () => this.performSearch());
        this.evaluationSelect.addEventListener('change', () => this.performSearch());
        this.ratesSelect.addEventListener('change', () => this.performSearch());
    }

    async loadQuestions() {
        try {
            // 从插件设置中获取文件夹路径
            const folders = this.plugin.settings?.questionFolders || ['Questions', 'Questions BX', 'Questions CC'];
            
            this.questions = [];
            for (const folder of folders) {
                try {
                    const folderObj = this.app.vault.getAbstractFileByPath(folder);
                    if (folderObj && folderObj.children) {
                        for (const file of folderObj.children) {
                            if (file instanceof TFile && file.extension === 'md') {
                                const content = await this.app.vault.read(file);
                                const question = this.parseQuestion(content, file.path);
                                if (question) {
                                    question.file = file;
                                    this.questions.push(question);
                                }
                            }
                        }
                    }
                } catch (error) {
                    console.error(`加载文件夹 ${folder} 失败:`, error);
                }
            }
            
            this.filteredQuestions = [...this.questions];
            // 题目加载完成
        } catch (error) {
            console.error('加载题目失败:', error);
            new Notice('❌ 加载题目失败');
        }
    }
    
    // 刷新内容方法
    async refreshContent() {
        
        // 保存当前搜索和过滤状态
        const currentSearchValue = this.searchInput ? this.searchInput.value : '';
        const currentTypeValue = this.typeSelect ? this.typeSelect.value : '';
        const currentKnowledgeValue = this.knowledgeSelect ? this.knowledgeSelect.value : '';
        const currentCategoryValue = this.categorySelect ? this.categorySelect.value : '';
        const currentEvaluationValue = this.evaluationSelect ? this.evaluationSelect.value : '';
        const currentRatesValue = this.ratesSelect ? this.ratesSelect.value : '';
        
        // 添加淡出效果
        if (this.resultsContainer) {
            this.resultsContainer.classList.add('fade-out');
        }
        
        // 等待淡出动画完成
        await new Promise(resolve => setTimeout(resolve, 150));
        
        // 重新加载数据
        await this.loadQuestions();
        this.populateAllFilters();
        
        // 恢复搜索和过滤状态
        if (this.searchInput) this.searchInput.value = currentSearchValue;
        if (this.typeSelect) this.typeSelect.value = currentTypeValue;
        if (this.knowledgeSelect) this.knowledgeSelect.value = currentKnowledgeValue;
        if (this.categorySelect) this.categorySelect.value = currentCategoryValue;
        if (this.evaluationSelect) this.evaluationSelect.value = currentEvaluationValue;
        if (this.ratesSelect) this.ratesSelect.value = currentRatesValue;
        
        // 如果当前有搜索结果，重新执行搜索
        if (currentSearchValue.trim()) {
            this.performSearch();
        } else {
            // 否则重新渲染所有题目
            this.renderQuestions();
        }
        
        // 添加淡入效果
        if (this.resultsContainer) {
            this.resultsContainer.classList.remove('fade-out');
            this.resultsContainer.classList.add('fade-in');
            
            // 移除淡入类，为下次刷新做准备
            setTimeout(() => {
                this.resultsContainer.classList.remove('fade-in');
            }, 300);
        }
        
        // 显示刷新完成提示
        new Notice('✅ 内容已刷新');
    }

    parseQuestion(content, filePath) {
        try {
            const lines = content.split('\n');
            const question = {
                filePath,
                content: content,
                type: '',
                knowledgePoints: '',
                category: '',
                evaluation: '',
                rates: ''
            };

            let currentKey = '';
            let inYaml = false;

            for (const line of lines) {
                const trimmedLine = line.trim();
                
                // 检测YAML开始和结束
                if (trimmedLine === '---') {
                    inYaml = !inYaml;
                    continue;
                }
                
                if (!inYaml) continue;
                
                // 检测键名
                if (trimmedLine.includes(':') && !trimmedLine.startsWith('-')) {
                    const colonIndex = trimmedLine.indexOf(':');
                    currentKey = trimmedLine.substring(0, colonIndex).trim();
                    const value = trimmedLine.substring(colonIndex + 1).trim();
                    
                    // 处理非数组值（如Rates: 70）
                    if (value && !value.startsWith('-')) {
                        if (currentKey === 'Rates' || currentKey === 'rates') {
                            question.rates = value;
                        }
                    }
                }
                
                // 检测数组值（以-开头）
                if (trimmedLine.startsWith('-')) {
                    const value = trimmedLine.substring(1).trim();
                    
                    switch (currentKey) {
                        case 'Type':
                        case 'type':
                            question.type = value;
                            break;
                        case 'Knowledge':
                        case 'knowledge':
                        case 'knowledgePoints':
                            question.knowledgePoints = value;
                            break;
                        case 'Category':
                        case 'category':
                            question.category = value;
                            break;
                        case 'Evaluation':
                        case 'evaluation':
                            question.evaluation = value;
                            break;
                    }
                }
            }

            return question;
        } catch (error) {
            console.error('解析题目失败:', error);
            return null;
        }
    }

    populateAllFilters() {
        this.populateFilter(this.typeSelect, 'type');
        this.populateFilter(this.knowledgeSelect, 'knowledgePoints');
        this.populateFilter(this.categorySelect, 'category');
        this.populateFilter(this.evaluationSelect, 'evaluation');
        this.populateFilter(this.ratesSelect, 'rates');
    }

    populateFilter(select, property) {
        // 清除现有选项（保留"全部"选项）
        while (select.children.length > 1) {
            select.removeChild(select.lastChild);
        }

        // 获取所有唯一值
        const values = [...new Set(this.questions.map(q => q[property]).filter(v => v))];
        
        // 排序
        values.sort((a, b) => {
            // 数字开头按数字排序
            const aNum = parseFloat(a);
            const bNum = parseFloat(b);
            if (!isNaN(aNum) && !isNaN(bNum)) {
                return aNum - bNum;
            }
            // 字母开头按字母排序
            if (/^[a-zA-Z]/.test(a) && /^[a-zA-Z]/.test(b)) {
                return a.localeCompare(b);
            }
            // 数字和字母混合，字母开头排后面
            if (/^[a-zA-Z]/.test(a)) return 1;
            if (/^[a-zA-Z]/.test(b)) return -1;
            // 其他按字符串排序
            return a.localeCompare(b);
        });

        // 添加选项
        values.forEach(value => {
            const option = select.createEl('option', { text: value, value: value });
        });
    }

    performSearch() {
        const searchTerm = this.searchInput.value.toLowerCase();
        const typeFilter = this.typeSelect.value;
        const knowledgeFilter = this.knowledgeSelect.value;
        const categoryFilter = this.categorySelect.value;
        const evaluationFilter = this.evaluationSelect.value;
        const ratesFilter = this.ratesSelect.value;

        this.filteredQuestions = this.questions.filter(question => {
            const matchesSearch = !searchTerm || 
                question.content.toLowerCase().includes(searchTerm) ||
                (question.type && question.type.toLowerCase().includes(searchTerm)) ||
                (question.knowledgePoints && question.knowledgePoints.toLowerCase().includes(searchTerm));

            const matchesType = !typeFilter || question.type === typeFilter;
            const matchesKnowledge = !knowledgeFilter || question.knowledgePoints === knowledgeFilter;
            const matchesCategory = !categoryFilter || question.category === categoryFilter;
            const matchesEvaluation = !evaluationFilter || question.evaluation === evaluationFilter;
            const matchesRates = !ratesFilter || question.rates === ratesFilter;

            return matchesSearch && matchesType && matchesKnowledge && 
                   matchesCategory && matchesEvaluation && matchesRates;
        });

        this.renderQuestions();
    }

    renderQuestions() {
        this.resultsContainer.empty();
        
        if (this.filteredQuestions.length === 0) {
            this.resultsContainer.createEl('p', {
                text: '没有找到匹配的题目',
                cls: 'no-results'
            });
            return;
        }

        // 显示结果统计
        const statsDiv = this.resultsContainer.createEl('div', {
            cls: 'results-stats'
        });
        statsDiv.createEl('span', {
            text: `找到 ${this.filteredQuestions.length} 个题目`,
            cls: 'results-count'
        });

        // 显示题目列表
        this.filteredQuestions.forEach((question, index) => {
            const questionDiv = this.resultsContainer.createEl('div', {
                cls: 'question-item fade-out'
            });
            
            // 添加延迟进入效果，让题目依次出现
            setTimeout(() => {
                questionDiv.classList.remove('fade-out');
                questionDiv.classList.add('fade-in');
            }, index * 50); // 每个题目延迟50ms，创造波浪效果

            // 题目标题
            const titleDiv = questionDiv.createEl('div', {
                cls: 'question-title'
            });
            titleDiv.createEl('span', {
                text: `${index + 1}. ${question.file ? question.file.basename : '未知文件'}`,
                cls: 'question-number'
            });

            // 查看原题文件按钮
            const viewBtn = titleDiv.createEl('button', {
                text: '查看原题文件',
                cls: 'view-btn'
            });
            viewBtn.addEventListener('click', () => {
                if (question.file) {
                    this.app.workspace.openLinkText('', question.file.path);
                }
            });

            // 题目内容预览
            const contentDiv = questionDiv.createEl('div', {
                cls: 'question-content'
            });
            
            // 移除YAML frontmatter，显示纯内容
            let content = question.content;
            const yamlEndIndex = content.indexOf('---', 3);
            if (yamlEndIndex !== -1) {
                content = content.substring(yamlEndIndex + 3).trim();
            }
            
            // 不要截断内容，保持图片完整性
            // 如果内容太长，可以增加显示区域的高度

            const contentText = contentDiv.createEl('div', {
                cls: 'question-content-text'
            });
            
            // 使用MarkdownRenderer渲染内容，传入正确的文件路径
            MarkdownRenderer.renderMarkdown(content, contentText, question.file?.path || '', this.plugin);
            
            // 延迟处理图片，确保DOM完全渲染
            setTimeout(() => {
                // 检查原始内容中是否包含图片语法
                const hasImageSyntax = content.includes('![') || content.includes('![](Pasted');
                if (hasImageSyntax) {
                }
                
                const images = contentText.querySelectorAll('img');
                
                // 如果没有找到图片，尝试手动创建
                if (images.length === 0 && hasImageSyntax) {
                    const imageMatches = content.match(/!\[([^\]]*)\]\(([^)]+)\)/g);
                    if (imageMatches) {
                        imageMatches.forEach((match, index) => {
                            const altMatch = match.match(/!\[([^\]]*)\]/);
                            const srcMatch = match.match(/\(([^)]+)\)/);
                            if (altMatch && srcMatch) {
                                const img = document.createElement('img');
                                
                                // 修复图片路径
                                let imageSrc = srcMatch[1];
                                
                                // 处理不同类型的图片路径
                                if (imageSrc.includes('Pasted%20image')) {
                                    // 处理Pasted image格式
                                    const fileName = decodeURIComponent(imageSrc);
                                    
                                    // 使用Obsidian的API构建正确的图片路径
                                    if (question.file) {
                                        const vault = this.app.vault;
                                        const questionFolder = question.file.parent;
                                        
                                        // 构建Attachments文件夹的路径
                                        let attachmentsPath = '';
                                        if (questionFolder) {
                                            // 从题目文件所在文件夹向上查找Attachments
                                            let currentFolder = questionFolder;
                                            while (currentFolder && currentFolder.name !== 'Attachments') {
                                                const attachmentsFolder = currentFolder.children?.find(child => 
                                                    child.name === 'Attachments' && child.children
                                                );
                                                if (attachmentsFolder) {
                                                    attachmentsPath = attachmentsFolder.path;
                                                    break;
                                                }
                                                currentFolder = currentFolder.parent;
                                            }
                                        }
                                        
                                        if (attachmentsPath) {
                                            // 构建完整的图片路径
                                            const fullImagePath = `${attachmentsPath}/${fileName}`;
                                            
                                            // 检查文件是否存在
                                            const imageFile = vault.getAbstractFileByPath(fullImagePath);
                                            if (imageFile) {
                                                img.src = vault.getResourcePath(imageFile);
                                            } else {
                                                // 如果文件不存在，尝试相对路径
                                                img.src = `Attachments/${fileName}`;
                                            }
                                        } else {
                                            // 如果找不到Attachments文件夹，使用默认路径
                                            img.src = `Attachments/${fileName}`;
                                        }
                                    } else {
                                        // 如果没有文件信息，使用默认路径
                                        img.src = `Attachments/${fileName}`;
                                    }
                                } else if (imageSrc.startsWith('Attachments/')) {
                                    // 处理Attachments路径格式的图片
                                    
                                    if (question.file) {
                                        const vault = this.app.vault;
                                        const questionFolder = question.file.parent;
                                        
                                        // 构建完整的图片路径
                                        const fullImagePath = imageSrc;
                                        
                                        // 检查文件是否存在
                                        const imageFile = vault.getAbstractFileByPath(fullImagePath);
                                        if (imageFile) {
                                            img.src = vault.getResourcePath(imageFile);
                                        } else {
                                            // 如果文件不存在，尝试相对路径
                                            img.src = imageSrc;
                                        }
                                    } else {
                                        // 如果没有文件信息，使用相对路径
                                        img.src = imageSrc;
                                    }
                                } else {
                                    // 其他格式的图片，直接使用
                                    img.src = imageSrc;
                                }
                                
                                img.alt = altMatch[1];
                                img.style.maxWidth = '100%';
                                img.style.height = 'auto';
                                img.style.margin = '5px 0';
                                img.style.border = '1px solid var(--background-modifier-border)';
                                contentText.appendChild(img);
                            }
                        });
                    }
                }
                
                images.forEach((img, index) => {
                        src: img.src,
                        alt: img.alt,
                        naturalWidth: img.naturalWidth,
                        naturalHeight: img.naturalHeight
                    });
                    
                    // 设置图片样式
                    img.style.maxWidth = '100%';
                    img.style.height = 'auto';
                    img.style.margin = '5px 0';
                    img.style.border = '1px solid var(--background-modifier-border)';
                    
                    // 处理图片加载错误
                    img.onerror = function() {
                        console.error('图片加载失败:', img.src);
                        this.style.display = 'none';
                    };
                    
                    // 图片加载成功
                    img.onload = function() {
                    };
                });
            }, 100);
        });
    }

    addStyles() {
        const { contentEl } = this;
        
        const style = contentEl.createEl('style');
        style.textContent = `
            .query-container {
                padding: 10px;
                max-width: 100%;
                margin: 0;
                height: 100%;
                display: flex;
                flex-direction: column;
            }
            
            .query-title {
                text-align: left;
                color: var(--text-normal);
                margin-bottom: 10px;
                font-size: 18px;
                font-weight: normal;
                flex-shrink: 0;
            }
            
            .search-filter-section {
                background: transparent;
                padding: 5px;
                border: none;
                margin-bottom: 10px;
                flex-shrink: 0;
            }
            
            .search-filter-section.fixed {
                position: sticky;
                top: 0;
                background: var(--background-primary);
                z-index: 10;
                border-bottom: 1px solid var(--background-modifier-border);
                padding-bottom: 10px;
                margin-bottom: 15px;
            }
            
            .search-div {
                margin-bottom: 8px;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            
            .refresh-btn {
                padding: 4px 8px;
                background: var(--background-secondary);
                color: var(--text-normal);
                border: 1px solid var(--background-modifier-border);
                border-radius: 2px;
                cursor: pointer;
                font-size: 11px;
                white-space: nowrap;
            }
            
            .refresh-btn:hover {
                background: var(--background-modifier-hover);
            }
            
            .search-input {
                flex: 1;
                padding: 4px 6px;
                border: 1px solid var(--background-modifier-border);
                border-radius: 2px;
                font-size: 12px;
            }
            
            .filter-div {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 6px;
            }
            
            .filter-item {
                display: flex;
                flex-direction: column;
            }
            
            .filter-label {
                margin-bottom: 2px;
                font-weight: normal;
                color: var(--text-normal);
                font-size: 11px;
            }
            
            .filter-select {
                padding: 3px 4px;
                border: 1px solid var(--background-modifier-border);
                border-radius: 2px;
                background: var(--background-primary);
                color: var(--text-normal);
                font-size: 11px;
            }
            
            .results-container {
                margin-top: 10px;
                transition: opacity 0.3s ease-in-out;
                flex: 1;
                overflow-y: auto;
                max-height: calc(100vh - 200px);
                padding-right: 5px;
            }
            
            /* 自定义滚动条样式 */
            .results-container::-webkit-scrollbar {
                width: 8px;
            }
            
            .results-container::-webkit-scrollbar-track {
                background: var(--background-secondary);
                border-radius: 4px;
            }
            
            .results-container::-webkit-scrollbar-thumb {
                background: var(--background-modifier-border);
                border-radius: 4px;
            }
            
            .results-container::-webkit-scrollbar-thumb:hover {
                background: var(--background-modifier-border-hover);
            }
            
            .results-container.fade-out {
                opacity: 0.3;
            }
            
            .results-container.fade-in {
                opacity: 1;
            }
            
            .results-stats {
                margin-bottom: 10px;
                padding: 5px;
                background: transparent;
                border: none;
            }
            
            .results-count {
                font-weight: normal;
                color: var(--text-normal);
                font-size: 12px;
            }
            
            .question-item {
                background: transparent;
                border: 1px solid var(--background-modifier-border);
                border-radius: 2px;
                padding: 8px;
                margin-bottom: 8px;
                transition: all 0.2s ease-in-out;
                opacity: 1;
                transform: translateY(0);
            }
            
            .question-item.fade-out {
                opacity: 0;
                transform: translateY(-10px);
            }
            
            .question-item.fade-in {
                opacity: 1;
                transform: translateY(0);
            }
            
            .question-title {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 5px;
                padding-bottom: 5px;
                border-bottom: 1px solid var(--background-modifier-border);
            }
            
            .question-number {
                font-weight: normal;
                color: var(--text-normal);
                font-size: 12px;
            }
            
            .view-btn {
                padding: 2px 6px;
                background: var(--background-secondary);
                color: var(--text-normal);
                border: 1px solid var(--background-modifier-border);
                border-radius: 2px;
                cursor: pointer;
                font-size: 10px;
            }
            
            .question-content {
                color: var(--text-normal);
            }
            
            .question-content-text {
                margin-top: 5px;
                line-height: 1.3;
                font-size: 12px;
                max-height: 800px;
                overflow-y: auto;
            }
            
            .question-content-text img {
                max-width: 100%;
                height: auto;
                margin: 5px 0;
                border: 1px solid var(--background-modifier-border);
                border-radius: 2px;
                display: block;
            }
            
            .question-content-text p {
                margin: 3px 0;
            }
            
            .question-content-text h1,
            .question-content-text h2,
            .question-content-text h3,
            .question-content-text h4,
            .question-content-text h5,
            .question-content-text h6 {
                margin: 8px 0 3px 0;
                color: var(--text-normal);
                font-size: 12px;
            }
            
            .no-results {
                text-align: center;
                color: var(--text-muted);
                font-style: italic;
                padding: 20px;
                font-size: 12px;
            }
        `;
    }
}

// 自动组卷工具视图
class AutoExamGenerateView extends ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
        this.questions = [];
        this.examConfig = {
            knowledgePoints: [],
            difficultyRange: [30, 100],
            questionTypes: {
                'Multiple Choice': 0,
                'Calculate': 0,
                'Simple Answer': 0
            },
            totalQuestions: 0
        };
    }

    getViewType() {
        return 'auto-exam-generate';
    }

    getDisplayText() {
        return '小镇做题家 - 组卷工具 by Fan Zhiyi';
    }

    getIcon() {
        return 'file-text';
    }

    async onOpen() {
        const { contentEl } = this;
        contentEl.empty();
        
        this.addStyles();
        await this.loadQuestions();
        this.loadKnowledgePoints();
        this.renderInterface();
    }

    async loadQuestions() {
        try {
            const folders = this.plugin.settings.questionFolders || ['Questions', 'Questions BX', 'Questions CC'];
            this.questions = [];
            
            for (const folderName of folders) {
                const folder = this.app.vault.getAbstractFileByPath(folderName);
                if (folder && folder.children) {
                    for (const file of folder.children) {
                        if (file instanceof TFile && file.extension === 'md') {
                            try {
                                const content = await this.app.vault.read(file);
                                const question = this.parseQuestion(content, file);
                                if (question) {
                                    this.questions.push(question);
                                }
                            } catch (error) {
                            }
                        }
                    }
                }
            }
            
        } catch (error) {
            console.error('加载题目失败:', error);
            new Notice('❌ 加载题目失败');
        }
    }

    parseQuestion(content, file) {
        try {
            const lines = content.split('\n');
            let inYaml = false;
            let yamlContent = '';
            
            for (const line of lines) {
                if (line.trim() === '---') {
                    if (inYaml) {
                        break;
                    } else {
                        inYaml = true;
                        continue;
                    }
                }
                
                if (inYaml) {
                    yamlContent += line + '\n';
                }
            }
            
            if (!yamlContent.trim()) return null;
            
            const question = {
                file: file,
                content: content,
                type: '',
                knowledge: [],
                category: '',
                evaluation: '',
                rates: 0
            };
            
            const yamlLines = yamlContent.split('\n');
            
            let currentKey = '';
            let currentValues = [];
            
            for (let i = 0; i < yamlLines.length; i++) {
                const line = yamlLines[i];
                const trimmedLine = line.trim();
                
                if (trimmedLine.includes(':')) {
                    // 处理之前收集的值
                    if (currentKey && currentValues.length > 0) {
                        this.processYamlKey(question, currentKey, currentValues);
                        currentValues = [];
                    }
                    
                    // 开始新的键值对
                    const colonIndex = trimmedLine.indexOf(':');
                    currentKey = trimmedLine.substring(0, colonIndex).trim();
                    const value = trimmedLine.substring(colonIndex + 1).trim();
                    
                    if (value) {
                        currentValues.push(value);
                    }
                    
                } else if (trimmedLine.startsWith('-') && currentKey) {
                    // 数组项
                    const value = trimmedLine.substring(1).trim();
                    if (value) {
                        currentValues.push(value);
                    }
                } else if (trimmedLine && currentKey) {
                    // 单行值
                    currentValues.push(trimmedLine);
                }
            }
            
            // 处理最后一个键值对
            if (currentKey && currentValues.length > 0) {
                this.processYamlKey(question, currentKey, currentValues);
            }
            
            
            return question;
        } catch (error) {
            console.error('解析题目失败:', error);
            return null;
        }
    }

    processYamlKey(question, key, values) {
        
        if (key.toLowerCase().includes('type')) {
            question.type = values[0] || '';
        } else if (key.toLowerCase().includes('knowledge')) {
            question.knowledge = values.filter(v => v && v.trim());
        } else if (key.toLowerCase().includes('category')) {
            question.category = values[0] || '';
        } else if (key.toLowerCase().includes('evaluation')) {
            question.evaluation = values[0] || '';
        } else if (key.toLowerCase().includes('rates')) {
            question.rates = parseInt(values[0]) || 0;
        }
    }

    loadKnowledgePoints() {
        
        const knowledgeSet = new Set();
        this.questions.forEach((q, index) => {
            
            q.knowledge.forEach(k => {
                if (k && k.trim()) {
                    knowledgeSet.add(k.trim());
                } else {
                }
            });
        });
        
        
        this.examConfig.knowledgePoints = Array.from(knowledgeSet).sort((a, b) => {
            // 数字开头按数字排序，字母开头按字母排序
            const aNum = parseInt(a);
            const bNum = parseInt(b);
            if (!isNaN(aNum) && !isNaN(bNum)) {
                return aNum - bNum;
            }
            if (!isNaN(aNum)) return -1;
            if (!isNaN(bNum)) return 1;
            return a.localeCompare(b);
        });
        
    }

    renderInterface() {
        const { contentEl } = this;
        
        // 创建主容器
        const container = contentEl.createEl('div', {
            cls: 'exam-container'
        });

        // 标题
        container.createEl('h1', {
            text: '📝 小镇做题家 - 组卷工具 by Fan Zhiyi',
            cls: 'exam-title'
        });

        // 配置区域
        const configSection = container.createEl('div', {
            cls: 'config-section'
        });

        // 题目数量配置
        const countSection = configSection.createEl('div', { cls: 'count-section' });
        countSection.createEl('h3', { text: '题目数量配置', cls: 'section-title' });
        
        const countGrid = countSection.createEl('div', { cls: 'count-grid' });
        
        // 第一大题：选择题数量
        const mcDiv = countGrid.createEl('div', { cls: 'count-item' });
        mcDiv.createEl('label', { text: '选择题:', cls: 'count-label' });
        this.mcInput = mcDiv.createEl('input', {
            type: 'number',
            min: '0',
            value: '0',
            cls: 'count-input'
        });

        // 第二大题：填空题数量
        const fbDiv = countGrid.createEl('div', { cls: 'count-item' });
        fbDiv.createEl('label', { text: '填空题:', cls: 'count-label' });
        this.fbInput = fbDiv.createEl('input', {
            type: 'number',
            min: '0',
            value: '0',
            cls: 'count-input'
        });

        // 第三大题：简答题数量
        const saDiv = countGrid.createEl('div', { cls: 'count-item' });
        saDiv.createEl('label', { text: '简答题:', cls: 'count-label' });
        this.saInput = saDiv.createEl('input', {
            type: 'number',
            min: '0',
            value: '0',
            cls: 'count-input'
        });

        // 第四大题：计算题数量
        const calcDiv = countGrid.createEl('div', { cls: 'count-item' });
        calcDiv.createEl('label', { text: '计算题:', cls: 'count-label' });
        this.calcInput = calcDiv.createEl('input', {
            type: 'number',
            min: '0',
            value: '0',
            cls: 'count-input'
        });

        // 知识点选择
        const knowledgeSection = configSection.createEl('div', { cls: 'knowledge-section' });
        knowledgeSection.createEl('h3', { text: '知识点选择', cls: 'section-title' });
        
        const knowledgeHeader = knowledgeSection.createEl('div', { cls: 'knowledge-header' });
        knowledgeHeader.createEl('button', {
            text: '全选',
            cls: 'select-btn select-all-btn'
        }).addEventListener('click', () => this.selectAllKnowledge());
        
        knowledgeHeader.createEl('button', {
            text: '取消全选',
            cls: 'select-btn select-none-btn'
        }).addEventListener('click', () => this.selectNoneKnowledge());
        
        this.knowledgeContainer = knowledgeSection.createEl('div', { cls: 'knowledge-container' });

        // 难度范围已移除 - 使用快速难度模式即可

        // 快速难度模式
        const quickModeSection = configSection.createEl('div', { cls: 'quick-mode-section' });
        quickModeSection.createEl('h3', { text: '难度模式', cls: 'section-title' });
        
        const quickModeButtons = quickModeSection.createEl('div', { cls: 'quick-mode-buttons' });
        quickModeButtons.createEl('button', {
            text: '困难 (30-50)',
            cls: 'quick-mode-btn hard-btn'
        }).addEventListener('click', () => this.setQuickMode(30, 50));
        
        quickModeButtons.createEl('button', {
            text: '标准 (50-80)',
            cls: 'quick-mode-btn standard-btn'
        }).addEventListener('click', () => this.setQuickMode(50, 80));
        
        quickModeButtons.createEl('button', {
            text: '简单 (80-100)',
            cls: 'quick-mode-btn easy-btn'
        }).addEventListener('click', () => this.setQuickMode(80, 100));
        
        // 初始化默认选中标准模式
        this.examConfig.difficultyRange = [50, 80];
        setTimeout(() => {
            this.setQuickMode(50, 80);
        }, 100);

        // 输出模式已移除 - 默认同时输出试题卷和答案卷

        // 操作按钮
        const actionSection = container.createEl('div', { cls: 'action-section' });
        
        actionSection.createEl('button', {
            text: '🚀 组卷',
            cls: 'generate-btn'
        }).addEventListener('click', () => this.generateExam());
        
        actionSection.createEl('button', {
            text: '💾 保存',
            cls: 'save-template-btn'
        }).addEventListener('click', () => this.saveTemplate());
        
        actionSection.createEl('button', {
            text: '📋 加载',
            cls: 'load-template-btn'
        }).addEventListener('click', () => this.loadTemplate());

        // 渲染知识点选择器
        this.renderKnowledgeCheckboxes();
    }

    renderKnowledgeCheckboxes() {
        this.knowledgeContainer.empty();
        
        
        if (!this.examConfig.knowledgePoints || this.examConfig.knowledgePoints.length === 0) {
            this.knowledgeContainer.createEl('div', {
                text: '正在加载知识点...',
                cls: 'loading-hint'
            });
            return;
        }
        

        
        // 创建知识点网格容器
        const knowledgeGrid = this.knowledgeContainer.createEl('div', {
            cls: 'knowledge-grid'
        });
        
        // 初始化选中的知识点集合
        if (!this.examConfig.selectedKnowledge) {
            this.examConfig.selectedKnowledge = new Set();
        }
        
        // 渲染知识点复选框
        this.examConfig.knowledgePoints.forEach((knowledge, index) => {
            const checkboxDiv = knowledgeGrid.createEl('div', { cls: 'knowledge-checkbox' });
            const checkbox = checkboxDiv.createEl('input', {
                type: 'checkbox',
                id: `knowledge-${knowledge}`,
                value: knowledge
            });
            checkboxDiv.createEl('label', { text: knowledge, for: `knowledge-${knowledge}` });
            
            // 检查是否已选中
            if (this.examConfig.selectedKnowledge.has(knowledge)) {
                checkbox.checked = true;
            }
            
            checkbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.examConfig.selectedKnowledge.add(knowledge);
                } else {
                    this.examConfig.selectedKnowledge.delete(knowledge);
                }
            });
        });
        
        // 添加框选功能
        this.addBoxSelectFunctionality(knowledgeGrid);
        
    }
    
    // 添加框选功能
    addBoxSelectFunctionality(container) {
        let isSelecting = false;
        let startX = 0;
        let startY = 0;
        let selectionBox = null;
        let selectedCheckboxes = new Set();
        let hasMoved = false;
        
        
        // 鼠标按下事件
        container.addEventListener('mousedown', (e) => {
            
            // 如果点击的是复选框或其标签，不启动框选
            if (e.target.closest('.knowledge-checkbox')) {
                return;
            }
            
            // 如果点击的是按钮或其他交互元素，不启动框选
            if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) {
                return;
            }
            
            isSelecting = true;
            hasMoved = false;
            startX = e.clientX;
            startY = e.clientY;
            
            // 创建选择框
            selectionBox = document.createElement('div');
            selectionBox.className = 'selection-box';
            selectionBox.style.position = 'fixed';
            selectionBox.style.border = '2px dashed var(--text-accent)';
            selectionBox.style.backgroundColor = 'rgba(100, 149, 237, 0.2)';
            selectionBox.style.pointerEvents = 'none';
            selectionBox.style.zIndex = '1000';
            document.body.appendChild(selectionBox);
            
            // 记录当前选中的复选框
            selectedCheckboxes.clear();
            container.querySelectorAll('input[type="checkbox"]:checked').forEach(checkbox => {
                selectedCheckboxes.add(checkbox);
            });
            
            // 添加鼠标样式
            container.style.cursor = 'crosshair';
            
            // 添加框选提示
            if (!container.querySelector('.box-select-tip')) {
                const tip = container.createEl('div', {
                    text: '正在框选... 拖拽鼠标选择知识点',
                    cls: 'box-select-tip'
                });
                tip.style.position = 'absolute';
                tip.style.top = '10px';
                tip.style.left = '10px';
                tip.style.background = 'var(--text-accent)';
                tip.style.color = 'white';
                tip.style.padding = '5px 10px';
                tip.style.borderRadius = '4px';
                tip.style.fontSize = '11px';
                tip.style.zIndex = '1001';
                tip.style.pointerEvents = 'none';
            }
            
            // 高亮显示框选区域
            container.style.outline = '2px solid var(--text-accent)';
            container.style.outlineOffset = '2px';
        });
        
        // 鼠标移动事件
        document.addEventListener('mousemove', (e) => {
            if (!isSelecting || !selectionBox) return;
            
            const currentX = e.clientX;
            const currentY = e.clientY;
            const deltaX = Math.abs(currentX - startX);
            const deltaY = Math.abs(currentY - startY);
            
            // 只有移动超过5px才开始显示选择框
            if (deltaX > 5 || deltaY > 5) {
                hasMoved = true;
                
                const left = Math.min(startX, currentX);
                const top = Math.min(startY, currentY);
                const width = Math.abs(currentX - startX);
                const height = Math.abs(currentY - startY);
                
                selectionBox.style.left = left + 'px';
                selectionBox.style.top = top + 'px';
                selectionBox.style.width = width + 'px';
                selectionBox.style.height = height + 'px';
                
            }
        });
        
        // 鼠标释放事件
        document.addEventListener('mouseup', (e) => {
            if (!isSelecting || !selectionBox) return;
            
            isSelecting = false;
            document.body.removeChild(selectionBox);
            selectionBox = null;
            
            // 恢复鼠标样式
            container.style.cursor = '';
            
            // 移除框选提示
            const tip = container.querySelector('.box-select-tip');
            if (tip) {
                tip.remove();
            }
            
            // 移除高亮效果
            container.style.outline = '';
            container.style.outlineOffset = '';
            
            // 只有真正移动过才处理选择
            if (!hasMoved) {
                return;
            }
            
            // 获取选择框范围内的复选框
            const checkboxes = container.querySelectorAll('input[type="checkbox"]');
            let selectedCount = 0;
            
            checkboxes.forEach(checkbox => {
                const rect = checkbox.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                
                // 检查复选框中心是否在选择框内
                if (centerX >= Math.min(startX, e.clientX) && 
                    centerX <= Math.max(startX, e.clientX) &&
                    centerY >= Math.min(startY, e.clientY) && 
                    centerY <= Math.max(startY, e.clientY)) {
                    
                    // 切换复选框状态
                    checkbox.checked = !checkbox.checked;
                    checkbox.dispatchEvent(new Event('change'));
                    selectedCount++;
                }
            });
            
            
            // 显示选择结果
            if (selectedCount > 0) {
                new Notice(`✅ 框选完成，选中了 ${selectedCount} 个知识点`);
            }
        });
        
        // 添加键盘ESC键取消框选
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isSelecting) {
                isSelecting = false;
                if (selectionBox) {
                    document.body.removeChild(selectionBox);
                    selectionBox = null;
                }
                container.style.cursor = '';
                
                // 移除框选提示
                const tip = container.querySelector('.box-select-tip');
                if (tip) {
                    tip.remove();
                }
                
                // 移除高亮效果
                container.style.outline = '';
                container.style.outlineOffset = '';
            }
        });
    }

    selectAllKnowledge() {
        this.knowledgeContainer.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = true;
            this.examConfig.selectedKnowledge.add(checkbox.value);
        });
    }

    selectNoneKnowledge() {
        this.knowledgeContainer.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = false;
            this.examConfig.selectedKnowledge.delete(checkbox.value);
        });
    }

    setQuickMode(min, max) {
        // 直接设置难度范围
        this.examConfig.difficultyRange = [min, max];
        
        // 移除所有按钮的选中状态
        document.querySelectorAll('.quick-mode-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        // 给当前选中的按钮添加选中状态
        let targetButton = null;
        if (min === 30 && max === 50) {
            targetButton = document.querySelector('.hard-btn');
        } else if (min === 50 && max === 80) {
            targetButton = document.querySelector('.standard-btn');
        } else if (min === 80 && max === 100) {
            targetButton = document.querySelector('.easy-btn');
        }
        
        if (targetButton) {
            targetButton.classList.add('selected');
        }
    }

    async generateExam() {
        try {
            // 获取配置
            const config = this.getExamConfig();
            if (!this.validateConfig(config)) {
                return;
            }

            // 筛选题目
            const selectedQuestions = this.selectQuestions(config);
            if (selectedQuestions.length === 0) {
                new Notice('❌ 没有找到符合条件的题目');
                return;
            }

            // 生成试卷
            await this.createExamFiles(selectedQuestions, config);
            
            new Notice('✅ 试卷生成成功！');
        } catch (error) {
            console.error('组卷失败:', error);
            new Notice('❌ 组卷失败: ' + error.message);
        }
    }

    getExamConfig() {
        return {
            multipleChoice: parseInt(this.mcInput.value) || 0,
            fillingBlanks: parseInt(this.fbInput.value) || 0,
            simpleAnswer: parseInt(this.saInput.value) || 0,
            calculate: parseInt(this.calcInput.value) || 0,
            knowledgePoints: Array.from(this.examConfig.selectedKnowledge || []),
            difficultyRange: this.examConfig.difficultyRange || [30, 100], // 使用快速模式设置的难度范围
            outputMode: 'both' // 默认同时输出试题卷和答案卷
        };
    }

    validateConfig(config) {
        const total = config.multipleChoice + config.calculate + config.simpleAnswer;
        if (total === 0) {
            new Notice('❌ 请至少选择一种题型');
            return false;
        }
        
        if (config.knowledgePoints.length === 0) {
            new Notice('❌ 请至少选择一个知识点');
            return false;
        }
        
        if (config.difficultyRange[0] >= config.difficultyRange[1]) {
            new Notice('❌ 难度范围设置错误');
            return false;
        }
        
        return true;
    }

    selectQuestions(config) {
        let selectedQuestions = [];
        const usedQuestionIds = new Set(); // 记录已使用的题目ID
        
        
        // 按题型筛选并按知识点排序，避免重复
        // 第一大题：选择题
        if (config.multipleChoice > 0) {
            
            const mcQuestions = this.questions.filter(q => 
                (q.type.toLowerCase().includes('multiple') || 
                q.type.toLowerCase().includes('选择')) &&
                !usedQuestionIds.has(this.getQuestionId(q)) // 避免重复
            );
            
            const mcFiltered = mcQuestions.filter(q => 
                config.knowledgePoints.some(kp => q.knowledge.includes(kp)) &&
                q.rates >= config.difficultyRange[0] && 
                q.rates <= config.difficultyRange[1]
            );
            
            // 按知识点排序，不随机
            const sortedMcQuestions = this.sortQuestionsByKnowledge(mcFiltered);
            const selectedMc = sortedMcQuestions.slice(0, config.multipleChoice);
            
            // 记录已使用的题目ID
            selectedMc.forEach(q => usedQuestionIds.add(this.getQuestionId(q)));
            selectedQuestions.push(...selectedMc);
        }
        
        // 第二大题：填空题
        if (config.fillingBlanks > 0) {
            
            const fbQuestions = this.questions.filter(q => 
                (q.type.toLowerCase().includes('filling') || 
                q.type.toLowerCase().includes('blank') ||
                q.type.toLowerCase().includes('填空')) &&
                !usedQuestionIds.has(this.getQuestionId(q)) // 避免重复
            );
            
            const fbFiltered = fbQuestions.filter(q => 
                config.knowledgePoints.some(kp => q.knowledge.includes(kp)) &&
                q.rates >= config.difficultyRange[0] && 
                q.rates <= config.difficultyRange[1]
            );
            
            // 按知识点排序，不随机
            const sortedFbQuestions = this.sortQuestionsByKnowledge(fbFiltered);
            const selectedFb = sortedFbQuestions.slice(0, config.fillingBlanks);
            
            // 记录已使用的题目ID
            selectedFb.forEach(q => usedQuestionIds.add(this.getQuestionId(q)));
            selectedQuestions.push(...selectedFb);
        }
        
        // 第三大题：简答题
        if (config.simpleAnswer > 0) {
            
            // 调试：显示所有题目的题型
            
            const saQuestions = this.questions.filter(q => 
                (q.type.toLowerCase().includes('simple') || 
                q.type.toLowerCase().includes('简答') ||
                q.type.toLowerCase().includes('short') ||
                q.type.toLowerCase().includes('short answer')) &&
                !usedQuestionIds.has(this.getQuestionId(q)) // 避免重复
            );
            
            const saFiltered = saQuestions.filter(q => 
                config.knowledgePoints.some(kp => q.knowledge.includes(kp)) &&
                q.rates >= config.difficultyRange[0] && 
                q.rates <= config.difficultyRange[1]
            );
            
            // 按知识点排序，不随机
            const sortedSaQuestions = this.sortQuestionsByKnowledge(saFiltered);
            const selectedSa = sortedSaQuestions.slice(0, config.simpleAnswer);
            
            // 记录已使用的题目ID
            selectedSa.forEach(q => usedQuestionIds.add(this.getQuestionId(q)));
            selectedQuestions.push(...selectedSa);
        }
        
        // 第四大题：计算题
        if (config.calculate > 0) {
            
            const calcQuestions = this.questions.filter(q => 
                (q.type.toLowerCase().includes('calculate') || 
                q.type.toLowerCase().includes('计算')) &&
                !usedQuestionIds.has(this.getQuestionId(q)) // 避免重复
            );
            
            const calcFiltered = calcQuestions.filter(q => 
                config.knowledgePoints.some(kp => q.knowledge.includes(kp)) &&
                q.rates >= config.difficultyRange[0] && 
                q.rates <= config.difficultyRange[1]
            );
            
            // 按知识点排序，不随机
            const sortedCalcQuestions = this.sortQuestionsByKnowledge(calcFiltered);
            const selectedCalc = sortedCalcQuestions.slice(0, config.calculate);
            
            // 记录已使用的题目ID
            selectedCalc.forEach(q => usedQuestionIds.add(this.getQuestionId(q)));
            selectedQuestions.push(...selectedCalc);
        }
        
            file: q.file?.name,
            type: q.type,
            knowledge: q.knowledge,
            rates: q.rates,
            id: this.getQuestionId(q)
        })));
        
        return selectedQuestions;
    }

    getQuestionId(question) {
        // 生成题目的唯一标识符
        // 优先使用文件路径，如果没有则使用内容哈希
        if (question.file && question.file.path) {
            return question.file.path;
        }
        
        // 如果没有文件路径，使用内容的前100个字符作为标识
        const contentPreview = question.content.substring(0, 100);
        return `content_${this.hashString(contentPreview)}`;
    }
    
    hashString(str) {
        // 简单的字符串哈希函数
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // 转换为32位整数
        }
        return Math.abs(hash);
    }
    
    sortQuestionsByKnowledge(questions) {
        return questions.sort((a, b) => {
            // 获取每个题目的第一个知识点进行排序
            const aKnowledge = a.knowledge[0] || '';
            const bKnowledge = b.knowledge[0] || '';
            
            // 尝试解析数字
            const aNum = parseInt(aKnowledge);
            const bNum = parseInt(bKnowledge);
            
            // 如果都是数字，按数字大小排序
            if (!isNaN(aNum) && !isNaN(bNum)) {
                return aNum - bNum;
            }
            
            // 如果只有a是数字，a排在前面
            if (!isNaN(aNum) && isNaN(bNum)) {
                return -1;
            }
            
            // 如果只有b是数字，b排在前面
            if (isNaN(aNum) && !isNaN(bNum)) {
                return 1;
            }
            
            // 如果都不是数字，按字母顺序排序
            return aKnowledge.localeCompare(bKnowledge);
        });
    }

    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    async createExamFiles(questions, config) {
        try {
            // 确保Exam文件夹存在
            let examFolder = this.app.vault.getAbstractFileByPath('Exam');
            if (!examFolder) {
                examFolder = await this.app.vault.createFolder('Exam');
            }
            
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            const examName = `试卷_${timestamp}`;
            
            // 生成试题卷
            const examContent = this.generateExamContent(questions, false);
            const examFile = await this.app.vault.create(
                `Exam/${examName}.md`,
                examContent
            );
            
            // 生成答案卷
            const answerContent = this.generateExamContent(questions, true);
            const answerFile = await this.app.vault.create(
                `Exam/${examName}_答案.md`,
                answerContent
            );
            
            
        } catch (error) {
            console.error('创建试卷文件失败:', error);
            throw new Error('创建试卷文件失败: ' + error.message);
        }
    }

    generateExamContent(questions, includeAnswers) {
        let content = `# ${includeAnswers ? '答案卷' : '试题卷'}\n\n`;
        content += `**生成时间**: ${new Date().toLocaleString()}\n`;
        content += `**题目数量**: ${questions.length}\n\n`;
        
        let currentQuestionNumber = 1;
        let currentType = '';
        
        questions.forEach((question, index) => {
            // 检查题型变化，添加题型分组标题
            const questionType = this.getQuestionType(question);
            if (questionType !== currentType) {
                currentType = questionType;
                content += `## ${this.getTypeDisplayName(questionType)}\n\n`;
            }
            
            // 提取题目内容（去除YAML frontmatter）
            let questionContent = question.content;
            const yamlEndIndex = questionContent.indexOf('---', 3);
            if (yamlEndIndex !== -1) {
                questionContent = questionContent.substring(yamlEndIndex + 3);
            }
            
            // 根据是否包含答案来决定提取内容
            if (includeAnswers) {
                // 答案卷：提取完整内容（包括answer和rates）
                const contentIndex = questionContent.indexOf('content:');
                if (contentIndex !== -1) {
                    // 提取content:后面的所有内容
                    questionContent = questionContent.substring(contentIndex + 8);
                }
                // 保留answer:和rates:标记
            } else {
                // 试题卷：只提取题目内容，不包含answer和rates
                const contentIndex = questionContent.indexOf('content:');
                if (contentIndex !== -1) {
                    const answerIndex = questionContent.indexOf('answer:');
                    if (answerIndex !== -1) {
                        // 提取content:和answer:之间的内容
                        questionContent = questionContent.substring(contentIndex + 8, answerIndex);
                    } else {
                        // 如果没有answer:，查找rates:作为结束点
                        const ratesIndex = questionContent.indexOf('rates:');
                        if (ratesIndex !== -1) {
                            questionContent = questionContent.substring(contentIndex + 8, ratesIndex);
                        } else {
                            // 提取content:后面的内容
                            questionContent = questionContent.substring(contentIndex + 8);
                        }
                    }
                }
                // 删除所有content:相关的标记
                questionContent = questionContent.replace(/content:\s*/g, '');
            }
            
            // 格式化题目
            content += `**${currentQuestionNumber}.** ${questionContent.trim()}\n\n`;
            currentQuestionNumber++;
        });
        
        return content;
    }
    
    getQuestionType(question) {
        const type = question.type.toLowerCase();
        if (type.includes('multiple') || type.includes('选择')) {
            return 'multiple';
        } else if (type.includes('filling') || type.includes('blank') || type.includes('填空')) {
            return 'filling';
        } else if (type.includes('simple') || type.includes('简答') || type.includes('short') || type.includes('short answer')) {
            return 'simple';
        } else if (type.includes('calculate') || type.includes('计算')) {
            return 'calculate';
        } else {
            return 'other';
        }
    }
    
    getTypeDisplayName(type) {
        switch (type) {
            case 'multiple': return '一、选择题';
            case 'filling': return '二、填空题';
            case 'simple': return '三、简答题';
            case 'calculate': return '四、计算题';
            default: return '五、其他题型';
        }
    }

    saveTemplate() {
        const template = {
            multipleChoice: parseInt(this.mcInput.value) || 0,
            fillingBlanks: parseInt(this.fbInput.value) || 0,
            simpleAnswer: parseInt(this.saInput.value) || 0,
            calculate: parseInt(this.calcInput.value) || 0,
            knowledgePoints: Array.from(this.examConfig.selectedKnowledge || [])
        };
        
        localStorage.setItem('examTemplate', JSON.stringify(template));
        new Notice('✅ 模板保存成功！');
    }

    loadTemplate() {
        const templateStr = localStorage.getItem('examTemplate');
        if (templateStr) {
            try {
                const template = JSON.parse(templateStr);
                
                this.mcInput.value = template.multipleChoice || 0;
                this.fbInput.value = template.fillingBlanks || 0;
                this.saInput.value = template.simpleAnswer || 0;
                this.calcInput.value = template.calculate || 0;
                
                // 恢复知识点选择
                if (template.knowledgePoints) {
                    this.examConfig.selectedKnowledge = new Set(template.knowledgePoints);
                    this.renderKnowledgeCheckboxes();
                }
                
                new Notice('✅ 模板加载成功！');
            } catch (error) {
                new Notice('❌ 模板加载失败');
            }
        } else {
            new Notice('❌ 没有找到保存的模板');
        }
    }

    addStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .exam-container {
                padding: 15px;
                max-width: 1200px;
                margin: 0 auto;
            }
            
            .exam-title {
                text-align: center;
                margin-bottom: 20px;
                color: var(--text-normal);
                font-size: 18px;
            }
            
            .config-section {
                background: var(--background-secondary);
                border-radius: 8px;
                padding: 20px;
                margin-bottom: 20px;
            }
            
            .section-title {
                margin: 0 0 15px 0;
                color: var(--text-normal);
                font-size: 14px;
                border-bottom: 1px solid var(--background-modifier-border);
                padding-bottom: 5px;
            }
            
            .count-section {
                margin-bottom: 20px;
            }
            
            .count-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 12px;
            }
            
            .count-item {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            
            .count-label {
                font-size: 12px;
                color: var(--text-normal);
            }
            
            .count-input {
                padding: 6px;
                border: 1px solid var(--background-modifier-border);
                border-radius: 4px;
                font-size: 12px;
                background: var(--background-primary);
                color: var(--text-normal);
            }
            
            .knowledge-section {
                margin-bottom: 20px;
            }
            
            .knowledge-header {
                display: flex;
                gap: 10px;
                margin-bottom: 15px;
            }
            
            .select-btn {
                padding: 6px 12px;
                border: 1px solid var(--background-modifier-border);
                border-radius: 4px;
                background: var(--background-primary);
                color: var(--text-normal);
                cursor: pointer;
                font-size: 11px;
            }
            
            .select-btn:hover {
                background: var(--background-modifier-hover);
            }
            
            .knowledge-container {
                border: 1px solid var(--background-modifier-border);
                border-radius: 4px;
                padding: 8px;
                background: var(--background-primary);
                max-height: 400px;
                overflow-y: auto;
                width: 100%;
                position: relative;
            }
            
            .knowledge-container::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 25px;
                background: transparent;
                z-index: 1;
                pointer-events: none;
            }
            
            /* 为第一行添加专门的框选触发区域 */
            .knowledge-grid::after {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 35px;
                background: transparent;
                z-index: 2;
                pointer-events: none;
            }
            

            

            
            .knowledge-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
                gap: 3px;
                position: relative;
                user-select: none;
                width: 100%;
                padding-top: 5px;
            }
            
            .knowledge-checkbox {
                display: flex;
                align-items: center;
                gap: 2px;
                font-size: 10px;
                padding: 2px 4px;
                border: 1px solid transparent;
                border-radius: 2px;
                transition: all 0.2s ease;
                cursor: pointer;
                min-width: 0;
            }
            
            .knowledge-checkbox:hover {
                background: var(--background-secondary);
                border-color: var(--background-modifier-border);
            }
            
            .knowledge-checkbox input[type="checkbox"] {
                margin: 0;
                cursor: pointer;
            }
            
            .knowledge-checkbox label {
                color: var(--text-normal);
                cursor: pointer;
                flex: 1;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                min-width: 0;
                font-size: 10px;
            }
            
            .loading-hint {
                text-align: center;
                color: var(--text-muted);
                font-style: italic;
                padding: 20px;
                font-size: 12px;
            }
            
            /* 难度范围相关CSS已移除 */
            
            /* 当前模式显示样式已移除 */
            
            .quick-mode-section {
                margin-bottom: 20px;
            }
            
            .quick-mode-buttons {
                display: flex;
                gap: 8px;
            }
            
            .quick-mode-btn {
                padding: 8px 12px;
                border: 1px solid var(--background-modifier-border);
                border-radius: 4px;
                background: var(--background-primary);
                color: var(--text-normal);
                cursor: pointer;
                font-size: 11px;
                transition: all 0.2s ease;
            }
            
            .quick-mode-btn:hover {
                background: var(--background-modifier-hover);
            }
            
            .quick-mode-btn.selected {
                background: var(--text-accent);
                color: white;
                border-color: var(--text-accent);
                font-weight: 500;
            }
            
            .easy-btn {
                border-color: #4caf50;
            }
            
            .standard-btn {
                border-color: #ff9800;
            }
            
            .hard-btn {
                border-color: #f44336;
            }
            
            .output-section {
                margin-bottom: 25px;
            }
            
            .output-mode {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            
            .output-mode input[type="radio"] {
                margin: 0;
            }
            
            .output-mode label {
                font-size: 12px;
                color: var(--text-normal);
                cursor: pointer;
            }
            
            .action-section {
                display: flex;
                gap: 12px;
                justify-content: center;
            }
            
            .generate-btn,
            .save-template-btn,
            .load-template-btn {
                padding: 12px 20px;
                border: none;
                border-radius: 6px;
                cursor: pointer;
                font-size: 13px;
                font-weight: 500;
            }
            
            .generate-btn {
                background: #4caf50;
                color: white;
            }
            
            .generate-btn:hover {
                background: #45a049;
            }
            
            .save-template-btn {
                background: #2196f3;
                color: white;
            }
            
            .save-template-btn:hover {
                background: #1976d2;
            }
            
            .load-template-btn {
                background: #ff9800;
                color: white;
            }
            
            .load-template-btn:hover {
                background: #f57c00;
            }
        `;
        
        document.head.appendChild(style);
    }
}

// 主插件类
class QuestionBankPlugin extends Plugin {
    async onload() {
        
        // 加载设置
        this.settings = Object.assign({
            questionFolders: ['Questions', 'Questions BX', 'Questions CC']
        }, await this.loadData());
        
        // 注册视图
        this.registerView(
            'question-bank-query',
            (leaf) => new QuestionBankQueryView(leaf, this)
        );
        
        this.registerView(
            'auto-exam-generate',
            (leaf) => new AutoExamGenerateView(leaf, this)
        );
        
        // 添加命令
        this.addCommand({
            id: 'open-query-tool',
            name: '小镇做题家-查询工具 by Fan Zhiyi',
            callback: () => this.activateView('question-bank-query')
        });
        
        this.addCommand({
            id: 'open-exam-tool',
            name: '小镇做题家-组卷工具 by Fan Zhiyi',
            callback: () => this.activateView('auto-exam-generate')
        });
        
        // 自动刷新功能已移除，只保留手动刷新
    }
    
    async onunload() {
    }
    
    async activateView(viewType) {
        const { workspace } = this.app;
        
        let leaf = workspace.getLeavesOfType(viewType)[0];
        
        if (!leaf) {
            leaf = workspace.getRightLeaf(false);
            await leaf.setViewState({
                type: viewType,
                active: true,
            });
        }
        
        workspace.revealLeaf(leaf);
    }
}

module.exports = QuestionBankPlugin;
