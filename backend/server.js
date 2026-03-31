const express = require('express');
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const cors = require('cors');
const { Document, Packer, Paragraph, TextRun } = require('docx');
// PDFDocument (pdfkit) алынып тасталды
const { createClient } = require('@supabase/supabase-js');
const { GoogleGenerativeAI } = require('@google/generative-ai'); 

// АУДИОНЫ СЫҒУ ҮШІН FFmpeg
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const upload = multer({
    dest: 'uploads/',
    limits: { fileSize: 100 * 1024 * 1024 }
});

const ELEVENLABS_API_KEY = 'sk_2b16ea7a5bf340096b92a79c30f6620df9c8d2795202eddf';
const SUPABASE_URL = 'https://mcgwgrqwcblbsaknupwm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_dsGvPFEjyQAbaxj-KXGhow_sJ11MYmt';
const GEMINI_API_KEY = 'AIzaSyDdrrQU14Jhx1xPIpA2lbsa7LcuAHk1E0A'; 

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY); 

// AI Талдау
async function generateAIAnalysis(text) {
    if (!text || text.trim().length < 5) return null;
    try {
        const aiModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const prompt = `
        Сен — жобаға арналған интеллектуалды AI Агентсің. 
        Төмендегі аудио-транскрипцияға талдау жасап, жауапты ҚАТАҢ ТҮРДЕ JSON форматында қайтар. Маркдаунсиз (\`\`\`jsonсіз), таза JSON болсын.
        {
          "summary": "Аудиода не туралы айтылғаны жайлы 2-3 сөйлеммен қысқаша қорытынды (қазақ тілінде).",
          "highlights": ["Маңызды 1-ші ой", "Маңызды 2-ші ой", "Маңызды 3-ші ой"],
          "speakers": "Сөйлеушілер туралы немесе талқыланған негізгі мәселе.",
          "category": "Сату, Қолдау, Кеңес беру, Шағым, Спам, Жиналыс, Жеке (осылардың бірін таңда)",
          "sentiment": "Позитивті, Негативті, Бейтарап (бірін таңда)",
          "action_items": ["Қоңыраудан кейін істелуі керек 1-ші нақты тапсырма", "2-ші тапсырма (егер бар болса)"],
          "pii_masked_text": "Бастапқы мәтінді толық қайтар, бірақ ішіндегі ЖСН (ИИН), телефон нөмірлері немесе құпия сөздерді '[ҚҰПИЯ ДЕРЕК]' сөзімен алмастыр."
        }
        Мәтін: "${text}"
        `;
        const aiResult = await aiModel.generateContent(prompt);
        const rawText = aiResult.response.text();
        const cleanJsonString = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanJsonString);
    } catch (error) {
        console.error('AI Талдау қатесі:', error.message);
        return { summary: "Мәтінді талдау мүмкін болмады.", highlights: [], speakers: "Анықталмады", category: "Белгісіз", sentiment: "Бейтарап", action_items: [] };
    }
}

// 1. Аудионы сығу және мәтінге айналдыру
app.post('/transcribe', upload.single('audioFile'), async(req, res) => {
    let originalPath = null;
    let compressedPath = null;

    try {
        if (!req.file) return res.status(400).json({ error: 'Файл жүктелмеді' });

        originalPath = req.file.path;
        compressedPath = `${originalPath}_compressed.mp3`;

        const originalSize = (req.file.size / 1024 / 1024).toFixed(2);
        console.log(`📥 Файл түсті: ${req.file.originalname} (Көлемі: ${originalSize} MB)`);
        console.log('🔄 Аудионы сығу (компрессия) басталды...');

        // АУДИОНЫ СЫҒУ 
        await new Promise((resolve, reject) => {
            ffmpeg(originalPath)
                .audioFrequency(16000) 
                .audioChannels(1)      
                .audioBitrate('32k')   
                .format('mp3')
                .on('end', () => {
                    const stats = fs.statSync(compressedPath);
                    const compressedSize = (stats.size / 1024 / 1024).toFixed(2);
                    console.log(`✅ Сығу аяқталды! Жаңа көлемі: ${compressedSize} MB (Кішірейді: ${Math.round(100 - (compressedSize/originalSize)*100)}%)`);
                    console.log('🚀 ElevenLabs API-ге жіберілуде...');
                    resolve();
                })
                .on('error', (err) => {
                    console.error('❌ Сығу кезіндегі қате:', err);
                    reject(err);
                })
                .save(compressedPath);
        });

        const formData = new FormData();
        formData.append('file', fs.createReadStream(compressedPath));
        formData.append('model_id', 'scribe_v1');
        formData.append('diarize', 'true');
        formData.append('timestamps_granularity', 'word');

        const language = req.body.language || 'auto';
        const userId = req.body.userId; 

        if (language !== 'auto') {
            formData.append('language_code', language.split('-')[0]);
        }

        const response = await axios.post('https://api.elevenlabs.io/v1/speech-to-text', formData, {
            headers: {...formData.getHeaders(), 'xi-api-key': ELEVENLABS_API_KEY },
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });

        fs.unlinkSync(originalPath);
        if (fs.existsSync(compressedPath)) fs.unlinkSync(compressedPath);

        const data = response.data;
        const speakerSegments = [];
        if (data.words && data.words.length > 0) {
            let currentSpeaker = null;
            let currentText = '';
            let currentStart = 0;

            data.words.forEach((word, index) => {
                const speaker = word.speaker_id || 'speaker_0';
                if (speaker !== currentSpeaker) {
                    if (currentSpeaker !== null) {
                        speakerSegments.push({ speaker: currentSpeaker, text: currentText.trim(), start: currentStart });
                    }
                    currentSpeaker = speaker;
                    currentText = word.text + ' ';
                    currentStart = word.start || 0;
                } else {
                    currentText += word.text + ' ';
                }
                if (index === data.words.length - 1) {
                    speakerSegments.push({ speaker: currentSpeaker, text: currentText.trim(), start: currentStart });
                }
            });
        }

        const transcribedText = data.text;
        const wordCount = transcribedText.trim().split(/\s+/).length;
        console.log(` Дайын: ${wordCount} сөз, ${speakerSegments.length} сегмент`);

        const aiAnalysis = await generateAIAnalysis(transcribedText);

        await supabase.from('transcriptions').insert([{
            text: transcribedText,
            language: language,
            source: 'upload',
            word_count: wordCount,
            category: aiAnalysis?.category || 'Белгісіз',
            sentiment: aiAnalysis?.sentiment || 'Бейтарап',
            user_id: userId 
        }]);

        res.json({
            text: transcribedText,
            speakerSegments: speakerSegments,
            aiAnalysis: aiAnalysis 
        });

    } catch (error) {
        console.error('❌ Қате:', error.response ? error.response.data : error.message);
        if (originalPath && fs.existsSync(originalPath)) fs.unlinkSync(originalPath);
        if (compressedPath && fs.existsSync(compressedPath)) fs.unlinkSync(compressedPath);
        res.status(500).json({ error: 'Транскрипция кезінде қате шықты.' });
    }
});

// Реал-тайм дауыспен жазылған мәтінді талдау
app.post('/analyze-text', async (req, res) => {
    try {
        const { text } = req.body;
        if (!text) return res.status(400).json({ error: 'Мәтін жоқ' });
        const aiAnalysis = await generateAIAnalysis(text);
        res.json({ aiAnalysis });
    } catch (error) {
        res.status(500).json({ error: 'Анализ қатесі.' });
    }
});

// 2. Реал-тайм мәтінді сақтау
app.post('/save-realtime', async(req, res) => {
    try {
        const { text, language, userId } = req.body; 
        if (!text) return res.status(400).json({ error: 'Мәтін жоқ' });
        const wordCount = text.trim().split(/\s+/).length;
        const aiAnalysis = await generateAIAnalysis(text);

        const { data, error } = await supabase.from('transcriptions').insert([{
            text,
            language: language || 'auto',
            source: 'realtime',
            word_count: wordCount,
            category: aiAnalysis?.category || 'Белгісіз',
            sentiment: aiAnalysis?.sentiment || 'Бейтарап',
            user_id: userId 
        }]).select();
        if (error) throw error;
        res.json({ success: true, data });
    } catch (error) {
        console.error('Сақтау қатесі:', error);
        res.status(500).json({ error: 'Сақтау кезінде қате шықты.' });
    }
});

// 3. Тарихты алу (ҚАТАҢ ШЕКТЕУ ҚОСЫЛДЫ)
app.get('/history', async(req, res) => {
    try {
        const { language, source, dateFrom, dateTo, category, sentiment, userId } = req.query; 
        
        // ЖАҢА: Егер userId келмесе, БОС массив қайтарамыз (Ешкім басқаның тарихын көрмейді!)
        if (!userId) {
            return res.json([]); 
        }
        
        let query = supabase.from('transcriptions').select('*').order('created_at', { ascending: false });
        
        // Тек осы адамның жазбаларын іздейміз
        query = query.eq('user_id', userId);

        if (language && language !== 'all') query = query.eq('language', language);
        if (source && source !== 'all') query = query.eq('source', source);
        if (category && category !== 'all') query = query.eq('category', category);
        if (sentiment && sentiment !== 'all') query = query.eq('sentiment', sentiment);
        if (dateFrom) query = query.gte('created_at', dateFrom);
        if (dateTo) query = query.lte('created_at', dateTo + 'T23:59:59');
        
        const { data, error } = await query;
        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Тарихты алу қатесі.' });
    }
});

// 4. Жазбаны өшіру
app.delete('/history/:id', async(req, res) => {
    try {
        const { error } = await supabase.from('transcriptions').delete().eq('id', req.params.id);
        if (error) throw error;
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Өшіру қатесі.' });
    }
});

// ==========================================
// 5. ФАЙЛ ЖҮКТЕП АЛУ (PDF ОРНЫНА SRT ҚОСЫЛДЫ)
// ==========================================
app.post('/download', async(req, res) => {
    const { text, format } = req.body;
    if (!text) return res.status(400).send('Мәтін жоқ');

    if (format === 'txt') {
        res.setHeader('Content-Disposition', 'attachment; filename="transcription.txt"');
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.send(text);
    } 
    else if (format === 'docx') {
        const doc = new Document({
            sections: [{ properties: {}, children: [new Paragraph({ children: [new TextRun(text)] })] }],
        });
        const buffer = await Packer.toBuffer(doc);
        res.setHeader('Content-Disposition', 'attachment; filename="transcription.docx"');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.send(buffer);
    } 
    else if (format === 'srt') {
        // Мәтінді автоматты түрде SRT субтитр форматына бөлу алгоритмі
        const words = text.split(/\s+/);
        let srtContent = '';
        let counter = 1;
        let startTime = 0;

        for (let i = 0; i < words.length; i += 10) {
            // Әр субтитрде 10 сөзден болады
            const chunk = words.slice(i, i + 10).join(' ');
            const endTime = startTime + 4; // Әр 10 сөзге 4 секунд таймкод береміз

            const formatTime = (seconds) => {
                const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
                const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
                const s = (seconds % 60).toString().padStart(2, '0');
                return `${h}:${m}:${s},000`;
            };

            srtContent += `${counter}\n`;
            srtContent += `${formatTime(startTime)} --> ${formatTime(endTime)}\n`;
            srtContent += `${chunk}\n\n`;

            startTime = endTime; // Келесі блок осы жерден басталады
            counter++;
        }

        res.setHeader('Content-Disposition', 'attachment; filename="subtitles.srt"');
        res.setHeader('Content-Type', 'text/srt; charset=utf-8');
        res.send(srtContent);
    }
});

// 6. Analytics
app.get('/analytics', async(req, res) => {
    try {
        const { userId } = req.query; 

        let query = supabase.from('transcriptions').select('*').order('created_at', { ascending: true });
        if (userId) query = query.eq('user_id', userId);

        const { data, error } = await query;
        if (error) throw error;

        const langStats = {};
        data.forEach(r => {
            const lang = r.language || 'auto';
            langStats[lang] = (langStats[lang] || 0) + 1;
        });
        const languageData = Object.entries(langStats).map(([lang, count]) => ({
            name: lang === 'kk-KZ' ? 'Қазақша' : lang === 'ru-RU' ? 'Орысша' : lang === 'en-US' ? 'Ағылшынша' : 'Авто',
            value: count
        }));

        const dailyStats = {};
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            last7Days.push(key);
            dailyStats[key] = 0;
        }
        data.forEach(r => {
            const day = r.created_at.split('T')[0];
            if (dailyStats[day] !== undefined) dailyStats[day]++;
        });
        const dailyData = last7Days.map(day => ({ date: day.slice(5), count: dailyStats[day] }));

        const sourceStats = { upload: 0, realtime: 0 };
        data.forEach(r => {
            if (r.source === 'upload') sourceStats.upload++;
            else sourceStats.realtime++;
        });
        const sourceData = [
            { name: 'Файл', value: sourceStats.upload },
            { name: 'Дауыс', value: sourceStats.realtime }
        ];

        const totalWords = data.reduce((sum, r) => sum + (r.word_count || 0), 0);
        res.json({ languageData, dailyData, sourceData, total: data.length, totalWords });
    } catch (error) {
        res.status(500).json({ error: 'Analytics деректерін алу қатесі.' });
    }
});

const PORT = process.env.PORT || 3001; // Render өз портын береді, ал компьютерде 3001 істей береді

app.listen(PORT, () => {
    console.log(`✅ Бэкенд қосылды. Порт: ${PORT}`);
});