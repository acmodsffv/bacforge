// bacforge — Moroccan 2BAC PC Grade Calculator
(function () {
  const GRADE_KEY = "bacforge_grade_data";
  
  // Coefficients for Moroccan 2BAC PC
  const COEFFICIENTS = {
    cc: 0.25,
    regional: 0.25,
    national: 0.50
  };
  
  // Subject coefficients (7/7/5/2/2)
  const SUBJECT_COEFFICIENTS = {
    math: 7,
    physics: 7,
    chemistry: 5,
    svte: 2,
    french: 2
  };

  function getBadge(average) {
    if (average >= 18) return "Très Bien";
    if (average >= 16) return "Bien";
    if (average >= 14) return "Assez Bien";
    if (average >= 12) return "Passable";
    return "Échec";
  }

  function calculateAverage(cc, regional, national) {
    // Calculate weighted average
    const avg = (cc * COEFFICIENTS.cc) + (regional * COEFFICIENTS.regional) + (national * COEFFICIENTS.national);
    return Math.round(avg * 100) / 100; // Round to 2 decimals
  }

  function calculateTargetNational(currentAverage, targetAverage) {
    // Calculate what national grade is needed to reach target
    if (targetAverage <= 0 || currentAverage >= targetAverage) return 0;
    
    const requiredNational = (targetAverage - (currentAverage * COEFFICIENTS.cc) - (currentAverage * COEFFICIENTS.regional)) / COEFFICIENTS.national;
    return Math.round(requiredNational * 100) / 100;
  }

  function updateGradeDisplay() {
    const cc = parseFloat(document.getElementById('cc-grade').value) || 0;
    const regional = parseFloat(document.getElementById('regional-grade').value) || 0;
    const national = parseFloat(document.getElementById('national-grade').value) || 0;
    
    const average = calculateAverage(cc, regional, national);
    const badge = getBadge(average);
    
    // Update display
    document.getElementById('grade-average').textContent = average.toFixed(2);
    document.getElementById('grade-badge').textContent = badge;
    
    // Update target calculation if all inputs are provided
    if (cc > 0 && regional > 0 && national > 0) {
      const target12 = calculateTargetNational(average, 12);
      const target15 = calculateTargetNational(average, 15);
      const target18 = calculateTargetNational(average, 18);
      
      document.getElementById('target-12').textContent = target12.toFixed(2);
      document.getElementById('target-15').textContent = target15.toFixed(2);
      document.getElementById('target-18').textContent = target18.toFixed(2);
    }
    
    // Save to localStorage
    const data = {
      cc: cc,
      regional: regional,
      national: national,
      average: average,
      badge: badge
    };
    
    BacForge.saveJSON(GRADE_KEY, data);
  }

  function loadGradeData() {
    const saved = BacForge.loadJSON(GRADE_KEY, {});
    if (saved.cc !== undefined) document.getElementById('cc-grade').value = saved.cc;
    if (saved.regional !== undefined) document.getElementById('regional-grade').value = saved.regional;
    if (saved.national !== undefined) document.getElementById('national-grade').value = saved.national;
    
    updateGradeDisplay();
  }

  function initGradeCalculator() {
    // Create the grade calculator UI
    const panel = document.getElementById('panel-grade');
    
    panel.innerHTML = `
      <div class="card">
        <h2>🎓 حاسبة معدل البكالوريا</h2>
        
        <div class="grid-2">
          <div>
            <label for="cc-grade">الاختبار الشمالي (CC):</label>
            <input type="number" id="cc-grade" min="0" max="20" step="0.1" placeholder="أدخل درجتك في CC">
            
            <label for="regional-grade">الاختبار الإقليمي (Régional):</label>
            <input type="number" id="regional-grade" min="0" max="20" step="0.1" placeholder="أدخل درجتك في Régional">
            
            <label for="national-grade">الاختبار الوطني (National):</label>
            <input type="number" id="national-grade" min="0" max="20" step="0.1" placeholder="أدخل درجتك في National">
          </div>
          
          <div>
            <h3>المعدل الحالي:</h3>
            <p class="result-box">معدلك: <span id="grade-average">0.00</span></p>
            <p class="result-box">المرتبة: <span id="grade-badge">-</span></p>
            
            <h3>الاختبار الوطني المطلوب:</h3>
            <p class="result-box">للوصول إلى 12: <span id="target-12">0.00</span></p>
            <p class="result-box">للوصول إلى 15: <span id="target-15">0.00</span></p>
            <p class="result-box">للوصول إلى 18: <span id="target-18">0.00</span></p>
          </div>
        </div>
        
        <div class="grid">
          <div class="card">
            <h3>ملاحظات:</h3>
            <ul>
              <li>الاختبار الشمالي (CC): 25% من المعدل النهائي</li>
              <li>الاختبار الإقليمي (Régional): 25% من المعدل النهائي</li>
              <li>الاختبار الوطني (National): 50% من المعدل النهائي</li>
              <li>المعاملات: الرياضيات (7)، الفيزياء (7)، الكيمياء (5)، العلوم الطبيعية (2)، الفرنسية (2)</li>
            </ul>
          </div>
          
          <div class="card">
            <h3>المرتبة:</h3>
            <ul>
              <li>18-20: Très Bien</li>
              <li>16-17.99: Bien</li>
              <li>14-15.99: Assez Bien</li>
              <li>12-13.99: Passable</li>
              <li>0-11.99: Échec</li>
            </ul>
          </div>
        </div>
      </div>
    `;
    
    // Add event listeners
    document.getElementById('cc-grade').addEventListener('input', updateGradeDisplay);
    document.getElementById('regional-grade').addEventListener('input', updateGradeDisplay);
    document.getElementById('national-grade').addEventListener('input', updateGradeDisplay);
    
    // Load saved data
    loadGradeData();
  }

  // Initialize when the tab is switched to grade panel
  window.addEventListener("bacforge:tab", (event) => {
    if (event.detail.tab === "grade") {
      initGradeCalculator();
    }
  });
})();