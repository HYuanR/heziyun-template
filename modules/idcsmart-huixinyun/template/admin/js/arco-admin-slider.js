const sliders = new WeakMap();

export const tabSlider = {
    mounted(track, { value: selector }) {
        const indicator = document.createElement('span');
        indicator.className = 'huixin-tab-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        indicator.hidden = true;
        track.dataset.tabSlider = '';
        track.prepend(indicator);

        let frame;
        let observedTab;
        const measure = () => {
            frame = undefined;
            const tab = track.querySelector(selector);
            if (observer && tab !== observedTab) {
                if (observedTab) observer.unobserve(observedTab);
                if (tab) observer.observe(tab);
                observedTab = tab;
            }

            const width = tab?.offsetWidth;
            const height = tab?.offsetHeight;
            if (!width || !height) {
                indicator.hidden = true;
                delete track.dataset.sliderReady;
                return;
            }

            indicator.style.width = `${width}px`;
            indicator.style.height = `${height}px`;
            indicator.style.transform = `translate3d(${tab.offsetLeft}px, ${tab.offsetTop}px, 0)`;
            indicator.hidden = false;
            track.dataset.sliderReady = '';
        };

        const schedule = () => {
            if (frame === undefined) frame = requestAnimationFrame(measure);
        };
        const observer = typeof window.ResizeObserver === 'function'
            ? new window.ResizeObserver(schedule)
            : null;
        if (observer) {
            observer.observe(track);
        } else {
            window.addEventListener('resize', schedule);
        }
        sliders.set(track, {
            schedule,
            dispose() {
                cancelAnimationFrame(frame);
                if (observer) {
                    observer.disconnect();
                } else {
                    window.removeEventListener('resize', schedule);
                }
                indicator.remove();
            }
        });
        measure();
    },
    updated(track) {
        sliders.get(track)?.schedule();
    },
    beforeUnmount(track) {
        sliders.get(track)?.dispose();
        sliders.delete(track);
    }
};
