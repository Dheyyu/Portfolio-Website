// Wait for the DOM to load
document.addEventListener('DOMContentLoaded', function() {
    initThemeToggle();
    initMobileNav();
    initScrollAnimation();
    initProjects();
    initActiveNavLink();
    initContactForm();
});

// True when the visitor has asked their OS for less motion
function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Theme Toggle
// theme-init.js already applied the saved or system theme in <head>, before
// the page was drawn. This only handles clicks on the toggle.
function initThemeToggle() {
    const themeSwitch = document.getElementById('theme-switch');
    const root = document.documentElement;

    themeSwitch.addEventListener('click', function() {
        const theme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';

        if (theme === 'dark') {
            root.setAttribute('data-theme', 'dark');
        } else {
            root.removeAttribute('data-theme');
        }

        try {
            localStorage.setItem('theme', theme);
        } catch (e) {
            // Storage blocked: the theme still changes, it just isn't remembered
        }

        addRippleEffect(themeSwitch);
    });
}

// Mobile Navigation Menu
function initMobileNav() {
    const toggle = document.querySelector('.mobile-nav-toggle');
    const nav = document.querySelector('nav');
    const icon = toggle.querySelector('i');

    function setOpen(open) {
        nav.classList.toggle('active', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        icon.className = open ? 'fas fa-times' : 'fas fa-bars';
    }

    toggle.addEventListener('click', function(e) {
        e.stopPropagation();
        setOpen(!nav.classList.contains('active'));
    });

    // Close after choosing a link, tapping outside the menu, or pressing Escape
    nav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('click', function(e) {
        if (nav.classList.contains('active') && !nav.contains(e.target)) {
            setOpen(false);
        }
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && nav.classList.contains('active')) {
            setOpen(false);
            toggle.focus();
        }
    });

    // If the window grows to desktop width while the menu is open, reset it
    window.matchMedia('(min-width: 1025px)').addEventListener('change', e => {
        if (e.matches) setOpen(false);
    });
}

// Scroll Animation
// IntersectionObserver lets the browser tell us when an element comes into
// view, instead of measuring every element on every scroll event.
function initScrollAnimation() {
    const elements = document.querySelectorAll('.animate-on-scroll');

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
        elements.forEach(el => el.classList.add('animate'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -10% 0px' });

    elements.forEach(el => observer.observe(el));
}

// Project Filtering + Show More
// Cards show in HTML order. Only the first PROJECTS_SHOWN cards that match the
// active filter are visible until "Show more" is clicked. Add new projects to
// index.html and this keeps working with no changes here.
const PROJECTS_SHOWN = 3;

function initProjects() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const projectCards = Array.from(document.querySelectorAll('.project-card'));
    const toggle = document.getElementById('projects-toggle');

    // Project detail pages share this script but have no project grid
    if (!toggle) return;

    let filter = 'all';
    let expanded = false;

    function render(fadeIn) {
        let matchCount = 0;

        projectCards.forEach(card => {
            const categories = card.getAttribute('data-category')?.split(/\s+/) || [];
            const matches = filter === 'all' || categories.includes(filter);
            if (matches) matchCount++;

            const visible = matches && (expanded || matchCount <= PROJECTS_SHOWN);
            card.style.display = visible ? '' : 'none';

            // Fade the cards in after a filter change or "Show more"
            if (visible && fadeIn && !prefersReducedMotion()) {
                card.classList.remove('animate');
                void card.offsetWidth; // restart the transition
                card.classList.add('animate');
            }
        });

        const hiddenCount = matchCount - PROJECTS_SHOWN;
        toggle.hidden = hiddenCount <= 0;
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.textContent = expanded ? 'Show fewer projects' : `Show more projects (${hiddenCount})`;
    }

    filterButtons.forEach(button => {
        button.setAttribute('aria-pressed', String(button.classList.contains('active')));

        button.addEventListener('click', function() {
            filterButtons.forEach(btn => {
                btn.classList.remove('active');
                btn.setAttribute('aria-pressed', 'false');
            });
            this.classList.add('active');
            this.setAttribute('aria-pressed', 'true');

            filter = this.getAttribute('data-filter');
            expanded = false;
            render(true);

            addRippleEffect(this);
        });
    });

    toggle.addEventListener('click', function() {
        expanded = !expanded;
        render(true);

        // When collapsing, bring the projects back into view instead of leaving the user lower down the page
        if (!expanded) {
            document.getElementById('projects').scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
    });

    render(false);
}

// Active Navigation Link
// Highlights the nav link for the section in the middle of the screen.
function initActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('nav ul li a');

    // Only the home page has sections to track
    if (sections.length === 0 || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const id = entry.target.getAttribute('id');
            navLinks.forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(section => observer.observe(section));
}

// Contact Form Handling
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Get form values
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const subject = document.getElementById('subject').value;
            const message = document.getElementById('message').value;
            
            // Show loading state
            const submitBtn = document.querySelector('.submit-btn');
            const originalContent = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
            submitBtn.disabled = true;
            
            // Prepare form data for Google Sheets
            const formData = new FormData();
            formData.append('name', name);
            formData.append('email', email);
            formData.append('subject', subject);
            formData.append('message', message);
            formData.append('timestamp', new Date().toLocaleString());
            
            // Replace with your Google Apps Script URL (the one you'll get after deployment)
            const scriptURL = 'https://script.google.com/macros/s/AKfycbzzV2yUb6lQqS_czK0A9DVugQukh4zJMz_lVNTotwkyO3LTod7D8kTLnMUK0bClkM9S5g/exec';
            
            // Send data to Google Sheets
            fetch(scriptURL, { 
                method: 'POST', 
                body: formData
            })
            .then(response => {
                if (response.ok) {
                    // Reset form
                    contactForm.reset();
                    
                    // Show success message
                    submitBtn.innerHTML = '<i class="fas fa-check"></i> Message Sent!';
                    submitBtn.style.backgroundColor = '#28a745';
                } else {
                    throw new Error('Form submission failed');
                }
            })
            .catch(error => {
                console.error('Error!', error.message);
                submitBtn.innerHTML = '<i class="fas fa-times"></i> Failed to Send';
                submitBtn.style.backgroundColor = '#dc3545';
            })
            .finally(() => {
                setTimeout(() => {
                    submitBtn.innerHTML = originalContent;
                    submitBtn.style.backgroundColor = '';
                    submitBtn.disabled = false;
                }, 3000);
            });
        });
    }
}

// Ripple Effect Function
function addRippleEffect(element) {
    const ripple = document.createElement('span');
    ripple.classList.add('ripple');
    element.appendChild(ripple);
    
    setTimeout(() => {
        ripple.remove();
    }, 600);
}

// Typing Animation for Hero Section
window.addEventListener('load', function() {
    const highlightSpan = document.querySelector('.hero-content h1 .highlight');
    
    // Skip the typing effect for visitors who turn animations off
    if (highlightSpan && !prefersReducedMotion()) {
        const highlightText = highlightSpan.textContent;
        const originalText = highlightText;
        
        // Start with empty text
        highlightSpan.textContent = '';
        
        // Add typing animation for name
        let i = 0;
        const typeInterval = setInterval(function() {
            if (i < originalText.length) {
                highlightSpan.textContent += originalText.charAt(i);
                i++;
            } else {
                clearInterval(typeInterval);
                
                // Add blinking cursor effect
                const cursor = document.createElement('span');
                cursor.classList.add('cursor');
                cursor.textContent = '|';
                highlightSpan.appendChild(cursor);
                
                setTimeout(() => {
                    if (cursor.parentNode === highlightSpan) {
                        cursor.remove();

                        // Remove highlight styling
                        highlightSpan.style.backgroundColor = 'transparent';
                        highlightSpan.style.color = ''; // Reset to default text color if needed
                    }
                }, 1500);
            }
        }, 100);
    }
});

// Parallax Effect for Tech Stack
// Only on devices with a mouse, and at most once per frame
const techStack = document.querySelector('.tech-stack');

if (techStack && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion()) {
    let frame = null;

    window.addEventListener('mousemove', function(e) {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            const xAxis = (window.innerWidth / 2 - e.clientX) / 25;
            const yAxis = (window.innerHeight / 2 - e.clientY) / 25;
            techStack.style.transform = `perspective(800px) rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
            frame = null;
        });
    });
}
