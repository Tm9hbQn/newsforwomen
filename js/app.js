document.addEventListener('DOMContentLoaded', () => {
    fetch('data/content.json')
        .then(response => response.json())
        .then(data => {
            initApp(data);
        })
        .catch(error => console.error('Error loading content:', error));
});

function initApp(data) {
    // 1. Apply Direction (RTL/LTR)
    if (data.siteMeta && data.siteMeta.dir) {
        document.documentElement.dir = data.siteMeta.dir;
    }

    applyTheme(data.theme);
    renderHeader(data);
    renderContent(data.sections);
    initMascot(data.mascot);
}

function applyTheme(theme) {
    const root = document.documentElement;
    if (theme.colors) {
        Object.entries(theme.colors).forEach(([key, value]) => {
            root.style.setProperty(`--${key}`, value);
        });
    }
    if (theme.effects) {
        Object.entries(theme.effects).forEach(([key, value]) => {
            root.style.setProperty(`--${key}`, value);
        });
    }
    if (theme.fonts) {
        if (theme.fonts.display) root.style.setProperty('--font-display', theme.fonts.display);
        if (theme.fonts.body) root.style.setProperty('--font-body', theme.fonts.body);
    }
}

function renderHeader(data) {
    const header = document.querySelector('header');
    header.innerHTML = ''; // Clear existing content

    // Create HUD Top
    const hudTop = document.createElement('div');
    hudTop.className = 'hud-top';

    const brand = document.createElement('div');
    brand.className = 'brand';
    brand.textContent = data.siteMeta.brand;

    const badge = document.createElement('div');
    badge.style.cssText = 'font-size:0.8rem; font-weight:900; color:white; background:var(--pop-red); padding:5px 15px; border-radius:20px; box-shadow: 3px 3px 0 rgba(0,0,0,0.1);';
    badge.textContent = data.siteMeta.badge;

    hudTop.appendChild(brand);
    hudTop.appendChild(badge);
    header.appendChild(hudTop);

    // Create Nav Scroller
    const navScroller = document.createElement('div');
    navScroller.className = 'nav-scroller';

    data.navigation.forEach((navItem, index) => {
        const btn = document.createElement('button');
        btn.className = `nav-btn ${index === 0 ? 'active' : ''}`;
        btn.textContent = navItem.label;
        btn.onclick = (e) => scrollToId(navItem.id, e);
        navScroller.appendChild(btn);
    });

    header.appendChild(navScroller);
}

function renderContent(sections) {
    const container = document.getElementById('main-container');
    container.innerHTML = ''; // Clear container

    sections.forEach(section => {
        const sectionDiv = document.createElement('div');
        sectionDiv.id = section.id;

        // Section Title
        if (section.title) {
            const titleDiv = document.createElement('div');
            titleDiv.className = 'section-title';
            titleDiv.textContent = section.title;
            sectionDiv.appendChild(titleDiv);
        }

        // Cards
        if (section.cards) {
            section.cards.forEach(card => {
                const cardDiv = document.createElement('div');
                cardDiv.className = card.type; // e.g., "intel-card" or "intel-card critical"
                if (card.id) cardDiv.id = card.id;

                // Tag
                if (card.tag) {
                    const tagDiv = document.createElement('div');
                    tagDiv.className = 'intel-id-tag';
                    tagDiv.textContent = card.tag;
                    cardDiv.appendChild(tagDiv);
                }

                // Content Blocks
                card.content.forEach(block => {
                    // Handle Map Component
                    if (block.type === 'map') {
                        const mapFrame = document.createElement('div');
                        mapFrame.className = 'map-frame';
                        if (block.id) mapFrame.id = block.id;

                        if (block.coordText) {
                            const coordSpan = document.createElement('span');
                            coordSpan.className = 'coord-text';
                            coordSpan.textContent = block.coordText;
                            mapFrame.appendChild(coordSpan);
                        }

                        // Use HTML string for SVG content or an inner container
                        if (block.html) {
                            const svgContainer = document.createElement('div');
                            svgContainer.innerHTML = block.html;
                            mapFrame.appendChild(svgContainer);
                        } else if (block.svgUrl) {
                            // Support loading external SVGs
                            const img = document.createElement('img');
                            img.src = block.svgUrl;
                            img.style.width = '100%';
                            mapFrame.appendChild(img);
                        }

                        cardDiv.appendChild(mapFrame);
                    } else {
                        // Handle Text/Standard Components
                        const el = document.createElement(block.type === 'deep-dive' ? 'div' : block.type);
                        if (block.type === 'deep-dive') el.className = 'deep-dive';
                        if (block.id) el.id = block.id;

                        if (block.html) {
                            el.innerHTML = block.html;
                        } else if (block.text) {
                            el.textContent = block.text;
                        }

                        cardDiv.appendChild(el);
                    }
                });

                sectionDiv.appendChild(cardDiv);
            });
        }

        container.appendChild(sectionDiv);
    });
}

function scrollToId(id, event) {
    const el = document.getElementById(id);
    if (!el) return;

    const offset = 160;
    const bodyRect = document.body.getBoundingClientRect().top;
    const elementRect = el.getBoundingClientRect().top;
    const elementPosition = elementRect - bodyRect;
    const offsetPosition = elementPosition - offset;

    window.scrollTo({ top: offsetPosition, behavior: 'smooth' });

    // Update active state
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (event && event.target) {
        event.target.classList.add('active');
    }
}

// --- MASCOT LOGIC (UPDATED) ---

function initMascot(mascotConfig) {
    const mascotContainer = document.getElementById('mascot-container');
    const speechBubble = document.querySelector('.speech-bubble');
    let isMoving = false;
    let currentTargetId = null;

    const contextMap = mascotConfig.contextMap;
    // We target '.intel-card' specifically as they are the main content blocks
    const targetsSelector = '.intel-card';

    // Intersection Observer Options
    const observerOptions = {
        root: null, // viewport
        rootMargin: '-40% 0px -40% 0px', // Trigger when element is in the middle 20% of screen
        threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
        // Find the entry that is intersecting
        // There might be multiple, we pick the one that is intersecting
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                if (currentTargetId !== entry.target.id && !isMoving) {
                    currentTargetId = entry.target.id;
                    jumpTo(entry.target);
                }
            }
        });
    }, observerOptions);

    // Start Observing
    const targets = document.querySelectorAll(targetsSelector);
    targets.forEach(target => observer.observe(target));

    function jumpTo(target) {
        isMoving = true;
        mascotContainer.classList.add('mascot-moving');

        // Hide Bubble during move
        speechBubble.style.opacity = '0';
        speechBubble.style.transform = 'scale(0)';

        const rect = target.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const screenWidth = window.innerWidth;

        // Determine side based on space available or random if ample space
        // For mobile, maybe stick to top-right or alternate?
        // Let's alternate based on index or random for now to keep it dynamic
        let side = Math.random() > 0.5 ? 'right' : 'left';
        let targetLeft;

        // Position mascot relative to the card's position in the document
        // We want it to "sit" on the top edge or slightly inside

        // Horizontal Position
        if (side === 'right') {
            targetLeft = rect.right - 20; // Slight overlap
            // Constrain to screen width
            if (targetLeft > screenWidth - 80) targetLeft = screenWidth - 90;
        } else {
            targetLeft = rect.left - 20;
            if (targetLeft < 10) targetLeft = 10;
        }

        // Vertical Position
        // rect.top is relative to viewport. We need absolute document position.
        let targetTop = rect.top + scrollTop - 60; // Sit on top of the card

        // Apply Position
        mascotContainer.style.top = `${targetTop}px`;
        mascotContainer.style.left = `${targetLeft}px`;

        // Determine Text
        let remark = mascotConfig.defaultMessage || "Hi!";
        const idMatch = contextMap.find(m => m.id && target.id === m.id);

        if (idMatch) {
            remark = idMatch.text;
        } else {
             // Fallback to keyword matching if ID not found directly
             const textContent = target.innerText.toLowerCase();
             const keyMatch = contextMap.find(m => m.key && textContent.includes(m.key));
             if (keyMatch) remark = keyMatch.text;
        }

        speechBubble.innerText = remark;

        // Bubble Orientation
        speechBubble.className = 'speech-bubble'; // Reset
        if (targetLeft > screenWidth / 2) {
            speechBubble.classList.add('bubble-left'); // Point to right (mascot is on right) -> actually CSS usually mirrors this.
            // If mascot is on right, bubble should be to its left.
            speechBubble.style.right = "100%";
            speechBubble.style.left = "auto";
            speechBubble.style.marginRight = "10px";
        } else {
            speechBubble.classList.add('bubble-right');
            speechBubble.style.left = "100%";
            speechBubble.style.right = "auto";
            speechBubble.style.marginLeft = "10px";
        }

        // Animation Timing
        setTimeout(() => {
            isMoving = false;
            mascotContainer.classList.remove('mascot-moving');
            mascotContainer.classList.add('mascot-stopped');

            // Pop the bubble
            setTimeout(() => {
               speechBubble.style.opacity = '1';
               speechBubble.style.transform = 'scale(1) rotate(0deg)';
            }, 100);
        }, 600); // Shorter move time for snappier feel
    }
}
