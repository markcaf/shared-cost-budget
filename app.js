const STORAGE_KEYS = {
    DEFAULT: 'budgetDefaultConfigV2',
    HISTORY: 'budgetHistoryV2',
    DRAFT: 'budgetAutoDraftV3',
    THEME: 'budgetThemeV1'
};

document.addEventListener('DOMContentLoaded', () => {
    initTheme();

    document.getElementById('btn-add-utility').addEventListener('click', () => {
        const row = addUtilityField('', '', 1);
        calculateLiveReport();
        const nameInput = row.querySelector('.ut-name');
        if (nameInput) nameInput.focus();
    });

    document.querySelectorAll('.preset-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const name = chip.getAttribute('data-preset') || '';
            const freq = parseInt(chip.getAttribute('data-freq'), 10) || 1;
            const row = addUtilityField(name, '', freq);
            calculateLiveReport();
            const amountInput = row.querySelector('.ut-amount');
            if (amountInput) {
                amountInput.focus();
            }
            showToast(`Aggiunta voce "${name}"`, 'info');
        });
    });

    document.getElementById('name1').addEventListener('input', updateNames);
    document.getElementById('name2').addEventListener('input', updateNames);

    setupInputListeners();

    // Priorità caricamento: Bozza corrente -> Default salvato -> Stato iniziale vuoto
    const savedDraft = localStorage.getItem(STORAGE_KEYS.DRAFT);
    const savedDefault = localStorage.getItem(STORAGE_KEYS.DEFAULT);

    if (savedDraft) {
        try {
            loadConfig(JSON.parse(savedDraft), false);
        } catch (e) {
            addUtilityField();
            calculateLiveReport();
        }
    } else if (savedDefault) {
        try {
            loadConfig(JSON.parse(savedDefault), false);
        } catch (e) {
            addUtilityField();
            calculateLiveReport();
        }
    } else {
        addUtilityField();
        updateNames();
        calculateLiveReport();
    }

    document.getElementById('manual-rent-toggle').addEventListener('change', (e) => {
        const container = document.getElementById('manual-rent-container');
        container.style.display = e.target.checked ? 'block' : 'none';
        if (e.target.checked) {
            const inc1 = Math.max(0, parseFloat(document.getElementById('income1').value) || 0);
            const inc2 = Math.max(0, parseFloat(document.getElementById('income2').value) || 0);
            const rentInput = document.getElementById('rent-perc-1');
            if ((inc1 + inc2) > 0 && parseFloat(rentInput.value) === 50) {
                rentInput.value = Math.round((inc1 / (inc1 + inc2)) * 100);
            }
        }
        calculateLiveReport();
    });

    document.getElementById('manual-quota-toggle').addEventListener('change', (e) => {
        const container = document.getElementById('manual-quota-container');
        container.style.display = e.target.checked ? 'block' : 'none';
        if (e.target.checked) {
            const forcedInput = document.getElementById('forced-quota-1');
            if (!parseFloat(forcedInput.value)) {
                const current1 = parseCurrencyText(document.getElementById('final-1').textContent);
                if (current1 > 0) forcedInput.value = Math.round(current1);
            }
        }
        calculateLiveReport();
    });

    document.getElementById('btn-save').addEventListener('click', saveToHistory);
    document.getElementById('btn-set-default').addEventListener('click', saveAsDefault);
    document.getElementById('btn-reset-default').addEventListener('click', () => {
        if (confirm("Vuoi azzerare tutti i campi e rimuovere la configurazione di default?")) {
            localStorage.removeItem(STORAGE_KEYS.DEFAULT);
            localStorage.removeItem(STORAGE_KEYS.DRAFT);
            location.reload();
        }
    });
    document.getElementById('btn-print').addEventListener('click', () => window.print());
    document.getElementById('btn-clear-history').addEventListener('click', () => {
        if (confirm("Svuotare tutto lo storico salvato?")) {
            localStorage.removeItem(STORAGE_KEYS.HISTORY);
            renderHistory();
            showToast("Storico svuotato", "success");
        }
    });

    // Toolbar Report: Copia, Esporta JSON, Importa JSON
    document.getElementById('btn-copy-summary').addEventListener('click', copySummaryToClipboard);
    document.getElementById('btn-export-json').addEventListener('click', exportConfigJson);
    document.getElementById('btn-import-json').addEventListener('click', () => {
        document.getElementById('import-file-input').click();
    });
    document.getElementById('import-file-input').addEventListener('change', importConfigJson);

    // Bottone salto rapido mobile
    const mobileJumpBtn = document.getElementById('btn-mobile-jump');
    if (mobileJumpBtn) {
        mobileJumpBtn.addEventListener('click', () => {
            const reportEl = document.getElementById('main-report');
            const sidebarEl = document.getElementById('sidebar-config');
            const rect = reportEl.getBoundingClientRect();
            if (rect.top > 120) {
                reportEl.scrollIntoView({ behavior: 'smooth' });
            } else {
                sidebarEl.scrollIntoView({ behavior: 'smooth' });
            }
        });
        window.addEventListener('scroll', updateMobileJumpLabel, { passive: true });
    }

    document.getElementById('report-date').textContent = new Date().toLocaleDateString('it-IT');
    renderHistory();
});

// ================================
// UTILITÀ & SICUREZZA
// ================================
function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function parseCurrencyText(text) {
    const cleaned = String(text || '').replace(/[^0-9,-]/g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
}

function formatEuro(val, decimals = 2) {
    const num = Number.isFinite(val) ? val : 0;
    return '€' + num.toLocaleString('it-IT', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'all 0.2s ease';
        setTimeout(() => toast.remove(), 220);
    }, 2800);
}

function initTheme() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
    }
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) {
        btn.addEventListener('click', () => {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            if (isDark) {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem(STORAGE_KEYS.THEME, 'light');
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem(STORAGE_KEYS.THEME, 'dark');
            }
        });
    }
}

function updateMobileJumpLabel() {
    const btn = document.getElementById('btn-mobile-jump');
    const reportEl = document.getElementById('main-report');
    if (!btn || !reportEl) return;
    const rect = reportEl.getBoundingClientRect();
    btn.textContent = rect.top > 120 ? 'Vedi Report ↓' : 'Modifica ↑';
}

function handleAutoSelectZero(e) {
    if (e.target.value === '0') {
        e.target.select();
    }
}

function setupInputListeners() {
    document.querySelectorAll('.sidebar input, .sidebar select').forEach(input => {
        input.removeEventListener('input', handleSidebarInput);
        input.addEventListener('input', handleSidebarInput);

        if (input.type === 'number') {
            input.removeEventListener('focus', handleAutoSelectZero);
            input.addEventListener('focus', handleAutoSelectZero);
        }
    });
}

function handleSidebarInput() {
    calculateLiveReport();
}

function updateNames() {
    const n1 = document.getElementById('name1').value.trim() || 'Utente 1';
    const n2 = document.getElementById('name2').value.trim() || 'Utente 2';
    
    document.querySelectorAll('.name1-display').forEach(el => el.textContent = n1);
    document.querySelectorAll('.name2-display').forEach(el => el.textContent = n2);
    return { n1, n2 };
}

// ================================
// GESTIONE SPESE DINAMICHE
// ================================
function getFreqLabel(freq) {
    const labels = {
        1: "Mensile",
        2: "Bimestrale",
        3: "Trimestrale",
        4: "Quadrimestrale",
        6: "Semestrale",
        12: "Annuale"
    };
    return labels[freq] || "Mensile";
}

function addUtilityField(name = "", amount = "", freq = 1) {
    const container = document.getElementById('utilities-container');
    const div = document.createElement('div');
    div.className = 'dynamic-row utility-row';

    const numAmount = parseFloat(amount);
    const displayAmount = (amount === '' || amount === null || amount === undefined || numAmount === 0) ? '' : numAmount;
    
    div.innerHTML = `
        <input type="text" class="ut-name" placeholder="Nome Spesa (es. Luce, Fibra)" value="${escapeHtml(name)}" aria-label="Nome spesa comune">
        <input type="number" class="ut-amount" placeholder="Importo €" value="${displayAmount}" min="0" step="0.01" aria-label="Importo spesa comune">
        <select class="ut-freq" aria-label="Frequenza spesa comune">
            <option value="1" ${freq == 1 ? 'selected' : ''}>Mensile</option>
            <option value="2" ${freq == 2 ? 'selected' : ''}>Bimestrale</option>
            <option value="3" ${freq == 3 ? 'selected' : ''}>Trimestrale</option>
            <option value="4" ${freq == 4 ? 'selected' : ''}>Quadrim.</option>
            <option value="6" ${freq == 6 ? 'selected' : ''}>Semestrale</option>
            <option value="12" ${freq == 12 ? 'selected' : ''}>Annuale</option>
        </select>
        <button type="button" class="btn-remove-row" title="Rimuovi voce" aria-label="Rimuovi voce">✕</button>
    `;

    div.querySelector('.btn-remove-row').addEventListener('click', () => {
        div.remove();
        calculateLiveReport();
    });

    container.appendChild(div);
    setupInputListeners();
    return div;
}

// ================================
// MOTORE DI CALCOLO & AGGIORNAMENTO UI
// ================================
function calculateLiveReport(referenceDateString = null, skipAutoSave = false) {
    const { n1, n2 } = updateNames();
    
    const inc1 = Math.max(0, parseFloat(document.getElementById('income1').value) || 0);
    const inc2 = Math.max(0, parseFloat(document.getElementById('income2').value) || 0);
    
    // Affitto / Mutuo principale
    const rentName = document.getElementById('exp-rent-name').value.trim() || 'Affitto / Mutuo';
    const rentRaw = Math.max(0, parseFloat(document.getElementById('exp-rent-amount').value) || 0);
    const rentFreq = parseInt(document.getElementById('exp-rent-freq').value, 10) || 1;
    const rentMonthly = rentRaw / rentFreq;

    // Spese 50/50 dinamiche
    let totalUtilitiesMonthly = 0;
    const utilitiesData = [];
    document.querySelectorAll('.utility-row').forEach(row => {
        const name = row.querySelector('.ut-name').value.trim() || 'Spesa Comune';
        const amount = Math.max(0, parseFloat(row.querySelector('.ut-amount').value) || 0);
        const freq = parseInt(row.querySelector('.ut-freq').value, 10) || 1;
        const monthly = amount / freq;
        totalUtilitiesMonthly += monthly;
        utilitiesData.push({ name, amount, freq, monthly });
    });

    const vouchers1 = Math.max(0, parseFloat(document.getElementById('vouchers').value) || 0);
    const vouchers2El = document.getElementById('vouchers2');
    const vouchers2 = vouchers2El ? Math.max(0, parseFloat(vouchers2El.value) || 0) : 0;
    const totalVouchers = vouchers1 + vouchers2;

    const extraFund = Math.max(0, parseFloat(document.getElementById('extra-fund').value) || 0);

    // Percentuali Pro-Quota
    let perc1, perc2;
    if (document.getElementById('manual-rent-toggle').checked) {
        const rawPct = parseFloat(document.getElementById('rent-perc-1').value);
        const clampedPct = Number.isFinite(rawPct) ? Math.max(0, Math.min(100, rawPct)) : 50;
        perc1 = clampedPct / 100;
        perc2 = 1 - perc1;
    } else {
        const totalIncome = inc1 + inc2;
        perc1 = totalIncome > 0 ? (inc1 / totalIncome) : 0.5;
        perc2 = totalIncome > 0 ? (inc2 / totalIncome) : 0.5;
    }

    const rent1 = rentMonthly * perc1;
    const rent2 = rentMonthly * perc2;
    const utilHead = totalUtilitiesMonthly / 2;

    const fixedHead1 = rent1 + utilHead;
    const fixedHead2 = rent2 + utilHead;

    const base1 = fixedHead1 + extraFund;
    const base2 = fixedHead2 + extraFund;

    let final1, final2;
    let noteText = "";

    if (document.getElementById('manual-quota-toggle').checked) {
        final1 = parseFloat(document.getElementById('forced-quota-1').value) || 0;
        const totalTargetConto = Math.ceil(base1 / 5) * 5 + Math.ceil(base2 / 5) * 5;
        final2 = totalTargetConto - final1;
        noteText = `Quota base di ${n1} impostata manualmente, quota di ${n2} bilanciata automaticamente.`;
    } else {
        final1 = Math.ceil(base1 / 5) * 5;
        final2 = Math.ceil(base2 / 5) * 5;
        noteText = `Gli importi sono arrotondati per eccesso a multipli di 5€ per garantire un piccolo cuscinetto attivo.`;
    }

    const adj1 = parseFloat(document.getElementById('adj-1').value) || 0;
    const adj2 = parseFloat(document.getElementById('adj-2').value) || 0;
    final1 += adj1;
    final2 += adj2;

    const finalTotal = final1 + final2;
    const fixedTotalMonthly = rentMonthly + totalUtilitiesMonthly;
    const surplus = finalTotal - fixedTotalMonthly;
    const totalGroceriesAvailable = Math.max(0, surplus) + totalVouchers;

    // ================================
    // AGGIORNAMENTO BADGE SIDEBAR
    // ================================
    const p1PctStr = (perc1 * 100).toFixed(0);
    const p2PctStr = (perc2 * 100).toFixed(0);
    const splitBadge = document.getElementById('sidebar-split-badge');
    if (splitBadge) splitBadge.textContent = `${p1PctStr}% / ${p2PctStr}%`;

    const rentBadge = document.getElementById('sidebar-rent-monthly');
    if (rentBadge) rentBadge.textContent = `${formatEuro(rentMonthly)}/mese`;

    const utilsBadge = document.getElementById('sidebar-utils-monthly');
    if (utilsBadge) utilsBadge.textContent = `${formatEuro(totalUtilitiesMonthly)}/mese`;

    // ================================
    // AGGIORNAMENTO KPI & GRAFICO DONUT
    // ================================
    document.getElementById('perc-1').textContent = (perc1 * 100).toFixed(1) + '%';
    document.getElementById('perc-2').textContent = (perc2 * 100).toFixed(1) + '%';

    const kpiFixed1 = document.getElementById('kpi-fixed-1');
    const kpiFixed2 = document.getElementById('kpi-fixed-2');
    if (kpiFixed1) kpiFixed1.textContent = `Fisse: ${formatEuro(fixedHead1)}`;
    if (kpiFixed2) kpiFixed2.textContent = `Fisse: ${formatEuro(fixedHead2)}`;

    const kpiSplitSummary = document.getElementById('kpi-split-summary');
    if (kpiSplitSummary) kpiSplitSummary.textContent = `${p1PctStr}% / ${p2PctStr}%`;

    const splitBar1 = document.getElementById('split-bar-1');
    const splitBar2 = document.getElementById('split-bar-2');
    if (splitBar1 && splitBar2) {
        splitBar1.style.width = `${(perc1 * 100).toFixed(2)}%`;
        splitBar2.style.width = `${(perc2 * 100).toFixed(2)}%`;
    }

    document.getElementById('tot-rent').textContent = formatEuro(rentMonthly);
    document.getElementById('tot-utilities').textContent = formatEuro(totalUtilitiesMonthly);
    const totFixedEl = document.getElementById('tot-fixed');
    if (totFixedEl) totFixedEl.textContent = formatEuro(fixedTotalMonthly);

    // Grafico Donut SVG (Casa vs Utenze vs Extra/Cuscinetto)
    updateDonutChart(rentMonthly, totalUtilitiesMonthly, Math.max(0, surplus));

    // ================================
    // TABELLA SPESE DINAMICA
    // ================================
    const freqHintRent = rentFreq > 1
        ? `${formatEuro(rentRaw)} · ${getFreqLabel(rentFreq)}`
        : getFreqLabel(rentFreq);

    let tableHtml = `
        <tr>
            <td><strong>${escapeHtml(rentName)}</strong> <small>(${escapeHtml(freqHintRent)})</small></td>
            <td>${formatEuro(rentMonthly)}</td>
            <td class="tabular">
                <div class="quota-split-list">
                    <span>· ${escapeHtml(n1)}: <strong>${formatEuro(rent1)}</strong></span>
                    <span>· ${escapeHtml(n2)}: <strong>${formatEuro(rent2)}</strong></span>
                </div>
            </td>
            <td><span class="method-badge pro">Pro-quota (${p1PctStr}/${p2PctStr})</span></td>
        </tr>
    `;
    
    if (utilitiesData.length === 0) {
        tableHtml += `
            <tr>
                <td colspan="4" style="text-align:center; color: var(--text-muted); font-style: italic;">Nessuna spesa comune 50/50 inserita.</td>
            </tr>
        `;
    } else {
        utilitiesData.forEach(ut => {
            const utFreqText = ut.freq > 1
                ? `${formatEuro(ut.amount)} · ${getFreqLabel(ut.freq)}`
                : getFreqLabel(ut.freq);
            tableHtml += `
                <tr>
                    <td>${escapeHtml(ut.name)} <small>(${escapeHtml(utFreqText)})</small></td>
                    <td>${formatEuro(ut.monthly)}</td>
                    <td class="tabular"><small>${formatEuro(ut.monthly / 2)} a testa</small></td>
                    <td><span class="method-badge split">Diviso 50/50</span></td>
                </tr>
            `;
        });
    }

    tableHtml += `
        <tr class="row-subtotal">
            <td style="text-align: right;">Totale Spese Comuni (50/50):</td>
            <td>${formatEuro(totalUtilitiesMonthly)}</td>
            <td class="tabular"><small>${formatEuro(utilHead)} a testa</small></td>
            <td></td>
        </tr>
        <tr class="row-total-fixed">
            <td style="text-align: right;">Totale Spese Fisse (Affitto + Comuni):</td>
            <td>${formatEuro(fixedTotalMonthly)}</td>
            <td class="tabular">
                <div class="quota-split-list">
                    <span>· ${escapeHtml(n1)}: <strong>${formatEuro(fixedHead1)}</strong></span>
                    <span>· ${escapeHtml(n2)}: <strong>${formatEuro(fixedHead2)}</strong></span>
                </div>
            </td>
            <td><span class="method-badge total">Uscite Fisse</span></td>
        </tr>
        <tr>
            <td>Spesa Supermercato &amp; Varie</td>
            <td>${formatEuro(Math.max(0, surplus))} conto + ${formatEuro(totalVouchers)} buoni</td>
            <td class="tabular"><small>${formatEuro(totalGroceriesAvailable)}/mese utili</small></td>
            <td><span class="method-badge">Conto + Buoni</span></td>
        </tr>
    `;
    document.getElementById('report-table-body').innerHTML = tableHtml;

    // ================================
    // RIEPILOGO BONIFICI & IMPATTO REDDITO
    // ================================
    document.getElementById('final-1').textContent = formatEuro(final1);
    document.getElementById('final-2').textContent = formatEuro(final2);
    document.getElementById('final-total').textContent = formatEuro(finalTotal);
    document.getElementById('custom-quota-note').textContent = "Nota: " + noteText;

    const annualTotalEl = document.getElementById('annual-total');
    const annualFixedEl = document.getElementById('annual-fixed');
    if (annualTotalEl) annualTotalEl.textContent = formatEuro(finalTotal * 12, 0);
    if (annualFixedEl) annualFixedEl.textContent = formatEuro(fixedTotalMonthly * 12, 0);

    updateSalaryImpact('impact-1', inc1, final1);
    updateSalaryImpact('impact-2', inc2, final2);

    // Aggiorna anche barra sticky mobile
    const m1 = document.getElementById('mobile-final-1');
    const m2 = document.getElementById('mobile-final-2');
    const mt = document.getElementById('mobile-final-total');
    if (m1) m1.textContent = formatEuro(final1, 0);
    if (m2) m2.textContent = formatEuro(final2, 0);
    if (mt) mt.textContent = formatEuro(finalTotal, 0);

    // ================================
    // LOGICA & STATISTICHE & OPERATIVITÀ
    // ================================
    document.getElementById('logic-rent').textContent = formatEuro(rentMonthly);
    document.getElementById('logic-perc').textContent = `${p1PctStr}% / ${p2PctStr}%`;
    const logicUtilsTotal = document.getElementById('logic-utils-total');
    if (logicUtilsTotal) logicUtilsTotal.textContent = formatEuro(totalUtilitiesMonthly);
    const logicUtilsHead = document.getElementById('logic-utils-head');
    if (logicUtilsHead) logicUtilsHead.textContent = formatEuro(utilHead);
    const logicFixedTotal = document.getElementById('logic-fixed-total');
    if (logicFixedTotal) logicFixedTotal.textContent = `${formatEuro(fixedTotalMonthly)}/mese`;

    // Statistiche riquadro blu
    const statFixed1 = document.getElementById('stat-fixed-1');
    const statFixed2 = document.getElementById('stat-fixed-2');
    const statRentShare = document.getElementById('stat-rent-share');
    const statDailyFixed = document.getElementById('stat-daily-fixed');

    if (statFixed1) statFixed1.innerHTML = `${formatEuro(fixedHead1)}<small>/mese</small>`;
    if (statFixed2) statFixed2.innerHTML = `${formatEuro(fixedHead2)}<small>/mese</small>`;
    if (statRentShare) {
        const rentPctOfFixed = fixedTotalMonthly > 0 ? ((rentMonthly / fixedTotalMonthly) * 100).toFixed(1) : '0.0';
        statRentShare.textContent = `${rentPctOfFixed}%`;
    }
    if (statDailyFixed) {
        statDailyFixed.innerHTML = `${formatEuro(fixedTotalMonthly / 30)}<small>/gg</small>`;
    }

    const bufferCard = document.getElementById('logic-card-buffer');
    const bufferText = document.getElementById('logic-buffer-text');
    const bufferIcon = bufferCard ? bufferCard.querySelector('.logic-icon') : null;

    if (surplus < 0) {
        if (bufferCard) {
            bufferCard.classList.remove('green');
            bufferCard.classList.add('warning');
        }
        if (bufferIcon) {
            bufferIcon.classList.remove('green');
            bufferIcon.classList.add('warning');
        }
        if (bufferText) {
            bufferText.innerHTML = `
                <div class="calc-step tabular"><span>Versamenti sul conto:</span><strong>${formatEuro(finalTotal)}</strong></div>
                <div class="calc-step tabular"><span>Spese fisse (Affitto + Comuni):</span><strong>− ${formatEuro(fixedTotalMonthly)}</strong></div>
                <div class="calc-step highlight tabular"><span>Disavanzo mensile sul conto:</span><strong>− ${formatEuro(Math.abs(surplus))}/mese</strong></div>
                <p class="calc-subnote" style="margin-top:4px;">I versamenti attuali non coprono interamente le spese fisse: valuta di aumentare il fondo extra o rivedere gli aggiustamenti.</p>
            `;
        }
    } else {
        if (bufferCard) {
            bufferCard.classList.remove('warning');
            bufferCard.classList.add('green');
        }
        if (bufferIcon) {
            bufferIcon.classList.remove('warning');
            bufferIcon.classList.add('green');
        }
        if (bufferText) {
            const extraFundTotal = extraFund * 2;
            const roundingDiff = surplus - extraFundTotal;
            let originNote = '';
            if (extraFund > 0 && roundingDiff >= 0.005) {
                originNote = `Include ${formatEuro(extraFund)}/testa di fondo extra (${formatEuro(extraFundTotal)}) + ${formatEuro(roundingDiff)} di arrotondamento.`;
            } else if (extraFund > 0 && roundingDiff < -0.005) {
                originNote = `Quota fondo ${formatEuro(extraFund)}/testa (${formatEuro(extraFundTotal)}), rettificata dagli aggiustamenti.`;
            } else if (extraFund > 0) {
                originNote = `Corrisponde esattamente ai ${formatEuro(extraFund)}/testa di fondo extra (${formatEuro(extraFundTotal)}).`;
            } else {
                originNote = `Derivante dall'arrotondamento delle quote e dagli eventuali aggiustamenti.`;
            }

            bufferText.innerHTML = `
                <div class="calc-step tabular"><span>Versamenti sul conto:</span><strong>${formatEuro(finalTotal)}</strong></div>
                <div class="calc-step tabular"><span>Spese fisse (Affitto + Comuni):</span><strong>− ${formatEuro(fixedTotalMonthly)}</strong></div>
                <div class="calc-step highlight tabular"><span>Residuo netto sul conto:</span><strong>${formatEuro(surplus)}/mese</strong></div>
                <div class="calc-subnote">${originNote}</div>
                <div class="calc-step tabular"><span>Buoni pasto:</span><strong>+ ${formatEuro(totalVouchers)}</strong></div>
                <div class="calc-step final-usable tabular"><span>Utile per spesa &amp; varie:</span><strong>${formatEuro(totalGroceriesAvailable)}/mese</strong></div>
            `;
        }
    }

    document.getElementById('ops-quota-1').textContent = formatEuro(final1, 0);
    document.getElementById('ops-quota-2').textContent = formatEuro(final2, 0);

    const semBufferEl = document.getElementById('ops-semestral-buffer');
    if (semBufferEl) semBufferEl.textContent = formatEuro(Math.max(0, surplus) * 6, 0);

    let baseDate = new Date();
    if (referenceDateString) {
        const parts = referenceDateString.split(' - ')[0].split('/');
        if (parts.length === 3) baseDate = new Date(parts[2], parts[1] - 1, parts[0]);
    }

    document.getElementById('ops-check-mensile').textContent = "di " + baseDate.toLocaleString('it-IT', { month: 'long' });
    baseDate.setMonth(baseDate.getMonth() + 6);
    const nextMonth = baseDate.toLocaleString('it-IT', { month: 'long' });
    document.getElementById('ops-check-semestrale').textContent = nextMonth.charAt(0).toUpperCase() + nextMonth.slice(1) + ' ' + baseDate.getFullYear();

    const resultObj = { final1, final2, finalTotal, fixedTotalMonthly, surplus, totalGroceriesAvailable, utilitiesData };

    if (!skipAutoSave) {
        try {
            localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(buildConfigSnapshot(resultObj)));
        } catch (e) {
            // Ignora errori quota storage
        }
    }

    return resultObj;
}

function updateSalaryImpact(elementId, income, quota) {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (income > 0) {
        const pct = ((quota / income) * 100).toFixed(1);
        const remaining = income - quota;
        el.innerHTML = `Impegno: <strong>${pct}%</strong> · Residuo: <strong>${formatEuro(remaining, 0)}</strong>`;
    } else {
        el.innerHTML = `<span style="color: var(--text-muted);">Inserisci stipendio per % impegno</span>`;
    }
}

function updateDonutChart(rent, utils, buffer) {
    const total = rent + utils + buffer;
    const segRent = document.getElementById('donut-seg-rent');
    const segUtils = document.getElementById('donut-seg-utils');
    const segBuffer = document.getElementById('donut-seg-buffer');

    const lblRent = document.getElementById('legend-rent-pct');
    const lblUtils = document.getElementById('legend-utils-pct');
    const lblBuffer = document.getElementById('legend-buffer-pct');
    const centerTotal = document.getElementById('donut-center-total');

    if (centerTotal) {
        centerTotal.textContent = formatEuro(total, 0);
    }

    if (!segRent || !segUtils || !segBuffer) return;

    if (total <= 0) {
        segRent.setAttribute('stroke-dasharray', '0 100');
        segUtils.setAttribute('stroke-dasharray', '0 100');
        segBuffer.setAttribute('stroke-dasharray', '0 100');
        if (lblRent) lblRent.textContent = '0%';
        if (lblUtils) lblUtils.textContent = '0%';
        if (lblBuffer) lblBuffer.textContent = '0%';
        return;
    }

    const pRent = (rent / total) * 100;
    const pUtils = (utils / total) * 100;
    const pBuffer = (buffer / total) * 100;

    segRent.setAttribute('stroke-dasharray', `${pRent.toFixed(2)} ${(100 - pRent).toFixed(2)}`);
    segRent.setAttribute('stroke-dashoffset', '25');

    segUtils.setAttribute('stroke-dasharray', `${pUtils.toFixed(2)} ${(100 - pUtils).toFixed(2)}`);
    segUtils.setAttribute('stroke-dashoffset', (25 - pRent).toFixed(2));

    segBuffer.setAttribute('stroke-dasharray', `${pBuffer.toFixed(2)} ${(100 - pBuffer).toFixed(2)}`);
    segBuffer.setAttribute('stroke-dashoffset', (25 - pRent - pUtils).toFixed(2));

    if (lblRent) lblRent.textContent = `${Math.round(pRent)}%`;
    if (lblUtils) lblUtils.textContent = `${Math.round(pUtils)}%`;
    if (lblBuffer) lblBuffer.textContent = `${Math.round(pBuffer)}%`;
}

// ================================
// SALVATAGGIO, DEFAULT, STORICO & EXPORT
// ================================
function buildConfigSnapshot(calculatedData) {
    return {
        name1: document.getElementById('name1').value,
        name2: document.getElementById('name2').value,
        inc1: document.getElementById('income1').value,
        inc2: document.getElementById('income2').value,
        manualRentChecked: document.getElementById('manual-rent-toggle').checked,
        rentPerc1: document.getElementById('rent-perc-1').value,
        rentName: document.getElementById('exp-rent-name').value,
        rentAmount: document.getElementById('exp-rent-amount').value,
        rentFreq: document.getElementById('exp-rent-freq').value,
        utilities: calculatedData.utilitiesData,
        vouchers: document.getElementById('vouchers').value,
        vouchers2: document.getElementById('vouchers2') ? document.getElementById('vouchers2').value : 0,
        extraFund: document.getElementById('extra-fund').value,
        manualQuotaChecked: document.getElementById('manual-quota-toggle').checked,
        forcedQuota1: document.getElementById('forced-quota-1').value,
        adj1: document.getElementById('adj-1').value,
        adj2: document.getElementById('adj-2').value,
        final1: calculatedData.final1,
        final2: calculatedData.final2,
        finalTotal: calculatedData.finalTotal
    };
}

function getConfigObject() {
    const data = calculateLiveReport(null, true);
    return buildConfigSnapshot(data);
}

function loadConfig(config, shouldAutoSave = true) {
    document.getElementById('name1').value = config.name1 || 'Utente 1';
    document.getElementById('name2').value = config.name2 || 'Utente 2';
    document.getElementById('income1').value = config.inc1 ?? 0;
    document.getElementById('income2').value = config.inc2 ?? 0;
    
    document.getElementById('manual-rent-toggle').checked = Boolean(config.manualRentChecked);
    document.getElementById('manual-rent-container').style.display = config.manualRentChecked ? 'block' : 'none';
    document.getElementById('rent-perc-1').value = config.rentPerc1 ?? 50;

    document.getElementById('exp-rent-name').value = config.rentName || 'Affitto Casa';
    document.getElementById('exp-rent-amount').value = config.rentAmount ?? 0;
    document.getElementById('exp-rent-freq').value = config.rentFreq || 1;

    document.getElementById('utilities-container').innerHTML = '';
    if (Array.isArray(config.utilities) && config.utilities.length > 0) {
        config.utilities.forEach(ut => addUtilityField(ut.name, ut.amount, ut.freq));
    } else {
        addUtilityField();
    }

    document.getElementById('vouchers').value = config.vouchers ?? 0;
    if (document.getElementById('vouchers2')) {
        document.getElementById('vouchers2').value = config.vouchers2 ?? 0;
    }
    document.getElementById('extra-fund').value = config.extraFund ?? 0;
    
    document.getElementById('manual-quota-toggle').checked = Boolean(config.manualQuotaChecked);
    document.getElementById('manual-quota-container').style.display = config.manualQuotaChecked ? 'block' : 'none';
    document.getElementById('forced-quota-1').value = config.forcedQuota1 ?? 0;

    document.getElementById('adj-1').value = config.adj1 ?? 0;
    document.getElementById('adj-2').value = config.adj2 ?? 0;

    calculateLiveReport(null, !shouldAutoSave);
}

function saveAsDefault() {
    localStorage.setItem(STORAGE_KEYS.DEFAULT, JSON.stringify(getConfigObject()));
    showToast("Configurazione salvata come Default!", "success");
}

function saveToHistory() {
    const noteInput = document.getElementById('history-note');
    const note = noteInput.value.trim();
    if (!note) {
        noteInput.focus();
        return showToast("Inserisci una nota descrittiva per salvare nello storico.", "error");
    }

    const now = new Date();
    const config = getConfigObject();
    
    const historyItem = {
        id: Date.now(),
        date: now.toLocaleDateString('it-IT') + ' - ' + now.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
        note: note,
        config: config
    };

    let history = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY)) || [];
    history.unshift(historyItem); 
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    
    noteInput.value = '';
    renderHistory();
    showToast("Configurazione salvata nello storico", "success");
}

window.restoreHistoryItem = function(id) {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY)) || [];
    const item = history.find(i => i.id === id);
    if (!item) return;

    loadConfig(item.config, true);
    document.getElementById('report-date').textContent = item.date.split(' - ')[0] + " (Ripristinato)";
    calculateLiveReport(item.date, false); 
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Ripristinato: ${item.note}`, "info");
};

function renderHistory() {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY)) || [];
    const container = document.getElementById('history-list');
    
    if (history.length === 0) {
        container.innerHTML = "<p style='color: var(--text-muted); font-size: 0.9rem; text-align:center; padding: 16px 0;'>Nessun salvataggio presente nello storico.</p>";
        return;
    }

    container.innerHTML = history.map(item => {
        const itemId = Number(item.id) || 0;
        const n1 = item.config.name1 || 'U1';
        const n2 = item.config.name2 || 'U2';
        const f1 = formatEuro(Number(item.config.final1) || 0);
        const f2 = formatEuro(Number(item.config.final2) || 0);
        const ft = formatEuro(Number(item.config.finalTotal) || 0);

        return `
        <div class="history-item" onclick="restoreHistoryItem(${itemId})">
            <div class="history-item-content">
                <div>
                    <strong style="color:var(--primary); font-size: 0.95rem;">${escapeHtml(item.note)}</strong>
                    <small style="color:var(--text-muted); display:block; margin-top: 2px;">${escapeHtml(item.date)}</small>
                </div>
                <div style="text-align: right;" class="tabular">
                    <span style="font-weight:700; color:var(--primary); font-size: 0.9rem;">
                        <span style="color:var(--p1-color)">${escapeHtml(n1)}: ${f1}</span> · 
                        <span style="color:var(--p2-color)">${escapeHtml(n2)}: ${f2}</span>
                    </span>
                    <small style="color:var(--text-muted); display:block;">Totale conto: ${ft}</small>
                </div>
            </div>
            <button type="button" class="btn-delete" title="Elimina" aria-label="Elimina salvataggio" onclick="event.stopPropagation(); deleteHistoryItem(${itemId});">✕</button>
        </div>
        `;
    }).join('');
}

window.deleteHistoryItem = function(id) {
    if (!confirm('Eliminare questo salvataggio dallo storico?')) return;
    let h = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY)) || [];
    h = h.filter(i => i.id !== id);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(h));
    renderHistory();
    showToast("Salvataggio eliminato", "info");
};

// ================================
// CONDIVISIONE TESTUALE & BACKUP JSON
// ================================
function copySummaryToClipboard() {
    const calc = calculateLiveReport(null, true);
    const cfg = buildConfigSnapshot(calc);
    const n1 = cfg.name1 || 'Utente 1';
    const n2 = cfg.name2 || 'Utente 2';
    const p1 = document.getElementById('perc-1').textContent;
    const p2 = document.getElementById('perc-2').textContent;
    const vouchersTotal = (parseFloat(cfg.vouchers) || 0) + (parseFloat(cfg.vouchers2) || 0);

    const lines = [
        `📊 Riepilogo Budget Condiviso (${new Date().toLocaleDateString('it-IT')})`,
        ``,
        `💸 Bonifici Mensili (1° del mese):`,
        `• ${n1}: ${formatEuro(cfg.final1)}`,
        `• ${n2}: ${formatEuro(cfg.final2)}`,
        `🏦 Totale Conto Cointestato: ${formatEuro(cfg.finalTotal)}`,
        ``,
        `📐 Spese Fisse & Residuo:`,
        `• ${cfg.rentName}: ${document.getElementById('tot-rent').textContent}/mese (${p1} / ${p2})`,
        `• Spese Comuni (50/50): ${document.getElementById('tot-utilities').textContent}/mese`,
        `• Totale Spese Fisse: ${formatEuro(calc.fixedTotalMonthly)}/mese`,
        `• Residuo netto sul conto: ${formatEuro(Math.max(0, calc.surplus))}/mese (+ ${formatEuro(vouchersTotal)} buoni = ${formatEuro(calc.totalGroceriesAvailable)}/mese utili per spesa e varie)`
    ];
    const text = lines.join(String.fromCharCode(10));

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
            .then(() => showToast("Riepilogo copiato negli appunti!", "success"))
            .catch(() => fallbackCopy(text));
    } else {
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand('copy');
        showToast("Riepilogo copiato negli appunti!", "success");
    } catch (e) {
        showToast("Impossibile copiare automaticamente.", "error");
    }
    ta.remove();
}

function exportConfigJson() {
    const payload = {
        app: "shared-cost-budget",
        version: 2,
        exportedAt: new Date().toISOString(),
        config: getConfigObject()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budget-condiviso-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("File JSON esportato!", "success");
}

function importConfigJson(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            const config = parsed.config ? parsed.config : parsed;
            if (!config || typeof config !== 'object' || (!('name1' in config) && !('rentAmount' in config))) {
                throw new Error("Formato non valido");
            }
            loadConfig(config, true);
            showToast("Configurazione importata con successo!", "success");
        } catch (err) {
            showToast("File JSON non valido o danneggiato.", "error");
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}
