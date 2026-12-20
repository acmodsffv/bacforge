// bacforge — Home Panel Features
(function () {
  const EXAM_DATE_KEY = "bacforge_exam_date";
  const STUDY_STREAK_KEY = "bacforge_study_streak";
  const LAST_STUDY_KEY = "bacforge_last_study";
  const MOTIVATIONAL_TIP_KEY = "bacforge_motivational_tip";

  // Exam date (set to June 15, 2026 for Moroccan 2BAC PC exams)
  const EXAM_DATE = new Date('2026-06-15T00:00:00');

  // List of motivational tips
  const MOTIVATIONAL_TIPS = [
    "Chaque jour de révision compte !",
    "La persévérance mène à la réussite.",
    "Le savoir est le seul trésor qui ne s’épuise jamais.",
    "Les meilleurs élèves sont ceux qui étudient régulièrement.",
    "Le succès vient de la préparation et du travail acharné.",
    "Ne laissez jamais une journée passer sans apprendre quelque chose de nouveau.",
    "L'effort est le pont entre l'échec et le succès.",
    "La connaissance vous rend plus fort, plus libre et plus sage.",
    "Le progrès est un processus continu, pas un événement.",
    "Chaque petit pas compte dans votre parcours vers le succès."
  ];

  // Initialize home panel features
  function initHomeFeatures() {
    updateExamCountdown();
    createQuickJumpCards();
    updateStudyStreak();
    updateMasteryProgress();
    displayMotivationalTip();
    
    // Set up interval for countdown updates
    setInterval(updateExamCountdown, 60000);
  }

  // Update exam countdown
  function updateExamCountdown() {
    const countdownElement = document.getElementById('exam-countdown');
    if (!countdownElement) return;

    const now = new Date();
    const diff = EXAM_DATE - now;
    
    if (diff <= 0) {
      countdownElement.innerHTML = '<span class="countdown-expired">Les examens ont commencé !</span>';
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    countdownElement.innerHTML = `
      <div class="countdown-item">
        <span class="countdown-number">${days}</span>
        <span class="countdown-label">jours</span>
      </div>
      <div class="countdown-item">
        <span class="countdown-number">${hours}</span>
        <span class="countdown-label">heures</span>
      </div>
      <div class="countdown-item">
        <span class="countdown-number">${minutes}</span>
        <span class="countdown-label">minutes</span>
      </div>
    `;
  }

  // Create quick jump cards
  function createQuickJumpCards() {
    const cardsContainer = document.getElementById('quick-jump-cards');
    if (!cardsContainer) return;

    const subjects = [
      { name: 'Mathématiques', id: 'math', icon: '📊' },
      { name: 'Physique', id: 'physics', icon: '🔬' },
      { name: 'Chimie', id: 'chemistry', icon: '🧪' },
      { name: 'SVT', id: 'svte', icon: '🌱' },
      { name: 'Français', id: 'french', icon: '📖' },
      { name: 'Anglais', id: 'english', icon: '🌐' }
    ];

    cardsContainer.innerHTML = subjects.map(subject => `
      <div class="quick-jump-card" data-subject="${subject.id}">
        <span class="card-icon">${subject.icon}</span>
        <span class="card-label">${subject.name}</span>
      </div>
    `).join('');
    
    // Add click handlers to cards
    document.querySelectorAll('.quick-jump-card').forEach(card => {
      card.addEventListener('click', function() {
        const subject = this.dataset.subject;
        switchTab(subject);
      });
    });
  }

  // Update study streak
  function updateStudyStreak() {
    const streakElement = document.getElementById('study-streak');
    if (!streakElement) return;

    const lastStudy = localStorage.getItem(LAST_STUDY_KEY);
    const currentStreak = parseInt(localStorage.getItem(STUDY_STREAK_KEY) || '0');
    
    // Check if user studied today
    const today = new Date().toDateString();
    let streak = currentStreak;
    
    if (lastStudy === today) {
      // User already studied today, keep streak
      streakElement.textContent = `${streak} jours`;
    } else {
      // Check if last study was yesterday
      const lastStudyDate = new Date(lastStudy);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (lastStudyDate.toDateString() === yesterday.toDateString()) {
        // User studied yesterday, increment streak
        streak++;
        localStorage.setItem(STUDY_STREAK_KEY, streak);
        streakElement.textContent = `${streak} jours`;
      } else {
        // Break the streak
        streak = 1;
        localStorage.setItem(STUDY_STREAK_KEY, streak);
        streakElement.textContent = `${streak} jours`;
      }
    }
    
    // Update last study date
    localStorage.setItem(LAST_STUDY_KEY, today);
  }

  // Update mastery progress
  function updateMasteryProgress() {
    const progressElement = document.getElementById('mastery-progress');
    if (!progressElement) return;

    // Generate a random mastery percentage (between 60% and 100%)
    const mastery = Math.floor(Math.random() * 41) + 60;
    progressElement.style.setProperty('--progress', `${mastery}%`);
    
    // Update the text
    const progressText = document.getElementById('mastery-text');
    if (progressText) {
      progressText.textContent = `Progression: ${mastery}%`;
    }
  }

  // Display motivational tip
  function displayMotivationalTip() {
    const tipElement = document.getElementById('motivational-tip');
    if (!tipElement) return;

    // Get or set a random motivational tip
    let currentTip = localStorage.getItem(MOTIVATIONAL_TIP_KEY);
    
    if (!currentTip) {
      // Select a random tip from the list
      const randomIndex = Math.floor(Math.random() * MOTIVATIONAL_TIPS.length);
      currentTip = MOTIVATIONAL_TIPS[randomIndex];
      localStorage.setItem(MOTIVATIONAL_TIP_KEY, currentTip);
    }
    
    tipElement.textContent = currentTip;
  }

  // Initialize when DOM is loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomeFeatures);
  } else {
    initHomeFeatures();
  }
})();