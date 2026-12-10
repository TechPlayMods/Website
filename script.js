// ============================================================
// CAROUSEL
// ============================================================
const slides = document.querySelectorAll('.carousel-slide');
const nextBtn = document.getElementById('nextBtn');
const prevBtn = document.getElementById('prevBtn');
const dotsContainer = document.getElementById('carouselDots');
let currentSlide = 0;
const slideIntervalTime = 5000;
let slideInterval;

slides.forEach((_, index) => {
    const dot = document.createElement('div');
    dot.classList.add('dot');
    if (index === 0) dot.classList.add('active');
    dot.addEventListener('click', () => { goToSlide(index); resetTimer(); });
    dotsContainer.appendChild(dot);
});
const dots = document.querySelectorAll('.dot');

function updateSliders() {
    slides.forEach((slide, index) => {
        slide.classList.toggle('active', index === currentSlide);
        dots[index].classList.toggle('active', index === currentSlide);
    });
}
function nextSlide() { currentSlide = (currentSlide + 1) % slides.length; updateSliders(); }
function prevSlide() { currentSlide = (currentSlide - 1 + slides.length) % slides.length; updateSliders(); }
function goToSlide(index) { currentSlide = index; updateSliders(); }
function startTimer() { slideInterval = setInterval(nextSlide, slideIntervalTime); }
function resetTimer() { clearInterval(slideInterval); startTimer(); }

nextBtn.addEventListener('click', () => { nextSlide(); resetTimer(); });
prevBtn.addEventListener('click', () => { prevSlide(); resetTimer(); });

let touchStartX = 0;
const carouselEl = document.querySelector('.carousel-slider');
carouselEl.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
carouselEl.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) { diff > 0 ? nextSlide() : prevSlide(); resetTimer(); }
});
startTimer();


// ============================================================
// UNIFIED STATE
// ============================================================
const state = {
    garantie: null,   // { dagen, label, prijs } — modchip garantie (geldt voor alle consoles)
};
const selectedConsoles = []; // [{ model, label, method, prijs }] — meerdere modchip consoles

// Helper: console icoon per model
function consoleIcon(model) {
    return model === 'Lite' ? 'boxicons:handheld-alt-filled' : 'game-icons:game-console';
}
// Helper: totale modchip prijs
function consolesTotal() {
    return selectedConsoles.reduce((s, c) => s + c.prijs, 0);
}
// Helper: totale garantie prijs (per console)
function garantieTotal() {
    return state.garantie ? state.garantie.prijs * selectedConsoles.length : 0;
}


// ============================================================
// SERVICE CARDS — geladen uit services.json
// ============================================================
function buildServices(services) {
    const grid = document.getElementById('servicesGrid');
    if (!grid) return;

    grid.innerHTML = services.map(s => {
        const badge = s.badge
            ? `<div class="badge ${s.badge.class || ''}"><i class="${s.badge.icon}"></i> ${s.badge.tekst}</div>`
            : '';
        const methodTag = s.methodTag
            ? `<div class="method-tag ${s.methodTag.class || ''}">${s.methodTag.tekst}</div>`
            : '';
        const features = s.features
            .map(f => `<li><i class="fa-solid fa-check"></i> ${f}</li>`)
            .join('');
        const btnClass = ['btn-card', s.btnClass, 'aanvragen-btn'].filter(Boolean).join(' ');

        return `
            <div class="card ${s.cardClass || ''}">
                ${badge}
                <div class="card-icon"><iconify-icon icon="${s.icon}"></iconify-icon></div>
                <h3>${s.titel}</h3>
                ${methodTag}
                <p class="price">€ ${s.prijs},-</p>
                <p class="price-sub">${s.prijsSub}</p>
                <ul>${features}</ul>
                <a href="#garantie" class="${btnClass}" data-model="${s.data.model}" data-prijs="${s.data.prijs}" data-label="${s.data.label}" data-method="${s.data.method}">Selecteer <i class="fa-solid fa-arrow-right"></i></a>
            </div>`;
    }).join('');
}

// Laad services.json
fetch('services.json')
    .then(r => r.json())
    .then(d => buildServices(d.services))
    .catch(err => console.error('Kon services.json niet laden:', err));


// ============================================================
// SERVICE CARD BUTTONS → select console, scroll to garantie
// ============================================================
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.aanvragen-btn');
    if (!btn) return;
    e.preventDefault();

    // Voeg console toe (meerdere toegestaan, ook duplicaten)
    selectedConsoles.push({
        model: btn.dataset.model,
        label: btn.dataset.label,
        method: btn.dataset.method || '',
        prijs: parseInt(btn.dataset.prijs)
    });
    // Default garantie als nog niet gekozen
    if (!state.garantie) {
        state.garantie = { dagen: '90', label: '90 Dagen Garantie', prijs: 0 };
    }

    // Korte visuele bevestiging op de knop
    btn.classList.add('geselecteerd');
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Toegevoegd';
    setTimeout(() => {
        btn.classList.remove('geselecteerd');
        btn.innerHTML = 'Selecteer <i class="fa-solid fa-arrow-right"></i>';
    }, 1200);

    refreshAll();
    document.getElementById('garantie').scrollIntoView({ behavior: 'smooth', block: 'start' });
});


// ============================================================
// GARANTIE CARD BUTTONS
// ============================================================
document.querySelectorAll('.garantie-select-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();

        document.querySelectorAll('.garantie-select-btn[data-garantie]').forEach(b => {
            b.classList.remove('geselecteerd');
            b.innerHTML = 'Selecteer <i class="fa-solid fa-arrow-right"></i>';
        });
        btn.classList.add('geselecteerd');
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Geselecteerd';

        state.garantie = {
            dagen: btn.dataset.garantie,
            label: btn.dataset.garantieLabel,
            prijs: parseInt(btn.dataset.garantiePrijs)
        };

        refreshAll();
        document.getElementById('contact').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
});


// ============================================================
// FORM — custom console dropdown / radio sync
// ============================================================
const consoleDropdown = document.getElementById('consoleDropdown');
const consoleTrigger  = document.getElementById('consoleTrigger');
const consoleValueEl  = document.getElementById('consoleValue');
let pendingConsole    = null;

if (consoleDropdown && consoleTrigger && consoleValueEl) {
    consoleTrigger.addEventListener('click', () => {
        const isOpen = consoleDropdown.classList.toggle('open');
        consoleTrigger.setAttribute('aria-expanded', isOpen);
    });

    document.querySelectorAll('.custom-select-option').forEach(opt => {
        opt.addEventListener('click', () => {
            pendingConsole = {
                model: opt.dataset.value,
                label: opt.dataset.label,
                method: opt.dataset.method || '',
                prijs: parseInt(opt.dataset.prijs)
            };
            const badge = pendingConsole.method
                ? `<span class="intake-method-badge intake-method-${pendingConsole.method.toLowerCase()}">${pendingConsole.method}</span>`
                : '';
            consoleValueEl.innerHTML = `<span class="cso-left"><span class="cso-name">${pendingConsole.label}</span>${badge}</span><span class="cso-price">€ ${pendingConsole.prijs},-</span>`;
            consoleDropdown.classList.remove('open');
            consoleTrigger.setAttribute('aria-expanded', 'false');
        });
    });

    document.addEventListener('click', (e) => {
        if (!consoleDropdown.contains(e.target)) {
            consoleDropdown.classList.remove('open');
            consoleTrigger.setAttribute('aria-expanded', 'false');
        }
    });
}

document.getElementById('consoleAddBtn').addEventListener('click', () => {
    if (!pendingConsole) return;
    selectedConsoles.push({ ...pendingConsole });
    if (!state.garantie) {
        state.garantie = { dagen: '90', label: '90 Dagen Garantie', prijs: 0 };
    }
    pendingConsole = null;
    if (consoleValueEl) consoleValueEl.textContent = 'Kies een model…';
    refreshAll();
});

// Verwijder een console uit de lijst
function removeConsole(index) {
    selectedConsoles.splice(index, 1);
    if (selectedConsoles.length === 0) state.garantie = null;
    refreshAll();
}

document.querySelectorAll('input[name="garantie"]').forEach(radio => {
    radio.addEventListener('change', () => {
        state.garantie = {
            dagen: radio.value,
            label: radio.value === '90' ? '90 Dagen Garantie' : '180 Dagen Garantie',
            prijs: parseInt(radio.dataset.extra)
        };
        refreshAll();
    });
});


// ============================================================
// REFRESH ALL
// ============================================================
function refreshAll() {
    updateStickyBar();
    updateOrderSummary();
    updateFormBlocks();
}


// ============================================================
// FORM BLOCKS — show/hide garantie, show status labels
// ============================================================
function updateFormBlocks() {
    const hasConsole = selectedConsoles.length > 0;

    // Show garantie radio only after at least one console chosen
    document.getElementById('garantieFormGroup').style.display = hasConsole ? '' : 'none';
    document.getElementById('moddingEmpty').style.display      = hasConsole ? 'none' : '';

    // Render console list in form
    const listEl = document.getElementById('consoleList');
    listEl.style.display = hasConsole ? '' : 'none';
    listEl.innerHTML = selectedConsoles.map((c, i) =>
        `<div class="intake-console-item">
            <span class="intake-console-namecol">${c.label}${c.method ? `<span class="intake-method-badge intake-method-${c.method.toLowerCase()}">${c.method}</span>` : ''}</span>
            <span class="intake-console-prijs">€ ${c.prijs},-</span>
            <button type="button" class="intake-console-remove" data-idx="${i}" aria-label="Verwijderen"><i class="fa-solid fa-xmark"></i></button>
        </div>`
    ).join('');
    listEl.querySelectorAll('.intake-console-remove').forEach(btn => {
        btn.addEventListener('click', () => removeConsole(parseInt(btn.dataset.idx)));
    });

    // Sync garantie radio
    if (state.garantie) {
        const radio = document.querySelector(`input[name="garantie"][value="${state.garantie.dagen}"]`);
        if (radio) radio.checked = true;
    }

    // Status badge
    const moddingStatus = document.getElementById('moddingStatus');
    if (moddingStatus) {
        moddingStatus.textContent = '';
        moddingStatus.className   = 'aanvraag-block-status';
    }
}


// ============================================================
// STICKY BAR
// ============================================================
const stickyBar          = document.getElementById('stickySelection');
const stickyTotal        = document.getElementById('stickyTotal');
const stickyGroupModchip = document.getElementById('stickyGroupModchip');
const stickyModchipChips = document.getElementById('stickyModchipChips');

// Console-kleur op basis van methode: Kamikaze = rood, DAT0 = oranje
function consoleColor(c) {
    if (c.method === 'Kamikaze') return { bg: '#ef4444', color: '#fff' };
    if (c.method === 'DAT0')     return { bg: '#fb923c', color: '#000' };
    if (c.model.includes('Lite')) return { bg: '#e2e8f0', color: '#0f1115' };
    return { bg: '#00ff88', color: '#000' }; // V1/V2
}
// Unieke variant-sleutel per console (model + methode)
function consoleVariant(c) {
    if (c.method === 'Kamikaze') return 'kamikaze';
    if (c.method === 'DAT0')     return 'dat0';
    if (c.model.includes('Lite')) return 'lite';
    return 'v1v2';
}
// Maak een badge
function makeChip(label, style, onRemove) {
    // Wrapper houdt de tekstbubbel en het kruis-bubbeltje samen
    const wrap = document.createElement('div');
    wrap.className = 'sticky-chip-wrap';

    const text = document.createElement('div');
    text.className = 'sticky-chip';
    text.style.cssText = style;
    text.innerHTML = `<span>${label}</span>`;
    wrap.appendChild(text);

    if (onRemove) {
        text.classList.add('has-x');
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'sticky-chip-x';
        x.setAttribute('aria-label', 'Verwijderen');
        x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 5 L19 19 M19 5 L5 19" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/></svg>';
        x.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onRemove(); });
        wrap.appendChild(x);
    }
    return wrap;
}

// Verwijder-helper
function clearAllConsoles() {
    selectedConsoles.length = 0;
    state.garantie = null;
    document.querySelectorAll('.aanvragen-btn').forEach(b => {
        b.classList.remove('geselecteerd');
        b.innerHTML = 'Selecteer <i class="fa-solid fa-arrow-right"></i>';
    });
    refreshAll();
}

function updateStickyBar() {
    const hasConsole  = selectedConsoles.length > 0;
    const hasGarantie = !!state.garantie;

    // Clean up dynamic elements
    document.querySelectorAll('.sticky-aanvraag-btn').forEach(c => c.remove());
    stickyModchipChips.innerHTML = '';

    if (!hasConsole) {
        stickyBar.classList.remove('visible');
        return;
    }
    stickyBar.classList.add('visible');

    // ── MODCHIP GROUP ──
    stickyGroupModchip.style.display = '';

    // Console badges — bij 1 console de naam, bij meerdere een samenvatting
    if (selectedConsoles.length === 1) {
        const c = selectedConsoles[0];
        const col = consoleColor(c);
        stickyModchipChips.appendChild(makeChip(c.label, `background:${col.bg};color:${col.color};border-color:${col.bg};`, () => removeConsole(0)));
    } else {
        const n = selectedConsoles.length;
        // Zelfde variant (model + methode)? → die kleur. Mix? → blauw
        const uniqueVariants = new Set(selectedConsoles.map(consoleVariant));
        const col = uniqueVariants.size === 1
            ? consoleColor(selectedConsoles[0])
            : { bg: '#3b82f6', color: '#fff' };
        stickyModchipChips.appendChild(makeChip(n + ' consoles', `background:${col.bg};color:${col.color};border-color:${col.bg};`, clearAllConsoles));
    }

    // Garantie badge — schild + korte tekst
    if (hasGarantie) {
        const is180 = state.garantie.dagen === '180';
        const style = is180
            ? 'background:#f59e0b;color:#000;border-color:#f59e0b;'
            : 'background:transparent;color:var(--text-muted);border-color:var(--border);';
        const icon = is180 ? 'fa-shield' : 'fa-shield-halved';
        const label = `<i class="fa-solid ${icon}" style="margin-right:6px;"></i>${state.garantie.dagen} dagen`;
        stickyModchipChips.appendChild(makeChip(label, style));
    }

    // ── TOTAL + AANVRAAG KNOP ──
    let total = consolesTotal() + garantieTotal();
    const totalStr = '€ ' + total + ',-';

    const stickyRight = document.querySelector('.sticky-right');
    const aanvraagBtn = document.createElement('a');
    aanvraagBtn.href = '#contact';
    aanvraagBtn.className = 'sticky-aanvraag-btn';
    aanvraagBtn.innerHTML = `<span class="sticky-btn-price">${totalStr}</span><span class="sticky-btn-divider"></span>Aanvraag <i class="fa-solid fa-arrow-right"></i>`;
    stickyRight.appendChild(aanvraagBtn);
    stickyTotal.style.display = 'none';
}


// ============================================================
// ORDER SUMMARY PANEL
// ============================================================
function updateOrderSummary() {
    const hasConsole  = selectedConsoles.length > 0;
    const hasGarantie = !!state.garantie;

    document.getElementById('summaryPlaceholder').style.display     = hasConsole ? 'none' : '';
    document.getElementById('summaryModchipSection').style.display  = hasConsole ? '' : 'none';
    document.getElementById('summaryGarantieRow').style.display     = hasGarantie ? '' : 'none';
    document.getElementById('summaryGarantiePending').style.display = (hasConsole && !hasGarantie) ? '' : 'none';
    document.getElementById('summaryTotalWrap').style.display       = hasConsole ? '' : 'none';
    document.getElementById('summaryModchipIncludes').style.display = hasConsole ? '' : 'none';

    // Render console rows
    const consoleRows = document.getElementById('summaryConsoleRows');
    if (hasConsole) {
        consoleRows.innerHTML = selectedConsoles.map(c => {
            const badge = c.method ? `<span class="summary-method-badge summary-method-${c.method.toLowerCase()}">${c.method}</span>` : '';
            return `<div class="order-row">
                <div class="order-row-label"><span class="summary-console-namecol">${c.label}${badge}</span></div>
                <span class="order-row-prijs">€ ${c.prijs},-</span>
            </div>`;
        }).join('');
    } else {
        consoleRows.innerHTML = '';
    }

    const gTotal = garantieTotal();
    if (hasGarantie) {
        const gName = document.getElementById('summaryGarantieName');
        const aantalStr = (state.garantie.prijs > 0 && selectedConsoles.length > 1) ? ` (${selectedConsoles.length}×)` : '';
        gName.textContent = state.garantie.label + aantalStr;
        gName.style.color = state.garantie.dagen === '180' ? '#f59e0b' : '#00ff88';
        gName.style.fontWeight = '700';
        document.getElementById('summaryGarantiePrice').textContent = gTotal === 0 ? 'Inbegrepen' : '+ € ' + gTotal + ',-';
        document.getElementById('summaryGarantiePrice').style.color = gTotal > 0 ? '#f59e0b' : '';
    }

    // Total
    let total = 0;
    if (hasConsole)  total += consolesTotal();
    if (hasGarantie) total += gTotal;
    document.getElementById('summaryTotal').textContent = '€ ' + total + ',-';

    // Includes list
    if (hasConsole) {
        document.getElementById('summaryModchipIncludesList').innerHTML = [
            '<li><i class="fa-solid fa-check"></i> Picofly RP2040 Zero chip</li>',
            '<li><i class="fa-solid fa-check"></i> Micro-soldeerwerk onder microscoop</li>',
            '<li><i class="fa-solid fa-check"></i> Vervanging thermal paste</li>',
            '<li><i class="fa-solid fa-check"></i> Gratis software-configuratie</li>',
            '<li><i class="fa-solid fa-check"></i> Dual-boot setup</li>',
            '<li><i class="fa-solid fa-check"></i> Standaard 90 dagen garantie</li>',
        ].join('');
    }
}


// ============================================================
// KANAAL & SUBMIT
// ============================================================
const kanaalIcons   = { telegram: 'fa-brands fa-telegram', whatsapp: 'fa-brands fa-whatsapp', reddit: 'fa-brands fa-reddit', discord: 'fa-brands fa-discord' };
const kanaalNamen   = { telegram: 'Verder via Telegram', whatsapp: 'Verder via WhatsApp', reddit: 'Verder via Reddit', discord: 'Verder via Discord' };
const kanaalKlassen = { telegram: 'tg', whatsapp: 'wa', reddit: 'rd', discord: 'dc' };

const submitBtn  = document.getElementById('submitBtn');
const submitHint = document.getElementById('submitHint');

document.querySelectorAll('.kanaal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.kanaal-btn').forEach(b => b.classList.remove('geselecteerd'));
        btn.classList.add('geselecteerd');
        document.getElementById('gekozenKanaal').value = btn.dataset.kanaal;
        document.getElementById('gekozenUrl').value    = btn.dataset.url;
        submitBtn.disabled = false;
        submitBtn.classList.remove('btn-submit-disabled');
        submitHint.classList.add('hidden');
        submitBtn.classList.remove('kleur-tg', 'kleur-wa', 'kleur-rd', 'kleur-dc');
        submitBtn.classList.add('kleur-' + kanaalKlassen[btn.dataset.kanaal]);
        const submitIcon = document.getElementById('submitIcon');
        if (submitIcon) submitIcon.remove();
    });
});

document.getElementById('modForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const kanaal    = document.getElementById('gekozenKanaal').value;
    const url       = document.getElementById('gekozenUrl').value;
    const opmerking = document.getElementById('msg').value;

    let bericht = 'Hoi! Ik wil een aanvraag doen 🎮\n';

    if (selectedConsoles.length > 0) {
        const garantie = state.garantie || { label: '90 Dagen Garantie', prijs: 0 };
        bericht += `\n🔧 Modchip Installatie`;
        selectedConsoles.forEach(c => {
            const m = c.method ? ` (${c.method})` : '';
            bericht += `\n• ${c.label}${m} (€ ${c.prijs},-)`;
        });
        bericht += `\nGarantie: ${garantie.label}`;
        const gTotal = garantie.prijs * selectedConsoles.length;
        if (gTotal > 0) bericht += ` (+ € ${gTotal},-)`;
    }

    if (opmerking) bericht += `\n\nOpmerking: ${opmerking}`;

    let finalUrl = url;
    if (kanaal === 'telegram' || kanaal === 'whatsapp') {
        finalUrl = url + '?text=' + encodeURIComponent(bericht);
    }

    document.getElementById('modForm').classList.add('hidden');
    const successLink = document.getElementById('successLink');
    successLink.href  = finalUrl;
    successLink.className = 'btn-contact-large ' + kanaalKlassen[kanaal];
    document.getElementById('successIcon').className     = kanaalIcons[kanaal];
    document.getElementById('successKanaal').textContent = kanaalNamen[kanaal];
    document.getElementById('successMessage').classList.remove('hidden');
    document.getElementById('successMessage').scrollIntoView({ behavior: 'smooth', block: 'center' });
});


// ============================================================
// HAMBURGER MENU
// ============================================================
const hamburger = document.getElementById('hamburger');
const mainNav   = document.getElementById('mainNav');
hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mainNav.classList.toggle('open');
});
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mainNav.classList.remove('open');
    });
});


// ============================================================
// SCROLL-SPY — markeer actieve navbar-link per sectie
// ============================================================
(function navScrollSpy() {
    const navLinks = [...document.querySelectorAll('#mainNav .nav-link')];
    // Koppel elke link aan zijn sectie via de #hash en sorteer op paginavolgorde
    const map = navLinks
        .map(link => {
            const id = (link.getAttribute('href') || '').replace('#', '');
            const section = id ? document.getElementById(id) : null;
            return section ? { link, section } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.section.offsetTop - b.section.offsetTop);
    if (!map.length) return;

    function setActive(link) {
        navLinks.forEach(l => l.classList.remove('active'));
        if (link) link.classList.add('active');
    }

    function onScroll() {
        const offset = 140; // net onder de header
        let current = null;
        for (const { link, section } of map) {
            const top = section.getBoundingClientRect().top;
            if (top <= offset) current = link;
        }
        // Onderaan de pagina: forceer laatste sectie (FAQ)
        if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 4) {
            current = map[map.length - 1].link;
        }
        setActive(current);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
})();


// ============================================================
// FAQ ACCORDION
// ============================================================
document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
        const item   = btn.parentElement;
        const isOpen = item.classList.contains('open');
        document.querySelectorAll('.faq-item.open').forEach(el => el.classList.remove('open'));
        if (!isOpen) item.classList.add('open');
    });
});


// ============================================================
// SCROLL ANIMATIONS
// ============================================================
const fadeEls = document.querySelectorAll('.card, .step, .review-card, .faq-item, .trust-item, .hero-stats');
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
fadeEls.forEach(el => { el.classList.add('fade-in'); observer.observe(el); });


// ============================================================
// REVIEWS
// ============================================================
function loadReviews() {
    const reviews = [
        { naam: "Daan V.",   console: "Switch OLED", score: 5, datum: "14 nov 2026", tekst: "Mijn OLED werkt perfect. Netjes verpakt teruggestuurd, alles uitgelegd via Telegram. Echt een vakman." },
        { naam: "Kevin M.",  console: "Switch Lite",  score: 5, datum: "3 aug 2026",  tekst: "Super snelle service. Binnen 2 dagen mijn Lite teruggestuurd met alles erop. Atmosphere werkte direct." },
        { naam: "Sander R.", console: "Switch V2",    score: 5, datum: "19 apr 2026", tekst: "Twijfelde eerst, maar de foto's van het soldeerwerk overtuigden me. Chip zit er netjes in en alles werkt." },
        { naam: "Luca B.",   console: "Switch OLED",  score: 5, datum: "11 jan 2026", tekst: "Communicatie was top, kreeg updates gedurende het hele proces. Switch werkt als een droom na de modchip." },
        { naam: "Tim H.",    console: "Switch V1",    score: 5, datum: "27 sep 2025", tekst: "Goede prijs, nette afwerking en snel terug. Precies wat ik zocht. Aanrader voor iedereen." }
    ];
    const grid = document.getElementById('reviewsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    reviews.forEach(r => {
        const stars = Array.from({length: 5}, (_, i) =>
            `<i class="fa-solid fa-star" style="color:${i < r.score ? '#f59e0b' : '#334155'}"></i>`
        ).join('');
        const card = document.createElement('div');
        card.classList.add('review-card', 'fade-in');
        card.innerHTML = `
            <div class="review-top">
                <div class="review-stars">${stars}</div>
                <span class="review-date">${r.datum}</span>
            </div>
            <p>"${r.tekst}"</p>
            <div class="review-author">
                <span class="review-name">${r.naam}</span>
                <span class="review-model">${r.console}</span>
            </div>`;
        grid.appendChild(card);
        setTimeout(() => card.classList.add('visible'), 50);
    });
}
loadReviews();


// ============================================================
// GRATIS TOAST — verschijnt 1x bij scrollen naar services
// ============================================================
(function () {
    const servicesSection = document.getElementById('services');
    if (!servicesSection) return;

    let shown = false;

    function showGratisToast() {
        if (shown) return;
        shown = true;

        const toast = document.createElement('div');
        toast.className = 'gratis-toast';
        toast.setAttribute('role', 'status');
        toast.innerHTML = `
            <button type="button" class="gratis-toast-close" aria-label="Sluiten">
                <i class="fa-solid fa-xmark"></i>
            </button>
            <div class="gratis-toast-icon"><i class="fa-solid fa-gift"></i></div>
            <div class="gratis-toast-body">
                <span class="gratis-toast-label">Gratis bij elke mod</span>
                <span class="gratis-toast-title">Wij configureren jouw microSD-kaartje</span>
            </div>`;
        document.body.appendChild(toast);

        // In-animatie
        requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('visible')));

        let hideTimer;
        function dismiss() {
            clearTimeout(hideTimer);
            toast.classList.remove('visible');
            toast.addEventListener('transitionend', () => toast.remove(), { once: true });
            setTimeout(() => toast.remove(), 700); // vangnet
        }

        toast.querySelector('.gratis-toast-close').addEventListener('click', dismiss);
        hideTimer = setTimeout(dismiss, 6000);
    }

    // Trigger pas nadat de gebruiker echt naar services scrollt.
    // Als de sectie al bij het laden in beeld staat, wachten we tot
    // de gebruiker minstens een stukje gescrold heeft.
    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && window.scrollY > 50) {
                showGratisToast();
                obs.disconnect();
            }
        });
    }, { threshold: 0.2 });

    obs.observe(servicesSection);

    // Vangnet: als de observer door schermhoogte niet afvuurt,
    // toon de toast zodra de gebruiker voorbij de top van services scrollt.
    function scrollFallback() {
        const rect = servicesSection.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.6 && rect.bottom > 0 && window.scrollY > 50) {
            showGratisToast();
            obs.disconnect();
            window.removeEventListener('scroll', scrollFallback);
        }
    }
    window.addEventListener('scroll', scrollFallback, { passive: true });
})();
