class ResponsiveMindUI {
    constructor(psychologyCore) {
        this.psychologyCore = psychologyCore;
        this.activeModal = null;
        this.activeTabId = null;
        this.focusableSelectors = [
            'a[href]',
            'button:not([disabled])',
            'input:not([disabled])',
            'select:not([disabled])',
            'textarea:not([disabled])',
            '[tabindex]:not([tabindex="-1"])'
        ].join(',');

        this.handleDocumentClick = this.handleDocumentClick.bind(this);
        this.handleDocumentKeydown = this.handleDocumentKeydown.bind(this);
        this.handleDocumentFocus = this.handleDocumentFocus.bind(this);
        this.isInitialized = false;
    }

    initialize() {
        if (this.isInitialized) {
            return this;
        }

        this.tabTriggers = Array.from(document.querySelectorAll('[data-tab-trigger]'));
        this.tabPanels = Array.from(document.querySelectorAll('[data-tab-panel]'));
        this.accordionTriggers = Array.from(document.querySelectorAll('[data-accordion-trigger]'));
        this.modals = Array.from(document.querySelectorAll('.rm-modal'));

        document.addEventListener('click', this.handleDocumentClick);
        document.addEventListener('keydown', this.handleDocumentKeydown);
        document.addEventListener('focusin', this.handleDocumentFocus);

        this.initializeTabs();
        this.initializeAccordions();
        this.initializeAnimatedProgressBars();

        this.isInitialized = true;
        return this;
    }

    initializeTabs() {
        const activeTrigger = this.tabTriggers.find((trigger) => trigger.classList.contains('is-active')) || this.tabTriggers[0];
        if (activeTrigger) {
            this.activateTab(activeTrigger);
        }
    }

    initializeAccordions() {
        this.accordionTriggers.forEach((trigger) => {
            const target = document.querySelector(trigger.dataset.accordionTarget);
            if (!target) {
                return;
            }

            const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
            target.hidden = !isExpanded;
        });
    }

    initializeAnimatedProgressBars() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) {
                    return;
                }

                const progressBar = entry.target;
                const targetWidth = progressBar.style.width || '0%';
                progressBar.style.width = '0%';
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        progressBar.style.width = targetWidth;
                    });
                });
                observer.unobserve(progressBar);
            });
        }, { threshold: 0.4 });

        document.querySelectorAll('.progress-bar-focus, .progress-bar-creativity, .progress-bar-stress, .progress-bar-primary, .progress-bar-success, .progress-bar-info, .progress-bar-warning').forEach((bar) => {
            observer.observe(bar);
        });

        this.progressObserver = observer;
    }

    handleDocumentClick(event) {
        const modalTrigger = event.target.closest('[data-modal-open]');
        if (modalTrigger) {
            event.preventDefault();
            this.lastActiveTrigger = modalTrigger;
            this.openModal(modalTrigger.dataset.modalOpen);
            return;
        }

        if (event.target.closest('[data-modal-close]')) {
            event.preventDefault();
            this.closeModal();
            return;
        }

        const tabTrigger = event.target.closest('[data-tab-trigger]');
        if (tabTrigger) {
            event.preventDefault();
            this.activateTab(tabTrigger);
            return;
        }

        const accordionTrigger = event.target.closest('[data-accordion-trigger]');
        if (accordionTrigger) {
            event.preventDefault();
            this.toggleAccordion(accordionTrigger);
        }
    }

    handleDocumentKeydown(event) {
        if (event.key === 'Escape' && this.activeModal) {
            this.closeModal();
            return;
        }

        const isTabTrigger = event.target.matches('[data-tab-trigger]');
        if (isTabTrigger && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
            event.preventDefault();
            const currentIndex = this.tabTriggers.indexOf(event.target);
            const direction = event.key === 'ArrowRight' ? 1 : -1;
            const nextIndex = (currentIndex + direction + this.tabTriggers.length) % this.tabTriggers.length;
            const nextTrigger = this.tabTriggers[nextIndex];
            this.activateTab(nextTrigger);
            nextTrigger.focus();
            return;
        }

        if (event.key === 'Tab' && this.activeModal) {
            this.maintainModalFocus(event);
        }
    }

    handleDocumentFocus(event) {
        if (!this.activeModal) {
            return;
        }

        const dialog = this.activeModal.querySelector('.rm-modal-dialog');
        if (dialog && !dialog.contains(event.target)) {
            const firstFocusable = this.getFocusableElements(dialog)[0];
            firstFocusable?.focus();
        }
    }

    activateTab(trigger) {
        const panelId = trigger.dataset.tabTarget;
        if (!panelId) {
            return;
        }

        const targetPanel = document.querySelector(panelId);
        if (!targetPanel) {
            return;
        }

        this.tabTriggers.forEach((button) => {
            const isActive = button === trigger;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', isActive ? 'true' : 'false');
            button.setAttribute('tabindex', isActive ? '0' : '-1');
        });

        this.tabPanels.forEach((panel) => {
            const isActive = panel === targetPanel;
            panel.classList.toggle('is-active', isActive);
            panel.hidden = !isActive;
        });

        this.activeTabId = panelId;
        document.dispatchEvent(new CustomEvent('responsive:tabchange', {
            detail: {
                trigger,
                panelId
            }
        }));
    }

    activateNextTab() {
        if (!this.tabTriggers.length) {
            return;
        }

        const currentIndex = Math.max(this.tabTriggers.findIndex((trigger) => trigger.classList.contains('is-active')), 0);
        const nextIndex = (currentIndex + 1) % this.tabTriggers.length;
        this.activateTab(this.tabTriggers[nextIndex]);
    }

    toggleAccordion(trigger) {
        const target = document.querySelector(trigger.dataset.accordionTarget);
        if (!target) {
            return;
        }

        const willExpand = trigger.getAttribute('aria-expanded') !== 'true';
        const group = trigger.closest('.accordion-group');
        if (group) {
            group.querySelectorAll('[data-accordion-trigger]').forEach((button) => {
                const panel = document.querySelector(button.dataset.accordionTarget);
                if (!panel || button === trigger) {
                    return;
                }

                button.setAttribute('aria-expanded', 'false');
                panel.hidden = true;
            });
        }

        trigger.setAttribute('aria-expanded', willExpand ? 'true' : 'false');
        target.hidden = !willExpand;

        if (willExpand && this.psychologyCore?.updateMentalState) {
            const currentFocus = this.psychologyCore.mentalState.focus;
            this.psychologyCore.updateMentalState('focus', Math.min(100, currentFocus + 1));
        }
    }

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal) {
            return;
        }

        this.activeModal = modal;
        modal.hidden = false;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';

        if (this.psychologyCore?.updateMentalState) {
            const currentStress = this.psychologyCore.mentalState.stress;
            this.psychologyCore.updateMentalState('stress', Math.min(100, currentStress + 4));
        }

        const firstFocusable = this.getFocusableElements(modal.querySelector('.rm-modal-dialog'))[0];
        firstFocusable?.focus();
    }

    closeModal() {
        if (!this.activeModal) {
            return;
        }

        const modal = this.activeModal;
        modal.classList.remove('is-open');
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        this.activeModal = null;
        this.lastActiveTrigger?.focus?.();
        this.lastActiveTrigger = null;

        if (this.psychologyCore?.updateMentalState) {
            const currentStress = this.psychologyCore.mentalState.stress;
            this.psychologyCore.updateMentalState('stress', Math.max(0, currentStress - 3));
        }
    }

    maintainModalFocus(event) {
        const dialog = this.activeModal?.querySelector('.rm-modal-dialog');
        if (!dialog) {
            return;
        }

        const focusable = this.getFocusableElements(dialog);
        if (!focusable.length) {
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    getFocusableElements(container) {
        if (!container) {
            return [];
        }

        return Array.from(container.querySelectorAll(this.focusableSelectors)).filter((element) => {
            return !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true';
        });
    }

    destroy() {
        document.removeEventListener('click', this.handleDocumentClick);
        document.removeEventListener('keydown', this.handleDocumentKeydown);
        document.removeEventListener('focusin', this.handleDocumentFocus);
        this.progressObserver?.disconnect();
        document.body.style.overflow = '';
        this.activeModal = null;
        this.isInitialized = false;
    }
}

window.ResponsiveMindUI = ResponsiveMindUI;
