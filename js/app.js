/**
 * Warfarin Clinic Pro - Application & UI Controller
 * Enhanced with Full 7-Column Medication Calendar & Split-Packet Engine
 */

const appState = {
  indication: 'af',
  targetRange: { min: 2.0, max: 3.0 },
  currentINR: null,
  currentWeeklyDose: null,
  targetWeeklyDose: null,
  availableStrengths: [2, 3, 5],
  allowHalfTabs: true,
  startDayIdx: 0,
  startDate: new Date().toISOString().split('T')[0],
  followUpDate: '',
  daysSupply: 28,
  dispenseMode: 'bulk',
  
  // View State
  scheduleView: 'calendar', // 'calendar' | 'split' | 'weekly'
  
  // Results
  recommendation: null,
  regimenCandidates: [],
  selectedCandidateIdx: 0,
  dispensePlan: null,
  fullSchedule: [],

  // TTR Log
  inrRecords: []
};

const UI = {
  init() {
    this.bindEvents();
    this.syncDates();
    this.renderTTRTable();
    this.clearPlanning();
    this.clearTTR();
  },

  syncDates() {
    const now=new Date(), day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
    document.getElementById('startDate').value=day;
    document.getElementById('followUpDate').value=new Date(qaDate(day)+28*86400000).toISOString().slice(0,10);
    this.syncDaysFromDates();
  },
  syncDaysFromDates() {
    const s=document.getElementById('startDate').value,f=document.getElementById('followUpDate').value;
    const start=qaDate(s),end=qaDate(f),diff=start===null||end===null?NaN:(end-start)/86400000;
    document.getElementById('daysSupply').value=Number.isInteger(diff)&&diff>=1&&diff<=180?diff:'';
    if(start!==null)document.getElementById('startDay').value=(new Date(start).getUTCDay()+6)%7;
  },
  bindEvents() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
      });
    });

    // Schedule View Switcher
    document.querySelectorAll('.cal-switch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.cal-switch-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        appState.scheduleView = btn.dataset.view;
        UI.renderScheduleViews();
      });
    });

    const calc=document.getElementById('tab-calculator');
    const invalidate=e=>{if(!e.target.matches('input,select,textarea'))return;if(e.target.id!=='qaConfirmed')document.getElementById('qaConfirmed').checked=false;UI.clearPlanning();};
    calc.addEventListener('input',invalidate,true);calc.addEventListener('change',invalidate,true);
    document.getElementById('indicationSelect').addEventListener('change',e=>{appState.indication=e.target.value;document.getElementById('customMinINR').value='';document.getElementById('customMaxINR').value='';document.getElementById('targetRangeDisplay').textContent='ยืนยันช่วงเป้าหมายเฉพาะราย';});
    // Date inputs listener for days supply sync
    document.getElementById('startDate').addEventListener('change', () => {
      appState.startDate = document.getElementById('startDate').value;
      UI.syncDaysFromDates();
      if (appState.regimenCandidates.length) UI.renderScheduleViews();
    });
    document.getElementById('followUpDate').addEventListener('change', () => {
      appState.followUpDate = document.getElementById('followUpDate').value;
      UI.syncDaysFromDates();
      if (appState.regimenCandidates.length) UI.renderScheduleViews();
    });

    // Current Weekly Dose input listener
    document.getElementById('currentWeeklyDose').addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (val > 0) {
        document.getElementById('dailyAvgDisplay').textContent = `เฉลี่ยวันละ: ${(val / 7).toFixed(2)} mg`;
      }
    });

    // Quick adjustment disabled in QA.
    // Calculate button
    document.getElementById('calculateBtn').addEventListener('click', () => {
      UI.processCalculation();
    });

    document.getElementById('printHeaderBtn').disabled=true;
    // Reset header button
    document.getElementById('resetHeaderBtn').addEventListener('click', () => {
      if (confirm('ต้องการล้างค่าทั้งหมดใช่หรือไม่?')) {
        location.reload();
      }
    });

    document.getElementById('copyEMRBtn').disabled=true;
    for(const id of ['ttrTargetLow','ttrTargetHigh','ttrMaintenanceConfirmed'])document.getElementById(id).addEventListener('change',()=>{UI.clearTTR();UI.renderTTRTable();});
    // TTR Buttons
    document.getElementById('addINRRowBtn').addEventListener('click', () => {
      appState.inrRecords.push({ date: '', inr: '' });
      UI.clearTTR();
      UI.renderTTRTable();
    });

    document.getElementById('calculateTTRBtn').addEventListener('click', () => {
      UI.calculateAndRenderTTR();
    });

    document.getElementById('loadSampleTTRBtn').addEventListener('click', () => {
      appState.inrRecords = [
        { date: '2026-01-01', inr: 1.8 },
        { date: '2026-01-29', inr: 2.4 },
        { date: '2026-02-26', inr: 2.8 },
        { date: '2026-03-26', inr: 3.2 },
        { date: '2026-04-23', inr: 2.3 }
      ];
      document.getElementById('ttrTargetLow').value='2';document.getElementById('ttrTargetHigh').value='3';document.getElementById('ttrMaintenanceConfirmed').checked=true;
      UI.renderTTRTable();
      UI.calculateAndRenderTTR();
    });
  },

  clearPlanning() {
    appState.recommendation=null;appState.regimenCandidates=[];appState.selectedCandidateIdx=0;appState.dispensePlan=null;appState.fullSchedule=[];appState.currentINR=null;appState.currentWeeklyDose=null;appState.targetWeeklyDose=null;
    for(const id of ['clinicalAlertBanner','candidatesGrid','acuteTransitionBody','dispenseSummaryContent','medicationCalendarGrid','weeklyScheduleTbody','splitScheduleTbody'])document.getElementById(id)?.replaceChildren();
    for(const id of ['acuteTransitionCard','selectedRegimenDetails','dispenseCard'])document.getElementById(id).style.display='none';
    for(const id of ['dispCurrentTWD','dispTargetTWD','dispPctChange','dispAcuteAction'])document.getElementById(id).textContent='-';
    document.getElementById('emrTextarea').value='';
  },
  processCalculation() {
    this.clearPlanning();
    const val=id=>document.getElementById(id).value;
    const inr=val('currentINR'),current=val('currentWeeklyDose'),target=val('targetWeeklyDose'),indication=val('indicationSelect'),low=val('customMinINR'),high=val('customMaxINR');
    const strengths=Array.from(document.querySelectorAll('.strength-chk:checked')).map(c=>Number(c.value)),half=val('allowHalfTabs')==='true',confirmed=document.getElementById('qaConfirmed').checked;
    const m={setting:val('qaSetting'),workflow:val('qaWorkflow'),previous:val('qaPrevious'),interval:val('qaInterval'),stability:val('qaStability'),targetConfirmed:confirmed,bleeding:val('bleedingStatus'),risk:val('highBleedingRisk')==='true'?'high':val('highBleedingRisk')==='false'?'low':'',adherence:val('missedDoses')===''?'':val('missedDoses')==='0'?'yes':'no',transient:val('dietChange')===''?'':val('dietChange')==='none'?'no':'yes',medReview:val('qaMedReview'),meds:val('qaMeds')};
    const rec=evaluateClinicalGuideline(inr,current,low,high,m,indication);
    const g=maintenanceGate(rec.review,{current,target,days:val('daysSupply'),start:val('startDate'),follow:val('followUpDate'),startDay:val('startDay'),strengths,indication,setting:m.setting,confirmed,interaction:val('drugInteraction')});
    const banner=document.getElementById('clinicalAlertBanner'),heading=document.createElement('h4');heading.textContent=rec.actionTitle;banner.append(heading);
    const list=document.createElement('ul');for(const message of [...rec.messages,...g.reasons]){const li=document.createElement('li');li.textContent=message;list.append(li);}banner.append(list);
    for(const med of rec.review.meds||[]){const p=document.createElement('p');p.textContent=med.status+' | '+med.line+' | '+(med.hits.length?med.hits.map(h=>h.drug+': '+h.effect+' — '+h.temporal+' ('+h.source+')').join('; '):'No match; verify independently');banner.append(p);}
    if(['initiation','reversal','procedure'].includes(m.workflow)){const link=document.createElement('a');link.href='cds-review.html';link.textContent='Open advanced review checklist (separate synthetic case; no transfer)';banner.append(link);}
    const label=document.createElement('p');label.textContent='QA ONLY — '+g.version+' — no treatment order';banner.append(label);
    if(!g.allowed)return;
    const candidates=exactCandidates(generateRegimens(Number(target),strengths,half,Number(val('startDay'))),Number(target),strengths,half);
    if(!candidates.length){const p=document.createElement('p');p.textContent='No exact feasible regimen; no schedule generated.';banner.append(p);return;}
    Object.assign(appState,{indication,targetRange:{min:Number(low),max:Number(high)},currentINR:Number(inr),currentWeeklyDose:Number(current),targetWeeklyDose:Number(target),recommendation:rec,availableStrengths:strengths,allowHalfTabs:half,startDayIdx:Number(val('startDay')),daysSupply:Number(val('daysSupply')),startDate:val('startDate'),followUpDate:val('followUpDate'),dispenseMode:val('dispenseMode'),regimenCandidates:candidates});
    this.renderMetrics(Number(current),Number(target),rec);document.getElementById('dispAcuteAction').textContent='QA only';
    this.renderRegimenCandidates();this.renderScheduleViews();this.renderDispense();this.generateEMRNote();
  },

  renderMetrics(current, target, rec) {
    document.getElementById('dispCurrentTWD').textContent = `${current.toFixed(1)} mg`;
    document.getElementById('dispTargetTWD').textContent = `${target.toFixed(1)} mg`;
    
    const pct = Math.round(((target - current) / current) * 1000) / 10;
    const pctElem = document.getElementById('dispPctChange');
    pctElem.textContent = `${pct > 0 ? '+' : ''}${pct}%`;
    pctElem.className = `metric-value ${pct > 0 ? 'inc' : pct < 0 ? 'dec' : ''}`;

    const acuteElem = document.getElementById('dispAcuteAction');
    if (rec.acuteHoldDays > 0) {
      acuteElem.textContent = `Hold ${rec.acuteHoldDays} วัน`;
      acuteElem.className = 'metric-value hold';
    } else if (rec.boosterMg > 0) {
      acuteElem.textContent = `Booster +${rec.boosterMg} mg`;
      acuteElem.className = 'metric-value inc';
    } else {
      acuteElem.textContent = 'ไม่มี (เริ่มทันที)';
      acuteElem.className = 'metric-value';
    }
  },

  renderClinicalAlert(rec) {
    const container = document.getElementById('clinicalAlertBanner');
    let icon = 'ℹ️';
    if (rec.urgency === 'danger') icon = '🚨';
    else if (rec.urgency === 'warning') icon = '⚠️';
    else if (rec.urgency === 'success') icon = '✅';

    let protocolBox = '';
    if (rec.vitaminK || rec.bloodProduct || rec.monitoring) {
      protocolBox = `
        <div class="protocol-recommendation-box">
          <div class="protocol-rec-header">
            <span>💉 ข้อกำหนดการบริหารยาและสารทดแทนทางคลินิก (Clinical Protocol Orders)</span>
            <button type="button" class="btn-link-tab" onclick="document.querySelector('[data-tab=\'tab-protocols\']').click()">
              📖 ดูตารางเปรียบเทียบฉบับเต็ม ➜
            </button>
          </div>
          <div class="protocol-rec-grid">
            ${rec.vitaminK ? `
              <div class="protocol-rec-item ${rec.vitaminK.needed ? 'action-required' : ''}">
                <div class="protocol-rec-title">
                  <span class="route-badge ${rec.vitaminK.route.toLowerCase().includes('iv') ? 'iv' : 'oral'}">
                    ${rec.vitaminK.route}
                  </span>
                  <strong>Vitamin K1 (Phytonadione)</strong>
                </div>
                <div class="protocol-rec-val">ขนาด: <strong>${rec.vitaminK.dose}</strong> ${rec.vitaminK.duration ? `(${rec.vitaminK.duration})` : ''}</div>
                <div class="protocol-rec-desc">${rec.vitaminK.rationale}</div>
                ${rec.vitaminK.warning ? `<div class="protocol-rec-warn">${rec.vitaminK.warning}</div>` : ''}
              </div>
            ` : ''}
            
            ${rec.bloodProduct ? `
              <div class="protocol-rec-item ${rec.bloodProduct.needed ? 'action-required' : ''}">
                <div class="protocol-rec-title">
                  <span class="product-badge ${rec.bloodProduct.needed ? 'pcc' : ''}">
                    ${rec.bloodProduct.needed ? '🩸 Blood Product' : 'ไม่ต้องให้'}
                  </span>
                  <strong>สารทดแทน Clotting Factors</strong>
                </div>
                <div class="protocol-rec-val">${rec.bloodProduct.primary}</div>
                ${rec.bloodProduct.alternative && rec.bloodProduct.alternative !== '-' ? `<div class="protocol-rec-alt">ทางเลือกสำรอง: ${rec.bloodProduct.alternative}</div>` : ''}
                <div class="protocol-rec-desc">${rec.bloodProduct.details}</div>
              </div>
            ` : ''}

            ${rec.monitoring ? `
              <div class="protocol-rec-item">
                <div class="protocol-rec-title">
                  <span class="route-badge monitoring">⏱️ Monitoring</span>
                  <strong>การตรวจติดตามซ้ำ</strong>
                </div>
                <div class="protocol-rec-val">ตรวจ INR ซ้ำ: <strong>${rec.monitoring.recheckTimeline}</strong></div>
                <div class="protocol-rec-desc">${rec.monitoring.actionOnRecheck}</div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="clinical-alert ${rec.urgency}">
        <div class="alert-icon">${icon}</div>
        <div class="alert-content">
          <h4>${rec.actionTitle}</h4>
          <p>${rec.actionDescription}</p>
          ${rec.messages.length ? `<ul>${rec.messages.map(m => `<li>${m}</li>`).join('')}</ul>` : ''}
          ${protocolBox}
        </div>
      </div>
    `;
  },

  renderAcuteTransition(rec, currentTWD) {
    const card = document.getElementById('acuteTransitionCard');
    const body = document.getElementById('acuteTransitionBody');
    if (rec.acuteHoldDays > 0) {
      card.style.display = 'block';
      body.innerHTML = `
        <p style="font-size: 0.85rem; color: #92400e; line-height: 1.6;">
          🛑 <strong>คำชี้แจงสำหรับเภสัชกรและผู้ป่วย (สัปดาห์ที่ 1):</strong><br>
          - <strong>วันที่ 1 ${rec.acuteHoldDays === 2 ? 'และ วันที่ 2' : ''}:</strong> <span class="pill-badge pill-hold">หยุดรับประทานยา (Hold 0 mg)</span> เพื่อให้ระดับยาในเลือดลดลงสู่ช่วงปลอดภัย<br>
          - <strong>ตั้งแต่วันที่ ${rec.acuteHoldDays + 1} เป็นต้นไป:</strong> เริ่มรับประทานตามตารางยา Maintenance ปกติด้านล่าง (คำนวณจาก TWD ใหม่ ${appState.targetWeeklyDose} mg/สัปดาห์)<br>
          - <em>หมายเหตุ: การหยุดยา 1-2 วันนี้จะไม่ถูกนำไปหักออกจากสูตรยาต่อเนื่องของผู้ป่วยในสัปดาห์ต่อๆ ไป</em>
        </p>
      `;
    } else {
      card.style.display = 'none';
    }
  },

  renderRegimenCandidates() {
    const grid = document.getElementById('candidatesGrid');
    if (!appState.regimenCandidates.length) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; color: var(--danger); padding: 1rem;">
          ⚠️ ไม่สามารถสร้างตารางยาอัตโนมัติได้ เนื่องจากอยู่ในภาวะวิกฤต หรือขนาดยาไม่สอดคล้องกับขนาดเม็ดยาที่มี
        </div>
      `;
      return;
    }

    grid.innerHTML = appState.regimenCandidates.map((c, idx) => `
      <div class="candidate-card ${idx === appState.selectedCandidateIdx ? 'selected' : ''}" data-idx="${idx}">
        <span class="badge-rank">${c.tag}</span>
        <div class="candidate-weekly">${c.twd} mg/สัปดาห์</div>
        <div class="candidate-meta">
          ใช้ยา ${c.usedStrengths} ขนาด | หักครึ่งเม็ด ${c.halfDays} วัน/สัปดาห์
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.candidate-card').forEach(card => {
      card.addEventListener('click', () => {
        appState.selectedCandidateIdx = Number(card.dataset.idx);
        UI.renderRegimenCandidates();
        UI.renderScheduleViews();
        UI.renderDispense();
        UI.generateEMRNote();
      });
    });
  },

  renderScheduleViews() {
    const detailsContainer = document.getElementById('selectedRegimenDetails');
    const selected = appState.regimenCandidates[appState.selectedCandidateIdx];
    if (!selected) {
      detailsContainer.style.display = 'none';
      return;
    }
    detailsContainer.style.display = 'block';

    const acuteHoldDays = (appState.recommendation && appState.recommendation.acuteHoldDays) ? appState.recommendation.acuteHoldDays : 0;
    appState.fullSchedule = buildFullMedicationSchedule(selected.dailyDetails, appState.daysSupply, appState.startDate, acuteHoldDays);

    // Toggle container views
    const calView = document.getElementById('medicationCalendarContainer');
    const splitView = document.getElementById('splitScheduleContainer');
    const weeklyView = document.getElementById('weeklyScheduleContainer');

    if (appState.scheduleView === 'calendar') {
      calView.style.display = 'block';
      splitView.style.display = 'none';
      weeklyView.style.display = 'none';
      UI.renderMedicationCalendar();
    } else if (appState.scheduleView === 'split') {
      calView.style.display = 'none';
      splitView.style.display = 'block';
      weeklyView.style.display = 'none';
      UI.renderSplitSchedule();
    } else {
      calView.style.display = 'none';
      splitView.style.display = 'none';
      weeklyView.style.display = 'block';
      UI.renderWeeklyTable(selected);
    }
  },

    renderMedicationCalendar() {
    const container = document.getElementById('medicationCalendarContainer');
    if (!container) return;

    const selected = appState.regimenCandidates[appState.selectedCandidateIdx];
    if (!selected) return;

    const acuteHoldDays = (appState.recommendation && appState.recommendation.acuteHoldDays) ? appState.recommendation.acuteHoldDays : 0;
    const monthlySets = generateMonthlyCalendars(appState.startDate, appState.daysSupply, selected.dailyDetails, acuteHoldDays);

    let html = `
      <!-- Pill Graphic Legend -->
      <div class="pill-legend-bar">
        <span style="color:#0f172a; font-weight:700;">สัญลักษณ์เม็ดยา:</span>
        <div class="pill-legend-item">
          <svg class="pill-svg full" viewBox="0 0 24 24" width="22" height="22" style="vertical-align:middle;">
            <circle cx="12" cy="12" r="9.5" fill="#ef8d2f" stroke="#ef8d2f" stroke-width="1.5"/>
            <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
          </svg>
          <span>Warfarin 2 mg (สีส้ม/ม่วง)</span>
        </div>
        <div class="pill-legend-item">
          <svg class="pill-svg full" viewBox="0 0 24 24" width="22" height="22" style="vertical-align:middle;">
            <circle cx="12" cy="12" r="9.5" fill="#175da8" stroke="#175da8" stroke-width="1.5"/>
            <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
          </svg>
          <span>Warfarin 3 mg (สีฟ้า)</span>
        </div>
        <div class="pill-legend-item">
          <svg class="pill-svg full" viewBox="0 0 24 24" width="22" height="22" style="vertical-align:middle;">
            <circle cx="12" cy="12" r="9.5" fill="#e24a93" stroke="#e24a93" stroke-width="1.5"/>
            <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
          </svg>
          <span>Warfarin 5 mg (สีชมพู)</span>
        </div>
        <div class="pill-legend-item">
          <svg class="pill-svg half" viewBox="0 0 24 24" width="22" height="22" style="vertical-align:middle;">
            <circle cx="12" cy="12" r="9.5" fill="#ffffff" stroke="#175da8" stroke-width="2"/>
            <path d="M 12,2.5 A 9.5,9.5 0 0,0 12,21.5 Z" fill="#175da8"/>
            <line x1="12" y1="2.5" x2="12" y2="21.5" stroke="#1e293b" stroke-width="1.5"/>
            <text x="16.5" y="15" font-size="7.5" font-weight="900" fill="#175da8" text-anchor="middle" font-family="system-ui, sans-serif">½</text>
          </svg>
          <span style="font-weight:700; color:#1e40af;">ครึ่งเม็ด (½ เม็ด)</span>
        </div>
        <div class="pill-legend-item">
          <svg class="pill-svg hold" viewBox="0 0 24 24" width="22" height="22" style="vertical-align:middle;">
            <circle cx="12" cy="12" r="9.5" fill="#fee2e2" stroke="#dc2626" stroke-width="2" stroke-dasharray="3,2"/>
            <line x1="7" y1="7" x2="17" y2="17" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/>
            <line x1="17" y1="7" x2="7" y2="17" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
          <span style="color:var(--danger); font-weight:700;">หยุดรับประทานยา (HOLD 0 mg)</span>
        </div>
      </div>
    `;

    monthlySets.forEach((mSet, idx) => {
      html += `
        <div class="month-calendar-block">
          <div class="month-header">
            <h4>📅 ชุดที่ ${idx + 1}: ${mSet.title}</h4>
            <span class="month-badge">รับประทาน ${mSet.activeDaysCount} วันในเดือนนี้</span>
          </div>
          
          <div class="calendar-weekday-bar">
            <div class="weekday-col">จันทร์ (Mon)</div>
            <div class="weekday-col">อังคาร (Tue)</div>
            <div class="weekday-col">พุธ (Wed)</div>
            <div class="weekday-col">พฤหัสบดี (Thu)</div>
            <div class="weekday-col">ศุกร์ (Fri)</div>
            <div class="weekday-col sat">เสาร์ (Sat)</div>
            <div class="weekday-col sun">อาทิตย์ (Sun)</div>
          </div>

          <div class="calendar-grid">
      `;

      mSet.cells.forEach(cell => {
        if (cell.type === 'empty') {
          html += `<div class="calendar-cell empty-cell"></div>`;
        } else if (cell.type === 'inactive') {
          const satClass = cell.weekdayIdx === 5 ? 'sat-cell' : '';
          const sunClass = cell.weekdayIdx === 6 ? 'sun-cell' : '';
          html += `
            <div class="calendar-cell inactive-cell ${satClass} ${sunClass}">
              <div class="cal-cell-top">
                <span class="cal-date-num">${cell.day}</span>
              </div>
            </div>
          `;
        } else {
          // Active treatment cell
          const satClass = cell.weekdayIdx === 5 ? 'sat-cell' : '';
          const sunClass = cell.weekdayIdx === 6 ? 'sun-cell' : '';
          const holdClass = cell.isHold ? 'hold-day' : '';

          html += `
            <div class="calendar-cell active-treatment ${satClass} ${sunClass} ${holdClass}">
              <div class="cal-cell-top">
                <span class="cal-date-num">${cell.day}</span>
                ${cell.isHold ? '<span class="badge-rank" style="background:#dc2626; color:#fff; font-size:0.65rem;">HOLD</span>' : ''}
              </div>
              <div class="cal-dose-badge">
                ${cell.isHold ? 'หยุดยา' : `${cell.dose} mg`}
              </div>
              <div>
                ${cell.isHold ? '<div class="pill-group-cell">' + (typeof renderHoldPillVisual === 'function' ? renderHoldPillVisual() : '<span class="pill-icon hold"></span>') + '</div>' : renderPillVisual(cell.tablets)}
              </div>
              <div class="cal-tab-caption">
                ${cell.note}
              </div>
            </div>
          `;
        }
      });

      html += `
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
  },


  renderSplitSchedule() {
    const tbody = document.getElementById('splitScheduleTbody');
    if (!tbody) return;

    tbody.innerHTML = appState.fullSchedule.map(row => {
      const rowClass = row.isHold ? 'hold-row' : '';
      const pillVisual = row.isHold
        ? '<div class="pill-group-cell"><span class="pill-icon hold"></span></div>'
        : renderPillVisual(row.tablets);
      const pillBadges = row.isHold
        ? '<span class="pill-badge pill-hold">🛑 HOLD</span>'
        : (row.tablets || []).map(t => `<span class="pill-badge pill-${t.strength}">${t.tablets === 0.5 ? '½' : t.tablets} × ${t.strength}mg</span>`).join(' ');

      return `
        <tr class="${rowClass}">
          <td><strong>#${row.dayIndex}</strong></td>
          <td>${row.dateLabel}</td>
          <td>${row.weekdayName}</td>
          <td><strong>${row.isHold ? '0 mg' : `${row.dose} mg`}</strong></td>
          <td>
            <div style="display:flex; flex-direction:column; align-items:center; gap:4px;">
              ${pillVisual}
              <div style="display:flex; gap:2px; flex-wrap:wrap; justify-content:center;">${pillBadges}</div>
            </div>
          </td>
          <td style="text-align: left;">${row.note}</td>
        </tr>
      `;
    }).join('');
  },

  renderWeeklyTable(selected) {
    const tbody = document.getElementById('weeklyScheduleTbody');
    if (!tbody) return;
    const startDay = appState.startDayIdx;

    tbody.innerHTML = selected.dailyDetails.map((item, idx) => {
      const dayNameIdx = (startDay + idx) % 7;
      const dayName = DAY_NAMES_TH[dayNameIdx];
      
      const pillText = item.tablets.map(t => {
        const countStr = (t.tablets === 0.5) ? 'ครึ่งเม็ด (½)' : `${t.tablets} เม็ด`;
        return `Warfarin ${t.strength} mg: ${countStr}`;
      }).join(', ') || 'หยุดยา (0 mg)';

      const pillVisual = renderPillVisual(item.tablets);
      const pillIcons = item.tablets.map(t => {
        return `<span class="pill-badge pill-${t.strength}">${t.tablets === 0.5 ? '½' : t.tablets} × ${t.strength}mg</span>`;
      }).join('') || '<span class="pill-badge pill-hold">Hold (0 mg)</span>';

      return `
        <tr>
          <td class="day-name">วัน${dayName}</td>
          <td style="font-weight: 700;">${item.dose} mg</td>
          <td style="text-align: left;">${pillText}</td>
          <td>
            <div style="display:flex; flex-direction:column; align-items:center; gap:4px;">
              ${pillVisual}
              <div style="display:flex; gap:2px; flex-wrap:wrap; justify-content:center;">${pillIcons}</div>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  renderDispense() {
    const card = document.getElementById('dispenseCard');
    const content = document.getElementById('dispenseSummaryContent');
    const selected = appState.regimenCandidates[appState.selectedCandidateIdx];
    if (!selected) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'block';

    const plan=dispenseFromSchedule(appState.fullSchedule,appState.dispenseMode);
    if(!plan){this.clearPlanning();return;}
    appState.dispensePlan = plan;

    let html = `
      <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.75rem;">
        สำหรับระยะเวลาการรักษา <strong>${appState.daysSupply} วัน</strong> (QA: ${plan.mode==='split'?'ปัดขึ้นรายวัน ไม่ใช้ครึ่งเม็ดเหลือข้ามวัน':'ปัดขึ้นรวมตามจำนวนเม็ดที่ใช้'}):
      </p>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem;">
    `;

    plan.rows.forEach(r => {
      html += `
        <div style="border: 1px solid var(--border); border-radius: 8px; padding: 0.75rem; background: #fafafa;">
          <div style="font-size: 0.8rem; font-weight: 700; color: #334155;">Warfarin ขนาด ${r.strength} mg</div>
          <div style="font-size: 1.4rem; font-weight: 800; color: var(--primary); margin: 0.2rem 0;">
            ${r.dispenseTablets} <span style="font-size: 0.85rem; font-weight: 600;">เม็ด</span>
          </div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">
            (ใช้จริง ${r.exactUnits} เม็ด ${r.spareHalves > 0 ? `| สำรอง ${r.spareHalves} ครึ่งเม็ด` : ''})
          </div>
        </div>
      `;
    });

    html += `</div>`;
    content.innerHTML = html;
  },

  generateEMRNote() {
    const selected=appState.regimenCandidates[appState.selectedCandidateIdx];
    document.getElementById('emrTextarea').value=selected?['QA SYNTHETIC CASE ONLY — NO CLINICAL ORDER','Review: '+appState.recommendation.review.route,'Confirmed arithmetic: '+selected.twd+' mg/week','Clinical EMR export disabled.'].join('\n'):'';
  },

  renderTTRTable() {
    const tbody = document.getElementById('inrHistoryTbody');
    tbody.innerHTML = appState.inrRecords.map((r, i) => {
      const lo=Number(document.getElementById('ttrTargetLow').value),hi=Number(document.getElementById('ttrTargetHigh').value);const valid=lo>0&&hi>lo&&Number(r.inr)>0;const inTarget=valid&&r.inr>=lo&&r.inr<=hi;
      return `
        <tr>
          <td>${i + 1}</td>
          <td><input type="date" class="form-control form-control-sm inr-date-input" value="${r.date}" data-idx="${i}"></td>
          <td><input type="number" step="0.01" class="form-control form-control-sm inr-val-input" value="${r.inr}" data-idx="${i}" style="width: 80px; margin: 0 auto;"></td>
          <td>${lo>0&&hi>lo?lo+' - '+hi:'—'}</td>
          <td><span class="pill-badge ${inTarget ? 'pill-3' : 'pill-hold'}">${valid?(inTarget?'In Target':'Out'):'—'}</span></td>
          <td><button type="button" class="btn btn-secondary btn-sm" onclick="UI.removeINRRow(${i})">❌</button></td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.inr-date-input').forEach(input => {
      input.addEventListener('change', (e) => {
        appState.inrRecords[e.target.dataset.idx].date = e.target.value; UI.clearTTR();
      });
    });
    tbody.querySelectorAll('.inr-val-input').forEach(input => {
      input.addEventListener('input', (e) => {
        appState.inrRecords[e.target.dataset.idx].inr = e.target.value; UI.clearTTR();
      });
    });
  },

  removeINRRow(idx) {
    appState.inrRecords.splice(idx, 1);this.clearTTR();
    this.renderTTRTable();
  },

  clearTTR(){for(const id of ['ttrScoreDisplay','ttrTotalDays','ttrInTargetDays','ttrDirectVisitPct','ttrStatusBadge','ttrClinicalAdvice'])document.getElementById(id).textContent='—';},
  calculateAndRenderTTR() {
    this.clearTTR();
    const advice=document.getElementById('ttrClinicalAdvice');
    if(!document.getElementById('ttrMaintenanceConfirmed').checked){advice.textContent='Confirm maintenance-only data (exclude first six weeks of treatment).';return;}
    const res=calculateTTRRosendaal(appState.inrRecords,document.getElementById('ttrTargetLow').value,document.getElementById('ttrTargetHigh').value);
    if(!res.ok){advice.textContent=res.error;return;}
    document.getElementById('ttrScoreDisplay').textContent=res.ttrPct+'%';
    document.getElementById('ttrTotalDays').textContent=res.totalDays+' วัน';
    document.getElementById('ttrInTargetDays').textContent=res.inRangeDays+' วัน';
    document.getElementById('ttrDirectVisitPct').textContent=res.directVisitPct+'%';
    document.getElementById('ttrStatusBadge').textContent='QA mathematical result only';
    advice.textContent='Observed span '+res.spanDays+' days; excluded gap days (>90): '+res.excludedDays+'. Confirm maintenance duration of at least six months for NICE AF assessment; not a clinical quality classification.';
  }
};

window.addEventListener('DOMContentLoaded', () => {
  UI.init();
});
