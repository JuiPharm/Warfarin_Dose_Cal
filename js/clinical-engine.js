/**
 * Warfarin Clinic Pro - Pure Clinical Computation Engine
 * Conforms to CHEST Guidelines & Thai Heart Association Warfarin Guidelines
 * QA candidate; clinical validation pending
 */

const INDICATIONS = {
  af: { label: 'Atrial Fibrillation / VTE Prophylaxis', min: 2.0, max: 3.0 },
  vte: { label: 'DVT / Pulmonary Embolism Treatment', min: 2.0, max: 3.0 },
  mech_avr: { label: 'Mechanical Aortic Valve (Low risk)', min: 2.0, max: 3.0 },
  mech_mvr: { label: 'Mechanical Mitral Valve / High Risk', min: 2.5, max: 3.5 },
  aps: { label: 'Antiphospholipid Syndrome (APS)', min: 2.5, max: 3.5 },
  custom: { label: 'Custom Range', min: 2.0, max: 3.0 }
};

const DAY_NAMES_TH = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
const DAY_NAMES_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Evaluates INR against guideline rules and returns clinical recommendations
 */
function evaluateClinicalGuideline(inr,currentTWD,targetMin,targetMax,modifiers={},indication='') {
  const review=typeof assessCase==='function'?assessCase({...modifiers,inr,weekly:currentTWD,low:targetMin,high:targetMax,indication}):{route:'incomplete',issues:['CDS module unavailable.'],notes:[]};
  const messages=[...review.issues,...review.notes];
  if(review.route==='isolated-deviation-review')messages.push('CHEST 2012 section 3.2: in previously stable patients with a single small deviation, review continued dose and repeat INR within 1–2 weeks; confirm applicability with clinician.');
  return {review,urgency:review.route==='emergency'?'danger':'warning',actionTitle:'QA review: '+review.route,actionDescription:'Synthetic case only; no automatic treatment order.',messages,canAutoGenerate:false,suggestedTWD:null,percentAdjustment:null,acuteHoldDays:0,boosterMg:0,vitaminK:null,bloodProduct:null,monitoring:null};
}

/**
 * Decompose a daily dose into tablet pieces (preferring single strength, minimal half tabs)
 */
function decomposeDoseToTablets(dailyDose, strengths, allowHalf) {
  if (dailyDose === 0) return [];
  const validStrengths = [...strengths].sort((a, b) => b - a);
  let bestCombination = null;
  let lowestScore = Infinity;

  const pieces = [];
  validStrengths.forEach(s => {
    pieces.push({ value: s, strength: s, count: 1 });
    if (allowHalf) pieces.push({ value: s / 2, strength: s, count: 0.5 });
  });

  function search(idx, remaining, chosen) {
    if (Math.abs(remaining) < 0.001) {
      const tabletCount = chosen.reduce((acc, c) => acc + c.count, 0);
      const halfCount = chosen.filter(c => c.count === 0.5).length;
      const usedStrengths = new Set(chosen.map(c => c.strength)).size;
      
      const score = (tabletCount * 10) + (halfCount * 15) + (usedStrengths * 25);
      if (score < lowestScore) {
        lowestScore = score;
        bestCombination = [...chosen];
      }
      return;
    }
    if (idx >= pieces.length || remaining < -0.001 || chosen.length >= 4) return;

    const piece = pieces[idx];
    const maxTake = Math.min(3, Math.floor((remaining + 0.001) / piece.value));
    for (let t = maxTake; t >= 0; t--) {
      for (let i = 0; i < t; i++) chosen.push(piece);
      search(idx + 1, remaining - (t * piece.value), chosen);
      for (let i = 0; i < t; i++) chosen.pop();
    }
  }

  search(0, dailyDose, []);

  if (!bestCombination) return null;
  const grouped = {};
  bestCombination.forEach(p => {
    grouped[p.strength] = (grouped[p.strength] || 0) + p.count;
  });

  return Object.keys(grouped).map(s => ({
    strength: Number(s),
    tablets: grouped[s]
  })).sort((a, b) => a.strength - b.strength);
}

/**
 * Generates 3 candidate regimens optimizing for patient simplicity and adherence
 */
function generateRegimens(targetTWD, strengths, allowHalf, startDayIdx) {
  const candidates = [];
  const targetDailyAvg = targetTWD / 7;

  // 1. Equal Daily Dose
  const roundedDaily = Math.round(targetDailyAvg * 2) / 2;
  if (Math.abs(roundedDaily * 7 - targetTWD) <= 1.0) {
    const decomp = decomposeDoseToTablets(roundedDaily, strengths, allowHalf);
    if (decomp) {
      const daily = Array(7).fill(roundedDaily);
      candidates.push({
        name: 'สูตรที่ 1: รับประทานเท่ากันทุกวัน (Equal Daily Dose)',
        tag: 'แนะนำอันดับ 1 - เข้าใจง่ายที่สุด',
        twd: roundedDaily * 7,
        diff: Math.abs(roundedDaily * 7 - targetTWD),
        dailyDoses: daily,
        dailyDetails: daily.map(d => ({ dose: d, tablets: decomp })),
        usedStrengths: new Set(decomp.map(x => x.strength)).size,
        halfDays: decomp.some(x => x.tablets % 1 !== 0) ? 7 : 0
      });
    }
  }

  // 2. Alternating Doses
  const possibleDailyDoses = [];
  strengths.forEach(s => {
    possibleDailyDoses.push(s);
    if (allowHalf) possibleDailyDoses.push(s / 2);
  });
  strengths.forEach(s1 => {
    strengths.forEach(s2 => {
      if (s1 === s2) {
        possibleDailyDoses.push(s1 + s2);
        if (allowHalf) possibleDailyDoses.push(s1 + s2 / 2);
      }
    });
  });
  const uniqueDoses = [...new Set(possibleDailyDoses)].sort((a, b) => a - b);

  for (let i = 0; i < uniqueDoses.length; i++) {
    for (let j = i; j < uniqueDoses.length; j++) {
      const d1 = uniqueDoses[i];
      const d2 = uniqueDoses[j];
      if (Math.abs(d2 - d1) > 2.5) continue;

      [ [4, 3], [3, 4], [5, 2], [2, 5] ].forEach(([count1, count2]) => {
        const sumTWD = (count1 * d1) + (count2 * d2);
        if (Math.abs(sumTWD - targetTWD) <= 0.5) {
          const decomp1 = decomposeDoseToTablets(d1, strengths, allowHalf);
          const decomp2 = decomposeDoseToTablets(d2, strengths, allowHalf);
          if (decomp1 && decomp2) {
            const daily = [];
            let c1 = count1, c2 = count2;
            for (let k = 0; k < 7; k++) {
              if (k % 2 === 0 && c1 > 0) { daily.push(d1); c1--; }
              else if (c2 > 0) { daily.push(d2); c2--; }
              else { daily.push(d1); c1--; }
            }

            const strengthsUsed = new Set([
              ...decomp1.map(x => x.strength),
              ...decomp2.map(x => x.strength)
            ]);

            if (strengthsUsed.size <= 2) {
              candidates.push({
                name: `สูตรสลับ: ${d2} mg (${count2} วัน) / ${d1} mg (${count1} วัน)`,
                tag: strengthsUsed.size === 1 ? 'ใช้ยาความแรงเดียว' : 'สลับขนาดใกล้เคียงกัน',
                twd: sumTWD,
                diff: Math.abs(sumTWD - targetTWD),
                dailyDoses: daily,
                dailyDetails: daily.map(d => ({
                  dose: d,
                  tablets: d === d1 ? decomp1 : decomp2
                })),
                usedStrengths: strengthsUsed.size,
                halfDays: (decomp1.some(x => x.tablets % 1 !== 0) ? count1 : 0) +
                          (decomp2.some(x => x.tablets % 1 !== 0) ? count2 : 0)
              });
            }
          }
        }
      });
    }
  }

  const unique = [];
  const seen = new Set();
  candidates.sort((a, b) => {
    if (a.diff !== b.diff) return a.diff - b.diff;
    if (a.usedStrengths !== b.usedStrengths) return a.usedStrengths - b.usedStrengths;
    return a.halfDays - b.halfDays;
  });

  candidates.forEach(c => {
    const key = c.dailyDoses.join('-');
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(c);
    }
  });

  return unique.slice(0, 3);
}

/**
 * Calculates hospital pharmacy dispensing with integer rounding up
 */
function calculateHospitalDispense(dailyDetails, daysSupply) {
  if (!dailyDetails || !dailyDetails.length) return null;
  const usageMap = {};

  for (let day = 0; day < daysSupply; day++) {
    const dayPlan = dailyDetails[day % 7];
    (dayPlan.tablets || []).forEach(t => {
      usageMap[t.strength] = (usageMap[t.strength] || 0) + t.tablets;
    });
  }

  const rows = Object.keys(usageMap).map(s => {
    const str = Number(s);
    const exact = usageMap[str];
    const dispenseTablets = Math.ceil(exact);
    const spareHalves = Math.round((dispenseTablets - exact) * 2);
    return {
      strength: str,
      exactUnits: exact,
      dispenseTablets: dispenseTablets,
      spareHalves: spareHalves
    };
  }).sort((a, b) => a.strength - b.strength);

  return { daysSupply, rows };
}

/**
 * Calculates Time in Therapeutic Range (TTR) using the Rosendaal Linear Interpolation Method
 */
function qaDate(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t:null;}
function dispenseFromSchedule(schedule,mode){
 if(!Array.isArray(schedule)||!schedule.length||!["bulk","split"].includes(mode))return null;
 const map=new Map();
 for(const day of schedule){
 if(!Array.isArray(day.tablets)||!Number.isFinite(day.dose)||day.dose<0)return null;
 let sum=0;const daily=new Map();
 for(const t of day.tablets){if(![2,3,5].includes(t.strength)||!Number.isFinite(t.tablets)||t.tablets<=0||!Number.isInteger(t.tablets*2))return null;sum+=t.strength*t.tablets;daily.set(t.strength,(daily.get(t.strength)||0)+t.tablets);}
 if(Math.abs(sum-day.dose)>1e-8)return null;
 for(const [strength,qty] of daily){const prev=map.get(strength)||{strength,exactUnits:0,splitWhole:0};prev.exactUnits+=qty;prev.splitWhole+=Math.ceil(qty);map.set(strength,prev);}
 }
 return {daysSupply:schedule.length,mode,rows:[...map.values()].sort((a,b)=>a.strength-b.strength).map(t=>{const dispenseTablets=mode==="split"?t.splitWhole:Math.ceil(t.exactUnits);return {strength:t.strength,exactUnits:t.exactUnits,dispenseTablets,spareHalves:Math.round((dispenseTablets-t.exactUnits)*2)};})};
}
function calculateTTRRosendaal(records,targetMin,targetMax){
 const lo=Number(targetMin),hi=Number(targetMax);
 const fail=error=>({ok:false,error,ttrPct:null,inRangeDays:null,totalDays:0,directVisitPct:null,excludedDays:0});
 if(targetMin===""||targetMax===""||!Number.isFinite(lo)||!Number.isFinite(hi)||lo<=0||hi<=lo)return fail("Confirm a valid INR target range.");
 if(!Array.isArray(records)||records.length<2)return fail("Enter at least two maintenance INR results.");
 const seen=new Set(),sorted=[];
 for(const r of records){const date=qaDate(r.date),inr=Number(r.inr);if(date===null||r.inr===""||!Number.isFinite(inr)||inr<=0)return fail("Invalid date or INR; correct all rows.");if(seen.has(date))return fail("Duplicate date: reconcile results before calculating.");seen.add(date);sorted.push({date,inr});}
 sorted.sort((a,b)=>a.date-b.date);
 let totalDays=0,inRangeDays=0,excludedDays=0;
 for(let i=1;i<sorted.length;i++){const a=sorted[i-1],b=sorted[i],n=(b.date-a.date)/86400000;if(n>90){excludedDays+=n;continue;}totalDays+=n;if(a.inr===b.inr){if(a.inr>=lo&&a.inr<=hi)inRangeDays+=n;continue;}const t1=(lo-a.inr)/(b.inr-a.inr),t2=(hi-a.inr)/(b.inr-a.inr);inRangeDays+=n*Math.max(0,Math.min(1,Math.max(t1,t2))-Math.max(0,Math.min(t1,t2)));}
 if(!totalDays)return {...fail("No eligible interval after excluding gaps over 90 days."),excludedDays};
 const round=v=>Math.round(v*100)/100;
 return {ok:true,ttrPct:round(100*inRangeDays/totalDays),inRangeDays:round(inRangeDays),totalDays,directVisitPct:round(100*sorted.filter(r=>r.inr>=lo&&r.inr<=hi).length/sorted.length),excludedDays,spanDays:(sorted.at(-1).date-sorted[0].date)/86400000};
}

/**
 * Builds full day-by-day medication schedule with date projection and acute hold handling
 */
function buildFullMedicationSchedule(dailyDetails, daysSupply, startDateStr, acuteHoldDays = 0) {
  if (!dailyDetails || !dailyDetails.length) return [];
  const baseDate = startDateStr ? new Date(startDateStr + 'T00:00:00Z') : new Date();
  const rows = [];
  
  const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

  for (let i = 0; i < daysSupply; i++) {
    const curDate = new Date(baseDate.getTime() + (i * 86400000));
    const day = curDate.getUTCDate();
    const month = thaiMonths[curDate.getUTCMonth()];
    const year = curDate.getUTCFullYear() + 543; // Buddhist Era
    const weekdayIdx = (curDate.getUTCDay() + 6) % 7; // 0=Mon, 6=Sun
    const weekdayName = DAY_NAMES_TH[weekdayIdx];

    const isHold = (i < acuteHoldDays);
    let dose = 0;
    let tablets = [];
    let note = '';

    if (isHold) {
      dose = 0;
      tablets = [];
      note = '🛑 หยุดรับประทานยา (HOLD WARFARIN 0 mg)';
    } else {
      const planDay = dailyDetails[i % 7];
      dose = planDay.dose;
      tablets = planDay.tablets || [];
      const parts = tablets.map(t => {
        const countStr = (t.tablets === 0.5) ? 'ครึ่งเม็ด (½)' : `${t.tablets} เม็ด`;
        return `Warfarin ${t.strength} mg: ${countStr}`;
      });
      note = parts.join(', ') || '0 mg';
    }

    rows.append ? null : rows.push({
      dayIndex: i + 1,
      dateObj: curDate,
      dateLabel: `${day} ${month} ${year.toString().slice(-2)}`,
      weekdayName: `วัน${weekdayName}`,
      weekdayIdx: weekdayIdx,
      dose: dose,
      tablets: tablets,
      isHold: isHold,
      note: note
    });
  }

  return rows;
}


/**
 * Helper to get color code for tablet strength
 */
function getStrengthHexColor(strength) {
  if (strength === 2) return '#ef8d2f'; // Orange/Purple
  if (strength === 3) return '#175da8'; // Blue
  if (strength === 5) return '#e24a93'; // Pink
  return '#1e40af';
}

function getStrengthColor(strength) {
  return getStrengthHexColor(strength);
}

/**
 * Renders authentic vector SVG pill icons with crystal-clear half-split (½) support
 * Vector SVGs are guaranteed to print on all printers (even if print background graphics is off!)
 */
function renderPillVisual(tablets) {
  if (!tablets || !tablets.length) {
    return '<span style="color:#64748b; font-size:0.75rem;">(0 mg)</span>';
  }
  let html = '<div class="pill-group-cell">';
  tablets.forEach(t => {
    if (t.tablets <= 0) return;
    const full = Math.floor(t.tablets);
    const hasHalf = Math.abs(t.tablets - full) >= 0.49;
    const color = getStrengthHexColor(t.strength);

    // 1. Full Tablets
    for (let i = 0; i < full; i++) {
      html += `<span class="pill-wrapper full" title="Warfarin ${t.strength} mg เต็มเม็ด (1 เม็ด)">` +
        `<svg class="pill-svg full" viewBox="0 0 24 24" width="24" height="24" style="vertical-align:middle; filter:drop-shadow(0 1px 2px rgba(0,0,0,0.15));">` +
        `<circle cx="12" cy="12" r="9.5" fill="${color}" stroke="${color}" stroke-width="1.5"/>` +
        `<line x1="12" y1="3.5" x2="12" y2="20.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>` +
        `</svg></span>`;
    }
    // 2. Half Tablet (ครึ่งเม็ด) - Explicit colored half, score line, and '½' mark
    if (hasHalf) {
      html += `<span class="pill-wrapper half" title="Warfarin ${t.strength} mg ครึ่งเม็ด (½ เม็ด)">` +
        `<svg class="pill-svg half" viewBox="0 0 24 24" width="24" height="24" style="vertical-align:middle; filter:drop-shadow(0 1px 2px rgba(0,0,0,0.15));">` +
        `<circle cx="12" cy="12" r="9.5" fill="#ffffff" stroke="${color}" stroke-width="2"/>` +
        `<path d="M 12,2.5 A 9.5,9.5 0 0,0 12,21.5 Z" fill="${color}"/>` +
        `<line x1="12" y1="2.5" x2="12" y2="21.5" stroke="#1e293b" stroke-width="1.5"/>` +
        `<text x="16.5" y="15" font-size="7.5" font-weight="900" fill="${color}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif">½</text>` +
        `</svg></span>`;
    }
  });
  html += '</div>';
  return html;
}

function renderHoldPillVisual() {
  return `<span class="pill-wrapper hold" title="หยุดยา (HOLD 0 mg)">` +
    `<svg class="pill-svg hold" viewBox="0 0 24 24" width="24" height="24" style="vertical-align:middle;">` +
    `<circle cx="12" cy="12" r="9.5" fill="#fee2e2" stroke="#dc2626" stroke-width="2" stroke-dasharray="3,2"/>` +
    `<line x1="7" y1="7" x2="17" y2="17" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/>` +
    `<line x1="17" y1="7" x2="7" y2="17" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/>` +
    `</svg></span>`;
}

/**
 * Generates structured calendar sets organized by actual calendar months
 */
function generateMonthlyCalendars(startDateStr, daysSupply, dailyDetails, acuteHoldDays = 0) {
  if (!dailyDetails || !dailyDetails.length || daysSupply <= 0) return [];
  const startDate = startDateStr ? new Date(startDateStr + 'T00:00:00Z') : new Date();
  const endDate = new Date(startDate.getTime() + ((daysSupply - 1) * 86400000));

  // Build treatment map: 'YYYY-MM-DD' -> { dose, tablets, isHold, note }
  const treatmentMap = {};
  for (let i = 0; i < daysSupply; i++) {
    const curDate = new Date(startDate.getTime() + (i * 86400000));
    const dKey = curDate.toISOString().split('T')[0];
    const isHold = (i < acuteHoldDays);

    if (isHold) {
      treatmentMap[dKey] = {
        dose: 0,
        tablets: [],
        isHold: true,
        note: '🛑 หยุดยา (HOLD 0 mg)'
      };
    } else {
      const planDay = dailyDetails[i % 7];
      const tStrs = (planDay.tablets || []).map(t => {
        const cnt = (t.tablets === 0.5) ? 'ครึ่งเม็ด (½)' : `${t.tablets} เม็ด`;
        return `${t.strength}mg: ${cnt}`;
      });
      treatmentMap[dKey] = {
        dose: planDay.dose,
        tablets: planDay.tablets || [],
        isHold: false,
        note: tStrs.join(' + ') || '0 mg'
      };
    }
  }

  // Find all distinct year-months
  const months = [];
  let curY = startDate.getUTCFullYear();
  let curM = startDate.getUTCMonth(); // 0-11
  const endY = endDate.getUTCFullYear();
  const endM = endDate.getUTCMonth();

  while ((curY < endY) || (curY === endY && curM <= endM)) {
    months.push({ year: curY, month: curM });
    curM++;
    if (curM > 11) {
      curM = 0;
      curY++;
    }
  }

  const thaiMonthNames = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const englishMonthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const resultMonths = [];

  months.forEach(({ year, month }) => {
    const firstDay = new Date(Date.UTC(year, month, 1));
    const lastDay = new Date(Date.UTC(year, month + 1, 0));
    const numDays = lastDay.getUTCDate();

    // In JS: getDay() 0=Sun, 1=Mon, ..., 6=Sat
    // Convert to Monday=0, ..., Saturday=5, Sunday=6
    const firstWeekdayIdx = (firstDay.getUTCDay() + 6) % 7;

    const cells = [];
    // 1. Pre-padding cells
    for (let p = 0; p < firstWeekdayIdx; p++) {
      cells.push({ type: 'empty' });
    }

    // 2. Days of this month
    let activeDaysInMonth = 0;
    for (let day = 1; day <= numDays; day++) {
      const dObj = new Date(Date.UTC(year, month, day));
      const dKey = dObj.toISOString().split('T')[0];
      const weekdayIdx = (dObj.getUTCDay() + 6) % 7;
      const isWeekend = (weekdayIdx === 5 || weekdayIdx === 6); // Sat or Sun

      if (treatmentMap[dKey]) {
        activeDaysInMonth++;
        const info = treatmentMap[dKey];
        cells.push({
          type: 'active',
          day: day,
          dateStr: dKey,
          weekdayIdx: weekdayIdx,
          isWeekend: isWeekend,
          dose: info.dose,
          tablets: info.tablets,
          isHold: info.isHold,
          note: info.note
        });
      } else {
        cells.push({
          type: 'inactive',
          day: day,
          dateStr: dKey,
          weekdayIdx: weekdayIdx,
          isWeekend: isWeekend
        });
      }
    }

    // 3. Post-padding to complete the last 7-day row
    while (cells.length % 7 !== 0) {
      cells.push({ type: 'empty' });
    }

    const titleTH = `เดือน${thaiMonthNames[month]} พ.ศ. ${year + 543} (${englishMonthNames[month]} ${year})`;

    resultMonths.push({
      year,
      month,
      title: titleTH,
      activeDaysCount: activeDaysInMonth,
      cells: cells
    });
  });

  return resultMonths;
}

// =============================================================================
// CLINICAL REFERENCE DATA: VITAMIN K1, BLOOD PRODUCTS & REFACTOR COMPARISON
// =============================================================================

const CLINICAL_DECISION_MATRIX = [
  {
    condition: 'INR 5.0 – 8.9 (ไม่มีเลือดออกรุนแรง & เสี่ยงต่ำ)',
    inrBadge: '5.0 – 8.9',
    bleeding: 'ไม่มี (None)',
    riskLevel: 'ความเสี่ยงต่ำ (Low Risk)',
    warfarinAction: 'งดยา 1–2 มื้อ',
    vitKAction: 'ไม่ต้องให้ (No Vitamin K1)',
    bloodProducts: 'ไม่ต้องให้',
    monitoring: 'ติดตาม INR จนเข้าเป้าหมาย แล้วเริ่มยาใหม่โดยลด TWD ลง 10%–20%',
    statusClass: 'status-warning'
  },
  {
    condition: 'INR 5.0 – 8.9 (ไม่มีเลือดออกรุนแรง แต่เสี่ยงเลือดออกสูง)',
    inrBadge: '5.0 – 8.9',
    bleeding: 'ไม่มี (None)',
    riskLevel: 'ความเสี่ยงสูง (High Risk: อายุ ≥ 65, ประวัติ GI bleed, eGFR < 30, ใช้ antiplatelet)',
    warfarinAction: 'งดยา 1–2 มื้อ',
    vitKAction: 'Oral Vitamin K1: 1.0 – 2.5 mg (ทาน 1 ครั้ง)',
    bloodProducts: 'ไม่ต้องให้',
    monitoring: 'ตรวจ INR ซ้ำใน 24–48 ชม. แล้วปรับลด TWD ลง 10%–20%',
    statusClass: 'status-warning-high'
  },
  {
    condition: 'INR ≥ 9.0 (ไม่มีเลือดออกรุนแรง)',
    inrBadge: '≥ 9.0',
    bleeding: 'ไม่มี (None)',
    riskLevel: 'วิกฤต (Critical High INR)',
    warfarinAction: 'งดยาชั่วคราว (1–2 วัน)',
    vitKAction: 'Oral Vitamin K1: 2.5 – 5.0 mg (ทาน 1 ครั้ง)',
    bloodProducts: 'ไม่ต้องให้',
    monitoring: 'ตรวจ INR ซ้ำใน 24 ชม. หากยังสูงพิจารณาให้ oral Vit K1 ซ้ำ 1.0–2.0 mg',
    statusClass: 'status-danger'
  },
  {
    condition: 'Major / Life-Threatening Bleeding (ระดับ INR ใดๆ)',
    inrBadge: 'ระดับใดๆ (Any)',
    bleeding: 'เลือดออกรุนแรง / วิกฤตคุกคามชีวิต (Major Bleeding)',
    riskLevel: 'ฉุกเฉินสูงสุด (Life-Threatening)',
    warfarinAction: 'หยุดยาทันที (Stop Immediately)',
    vitKAction: 'IV Vitamin K1: 10 mg (Slow IV Infusion อย่างน้อย 30 นาที)',
    bloodProducts: '4-Factor PCC (25–50 IU/kg) หรือ FFP (15 mL/kg) หากไม่มี PCC',
    monitoring: 'เจาะ INR ซ้ำใน 30 นาที (หลัง PCC) หรือติดตามทุก 12 ชม. ให้ Vit K1 ซ้ำได้ทุก 12 ชม.',
    statusClass: 'status-critical'
  }
];

const PHARMACOLOGY_RULES = [
  {
    name: 'Oral Vitamin K1 (Phytonadione)',
    route: 'รับประทาน (PO)',
    routeType: 'oral',
    onset: '8 – 24 ชั่วโมง',
    peak: '24 ชั่วโมง',
    precautions: 'เป็นเส้นทางที่ปลอดภัยที่สุด หลีกเลี่ยงการใช้ขนาดสูงเกินไปเพื่อป้องกันภาวะดื้อยาวาร์ฟาริน (Warfarin Resistance) เมื่อเริ่มยาใหม่'
  },
  {
    name: 'IV Vitamin K1 (Phytonadione)',
    route: 'หยดเข้าทางหลอดเลือดดำช้าๆ (Slow IV Infusion)',
    routeType: 'iv',
    onset: '6 – 8 ชั่วโมง',
    peak: '12 – 24 ชั่วโมง',
    precautions: 'ต้องผสมสารน้ำหยดช้าๆ อย่างน้อย 30 นาที เพื่อป้องกันปฏิกิริยาแพ้รุนแรง (Anaphylaxis/Hypotension) | ❌ ห้ามฉีด IM หรือ SC เนื่องจากดูดซึมไม่แน่นอนและเสี่ยงต่อการเกิดก้อนเลือดอุดกั้น (Hematoma)'
  },
  {
    name: '4-Factor PCC (Prothrombin Complex Concentrate)',
    route: 'IV Direct / Infusion',
    routeType: 'pcc',
    onset: 'ทันที (ภายใน 15 – 30 นาที)',
    peak: 'ทันที',
    precautions: 'เป็น First-line Agent ในการแก้ไขภาวะเลือดออกวิกฤต เนื่องจากมีปริมาณ Clotting Factors II, VII, IX, X เข้มข้น และใช้ปริมาตรสารน้ำน้อย'
  },
  {
    name: 'FFP (Fresh Frozen Plasma)',
    route: 'IV Infusion',
    routeType: 'ffp',
    onset: 'ช้ากว่า PCC (ต้องใช้เวลาละลายและให้ปริมาตรมาก)',
    peak: 'หลายชั่วโมง',
    precautions: 'ใช้เป็น Second-line เมื่อไม่มี PCC | ขนาดบริหารมาตรฐาน 15 mL/kg หรือ 2–4 units | ระวังภาวะน้ำเกิน (Fluid Overload)'
  }
];

const CODE_REFACTOR_COMPARISON = [
  {
    domain: 'การคำนวณขนาดยาประจำสัปดาห์ (TWD Calculation)',
    legacy: 'นำขนาดยาที่สั่งหยุดชั่วคราว (Hold dose เช่น 5 mg) ไปลบออกจาก Total Weekly Dose (TWD) ถาวร',
    refactored: 'แยกสัปดาห์แรก (Acute Transition) ออกจากสัปดาห์ถัดไป (Maintenance Regimen) อย่างเด็ดขาด',
    clinicalImpact: 'ป้องกันภาวะผู้ป่วยได้รับยาต่ำกว่ามาตรฐานถาวร (Permanent Underdosing) ลดความเสี่ยงต่อการเกิดลิ่มเลือดอุดตันซ้ำ (Thromboembolism/Stroke)',
    badge: 'ความปลอดภัยสูง (Critical)'
  },
  {
    domain: 'การคำนวณ TTR (Rosendaal Interpolation)',
    legacy: 'คำนวณแบบ Simple Percentage (PINRR) หรือประมวลผลช่วงวันที่นัดเจาะผิดพลาดเมื่อวันนัดไม่สม่ำเสมอ',
    refactored: 'ใช้ Linear Interpolation ตามวิธี Rosendaal Method คำนวณตามจำนวนวันจริง (Person-Time)',
    clinicalImpact: 'ได้ค่า TTR ที่สะท้อนคุณภาพการควบคุมระดับยาที่แท้จริงตามมาตรฐานสากล (Target TTR ≥ 65% – 70%)',
    badge: 'มาตรฐานสากล (Gold Standard)'
  },
  {
    domain: 'การจัดการภาวะ INR สูงวิกฤต (High INR Crisis)',
    legacy: 'คำนวณเฉพาะการลดขนาดยา โดยไม่ได้ประเมินภาวะ Bleeding และปัจจัยเสี่ยงร่วม',
    refactored: 'ประมวลผล Rule-Based Engine ครอบคลุมทั้ง INR, Bleeding Severity, High Risk Factors และชนิดลิ้นหัวใจ',
    clinicalImpact: 'แนะนำการสั่งใช้อย่างถูกต้อง ทั้งชนิดขนาดยา (Oral/IV Vitamin K1) และสารทดแทน Blood Products ตาม Guideline',
    badge: 'แนวทาง CHEST / THA'
  },
  {
    domain: 'การจัดตารางเม็ดยา (Tablet Fractional Allocation)',
    legacy: 'กระจายเม็ดยาโดยอาจเกิดเศษยารายวันที่ไม่สามารถหักเม็ดได้จริง',
    refactored: 'คำนวณจับคู่ความแรงเม็ดยาที่มีจริง (2, 3, 5 mg) พร้อมรองรับการหักครึ่งเม็ด (0.5 เม็ด) และเกลี่ยขนาดยาลงตารางรายวันสม่ำเสมอ',
    clinicalImpact: 'ผู้ป่วยทานยาง่าย ไม่สับสน ลดความคลาดเคลื่อนทางยา (Medication Error)',
    badge: 'ความร่วมมือในการทานยา (Adherence)'
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    evaluateClinicalGuideline,
    decomposeDoseToTablets,
    generateRegimens,
    calculateHospitalDispense,
    calculateTTRRosendaal,
    buildFullMedicationSchedule,
    getStrengthColor,
    renderPillVisual,
    generateMonthlyCalendars,
    CLINICAL_DECISION_MATRIX,
    PHARMACOLOGY_RULES,
    CODE_REFACTOR_COMPARISON
  };
}
