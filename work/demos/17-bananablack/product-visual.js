(() => {
    const header = document.querySelector('.pv-header');
    const year = document.querySelector('#current-year');

    if (year) {
        year.textContent = String(new Date().getFullYear());
    }

    const updateHeader = () => {
        if (!header) return;
        header.classList.toggle('is-scrolled', window.scrollY > 48);
    };

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });

    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href*="pf.kakao.com"]');
        if (!link || !window.BANANABK_GA) return;

        let buttonLocation = 'inline';
        try {
            buttonLocation = new URL(link.href).searchParams.get('utm_content') || buttonLocation;
        } catch {
            // Keep the generic location when the link cannot be parsed.
        }

        window.BANANABK_GA.clickKakaoInquiry(link.href, buttonLocation);
    });

    const reveals = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
        reveals.forEach((element) => element.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        });
    }, {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.08,
    });

    reveals.forEach((element) => observer.observe(element));
})();
