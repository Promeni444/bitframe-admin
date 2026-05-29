const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// База знаний — храним в файле
const DB_FILE = 'knowledge.json';

// Загружаем базу
function loadDB() {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify({ questions: [], chats: [] }));
    }
    return JSON.parse(fs.readFileSync(DB_FILE));
}

// Сохраняем базу
function saveDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// --- API ---

// Получить все вопросы из базы
app.get('/api/questions', (req, res) => {
    const db = loadDB();
    res.json(db.questions);
});

// Добавить вопрос в базу
app.post('/api/questions', (req, res) => {
    const { question, answer } = req.body;
    const db = loadDB();
    db.questions.push({ id: Date.now(), question, answer });
    saveDB(db);
    res.json({ success: true });
});

// Удалить вопрос
app.delete('/api/questions/:id', (req, res) => {
    const db = loadDB();
    db.questions = db.questions.filter(q => q.id != req.params.id);
    saveDB(db);
    res.json({ success: true });
});

// Получить все чаты
app.get('/api/chats', (req, res) => {
    const db = loadDB();
    res.json(db.chats);
});

// Добавить сообщение в историю
app.post('/api/chats', (req, res) => {
    const { sender, message, answer, fromDB } = req.body;
    const db = loadDB();
    db.chats.push({ 
        id: Date.now(), 
        sender, 
        message, 
        answer, 
        fromDB,
        time: new Date().toLocaleString('ru-RU')
    });
    saveDB(db);
    res.json({ success: true });
});

// Поиск в базе знаний
app.post('/api/search', (req, res) => {
    const { query } = req.body;
    const db = loadDB();
    
    const queryLower = query.toLowerCase();
    let bestMatch = null;
    let bestScore = 0;

    for (const item of db.questions) {
        const questionLower = item.question.toLowerCase();
        const words = queryLower.split(' ');
        let score = 0;
        
        for (const word of words) {
            if (word.length > 2 && questionLower.includes(word)) {
                score++;
            }
        }
        
        if (score > bestScore) {
            bestScore = score;
            bestMatch = item;
        }
    }

    if (bestMatch && bestScore > 0) {
        res.json({ found: true, answer: bestMatch.answer });
    } else {
        res.json({ found: false });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Админ панель запущена на порту ${PORT}`));