// =========================================================
// Interactive Logic Platform Engine
// App Logic, Navigation, Search, Quiz Engine & Web Audio API
// =========================================================

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  renderOverview();
  renderInferences();
  renderFallacies();
  initQuiz();
  initAnalyzer();
});

// 1. Audio Sound Effects (Web Audio API - No External Files Required)
const SoundFX = {
  ctx: null,
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  },
  playClick() {
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  },
  playCorrect() {
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(523.25, now); // C5
    osc2.frequency.setValueAtTime(659.25, now + 0.08); // E5

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now + 0.08);
    osc1.stop(now + 0.3);
    osc2.stop(now + 0.3);
  },
  playIncorrect() {
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now); // A3
    osc.frequency.linearRampToValueAtTime(160, now + 0.2); // Drop pitch

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.25);
  }
};

// 2. Navigation System
function initNavigation() {
  const navBtns = document.querySelectorAll('.nav-btn');
  const sections = document.querySelectorAll('.view-section');

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      SoundFX.playClick();
      const targetView = btn.dataset.view;

      navBtns.forEach(b => b.classList.remove('active'));
      sections.forEach(s => s.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(`view-${targetView}`).classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

// 3. Render Overview (Daily Fallacy & Progress)
function renderOverview() {
  const dailyBox = document.getElementById('daily-fallacy-content');
  if (!dailyBox) return;

  // Pick a fallacy based on day of month
  const day = new Date().getDate();
  const fallacyIndex = day % LOGIC_DATA.fallacies.length;
  const daily = LOGIC_DATA.fallacies[fallacyIndex];

  dailyBox.innerHTML = `
    <h4>${daily.name}</h4>
    <p>${daily.summary}</p>
    <div style="margin-top: 0.75rem; font-size: 0.85rem; color: var(--accent-cyan);">
      <strong>مثال:</strong> "${daily.example}"
    </div>
  `;
}

// 4. Render Logical Inferences
function renderInferences() {
  const grid = document.getElementById('inferences-grid');
  if (!grid) return;

  grid.innerHTML = LOGIC_DATA.inferences.map(inf => `
    <div class="glass-card">
      <div class="card-header-icon">${inf.icon}</div>
      <span class="card-tag">${inf.tag}</span>
      <h3>${inf.title}</h3>
      <p>${inf.description}</p>
      
      <div class="syllogism-box">
        <div class="syllogism-line"><strong>مقدمة 1:</strong> ${inf.example.premise1}</div>
        <div class="syllogism-line"><strong>مقدمة 2:</strong> ${inf.example.premise2}</div>
        <div class="syllogism-line conclusion"><strong>النتيجة:</strong> ${inf.example.conclusion}</div>
      </div>

      <div style="margin-top: 1.25rem;">
        <h5 style="color: var(--accent-secondary); font-size: 0.9rem; margin-bottom: 0.5rem;">أشكال وصور هامة:</h5>
        ${inf.keyForms.map(form => `
          <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.4rem; padding-right: 0.5rem; border-right: 2px solid rgba(255,255,255,0.1);">
            <strong style="color: var(--text-main);">${form.name}:</strong> ${form.detail}
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

// 5. Render Fallacies Catalog & Filters
let currentFilter = 'all';
let currentSearch = '';

function renderFallacies() {
  const grid = document.getElementById('fallacies-grid');
  const chipsContainer = document.getElementById('filter-chips');
  const searchInput = document.getElementById('fallacy-search');

  if (!grid) return;

  // Extract Categories
  const categories = ['الكل', ...new Set(LOGIC_DATA.fallacies.map(f => f.category))];

  // Render Filter Chips
  chipsContainer.innerHTML = categories.map(cat => `
    <button class="chip ${ (cat === 'الكل' && currentFilter === 'all') || cat === currentFilter ? 'active' : ''}" 
            onclick="setFallacyFilter('${cat === 'الكل' ? 'all' : cat}')">
      ${cat}
    </button>
  `).join('');

  // Search input handler
  searchInput.oninput = (e) => {
    currentSearch = e.target.value.toLowerCase().trim();
    filterAndDisplayFallacies();
  };

  filterAndDisplayFallacies();
}

window.setFallacyFilter = function(category) {
  SoundFX.playClick();
  currentFilter = category;
  renderFallacies();
};

function filterAndDisplayFallacies() {
  const grid = document.getElementById('fallacies-grid');
  
  const filtered = LOGIC_DATA.fallacies.filter(f => {
    const matchesCat = (currentFilter === 'all' || f.category === currentFilter);
    const matchesSearch = f.name.toLowerCase().includes(currentSearch) ||
                          f.summary.toLowerCase().includes(currentSearch) ||
                          f.example.toLowerCase().includes(currentSearch);
    return matchesCat && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-muted);">
        🔍 لم يتم العثور على مغالطات تطابق بحثك.
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(f => `
    <div class="glass-card">
      <div style="display: flex; justify-content: space-between; align-items: flex-start;">
        <div class="card-header-icon">${f.icon}</div>
        <span class="card-tag">${f.category}</span>
      </div>
      <h3>${f.name}</h3>
      <p>${f.summary}</p>
      
      <div style="background: rgba(0,0,0,0.25); border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-bottom: 0.75rem;">
        <span style="color: var(--accent-amber); font-size: 0.85rem; font-weight: 700; display: block; margin-bottom: 0.2rem;">📌 مثال شائك:</span>
        <span style="font-size: 0.9rem; color: var(--text-main); font-style: italic;">"${f.example}"</span>
      </div>

      <div class="counter-box">
        <h5>💡 كيف ترُد على هذه المغالطة؟</h5>
        <p>${f.counter}</p>
      </div>
    </div>
  `).join('');
}

// 6. Interactive Quiz Engine
let quizState = {
  currentIndex: 0,
  score: 0,
  answered: false
};

function initQuiz() {
  const startBtn = document.getElementById('btn-start-quiz');
  const restartBtn = document.getElementById('btn-restart-quiz');

  if (startBtn) {
    startBtn.onclick = () => {
      SoundFX.playClick();
      quizState = { currentIndex: 0, score: 0, answered: false };
      document.getElementById('quiz-intro').style.display = 'none';
      document.getElementById('quiz-body').style.display = 'block';
      renderQuestion();
    };
  }

  if (restartBtn) {
    restartBtn.onclick = () => {
      SoundFX.playClick();
      quizState = { currentIndex: 0, score: 0, answered: false };
      document.getElementById('quiz-results').style.display = 'none';
      document.getElementById('quiz-body').style.display = 'block';
      renderQuestion();
    };
  }
}

function renderQuestion() {
  const q = LOGIC_DATA.quiz[quizState.currentIndex];
  const total = LOGIC_DATA.quiz.length;

  quizState.answered = false;

  // Progress Bar
  const progressPercent = ((quizState.currentIndex) / total) * 100;
  document.getElementById('quiz-progress-fill').style.width = `${progressPercent}%`;

  // Meta
  document.getElementById('quiz-meta-count').innerText = `السؤال ${quizState.currentIndex + 1} من ${total}`;
  document.getElementById('quiz-meta-score').innerText = `النقاط: ${quizState.score}`;

  // Question Title
  document.getElementById('quiz-question').innerText = q.question;

  // Options
  const letters = ['أ', 'ب', 'ج', 'د'];
  const optionsContainer = document.getElementById('quiz-options');
  optionsContainer.innerHTML = q.options.map((opt, i) => `
    <button class="option-btn" onclick="selectOption(${i})">
      <span class="option-letter">${letters[i]}</span>
      <span style="flex: 1;">${opt.text}</span>
    </button>
  `).join('');

  // Hide explanation & Next button
  document.getElementById('explanation-box').style.display = 'none';
  document.getElementById('quiz-next-btn').style.display = 'none';
}

window.selectOption = function(index) {
  if (quizState.answered) return;
  quizState.answered = true;

  const q = LOGIC_DATA.quiz[quizState.currentIndex];
  const selectedOpt = q.options[index];
  const optionBtns = document.querySelectorAll('.option-btn');

  if (selectedOpt.correct) {
    SoundFX.playCorrect();
    quizState.score += 10;
    optionBtns[index].classList.add('correct');
  } else {
    SoundFX.playIncorrect();
    optionBtns[index].classList.add('incorrect');
    // Highlight correct answer
    q.options.forEach((opt, idx) => {
      if (opt.correct) optionBtns[idx].classList.add('correct');
    });
  }

  // Update Meta Score
  document.getElementById('quiz-meta-score').innerText = `النقاط: ${quizState.score}`;

  // Show Explanation
  const expBox = document.getElementById('explanation-box');
  expBox.querySelector('p').innerText = q.explanation;
  expBox.style.display = 'block';

  // Show Next Button
  const nextBtn = document.getElementById('quiz-next-btn');
  nextBtn.style.display = 'inline-flex';
  nextBtn.onclick = () => {
    SoundFX.playClick();
    quizState.currentIndex++;
    if (quizState.currentIndex < LOGIC_DATA.quiz.length) {
      renderQuestion();
    } else {
      showResults();
    }
  };
};

function showResults() {
  document.getElementById('quiz-body').style.display = 'none';
  const resultsBox = document.getElementById('quiz-results');
  resultsBox.style.display = 'block';

  const totalPossible = LOGIC_DATA.quiz.length * 10;
  const percentage = Math.round((quizState.score / totalPossible) * 100);

  document.getElementById('score-number').innerText = `${percentage}%`;
  
  let evalText = '';
  if (percentage >= 80) {
    evalText = '🎉 ممتــــاز! لديك تفكير نقدي عالي وحصانة قوية ضد المغالطات المنطقية!';
  } else if (percentage >= 60) {
    evalText = '👍 جيد جداً! لديك معرفة جيدة بالاستدلالات والمغالطات، ويمكنك تحسينها مراجعة بعض المفاهيم.';
  } else {
    evalText = '💡 بداية طيبة! نوصي بمراجعة قسم "موسوعة المغالطات" و"الاستدلالات" وخوض الاختبار مرة أخرى.';
  }

  document.getElementById('results-eval-text').innerText = evalText;
}

// 7. Interactive Argument Analyzer Simulator
window.loadAnalyzerPreset = function(num) {
  SoundFX.playClick();
  const textarea = document.getElementById('analyzer-text');
  if (!textarea) return;

  if (num === 1) {
    textarea.value = 'بما أن جميع الكائنات الحية تحتاج إلى الماء، ولأن الشجرة كائن حي، إذاً الشجرة تحتاج إلى الماء.';
  } else if (num === 2) {
    textarea.value = 'المهندس أحمد يقدم دراسة علمية جيدة، لكن كيف نثق في دراسته وأنه يقود سيارة قديمة ومظهره غير أنيق؟!';
  } else if (num === 3) {
    textarea.value = 'أحمد يقول يجب أن نزيد ميزانية التعليم، لكنه بهذا يريد تجريد الجيش من ميزانيته وترك الوطن بلا دفاع!';
  }

  // Auto trigger analysis
  analyzeArgument();
};

function initAnalyzer() {
  const analyzeBtn = document.getElementById('btn-analyze-arg');
  const apiKeyInput = document.getElementById('groq-api-key');

  // Load API Key safely from LocalStorage if previously saved
  if (apiKeyInput) {
    const savedKey = localStorage.getItem('groq_api_key');
    if (savedKey) {
      apiKeyInput.value = savedKey;
    }
    apiKeyInput.oninput = () => {
      localStorage.setItem('groq_api_key', apiKeyInput.value.trim());
    };
  }

  if (!analyzeBtn) return;

  analyzeBtn.onclick = () => {
    SoundFX.playClick();
    analyzeArgument();
  };
}

async function analyzeArgument() {
  const text = document.getElementById('analyzer-text').value.trim();
  const output = document.getElementById('analyzer-output');
  const apiKeyInput = document.getElementById('groq-api-key');
  const apiKey = apiKeyInput ? apiKeyInput.value.trim() : '';

  if (!text) {
    output.innerHTML = `<span style="color: var(--accent-rose); font-weight: 700;">⚠️ يرجى كتابة أو لصق حجة نصية أو اختيار أحد النماذج الجاهزة لتفكيكها.</span>`;
    return;
  }

  // Show Loading Spinner for AI Analysis
  output.innerHTML = `
    <div style="display: flex; align-items: center; gap: 0.75rem; color: var(--accent-cyan); font-weight: 700; padding: 1rem 0;">
      <div style="width: 24px; height: 24px; border: 3px solid rgba(6,182,212,0.3); border-top-color: var(--accent-cyan); border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
      <span>🤖 جاري التفكير وتحليل الحجة بالذكاء الاصطناعي (Groq LLaMA 3.3 70B)...</span>
    </div>
    <style>
      @keyframes spin { to { transform: rotate(360deg); } }
    </style>
  `;

  if (apiKey) {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: `أنت "مسبار الحجج المنطقية الذكي"، خبير متخصص في التفكير النقدي، الفلسفة، وفن المناظرة والرد القاطع على المغالطات.
قم بتفكيك الحجة التي يقدمها المستخدم وتحليلها بدقة وفق الأقسام التالية بالترتيب:

📌 المقدمات المنطقية (Premises)
🎯 النتيجة المترتبة (Conclusion)
🧠 نوع الاستدلال (استنباطي / استقرائي / ترجيحي)
⚠️ كشف المغالطات المنطقية (إن وجدت مع تحديد اسم المغالطة وشرح الخلل)
💡 التقييم المنطقي العام

🛡️ الرد المفحم والقوي (Rebuttal):
صغ رداً منطقياً حاسماً وقوياً يفكك كلام الخصم/المهاجم بدقة ويفحم حجته.

📌 مثال مبسط ومباشر للإفحام (Counter-Example):
قدم مثالاً واقعياً أو تشبيهاً منطقياً ذكياً يوضح للمهاجم خلل حجته بطريقة بسيطة ومباشرة حتى يفهمها فوراً دون التباس.

تنبيه مهم جداً: استخدم اللغة العربية الفصيحة الصافية والرصينة 100% فقط! يمنع منعاً باتاً استخدام أي كلمات صينية أو غير عربية مثل (考虑) واستبدلها دائماً بكلمات عربية سليمة مثل (دون مراعاة / دون اعتبار).`
            },
            {
              role: 'user',
              content: `حلل الحجة التالية وأعطني رداً قوياً ومثالاً يفهمه المهاجم بلغة عربية فصيحة صافية:\n"${text}"`
            }
          ],
          temperature: 0.2
        })
      });

      if (!response.ok) {
        throw new Error(`Groq API Error: ${response.status}`);
      }

      const data = await response.json();
      let aiResponseText = data.choices[0].message.content;

      // Filter out any leaked Chinese or unwanted non-Arabic characters
      aiResponseText = sanitizeAiResponse(aiResponseText);

      // Render AI Output with formatted Markdown parsing
      output.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed var(--border-glass); padding-bottom: 0.5rem; margin-bottom: 1rem;">
          <span style="color: var(--accent-cyan); font-weight: 800; font-size: 1.05rem;">🤖 التحليل والرد الذكي (Groq AI):</span>
          <span style="font-size: 0.75rem; color: var(--accent-emerald); background: rgba(16,185,129,0.15); padding: 0.2rem 0.6rem; border-radius: var(--radius-full);">✔ Pure Arabic Output</span>
        </div>

        <div style="font-size: 0.95rem; line-height: 1.8; color: var(--text-main); white-space: pre-wrap;">${formatAiMarkdown(aiResponseText)}</div>
      `;

      return;

    } catch (err) {
      console.warn('Groq API Error, falling back to local analyzer:', err);
    }
  }

  // Fallback to Local Rule-based Analyzer
  runLocalAnalyzer(text, output);
}

// Function to Sanitize Chinese and non-standard characters from AI output
function sanitizeAiResponse(text) {
  if (!text) return text;
  // Replace known leaked Chinese terms or ranges
  return text
    .replace(/考虑/g, 'مراعاة')
    .replace(/[\u4e00-\u9fa5]/g, ''); // Remove Chinese script ranges if any slip through
}


// Simple Helper to Format AI Markdown
function formatAiMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--accent-cyan);">$1</strong>')
    .replace(/### (.*?)\n/g, '<h4 style="color: var(--accent-secondary); margin-top: 1rem; margin-bottom: 0.4rem;">$1</h4>')
    .replace(/📌/g, '📌 <span style="color: var(--accent-primary); font-weight:700;">')
    .replace(/🎯/g, '🎯 <span style="color: var(--accent-emerald); font-weight:700;">')
    .replace(/⚠️/g, '⚠️ <span style="color: var(--accent-rose); font-weight:700;">')
    .replace(/🛡️/g, '🛡️ <span style="color: var(--accent-amber); font-weight:800; font-size: 1.05rem;">');
}

function runLocalAnalyzer(text, output) {
  // Local Rule-Based Backup Analyzer
  const premiseKeywords = ['بما أن', 'لأن', 'نظراً', 'حيث أن', 'استناداً إلى', 'بالنظر إلى', 'بسبب', 'كون'];
  const conclusionKeywords = ['إذاً', 'بالتالي', 'نستنتج أن', 'نصل إلى', 'ممّا يعني', 'ينتج عن ذلك', 'فإن'];

  const clauses = text.split(/[.\n،؛!]/).map(c => c.trim()).filter(c => c.length > 0);

  let foundPremises = [];
  let foundConclusion = [];

  clauses.forEach(clause => {
    const hasPremiseKeyword = premiseKeywords.some(k => clause.includes(k));
    const hasConclusionKeyword = conclusionKeywords.some(k => clause.includes(k));

    if (hasConclusionKeyword) {
      foundConclusion.push(clause);
    } else if (hasPremiseKeyword) {
      foundPremises.push(clause);
    } else {
      if (foundConclusion.length === 0) {
        foundPremises.push(clause);
      }
    }
  });

  output.innerHTML = `
    <div style="color: var(--accent-cyan); font-size: 1.05rem; font-weight: 800; border-bottom: 1px dashed var(--border-glass); padding-bottom: 0.5rem; margin-bottom: 1rem;">
      🔍 نتائج التفكيك والتحليل المنطقي (النموذج المحلي):
    </div>

    <div style="margin-bottom: 1rem;">
      <h5 style="color: var(--accent-primary); font-size: 0.95rem; margin-bottom: 0.4rem;">📌 المقدمات المنطقية:</h5>
      ${foundPremises.length > 0 
        ? foundPremises.map((p, i) => `<div style="background: rgba(99,102,241,0.1); border-right: 3px solid var(--accent-primary); padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); font-size: 0.9rem; color: #fff; margin-bottom: 0.4rem;"><strong>مقدمة ${i+1}:</strong> ${p}</div>`).join('') 
        : '<div style="color: var(--text-dim); font-size: 0.85rem;">لم يتم العثور على مقدمات صريحة.</div>'
      }
    </div>

    <div style="margin-bottom: 1rem;">
      <h5 style="color: var(--accent-emerald); font-size: 0.95rem; margin-bottom: 0.4rem;">🎯 النتيجة المترتبة:</h5>
      ${foundConclusion.length > 0
        ? foundConclusion.map(c => `<div style="background: rgba(16,185,129,0.15); border-right: 3px solid var(--accent-emerald); padding: 0.6rem 0.75rem; border-radius: var(--radius-sm); font-size: 0.95rem; color: #fff; font-weight: 700;">${c}</div>`).join('')
        : '<div style="color: var(--text-dim); font-size: 0.85rem;">لم يتم رصد نتيجة صريحة.</div>'
      }
    </div>

    <div style="background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.3); border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-top: 1rem;">
      <h5 style="color: var(--accent-amber); font-size: 0.95rem; font-weight: 800; margin-bottom: 0.3rem;">🛡️ الرد المقترح ومثال التوضيح:</h5>
      <p style="color: var(--text-main); font-size: 0.9rem; margin-bottom: 0.5rem;">"دعنا نفصل بين صفات القائل وبين صحة الأدلة نفسها. تقييم الدراسة يستند إلى الأرقام والبيانات العلمية وليس لمظهر الشخص."</p>
      <span style="font-size: 0.85rem; color: var(--accent-cyan);">💡 <strong>مثال للتوضيح:</strong> مثل السائق الذي ينصح بالسرعة الآمنة؛ النصيحة صحيحة علمياً سواء كان السائق يملك سيارة حديثة أو قديمة!</span>
    </div>
  `;
}



