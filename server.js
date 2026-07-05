const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Data directory
const DATA_DIR = path.join(__dirname, 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper: Read Markdown file
function readMarkdownFile(filename) {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, '', 'utf8');
    return '';
  }
  return fs.readFileSync(filePath, 'utf8');
}

// Helper: Write Markdown file
function writeMarkdownFile(filename, content) {
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, content, 'utf8');
}

// Helper: Parse Markdown table to JSON array
function parseMarkdownTable(markdown, section) {
  const lines = markdown.split('\n');
  const result = [];
  let inSection = false;
  let headers = [];

  for (const line of lines) {
    const trimmed = line.trim();

    // Check for section header
    if (trimmed.startsWith('## ') && trimmed.slice(3).trim() === section) {
      inSection = true;
      headers = [];
      continue;
    }

    // Check for next section (stop parsing)
    if (inSection && trimmed.startsWith('## ')) {
      break;
    }

    // Parse headers
    if (inSection && trimmed.startsWith('|') && headers.length === 0) {
      headers = trimmed.split('|').filter(h => h.trim()).map(h => h.trim());
      continue;
    }

    // Skip separator line
    if (inSection && trimmed.startsWith('|--')) {
      continue;
    }

    // Parse data rows
    if (inSection && trimmed.startsWith('|') && headers.length > 0) {
      const values = trimmed.split('|').filter(v => v.trim()).map(v => v.trim());
      const obj = {};
      headers.forEach((header, i) => {
        obj[header] = values[i] || '';
      });
      result.push(obj);
    }
  }

  return result;
}

// Helper: Generate Markdown table from JSON array
function generateMarkdownTable(section, headers, data) {
  let md = `## ${section}\n\n`;
  md += '| ' + headers.join(' | ') + ' |\n';
  md += '| ' + headers.map(() => '---').join(' | ') + ' |\n';

  for (const item of data) {
    const values = headers.map(h => item[h] || '');
    md += '| ' + values.join(' | ') + ' |\n';
  }

  return md + '\n';
}

// Helper: Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ============ ERROR BOOK API ============

// GET /api/error-book - Read error book
app.get('/api/error-book', (req, res) => {
  try {
    const markdown = readMarkdownFile('error-book.md');
    const type = req.query.type;

    if (type) {
      const sectionMap = {
        'letter': '字母',
        'number': '数字',
        'pinyin': '拼音',
        'word': '单词'
      };
      const section = sectionMap[type] || type;
      const data = parseMarkdownTable(markdown, section);
      res.json({ success: true, data });
    } else {
      // Return all sections
      const result = {
        letters: parseMarkdownTable(markdown, '字母'),
        numbers: parseMarkdownTable(markdown, '数字'),
        pinyin: parseMarkdownTable(markdown, '拼音'),
        words: parseMarkdownTable(markdown, '单词')
      };
      res.json({ success: true, data: result });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/error-book - Add or update error record
app.post('/api/error-book', (req, res) => {
  try {
    const { type, content, translation, source } = req.body;

    if (!type || !content) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const sectionMap = {
      'letter': '字母',
      'number': '数字',
      'pinyin': '拼音',
      'word': '单词'
    };
    const section = sectionMap[type] || type;
    const markdown = readMarkdownFile('error-book.md');

    // Parse existing data
    const existingData = parseMarkdownTable(markdown, section);

    // Find existing record
    const existingIndex = existingData.findIndex(item => item['内容'] === content);

    const now = new Date().toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    if (existingIndex >= 0) {
      // Update existing record
      const existing = existingData[existingIndex];
      existingData[existingIndex] = {
        ...existing,
        '错误次数': (parseInt(existing['错误次数']) || 0) + 1,
        '最近错误时间': now,
        '来源': source || existing['来源'] || ''
      };
    } else {
      // Add new record
      const newRecord = {
        '内容': content,
        '错误次数': '1',
        '正确次数': '0',
        '最近错误时间': now,
        '来源': source || ''
      };
      if (translation && (type === 'pinyin' || type === 'word')) {
        newRecord['翻译'] = translation;
        // Reorder headers for pinyin/word sections
        const reordered = {};
        reordered['内容'] = newRecord['内容'];
        reordered['翻译'] = newRecord['翻译'];
        reordered['错误次数'] = newRecord['错误次数'];
        reordered['正确次数'] = newRecord['正确次数'];
        reordered['最近错误时间'] = newRecord['最近错误时间'];
        reordered['来源'] = newRecord['来源'];
        existingData.push(reordered);
      } else {
        existingData.push(newRecord);
      }
    }

    // Rebuild markdown
    const sections = ['字母', '数字', '拼音', '单词'];
    const headersMap = {
      '字母': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
      '数字': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
      '拼音': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源'],
      '单词': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源']
    };

    let newMarkdown = '# 错题本\n\n';

    for (const sec of sections) {
      let data;
      if (sec === section) {
        data = existingData;
      } else {
        data = parseMarkdownTable(markdown, sec);
      }
      newMarkdown += generateMarkdownTable(sec, headersMap[sec], data);
    }

    writeMarkdownFile('error-book.md', newMarkdown);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/error-book/correct - Record correct answer
app.post('/api/error-book/correct', (req, res) => {
  try {
    const { type, content } = req.body;

    if (!type || !content) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const sectionMap = {
      'letter': '字母',
      'number': '数字',
      'pinyin': '拼音',
      'word': '单词'
    };
    const section = sectionMap[type] || type;
    const markdown = readMarkdownFile('error-book.md');
    const existingData = parseMarkdownTable(markdown, section);
    const existingIndex = existingData.findIndex(item => item['内容'] === content);

    if (existingIndex >= 0) {
      const existing = existingData[existingIndex];
      existingData[existingIndex] = {
        ...existing,
        '正确次数': (parseInt(existing['正确次数']) || 0) + 1
      };

      // Rebuild markdown
      const sections = ['字母', '数字', '拼音', '单词'];
      const headersMap = {
        '字母': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
        '数字': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
        '拼音': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源'],
        '单词': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源']
      };

      let newMarkdown = '# 错题本\n\n';
      for (const sec of sections) {
        const data = sec === section ? existingData : parseMarkdownTable(markdown, sec);
        newMarkdown += generateMarkdownTable(sec, headersMap[sec], data);
      }

      writeMarkdownFile('error-book.md', newMarkdown);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/error-book/:type/:content - Delete error record
app.delete('/api/error-book/:type/:content', (req, res) => {
  try {
    const { type, content } = req.params;

    const sectionMap = {
      'letter': '字母',
      'number': '数字',
      'pinyin': '拼音',
      'word': '单词'
    };
    const section = sectionMap[type] || type;
    const markdown = readMarkdownFile('error-book.md');
    const existingData = parseMarkdownTable(markdown, section);
    const filteredData = existingData.filter(item => item['内容'] !== content);

    // Rebuild markdown
    const sections = ['字母', '数字', '拼音', '单词'];
    const headersMap = {
      '字母': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
      '数字': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
      '拼音': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源'],
      '单词': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源']
    };

    let newMarkdown = '# 错题本\n\n';
    for (const sec of sections) {
      const data = sec === section ? filteredData : parseMarkdownTable(markdown, sec);
      newMarkdown += generateMarkdownTable(sec, headersMap[sec], data);
    }

    writeMarkdownFile('error-book.md', newMarkdown);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/error-book/clear-mastered - Clear mastered items
app.post('/api/error-book/clear-mastered', (req, res) => {
  try {
    const markdown = readMarkdownFile('error-book.md');
    const sections = ['字母', '数字', '拼音', '单词'];
    const headersMap = {
      '字母': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
      '数字': ['内容', '错误次数', '正确次数', '最近错误时间', '来源'],
      '拼音': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源'],
      '单词': ['内容', '翻译', '错误次数', '正确次数', '最近错误时间', '来源']
    };

    let newMarkdown = '# 错题本\n\n';

    for (const section of sections) {
      const data = parseMarkdownTable(markdown, section);
      // Keep items where correctCount < 3
      const filteredData = data.filter(item => {
        const correctCount = parseInt(item['正确次数']) || 0;
        return correctCount < 3;
      });
      newMarkdown += generateMarkdownTable(section, headersMap[section], filteredData);
    }

    writeMarkdownFile('error-book.md', newMarkdown);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============ SCORES API ============

// GET /api/scores - Read scores
app.get('/api/scores', (req, res) => {
  try {
    const markdown = readMarkdownFile('scores.md');
    const module = req.query.module;

    if (module) {
      const sectionMap = {
        'letters': '字母练习',
        'numbers': '数字练习',
        'pinyin': '拼音练习',
        'words': '单词练习',
        'game-drop': '掉落游戏',
        'game-plane': '射击游戏'
      };
      const section = sectionMap[module] || module;
      const data = parseMarkdownTable(markdown, section);
      res.json({ success: true, data });
    } else {
      // Return all sections
      const result = {
        'letters': parseMarkdownTable(markdown, '字母练习'),
        'numbers': parseMarkdownTable(markdown, '数字练习'),
        'pinyin': parseMarkdownTable(markdown, '拼音练习'),
        'words': parseMarkdownTable(markdown, '单词练习'),
        'game-drop': parseMarkdownTable(markdown, '掉落游戏'),
        'game-plane': parseMarkdownTable(markdown, '射击游戏')
      };
      res.json({ success: true, data: result });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/scores - Add score record
app.post('/api/scores', (req, res) => {
  try {
    const { module, score, duration, correctCount, errorCount, accuracy, difficulty } = req.body;

    if (!module) {
      return res.status(400).json({ success: false, error: 'Missing module field' });
    }

    const sectionMap = {
      'letters': '字母练习',
      'numbers': '数字练习',
      'pinyin': '拼音练习',
      'words': '单词练习',
      'game-drop': '掉落游戏',
      'game-plane': '射击游戏'
    };
    const section = sectionMap[module] || module;
    const markdown = readMarkdownFile('scores.md');

    // Parse existing data
    const existingData = parseMarkdownTable(markdown, section);

    const now = new Date().toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Add new record
    const newRecord = {
      '日期时间': now,
      '模式': difficulty || '',
      '用时(秒)': duration ? duration.toString() : '',
      '正确数': correctCount ? correctCount.toString() : '',
      '错误数': errorCount ? errorCount.toString() : '',
      '正确率': accuracy ? accuracy.toFixed(1) + '%' : ''
    };

    // Add score field for games
    if (module === 'game-drop' || module === 'game-plane') {
      newRecord['得分'] = score ? score.toString() : '0';
      // Reorder to put score first
      const reordered = {
        '日期时间': newRecord['日期时间'],
        '模式': newRecord['模式'],
        '得分': newRecord['得分'],
        '用时(秒)': newRecord['用时(秒)'],
        '正确数': newRecord['正确数'],
        '错误数': newRecord['错误数'],
        '正确率': newRecord['正确率']
      };
      existingData.push(reordered);
    } else {
      existingData.push(newRecord);
    }

    // Rebuild markdown
    const sections = ['字母练习', '数字练习', '拼音练习', '单词练习', '掉落游戏', '射击游戏'];
    const headersMap = {
      '字母练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
      '数字练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
      '拼音练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
      '单词练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
      '掉落游戏': ['日期时间', '模式', '得分', '用时(秒)', '正确数', '错误数', '正确率'],
      '射击游戏': ['日期时间', '模式', '得分', '用时(秒)', '正确数', '错误数', '正确率']
    };

    let newMarkdown = '# 成绩记录\n\n';

    for (const sec of sections) {
      const data = sec === section ? existingData : parseMarkdownTable(markdown, sec);
      newMarkdown += generateMarkdownTable(sec, headersMap[sec], data);
    }

    writeMarkdownFile('scores.md', newMarkdown);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/scores - Clear all scores
app.delete('/api/scores', (req, res) => {
  try {
    const markdown = readMarkdownFile('scores.md');
    const module = req.query.module;

    if (module) {
      // Clear specific module
      const sectionMap = {
        'letters': '字母练习',
        'numbers': '数字练习',
        'pinyin': '拼音练习',
        'words': '单词练习',
        'game-drop': '掉落游戏',
        'game-plane': '射击游戏'
      };
      const section = sectionMap[module] || module;
      const sections = ['字母练习', '数字练习', '拼音练习', '单词练习', '掉落游戏', '射击游戏'];
      const headersMap = {
        '字母练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
        '数字练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
        '拼音练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
        '单词练习': ['日期时间', '模式', '用时(秒)', '正确数', '错误数', '正确率'],
        '掉落游戏': ['日期时间', '模式', '得分', '用时(秒)', '正确数', '错误数', '正确率'],
        '射击游戏': ['日期时间', '模式', '得分', '用时(秒)', '正确数', '错误数', '正确率']
      };

      let newMarkdown = '# 成绩记录\n\n';
      for (const sec of sections) {
        const data = sec === section ? [] : parseMarkdownTable(markdown, sec);
        newMarkdown += generateMarkdownTable(sec, headersMap[sec], data);
      }

      writeMarkdownFile('scores.md', newMarkdown);
    } else {
      // Clear all
      writeMarkdownFile('scores.md', '# 成绩记录\n\n');
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============ INITIALIZATION ============

// Initialize data files if they don't exist
function initializeDataFiles() {
  const errorBookPath = path.join(DATA_DIR, 'error-book.md');
  const scoresPath = path.join(DATA_DIR, 'scores.md');

  if (!fs.existsSync(errorBookPath)) {
    const initialContent = `# 错题本

## 字母

| 内容 | 错误次数 | 正确次数 | 最近错误时间 | 来源 |
|------|----------|----------|--------------|------|

## 数字

| 内容 | 错误次数 | 正确次数 | 最近错误时间 | 来源 |
|------|----------|----------|--------------|------|

## 拼音

| 内容 | 翻译 | 错误次数 | 正确次数 | 最近错误时间 | 来源 |
|------|------|----------|----------|--------------|------|

## 单词

| 内容 | 翻译 | 错误次数 | 正确次数 | 最近错误时间 | 来源 |
|------|------|----------|----------|--------------|------|
`;
    fs.writeFileSync(errorBookPath, initialContent, 'utf8');
  }

  if (!fs.existsSync(scoresPath)) {
    const initialContent = `# 成绩记录

## 字母练习

| 日期时间 | 模式 | 用时(秒) | 正确数 | 错误数 | 正确率 |
|----------|------|----------|--------|--------|--------|

## 数字练习

| 日期时间 | 模式 | 用时(秒) | 正确数 | 错误数 | 正确率 |
|----------|------|----------|--------|--------|--------|

## 拼音练习

| 日期时间 | 模式 | 用时(秒) | 正确数 | 错误数 | 正确率 |
|----------|------|----------|--------|--------|--------|

## 单词练习

| 日期时间 | 模式 | 用时(秒) | 正确数 | 错误数 | 正确率 |
|----------|------|----------|--------|--------|--------|

## 掉落游戏

| 日期时间 | 模式 | 得分 | 用时(秒) | 正确数 | 错误数 | 正确率 |
|----------|------|------|----------|--------|--------|--------|

## 射击游戏

| 日期时间 | 模式 | 得分 | 用时(秒) | 正确数 | 错误数 | 正确率 |
|----------|------|------|----------|--------|--------|--------|
`;
    fs.writeFileSync(scoresPath, initialContent, 'utf8');
  }
}

// Initialize data files
initializeDataFiles();

// Start server
app.listen(PORT, () => {
  console.log(`糖小喵打字课堂服务器已启动: http://localhost:${PORT}`);
});
