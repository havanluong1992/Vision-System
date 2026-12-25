document.addEventListener('DOMContentLoaded', () => {
    if (typeof lucide !== 'undefined') lucide.createIcons();

    // ── Sonner-style Toast Notification System (replaces blocking alert() dialogs) ──
    function showToast(message, type = 'info', duration = 3200) {
        const toaster = document.getElementById('sonner-toaster');
        if (!toaster) return;
        const toast = document.createElement('div');
        toast.className = `sonner-toast toast-${type}`;
        toast.innerHTML = `<span class="sonner-toast-dot"></span><span></span>`;
        toast.querySelector('span:last-child').textContent = String(message || '');
        toaster.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('closing');
            setTimeout(() => toast.remove(), 200);
        }, duration);
    }
    window.showToast = showToast;

    // Shadow alert() inside this app scope so all legacy alerts render as sleek Sonner toasts
    const alert = (msg) => {
        const s = String(msg || '');
        const t = /thành công|success|saved|đã lưu|đã gửi/i.test(s)
            ? 'success'
            : (/lỗi|error|invalid|quyền|admin|required|vui lòng|please|không/i.test(s) ? 'warning' : 'info');
        showToast(s, t);
    };

    // ── Collapsible Sidebar (shadcn-admin 72px icon rail) ──
    const sidebarCollapseBtn = document.getElementById('sidebar-collapse-btn');
    function applySidebarCollapsedState(collapsed) {
        document.body.classList.toggle('sidebar-collapsed', !!collapsed);
        document.querySelectorAll('.sidebar .nav-item').forEach(item => {
            const label = item.querySelector('span')?.textContent?.trim();
            if (collapsed && label) {
                item.setAttribute('data-collapsed-title', label);
                if (!item.getAttribute('title')) item.setAttribute('title', label);
            } else if (item.getAttribute('data-collapsed-title') === item.getAttribute('title')) {
                item.removeAttribute('title');
            }
        });
        try { localStorage.setItem('vision_sidebar_collapsed', collapsed ? '1' : '0'); } catch (e) { }
    }
    if (localStorage.getItem('vision_sidebar_collapsed') === '1') {
        applySidebarCollapsedState(true);
    }
    if (sidebarCollapseBtn) {
        sidebarCollapseBtn.addEventListener('click', () => {
            applySidebarCollapsedState(!document.body.classList.contains('sidebar-collapsed'));
        });
    }

    // ── Sticky catalog header: measure unified header+toolbar height and sync thead top ──
    function updateStickyTabsTop() {
        ['#tab-cameras', '#tab-lenses'].forEach(panelSel => {
            const panel = document.querySelector(panelSel);
            const stickyHeader = panel?.querySelector('.catalog-sticky-header');
            if (!panel || !stickyHeader) return;
            const rect = stickyHeader.getBoundingClientRect();
            if (rect.height > 0) {
                panel.style.setProperty('--catalog-sticky-height', `${Math.floor(rect.height)}px`);
            }
        });
    }

    // Keep --catalog-sticky-height synced automatically on font load, resize, toolbar wrap, or bulk-action changes
    if (typeof ResizeObserver !== 'undefined') {
        const stickyHeaderObserver = new ResizeObserver(() => {
            updateStickyTabsTop();
        });
        document.querySelectorAll('#tab-cameras .catalog-sticky-header, #tab-lenses .catalog-sticky-header')
            .forEach(el => stickyHeaderObserver.observe(el));
    }

    // Toggle subtle elevation shadow on the sticky header when scrolled
    const tabContentArea = document.querySelector('.tab-content-area');
    function syncStickyHeaderShadow() {
        const scrolled = (tabContentArea?.scrollTop || 0) > 4;
        document.querySelectorAll('.catalog-sticky-header').forEach(el => {
            el.classList.toggle('is-scrolled', scrolled);
        });
    }
    if (tabContentArea) {
        tabContentArea.addEventListener('scroll', syncStickyHeaderShadow, { passive: true });
    }

    // Run after initial paint, font load, and resize
    requestAnimationFrame(() => {
        updateStickyTabsTop();
        syncStickyHeaderShadow();
    });
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(updateStickyTabsTop);
    }
    window.addEventListener('resize', updateStickyTabsTop);


    // Global processing canvas for lighting simulation (shared with converter)
    let processingCanvas = document.createElement('canvas');

    // Lens FA Data from Hikrobotics
    let lensData = [
        // =========================================================================
        // FA (entocentric, fixed focal length) catalog - MaxxVision
        // Source: maxxvision.com/produkte/objektive/entozentrisch/festbrennweiten
        // imageCircle = image-circle diameter in mm; mp = optical resolution class.
        // Both are stored explicitly so the calculator never has to guess them
        // from the model name or from the imageSize display string.
        // =========================================================================
        // --- Computar (14 models) ---
        { model: 'V0828-MPY2',          brand: 'Computar', focalLength: '8 mm',    imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/V0828-MPY.png' },
        { model: 'DL0828UC-MPY',        brand: 'Computar', focalLength: '8 mm',    imageSize: 'Ø14.5 mm (1/1.1")',   imageCircle: 14.5,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/computar_lens-connect_dl0828uc_mpy.jpg' },
        { model: 'V1228-MPY2',          brand: 'Computar', focalLength: '12 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Computar_Ento_12P_V1228_MPY_001.png' },
        { model: 'DL1224UC-MPY',        brand: 'Computar', focalLength: '12 mm',   imageSize: 'Ø14.5 mm (1/1.1")',   imageCircle: 14.5,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/computar_lens-connect_dl1224uc_mpy.jpg' },
        { model: 'V1628-MPY2',          brand: 'Computar', focalLength: '16 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Computar_Ento_12P_V1628_MPY_001.png' },
        { model: 'DL1623UC-MPY',        brand: 'Computar', focalLength: '16 mm',   imageSize: 'Ø14.5 mm (1/1.1")',   imageCircle: 14.5,  mp: 12,   resolution: '12 MP',  workingDistance: '110 mm',  mount: 'C',  aperture: 'F2.3',  image: 'images/lens-fa/computar_lens-connect_dl1623uc_mpy.jpg' },
        { model: 'V2528-MPY',           brand: 'Computar', focalLength: '25 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Computar_Ento_12P_V2528_MPY_001.png' },
        { model: 'DL2523UC-MPY',        brand: 'Computar', focalLength: '25 mm',   imageSize: 'Ø14.5 mm (1/1.1")',   imageCircle: 14.5,  mp: 12,   resolution: '12 MP',  workingDistance: '120 mm',  mount: 'C',  aperture: 'F2.3',  image: 'images/lens-fa/computar_lens-connect_dl2523uc_mpy.jpg' },
        { model: 'V3528-MPY',           brand: 'Computar', focalLength: '35 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Computar_Ento_12P_V3528_MPY_001.png' },
        { model: 'DL3525UC-MPY',        brand: 'Computar', focalLength: '35 mm',   imageSize: 'Ø14.5 mm (1/1.1")',   imageCircle: 14.5,  mp: 12,   resolution: '12 MP',  workingDistance: '160 mm',  mount: 'C',  aperture: 'F2.5',  image: 'images/lens-fa/computar_lens-connect_dl3525uc_mpy.jpg' },
        { model: 'V5028-MPY',           brand: 'Computar', focalLength: '50 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '500 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Computar_Ento_12P_V5028_MPY_001.png' },
        { model: 'DL5028UC-MPY',        brand: 'Computar', focalLength: '50 mm',   imageSize: 'Ø14.5 mm (1/1.1")',   imageCircle: 14.5,  mp: 12,   resolution: '12 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/computar_lens-connect_dl5028uc_mpy.jpg' },
        { model: 'M1620-MPW2',          brand: 'Computar', focalLength: '16 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/Computar_Ento_5MP_M1620_MPW2_001.png' },
        { model: 'M2518-MPW2',          brand: 'Computar', focalLength: '25 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/Computar_Ento_5MP_M2518_MPW2_001.png' },
        // --- Fujinon (15 models) ---
        { model: 'HF818-12M',           brand: 'Fujinon',  focalLength: '8 mm',    imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/HF818-12M.png' },
        { model: 'HF1218-12M',          brand: 'Fujinon',  focalLength: '12 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/HF1218-12M.png' },
        { model: 'HF1618-12M',          brand: 'Fujinon',  focalLength: '16 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/HF1618-12M.png' },
        { model: 'HF2518-12M',          brand: 'Fujinon',  focalLength: '25 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/HF2518-12M.png' },
        { model: 'HF3520-12M',          brand: 'Fujinon',  focalLength: '35 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/HF3520-12M.png' },
        { model: 'HF12XA-5M',           brand: 'Fujinon',  focalLength: '12 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/HF12XA-5M.png' },
        { model: 'HF16XA-5M',           brand: 'Fujinon',  focalLength: '16 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/HF16XA-5M.png' },
        { model: 'HF25XA-5M',           brand: 'Fujinon',  focalLength: '25 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/HF25XA-5M.png' },
        { model: 'HF35XA-5M',           brand: 'Fujinon',  focalLength: '35 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.9',  image: 'images/lens-fa/HF35XA-5M.png' },
        { model: 'CF12.5HA-1',          brand: 'Fujinon',  focalLength: '12.5 mm', imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/CF12-5HA-1.png' },
        { model: 'CF16HA-1',            brand: 'Fujinon',  focalLength: '16 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/CF16HA-1.png' },
        { model: 'CF25HA-1',            brand: 'Fujinon',  focalLength: '25 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/CF25HA-1.png' },
        { model: 'CF35HA-1',            brand: 'Fujinon',  focalLength: '35 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 2,    resolution: '2 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/CF35HA-1.png' },
        { model: 'CF50HA-1',            brand: 'Fujinon',  focalLength: '50 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 2,    resolution: '2 MP',   workingDistance: '400 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/CF50HA-1.png' },
        { model: 'CF75HA-1',            brand: 'Fujinon',  focalLength: '75 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 2,    resolution: '2 MP',   workingDistance: '900 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/CF75HA-1FLs45cEW8vUFr.png' },
        // --- Hikrobot (35 models) ---
        { model: 'MVL-KF1224M-25MP',    brand: 'Hikrobot', focalLength: '12 mm',   imageSize: 'Ø19.3 mm (1.2")',     imageCircle: 19.3,  mp: 25,   resolution: '25 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/hikrobot-MVL-KF1224M-25MP.jpg' },
        { model: 'MVL-KF1624M-25MP',    brand: 'Hikrobot', focalLength: '16 mm',   imageSize: 'Ø19.3 mm (1.2")',     imageCircle: 19.3,  mp: 25,   resolution: '25 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/hikrobot-MVL-KF1624M-25MP.jpg' },
        { model: 'MVL-KF2524M-25MP',    brand: 'Hikrobot', focalLength: '25 mm',   imageSize: 'Ø19.3 mm (1.2")',     imageCircle: 19.3,  mp: 25,   resolution: '25 MP',  workingDistance: '150 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/hikrobot-MVL-KF2524M-25MP.jpg' },
        { model: 'MVL-KF3524M-25MP',    brand: 'Hikrobot', focalLength: '35 mm',   imageSize: 'Ø19.3 mm (1.2")',     imageCircle: 19.3,  mp: 25,   resolution: '25 MP',  workingDistance: '150 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/hikrobot-MVL-KF3524M-25MP.jpg' },
        { model: 'MVL-KF5024M-25MP',    brand: 'Hikrobot', focalLength: '50 mm',   imageSize: 'Ø8 mm (1/2")',        imageCircle: 8.0,   mp: 25,   resolution: '25 MP',  workingDistance: '250 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/hikrobot-MVL-KF5024M-25MP.jpg' },
        { model: 'MVL-KF0618M-12MPE',   brand: 'Hikrobot', focalLength: '6 mm',    imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/hikrobot-MVL-KF0618M-12MPE.jpg' },
        { model: 'MVL-KF0814M-12MPE',   brand: 'Hikrobot', focalLength: '8 mm',    imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/hikrobot-MVL-KF0814M-12MPE.jpg' },
        { model: 'MVL-KF0818M-12MP',    brand: 'Hikrobot', focalLength: '8 mm',    imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/hikrobot-MVL-KF0818M-12MP.jpg' },
        { model: 'MVL-KF0828M-12MP',    brand: 'Hikrobot', focalLength: '8 mm',    imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Hik_MVL_KF1228-12MP.png' },
        { model: 'MVL-KF1228M-12MP',    brand: 'Hikrobot', focalLength: '12 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/MVL-KF1228M-12MP.jpg' },
        { model: 'MVL-KF1628M-12MP',    brand: 'Hikrobot', focalLength: '16 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '80 mm',   mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/MVL-KF1628M-12MP.jpg' },
        { model: 'MVL-KF2528M-12MP',    brand: 'Hikrobot', focalLength: '25 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '120 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/HIKVISION_Ento_12MP_MVL_KF2528m_001.png' },
        { model: 'MVL-KF3528M-12MP',    brand: 'Hikrobot', focalLength: '35 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '180 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/MVL-KF3528M-12MP.jpg' },
        { model: 'MVL-KF5028M-12MP',    brand: 'Hikrobot', focalLength: '50 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '275 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/HIKVISION_Ento_12MP_MVL_KF5028m_001.png' },
        { model: 'MVL-HF0624M-10MP',    brand: 'Hikrobot', focalLength: '6 mm',    imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/Hikrobot_MVL0624M-10MP.png' },
        { model: 'MVL-HF0824M-10MP',    brand: 'Hikrobot', focalLength: '8 mm',    imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/Hikrobot_MVL0824M-10MP.png' },
        { model: 'SA1220M-10MP',        brand: 'Hikrobot', focalLength: '12 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 10,   resolution: '10 MP',  workingDistance: '150 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/HIKVISION_Ento_10MP_SA1220M_001.png' },
        { model: 'MVL-HF1224M-10MP',    brand: 'Hikrobot', focalLength: '12 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/Hikrobot_MVL1224M-10MP.png' },
        { model: 'SA1620M-10MP',        brand: 'Hikrobot', focalLength: '16 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/HIKVISION_Ento_10MP_SA1620M_001.png' },
        { model: 'MVL-HF1624M-10MP',    brand: 'Hikrobot', focalLength: '16 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/Hikrobot_MVL1624M-10MPo1RX50qT1RDPB.png' },
        { model: 'SA2520M-10MP',        brand: 'Hikrobot', focalLength: '25 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 10,   resolution: '10 MP',  workingDistance: '150 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/HIKVISION_Ento_10MP_SA2520M_001.png' },
        { model: 'MVL-HF2524M-10MP',    brand: 'Hikrobot', focalLength: '25 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/Hikrobot_MVL2524M-10MP.png' },
        { model: 'SA3520M-10MP',        brand: 'Hikrobot', focalLength: '35 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 10,   resolution: '10 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/HIKVISION_Ento_10MP_SA3520M_001.png' },
        { model: 'MVL-HF3524M-10MP',    brand: 'Hikrobot', focalLength: '35 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 10,   resolution: '10 MP',  workingDistance: '150 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/Hikrobot_MVL3524M-10MP.png' },
        { model: 'SA5020M-10MP',        brand: 'Hikrobot', focalLength: '50 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 10,   resolution: '10 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/HIKVISION_Ento_10MP_SA5020M_001.png' },
        { model: 'MVL-HF5024M-10MP',    brand: 'Hikrobot', focalLength: '50 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 10,   resolution: '10 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/Hikrobot_MVL5024M-10MP.png' },
        { model: 'SA8520M-10MP',        brand: 'Hikrobot', focalLength: '85 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 10,   resolution: '10 MP',  workingDistance: '1200 mm', mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/HIKVISION_Ento_10MP_SA8520M_001.png' },
        { model: 'MVL-MF0824M-5MPE',    brand: 'Hikrobot', focalLength: '8 mm',    imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/hikrobot-MVL-MF0824M-5MPE.jpg' },
        { model: 'MVL-MF1224M-5MPE',    brand: 'Hikrobot', focalLength: '12 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '250 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/hikrobot-MVL-MF1224M-5MPE.jpg' },
        { model: 'MVL-HF1228-05S',      brand: 'Hikrobot', focalLength: '12 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'S',  aperture: 'F2.8',  image: 'images/lens-fa/hikrobot-MVL-HF1228-05S.jpg' },
        { model: 'MVL-MF1618M-5MPE',    brand: 'Hikrobot', focalLength: '16 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/hikrobot-MVL-MF1618M-5MPE.jpg' },
        { model: 'MVL-MF2518M-5MPE',    brand: 'Hikrobot', focalLength: '25 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/hikrobot-MVL-MF2518M-5MPE.jpg' },
        { model: 'MVL-MF3518M-5MPE',    brand: 'Hikrobot', focalLength: '35 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '250 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/hikrobot-MVL-MF3518M-5MPE.jpg' },
        { model: 'MVL-MF5028M-5MPE',    brand: 'Hikrobot', focalLength: '50 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '400 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/hikrobot-MVL-MF5028M-5MPE.jpg' },
        { model: 'MA7520M-5MP',         brand: 'Hikrobot', focalLength: '75 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '900 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/MA47520M-5MP.jpg' },
        // --- Myutron (23 models) ---
        { model: 'HF0528J-2',           brand: 'Myutron',  focalLength: '5 mm',    imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 12,   resolution: '12 MP',  workingDistance: '50 mm',   mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Myutron_HR_HF0528J_2_001.png' },
        { model: 'HS0619V',             brand: 'Myutron',  focalLength: '6 mm',    imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.9',  image: 'images/lens-fa/Myutron_Fl-chen_HS0619V_001.png' },
        { model: 'HF0818J-2',           brand: 'Myutron',  focalLength: '8 mm',    imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/Myutron_HR_HF0818J_2_001.png' },
        { model: 'HS0818V',             brand: 'Myutron',  focalLength: '8 mm',    imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/Myutron_Fl-chen_HS0818V_001.png' },
        { model: 'HF1214J-2',           brand: 'Myutron',  focalLength: '12 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_HR_HF1214J_2_001.png' },
        { model: 'HS1214V',             brand: 'Myutron',  focalLength: '12.5 mm', imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS1214V_001.png' },
        { model: 'HF1618V-2',           brand: 'Myutron',  focalLength: '16 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '33 mm',   mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/Myutron_HR_HF1618V_2_001.png' },
        { model: 'HS1614V',             brand: 'Myutron',  focalLength: '16 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS1614V_001.png' },
        { model: 'HF2514V-2',           brand: 'Myutron',  focalLength: '25 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '80 mm',   mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_HR_HF2514V_2_001.png' },
        { model: 'HS2514V',             brand: 'Myutron',  focalLength: '25 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS2514V_001.png' },
        { model: 'HF3514V-2',           brand: 'Myutron',  focalLength: '35 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '110 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_HR_HF3514V_2_001.png' },
        { model: 'HS3516V',             brand: 'Myutron',  focalLength: '35 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/Myutron_Fl-chen_HS2514V_001.png' },
        { model: 'HF5018V-2',           brand: 'Myutron',  focalLength: '50 mm',   imageSize: 'Ø19.3 mm (1.2")',     imageCircle: 19.3,  mp: 12,   resolution: '12 MP',  workingDistance: '192 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/Myutron_HR_HF5018V_2_001.png' },
        { model: 'HS5016V',             brand: 'Myutron',  focalLength: '50 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/Myutron_Fl-chen_HS2514V_001.png' },
        { model: 'HF7518V-2',           brand: 'Myutron',  focalLength: '75 mm',   imageSize: 'Ø19.3 mm (1.2")',     imageCircle: 19.3,  mp: 12,   resolution: '12 MP',  workingDistance: '290 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/Myutron_HR_HF7518V_2_001.png' },
        { model: 'HS7520V',             brand: 'Myutron',  focalLength: '75 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '440 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/Myutron_Fl-chen_HS2514V_001.png' },
        { model: 'HS10028V',            brand: 'Myutron',  focalLength: '100 mm',  imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 12,   resolution: '12 MP',  workingDistance: '620 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/Myutron_Fl-chen_HS2514V_001.png' },
        { model: 'HS0814J',             brand: 'Myutron',  focalLength: '8 mm',    imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS0814J_001.png' },
        { model: 'HS1214J',             brand: 'Myutron',  focalLength: '12 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '150 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS1214J_001.png' },
        { model: 'HS1614J',             brand: 'Myutron',  focalLength: '16 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS1614J_001.png' },
        { model: 'HS2514J',             brand: 'Myutron',  focalLength: '25 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS2514J_001.png' },
        { model: 'HS3514J',             brand: 'Myutron',  focalLength: '35 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/Myutron_Fl-chen_HS3514J_001.png' },
        { model: 'HS5018J',             brand: 'Myutron',  focalLength: '50 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '500 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/Myutron_Fl-chen_HS5018J_001.png' },
        // --- OPT (22 models) ---
        { model: 'OPT-C1220-10M',       brand: 'OPT',      focalLength: '12 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/OPT-C2514-10M.png' },
        { model: 'OPT-C1616-10M',       brand: 'OPT',      focalLength: '16 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/OPT-C2514-10M.png' },
        { model: 'OPT-C2514-10M',       brand: 'OPT',      focalLength: '25 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 10,   resolution: '10 MP',  workingDistance: '160 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C2514-10M.png' },
        { model: 'OPT-C3514-10M',       brand: 'OPT',      focalLength: '35 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 10,   resolution: '10 MP',  workingDistance: '160 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C3514-10M.png' },
        { model: 'OPT-C5024-10M',       brand: 'OPT',      focalLength: '50 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 10,   resolution: '10 MP',  workingDistance: '550 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/OPT-C5024-10M.png' },
        { model: 'OPT-C7528-10M',       brand: 'OPT',      focalLength: '75 mm',   imageSize: 'Ø17.6 mm (1.1")',     imageCircle: 17.6,  mp: 10,   resolution: '10 MP',  workingDistance: '600 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/OPT-C5024-10M.png' },
        { model: 'OPT-C0420-5M',        brand: 'OPT',      focalLength: '4 mm',    imageSize: 'Ø8 mm (1/2")',        imageCircle: 8.0,   mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/OPT-C0420-5M.png' },
        { model: 'OPT-C0620-5M',        brand: 'OPT',      focalLength: '6 mm',    imageSize: 'Ø8 mm (1/2")',        imageCircle: 8.0,   mp: 5,    resolution: '5 MP',   workingDistance: '80 mm',   mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/OPT-C0420-5M.png' },
        { model: 'OPT-C2514-5M',        brand: 'OPT',      focalLength: '25 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C0420-5M.png' },
        { model: 'OPT-C3514-5M',        brand: 'OPT',      focalLength: '35 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '390 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C0420-5M.png' },
        { model: 'OPT-C5025-5M',        brand: 'OPT',      focalLength: '50 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '570 mm',  mount: 'C',  aperture: 'F2.5',  image: 'images/lens-fa/OPT-C0420-5M.png' },
        { model: 'OPT-C7528-5M',        brand: 'OPT',      focalLength: '75 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '600 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/OPT-C0420-5M.png' },
        { model: 'OPT-C0420-2M',        brand: 'OPT',      focalLength: '4 mm',    imageSize: 'Ø8 mm (1/2")',        imageCircle: 8.0,   mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C0620-2M',        brand: 'OPT',      focalLength: '6 mm',    imageSize: 'Ø8 mm (1/2")',        imageCircle: 8.0,   mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C0814-2M',        brand: 'OPT',      focalLength: '8 mm',    imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C1214-2M',        brand: 'OPT',      focalLength: '12 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C1614-2M',        brand: 'OPT',      focalLength: '16 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C2514-2M',        brand: 'OPT',      focalLength: '25 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '180 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C3516-2M',        brand: 'OPT',      focalLength: '35 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '250 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C5024-2M',        brand: 'OPT',      focalLength: '50 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '500 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C7528-2M',        brand: 'OPT',      focalLength: '75 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 2,    resolution: '2 MP',   workingDistance: '700 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/OPT-C0420-2M.png' },
        { model: 'OPT-C10028-2M',       brand: 'OPT',      focalLength: '100 mm',  imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 2,    resolution: '2 MP',   workingDistance: '2700 mm', mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/2m-serie.jpg' },
        // --- Tamron (17 models) ---
        { model: 'M112FM06',            brand: 'Tamron',   focalLength: '6 mm',    imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/tamron_M112FM06.jpg' },
        { model: 'M112FM08',            brand: 'Tamron',   focalLength: '8 mm',    imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.4',  image: 'images/lens-fa/TAMRON_Ento_5MP_M112fm08_001.png' },
        { model: 'M112FM12',            brand: 'Tamron',   focalLength: '12 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/TAMRON_Ento_5MP_M112fm12_001.png' },
        { model: 'M112FM16',            brand: 'Tamron',   focalLength: '16 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/TAMRON_Ento_5MP_M112fm16_001.png' },
        { model: '23FM16SP',            brand: 'Tamron',   focalLength: '16 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '150 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/23FM16SP.png' },
        { model: 'M112FM25',            brand: 'Tamron',   focalLength: '25 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/TAMRON_Ento_5MP_M112fm25_001.png' },
        { model: '23FM25SP',            brand: 'Tamron',   focalLength: '25 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '150 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/23FM25SP.png' },
        { model: 'M112FM35',            brand: 'Tamron',   focalLength: '35 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/TAMRON_Ento_5MP_M112fm35_001.png' },
        { model: 'M112FM50',            brand: 'Tamron',   focalLength: '50 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/TAMRON_Ento_5MP_M112fm50_001.png' },
        { model: '23FM50SP',            brand: 'Tamron',   focalLength: '50 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/23FM50SP.png' },
        { model: 'M112FM75',            brand: 'Tamron',   focalLength: '75 mm',   imageSize: 'Ø13.3 mm (1/1.2")',   imageCircle: 13.3,  mp: 5,    resolution: '5 MP',   workingDistance: '700 mm',  mount: 'C',  aperture: 'F3.5',  image: 'images/lens-fa/TAMRON_Ento_5MP_M112fm75_001.png' },
        { model: 'M118FM06',            brand: 'Tamron',   focalLength: '6 mm',    imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/M118FM06.png' },
        { model: 'M118FM08',            brand: 'Tamron',   focalLength: '8 mm',    imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/M118FM08.png' },
        { model: 'M118FM12',            brand: 'Tamron',   focalLength: '12 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/M118FM12.png' },
        { model: 'M118FM16',            brand: 'Tamron',   focalLength: '16 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/M118FM16.png' },
        { model: 'M118FM25',            brand: 'Tamron',   focalLength: '25 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 2,    resolution: '2 MP',   workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/M118FM25.png' },
        { model: 'M118FM50',            brand: 'Tamron',   focalLength: '50 mm',   imageSize: 'Ø9 mm (1/1.8")',      imageCircle: 9.0,   mp: 2,    resolution: '2 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.8',  image: 'images/lens-fa/M118FM50.png' },
        // --- Tokina (16 models) ---
        { model: 'TC1620-12MP',         brand: 'Tokina',   focalLength: '16 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 12,   resolution: '12 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/TC1620-12MPDpZtSY7nJxHag.png' },
        { model: 'TC2520-12MP',         brand: 'Tokina',   focalLength: '25 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 12,   resolution: '12 MP',  workingDistance: '150 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/TC2520-12MP.png' },
        { model: 'TC3520-12MP',         brand: 'Tokina',   focalLength: '35 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 12,   resolution: '12 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/TC3520-12MP.png' },
        { model: 'TC5020-12MP',         brand: 'Tokina',   focalLength: '50 mm',   imageSize: 'Ø21.6 mm (4/3")',     imageCircle: 21.6,  mp: 12,   resolution: '12 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/TC5020-12MP.png' },
        { model: 'TC0816-10MP',         brand: 'Tokina',   focalLength: '8 mm',    imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 10,   resolution: '10 MP',  workingDistance: '150 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/TC0816-10MP.png' },
        { model: 'TC1216-10MP',         brand: 'Tokina',   focalLength: '12 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 10,   resolution: '10 MP',  workingDistance: '100 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/TC1216-10MP.png' },
        { model: 'TC1616-10MP',         brand: 'Tokina',   focalLength: '16 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 10,   resolution: '10 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/TC1616-10MP.png' },
        { model: 'TC2514-10MP',         brand: 'Tokina',   focalLength: '25 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 10,   resolution: '10 MP',  workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/TC2514-10MP.png' },
        { model: 'TC3514-10MP',         brand: 'Tokina',   focalLength: '35 mm',   imageSize: 'Ø11 mm (2/3")',       imageCircle: 11.0,  mp: 10,   resolution: '10 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/TC3514-10MP.png' },
        { model: 'TC5018-10MP',         brand: 'Tokina',   focalLength: '50 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 10,   resolution: '10 MP',  workingDistance: '400 mm',  mount: 'C',  aperture: 'F1.8',  image: 'images/lens-fa/TC5018-10MP.png' },
        { model: 'TC7520-10MP',         brand: 'Tokina',   focalLength: '75 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 10,   resolution: '10 MP',  workingDistance: '900 mm',  mount: 'C',  aperture: 'F2.0',  image: 'images/lens-fa/TC7520-10MP.png' },
        { model: 'TC1216-5MP',          brand: 'Tokina',   focalLength: '12 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 5,    resolution: '5 MP',   workingDistance: '200 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/TC1216-5MP.png' },
        { model: 'TC1616-5MP',          brand: 'Tokina',   focalLength: '16 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 5,    resolution: '5 MP',   workingDistance: '350 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/TC1616-5MP.png' },
        { model: 'TC2016-5MP',          brand: 'Tokina',   focalLength: '20 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 5,    resolution: '5 MP',   workingDistance: '450 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/TC1616-5MP.png' },
        { model: 'TC2516-5MP',          brand: 'Tokina',   focalLength: '25 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 5,    resolution: '5 MP',   workingDistance: '450 mm',  mount: 'C',  aperture: 'F1.6',  image: 'images/lens-fa/TC2516-5MP.png' },
        { model: 'TC3514-5MP',          brand: 'Tokina',   focalLength: '35 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 5,    resolution: '5 MP',   workingDistance: '450 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/TC3514-5MP.png' },
        // --- Spacecom (3 models) ---
        { model: 'VHF25M-MP',           brand: 'Spacecom', focalLength: '25 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 10,   resolution: '10 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/VHF25M-MP.png' },
        { model: 'VHF35M-MP',           brand: 'Spacecom', focalLength: '35 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 10,   resolution: '10 MP',  workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/VHF35M-MP.png' },
        { model: 'VHF16M-MP',           brand: 'Spacecom', focalLength: '16 mm',   imageSize: 'Ø16 mm (1")',         imageCircle: 16.0,  mp: 5,    resolution: '5 MP',   workingDistance: '300 mm',  mount: 'C',  aperture: 'F1.4',  image: 'images/lens-fa/VHF16M-MP.png' }
    ];

    // Track models explicitly deleted or renamed by Admin so defaults are not re-added on reload
    const DELETED_MODELS_KEY = 'vision_deletedModels';
    let deletedModelsMap = { camera: [], fa: [], tele: [] };
    try {
        const savedDeleted = localStorage.getItem(DELETED_MODELS_KEY);
        if (savedDeleted) {
            const parsedDel = JSON.parse(savedDeleted);
            deletedModelsMap = {
                camera: Array.isArray(parsedDel.camera) ? parsedDel.camera : [],
                fa: Array.isArray(parsedDel.fa) ? parsedDel.fa : [],
                tele: Array.isArray(parsedDel.tele) ? parsedDel.tele : []
            };
        }
    } catch (e) { }

    const saveDeletedModels = () => {
        localStorage.setItem(DELETED_MODELS_KEY, JSON.stringify(deletedModelsMap));
    };

    const markModelDeleted = (type, model) => {
        if (!model || !deletedModelsMap[type]) return;
        if (!deletedModelsMap[type].includes(model)) {
            deletedModelsMap[type].push(model);
            saveDeletedModels();
        }
    };

    const unmarkModelDeleted = (type, model) => {
        if (!model || !deletedModelsMap[type]) return;
        const idx = deletedModelsMap[type].indexOf(model);
        if (idx !== -1) {
            deletedModelsMap[type].splice(idx, 1);
            saveDeletedModels();
        }
    };

    // Bumped whenever the bundled FA catalog is replaced wholesale, so browsers
    // holding the previous catalog in localStorage rebuild instead of merging.
    const FA_CATALOG_VERSION = '2026.12-maxxvision-entocentric';

    try {
        const savedLensData = localStorage.getItem('vision_lensData');
        if (savedLensData) {
            let parsed = JSON.parse(savedLensData);
            const defaultModels = new Set(lensData.map(item => item.model));

            if (localStorage.getItem('vision_faCatalogVersion') !== FA_CATALOG_VERSION) {
                // One-time migration: the old Hikrobot-only FA catalog (all models
                // prefixed MVL-) was retired. Drop those rows and any stale copy of a
                // model the new catalog ships, so the fresh entries win. Lenses the
                // user added themselves are kept.
                parsed = parsed.filter(item =>
                    !defaultModels.has(item.model) && !/^MVL-/.test(item.model));
                deletedModelsMap.fa = [];
                saveDeletedModels();
                localStorage.setItem('vision_faCatalogVersion', FA_CATALOG_VERSION);
            }

            const existingModels = new Set(parsed.map(item => item.model));
            const deletedSet = new Set(deletedModelsMap.fa);
            const newDefaults = lensData.filter(item => !existingModels.has(item.model) && !deletedSet.has(item.model));

            // Backfill catalog metadata onto rows cached by an earlier release
            const defaultsByModel = new Map(lensData.map(item => [item.model, item]));
            parsed.forEach(item => {
                const def = defaultsByModel.get(item.model);
                if (!def) return;
                ['brand', 'image', 'imageCircle', 'mp', 'resolution', 'workingDistance', 'mount', 'aperture']
                    .forEach(key => {
                        if (item[key] === undefined && def[key] !== undefined) item[key] = def[key];
                    });
            });

            lensData = [...parsed, ...newDefaults];
            localStorage.setItem('vision_lensData', JSON.stringify(lensData));
        } else {
            localStorage.setItem('vision_faCatalogVersion', FA_CATALOG_VERSION);
        }
    } catch (e) { }

    const saveLensData = () => {
        try {
            localStorage.setItem('vision_lensData', JSON.stringify(lensData));
            return true;
        } catch (e) {
            // Quota is the realistic failure here: uploaded pictures are stored inline.
            showToast(tr('toastStorageFull'), 'error', 6000);
            return false;
        }
    };

    // =========================================================================
    // Lens catalog pagination (50 products per page, same behaviour as Camera)
    // =========================================================================
    const LENS_ITEMS_PER_PAGE = 50;

    // Current page + last rendered dataset for each lens catalog
    const lensPageState = {
        fa:   { page: 1, data: [] },
        tele: { page: 1, data: [] }
    };

    // Reset a catalog back to page 1 (used on search / tab switch / CRUD changes)
    function resetLensPage(kind) {
        if (lensPageState[kind]) lensPageState[kind].page = 1;
    }

    /**
     * Renders the page buttons for a lens catalog.
     * Mirrors renderPagination() used by the Camera table: prev / up-to-5 pages / next.
     */
    function renderLensPagination(containerId, kind, totalItems, rerender) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '';

        const totalPages = Math.ceil(totalItems / LENS_ITEMS_PER_PAGE);
        if (totalPages <= 1) return;

        const state = lensPageState[kind];

        const makeBtn = (cls, html, disabled, onClick) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `page-btn ${cls}`;
            b.innerHTML = html;
            b.disabled = !!disabled;
            b.onclick = onClick;
            container.appendChild(b);
            return b;
        };

        makeBtn(state.page === 1 ? 'disabled' : '', '<i data-lucide="chevron-left"></i>', state.page === 1, () => {
            if (state.page > 1) { state.page--; rerender(); }
        });

        // Show at most 5 page buttons, centred on the current page
        let startPage = Math.max(1, state.page - 2);
        const endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);

        for (let i = startPage; i <= endPage; i++) {
            makeBtn(i === state.page ? 'active' : '', String(i), false, () => {
                state.page = i;
                rerender();
            });
        }

        makeBtn(state.page === totalPages ? 'disabled' : '', '<i data-lucide="chevron-right"></i>',
            state.page === totalPages, () => {
                if (state.page < totalPages) { state.page++; rerender(); }
            });

        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // Clamps the stored page to the dataset and returns the slice to display
    function getLensPageSlice(kind, data) {
        const state = lensPageState[kind];
        state.data = Array.isArray(data) ? data : [];
        const totalPages = Math.ceil(state.data.length / LENS_ITEMS_PER_PAGE) || 1;
        if (state.page > totalPages) state.page = totalPages;
        if (state.page < 1) state.page = 1;
        const start = (state.page - 1) * LENS_ITEMS_PER_PAGE;
        return state.data.slice(start, start + LENS_ITEMS_PER_PAGE);
    }

    // Footer label: shows the visible range ("51-100") once the list spans several pages
    function lensShowingLabel(kind, totalItems) {
        if (totalItems <= LENS_ITEMS_PER_PAGE) return String(totalItems);
        const page = lensPageState[kind].page;
        const start = (page - 1) * LENS_ITEMS_PER_PAGE + 1;
        const end = Math.min(page * LENS_ITEMS_PER_PAGE, totalItems);
        return `${start}-${end}`;
    }

    // Lens Table Elements
    const lensTbody = document.getElementById('lens-tbody');
    const lensShowingCount = document.getElementById('lens-showing-count');
    const lensTotalCount = document.getElementById('lens-total-count');

    // Render Lens Table
    function renderLensTable(data) {
        if (!lensTbody) return;
        lensTbody.innerHTML = '';
        const pageItems = getLensPageSlice('fa', data);
        const offset = (lensPageState.fa.page - 1) * LENS_ITEMS_PER_PAGE;
        pageItems.forEach((lens, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="card-cell-index">${offset + index + 1}</td>
                <td class="card-cell-thumb">
                    <span class="lens-thumb${lens.image ? '' : ' is--empty'}" title="${lens.model}">
                        ${lens.image
                            ? `<img class="lens-thumb-img" src="${lens.image}" alt="${lens.model}" loading="lazy"
                                    onerror="this.closest('.lens-thumb').classList.add('is--empty'); this.remove();">`
                            : ''}<i data-lucide="aperture" class="lens-thumb-fallback"></i>
                    </span>
                </td>
                <td class="card-cell-model"><span class="model-name font-mono">${lens.model}</span></td>
                <td class="card-cell-spec" data-label="Hãng"><span class="brand-badge">${lens.brand || '—'}</span></td>
                <td class="card-cell-spec" data-label="Tiêu cự"><span class="focal-badge">${lens.focalLength}</span></td>
                <td class="card-cell-spec" data-label="Độ phân giải"><span class="mag-badge">${lens.resolution || (getLensMP(lens) + ' MP')}</span></td>
                <td class="card-cell-badge" data-label="Cảm biến tối đa"><span class="sensor-badge">${lens.imageSize}</span></td>
                <td class="admin-only-col card-cell-actions" style="text-align: center;">
                    <div class="row-action-btns">
                        <button type="button" class="row-action-btn row-btn-edit" title="Edit Lens"><i data-lucide="edit-2"></i></button>
                        <button type="button" class="row-action-btn row-btn-delete" title="Delete Lens"><i data-lucide="trash-2"></i></button>
                    </div>
                </td>
            `;
            row.addEventListener('click', () => {
                const parentTbody = row.parentElement;
                parentTbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected-row'));
                row.classList.add('selected-row');
            });
            const editBtn = row.querySelector('.row-btn-edit');
            const delBtn = row.querySelector('.row-btn-delete');
            if (editBtn) editBtn.addEventListener('click', (e) => { e.stopPropagation(); openProductCrudModal('fa', 'edit', lens.model); });
            if (delBtn) delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteProductByModel('fa', lens.model); });
            if (lens.image) {
                const thumbEl = row.querySelector('.lens-thumb');
                if (thumbEl) thumbEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!thumbEl.classList.contains('is--empty')) openLensImagePreview(lens);
                });
            }
            lensTbody.appendChild(row);
        });
        if (lensShowingCount) lensShowingCount.textContent = lensShowingLabel('fa', data.length);
        if (lensTotalCount) lensTotalCount.textContent = data.length;
        renderLensPagination('lens-pagination-container', 'fa', data.length,
            () => renderLensTable(lensPageState.fa.data));
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    renderLensTable(lensData);


    // Telecentric Lens Data from Computar (TEC-V and TEC-M Series)
    let teleLensData = [
        // =========================================================================
        // MaxxVision telecentric catalog - 12 MP SWIR class (Myutron FTV-SW)
        // Source: maxxvision.com/produkte/objektive/telezentrisch (12 MP filter)
        // SWIR = short-wave infrared (approx. 900-1700 nm): these need an InGaAs
        // SWIR camera, they are NOT for ordinary visible-light sensors.
        // =========================================================================
        // --- Myutron 12 MP SWIR (3 models) - MaxxVision telecentric catalog ---
        { model: 'FTV10-110SW',   brand: 'Myutron', sensorSize: '1.1"',  workingDistance: '110 mm',  mag: '1.0', resolution: '12 MP (SWIR)',  spectrum: 'SWIR', mount: 'C', aperture: 'F7.0',  image: 'images/lens-tele/ftv-sw-serie.jpg' },
        { model: 'FTV20-110SW',   brand: 'Myutron', sensorSize: '1.1"',  workingDistance: '110 mm',  mag: '2.0', resolution: '12 MP (SWIR)',  spectrum: 'SWIR', mount: 'C', aperture: 'F7.0',  image: 'images/lens-tele/ftv-sw-serie.jpg' },
        { model: 'FTV40C-110SW',  brand: 'Myutron', sensorSize: '1.1"',  workingDistance: '110 mm',  mag: '4.0', resolution: '12 MP (SWIR)',  spectrum: 'SWIR', mount: 'C', aperture: 'F20.0', image: 'images/lens-tele/ftv-sw-serie.jpg' },

        // =========================================================================
        // MaxxVision telecentric catalog - 25 MP class (Myutron)
        // Source: maxxvision.com/produkte/objektive/telezentrisch (25 MP filter)
        // Note: some models state the image circle directly (e.g. Ø 18.1 mm)
        //       instead of a sensor format; imageCircle carries that value in mm.
        // =========================================================================
        // --- Myutron 25 MP class (25 models) - MaxxVision telecentric catalog ---
        { model: 'MGTL022V',    brand: 'Myutron', sensorSize: 'Ø 18.1 mm',  imageCircle: 18.1,  workingDistance: '202 mm',    mag: '0.22',  resolution: '25 MP', mount: 'C', aperture: 'F6.0',  image: 'images/lens-tele/LSTL0XXX-F.jpg' },
        { model: 'MGTL0164V',   brand: 'Myutron', sensorSize: 'Ø 18.4 mm',  imageCircle: 18.4,  workingDistance: '202 mm',    mag: '0.164', resolution: '25 MP', mount: 'C', aperture: 'F6.0',  image: 'images/lens-tele/LSTL0XXX-F.jpg' },
        { model: 'MGTL0132V',   brand: 'Myutron', sensorSize: 'Ø 18.1 mm',  imageCircle: 18.1,  workingDistance: '202 mm',    mag: '0.132', resolution: '25 MP', mount: 'C', aperture: 'F6.0',  image: 'images/lens-tele/LSTL0XXX-F.jpg' },
        { model: 'MGTL02V',     brand: 'Myutron', sensorSize: 'Ø 16 mm',    imageCircle: 16.0,  workingDistance: '202 mm',    mag: '0.2',   resolution: '25 MP', mount: 'C', aperture: 'F6.0',  image: 'images/lens-tele/LSTL0XXX-F.jpg' },
        { model: 'MGTL015V',    brand: 'Myutron', sensorSize: 'Ø 16 mm',    imageCircle: 16.0,  workingDistance: '202 mm',    mag: '0.15',  resolution: '25 MP', mount: 'C', aperture: 'F6.0',  image: 'images/lens-tele/LSTL0XXX-F.jpg' },
        { model: 'MGTL012V',    brand: 'Myutron', sensorSize: 'Ø 16 mm',    imageCircle: 16.0,  workingDistance: '202 mm',    mag: '0.12',  resolution: '25 MP', mount: 'C', aperture: 'F6.0',  image: 'images/lens-tele/LSTL0XXX-F.jpg' },
        { model: 'FTV60-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '110 mm',    mag: '6.0',   resolution: '25 MP', mount: 'C', aperture: 'F30.0', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV40-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '110 mm',    mag: '4.0',   resolution: '25 MP', mount: 'C', aperture: 'F20.0', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV30-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '110 mm',    mag: '3.0',   resolution: '25 MP', mount: 'C', aperture: 'F16.0', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'MGTL0345V',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '160 mm',    mag: '0.345', resolution: '25 MP', mount: 'C', aperture: 'F4.8',  image: 'images/lens-tele/MGTL03V.png' },
        { model: 'FTV20-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '110 mm',    mag: '2.0',   resolution: '25 MP', mount: 'C', aperture: 'F11.5', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV15-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '110 mm',    mag: '1.5',   resolution: '25 MP', mount: 'C', aperture: 'F10.1', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV10-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '110 mm',    mag: '1.0',   resolution: '25 MP', mount: 'C', aperture: 'F7.0',  image: 'images/lens-tele/Myutron_OT_FTV10.png' },
        { model: 'FTV08-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '115 mm',    mag: '0.8',   resolution: '25 MP', mount: 'C', aperture: 'F6.2',  image: 'images/lens-tele/Myutron_OT_FTV05.png' },
        { model: 'FTV07-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '115 mm',    mag: '0.7',   resolution: '25 MP', mount: 'C', aperture: 'F6.4',  image: 'images/lens-tele/Myutron_OT_FTV05.png' },
        { model: 'FTV05-110',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '114.7 mm',  mag: '0.5',   resolution: '25 MP', mount: 'C', aperture: 'F6.3',  image: 'images/lens-tele/Myutron_OT_FTV05.png' },
        { model: 'FTV60-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '6.0',   resolution: '25 MP', mount: 'C', aperture: 'F33.0', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV40-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '4.0',   resolution: '25 MP', mount: 'C', aperture: 'F22.0', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV30-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '3.0',   resolution: '25 MP', mount: 'C', aperture: 'F17.4', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV20-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '2.0',   resolution: '25 MP', mount: 'C', aperture: 'F13.5', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV15-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '1.5',   resolution: '25 MP', mount: 'C', aperture: 'F11.8', image: 'images/lens-tele/Myutron_OT_FTV60-110.png' },
        { model: 'FTV10-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '1.0',   resolution: '25 MP', mount: 'C', aperture: 'F9.1',  image: 'images/lens-tele/Myutron_OT_FTV10.png' },
        { model: 'FTV08-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '0.8',   resolution: '25 MP', mount: 'C', aperture: 'F8.1',  image: 'images/lens-tele/Myutron_OT_FTV05.png' },
        { model: 'FTV07-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '0.7',   resolution: '25 MP', mount: 'C', aperture: 'F9.0',  image: 'images/lens-tele/Myutron_OT_FTV05.png' },
        { model: 'FTV05-150',   brand: 'Myutron', sensorSize: '1.1"',       workingDistance: '150 mm',    mag: '0.5',   resolution: '25 MP', mount: 'C', aperture: 'F6.3',  image: 'images/lens-tele/Myutron_OT_FTV05.png' },

        // =========================================================================
        // MaxxVision telecentric catalog - 5 MP class (Myutron / OPT / Hikrobot)
        // Source: maxxvision.com/produkte/objektive/telezentrisch (5 MP filter)
        // =========================================================================
        // --- Myutron (49 models) - MaxxVision telecentric catalog, 5 MP ---
        { model: 'MGTL022VM',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '150.7 mm',  mag: '0.22',  resolution: '5 MP', mount: 'C', aperture: 'F5.2',  image: 'images/lens-tele/MGTL022VM.png' },
        { model: 'MGTL017VM',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '150.6 mm',  mag: '0.17',  resolution: '5 MP', mount: 'C', aperture: 'F5.2',  image: 'images/lens-tele/MGTL017VM.png' },
        { model: 'MGTL019VM',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '150.6 mm',  mag: '0.19',  resolution: '5 MP', mount: 'C', aperture: 'F5.7',  image: 'images/lens-tele/MGTL017VM.png' },
        { model: 'MGTL014VM-180',       brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '180 mm',    mag: '0.14',  resolution: '5 MP', mount: 'C', aperture: 'F4.4',  image: 'images/lens-tele/MGTL014VM-180.png' },
        { model: 'MGTL014VM',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '150.3 mm',  mag: '0.14',  resolution: '5 MP', mount: 'C', aperture: 'F4.3',  image: 'images/lens-tele/MGTL014VM.png' },
        { model: 'MGTL10V',             brand: 'Myutron',  sensorSize: '1.1"',    workingDistance: '71 mm',     mag: '1.0',   resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/MGTL10V.png' },
        { model: 'MGTL10VC',            brand: 'Myutron',  sensorSize: '1.1"',    workingDistance: '71 mm',     mag: '1.0',   resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/MGTL10VC.png' },
        { model: 'MGTL069VM',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '109 mm',    mag: '0.69',  resolution: '5 MP', mount: 'C', aperture: 'F6.6',  image: 'images/lens-tele/MGTL069VM.png' },
        { model: 'MGTL069VMC',          brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '109 mm',    mag: '0.69',  resolution: '5 MP', mount: 'C', aperture: 'F6.6',  image: 'images/lens-tele/MGTL069VMC.png' },
        { model: 'MGTL05VM',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '109 mm',    mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/MGTL069VM.png' },
        { model: 'MGTL05VMC',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '109 mm',    mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/MGTL069VMC.png' },
        { model: 'MGTL04VM',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '109 mm',    mag: '0.4',   resolution: '5 MP', mount: 'C', aperture: 'F5.0',  image: 'images/lens-tele/MGTL04VM.png' },
        { model: 'MGTL04VMC',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '109 mm',    mag: '0.4',   resolution: '5 MP', mount: 'C', aperture: 'F5.0',  image: 'images/lens-tele/MGTL04VMC.png' },
        { model: 'MGTL0345VM',          brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '111 mm',    mag: '0.345', resolution: '5 MP', mount: 'C', aperture: 'F4.9',  image: 'images/lens-tele/MGTL04VM.png' },
        { model: 'MGTL0345VMC',         brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '111 mm',    mag: '0.345', resolution: '5 MP', mount: 'C', aperture: 'F4.9',  image: 'images/lens-tele/MGTL04VMC.png' },
        { model: 'MGTL03VM',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '111 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F5.0',  image: 'images/lens-tele/MGTL04VM.png' },
        { model: 'MGTL03VMC',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '111 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F5.0',  image: 'images/lens-tele/MGTL04VMC.png' },
        { model: 'MGTL023H',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '109 mm',    mag: '0.23',  resolution: '5 MP', mount: 'C', aperture: 'F5.2',  image: 'images/lens-tele/MGTL023H.png' },
        { model: 'FT60-110R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '112 mm',    mag: '6.0',   resolution: '5 MP', mount: 'C', aperture: 'F33.0', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD110.jpg' },
        { model: 'FT60C-110R',          brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '112 mm',    mag: '6.0',   resolution: '5 MP', mount: 'C', aperture: 'F33.0', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD110.jpg' },
        { model: 'FT40-65R',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '4.0',   resolution: '5 MP', mount: 'C', aperture: 'F17.8', image: 'images/lens-tele/FT40-65.png' },
        { model: 'FT20-65R',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '2.0',   resolution: '5 MP', mount: 'C', aperture: 'F13.5', image: 'images/lens-tele/FT40-65.png' },
        { model: 'FT15-65R',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '1.5',   resolution: '5 MP', mount: 'C', aperture: 'F11.9', image: 'images/lens-tele/FT40-65.png' },
        { model: 'FT10-65R',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '1.0',   resolution: '5 MP', mount: 'C', aperture: 'F11.1', image: 'images/lens-tele/FT10-65.png' },
        { model: 'FT08-65R',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '66 mm',     mag: '0.8',   resolution: '5 MP', mount: 'C', aperture: 'F10',   image: 'images/lens-tele/FT10-65.png' },
        { model: 'FT05-65R',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F9.6',  image: 'images/lens-tele/FT05-65.png' },
        { model: 'FT60C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '6.0',   resolution: '5 MP', mount: 'C', aperture: 'F26.8', image: 'images/lens-tele/FT60C-65.png' },
        { model: 'FT40C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '4.0',   resolution: '5 MP', mount: 'C', aperture: 'F17.8', image: 'images/lens-tele/FT60C-65.png' },
        { model: 'FT20C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '2.0',   resolution: '5 MP', mount: 'C', aperture: 'F13.5', image: 'images/lens-tele/FT60C-65.png' },
        { model: 'FT15C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '1.5',   resolution: '5 MP', mount: 'C', aperture: 'F11.9', image: 'images/lens-tele/FT60C-65.png' },
        { model: 'FT10C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '1.0',   resolution: '5 MP', mount: 'C', aperture: 'F11.1', image: 'images/lens-tele/FT10C-65deAAnC94sBrFM.png' },
        { model: 'FT08C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '0.8',   resolution: '5 MP', mount: 'C', aperture: 'F10',   image: 'images/lens-tele/FT10C-65deAAnC94sBrFM.png' },
        { model: 'FT05C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F9.6',  image: 'images/lens-tele/FT08C-65.png' },
        { model: 'FT30-65R',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '2.0',   resolution: '5 MP', mount: 'C', aperture: 'F12.5', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD65.jpg' },
        { model: 'FT30C-65R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '2.0',   resolution: '5 MP', mount: 'C', aperture: 'F12.5', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD65.jpg' },
        { model: 'FT20-110',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '2.0',   resolution: '5 MP', mount: 'C', aperture: 'F13.5', image: 'images/lens-tele/FT20-110.png' },
        { model: 'FT15-110',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '1.5',   resolution: '5 MP', mount: 'C', aperture: 'F11.9', image: 'images/lens-tele/FT15-110.png' },
        { model: 'FT10-110',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '1.0',   resolution: '5 MP', mount: 'C', aperture: 'F11.1', image: 'images/lens-tele/FT15-110.png' },
        { model: 'FT08-110',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '0.8',   resolution: '5 MP', mount: 'C', aperture: 'F11.1', image: 'images/lens-tele/FT15-110.png' },
        { model: 'FT05-110',            brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F9.6',  image: 'images/lens-tele/FT05-110.png' },
        { model: 'FT20C-110',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '2.0',   resolution: '5 MP', mount: 'C', aperture: 'F13.5', image: 'images/lens-tele/FT20C-110.png' },
        { model: 'FT15C-110',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '1.5',   resolution: '5 MP', mount: 'C', aperture: 'F11.9', image: 'images/lens-tele/FT15C-110.png' },
        { model: 'FT10C-110',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '1.0',   resolution: '5 MP', mount: 'C', aperture: 'F11.1', image: 'images/lens-tele/FT15C-110.png' },
        { model: 'FT08C-110',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '0.8',   resolution: '5 MP', mount: 'C', aperture: 'F11.1', image: 'images/lens-tele/FT15C-110.png' },
        { model: 'FT05C-110',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F9.6',  image: 'images/lens-tele/FT05C-110.png' },
        { model: 'FT30-110R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '112 mm',    mag: '3.0',   resolution: '5 MP', mount: 'C', aperture: 'F17.2', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD110.jpg' },
        { model: 'FT30C-110R',          brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '112 mm',    mag: '3.0',   resolution: '5 MP', mount: 'C', aperture: 'F17.2', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD110.jpg' },
        { model: 'FT40-110R',           brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '112 mm',    mag: '4.0',   resolution: '5 MP', mount: 'C', aperture: 'F22.0', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD110.jpg' },
        { model: 'FT40C-110R',          brand: 'Myutron',  sensorSize: '2/3"',    workingDistance: '112 mm',    mag: '4.0',   resolution: '5 MP', mount: 'C', aperture: 'F22.0', image: 'images/lens-tele/telezentrisches-objektiv-myutron-FT-WD110.jpg' },
        // --- OPT (50 models) - MaxxVision telecentric catalog, 5 MP ---
        { model: 'OPT-TS0638-70',       brand: 'OPT',      sensorSize: '1"',      workingDistance: '70 mm',     mag: '0.638', resolution: '5 MP', mount: 'C', aperture: 'F8.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS046-110',       brand: 'OPT',      sensorSize: '1"',      workingDistance: '110 mm',    mag: '0.46',  resolution: '5 MP', mount: 'C', aperture: 'F7.8',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0438-70',       brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '70 mm',     mag: '0.438', resolution: '5 MP', mount: 'C', aperture: 'F6.0',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0346-70',       brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '70 mm',     mag: '0.346', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0346-138',      brand: 'OPT',      sensorSize: '1"',      workingDistance: '128 mm',    mag: '0.346', resolution: '5 MP', mount: 'C', aperture: 'F6.5',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0277-70',       brand: 'OPT',      sensorSize: '1/2.5"',  workingDistance: '70 mm',     mag: '0.277', resolution: '5 MP', mount: 'C', aperture: 'F4.2',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0258-189',      brand: 'OPT',      sensorSize: '1"',      workingDistance: '189 mm',    mag: '0.258', resolution: '5 MP', mount: 'C', aperture: 'F7.8',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0250-110',      brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '110 mm',    mag: '0.250', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0238-138',      brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '128 mm',    mag: '0.238', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0206-228',      brand: 'OPT',      sensorSize: '1"',      workingDistance: '228 mm',    mag: '0.206', resolution: '5 MP', mount: 'C', aperture: 'F8.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0188-138',      brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '128 mm',    mag: '0.188', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0178-189',      brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '189 mm',    mag: '0.178', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0166-258-AL',   brand: 'OPT',      sensorSize: '1"',      workingDistance: '258 mm',    mag: '0.166', resolution: '5 MP', mount: 'C', aperture: 'F6.5',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0142-228',      brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '228 mm',    mag: '0.142', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0140-189',      brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '189 mm',    mag: '0.140', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0138-280',      brand: 'OPT',      sensorSize: '1"',      workingDistance: '280 mm',    mag: '0.138', resolution: '5 MP', mount: 'C', aperture: 'F6.5',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0113-258',      brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '258 mm',    mag: '0.114', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0113-189',      brand: 'OPT',      sensorSize: '1/2.5"',  workingDistance: '189 mm',    mag: '0.113', resolution: '5 MP', mount: 'C', aperture: 'F4.2',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0113-228',      brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '228 mm',    mag: '0.113', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0110-300',      brand: 'OPT',      sensorSize: '1"',      workingDistance: '300 mm',    mag: '0.110', resolution: '5 MP', mount: 'C', aperture: 'F6.5',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0095-280-AL',   brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '280 mm',    mag: '0.095', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0090-228',      brand: 'OPT',      sensorSize: '1/2.5"',  workingDistance: '228 mm',    mag: '0.090', resolution: '5 MP', mount: 'C', aperture: 'F4.2',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0090-258',      brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '258 mm',    mag: '0.090', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0087-330',      brand: 'OPT',      sensorSize: '1"',      workingDistance: '330 mm',    mag: '0.087', resolution: '5 MP', mount: 'C', aperture: 'F6.5',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0075-300',      brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '300 mm',    mag: '0.076', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0075-280',      brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '280 mm',    mag: '0.075', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0072-258',      brand: 'OPT',      sensorSize: '1/2.5"',  workingDistance: '258 mm',    mag: '0.072', resolution: '5 MP', mount: 'C', aperture: 'F4.2',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0069-410',      brand: 'OPT',      sensorSize: '1"',      workingDistance: '410 mm',    mag: '0.069', resolution: '5 MP', mount: 'C', aperture: 'F6.5',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0060-280',      brand: 'OPT',      sensorSize: '1/2.5"',  workingDistance: '280 mm',    mag: '0.060', resolution: '5 MP', mount: 'C', aperture: 'F4.2',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0060-300',      brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '300 mm',    mag: '0.060', resolution: '5 MP', mount: 'C', aperture: 'F4.7',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0060-330',      brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '330 mm',    mag: '0.060', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0048-300',      brand: 'OPT',      sensorSize: '1/2.5"',  workingDistance: '300 mm',    mag: '0.048', resolution: '5 MP', mount: 'C', aperture: 'F4.2',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-TS0048-410',      brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '410 mm',    mag: '0.048', resolution: '5 MP', mount: 'C', aperture: 'F5.4',  image: 'images/lens-tele/OPT-TS0638-70.png' },
        { model: 'OPT-AS05-65A',        brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F5.0',  image: 'images/lens-tele/OPT-AS05-65A.png' },
        { model: 'OPT-AS05-65C',        brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '65 mm',     mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F5.0',  image: 'images/lens-tele/OPT-AS05-65A.png' },
        { model: 'OPT-AS04-96A',        brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '96 mm',     mag: '0.4',   resolution: '5 MP', mount: 'C', aperture: 'F5.0',  image: 'images/lens-tele/OPT-AS05-65A.png' },
        { model: 'OPT-AS03-110A',       brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F3.75', image: 'images/lens-tele/OPT-AS05-65A.png' },
        { model: 'OPT-AS03-110C',       brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F3.75', image: 'images/lens-tele/OPT-AS05-65A.png' },
        { model: 'OPT-AS0166-166A',     brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '166 mm',    mag: '0.166', resolution: '5 MP', mount: 'C', aperture: 'F3.3',  image: 'images/lens-tele/OPT-AS0166-166A.png' },
        { model: 'OPT-KS05-220-110',    brand: 'OPT',      sensorSize: '1"',      workingDistance: '220 mm',    mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F8',    image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS0367-220-110',  brand: 'OPT',      sensorSize: '1"',      workingDistance: '220 mm',    mag: '0.367', resolution: '5 MP', mount: 'C', aperture: 'F8',    image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS0345-220-110',  brand: 'OPT',      sensorSize: '1"',      workingDistance: '220 mm',    mag: '0.345', resolution: '5 MP', mount: 'C', aperture: 'F8',    image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS03-180-118',    brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '180 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F8',    image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS03-180-230',    brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '180 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F10',   image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS03-180C-230',   brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '180 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F10',   image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS03-220-230',    brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '220 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F10',   image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS03-220C-230',   brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '220 mm',    mag: '0.3',   resolution: '5 MP', mount: 'C', aperture: 'F10',   image: 'images/lens-tele/OPT-KS055-220-110.png' },
        { model: 'OPT-KS022-200-118',   brand: 'OPT',      sensorSize: '1/1.8"',  workingDistance: '200 mm',    mag: '0.22',  resolution: '5 MP', mount: 'C', aperture: 'F8',    image: 'images/lens-tele/OPT-KS022-200-118.png' },
        { model: 'OPT-KS022-200-230',   brand: 'OPT',      sensorSize: '2/3"',    workingDistance: '200 mm',    mag: '0.22',  resolution: '5 MP', mount: 'C', aperture: 'F10',   image: 'images/lens-tele/OPT-KS022-200-118.png' },
        { model: 'OPT-KS014-190-125',   brand: 'OPT',      sensorSize: '1/2.5"',  workingDistance: '190 mm',    mag: '0.14',  resolution: '5 MP', mount: 'C', aperture: 'F8',    image: 'images/lens-tele/OPT-KS022-200-118.png' },
        // --- Hikrobot (6 models) - MaxxVision telecentric catalog, 5 MP ---
        { model: 'MVL-MY-4-110-MP',     brand: 'Hikrobot', sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '4.0',   resolution: '5 MP', mount: 'C', aperture: 'F22',   image: 'images/lens-tele/MVL-MY-4-110-MP.png' },
        { model: 'MVL-MY-2-110-MP',     brand: 'Hikrobot', sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '2.0',   resolution: '5 MP', mount: 'C', aperture: 'F13.6', image: 'images/lens-tele/MVL-MY-2-110-MP.png' },
        { model: 'MVL-MY-1-110-MP',     brand: 'Hikrobot', sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '1.0',   resolution: '5 MP', mount: 'C', aperture: 'F11',   image: 'images/lens-tele/MVL-MY-2-110-MP.png' },
        { model: 'MVL-MY-08-130-MP',    brand: 'Hikrobot', sensorSize: '2/3"',    workingDistance: '130 mm',    mag: '0.8',   resolution: '5 MP', mount: 'C', aperture: 'F11.2', image: 'images/lens-tele/MVL-MY-08-130-MP.png' },
        { model: 'MVL-MY-07-145-MP',    brand: 'Hikrobot', sensorSize: '2/3"',    workingDistance: '145 mm',    mag: '0.7',   resolution: '5 MP', mount: 'C', aperture: 'F11.2', image: 'images/lens-tele/MVL-MY-07-145-MP.png' },
        { model: 'MVL-MY-05-110-MP',    brand: 'Hikrobot', sensorSize: '2/3"',    workingDistance: '110 mm',    mag: '0.5',   resolution: '5 MP', mount: 'C', aperture: 'F9.3',  image: 'images/lens-tele/MVL-MY-07-145-MP.png' }
    ];

    try {
        const savedTeleLensData = localStorage.getItem('vision_teleLensData');
        if (savedTeleLensData) {
            const parsed = JSON.parse(savedTeleLensData);
            // Backfill catalog metadata added in later versions (brand / image / aperture)
            // onto rows already cached in localStorage from an earlier release.
            const defaultsByModel = new Map(teleLensData.map(item => [item.model, item]));
            parsed.forEach(item => {
                const def = defaultsByModel.get(item.model);
                if (!def) return;
                ['brand', 'image', 'aperture', 'mount', 'resolution', 'imageCircle', 'spectrum'].forEach(key => {
                    if (item[key] === undefined && def[key] !== undefined) item[key] = def[key];
                });
            });
            // Drop cached telecentric lenses that have no image (e.g. removed imageless defaults)
            const cleanedParsed = parsed.filter(item => item && typeof item.image === 'string' && item.image.trim() !== '');
            const existingModels = new Set(cleanedParsed.map(item => item.model));
            const deletedSet = new Set(deletedModelsMap.tele);
            const newDefaults = teleLensData.filter(item => !existingModels.has(item.model) && !deletedSet.has(item.model));
            teleLensData = [...cleanedParsed, ...newDefaults];
            localStorage.setItem('vision_teleLensData', JSON.stringify(teleLensData));
        }
    } catch (e) { }

    const saveTeleLensData = () => {
        try {
            localStorage.setItem('vision_teleLensData', JSON.stringify(teleLensData));
            return true;
        } catch (e) {
            // Quota is the realistic failure here: uploaded pictures are stored inline.
            showToast(tr('toastStorageFull'), 'error', 6000);
            return false;
        }
    };

    // ---- Lens image lightbox (telecentric catalog thumbnails) ----
    let lensImagePreviewEl = null;

    function closeLensImagePreview() {
        if (lensImagePreviewEl) lensImagePreviewEl.classList.remove('active');
    }

    function openLensImagePreview(lens) {
        if (!lens || !lens.image) return;

        if (!lensImagePreviewEl) {
            lensImagePreviewEl = document.createElement('div');
            lensImagePreviewEl.className = 'lens-preview-overlay';
            lensImagePreviewEl.innerHTML = `
                <div class="lens-preview-box" role="dialog" aria-modal="true">
                    <button type="button" class="lens-preview-close" aria-label="Close">&times;</button>
                    <div class="lens-preview-figure"><img alt=""></div>
                    <div class="lens-preview-meta">
                        <h4 class="lens-preview-title"></h4>
                        <div class="lens-preview-specs"></div>
                    </div>
                </div>
            `;
            document.body.appendChild(lensImagePreviewEl);

            lensImagePreviewEl.addEventListener('click', (e) => {
                if (e.target === lensImagePreviewEl || e.target.closest('.lens-preview-close')) {
                    closeLensImagePreview();
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') closeLensImagePreview();
            });
        }

        const img = lensImagePreviewEl.querySelector('.lens-preview-figure img');
        img.src = lens.image;
        img.alt = lens.model;

        const BRAND_LABELS = { hik: 'Hikrobot', basler: 'Basler', cognex: 'Cognex' };
        const brandLabel = lens.brand ? (BRAND_LABELS[lens.brand] || lens.brand) : '';
        lensImagePreviewEl.querySelector('.lens-preview-title').textContent =
            lens.model + (brandLabel ? ' \u2014 ' + brandLabel : '');

        // The three catalogs are described by different headline specs:
        // a camera by its resolution, an FA lens by focal length, a telecentric
        // lens by magnification. Pick the right set rather than forcing one shape.
        const isCamera = !!lens.dimensions && !lens.focalLength && !lens.mag;
        const isFA = !!lens.focalLength;

        const specs = (isCamera
            ? [
                ['Resolution', lens.resolution],
                ['Sensor', lens.sensorSize],
                ['Sensor model', lens.sensor],
                ['Sensor W \u00d7 H', lens.dimensions ? lens.dimensions + ' mm' : null],
                ['Pixel size', lens.pixelSize],
                ['Frame rate', lens.fpsShutter],
                ['Shutter', lens.shutter],
                ['Colour mode', lens.colorMode],
                ['Spectrum', lens.spectrum],
                ['Interface', lens.interface],
                ['Mount', lens.mount],
                ['Series', lens.series]
            ]
            : [
                isFA ? ['Focal length', lens.focalLength]
                     : ['\u03b2 (Mag.)', getTeleLensMag(lens) + 'x'],
                ['Sensor', lens.sensorSize || lens.imageSize],
                ['WD / MOD', lens.workingDistance],
                ['Resolution', lens.resolution],
                ['Mount', lens.mount],
                ['Aperture', lens.aperture]
            ]
        ).filter(([, v]) => v);

        lensImagePreviewEl.querySelector('.lens-preview-specs').innerHTML = specs
            .map(([k, v]) => `<div class="lens-preview-spec"><span>${k}</span><strong>${v}</strong></div>`)
            .join('');

        lensImagePreviewEl.classList.add('active');
    }

    // Tele Lens Table Elements
    const teleTbody = document.getElementById('tele-tbody');
    const teleShowingCount = document.getElementById('tele-showing-count');
    const teleTotalCount = document.getElementById('tele-total-count');

    // Render Tele Lens Table
    function renderTeleTable(data) {
        if (!teleTbody) return;
        teleTbody.innerHTML = '';
        const pageItems = getLensPageSlice('tele', data);
        const offset = (lensPageState.tele.page - 1) * LENS_ITEMS_PER_PAGE;
        pageItems.forEach((lens, index) => {
            const row = document.createElement('tr');
            const thumb = lens.image
                ? `<img class="lens-thumb-img" src="${lens.image}" alt="${lens.model}" loading="lazy"
                        onerror="this.closest('.lens-thumb').classList.add('is--empty'); this.remove();">`
                : '';
            row.innerHTML = `
                <td class="card-cell-index">${offset + index + 1}</td>
                <td class="card-cell-thumb">
                    <span class="lens-thumb${lens.image ? '' : ' is--empty'}" title="${lens.model}">
                        ${thumb}<i data-lucide="aperture" class="lens-thumb-fallback"></i>
                    </span>
                </td>
                <td class="card-cell-model"><span class="model-name font-mono">${lens.model}</span>${lens.spectrum === 'SWIR'
                    ? '<span class="spectrum-badge" title="Short-wave infrared (~900-1700nm) - c\u1ea7n camera SWIR InGaAs, kh\u00f4ng d\u00f9ng cho camera \u00e1nh s\u00e1ng kh\u1ea3 ki\u1ebfn">SWIR</span>'
                    : ''}</td>
                <td class="card-cell-spec" data-label="Hãng"><span class="brand-badge">${lens.brand || '—'}</span></td>
                <td class="card-cell-badge" data-label="Cảm biến"><span class="sensor-badge">${lens.sensorSize}</span></td>
                <td class="card-cell-spec" data-label="Phóng đại (β)"><span class="mag-badge">${getTeleLensMag(lens)}x</span></td>
                <td class="card-cell-spec" data-label="WD"><span class="dimension-badge">${lens.workingDistance}</span></td>
                <td class="admin-only-col card-cell-actions" style="text-align: center;">
                    <div class="row-action-btns">
                        <button type="button" class="row-action-btn row-btn-edit" title="Edit Tele Lens"><i data-lucide="edit-2"></i></button>
                        <button type="button" class="row-action-btn row-btn-delete" title="Delete Tele Lens"><i data-lucide="trash-2"></i></button>
                    </div>
                </td>
            `;
            row.addEventListener('click', () => {
                const parentTbody = row.parentElement;
                parentTbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected-row'));
                row.classList.add('selected-row');
            });
            const editBtn = row.querySelector('.row-btn-edit');
            const delBtn = row.querySelector('.row-btn-delete');
            if (editBtn) editBtn.addEventListener('click', (e) => { e.stopPropagation(); openProductCrudModal('tele', 'edit', lens.model); });
            if (delBtn) delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteProductByModel('tele', lens.model); });
            if (lens.image) {
                const thumbEl = row.querySelector('.lens-thumb');
                if (thumbEl) thumbEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (thumbEl.classList.contains('is--empty')) return;
                    openLensImagePreview(lens);
                });
            }
            teleTbody.appendChild(row);
        });
        if (teleShowingCount) teleShowingCount.textContent = lensShowingLabel('tele', data.length);
        if (teleTotalCount) teleTotalCount.textContent = data.length;
        renderLensPagination('tele-pagination-container', 'tele', data.length,
            () => renderTeleTable(lensPageState.tele.data));
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    renderTeleTable(teleLensData);


    // Sensor size to dimensions mapping (Width × Height in mm) - Reference: Vision-Doctor Sensor Sizes
    const sensorDimensionsMap = {
        '1"': '12.80 × 9.30',      // Diagonal 16mm
        '2/3"': '8.80 × 6.60',     // Diagonal 11mm
        '1/1.8"': '7.20 × 5.40',   // Diagonal 9mm
        '1/2"': '6.40 × 4.80',     // Diagonal 8mm
        '1/2.5"': '5.80 × 4.30',   // Diagonal 7mm
        '1/2.9"': '5.60 × 4.20',   // ~7mm diagonal
        '1/3"': '4.80 × 3.60',     // Diagonal 6mm
        '1/4"': '3.20 × 2.40',     // Diagonal 4mm
        '1.1"': '14.20 × 10.40',
        '1.2"': '15.80 × 11.30',
        '1/1.2"': '10.67 × 8.00',
        '4/3"': '17.30 × 13.00',
        'APS-H': '28.70 × 19.00',
        '66.4mm': '53.10 × 40.00',
        '1.5"': '18.70 × 14.00',
        '1/2.3"': '6.17 × 4.55',
        '1/2.8"': '4.80 × 3.60',
        '1/3.6"': '4.00 × 3.00'
    };

    // Camera Data from Hikrobotics - CH & CS Area Scan Camera series
    let cameraData = [
        // ===== CH Series (GigE High-End) =====
        { model: 'MV-CH100-60GM/GC', resolution: '4096 × 2460', sensorSize: '1"', dimensions: '14.13 × 8.49', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH120-10GM/GC', resolution: '4096 × 3000', sensorSize: '1.1"', dimensions: '14.13 × 10.35', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH120-20GM/GC', resolution: '4096 × 3072', sensorSize: '1"', dimensions: '13.11 × 9.83', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH120-60GM/GC', resolution: '4096 × 3000', sensorSize: '1.1"', dimensions: '14.13 × 10.35', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH140-60GM/GC', resolution: '4708 × 2824', sensorSize: '1"', dimensions: '14.12 × 8.47', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH160-60GM', resolution: '4000 × 4000', sensorSize: '1.1"', dimensions: '12.80 × 12.80', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH250-90GM/GC/GN', resolution: '5120 × 5120', sensorSize: '1.1"', dimensions: '12.80 × 12.80', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH310-10GM/GC', resolution: '6464 × 4852', sensorSize: 'APS-C', dimensions: '22.30 × 16.70', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie_front.jpg' },

        // Classic CH models
        { model: 'MV-CH089-10GM/GC', resolution: '4096 × 2160', sensorSize: '1"', dimensions: '14.13 × 7.45', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH210-90YM', resolution: '5120 × 4096', sensorSize: '4/3"', dimensions: '18.43 × 14.75', image: 'images/camera/65-MP-CoaXPress-Kamera_MV-CH650-90YMC_front.jpg' },

        // CH120 - 10GigE (IMX253, 1.1" sensor)

        // CH250 - PYTHON25K (23x23mm sensor)
        { model: 'MV-CH250-20CM-M58S-NN', resolution: '5120 × 5120', sensorSize: '23x23mm', dimensions: '23.04 × 23.04', shutter: 'Global', image: 'images/camera/mv-ch250-20cm_front.jpg' },
        { model: 'MV-CH250-25TM-M58S-NF', resolution: '5120 × 5120', sensorSize: '23x23mm', dimensions: '23.04 × 23.04', shutter: 'Global', image: 'images/camera/HikVision_GigE_CH_002_Back2.png' },
        { model: 'MV-CH250-25TM-F-NF', resolution: '5120 × 5120', sensorSize: '23x23mm', dimensions: '23.04 × 23.04', shutter: 'Global', image: 'images/camera/HikVision_GigE_CH_001_Front1.png' },
        { model: 'MV-CH250-25TC-M58S-NF', resolution: '5120 × 5120', sensorSize: '23x23mm', dimensions: '23.04 × 23.04', shutter: 'Global', image: 'images/camera/HikVision_GigE_CH_001_Front1.png' },

        // CH250 - BSI (1.1" sensor)

        // CH250 - GMAX0505 (1.1" sensor)
        { model: 'MV-CH250-90UM V4', resolution: '5120 × 5120', sensorSize: '1.1"', dimensions: '12.80 × 12.80', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-ch-serie_front.jpg' },
        { model: 'MV-CH250-90UC V4', resolution: '5120 × 5120', sensorSize: '1.1"', dimensions: '12.80 × 12.80', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-ch-serie_front.jpg' },
        { model: 'MV-CH250-90VM', resolution: '5120 × 5120', sensorSize: '1.1"', dimensions: '12.80 × 12.80', shutter: 'Global', image: 'images/camera/MV-CH250-90VM_front.jpg' },
        { model: 'MV-CH250-90VC', resolution: '5120 × 5120', sensorSize: '1.1"', dimensions: '12.80 × 12.80', shutter: 'Global', image: 'images/camera/MV-CH250-90VM_front.jpg' },

        // CH500 - GMAX (22.4mm square sensor)

        // CH610 - IMX455 (Full Frame 36×24mm sensor)

        // CH650 - GMAX3265 (30×22mm sensor)

        // CH1010 - IMX461 (Medium Format 44×33mm sensor)

        // CH1510 - IMX411 (Large Format 54×40mm sensor)

        // ===== CS Series (Standard) - 77 models =====
        { model: 'MV-CS004-10GM', resolution: '720 × 540', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS004-10GC', resolution: '720 × 540', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS004-10UM', resolution: '720 × 540', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS004-10UM V5', resolution: '720 × 540', sensorSize: '1/2.9"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS004-10UC', resolution: '720 × 540', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS004-10UC V5', resolution: '720 × 540', sensorSize: '1/2.9"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS004-11GM', resolution: '720 × 540', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS004-11GC', resolution: '720 × 540', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS013-60GN', resolution: '1224 × 1024', sensorSize: '1/2"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS016-10GM', resolution: '1440 × 1080', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS016-10GC', resolution: '1440 × 1080', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS016-10UM', resolution: '1440 × 1080', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS016-10UM V5', resolution: '1440 × 1080', sensorSize: '1/2.9"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS016-10UC', resolution: '1440 × 1080', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS016-10UC V5', resolution: '1440 × 1080', sensorSize: '1/2.9"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS016-11GM', resolution: '1440 × 1080', sensorSize: '1/2.9"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS020-10GM', resolution: '1624 × 1240', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS020-10GC', resolution: '1624 × 1240', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS020-10UM', resolution: '1624 × 1240', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS020-10UC', resolution: '1624 × 1240', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS020-60GM', resolution: '1624 × 1240', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS020-60GC', resolution: '1624 × 1240', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS023-10GM', resolution: '1920 × 1200', sensorSize: '1/1.2"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS023-10GC', resolution: '1920 × 1200', sensorSize: '1/1.2"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS028-10UM', resolution: '1936 × 1464', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS032-10GM', resolution: '2048 × 1536', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS032-10GC', resolution: '2048 × 1536', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS032-60GM', resolution: '2048 × 1536', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS032-60GM V5', resolution: '2048 × 1536', sensorSize: '1/1.8"', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS032-60GC', resolution: '2048 × 1536', sensorSize: '1/1.8"', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS032-60GC V5', resolution: '2048 × 1536', sensorSize: '1/1.8"', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS040-A0UM', resolution: '2048 × 2048', sensorSize: '1"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS040-A0UC', resolution: '2048 × 2048', sensorSize: '1"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-10GM-PRO',     resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '35.6 fps', interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-10GC-PRO',     resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '35.6 fps', interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-10UM', resolution: '2448 × 2048', sensorSize: '2/3"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-10UC', resolution: '2448 × 2048', sensorSize: '2/3"', shutter: 'Global', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-20GM',         resolution: '2592 × 2048',   sensorSize: '2/3"',  dimensions: '8.29 × 6.55',     brand: 'hik', pixelSize: '3.2 µm',  fpsShutter: '22 fps',   interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-20GC',         resolution: '2592 × 2048',   sensorSize: '2/3"',  dimensions: '8.29 × 6.55',     brand: 'hik', pixelSize: '3.2 µm',  fpsShutter: '22 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60GM',         resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '24 fps',   interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60GM V5', resolution: '2448 × 2048', sensorSize: '2/3"', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60GC',         resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '24 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60GC V5', resolution: '2448 × 2048', sensorSize: '2/3"', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60GN',         resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '23 fps',   interface: 'GigE Vision', colorMode: 'NIR',   mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60UM', resolution: '2448 × 2048', sensorSize: '2/3"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60UM V5', resolution: '2448 × 2048', sensorSize: '2/3"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60UC', resolution: '2448 × 2048', sensorSize: '2/3"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-60UC V5', resolution: '2448 × 2048', sensorSize: '2/3"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-90GM',         resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.32 × 6.96',     brand: 'hik', pixelSize: '3.4 µm',  fpsShutter: '46 fps',   interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS050-90GC',         resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.32 × 6.96',     brand: 'hik', pixelSize: '3.4 µm',  fpsShutter: '46 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS060-10GM-PRO', resolution: '3072 × 2048', sensorSize: '1/1.8"', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS060-10GC-PRO', resolution: '3072 × 2048', sensorSize: '1/1.8"', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS060-10UM-PRO', resolution: '3072 × 2048', sensorSize: '1/1.8"', shutter: 'Rolling', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS060-10UC-PRO', resolution: '3072 × 2048', sensorSize: '1/1.8"', shutter: 'Rolling', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10GM',         resolution: '5472 × 3648',   sensorSize: '1"',    dimensions: '13.13 × 8.76',    brand: 'hik', pixelSize: '2.4 µm',  fpsShutter: '5.9 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10GC',         resolution: '5472 × 3648',   sensorSize: '1"',    dimensions: '13.13 × 8.76',    brand: 'hik', pixelSize: '2.4 µm',  fpsShutter: '5.9 fps',  interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10GM V5', resolution: '5472 × 3648', sensorSize: '1"', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10GC V5', resolution: '5472 × 3648', sensorSize: '1"', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10UM', resolution: '5472 × 3648', sensorSize: '1"', shutter: 'Rolling', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10UM V5', resolution: '5472 × 3648', sensorSize: '1"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10UC', resolution: '5472 × 3648', sensorSize: '1"', shutter: 'Rolling', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },
        { model: 'MV-CS200-10UC V5', resolution: '5472 × 3648', sensorSize: '1"', image: 'images/camera/usb3-vision-kamera_hikrobot_mv-cs-serie_front.jpg' },

        // ===== CU Series (GigE Area Scan) =====
        { model: 'MV-CU004-10GM', resolution: '720 × 540', sensorSize: '1/2.9"', dimensions: '4.97 × 3.73', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU004-10GC', resolution: '720 × 540', sensorSize: '1/2.9"', dimensions: '4.97 × 3.73', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU013-80GM', resolution: '1280 × 1024', sensorSize: '1/2.7"', dimensions: '5.12 × 4.10', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU013-80GC', resolution: '1280 × 1024', sensorSize: '1/2.7"', dimensions: '5.12 × 4.10', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU013-A0GM', resolution: '1280 × 1024', sensorSize: '1/2"', dimensions: '6.14 × 4.92', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU013-A0GC', resolution: '1280 × 1024', sensorSize: '1/2"', dimensions: '6.14 × 4.92', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU016-10GM', resolution: '1440 × 1080', sensorSize: '1/2.9"', dimensions: '4.97 × 3.73', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU016-10GC', resolution: '1440 × 1080', sensorSize: '1/2.9"', dimensions: '4.97 × 3.73', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU020-19GM', resolution: '1920 × 1080', sensorSize: '1/2.8"', dimensions: '5.57 × 3.13', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU020-19GC', resolution: '1920 × 1080', sensorSize: '1/2.8"', dimensions: '5.57 × 3.13', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU020-80GM', resolution: '1600 × 1200', sensorSize: '1/2.6"', dimensions: '5.52 × 4.14', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU020-80GC', resolution: '1600 × 1200', sensorSize: '1/2.6"', dimensions: '5.52 × 4.14', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU020-90GM', resolution: '2048 × 1200', sensorSize: '1/1.7"', dimensions: '8.19 × 4.80', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU020-90GC', resolution: '2048 × 1200', sensorSize: '1/1.7"', dimensions: '8.19 × 4.80', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU050-30GM', resolution: '2592 × 1944', sensorSize: '1/2.5"', dimensions: '5.70 × 4.28', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU050-30GC', resolution: '2592 × 1944', sensorSize: '1/2.5"', dimensions: '5.70 × 4.28', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU050-90GM', resolution: '2600 × 2160', sensorSize: '1/2"', dimensions: '6.50 × 5.40', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU050-90GC', resolution: '2600 × 2160', sensorSize: '1/2"', dimensions: '6.50 × 5.40', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU060-10GM', resolution: '3072 × 2048', sensorSize: '1/1.8"', dimensions: '7.37 × 4.92', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU060-10GC', resolution: '3072 × 2048', sensorSize: '1/1.8"', dimensions: '7.37 × 4.92', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU060-60GM', resolution: '3200 × 1944', sensorSize: '1/2.4"', dimensions: '11.04 × 6.71', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU060-60GC', resolution: '3200 × 1944', sensorSize: '1/2.4"', dimensions: '11.04 × 6.71', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU120-10GM', resolution: '4024 × 3036', sensorSize: '1/1.7"', dimensions: '7.44 × 5.62', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },
        { model: 'MV-CU120-10GC', resolution: '4024 × 3036', sensorSize: '1/1.7"', dimensions: '7.44 × 5.62', shutter: 'Rolling', image: 'images/camera/gige-vision-kamera_hikrobot_mv-cu-serie_front.jpg' },

        // ===== Basler cameras =====
        { model: 'a2A2440-98g5cBAS' , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '80.8 fps' , interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX250LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2440-98g5mBAS' , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '80.8 fps' , interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX250LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2448-105g5cBAS', resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '106.9 fps', interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2448-105g5mBAS', resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '106.9 fps', interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2448-120cc'    , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '122.8 fps', interface: 'CoaXPress'    , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A2448-120cm'    , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '122.8 fps', interface: 'CoaXPress'    , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A2448-210cc'    , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '190.0 fps', interface: 'CoaXPress'    , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX537-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A2448-210cm'    , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '190.0 fps', interface: 'CoaXPress'    , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX537-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A2448-232g10c'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '232 fps'  , interface: '10GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX537-AAQJ-C' , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A2448-232g10m'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '232 fps'  , interface: '10GigE Vision', colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX537-AAQJ-C' , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A2448-23gcBAS'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2448-23gcIP67' , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A2448-23gcPRO'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A2448-23gmBAS'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2448-23gmIP67' , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A2448-23gmPRO'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A2448-75ucBAS'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A2448-75ucPRO'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A2448-75umBAS'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A2448-75umPRO'  , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A2448-90mgc'    , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '90 fps'   , interface: 'GMSL2'        , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-color.jpg' },
        { model: 'a2A2448-90mgm'    , resolution: '2448 × 2048', sensorSize: '1/1.8"', dimensions: '6.71 × 5.61'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '90 fps'   , interface: 'GMSL2'        , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX547-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-mono.jpg' },
        { model: 'a2A2464-115g5cBAS', resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '106.9 fps', interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2464-115g5mBAS', resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '106.9 fps', interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2464-23gcBAS'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2464-23gcPRO'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A2464-23gmBAS'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2464-23gmPRO'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '20.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A2464-77ucBAS'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A2464-77ucPRO'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A2464-77umBAS'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A2464-77umPRO'  , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '71.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'OmniVision OG05C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A2560-131cmSWIR', resolution: '2560 × 2048', sensorSize: '1/1.4"', dimensions: '8.83 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '121.1 fps', interface: 'CoaXPress'    , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX992-AABJ-C' , series: 'ace 2 SWIR', spectrum: 'Visible + SWIR', image: 'images/camera/image-ace-2-swir-cxp-mono.jpg' },
        { model: 'a2A2560-20gmSWIR' , resolution: '2560 × 2048', sensorSize: '1/1.4"', dimensions: '8.83 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '19 fps'   , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX992-AABJ-C' , series: 'ace 2 SWIR', spectrum: 'Visible + SWIR', image: 'images/camera/image-ace-2-swir-gige-mono.jpg' },
        { model: 'a2A2560-70umSWIR' , resolution: '2560 × 2048', sensorSize: '1/1.4"', dimensions: '8.83 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '72 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX992-AABJ-C' , series: 'ace 2 SWIR', spectrum: 'Visible + SWIR', image: 'images/camera/image-ace-2-swir-usb-mono.jpg' },
        { model: 'a2A2590-22gcBAS'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '20.4 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2590-22gcPRO'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '20.4 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A2590-22gmBAS'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '20.4 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2590-22gmPRO'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '20.4 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A2590-60ucBAS'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '60.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A2590-60ucPRO'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '60.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A2590-60umBAS'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '60.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A2590-60umPRO'  , resolution: '2612 × 1960', sensorSize: '1/2.8"', dimensions: '5.22 × 3.92'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '60.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A2600-20gcBAS'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '18.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2600-20gcPRO'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '18.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A2600-20gmBAS'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '18.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2600-20gmPRO'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '18.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A2600-64ucBAS'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '65.0 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A2600-64ucPRO'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '65.0 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A2600-64umBAS'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '65.0 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A2600-64umPRO'  , resolution: '2600 × 2160', sensorSize: '1/2"'  , dimensions: '6.50 × 5.40'  , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '65.0 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2505'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A2840-14gcBAS'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '12.7 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2840-14gcIP67' , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '12.7 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A2840-14gcPRO'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '12.7 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A2840-14gmBAS'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '12.7 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2840-14gmIP67' , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '12.7 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A2840-14gmPRO'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '12.7 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A2840-14gmUV'   , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '12.7 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX487-AAMJ-C' , series: 'ace 2 UV', spectrum: 'UV', image: 'images/camera/image-ace-2-uv-gige-5gige.jpg' },
        { model: 'a2A2840-150g10c'  , resolution: '2848 × 2848', sensorSize: '2/3"'  , dimensions: '7.80 × 7.80'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '150 fps'  , interface: '10GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony'               , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A2840-150g10m'  , resolution: '2848 × 2848', sensorSize: '2/3"'  , dimensions: '7.80 × 7.80'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '150 fps'  , interface: '10GigE Vision', colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony'               , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A2840-150g10mUV', resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '150 fps'  , interface: '10GigE Vision', colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX487-AAMJ-C' , series: 'ace 2 UV', spectrum: 'UV', image: 'images/camera/image-ace-2-10gige-mono-uv.webp' },
        { model: 'a2A2840-48ucBAS'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '44.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A2840-48ucPRO'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '44.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A2840-48umBAS'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '44.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A2840-48umPRO'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '44.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A2840-48umUV'   , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '44.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX487-AAMJ-C' , series: 'ace 2 UV', spectrum: 'UV', image: 'images/camera/image-ace-2-uv-usb.jpg' },
        { model: 'a2A2840-57mgc'    , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '57 fps'   , interface: 'GMSL2'        , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-color.jpg' },
        { model: 'a2A2840-57mgm'    , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '57 fps'   , interface: 'GMSL2'        , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-mono.jpg' },
        { model: 'a2A2840-67g5cBAS' , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '66.5 fps' , interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A2840-67g5mBAS' , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '66.5 fps' , interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A2840-67g5mUV'  , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '66.5 fps' , interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX487-AAMJ-C' , series: 'ace 2 UV', spectrum: 'UV', image: 'images/camera/image-ace-2-uv-gige-5gige.jpg' },
        { model: 'a2A2840-86cc'     , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '81.5 fps' , interface: 'CoaXPress'    , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A2840-86cm'     , resolution: '2840 × 2840', sensorSize: '2/3"'  , dimensions: '7.78 × 7.78'  , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '81.5 fps' , interface: 'CoaXPress'    , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX546-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A3536-31ucBAS'  , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '28.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A3536-31ucPRO'  , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '28.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A3536-31umBAS'  , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '28.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A3536-31umPRO'  , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '28.8 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A3536-37mgc'    , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '37 fps'   , interface: 'GMSL2'        , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', image: 'images/camera/image-ace-2-gmsl-color.jpg' },
        { model: 'a2A3536-37mgm'    , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '37 fps'   , interface: 'GMSL2'        , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', image: 'images/camera/image-ace-2-gmsl-mono.jpg' },
        { model: 'a2A3536-42g5cBAS' , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '42.49 fps', interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A3536-42g5mBAS' , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '42.49 fps', interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A3536-9gcBAS'   , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '9.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A3536-9gcPRO'   , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '9.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A3536-9gmBAS'   , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '9.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A3536-9gmPRO'   , resolution: '3536 × 3552', sensorSize: '1/1.6"', dimensions: '7.07 × 7.10'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '9.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX676-AACR1-C', series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A3840-13gcBAS'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '12.4 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A3840-13gcPRO'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '12.4 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A3840-13gmBAS'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '12.4 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A3840-13gmPRO'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '12.4 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A3840-45ucBAS'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '43.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A3840-45ucPRO'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '43.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A3840-45umBAS'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '43.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A3840-45umPRO'  , resolution: '3840 × 2160', sensorSize: '1/1.8"', dimensions: '7.68 × 4.32'  , brand: 'basler', pixelSize: '2 µm'   , fpsShutter: '43.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX334LQR-C'   , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A4096-30ucBAS'  , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '29.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A4096-30ucPRO'  , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '29.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A4096-30umBAS'  , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '29.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A4096-30umPRO'  , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '29.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A4096-38mgc'    , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '38 fps'   , interface: 'GMSL2'        , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-color.jpg' },
        { model: 'a2A4096-38mgm'    , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '38 fps'   , interface: 'GMSL2'        , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-mono.jpg' },
        { model: 'a2A4096-44g5cBAS' , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '43.6 fps' , interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A4096-44g5mBAS' , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '43.6 fps' , interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A4096-67cc'     , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '54.4 fps' , interface: 'CoaXPress'    , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A4096-67cm'     , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '54.4 fps' , interface: 'CoaXPress'    , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A4096-98g10c'   , resolution: '4128 × 3008', sensorSize: '1/1.1"', dimensions: '11.31 × 8.24' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '98 fps'   , interface: '10GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony'               , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A4096-98g10m'   , resolution: '4128 × 3008', sensorSize: '1/1.1"', dimensions: '11.31 × 8.24' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '98 fps'   , interface: '10GigE Vision', colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony'               , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A4096-9gcBAS'   , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '8.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A4096-9gcIP67'  , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '8.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A4096-9gcPRO'   , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '8.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A4096-9gmBAS'   , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '8.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A4096-9gmIP67'  , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '8.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A4096-9gmPRO'   , resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.22 × 8.22' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '8.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX545-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A4200-12gcBAS'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '11.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A4200-12gcPRO'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '11.5 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A4200-12gmBAS'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '11.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A4200-12gmPRO'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '11.5 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A4200-40ucBAS'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '40.2 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A4200-40ucPRO'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '40.2 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A4200-40umBAS'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '40.2 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A4200-40umPRO'  , resolution: '4200 × 2160', sensorSize: '2/3"'  , dimensions: '10.50 × 5.40' , brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '40.2 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2509'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A4504-18ucBAS'  , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '17.7 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A4504-18ucPRO'  , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '17.7 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A4504-18umBAS'  , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '17.7 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A4504-18umPRO'  , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '17.7 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A4504-23mgc'    , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '23 fps'   , interface: 'GMSL2'        , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-color.jpg' },
        { model: 'a2A4504-23mgm'    , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '23 fps'   , interface: 'GMSL2'        , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-mono.jpg' },
        { model: 'a2A4504-27g5cBAS' , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '26.4 fps' , interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A4504-27g5mBAS' , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '26.4 fps' , interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A4504-42cc'     , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '34.1 fps' , interface: 'CoaXPress'    , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A4504-42cm'     , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '34.1 fps' , interface: 'CoaXPress'    , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A4504-59g10c'   , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '59 fps'   , interface: '10GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX531-AAQJ-C' , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A4504-59g10m'   , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '59 fps'   , interface: '10GigE Vision', colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX531-AAQJ-C' , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A4504-5gcBAS'   , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '5.0 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A4504-5gcIP67'  , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '5.0 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A4504-5gcPRO'   , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '5.0 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A4504-5gmBAS'   , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '5.0 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A4504-5gmIP67'  , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '5.0 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A4504-5gmPRO'   , resolution: '4504 × 4504', sensorSize: '1.1"'  , dimensions: '12.34 × 12.34', brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '5.0 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX541-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A4508-20ucBAS'  , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '19.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A4508-20ucPRO'  , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '19.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A4508-20umBAS'  , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '19.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A4508-20umPRO'  , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '19.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A4508-6gcBAS'   , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '5.5 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A4508-6gcPRO'   , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '5.5 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A4508-6gmBAS'   , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '5.5 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A4508-6gmPRO'   , resolution: '4508 × 4096', sensorSize: '1"'    , dimensions: '11.27 × 10.24', brand: 'basler', pixelSize: '2.5 µm' , fpsShutter: '5.5 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'GMAX2518'           , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'a2A5320-23ucBAS'  , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '22.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-color.jpg' },
        { model: 'a2A5320-23ucPRO'  , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '22.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-color.jpg' },
        { model: 'a2A5320-23umBAS'  , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '22.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-usb-mono.jpg' },
        { model: 'a2A5320-23umPRO'  , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '22.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-usb-mono.jpg' },
        { model: 'a2A5320-29mgc'    , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '29 fps'   , interface: 'GMSL2'        , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-color.jpg' },
        { model: 'a2A5320-29mgm'    , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '29 fps'   , interface: 'GMSL2'        , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , image: 'images/camera/image-ace-2-gmsl-mono.jpg' },
        { model: 'a2A5320-34g5cBAS' , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '33.2 fps' , interface: '5GigE Vision' , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A5320-34g5mBAS' , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '33.2 fps' , interface: '5GigE Vision' , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A5320-52cc'     , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '42.8 fps' , interface: 'CoaXPress'    , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A5320-52cm'     , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '42.8 fps' , interface: 'CoaXPress'    , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , image: 'images/camera/image-ace-2-v-cxp.jpg' },
        { model: 'a2A5320-75g10c'   , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '75 fps'   , interface: '10GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX532-AAQJ-C' , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A5320-75g10m'   , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '75 fps'   , interface: '10GigE Vision', colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX532-AAQJ-C' , image: 'images/camera/image-ace-2-10gige-color.png' },
        { model: 'a2A5320-7gcBAS'   , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '6.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-color.jpg' },
        { model: 'a2A5320-7gcIP67'  , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '6.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A5320-7gcPRO'   , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '6.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-color.jpg' },
        { model: 'a2A5320-7gmBAS'   , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '6.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 BASIC', image: 'images/camera/image-ace-2-bas-gige-mono.jpg' },
        { model: 'a2A5320-7gmIP67'  , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '6.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 IP67', image: 'images/camera/image-ace-2-r-gige-ip67-mono.jpg' },
        { model: 'a2A5320-7gmPRO'   , resolution: '5320 × 3032', sensorSize: '1.1"'  , dimensions: '14.58 × 8.31' , brand: 'basler', pixelSize: '2.74 µm', fpsShutter: '6.3 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX542-AAQJ-C' , series: 'ace 2 PRO', image: 'images/camera/image-ace-2-pro-gige-mono.jpg' },
        { model: 'acA2440-20gc'     , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '22.7 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX264LQR-C'   , image: 'images/camera/image-ace-gige-color.jpg' },
        { model: 'acA2440-20gm'     , resolution: '2448 × 2048', sensorSize: '2/3"'  , dimensions: '8.45 × 7.07'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '22.7 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX264LQR-C'   , image: 'images/camera/image-ace-gige-mono.jpg' },
        { model: 'acA2440-35uc'     , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '35 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX264LQR-C'   , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA2440-35ucMED'  , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '35 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX264LQR-C'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-color.png' },
        { model: 'acA2440-35um'     , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '35 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX264LQR-C'   , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA2440-35umMED'  , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '35 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX264LLR-C'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-mono.png' },
        { model: 'acA2440-75uc'     , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '75 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX250LQR-C'   , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA2440-75ucMED'  , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '75 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX250LQR-C'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-color.png' },
        { model: 'acA2440-75um'     , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '75 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX250LQR-C'   , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA2440-75umMED'  , resolution: '2464 × 2056', sensorSize: '2/3"'  , dimensions: '8.50 × 7.09'  , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '75 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX250LLR-C'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-mono.png' },
        { model: 'acA2500-14gc'     , resolution: '2592 × 1942', sensorSize: '1/2.5"', dimensions: '5.70 × 4.27'  , brand: 'basler', pixelSize: '2.2 µm' , fpsShutter: '14.6 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9P031'     , image: 'images/camera/image-ace-gige-color.jpg' },
        { model: 'acA2500-14gm'     , resolution: '2592 × 1942', sensorSize: '1/2.5"', dimensions: '5.70 × 4.27'  , brand: 'basler', pixelSize: '2.2 µm' , fpsShutter: '14.6 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9P031'     , image: 'images/camera/image-ace-gige-mono.jpg' },
        { model: 'acA2500-14uc'     , resolution: '2590 × 1942', sensorSize: '1/2.5"', dimensions: '5.70 × 4.27'  , brand: 'basler', pixelSize: '2.2 µm' , fpsShutter: '14 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9P031'     , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA2500-14um'     , resolution: '2590 × 1942', sensorSize: '1/2.5"', dimensions: '5.70 × 4.27'  , brand: 'basler', pixelSize: '2.2 µm' , fpsShutter: '14 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9P031'     , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA2500-20gc'     , resolution: '2592 × 2048', sensorSize: '1"'    , dimensions: '12.44 × 9.83' , brand: 'basler', pixelSize: '4.8 µm' , fpsShutter: '21 fps'   , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'onsemi'             , image: 'images/camera/image-ace-gige-color.jpg' },
        { model: 'acA2500-20gcMED'  , resolution: '2592 × 2048', sensorSize: '1"'    , dimensions: '12.44 × 9.83' , brand: 'basler', pixelSize: '4.8 µm' , fpsShutter: '21 fps'   , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'onsemi'             , series: 'ace MED', image: 'images/camera/image-ace-gige-med-color.png' },
        { model: 'acA2500-20gm'     , resolution: '2592 × 2048', sensorSize: '1"'    , dimensions: '12.44 × 9.83' , brand: 'basler', pixelSize: '4.8 µm' , fpsShutter: '21 fps'   , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'onsemi'             , image: 'images/camera/image-ace-gige-mono.jpg' },
        { model: 'acA2500-20gmMED'  , resolution: '2592 × 2048', sensorSize: '1"'    , dimensions: '12.44 × 9.83' , brand: 'basler', pixelSize: '4.8 µm' , fpsShutter: '21 fps'   , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'onsemi'             , series: 'ace MED', image: 'images/camera/image-ace-gige-med-mono.png' },
        { model: 'acA2500-60uc'     , resolution: '2592 × 2048', sensorSize: '1"'    , dimensions: '12.44 × 9.83' , brand: 'basler', pixelSize: '4.8 µm' , fpsShutter: '60 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'onsemi'             , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA2500-60um'     , resolution: '2592 × 2048', sensorSize: '1"'    , dimensions: '12.44 × 9.83' , brand: 'basler', pixelSize: '4.8 µm' , fpsShutter: '60 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'onsemi'             , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA3088-16gc'     , resolution: '3088 × 2064', sensorSize: '1/1.8"', dimensions: '7.41 × 4.95'  , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '16.9 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX178LQJ-C'   , image: 'images/camera/image-ace-gige-color.jpg' },
        { model: 'acA3088-16gm'     , resolution: '3088 × 2064', sensorSize: '1/1.8"', dimensions: '7.41 × 4.95'  , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '16.9 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX178LQJ-C'   , image: 'images/camera/image-ace-gige-mono.jpg' },
        { model: 'acA3088-57uc'     , resolution: '3088 × 2064', sensorSize: '1/1.8"', dimensions: '7.41 × 4.95'  , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '59.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX178LQJ-C'   , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA3088-57ucMED'  , resolution: '3088 × 2064', sensorSize: '1/1.8"', dimensions: '7.41 × 4.95'  , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '59.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX178LQJ-C'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-color.png' },
        { model: 'acA3088-57um'     , resolution: '3088 × 2064', sensorSize: '1/1.8"', dimensions: '7.41 × 4.95'  , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '59.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX178LQJ-C'   , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA3088-57umMED'  , resolution: '3088 × 2064', sensorSize: '1/1.8"', dimensions: '7.41 × 4.95'  , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '59.6 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX178LLJ-C'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-mono.png' },
        { model: 'acA3800-10gc'     , resolution: '3840 × 2748', sensorSize: '1/2.3"', dimensions: '6.41 × 4.59'  , brand: 'basler', pixelSize: '1.67 µm', fpsShutter: '10 fps'   , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9J003'     , image: 'images/camera/image-ace-gige-color.jpg' },
        { model: 'acA3800-10gm'     , resolution: '3840 × 2748', sensorSize: '1/2.3"', dimensions: '6.41 × 4.59'  , brand: 'basler', pixelSize: '1.67 µm', fpsShutter: '10 fps'   , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9J003'     , image: 'images/camera/image-ace-gige-mono.jpg' },
        { model: 'acA3800-14uc'     , resolution: '3840 × 2748', sensorSize: '1/2.3"', dimensions: '6.41 × 4.59'  , brand: 'basler', pixelSize: '1.67 µm', fpsShutter: '14 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9J003'     , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA3800-14um'     , resolution: '3840 × 2748', sensorSize: '1/2.3"', dimensions: '6.41 × 4.59'  , brand: 'basler', pixelSize: '1.67 µm', fpsShutter: '14 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'onsemi MT9J003'     , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA4024-29uc'     , resolution: '4024 × 3036', sensorSize: '1/1.7"', dimensions: '7.44 × 5.62'  , brand: 'basler', pixelSize: '1.85 µm', fpsShutter: '31.1 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX226CQJ-C'   , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA4024-29um'     , resolution: '4024 × 3036', sensorSize: '1/1.7"', dimensions: '7.44 × 5.62'  , brand: 'basler', pixelSize: '1.85 µm', fpsShutter: '31.1 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX226CQJ-C'   , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA4024-8gc'      , resolution: '4024 × 3036', sensorSize: '1/1.7"', dimensions: '7.44 × 5.62'  , brand: 'basler', pixelSize: '1.85 µm', fpsShutter: '8.7 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX226CQJ-C'   , image: 'images/camera/image-ace-gige-color.jpg' },
        { model: 'acA4024-8gm'      , resolution: '4024 × 3036', sensorSize: '1/1.7"', dimensions: '7.44 × 5.62'  , brand: 'basler', pixelSize: '1.85 µm', fpsShutter: '8.7 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX226CQJ-C'   , image: 'images/camera/image-ace-gige-mono.jpg' },
        { model: 'acA4096-11gc'     , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '13.1 fps' , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX267LQR'     , image: 'images/camera/image-ace-gige-l-color.jpg' },
        { model: 'acA4096-11gm'     , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '13.1 fps' , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX267LQR'     , image: 'images/camera/image-ace-gige-l-mono.jpg' },
        { model: 'acA4096-30uc'     , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '32.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX267LQR'     , image: 'images/camera/image-ace-usb-l-color.jpg' },
        { model: 'acA4096-30ucMED'  , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '32.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX267LQR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-color.png' },
        { model: 'acA4096-30um'     , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '32.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX267LQR'     , image: 'images/camera/image-ace-usb-l-mono.jpg' },
        { model: 'acA4096-30umMED'  , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '32.3 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX267LLR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-mono.png' },
        { model: 'acA4096-40uc'     , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '42.7 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX255LQR'     , image: 'images/camera/image-ace-usb-l-color.jpg' },
        { model: 'acA4096-40ucMED'  , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '42.7 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX255LQR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-color.png' },
        { model: 'acA4096-40um'     , resolution: '4096 × 2168', sensorSize: '1"'    , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '42.7 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX255LQR'     , image: 'images/camera/image-ace-usb-l-mono.jpg' },
        { model: 'acA4096-40umMED'  , resolution: '4096 × 2168', sensorSize: '1.1"'  , dimensions: '14.13 × 7.48' , brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '9.4 fps'  , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX255LLR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-mono.png' },
        { model: 'acA4112-20uc'     , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '23.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX304LQR'     , image: 'images/camera/image-ace-usb-l-color.jpg' },
        { model: 'acA4112-20ucMED'  , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '23.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX304LQR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-color.png' },
        { model: 'acA4112-20um'     , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '23.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX304LQR'     , image: 'images/camera/image-ace-usb-l-mono.jpg' },
        { model: 'acA4112-20umMED'  , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '23.4 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX304LLR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-mono.png' },
        { model: 'acA4112-30uc'     , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '30.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX253LQR'     , image: 'images/camera/image-ace-usb-l-color.jpg' },
        { model: 'acA4112-30ucMED'  , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '30.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX253LQR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-color.png' },
        { model: 'acA4112-30um'     , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '30.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX253LQR'     , image: 'images/camera/image-ace-usb-l-mono.jpg' },
        { model: 'acA4112-30umMED'  , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '30.9 fps' , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX253LLR'     , series: 'ace MED', image: 'images/camera/image-ace-l-usb-med-mono.png' },
        { model: 'acA4112-8gc'      , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '9.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX304LQR'     , image: 'images/camera/image-ace-gige-l-color.jpg' },
        { model: 'acA4112-8gm'      , resolution: '4112 × 3008', sensorSize: '1.1"'  , dimensions: '14.19 × 10.38', brand: 'basler', pixelSize: '3.45 µm', fpsShutter: '9.4 fps'  , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Global'  , sensor: 'Sony IMX304LQR'     , image: 'images/camera/image-ace-gige-l-mono.jpg' },
        { model: 'acA5472-17uc'     , resolution: '5472 × 3648', sensorSize: '1"'    , dimensions: '13.13 × 8.76' , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '17 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX183CQJ-J'   , image: 'images/camera/image-ace-usb-color.jpg' },
        { model: 'acA5472-17ucMED'  , resolution: '5472 × 3648', sensorSize: '1"'    , dimensions: '13.13 × 8.76' , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '17 fps'   , interface: 'USB3 Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX183CQJ-J'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-color.png' },
        { model: 'acA5472-17um'     , resolution: '5472 × 3648', sensorSize: '1"'    , dimensions: '13.13 × 8.76' , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '17 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX183CQJ-J'   , image: 'images/camera/image-ace-usb-mono.jpg' },
        { model: 'acA5472-17umMED'  , resolution: '5472 × 3648', sensorSize: '1"'    , dimensions: '13.13 × 8.76' , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '17 fps'   , interface: 'USB3 Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX183CLK-J'   , series: 'ace MED', image: 'images/camera/image-ace-usb-med-mono.png' },
        { model: 'acA5472-5gc'      , resolution: '5472 × 3648', sensorSize: '1"'    , dimensions: '13.13 × 8.76' , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '5 fps'    , interface: 'GigE Vision'  , colorMode: 'Color', mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX183CQJ-J'   , image: 'images/camera/image-ace-gige-color.jpg' },
        { model: 'acA5472-5gm'      , resolution: '5472 × 3648', sensorSize: '1"'    , dimensions: '13.13 × 8.76' , brand: 'basler', pixelSize: '2.4 µm' , fpsShutter: '5 fps'    , interface: 'GigE Vision'  , colorMode: 'Mono' , mount: 'C', shutter: 'Rolling' , sensor: 'Sony IMX183CQJ-J'   , image: 'images/camera/image-ace-gige-mono.jpg' },
        { model: 'a2A5328-4gcBAS', resolution: '5328 × 4608', sensorSize: '1.2"', dimensions: '14.57 × 12.60' },
        { model: 'a2A5328-4gmPRO', resolution: '5328 × 4608', sensorSize: '1.2"', dimensions: '14.57 × 12.60' },
        { model: 'a2A5060-4gmBAS', resolution: '5064 × 5064', sensorSize: '1.1"', dimensions: '12.65 × 12.65' },
        { model: 'acA2440-35gm', resolution: '2448 × 2048', sensorSize: '2/3"', dimensions: '8.45 × 7.07' },
        { model: 'acA2040-90um', resolution: '2048 × 2048', sensorSize: '1"', dimensions: '11.26 × 11.26' },
        { model: 'acA1920-50gm', resolution: '1920 × 1200', sensorSize: '1/1.2"', dimensions: '11.25 × 7.03' },
        { model: 'acA1920-40gm', resolution: '1920 × 1200', sensorSize: '1/1.2"', dimensions: '11.25 × 7.03' },
        { model: 'acA1600-20um', resolution: '1600 × 1200', sensorSize: '1/1.8"', dimensions: '7.06 × 5.30' },
        { model: 'acA1300-60gm', resolution: '1280 × 1024', sensorSize: '1/3"', dimensions: '4.80 × 3.84' },
        { model: 'acA640-750um', resolution: '640 × 480', sensorSize: '1/4"', dimensions: '3.65 × 2.74' },
        { model: 'daA2500-14um', resolution: '2592 × 1944', sensorSize: '1/2.5"', dimensions: '5.70 × 4.28' },
        { model: 'puA1280-54um', resolution: '1280 × 960', sensorSize: '1/3"', dimensions: '4.80 × 3.60' },
        { model: 'a4A2440-75ucMED', resolution: '2448 × 2048', sensorSize: '2/3"', dimensions: '8.45 × 7.07' },

        // ===== Cognex cameras =====
        // ===== Cognex DataMan (ID Readers used as cameras) =====
        { model: 'DM50/60/70', resolution: '752 × 480', sensorSize: '1/3"', dimensions: '4.51 × 2.88', brand: 'cognex', image: 'images/camera/cognex-dataman-50-60.png' },
        { model: 'DM72', resolution: '1280 × 960', sensorSize: '1/3"', dimensions: '4.80 × 3.60', brand: 'cognex', image: 'images/camera/cognex-dataman-70.png' },
        { model: 'DM150/260', resolution: '752 × 480', sensorSize: '1/3"', dimensions: '4.51 × 2.88', brand: 'cognex', image: 'images/camera/cognex-dataman-150-260.png' },
        { model: 'DM152/262', resolution: '1280 × 960', sensorSize: '1/3"', dimensions: '4.80 × 3.60', brand: 'cognex', image: 'images/camera/cognex-dataman-150-260.png' },
        { model: 'DM360', resolution: '800 × 600', sensorSize: '1/3"', dimensions: '4.24 × 3.18', brand: 'cognex', image: 'images/camera/cognex-dataman-300-360.png' },
        { model: 'DM362', resolution: '1280 × 1024', sensorSize: '1/1.8"', dimensions: '6.78 × 5.43', brand: 'cognex', image: 'images/camera/cognex-dataman-300-360.png' },
        { model: 'DM363', resolution: '1600 × 1200', sensorSize: '1/1.8"', dimensions: '7.20 × 5.40', brand: 'cognex', image: 'images/camera/cognex-dataman-300-360.png' },
        { model: 'DM374/470', resolution: '2048 × 1536', sensorSize: '1/1.8"', dimensions: '7.07 × 5.30', brand: 'cognex', image: 'images/camera/cognex-dataman-370-470.png' },

        // ===== Cognex In-Sight 2D Vision Systems (Direct from Website) =====
        // In-Sight 9000 Series
        { model: 'IS9912 / 9912C', resolution: '4096 × 3000', sensorSize: '1.1"', dimensions: '14.10 × 10.40', brand: 'cognex', image: 'images/camera/cognex-insight-9000.png' },

        // In-Sight 8000 Series (Ultra-Compact)
        { model: 'IS8100/8101', resolution: '640 × 480', sensorSize: '1/3"', dimensions: '4.80 × 3.60', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8200/8400', resolution: '640 × 480', sensorSize: '1/3"', dimensions: '4.80 × 3.60', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8401', resolution: '1280 × 1024', sensorSize: '1/1.8"', dimensions: '7.20 × 5.40', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8402', resolution: '1600 × 1200', sensorSize: '1/1.8"', dimensions: '7.20 × 5.40', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8405', resolution: '2592 × 1944', sensorSize: '1/1.8"', dimensions: '7.20 × 5.40', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },

        // In-Sight 8500 Series (High-Performance Ultra-Compact)
        { model: 'IS8500P', resolution: '800 × 600', sensorSize: '1/4"', dimensions: '2.76 × 2.07', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8501P', resolution: '1280 × 1024', sensorSize: '1/3"', dimensions: '4.42 × 3.53', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8502P', resolution: '1920 × 1200', sensorSize: '1/1.8"', dimensions: '6.62 × 4.14', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8502CP', resolution: '1920 × 1200', sensorSize: '1/1.8"', dimensions: '6.62 × 4.14', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8505P', resolution: '2448 × 2048', sensorSize: '2/3"', dimensions: '8.44 × 7.07', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },
        { model: 'IS8505CP', resolution: '2448 × 2048', sensorSize: '2/3"', dimensions: '8.44 × 7.07', brand: 'cognex', image: 'images/camera/cognex-insight-8000.png' },

        // In-Sight 7000 Series (Modular/Rugged)
        { model: 'IS7500/7600/7900', resolution: '640 × 480', sensorSize: '1/3"', dimensions: '4.80 × 3.60', brand: 'cognex', image: 'images/camera/cognex-insight-7000.png' },
        { model: 'IS7501/7801/7901', resolution: '1280 × 1024', sensorSize: '1/1.8"', dimensions: '7.20 × 5.40', brand: 'cognex', image: 'images/camera/cognex-insight-7000.png' },
        { model: 'IS7802/7902', resolution: '1600 × 1200', sensorSize: '1/1.8"', dimensions: '7.20 × 5.40', brand: 'cognex', image: 'images/camera/cognex-insight-7000.png' },
        { model: 'IS7905', resolution: '2448 × 2048', sensorSize: '2/3"', dimensions: '8.80 × 6.60', brand: 'cognex', image: 'images/camera/cognex-insight-7000.png' },

        // In-Sight 3800 Series (Next-Gen AI)
        { model: 'IS3801 M/C', resolution: '1440 × 1080', sensorSize: '1/2.3"', dimensions: '6.17 × 4.55', brand: 'cognex', image: 'images/camera/cognex-insight-3800.jpg' },
        { model: 'IS3803 M/C', resolution: '2048 × 1536', sensorSize: '1/1.8"', dimensions: '7.18 × 5.32', brand: 'cognex', image: 'images/camera/cognex-insight-3800.jpg' },
        { model: 'IS3805 M/C', resolution: '2448 × 2048', sensorSize: '2/3"', dimensions: '8.80 × 6.60', brand: 'cognex', image: 'images/camera/cognex-insight-3800.jpg' },
        { model: 'IS3812 M/C', resolution: '4096 × 3000', sensorSize: '1/1.1"', dimensions: '11.20 × 8.20', brand: 'cognex', image: 'images/camera/cognex-insight-3800.jpg' },
        { model: 'IS3816 M/C', resolution: '5320 × 3032', sensorSize: '1.1"', dimensions: '14.60 × 8.30', brand: 'cognex', image: 'images/camera/cognex-insight-3800.jpg' },

        // In-Sight 2800 Series
        { model: 'IS2800', resolution: '720 × 540', sensorSize: '1/2.8"', dimensions: '5.10 × 3.80', brand: 'cognex', image: 'images/camera/cognex-insight-2800.jpg' },
        { model: 'IS2801', resolution: '1440 × 1080', sensorSize: '1/2.8"', dimensions: '5.10 × 3.80', brand: 'cognex', image: 'images/camera/cognex-insight-2800.jpg' },
        { model: 'IS2802', resolution: '1920 × 1080', sensorSize: '1/2.8"', dimensions: '5.40 × 3.00', brand: 'cognex', image: 'images/camera/cognex-insight-2800.jpg' },

        // In-Sight 5000/2000 Series (Classic & Vision Sensors)
        { model: 'IS5100/5400/5600', resolution: '640 × 480', sensorSize: '1/3"', dimensions: '4.80 × 3.60', brand: 'cognex', image: 'images/camera/cognex-insight-5000.png' },
        { model: 'IS5403/5603', resolution: '1600 × 1200', sensorSize: '1/1.8"', dimensions: '7.20 × 5.40', brand: 'cognex', image: 'images/camera/cognex-insight-5000.png' },
        { model: 'IS5605/5705', resolution: '2448 × 2048', sensorSize: '2/3"', dimensions: '8.80 × 6.60', brand: 'cognex', image: 'images/camera/cognex-insight-5000.png' },
        { model: 'IS2000-110/120/130', resolution: '640 × 480', sensorSize: '1/3"', dimensions: '4.80 × 3.60', brand: 'cognex', image: 'images/camera/cognex-insight-2000.png' },
        { model: 'IS1050M', resolution: '640 × 480', sensorSize: '1/3"', dimensions: '4.74 × 3.55', brand: 'cognex', image: 'images/camera/cognex-insight-micro.png' },

        // =========================================================================
        // Hikrobot GigE Vision cameras - MaxxVision
        // Source: maxxvision.com/produkte/kameras/gige-vision-kameras
        // dimensions = resolution x pixel size, the same convention the rows above use.
        // =========================================================================
        { model: 'MV-CT1MG0050/G/NN/NN',  resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '59 fps',   interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/ct-serie-gige-pro-front.jpg' },
        { model: 'MV-CT1CG0050/G/NN/NN',  resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '59 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/ct-serie-gige-pro-front.jpg' },
        { model: 'MV-CT2CG0050/G/NN/NN',  resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '59 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/ct-max.jpg' },
        { model: 'MV-CT2MG0050/G/NN/NN',  resolution: '2448 × 2048',   sensorSize: '2/3"',  dimensions: '8.45 × 7.07',     brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '59 fps',   interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/ct-max.jpg' },
        { model: 'MV-CT1MG0200/R/NN/NN',  resolution: '5472 × 3648',   sensorSize: '1"',    dimensions: '13.13 × 8.76',    brand: 'hik', pixelSize: '2.4 µm',  fpsShutter: '22 fps',   interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Rolling', image: 'images/camera/ct-serie-gige-pro-front.jpg' },
        { model: 'MV-CT1CG0200/R/NN/NN',  resolution: '5472 × 3648',   sensorSize: '1"',    dimensions: '13.13 × 8.76',    brand: 'hik', pixelSize: '2.4 µm',  fpsShutter: '22 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Rolling', image: 'images/camera/ct-serie-gige-pro-front.jpg' },
        { model: 'MV-CT2CG0200/R/NN/NN',  resolution: '5472 × 3648',   sensorSize: '1"',    dimensions: '13.13 × 8.76',    brand: 'hik', pixelSize: '2.4 µm',  fpsShutter: '22 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Rolling', image: 'images/camera/ct-max.jpg' },
        { model: 'MV-CH250-90GN',         resolution: '5120 × 5120',   sensorSize: '1.1"',  dimensions: '12.80 × 12.80',   brand: 'hik', pixelSize: '2.5 µm',  fpsShutter: '4.5 fps',  interface: 'GigE Vision', colorMode: 'NIR',   mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH120-10GC',         resolution: '4096 × 3000',   sensorSize: '1.1"',  dimensions: '14.13 × 10.35',   brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '9.4 fps',  interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH120-10GM',         resolution: '4096 × 3000',   sensorSize: '1.1"',  dimensions: '14.13 × 10.35',   brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '9.4 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH120-60GM',         resolution: '4096 × 3000',   sensorSize: '1.1"',  dimensions: '14.13 × 10.35',   brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '10 fps',   interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH120-60GC',         resolution: '4096 × 3000',   sensorSize: '1.1"',  dimensions: '14.13 × 10.35',   brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '10 fps',   interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH250-90GM',         resolution: '5120 × 5120',   sensorSize: '1.1"',  dimensions: '12.80 × 12.80',   brand: 'hik', pixelSize: '2.5 µm',  fpsShutter: '4.5 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH120-20GM',         resolution: '4096 × 3072',   sensorSize: '1"',    dimensions: '13.11 × 9.83',    brand: 'hik', pixelSize: '3.2 µm',  fpsShutter: '9.6 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH120-11GM',         resolution: '4096 × 3000',   sensorSize: '1.1"',  dimensions: '14.13 × 10.35',   brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '9.4 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH120-10GM-V4',      resolution: '4096 × 3000',   sensorSize: '1.1"',  dimensions: '14.13 × 10.35',   brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '9.4 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH120-10GC-V4',      resolution: '4096 × 3000',   sensorSize: '1.1"',  dimensions: '14.13 × 10.35',   brand: 'hik', pixelSize: '3.45 µm', fpsShutter: '9.4 fps',  interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH120-20GM-V4',      resolution: '4096 × 3072',   sensorSize: '1"',    dimensions: '13.11 × 9.83',    brand: 'hik', pixelSize: '3.2 µm',  fpsShutter: '9.6 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH120-20GC-V4',      resolution: '4096 × 3072',   sensorSize: '1"',    dimensions: '13.11 × 9.83',    brand: 'hik', pixelSize: '3.2 µm',  fpsShutter: '9.6 fps',  interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-v4_front.jpg' },
        { model: 'MV-CH250-90GM-V4',      resolution: '5120 × 5120',   sensorSize: '1.1"',  dimensions: '12.80 × 12.80',   brand: 'hik', pixelSize: '2.5 µm',  fpsShutter: '4.5 fps',  interface: 'GigE Vision', colorMode: 'Mono',  mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
        { model: 'MV-CH250-90GC-V4',      resolution: '5120 × 5120',   sensorSize: '1.1"',  dimensions: '12.80 × 12.80',   brand: 'hik', pixelSize: '2.5 µm',  fpsShutter: '4.5 fps',  interface: 'GigE Vision', colorMode: 'Color', mount: 'C', shutter: 'Global', image: 'images/camera/gige-vision-kamera_hikrobot_mv-ch-serie-eol_front1QCHxBl4I1WaM.jpg' },
    ];

    // Hikrobot models retired in 2026.12 (no product image available from the supplier catalog)
    const CAMERA_CATALOG_VERSION = '2026.12-basler-ace-docs';
    const RETIRED_CAMERA_MODELS = new Set([
        'MV-CH050-10UM/UC', 'MV-CH1010-10CM-M72-NF', 'MV-CH1010-10CM-M72-TF',
        'MV-CH120-15TC-M58S-NF', 'MV-CH120-15TM-M58S-NF', 'MV-CH1510-10FM-M72-TF',
        'MV-CH1520-90GM', 'MV-CH250-20XM', 'MV-CH250-21GM/GC',
        'MV-CH250-60UC', 'MV-CH250-60UM', 'MV-CH250-90TC-M58S-NF',
        'MV-CH250-90TM-M58S-NF', 'MV-CH250-92TC-C-NF V2', 'MV-CH250-92TM-C-NF V2',
        'MV-CH500-90TC-M58S-NF V2', 'MV-CH500-90TM-F-NF V2', 'MV-CH500-90TM-M58S-NF V2',
        'MV-CH610-10TC-F-TF', 'MV-CH610-10TM-F-TF', 'MV-CH650-90TC-F-NF',
        'MV-CH650-90TC-F-NF V2', 'MV-CH650-90TC-M58S-NF', 'MV-CH650-90TC-M58S-NF V2',
        'MV-CH650-90TM-F-NF', 'MV-CH650-90TM-F-NF V2', 'MV-CH650-90TM-M58S-NF',
        'MV-CH650-90TM-M58S-NF V2', 'MV-CS050-10GC', 'MV-CS050-10GM',
        'MV-CS060-10GC', 'MV-CS060-10GC V5', 'MV-CS060-10GM',
        'MV-CS060-10GM V5', 'MV-CS060-10UC', 'MV-CS060-10UM',
        'MV-CS120-10GC V5', 'MV-CS120-10GM V5', 'MV-CS120-10UC',
        'MV-CS120-10UM', 'MV-CS200-10GM-ADV', 'MV-CS200-RC',
        'MV-CU020-19GC (850nm)', 'MV-CU200-20GC', 'MV-CU200-20GM',
    ]);

    try {
        const savedCameraData = localStorage.getItem('vision_cameraData');
        if (savedCameraData) {
            let parsed = JSON.parse(savedCameraData);

            // One-off cleanup: drop retired Hikrobot models, keep user-added cameras
            if (localStorage.getItem('vision_cameraCatalogVersion') !== CAMERA_CATALOG_VERSION) {
                // Basler rows are re-seeded from the Basler product documentation;
                // Hikrobot/Cognex rows (and anything the user added) are left alone.
                const baslerDefaults = new Set(cameraData.filter(c => c.brand === 'basler').map(c => c.model));
                parsed = parsed.filter(item => !RETIRED_CAMERA_MODELS.has(item.model)
                    && !baslerDefaults.has(item.model));
                deletedModelsMap.camera = (deletedModelsMap.camera || [])
                    .filter(model => !RETIRED_CAMERA_MODELS.has(model));
                saveDeletedModels();
                localStorage.setItem('vision_cameraCatalogVersion', CAMERA_CATALOG_VERSION);
            }

            const existingModels = new Set(parsed.map(item => item.model));
            const deletedSet = new Set(deletedModelsMap.camera);
            const newDefaults = cameraData.filter(item => !existingModels.has(item.model) && !deletedSet.has(item.model));

            // Backfill specs added in later releases onto rows already cached here
            const defaultsByModel = new Map(cameraData.map(item => [item.model, item]));
            parsed.forEach(item => {
                const def = defaultsByModel.get(item.model);
                if (!def) return;
                ['brand', 'dimensions', 'pixelSize', 'fpsShutter', 'interface', 'colorMode', 'mount', 'shutter', 'image', 'sensor', 'series', 'spectrum']
                    .forEach(key => {
                        if (item[key] === undefined && def[key] !== undefined) item[key] = def[key];
                    });
            });

            cameraData = [...parsed, ...newDefaults];
            localStorage.setItem('vision_cameraData', JSON.stringify(cameraData));
        } else {
            localStorage.setItem('vision_cameraCatalogVersion', CAMERA_CATALOG_VERSION);
        }
    } catch (e) { }

    const saveCameraData = () => {
        try {
            localStorage.setItem('vision_cameraData', JSON.stringify(cameraData));
            return true;
        } catch (e) {
            // Quota is the realistic failure here: uploaded pictures are stored inline.
            showToast(tr('toastStorageFull'), 'error', 6000);
            return false;
        }
    };

    const tbody = document.getElementById('camera-tbody');
    const searchInput = document.getElementById('search-input');
    const showingCount = document.getElementById('showing-count');
    const totalCount = document.getElementById('total-count');
    const paginationContainer = document.getElementById('pagination-container');
    const cameraSelectAll = document.getElementById('camera-select-all');
    let currentPage = 1;
    const itemsPerPage = 50;
    let currentFilteredData = []; // To store the currently filtered data for pagination
    let currentLang = localStorage.getItem('vision_app_lang') || 'vi';
    const translations = {
        en: {
            accountLabelFmt: 'Account: {0} ({1})',
            addCameraBtn: 'Add Camera',
            addLensBtn: 'Add Lens',
            alertPickCamLens: 'Pick both a camera and a telecentric lens (or type a magnification \u03b2) before calculating.',
            alertPickCamerasDelete: 'Tick the cameras you want to delete.',
            alertPickOneCamera: 'Tick exactly one camera to edit.',
            authConfirmPassword: 'Confirm password',
            authDemoAccounts: 'Test accounts:',
            authEmailOrUser: 'Email or username',
            authFullName: 'Full name',
            authHeadingRegister: 'Create a Free account',
            authPassword: 'Password',
            authSubmit: 'Sign in',
            authSubmitRegister: 'Create Free account',
            authSubtitle: 'VISION SYSTEM \u00b7 Per-account permissions',
            authTabLogin: 'Sign in',
            authTabRegister: 'Register (Free)',
            authTitle: 'Sign in',
            btnApproveQuick: 'Approve',
            btnLock: 'Lock',
            btnUnlock: 'Unlock',
            calcAdapterRing: 'Adapter Ring',
            calcCameraModel: 'Camera Model',
            calcCameraSpecs: 'Camera Specifications',
            calcDof: 'Depth of Field (DOF)',
            calcFocalLength: 'Focal Length',
            calcFovCalc: 'FOV Calculation',
            calcFovHeight: 'FOV Height (mm)',
            calcFovWidth: 'FOV Width (mm)',
            calcLensModel: 'Lens Model',
            calcLensSpecs: 'Lens Specifications',
            calcMaxImageCircle: 'Max Image Circle',
            calcPixelSizeLbl: 'Pixel Size:',
            calcPixelSizeMm: 'Pixel Size (mm/px)',
            calcResolutionLbl: 'Resolution:',
            calcRingLength: 'Length (mm)',
            calcSensorDims: 'Sensor Dimensions (W \u00d7 H)',
            calcSubtitle: 'Calculate field of view (FOV), working distance (WD) and accuracy from the camera and lens specifications',
            calcTitle: 'Vision Calculator',
            calcView3D: 'View & Export 3D Concept Simulation',
            calcVisionAccuracy: 'Vision Accuracy (mm) = 3 \u00d7 Pixel Size',
            calcWorkingDistance: 'Working Distance (mm)',
            camCatalogSubtitle: 'Comprehensive catalog of industrial vision cameras',
            camCatalogTitle: 'Camera Catalog',
            camerasUnit: 'cameras',
            cmdGroupCams: 'Cameras (click to calculate or view)',
            cmdGroupLenses: 'Lenses',
            cmdGroupNav: 'Navigation',
            cmdHintNav: '\u2191\u2193 Navigate \u00b7 Enter Open',
            cmdLoadedFmt: 'Loaded {0} into the Vision Calculator',
            cmdMetaCatalog: 'Catalog',
            cmdMetaExt: 'Extension Tube',
            cmdMetaLab: 'Vision Lab',
            cmdMetaOptics: 'Optics',
            cmdNoResults: 'Nothing matched',
            cmdUsersPage: 'User Management & Log',
            colActions: 'Actions',
            colBrand: 'Brand',
            colCamModel: 'Camera Model',
            colDimensions: 'W \u00d7 H (mm)',
            colFocalLength: 'Focal Length',
            colFpsShutter: 'FPS / Shutter',
            colImage: 'Image',
            colIndex: '#',
            colInterface: 'Interface',
            colMagnification: 'Magnification (\u03b2)',
            colMaxSensor: 'Max Sensor Format',
            colMount: 'Mount',
            colPixelSize: 'Pixel (\u00b5m)',
            colProductModel: 'Lens Model',
            colResolution: 'Resolution',
            colResolutionClass: 'Resolution',
            colSensorSize: 'Sensor Size',
            colShutter: 'Shutter',
            colWorkingDistance: 'Working Distance (WD)',
            commonClose: 'Close',
            confirmClearLog: 'Clear the whole access log?',
            confirmDeleteCamerasFmt: 'Delete the {0} selected cameras?',
            confirmDeleteUserFmt: 'Delete the account "{0}" ({1})?',
            convBlue: 'Blue Channel',
            convConverted: 'CONVERTED (MONO)',
            convDownload: 'Download Image',
            convGreen: 'Green Channel',
            convHsiH: 'HSI Hue',
            convHsiI: 'HSI Intensity',
            convHsiS: 'HSI Saturation',
            convInputImage: 'Input Image',
            convIntensity: 'Intensity',
            convMode: 'Conversion Mode',
            convNoImage: 'No Image',
            convOriginal: 'ORIGINAL',
            convRed: 'Red Channel',
            convSelectImage: 'Select Color Image',
            convWaiting: 'Waiting for conversion...',
            crudBrand: 'Brand / Category',
            crudCamModel: 'Camera Model *',
            crudCancel: 'Cancel',
            crudDims: 'Dimensions W \u00d7 H (mm)',
            crudFaLensModel: 'FA Lens Model *',
            crudFocalLength: 'Focal Length *',
            crudFpsShutter: 'FPS / Shutter',
            crudInterface: 'Interface',
            crudMagnification: 'Magnification (\u03b2)',
            crudMaxSensor: 'Max Sensor Format / Image Circle *',
            crudMount: 'Mount',
            crudOpt: '(opt)',
            crudOptional: '(optional)',
            crudPixelSize: 'Pixel Size (\u00b5m)',
            crudProductImage: 'Product Image',
            crudRemoveImage: 'Remove image',
            crudResolution: 'Resolution (W \u00d7 H) *',
            crudSave: 'Save',
            crudSensorSize: 'Sensor Size *',
            crudTeleLensModel: 'Telecentric Lens Model *',
            crudTeleWd: 'Working Distance (WD) *',
            crudUploadImage: 'Upload image',
            dataManagement: 'Data Management',
            deleteSelectedBtn: 'Delete selected',
            demoUserName: 'Demo Engineer',
            dofAnd: ' and ',
            dofMissingAperture: 'the lens aperture',
            dofMissingFmt: 'missing {0}',
            dofMissingPixel: 'the camera pixel size',
            editSelectedBtn: 'Edit',
            errAccountExists: 'That email or username already exists.',
            errAccountLocked: 'This account has been locked by an Admin. Please contact the administrator.',
            errCurrentPassWrong: 'The current password is wrong.',
            errFillNameUserEmail: 'Please fill in the full name, username and email.',
            errFillUserPass: 'Please fill in both the account and the password.',
            errImageFailed: 'Could not process the image.',
            errNewPassMin6: 'The new password must be at least 6 characters.',
            errNewPassMismatch: 'The new password confirmation does not match.',
            errNoDeletePerm: 'You do not have Delete permission. Please contact an Admin.',
            errNoWritePerm: 'You do not have Add / Edit permission. Please contact an Admin.',
            errNotImage: 'That file is not a valid image.',
            errPassMin6: 'The password must be at least 6 characters.',
            errPassMismatch: 'The confirmation password does not match.',
            errPickImageFile: 'Please pick an image file (PNG, JPG, WebP, GIF).',
            errReadFile: 'Could not read the file.',
            errUserEmailTaken: 'That username or email is already used by another account.',
            errWrongCredentials: 'Wrong account or password.',
            exportData: 'Export Data',
            extBrand: 'Lens Brand / Manufacturer',
            extChartComputar: 'Computar Lens Chart',
            extChartHik5: 'HIK Lens Chart (5MP)',
            extChartHik6: 'HIK Lens Chart (6MP)',
            extChartPreview: 'Interactive Chart Preview',
            extChartTip: 'Tip: Click directly on any cell inside the chart below to auto-select and calculate!',
            extEditValue: 'Edit Value (Admin)',
            extHelpCombo: 'Combinations like 1;2 or 5;6;7 specify multiple rings combined.',
            extHelpComboLbl: 'Combined rings (HIK):',
            extHelpExc: '"not have ext" indicates no extension tube options exist, and "EXT problem" indicates compatibility issues.',
            extHelpExcLbl: 'Exceptions:',
            extHelpGrey: 'Indicates unsupported working distance (WD) for that specific lens.',
            extHelpGreyLbl: 'Grey Cells:',
            extHelpSizes: 'Numbers like 0.5, 5, 10, 15 represent tube thickness in mm.',
            extHelpSizesLbl: 'Extension tube sizes:',
            extHelpTitle: 'Understanding Charts',
            extParams: 'Parameters',
            extResult: 'Calculation Result',
            extSelectPrompt: 'Select parameters to calculate',
            extSelectorTitle: 'EXT Calculate Selector',
            extSubtitle: 'Calculate extension tube thickness based on WD and Lens brand/series',
            extTitle: 'EXT Calculate',
            extTubeSize: 'Extension Tube Size',
            extView3D: 'View & Export 3D Extension Simulation',
            extWd: 'Working Distance (WD - mm)',
            calcTabFa: 'FA Lens',
            calcTabTele: 'Telecentric Lens',
            faLensesTab: 'FA Lenses',
            filterAllSensors: 'All sensors',
            fovAtPart: 'FOV at the part surface',
            fovAtPartFmt: 'FOV at the top face of the part ({0}% smaller than the design FOV at table level)',
            hintFullList: 'Showing the full list (the camera sensor is larger than the lens standard)',
            imgProcessing: 'Processing the image\u2026',
            imgTooBigFmt: 'Even after compression the image is {0} KB, over the {1} KB limit. Use a simpler image, or save it under images/ and type the path below.',
            imgUploadedFmt: 'Image uploaded \u2014 {0}\u00d7{1}, {2} KB.',
            imgUsingUploaded: 'Using the uploaded image.',
            importData: 'Import Data',
            labAdjustments: 'Adjustments',
            labAppTip: 'Application Tip:',
            labClearTexture: 'Clear uploaded texture',
            labIntensity: 'Intensity',
            labLightSource: 'Light Source',
            labMonoMode: 'Mono / IR Mode \u2014 monochrome sensor',
            labSampleGlossy: 'Glossy Curved',
            labSampleMech: 'Mechanical Part',
            labSampleMetal: 'Metal Surface',
            labSampleObject: 'Sample Object',
            labSamplePcb: 'PCB Board',
            labSubtitle: 'Lighting simulation and image processing tools',
            labTabConverter: 'Image Converter',
            labTabLighting: 'Lighting Simulation',
            labTipPlaceholder: 'Pick a light source to see where it fits.',
            labTitle: 'Vision Lab',
            labToastTexture: 'Texture applied to the flat surface.',
            labUploadTexture: 'Upload 2D Texture',
            labViewCamera: 'Camera View (2D Top-Down)',
            labViewHintCamera: 'Exactly what the vision camera records, looking straight down.',
            labViewHintSetup: 'Drag to orbit, scroll to zoom \u2014 inspect where each light sits and how it aims.',
            labViewSetup: '3D Setup View (Orbit)',
            labWavelength: 'Light Color / Wavelength',
            labWebglFallback: 'This browser could not start WebGL, so the 3D simulation cannot run.',
            labWlBlue: 'Blue 470nm',
            labWlGreen: 'Green 525nm',
            labWlRed: 'Red 630nm',
            labWlWhite: 'White',
            lensCatalogSubtitle: 'Fixed Aperture (FA) and Telecentric Industrial Lens catalog',
            lensCatalogTitle: 'Lens Catalog',
            lensesUnit: 'lenses',
            lockedDesc: 'This section needs Admin approval. Please contact an Admin to be granted access.',
            lockedLoginBtn: 'Sign in / Register',
            lockedPending: 'Your access request has been sent and is waiting for Admin approval.',
            lockedRequestBtn: 'Request access',
            lockedRequestSent: 'Access request sent. An Admin will see it on the User Management page.',
            lockedTitle: 'This section is locked',
            lockedTitleFmt: 'The "{0}" section is locked',
            logClear: 'Clear log',
            logColAccount: 'Account',
            logColAction: 'Action',
            logColDetail: 'Activity detail',
            logColModule: 'Section',
            logColTime: 'Time',
            logDeniedAccess: 'Tried to open a section without permission',
            logEmpty: 'No access history yet',
            logEmptyFiltered: 'No access log entries match.',
            logExportCsv: 'Export CSV',
            logFaFovToWdFmt: 'FA FOV \u2192 WD calculation ({0} / {1})',
            logFaWdToFovFmt: 'FA WD \u2192 FOV calculation ({0} / {1})',
            logFilterCalc: 'Calculation',
            logFilterLocked: 'Locked / Request',
            logFilterLogin: 'Sign in',
            logFilterView: 'Section viewed',
            logGuest: 'Guest (not signed in)',
            logOpen3dExtFmt: 'Opened the EXT 3D simulation ({0})',
            logOpen3dFaFmt: 'Opened the FA 3D simulation ({0})',
            logOpen3dTele: 'Opened the telecentric 3D simulation',
            logOpenedFmt: 'Opened the {0} section',
            logPickCameraFmt: 'Picked camera {0} from the catalog for calculation',
            logRecFa: 'Ran the FA hardware recommendation',
            logRecTele: 'Ran the telecentric hardware recommendation',
            logRegistered: 'Registered a new Free account and signed in',
            logRequestAccess: 'Sent an access request',
            logSignedIn: 'Signed in',
            logSignedOut: 'Signed out',
            logTeleFovFmt: 'Telecentric FOV calculation ({0} / {1})',
            logTypeCalc: 'Calculation',
            logTypeDenied: 'Denied',
            logTypeLogin: 'Sign in',
            logTypeLogout: 'Sign out',
            logTypeRegister: 'Register',
            logTypeView: 'View',
            loggedInAdmin: 'Logged In (Admin) - Click to Log Out',
            loginRequired: 'Login required to enable this section',
            logoutConfirm: 'Are you sure you want to log out?',
            modAnalytics: 'Vision Calculator',
            modCameras: 'Cameras',
            modExtCalc: 'EXT Rings',
            modLenses: 'Lenses',
            modSystem: 'System',
            modUsers: 'User Management',
            modVisionLab: 'Vision Lab',
            navCalc: 'Vision Calc',
            navCameras: 'Cameras',
            navExtCalc: 'EXT Rings',
            navLenses: 'Lenses',
            navUsers: 'User Management',
            navVisionLab: 'Vision Lab',
            noResults: 'No results',
            notLoggedIn: 'Not Logged In - Click to Log In',
            noteBelowModFmt: 'WD {0} mm is below the lens minimum object distance ({1} mm) \u2014 you need an extension ring or another lens.',
            noteNearFieldFmt: 'WD is only {0}\u00d7 the focal length. The approximation FOV = sensor \u00d7 WD / f is off by about {1}% at this distance \u2014 the thin-lens value is FOV \u2248 {2} mm.',
            noteWdBelowFocalFmt: 'WD ({0} mm) is not greater than the focal length ({1} mm) \u2014 this setup cannot focus.',
            okPassChanged: 'Password changed.',
            phAdminOrEmail: 'Enter email or username',
            phAutoCalculated: 'Auto calculated',
            phAutoFromCamera: 'Auto-filled from camera',
            phAutoFromLens: 'Auto-filled from lens',
            phCmdPalette: 'Type a camera, lens or page name to jump straight there...',
            phCurrentPassword: 'Enter the current password',
            phEg10: 'e.g. 1.0',
            phEg110mm: 'e.g. 110 mm',
            phEg16mm: 'e.g. 16 mm',
            phEg345: 'e.g. 3.45',
            phEgDims: 'e.g. 8.80 \u00d7 6.60 (auto if blank)',
            phEgFps: 'e.g. 24 fps \u00b7 Global',
            phEgResolution: 'e.g. 2448 \u00d7 2048',
            phEmailEg: 'e.g. engineer@company.com',
            phEnterDesiredAcc: 'Enter desired accuracy',
            phEnterDesiredFov: 'Enter desired FOV',
            phEnterOrResult: 'Enter or Result',
            phEnterPassword: 'Enter your password',
            phFullName: 'Enter the full name',
            phImagePath: 'images/camera/file-name.jpg or https://...',
            phLogFilter: 'Filter by name, email or detail...',
            phMin6: 'At least 6 characters',
            phNameEngineer: 'Enter the engineer\'s full name',
            phNewPassword: 'Enter a new password',
            phRepeatNewPassword: 'Repeat the new password',
            phRepeatPassword: 'Repeat your password',
            phResult: 'Result',
            phSearchCamera: '-- Search Camera --',
            phSearchLens: '-- Search Lens --',
            phSearchTeleLens: '-- Search Tele Lens --',
            phUsernameEg: 'e.g. admin',
            previewAcc: 'Accuracy',
            previewFov: 'Field of View (FOV)',
            previewLwd: 'A \u2013 Light Working Distance (LWD)',
            previewOpenTab: 'Open in New Tab',
            previewRedownload: 'Re-download (PNG)',
            previewSubtitle: 'Displays exported 3D concept image with full WD & LWD annotations',
            previewTitle: 'DOWNLOADED CONCEPT IMAGE PREVIEW',
            previewWd: 'B \u2013 Working Distance (WD)',
            pwdChangeSubtitle: 'Update the password of the current account',
            pwdChangeTitle: 'Change password',
            pwdConfirmNew: 'Confirm new password',
            pwdCurrent: 'Current password',
            pwdNew: 'New password (at least 6 characters)',
            pwdSave: 'Save new password',
            quickSearch: 'Quick jump',
            recFindBtn: 'Find 2 Hardware Options',
            recHint: 'Suggestions will appear here based on your requirements',
            recPrompt: 'Enter WD, FOV and Accuracy to see recommendations',
            recTitle: 'Recommended Hardware Options',
            recWdOffFmt: 'The actual WD is {0}% away from the WD you asked for \u2014 check the mounting distance.',
            recVariants: 'Same-spec variants',
            roleGuest: 'Guest',
            roleLocked: 'Locked',
            roleUnlocked: 'Unlocked',
            searchGeneric: 'Search...',
            searchLenses: 'Search lenses...',
            searchPlaceholder: 'Search cameras...',
            searchTools: 'Search tools...',
            showingLabel: 'Showing',
            sim3dAnnTitle: 'WD & LWD Measurement Annotations',
            sim3dControls: 'Lighting & Workpiece Controls',
            sim3dExport: 'Export 3D Image (PNG)',
            sim3dGap: 'Gap Upper \u2194 Lower',
            sim3dLedBlue: 'Blue LED (470nm)',
            sim3dLedGreen: 'Green LED (525nm)',
            sim3dLedRed: 'Red LED (630nm)',
            sim3dLedWhite: 'White LED (6500K)',
            sim3dLedYellow: 'Yellow LED (590nm)',
            sim3dLensFa: 'Standard FA Lens',
            sim3dLensSeries: 'Lens Series',
            sim3dLensTele: 'Telecentric Lens',
            sim3dLight2Color: 'Light 2 Color (Lower)',
            sim3dLight2Type: 'Light 2 Type (Lower)',
            sim3dLightBacklight: 'Backlight',
            sim3dLightBar: 'Bar Light (Dual Side)',
            sim3dLightCoaxial: 'Coaxial Light',
            sim3dLightDome: 'Dome Light (Diffuse Dome)',
            sim3dLightRing: 'Ring Light (Angle Ring)',
            sim3dLightRingFlat: 'Ring Flat Light',
            sim3dLightSquare: 'Square Bar Light (BA4)',
            sim3dLightPanelHole: 'Panel Light (Center Hole)',
            sim3dLightType: 'Light Source Type',
            sim3dLwdDesc: 'Light face to workpiece',
            sim3dLwdInput: 'A \u2013 Light WD (LWD - mm)',
            sim3dLwd2Input: 'A2 \u2013 Light 2 WD (LWD 2 - mm)',
            sim3dLwdLbl: 'A \u2013 Light Working Distance (LWD):',
            sim3dMoveTipA: 'Tip: pick "Light 1 \u2013 Upper" or "Light 2 \u2013 Lower" in',
            sim3dMoveTipB: '(or click a light in 3D) to move each light independently.',
            sim3dNumLights: 'Number of Lights',
            sim3dOffsetX: 'Horizontal Offset (X):',
            sim3dOffsetY: 'Vertical Offset (Y):',
            sim3dOffsetZ: 'Depth Offset (Z):',
            sim3dOneLight: '1 Light',
            sim3dReset: 'Reset',
            sim3dRotY: 'Y-Axis Rotation:',
            sim3dScale: 'Target Scale (Size):',
            sim3dSelectedLbl: 'Selected:',
            sim3dShow: 'Show',
            sim3dShowCone: 'Optical Ray Cone & FOV Plane',
            sim3dShowGizmo: '3D Navigation Gizmo (RGB)',
            sim3dShowRulers: 'Bounding Rulers (WD, FOV, Ext)',
            sim3dSpecAcc: 'Accuracy:',
            sim3dSpecExt: 'Ext Ring:',
            sim3dSpecFov: 'Field of View:',
            sim3dSpecLens: 'Lens:',
            sim3dSpecSensor: 'Sensor:',
            sim3dSpecTitle: 'Configuration Specifications',
            sim3dSpecWd: 'Working Dist:',
            sim3dStudioIllum: 'Studio Illumination',
            sim3dSubtitle: 'Interactive 3D Rig: Camera + Lens + Extension Ring + Light + FOV Cone',
            sim3dSwap: 'Swap Upper / Lower',
            sim3dTargetCamera: 'Camera & Lens Assembly',
            sim3dTargetLight1: 'Lighting Assembly',
            sim3dTargetLight2: 'Light 2 \u2013 Lower',
            sim3dTargetWorkpiece: 'Workpiece / Product Specimen',
            sim3dTheme: '3D Environment Theme',
            sim3dThemeCyber: 'Dark Cyber',
            sim3dThemeNeutral: 'Neutral Studio',
            sim3dThemeWhite: 'Clean White',
            sim3dTitle: '3D CONCEPT SIMULATION',
            sim3dTransformTarget: 'Transform Target',
            sim3dTransformTitle: '3D Target Transform & Gizmo',
            sim3dTwoLights: '2 Lights (Upper / Lower)',
            sim3dUpdateLabels: 'Update Measurement Labels',
            sim3dViewFront: 'Front View',
            sim3dViewIso: '3D Isometric',
            sim3dViewSide: 'Side View',
            sim3dViewTop: 'Top View',
            sim3dWavelength: 'Wavelength & Color',
            sim3dWdDesc: 'Lens face to workpiece',
            sim3dWdInput: 'B \u2013 Working Distance (WD - mm)',
            sim3dWdLbl: 'B \u2013 Working Distance (WD):',
            sim3dWorkpiece: 'Workpiece Specimen',
            sim3dWpBottle: 'Bottle Container',
            sim3dWpCnc: 'CNC Metal Block',
            sim3dWpGrid: 'Calibration Grid',
            sim3dWpPcb: 'PCB Board',
            spectrumVisible: 'visible light',
            statCameras: 'Cameras',
            statLenses: 'Lenses',
            statusActive: 'Active',
            statusLocked: 'Locked',
            tagPending: 'Pending',
            teleCalcBtn: 'Calculate',
            teleCalcMode: 'Calculation Mode',
            teleCameraType: 'Camera Type',
            teleFormula: 'FOV = Sensor Size / Magnification',
            teleLensParams: 'Tele Lens Parameters',
            teleLensType: 'Lens Type',
            teleLensesTab: 'Telecentric Lenses',
            teleMagnification: 'Magnification (\u03b2)',
            teleRecFindBtn: 'Find 2 Tele Hardware Options',
            teleRecPrompt: 'Enter FOV and Accuracy to see Telecentric recommendations',
            teleRecTitle: 'Recommended Tele Hardware Options',
            teleSensorSize: 'Sensor Size (W\u00d7H)',
            teleWorkingDistance: 'Working Distance',
            themeDark: 'Dark',
            themeLight: 'Light',
            themeMidnight: 'Midnight',
            themeMode: 'Theme Mode',
            themeOcean: 'Ocean',
            themeSystem: 'System',
            themeWarm: 'Warm',
            toastNoSensorDimsFmt: 'Camera {0} has no W \u00d7 H sensor size. Add it from Edit camera.',
            toastNoSensorFovFmt: 'Camera {0} has no sensor size, so the FOV cannot be computed.',
            toastSpectrumBlockFmt: 'Cannot pair: lens {0} is for {1}, while camera {2} is {3}.',
            toastSpectrumDropFmt: '{0} is a {1} lens and cannot be used with a {2} camera \u2014 it has been deselected.',
            toastStorageFull: 'Could not save: browser storage is full. Remove some uploaded images.',
            toastTelePairFmt: 'Lens {0} ({1}) cannot be paired with camera {2} ({3}).',
            ttAccuracyRule: 'Convention used by this app: measurable accuracy = 3 \u00d7 pixel size (an edge or feature needs at least 3 px to be detected reliably).',
            ttClearLog: 'Clear the whole log',
            ttDeleteUser: 'Delete account',
            ttEditUser: 'Edit name / email / password',
            ttExportLogCsv: 'Export the log as CSV',
            ttGizmoRotate: 'Rotate',
            ttGizmoScale: 'Scale / Size',
            ttGizmoToggle: 'Toggle RGB Navigation Gizmo',
            ttGizmoTranslate: 'Translate',
            ttLightBacklight: 'Backlight \u2014 dimensional measurement, hole inspection, outer profile',
            ttLightBar1: 'One LED bar at an angle from one side \u2014 strong shadows, surface texture and height',
            ttLightBar2: 'Two LED bars facing each other \u2014 still angled, but no dark side left',
            ttLightBarSquare: 'Four LED bars in a square frame \u2014 angled light evenly from all four sides',
            ttLightCoaxial: 'Coaxial light through a beam splitter \u2014 mirror surfaces, laser etching, shiny barcodes',
            ttLightDome: 'Diffuse dome \u2014 curved, glossy, strongly reflective surfaces',
            ttLightNone: 'Ordinary room light \u2014 a baseline for comparison only',
            ttLightRing45: 'LED ring tilted 45\u00b0 \u2014 even light that still brings out edges',
            ttLightRingFlat: 'LED ring firing straight down (0\u00b0 from the optical axis) \u2014 general inspection',
            ttLightRingLow: 'Low angle LED ring, 90\u00b0 (grazing the surface) \u2014 scratches, raised edges, embossed text',
            ttNeedsApproval: 'This section needs Admin approval',
            ttQuickSearch: 'Quick search (Ctrl+K)',
            ttResetCamView: 'Reset Camera View',
            ttSampleGlossy: 'Glossy plastic part with a curved, glare-prone surface',
            ttSampleMech: 'Machined part with holes and a toothed outline',
            ttSampleMetal: 'Polished metal plate with scratches and a laser-etched code',
            ttSamplePcb: 'PCB: matt green mask, IC packages, shiny tin solder',
            ttSettings: 'Settings (Admin)',
            ttTheme: 'Theme',
            ttToggleSidebar: 'Collapse / expand the sidebar',
            ttWlBlue: 'Blue LED, 470 nm',
            ttWlGreen: 'Green LED, 525 nm',
            ttWlRed: 'Red LED, 630 nm',
            ttWlWhite: 'White LED, 6500K',
            userEditEmail: 'Email',
            userEditResetHint: '(leave blank to keep it)',
            userEditResetPwd: 'Reset password',
            userEditSave: 'Save changes',
            userEditSubtitle: 'Update display name, username or email',
            userEditTitle: 'Edit account',
            userEditUsername: 'Username',
            usersColAccount: 'Account / Email',
            usersColCalc: 'Calculator',
            usersColCrud: 'Add/Edit/Delete',
            usersColExt: 'EXT Rings',
            usersColLab: 'Vision Lab',
            usersColRole: 'Role',
            usersColStatus: 'Status',
            usersEmpty: 'No accounts yet',
            usersEmptyFiltered: 'No accounts match this filter.',
            usersFilterAll: 'All',
            usersFilterLocked: 'Locked',
            usersFilterPending: 'Pending',
            usersFilterUnlocked: 'Unlocked',
            usersPageSubtitle: 'Approve access requests, grant or revoke permissions per section, and follow the access log',
            usersPageTitle: 'User Management & Permissions',
            usersTabList: 'Accounts',
            usersTabLog: 'Access log'
        },
        vi: {
            accountLabelFmt: 'T\u00e0i kho\u1ea3n: {0} ({1})',
            addCameraBtn: 'Th\u00eam Camera',
            addLensBtn: 'Th\u00eam Lens',
            alertPickCamLens: 'Vui l\u00f2ng ch\u1ecdn c\u1ea3 Camera v\u00e0 \u1ed0ng k\u00ednh Telecentric (ho\u1eb7c nh\u1eadp \u0111\u1ed9 ph\u00f3ng \u0111\u1ea1i \u03b2) tr\u01b0\u1edbc khi t\u00ednh!',
            alertPickCamerasDelete: 'Vui l\u00f2ng t\u00edch ch\u1ecdn camera c\u1ea7n x\u00f3a.',
            alertPickOneCamera: 'Vui l\u00f2ng t\u00edch ch\u1ecdn 1 camera \u0111\u1ec3 s\u1eeda.',
            authConfirmPassword: 'X\u00e1c nh\u1eadn m\u1eadt kh\u1ea9u',
            authDemoAccounts: 'T\u00e0i kho\u1ea3n ki\u1ec3m th\u1eed:',
            authEmailOrUser: 'Email ho\u1eb7c T\u00ean \u0111\u0103ng nh\u1eadp',
            authFullName: 'H\u1ecd v\u00e0 t\u00ean',
            authHeadingRegister: '\u0110\u0103ng k\u00fd t\u00e0i kho\u1ea3n (Free)',
            authPassword: 'M\u1eadt kh\u1ea9u',
            authSubmit: '\u0110\u0103ng nh\u1eadp',
            authSubmitRegister: 'T\u1ea1o t\u00e0i kho\u1ea3n Free',
            authSubtitle: 'VISION SYSTEM \u00b7 Ph\u00e2n quy\u1ec1n theo t\u00e0i kho\u1ea3n',
            authTabLogin: '\u0110\u0103ng nh\u1eadp',
            authTabRegister: '\u0110\u0103ng k\u00fd (Free)',
            authTitle: '\u0110\u0103ng nh\u1eadp h\u1ec7 th\u1ed1ng',
            btnApproveQuick: 'Duy\u1ec7t nhanh',
            btnLock: 'Kh\u00f3a',
            btnUnlock: 'M\u1edf kh\u00f3a',
            calcAdapterRing: 'V\u00f2ng n\u1ed1i (EXT)',
            calcCameraModel: 'Model Camera',
            calcCameraSpecs: 'Th\u00f4ng s\u1ed1 Camera',
            calcDof: '\u0110\u1ed9 s\u00e2u tr\u01b0\u1eddng \u1ea3nh (DOF)',
            calcFocalLength: 'Ti\u00eau c\u1ef1',
            calcFovCalc: 'T\u00ednh tr\u01b0\u1eddng nh\u00ecn (FOV)',
            calcFovHeight: 'Chi\u1ec1u cao FOV (mm)',
            calcFovWidth: 'Chi\u1ec1u r\u1ed9ng FOV (mm)',
            calcLensModel: 'Model \u1ed1ng k\u00ednh',
            calcLensSpecs: 'Th\u00f4ng s\u1ed1 \u1ed1ng k\u00ednh',
            calcMaxImageCircle: 'V\u00f2ng \u1ea3nh t\u1ed1i \u0111a',
            calcPixelSizeLbl: 'K\u00edch th\u01b0\u1edbc \u0111i\u1ec3m \u1ea3nh:',
            calcPixelSizeMm: 'K\u00edch th\u01b0\u1edbc \u0111i\u1ec3m \u1ea3nh (mm/px)',
            calcResolutionLbl: '\u0110\u1ed9 ph\u00e2n gi\u1ea3i:',
            calcRingLength: 'Chi\u1ec1u d\u00e0i (mm)',
            calcSensorDims: 'K\u00edch th\u01b0\u1edbc c\u1ea3m bi\u1ebfn (W \u00d7 H)',
            calcSubtitle: 'T\u00ednh to\u00e1n tr\u01b0\u1eddng nh\u00ecn (FOV), kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD) v\u00e0 \u0111\u1ed9 ch\u00ednh x\u00e1c theo th\u00f4ng s\u1ed1 Camera & Lens',
            calcTitle: 'T\u00ednh To\u00e1n Quang H\u1ecdc',
            calcView3D: 'Xem & Xu\u1ea5t m\u00f4 ph\u1ecfng 3D Concept',
            calcVisionAccuracy: '\u0110\u1ed9 ch\u00ednh x\u00e1c Vision (mm) = 3 \u00d7 Pixel Size',
            calcWorkingDistance: 'Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (mm)',
            camCatalogSubtitle: 'Danh m\u1ee5c camera c\u00f4ng nghi\u1ec7p Machine Vision',
            camCatalogTitle: 'Danh M\u1ee5c Camera',
            camerasUnit: 'camera',
            cmdGroupCams: 'Camera (B\u1ea5m \u0111\u1ec3 t\u00ednh to\u00e1n / xem)',
            cmdGroupLenses: '\u1ed0ng k\u00ednh (Lens)',
            cmdGroupNav: '\u0110i\u1ec1u h\u01b0\u1edbng',
            cmdHintNav: '\u2191\u2193 Di chuy\u1ec3n \u00b7 Enter M\u1edf',
            cmdLoadedFmt: '\u0110\u00e3 n\u1ea1p {0} v\u00e0o T\u00ednh To\u00e1n Vision',
            cmdMetaCatalog: 'Danh m\u1ee5c',
            cmdMetaExt: 'Extension Tube',
            cmdMetaLab: 'Vision Lab',
            cmdMetaOptics: 'Quang h\u1ecdc',
            cmdNoResults: 'Kh\u00f4ng t\u00ecm th\u1ea5y k\u1ebft qu\u1ea3 ph\u00f9 h\u1ee3p',
            cmdUsersPage: 'Qu\u1ea3n l\u00fd t\u00e0i kho\u1ea3n & L\u1ecbch s\u1eed',
            colActions: 'Thao t\u00e1c',
            colBrand: 'H\u00e3ng',
            colCamModel: 'Model Camera',
            colDimensions: 'W \u00d7 H (mm)',
            colFocalLength: 'Ti\u00eau c\u1ef1',
            colFpsShutter: 'FPS / M\u00e0n tr\u1eadp',
            colImage: 'H\u00ecnh \u1ea3nh',
            colIndex: 'STT',
            colInterface: 'Giao ti\u1ebfp',
            colMagnification: 'Ph\u00f3ng \u0111\u1ea1i (\u03b2)',
            colMaxSensor: 'C\u1ea3m bi\u1ebfn t\u1ed1i \u0111a',
            colMount: 'Ng\u00e0m',
            colPixelSize: 'Pixel (\u00b5m)',
            colProductModel: 'Model \u1ed0ng K\u00ednh',
            colResolution: '\u0110\u1ed9 ph\u00e2n gi\u1ea3i',
            colResolutionClass: '\u0110\u1ed9 ph\u00e2n gi\u1ea3i',
            colSensorSize: 'C\u1ea3m bi\u1ebfn',
            colShutter: 'M\u00e0n tr\u1eadp',
            colWorkingDistance: 'Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD)',
            commonClose: '\u0110\u00f3ng',
            confirmClearLog: 'X\u00e1c nh\u1eadn x\u00f3a to\u00e0n b\u1ed9 l\u1ecbch s\u1eed truy c\u1eadp?',
            confirmDeleteCamerasFmt: 'X\u00e1c nh\u1eadn x\u00f3a {0} camera \u0111\u00e3 ch\u1ecdn?',
            confirmDeleteUserFmt: 'X\u00e1c nh\u1eadn x\u00f3a t\u00e0i kho\u1ea3n "{0}" ({1})?',
            convBlue: 'K\u00eanh lam',
            convConverted: '\u0110\u00c3 CHUY\u1ec2N (MONO)',
            convDownload: 'T\u1ea3i \u1ea3nh v\u1ec1',
            convGreen: 'K\u00eanh l\u1ee5c',
            convHsiH: 'HSI \u2014 S\u1eafc m\u00e0u (H)',
            convHsiI: 'HSI \u2014 \u0110\u1ed9 s\u00e1ng (I)',
            convHsiS: 'HSI \u2014 \u0110\u1ed9 b\u00e3o h\u00f2a (S)',
            convInputImage: '\u1ea2nh \u0111\u1ea7u v\u00e0o',
            convIntensity: 'C\u01b0\u1eddng \u0111\u1ed9 s\u00e1ng (Intensity)',
            convMode: 'Ch\u1ebf \u0111\u1ed9 chuy\u1ec3n \u0111\u1ed5i',
            convNoImage: 'Ch\u01b0a c\u00f3 \u1ea3nh',
            convOriginal: '\u1ea2NH G\u1ed0C',
            convRed: 'K\u00eanh \u0111\u1ecf',
            convSelectImage: 'Ch\u1ecdn \u1ea3nh m\u00e0u',
            convWaiting: '\u0110ang ch\u1edd chuy\u1ec3n \u0111\u1ed5i...',
            crudBrand: 'H\u00e3ng / Nh\u00f3m',
            crudCamModel: 'Model Camera *',
            crudCancel: 'H\u1ee7y',
            crudDims: 'K\u00edch th\u01b0\u1edbc W \u00d7 H (mm)',
            crudFaLensModel: 'Model \u1ed1ng k\u00ednh FA *',
            crudFocalLength: 'Ti\u00eau c\u1ef1 *',
            crudFpsShutter: 'FPS / M\u00e0n tr\u1eadp',
            crudInterface: 'Giao ti\u1ebfp',
            crudMagnification: '\u0110\u1ed9 ph\u00f3ng \u0111\u1ea1i (\u03b2)',
            crudMaxSensor: 'C\u1ea3m bi\u1ebfn t\u1ed1i \u0111a / V\u00f2ng \u1ea3nh *',
            crudMount: 'Ng\u00e0m',
            crudOpt: '(t\u00f9y ch\u1ecdn)',
            crudOptional: '(t\u00f9y ch\u1ecdn)',
            crudPixelSize: 'K\u00edch th\u01b0\u1edbc \u0111i\u1ec3m \u1ea3nh (\u00b5m)',
            crudProductImage: 'H\u00ecnh \u1ea3nh s\u1ea3n ph\u1ea9m',
            crudRemoveImage: 'X\u00f3a \u1ea3nh',
            crudResolution: '\u0110\u1ed9 ph\u00e2n gi\u1ea3i (W \u00d7 H) *',
            crudSave: 'L\u01b0u',
            crudSensorSize: 'K\u00edch th\u01b0\u1edbc c\u1ea3m bi\u1ebfn *',
            crudTeleLensModel: 'Model \u1ed1ng k\u00ednh Telecentric *',
            crudTeleWd: 'Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD) *',
            crudUploadImage: 'T\u1ea3i \u1ea3nh l\u00ean',
            dataManagement: 'Qu\u1ea3n L\u00fd D\u1eef Li\u1ec7u',
            deleteSelectedBtn: 'X\u00f3a \u0111\u00e3 ch\u1ecdn',
            demoUserName: 'K\u1ef9 s\u01b0 Demo',
            dofAnd: ' v\u00e0 ',
            dofMissingAperture: 'kh\u1ea9u \u0111\u1ed9 \u1ed1ng k\u00ednh',
            dofMissingFmt: 'thi\u1ebfu {0}',
            dofMissingPixel: 'k\u00edch th\u01b0\u1edbc \u0111i\u1ec3m \u1ea3nh camera',
            editSelectedBtn: 'S\u1eeda',
            errAccountExists: 'Email / T\u00ean \u0111\u0103ng nh\u1eadp n\u00e0y \u0111\u00e3 t\u1ed3n t\u1ea1i.',
            errAccountLocked: 'T\u00e0i kho\u1ea3n n\u00e0y \u0111\u00e3 b\u1ecb Admin kh\u00f3a. Vui l\u00f2ng li\u00ean h\u1ec7 qu\u1ea3n tr\u1ecb vi\u00ean.',
            errCurrentPassWrong: 'M\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i kh\u00f4ng \u0111\u00fang.',
            errFillNameUserEmail: 'Vui l\u00f2ng nh\u1eadp \u0111\u1ea7y \u0111\u1ee7 H\u1ecd t\u00ean, T\u00ean \u0111\u0103ng nh\u1eadp v\u00e0 Email.',
            errFillUserPass: 'Vui l\u00f2ng nh\u1eadp \u0111\u1ea7y \u0111\u1ee7 t\u00e0i kho\u1ea3n v\u00e0 m\u1eadt kh\u1ea9u.',
            errImageFailed: 'Kh\u00f4ng x\u1eed l\u00fd \u0111\u01b0\u1ee3c \u1ea3nh.',
            errNewPassMin6: 'M\u1eadt kh\u1ea9u m\u1edbi ph\u1ea3i c\u00f3 t\u1ed1i thi\u1ec3u 6 k\u00fd t\u1ef1.',
            errNewPassMismatch: 'X\u00e1c nh\u1eadn m\u1eadt kh\u1ea9u m\u1edbi kh\u00f4ng kh\u1edbp.',
            errNoDeletePerm: 'B\u1ea1n ch\u01b0a c\u00f3 quy\u1ec1n X\u00f3a d\u1eef li\u1ec7u. Vui l\u00f2ng li\u00ean h\u1ec7 Admin.',
            errNoWritePerm: 'B\u1ea1n ch\u01b0a c\u00f3 quy\u1ec1n Th\u00eam / S\u1eeda d\u1eef li\u1ec7u. Vui l\u00f2ng li\u00ean h\u1ec7 Admin.',
            errNotImage: 'T\u1ec7p n\u00e0y kh\u00f4ng ph\u1ea3i \u1ea3nh h\u1ee3p l\u1ec7.',
            errPassMin6: 'M\u1eadt kh\u1ea9u ph\u1ea3i c\u00f3 t\u1ed1i thi\u1ec3u 6 k\u00fd t\u1ef1.',
            errPassMismatch: 'M\u1eadt kh\u1ea9u x\u00e1c nh\u1eadn kh\u00f4ng kh\u1edbp.',
            errPickImageFile: 'Vui l\u00f2ng ch\u1ecdn t\u1ec7p \u1ea3nh (PNG, JPG, WebP, GIF).',
            errReadFile: 'Kh\u00f4ng \u0111\u1ecdc \u0111\u01b0\u1ee3c t\u1ec7p.',
            errUserEmailTaken: 'T\u00ean \u0111\u0103ng nh\u1eadp ho\u1eb7c Email \u0111\u00e3 \u0111\u01b0\u1ee3c d\u00f9ng b\u1edfi t\u00e0i kho\u1ea3n kh\u00e1c.',
            errWrongCredentials: 'Sai t\u00e0i kho\u1ea3n ho\u1eb7c m\u1eadt kh\u1ea9u.',
            exportData: 'Xu\u1ea5t D\u1eef Li\u1ec7u',
            extBrand: 'H\u00e3ng / Nh\u00e0 s\u1ea3n xu\u1ea5t \u1ed1ng k\u00ednh',
            extChartComputar: 'B\u1ea3ng tra Computar',
            extChartHik5: 'B\u1ea3ng tra HIK (5MP)',
            extChartHik6: 'B\u1ea3ng tra HIK (6MP)',
            extChartPreview: 'Xem tr\u01b0\u1edbc b\u1ea3ng tra',
            extChartTip: 'M\u1eb9o: B\u1ea5m th\u1eb3ng v\u00e0o \u00f4 b\u1ea5t k\u1ef3 trong b\u1ea3ng b\u00ean d\u01b0\u1edbi \u0111\u1ec3 t\u1ef1 ch\u1ecdn v\u00e0 t\u00ednh!',
            extEditValue: 'S\u1eeda gi\u00e1 tr\u1ecb (Admin)',
            extHelpCombo: 'D\u1ea1ng 1;2 ho\u1eb7c 5;6;7 ngh\u0129a l\u00e0 gh\u00e9p nhi\u1ec1u v\u00f2ng v\u1edbi nhau.',
            extHelpComboLbl: 'Gh\u00e9p nhi\u1ec1u v\u00f2ng (HIK):',
            extHelpExc: '"not have ext" ngh\u0129a l\u00e0 kh\u00f4ng c\u00f3 v\u00f2ng n\u1ed1i n\u00e0o d\u00f9ng \u0111\u01b0\u1ee3c, c\u00f2n "EXT problem" ngh\u0129a l\u00e0 c\u00f3 v\u1ea5n \u0111\u1ec1 t\u01b0\u01a1ng th\u00edch.',
            extHelpExcLbl: 'Tr\u01b0\u1eddng h\u1ee3p ngo\u1ea1i l\u1ec7:',
            extHelpGrey: 'L\u00e0 kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD) m\u00e0 \u1ed1ng k\u00ednh \u0111\u00f3 kh\u00f4ng h\u1ed7 tr\u1ee3.',
            extHelpGreyLbl: '\u00d4 m\u00e0u x\u00e1m:',
            extHelpSizes: 'C\u00e1c s\u1ed1 nh\u01b0 0.5, 5, 10, 15 l\u00e0 \u0111\u1ed9 d\u00e0y v\u00f2ng, t\u00ednh b\u1eb1ng mm.',
            extHelpSizesLbl: '\u0110\u1ed9 d\u00e0y v\u00f2ng n\u1ed1i:',
            extHelpTitle: 'C\u00e1ch \u0111\u1ecdc b\u1ea3ng tra',
            extParams: 'Th\u00f4ng s\u1ed1',
            extResult: 'K\u1ebft qu\u1ea3 t\u00ednh',
            extSelectPrompt: 'Ch\u1ecdn th\u00f4ng s\u1ed1 \u0111\u1ec3 t\u00ednh',
            extSelectorTitle: 'B\u1ed9 ch\u1ecdn v\u00f2ng n\u1ed1i EXT',
            extSubtitle: 'T\u00ednh \u0111\u1ed9 d\u00e0y v\u00f2ng n\u1ed1i theo WD v\u00e0 h\u00e3ng/d\u00f2ng \u1ed1ng k\u00ednh',
            extTitle: 'T\u00ednh V\u00f2ng N\u1ed1i (EXT)',
            extTubeSize: '\u0110\u1ed9 d\u00e0y v\u00f2ng n\u1ed1i',
            extView3D: 'Xem & Xu\u1ea5t m\u00f4 ph\u1ecfng 3D v\u00f2ng n\u1ed1i',
            extWd: 'Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD - mm)',
            calcTabFa: '\u1ed0ng k\u00ednh FA',
            calcTabTele: '\u1ed0ng k\u00ednh Telecentric',
            faLensesTab: '\u1ed0ng k\u00ednh FA',
            filterAllSensors: 'T\u1ea5t c\u1ea3 c\u1ea3m bi\u1ebfn',
            fovAtPart: 'FOV t\u1ea1i m\u1eb7t chi ti\u1ebft',
            fovAtPartFmt: 'FOV t\u1ea1i m\u1eb7t tr\u00ean chi ti\u1ebft (\u0111\u00e3 co {0}% so v\u1edbi FOV thi\u1ebft k\u1ebf \u1edf m\u1eb7t b\u00e0n)',
            hintFullList: 'Hi\u1ec3n th\u1ecb to\u00e0n b\u1ed9 danh s\u00e1ch (c\u1ea3m bi\u1ebfn camera l\u1edbn h\u01a1n chu\u1ea9n lens)',
            imgProcessing: '\u0110ang x\u1eed l\u00fd \u1ea3nh\u2026',
            imgTooBigFmt: '\u1ea2nh sau khi n\u00e9n v\u1eabn {0} KB, v\u01b0\u1ee3t gi\u1edbi h\u1ea1n {1} KB. H\u00e3y d\u00f9ng \u1ea3nh \u0111\u01a1n gi\u1ea3n h\u01a1n, ho\u1eb7c l\u01b0u \u1ea3nh v\u00e0o th\u01b0 m\u1ee5c images/ r\u1ed3i nh\u1eadp \u0111\u01b0\u1eddng d\u1eabn b\u00ean d\u01b0\u1edbi.',
            imgUploadedFmt: '\u0110\u00e3 t\u1ea3i \u1ea3nh l\u00ean \u2014 {0}\u00d7{1}, {2} KB.',
            imgUsingUploaded: '\u0110ang d\u00f9ng \u1ea3nh \u0111\u00e3 t\u1ea3i l\u00ean.',
            importData: 'Nh\u1eadp D\u1eef Li\u1ec7u',
            labAdjustments: '\u0110i\u1ec1u ch\u1ec9nh',
            labAppTip: 'G\u1ee3i \u00fd \u1ee9ng d\u1ee5ng:',
            labClearTexture: 'B\u1ecf texture \u0111\u00e3 t\u1ea3i',
            labIntensity: 'C\u01b0\u1eddng \u0111\u1ed9',
            labLightSource: 'Ngu\u1ed3n s\u00e1ng',
            labMonoMode: 'Mono / IR Mode \u2014 c\u1ea3m bi\u1ebfn \u0111en tr\u1eafng',
            labSampleGlossy: 'V\u1eadt cong b\u00f3ng',
            labSampleMech: 'Chi ti\u1ebft c\u01a1 kh\u00ed',
            labSampleMetal: 'T\u1ea5m kim lo\u1ea1i',
            labSampleObject: 'V\u1eadt m\u1eabu',
            labSamplePcb: 'Bo m\u1ea1ch PCB',
            labSubtitle: 'M\u00f4 ph\u1ecfng chi\u1ebfu s\u00e1ng v\u00e0 c\u00f4ng c\u1ee5 x\u1eed l\u00fd \u1ea3nh',
            labTabConverter: 'Chuy\u1ec3n \u0111\u1ed5i \u1ea3nh',
            labTabLighting: 'M\u00f4 ph\u1ecfng chi\u1ebfu s\u00e1ng',
            labTipPlaceholder: 'Ch\u1ecdn m\u1ed9t ngu\u1ed3n s\u00e1ng \u0111\u1ec3 xem \u1ee9ng d\u1ee5ng ph\u00f9 h\u1ee3p.',
            labTitle: 'Ph\u00f2ng Th\u1eed Vision',
            labToastTexture: '\u0110\u00e3 d\u00e1n texture l\u00ean b\u1ec1 m\u1eb7t ph\u1eb3ng.',
            labUploadTexture: 'T\u1ea3i texture 2D',
            labViewCamera: 'Camera View (2D nh\u00ecn t\u1eeb tr\u00ean)',
            labViewHintCamera: '\u1ea2nh \u0111\u00fang nh\u01b0 camera vision nh\u00ecn t\u1eeb tr\u00ean xu\u1ed1ng.',
            labViewHintSetup: 'K\u00e9o chu\u1ed9t \u0111\u1ec3 xoay, l\u0103n \u0111\u1ec3 ph\u00f3ng to \u2014 xem v\u1ecb tr\u00ed v\u00e0 g\u00f3c chi\u1ebfu c\u1ee7a \u0111\u00e8n.',
            labViewSetup: '3D Setup View (xoay t\u1ef1 do)',
            labWavelength: 'M\u00e0u s\u00e1ng / B\u01b0\u1edbc s\u00f3ng',
            labWebglFallback: 'Tr\u00ecnh duy\u1ec7t kh\u00f4ng kh\u1edfi t\u1ea1o \u0111\u01b0\u1ee3c WebGL n\u00ean kh\u00f4ng ch\u1ea1y \u0111\u01b0\u1ee3c m\u00f4 ph\u1ecfng 3D.',
            labWlBlue: 'Lam 470nm',
            labWlGreen: 'L\u1ee5c 525nm',
            labWlRed: '\u0110\u1ecf 630nm',
            labWlWhite: 'Tr\u1eafng',
            lensCatalogSubtitle: 'Danh m\u1ee5c \u1ed1ng k\u00ednh c\u00f4ng nghi\u1ec7p FA v\u00e0 Telecentric',
            lensCatalogTitle: 'Danh M\u1ee5c Lens',
            lensesUnit: '\u1ed1ng k\u00ednh',
            lockedDesc: 'T\u00ednh n\u0103ng n\u00e0y c\u1ea7n \u0111\u01b0\u1ee3c Admin ph\u00ea duy\u1ec7t. Vui l\u00f2ng li\u00ean h\u1ec7 Admin \u0111\u1ec3 m\u1edf quy\u1ec1n truy c\u1eadp.',
            lockedLoginBtn: '\u0110\u0103ng nh\u1eadp / \u0110\u0103ng k\u00fd',
            lockedPending: 'B\u1ea1n \u0111\u00e3 g\u1eedi y\u00eau c\u1ea7u m\u1edf quy\u1ec1n. \u0110ang ch\u1edd Admin ph\u00ea duy\u1ec7t.',
            lockedRequestBtn: 'G\u1eedi y\u00eau c\u1ea7u m\u1edf quy\u1ec1n',
            lockedRequestSent: '\u0110\u00e3 g\u1eedi y\u00eau c\u1ea7u m\u1edf quy\u1ec1n th\u00e0nh c\u00f4ng! Admin s\u1ebd th\u1ea5y y\u00eau c\u1ea7u c\u1ee7a b\u1ea1n trong trang Qu\u1ea3n l\u00fd t\u00e0i kho\u1ea3n.',
            lockedTitle: 'T\u00ednh n\u0103ng \u0111ang b\u1ecb kh\u00f3a',
            lockedTitleFmt: 'M\u1ee5c "{0}" \u0111ang b\u1ecb kh\u00f3a',
            logClear: 'X\u00f3a l\u1ecbch s\u1eed',
            logColAccount: 'T\u00e0i kho\u1ea3n',
            logColAction: 'H\u00e0nh \u0111\u1ed9ng',
            logColDetail: 'Chi ti\u1ebft ho\u1ea1t \u0111\u1ed9ng',
            logColModule: 'Ph\u00e2n h\u1ec7',
            logColTime: 'Th\u1eddi gian',
            logDeniedAccess: 'Th\u1eed truy c\u1eadp ph\u00e2n h\u1ec7 ch\u01b0a \u0111\u01b0\u1ee3c c\u1ea5p quy\u1ec1n',
            logEmpty: 'Ch\u01b0a c\u00f3 l\u1ecbch s\u1eed truy c\u1eadp',
            logEmptyFiltered: 'Ch\u01b0a c\u00f3 l\u1ecbch s\u1eed truy c\u1eadp n\u00e0o ph\u00f9 h\u1ee3p.',
            logExportCsv: 'Xu\u1ea5t CSV',
            logFaFovToWdFmt: 'T\u00ednh FA FOV \u2192 WD ({0} / {1})',
            logFaWdToFovFmt: 'T\u00ednh FA WD \u2192 FOV ({0} / {1})',
            logFilterCalc: 'T\u00ednh to\u00e1n',
            logFilterLocked: 'B\u1ecb kh\u00f3a / Y\u00eau c\u1ea7u',
            logFilterLogin: '\u0110\u0103ng nh\u1eadp',
            logFilterView: 'Xem ph\u00e2n h\u1ec7',
            logGuest: 'Kh\u00e1ch (ch\u01b0a \u0111\u0103ng nh\u1eadp)',
            logOpen3dExtFmt: 'M\u1edf m\u00f4 ph\u1ecfng 3D EXT ({0})',
            logOpen3dFaFmt: 'M\u1edf m\u00f4 ph\u1ecfng 3D FA ({0})',
            logOpen3dTele: 'M\u1edf m\u00f4 ph\u1ecfng 3D Telecentric',
            logOpenedFmt: 'M\u1edf xem ph\u00e2n h\u1ec7 {0}',
            logPickCameraFmt: 'Ch\u1ecdn camera {0} t\u1eeb danh m\u1ee5c \u0111\u1ec3 t\u00ednh to\u00e1n',
            logRecFa: 'Ch\u1ea1y g\u1ee3i \u00fd ph\u1ea7n c\u1ee9ng FA',
            logRecTele: 'Ch\u1ea1y g\u1ee3i \u00fd ph\u1ea7n c\u1ee9ng Telecentric',
            logRegistered: '\u0110\u0103ng k\u00fd t\u00e0i kho\u1ea3n m\u1edbi (Free) & \u0111\u0103ng nh\u1eadp',
            logRequestAccess: 'G\u1eedi y\u00eau c\u1ea7u m\u1edf quy\u1ec1n truy c\u1eadp',
            logSignedIn: '\u0110\u0103ng nh\u1eadp th\u00e0nh c\u00f4ng',
            logSignedOut: '\u0110\u0103ng xu\u1ea5t kh\u1ecfi h\u1ec7 th\u1ed1ng',
            logTeleFovFmt: 'T\u00ednh Telecentric FOV ({0} / {1})',
            logTypeCalc: 'T\u00ednh to\u00e1n',
            logTypeDenied: 'B\u1ecb kh\u00f3a',
            logTypeLogin: '\u0110\u0103ng nh\u1eadp',
            logTypeLogout: '\u0110\u0103ng xu\u1ea5t',
            logTypeRegister: '\u0110\u0103ng k\u00fd',
            logTypeView: 'Xem',
            loggedInAdmin: '\u0110\u00e3 \u0111\u0103ng nh\u1eadp (Admin) - B\u1ea5m \u0111\u1ec3 \u0111\u0103ng xu\u1ea5t',
            loginRequired: 'C\u1ea7n \u0111\u0103ng nh\u1eadp \u0111\u1ec3 s\u1eed d\u1ee5ng m\u1ee5c n\u00e0y',
            logoutConfirm: 'B\u1ea1n c\u00f3 ch\u1eafc ch\u1eafn mu\u1ed1n \u0111\u0103ng xu\u1ea5t kh\u00f4ng?',
            modAnalytics: 'T\u00ednh To\u00e1n Vision',
            modCameras: 'Camera',
            modExtCalc: 'V\u00f2ng N\u1ed1i (EXT)',
            modLenses: 'Lens',
            modSystem: 'H\u1ec7 th\u1ed1ng',
            modUsers: 'Qu\u1ea3n l\u00fd t\u00e0i kho\u1ea3n',
            modVisionLab: 'Ph\u00f2ng Th\u1eed (Vision Lab)',
            navCalc: 'T\u00ednh To\u00e1n Vision',
            navCameras: 'Camera',
            navExtCalc: 'V\u00f2ng N\u1ed1i (EXT)',
            navLenses: 'Lens',
            navUsers: 'Qu\u1ea3n l\u00fd t\u00e0i kho\u1ea3n',
            navVisionLab: 'Ph\u00f2ng Th\u1eed',
            noResults: 'Kh\u00f4ng t\u00ecm th\u1ea5y k\u1ebft qu\u1ea3',
            notLoggedIn: 'Ch\u01b0a \u0111\u0103ng nh\u1eadp - B\u1ea5m \u0111\u1ec3 \u0111\u0103ng nh\u1eadp',
            noteBelowModFmt: 'WD {0} mm nh\u1ecf h\u01a1n kho\u1ea3ng l\u1ea5y n\u00e9t t\u1ed1i thi\u1ec3u c\u1ee7a \u1ed1ng k\u00ednh ({1} mm) \u2014 c\u1ea7n v\u00f2ng n\u1ed1i ho\u1eb7c \u0111\u1ed5i \u1ed1ng k\u00ednh.',
            noteNearFieldFmt: 'WD ch\u1ec9 {0}\u00d7 ti\u00eau c\u1ef1. C\u00f4ng th\u1ee9c g\u1ea7n \u0111\u00fang FOV = c\u1ea3m bi\u1ebfn \u00d7 WD / f l\u1ec7ch kho\u1ea3ng {1}% \u1edf kho\u1ea3ng c\u00e1ch n\u00e0y \u2014 theo th\u1ea5u k\u00ednh m\u1ecfng FOV \u2248 {2} mm.',
            noteWdBelowFocalFmt: 'WD ({0} mm) kh\u00f4ng l\u1edbn h\u01a1n ti\u00eau c\u1ef1 ({1} mm) \u2014 c\u1ea5u h\u00ecnh n\u00e0y kh\u00f4ng l\u1ea5y n\u00e9t \u0111\u01b0\u1ee3c.',
            okPassChanged: '\u0110\u00e3 \u0111\u1ed5i m\u1eadt kh\u1ea9u th\u00e0nh c\u00f4ng!',
            phAdminOrEmail: 'Nh\u1eadp email ho\u1eb7c t\u00ean \u0111\u0103ng nh\u1eadp',
            phAutoCalculated: 'T\u1ef1 \u0111\u1ed9ng t\u00ednh',
            phAutoFromCamera: 'T\u1ef1 \u0111i\u1ec1n t\u1eeb camera',
            phAutoFromLens: 'T\u1ef1 \u0111i\u1ec1n t\u1eeb \u1ed1ng k\u00ednh',
            phCmdPalette: 'G\u00f5 t\u00ean Camera, Lens ho\u1eb7c t\u00ean trang \u0111\u1ec3 nh\u1ea3y nhanh...',
            phCurrentPassword: 'Nh\u1eadp m\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i',
            phEg10: 'VD: 1.0',
            phEg110mm: 'VD: 110 mm',
            phEg16mm: 'VD: 16 mm',
            phEg345: 'VD: 3.45',
            phEgDims: 'VD: 8.80 \u00d7 6.60 (\u0111\u1ec3 tr\u1ed1ng s\u1ebd t\u1ef1 t\u00ednh)',
            phEgFps: 'VD: 24 fps \u00b7 Global',
            phEgResolution: 'VD: 2448 \u00d7 2048',
            phEmailEg: 'VD: luong@company.com',
            phEnterDesiredAcc: 'Nh\u1eadp \u0111\u1ed9 ch\u00ednh x\u00e1c mong mu\u1ed1n',
            phEnterDesiredFov: 'Nh\u1eadp FOV mong mu\u1ed1n',
            phEnterOrResult: 'Nh\u1eadp ho\u1eb7c nh\u1eadn k\u1ebft qu\u1ea3',
            phEnterPassword: 'Nh\u1eadp m\u1eadt kh\u1ea9u',
            phFullName: 'Nh\u1eadp h\u1ecd v\u00e0 t\u00ean',
            phImagePath: 'images/camera/ten-file.jpg ho\u1eb7c https://...',
            phLogFilter: 'L\u1ecdc theo t\u00ean, email, chi ti\u1ebft...',
            phMin6: 'T\u1ed1i thi\u1ec3u 6 k\u00fd t\u1ef1',
            phNameEngineer: 'Nh\u1eadp h\u1ecd t\u00ean k\u1ef9 s\u01b0',
            phNewPassword: 'Nh\u1eadp m\u1eadt kh\u1ea9u m\u1edbi',
            phRepeatNewPassword: 'Nh\u1eadp l\u1ea1i m\u1eadt kh\u1ea9u m\u1edbi',
            phRepeatPassword: 'Nh\u1eadp l\u1ea1i m\u1eadt kh\u1ea9u',
            phResult: 'K\u1ebft qu\u1ea3',
            phSearchCamera: '-- T\u00ecm Camera --',
            phSearchLens: '-- T\u00ecm \u1ed0ng k\u00ednh --',
            phSearchTeleLens: '-- T\u00ecm \u1ed0ng k\u00ednh Tele --',
            phUsernameEg: 'VD: admin',
            previewAcc: '\u0110\u1ed9 ch\u00ednh x\u00e1c',
            previewFov: 'Tr\u01b0\u1eddng nh\u00ecn (FOV)',
            previewLwd: 'A \u2013 Kho\u1ea3ng c\u00e1ch \u0111\u00e8n (LWD)',
            previewOpenTab: 'M\u1edf trong tab m\u1edbi',
            previewRedownload: 'T\u1ea3i l\u1ea1i (PNG)',
            previewSubtitle: 'Hi\u1ec3n th\u1ecb \u1ea3nh concept 3D \u0111\u00e3 xu\u1ea5t, k\u00e8m \u0111\u1ea7y \u0111\u1ee7 ch\u00fa th\u00edch WD & LWD',
            previewTitle: 'XEM TR\u01af\u1edaC \u1ea2NH CONCEPT \u0110\u00c3 T\u1ea2I',
            previewWd: 'B \u2013 Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD)',
            pwdChangeSubtitle: 'C\u1eadp nh\u1eadt m\u1eadt kh\u1ea9u t\u00e0i kho\u1ea3n hi\u1ec7n t\u1ea1i',
            pwdChangeTitle: '\u0110\u1ed5i m\u1eadt kh\u1ea9u',
            pwdConfirmNew: 'X\u00e1c nh\u1eadn m\u1eadt kh\u1ea9u m\u1edbi',
            pwdCurrent: 'M\u1eadt kh\u1ea9u hi\u1ec7n t\u1ea1i',
            pwdNew: 'M\u1eadt kh\u1ea9u m\u1edbi (t\u1ed1i thi\u1ec3u 6 k\u00fd t\u1ef1)',
            pwdSave: 'L\u01b0u m\u1eadt kh\u1ea9u m\u1edbi',
            quickSearch: 'T\u00ecm nhanh',
            recFindBtn: 'T\u00ecm 2 c\u1ea5u h\u00ecnh ph\u00f9 h\u1ee3p',
            recHint: 'G\u1ee3i \u00fd s\u1ebd hi\u1ec7n \u1edf \u0111\u00e2y theo y\u00eau c\u1ea7u b\u1ea1n nh\u1eadp',
            recPrompt: 'Nh\u1eadp WD, FOV v\u00e0 \u0111\u1ed9 ch\u00ednh x\u00e1c \u0111\u1ec3 xem g\u1ee3i \u00fd',
            recTitle: 'G\u1ee3i \u00fd c\u1ea5u h\u00ecnh ph\u1ea7n c\u1ee9ng',
            recWdOffFmt: 'WD th\u1ef1c t\u1ebf l\u1ec7ch {0}% so v\u1edbi WD b\u1ea1n y\u00eau c\u1ea7u \u2014 ki\u1ec3m tra l\u1ea1i kho\u1ea3ng l\u1eafp \u0111\u1eb7t.',
            recVariants: 'Bi\u1ebfn th\u1ec3 c\u00f9ng th\u00f4ng s\u1ed1',
            roleGuest: 'Kh\u00e1ch',
            roleLocked: 'B\u1ecb kh\u00f3a',
            roleUnlocked: '\u0110\u00e3 m\u1edf kh\u00f3a',
            searchGeneric: 'T\u00ecm ki\u1ebfm...',
            searchLenses: 'T\u00ecm ki\u1ebfm \u1ed1ng k\u00ednh...',
            searchPlaceholder: 'T\u00ecm ki\u1ebfm camera...',
            searchTools: 'T\u00ecm ki\u1ebfm c\u00f4ng c\u1ee5...',
            showingLabel: 'Hi\u1ec3n th\u1ecb',
            sim3dAnnTitle: 'Ch\u00fa th\u00edch \u0111o WD & LWD',
            sim3dControls: '\u0110i\u1ec1u khi\u1ec3n \u0111\u00e8n & ph\u00f4i',
            sim3dExport: 'Xu\u1ea5t \u1ea3nh 3D (PNG)',
            sim3dGap: 'Kho\u1ea3ng h\u1edf tr\u00ean \u2194 d\u01b0\u1edbi',
            sim3dLedBlue: 'LED lam (470nm)',
            sim3dLedGreen: 'LED l\u1ee5c (525nm)',
            sim3dLedRed: 'LED \u0111\u1ecf (630nm)',
            sim3dLedWhite: 'LED tr\u1eafng (6500K)',
            sim3dLedYellow: 'LED v\u00e0ng (590nm)',
            sim3dLensFa: '\u1ed0ng k\u00ednh FA ti\u00eau chu\u1ea9n',
            sim3dLensSeries: 'D\u00f2ng \u1ed1ng k\u00ednh',
            sim3dLensTele: '\u1ed0ng k\u00ednh Telecentric',
            sim3dLight2Color: 'M\u00e0u \u0111\u00e8n 2 (d\u01b0\u1edbi)',
            sim3dLight2Type: 'Lo\u1ea1i \u0111\u00e8n 2 (d\u01b0\u1edbi)',
            sim3dLightBacklight: '\u0110\u00e8n n\u1ec1n',
            sim3dLightBar: '\u0110\u00e8n thanh (hai b\u00ean)',
            sim3dLightCoaxial: '\u0110\u00e8n \u0111\u1ed3ng tr\u1ee5c',
            sim3dLightDome: '\u0110\u00e8n v\u00f2m khu\u1ebfch t\u00e1n',
            sim3dLightRing: '\u0110\u00e8n v\u00f2ng (g\u00f3c nghi\u00eang)',
            sim3dLightRingFlat: '\u0110\u00e8n v\u00f2ng ph\u1eb3ng',
            sim3dLightSquare: '\u0110\u00e8n vu\u00f4ng 4 thanh (BA4)',
            sim3dLightPanelHole: '\u0110\u00e8n Panel Light (C\u00f3 l\u1ed7 gi\u1eefa)',
            sim3dLightType: 'Lo\u1ea1i ngu\u1ed3n s\u00e1ng',
            sim3dLwdDesc: 'T\u1eeb m\u1eb7t \u0111\u00e8n t\u1edbi ph\u00f4i',
            sim3dLwdInput: 'A \u2013 Kho\u1ea3ng c\u00e1ch \u0111\u00e8n (LWD - mm)',
            sim3dLwd2Input: 'A2 \u2013 Kho\u1ea3ng c\u00e1ch \u0111\u00e8n 2 (LWD 2 - mm)',
            sim3dLwdLbl: 'A \u2013 Kho\u1ea3ng c\u00e1ch \u0111\u00e8n (LWD):',
            sim3dMoveTipA: 'M\u1eb9o: ch\u1ecdn "\u0110\u00e8n 1 \u2013 Tr\u00ean" ho\u1eb7c "\u0110\u00e8n 2 \u2013 D\u01b0\u1edbi" \u1edf',
            sim3dMoveTipB: '(ho\u1eb7c b\u1ea5m v\u00e0o \u0111\u00e8n trong 3D) \u0111\u1ec3 di chuy\u1ec3n t\u1eebng \u0111\u00e8n ri\u00eang.',
            sim3dNumLights: 'S\u1ed1 l\u01b0\u1ee3ng \u0111\u00e8n',
            sim3dOffsetX: 'D\u1ecbch ngang (X):',
            sim3dOffsetY: 'D\u1ecbch theo chi\u1ec1u cao (Y):',
            sim3dOffsetZ: 'D\u1ecbch theo chi\u1ec1u s\u00e2u (Z):',
            sim3dOneLight: '1 \u0111\u00e8n',
            sim3dReset: '\u0110\u1eb7t l\u1ea1i',
            sim3dRotY: 'Xoay quanh tr\u1ee5c Y:',
            sim3dScale: 'T\u1ec9 l\u1ec7 \u0111\u1ed1i t\u01b0\u1ee3ng (k\u00edch th\u01b0\u1edbc):',
            sim3dSelectedLbl: '\u0110ang ch\u1ecdn:',
            sim3dShow: 'Hi\u1ec7n',
            sim3dShowCone: 'Ch\u00f3p tia quang & m\u1eb7t ph\u1eb3ng FOV',
            sim3dShowGizmo: 'Gizmo \u0111i\u1ec1u h\u01b0\u1edbng 3D (RGB)',
            sim3dShowRulers: 'Th\u01b0\u1edbc \u0111o bao (WD, FOV, Ext)',
            sim3dSpecAcc: '\u0110\u1ed9 ch\u00ednh x\u00e1c:',
            sim3dSpecExt: 'V\u00f2ng n\u1ed1i:',
            sim3dSpecFov: 'Tr\u01b0\u1eddng nh\u00ecn:',
            sim3dSpecLens: '\u1ed0ng k\u00ednh:',
            sim3dSpecSensor: 'C\u1ea3m bi\u1ebfn:',
            sim3dSpecTitle: 'Th\u00f4ng s\u1ed1 c\u1ea5u h\u00ecnh',
            sim3dSpecWd: 'Kho\u1ea3ng c\u00e1ch:',
            sim3dStudioIllum: '\u0110\u1ed9 s\u00e1ng studio',
            sim3dSubtitle: 'D\u00e0n 3D t\u01b0\u01a1ng t\u00e1c: Camera + \u1ed0ng k\u00ednh + V\u00f2ng n\u1ed1i + \u0110\u00e8n + Ch\u00f3p FOV',
            sim3dSwap: '\u0110\u1ed5i ch\u1ed7 tr\u00ean / d\u01b0\u1edbi',
            sim3dTargetCamera: 'C\u1ee5m Camera & \u1ed0ng k\u00ednh',
            sim3dTargetLight1: 'C\u1ee5m \u0111\u00e8n',
            sim3dTargetLight2: '\u0110\u00e8n 2 \u2013 D\u01b0\u1edbi',
            sim3dTargetWorkpiece: 'Ph\u00f4i / S\u1ea3n ph\u1ea9m',
            sim3dTheme: 'Ch\u1ee7 \u0111\u1ec1 m\u00f4i tr\u01b0\u1eddng 3D',
            sim3dThemeCyber: 'T\u1ed1i ki\u1ec3u Cyber',
            sim3dThemeNeutral: 'Studio trung t\u00ednh',
            sim3dThemeWhite: 'Tr\u1eafng s\u1ea1ch',
            sim3dTitle: 'M\u00d4 PH\u1eceNG 3D CONCEPT',
            sim3dTransformTarget: '\u0110\u1ed1i t\u01b0\u1ee3ng bi\u1ebfn \u0111\u1ed5i',
            sim3dTransformTitle: 'Bi\u1ebfn \u0111\u1ed5i \u0111\u1ed1i t\u01b0\u1ee3ng 3D & Gizmo',
            sim3dTwoLights: '2 \u0111\u00e8n (tr\u00ean / d\u01b0\u1edbi)',
            sim3dUpdateLabels: 'C\u1eadp nh\u1eadt nh\u00e3n \u0111o',
            sim3dViewFront: 'Nh\u00ecn t\u1eeb tr\u01b0\u1edbc',
            sim3dViewIso: 'G\u00f3c nghi\u00eang 3D',
            sim3dViewSide: 'Nh\u00ecn t\u1eeb b\u00ean',
            sim3dViewTop: 'Nh\u00ecn t\u1eeb tr\u00ean',
            sim3dWavelength: 'B\u01b0\u1edbc s\u00f3ng & m\u00e0u',
            sim3dWdDesc: 'T\u1eeb m\u1eb7t \u1ed1ng k\u00ednh t\u1edbi ph\u00f4i',
            sim3dWdInput: 'B \u2013 Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD - mm)',
            sim3dWdLbl: 'B \u2013 Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c (WD):',
            sim3dWorkpiece: 'Ph\u00f4i s\u1ea3n ph\u1ea9m',
            sim3dWpBottle: 'Chai / l\u1ecd',
            sim3dWpCnc: 'Kh\u1ed1i kim lo\u1ea1i CNC',
            sim3dWpGrid: 'B\u1ea3ng hi\u1ec7u chu\u1ea9n',
            sim3dWpPcb: 'Bo m\u1ea1ch PCB',
            spectrumVisible: '\u00e1nh s\u00e1ng kh\u1ea3 ki\u1ebfn',
            statCameras: 'Camera',
            statLenses: 'Lens',
            statusActive: 'Ho\u1ea1t \u0111\u1ed9ng',
            statusLocked: 'B\u1ecb kh\u00f3a',
            tagPending: 'Ch\u1edd duy\u1ec7t',
            teleCalcBtn: 'T\u00ednh to\u00e1n',
            teleCalcMode: 'Ch\u1ebf \u0111\u1ed9 t\u00ednh',
            teleCameraType: 'Lo\u1ea1i camera',
            teleFormula: 'FOV = K\u00edch th\u01b0\u1edbc c\u1ea3m bi\u1ebfn / \u0110\u1ed9 ph\u00f3ng \u0111\u1ea1i',
            teleLensParams: 'Th\u00f4ng s\u1ed1 \u1ed1ng k\u00ednh Telecentric',
            teleLensType: 'Lo\u1ea1i \u1ed1ng k\u00ednh',
            teleLensesTab: '\u1ed0ng k\u00ednh Telecentric',
            teleMagnification: '\u0110\u1ed9 ph\u00f3ng \u0111\u1ea1i (\u03b2)',
            teleRecFindBtn: 'T\u00ecm 2 c\u1ea5u h\u00ecnh Telecentric',
            teleRecPrompt: 'Nh\u1eadp FOV v\u00e0 \u0111\u1ed9 ch\u00ednh x\u00e1c \u0111\u1ec3 xem g\u1ee3i \u00fd Telecentric',
            teleRecTitle: 'G\u1ee3i \u00fd c\u1ea5u h\u00ecnh Telecentric',
            teleSensorSize: 'K\u00edch th\u01b0\u1edbc c\u1ea3m bi\u1ebfn (W\u00d7H)',
            teleWorkingDistance: 'Kho\u1ea3ng c\u00e1ch l\u00e0m vi\u1ec7c',
            themeDark: 'T\u1ed1i \u00b7 Dark',
            themeLight: 'S\u00e1ng \u00b7 Light',
            themeMidnight: 'T\u1ed1i s\u00e2u \u00b7 Midnight',
            themeMode: 'Giao Di\u1ec7n',
            themeOcean: 'Xanh k\u1ef9 thu\u1eadt \u00b7 Ocean',
            themeSystem: 'Theo m\u00e1y \u00b7 System',
            themeWarm: 'D\u1ecbu m\u1eaft \u00b7 Warm',
            toastNoSensorDimsFmt: 'Camera {0} ch\u01b0a c\u00f3 k\u00edch th\u01b0\u1edbc c\u1ea3m bi\u1ebfn W \u00d7 H. H\u00e3y b\u1ed5 sung trong m\u1ee5c S\u1eeda camera.',
            toastNoSensorFovFmt: 'Camera {0} ch\u01b0a c\u00f3 k\u00edch th\u01b0\u1edbc c\u1ea3m bi\u1ebfn \u2014 kh\u00f4ng t\u00ednh \u0111\u01b0\u1ee3c FOV.',
            toastSpectrumBlockFmt: 'Kh\u00f4ng gh\u00e9p \u0111\u01b0\u1ee3c: \u1ed1ng k\u00ednh {0} d\u00f9ng cho {1}, c\u00f2n camera {2} l\u00e0 {3}.',
            toastSpectrumDropFmt: '{0} l\u00e0 \u1ed1ng k\u00ednh {1}, kh\u00f4ng d\u00f9ng \u0111\u01b0\u1ee3c v\u1edbi camera {2} \u2014 \u0111\u00e3 b\u1ecf ch\u1ecdn.',
            toastStorageFull: 'Kh\u00f4ng l\u01b0u \u0111\u01b0\u1ee3c: b\u1ed9 nh\u1edb tr\u00ecnh duy\u1ec7t \u0111\u00e3 \u0111\u1ea7y. H\u00e3y x\u00f3a b\u1edbt \u1ea3nh \u0111\u00e3 t\u1ea3i l\u00ean.',
            toastTelePairFmt: '\u1ed0ng k\u00ednh {0} ({1}) kh\u00f4ng gh\u00e9p \u0111\u01b0\u1ee3c v\u1edbi camera {2} ({3}).',
            ttAccuracyRule: 'Quy \u01b0\u1edbc c\u1ee7a app: \u0111\u1ed9 ch\u00ednh x\u00e1c \u0111o \u0111\u01b0\u1ee3c = 3 \u00d7 k\u00edch th\u01b0\u1edbc 1 pixel (c\u1ea7n t\u1ed1i thi\u1ec3u 3 px \u0111\u1ec3 ph\u00e1t hi\u1ec7n \u1ed5n \u0111\u1ecbnh m\u1ed9t c\u1ea1nh/\u0111\u1eb7c tr\u01b0ng).',
            ttClearLog: 'X\u00f3a to\u00e0n b\u1ed9 l\u1ecbch s\u1eed',
            ttDeleteUser: 'X\u00f3a t\u00e0i kho\u1ea3n',
            ttEditUser: 'S\u1eeda t\u00ean / Email / M\u1eadt kh\u1ea9u',
            ttExportLogCsv: 'Xu\u1ea5t l\u1ecbch s\u1eed ra CSV',
            ttGizmoRotate: 'Xoay (Rotate)',
            ttGizmoScale: 'T\u1ec9 l\u1ec7 / K\u00edch th\u01b0\u1edbc (Scale)',
            ttGizmoToggle: 'B\u1eadt/t\u1eaft gizmo \u0111i\u1ec1u h\u01b0\u1edbng RGB',
            ttGizmoTranslate: 'Di chuy\u1ec3n (Translate)',
            ttLightBacklight: '\u0110\u00e8n n\u1ec1n \u2014 \u0111o k\u00edch th\u01b0\u1edbc, soi l\u1ed7, bi\u00ean d\u1ea1ng ngo\u00e0i',
            ttLightBar1: 'M\u1ed9t thanh LED chi\u1ebfu xi\u00ean t\u1eeb m\u1ed9t ph\u00eda \u2014 b\u00f3ng \u0111\u1ed5 m\u1ea1nh, n\u1ed5i v\u00e2n v\u00e0 chi\u1ec1u cao',
            ttLightBar2: 'Hai thanh LED \u0111\u1ed1i x\u1ee9ng hai b\u00ean \u2014 v\u1eabn xi\u00ean nh\u01b0ng h\u1ebft v\u00f9ng t\u1ed1i m\u1ed9t ph\u00eda',
            ttLightBarSquare: 'B\u1ed1n thanh LED gh\u00e9p vu\u00f4ng quanh v\u1eadt \u2014 chi\u1ebfu xi\u00ean \u0111\u1ec1u t\u1eeb b\u1ed1n ph\u00eda',
            ttLightCoaxial: '\u0110\u00e8n \u0111\u1ed3ng tr\u1ee5c qua k\u00ednh b\u00e1n m\u1ea1 \u2014 b\u1ec1 m\u1eb7t g\u01b0\u01a1ng, kh\u1eafc laser, m\u00e3 v\u1ea1ch b\u00f3ng',
            ttLightDome: '\u0110\u00e8n v\u00f2m khu\u1ebfch t\u00e1n \u2014 b\u1ec1 m\u1eb7t cong, b\u00f3ng, ph\u1ea3n x\u1ea1 m\u1ea1nh',
            ttLightNone: '\u00c1nh s\u00e1ng ph\u00f2ng th\u00f4ng th\u01b0\u1eddng \u2014 ch\u1ec9 d\u00f9ng l\u00e0m m\u1ed1c so s\u00e1nh',
            ttLightRing45: 'V\u00f2ng LED nghi\u00eang 45\u00b0 \u2014 v\u1eeba s\u00e1ng \u0111\u1ec1u v\u1eeba l\u00e0m n\u1ed5i bi\u00ean d\u1ea1ng',
            ttLightRingFlat: 'V\u00f2ng LED chi\u1ebfu th\u1eb3ng xu\u1ed1ng (0\u00b0 so v\u1edbi tr\u1ee5c quang) \u2014 ki\u1ec3m tra t\u1ed5ng qu\u00e1t',
            ttLightRingLow: 'V\u00f2ng LED g\u00f3c th\u1ea5p 90\u00b0 (chi\u1ebfu s\u01b0\u1ee3t m\u1eb7t v\u1eadt) \u2014 v\u1ebft x\u01b0\u1edbc, g\u1edd n\u1ed5i, ch\u1eef d\u1eadp',
            ttNeedsApproval: 'T\u00ednh n\u0103ng c\u1ea7n Admin ph\u00ea duy\u1ec7t',
            ttQuickSearch: 'T\u00ecm ki\u1ebfm nhanh (Ctrl+K)',
            ttResetCamView: '\u0110\u1eb7t l\u1ea1i g\u00f3c nh\u00ecn camera',
            ttSampleGlossy: 'Linh ki\u1ec7n nh\u1ef1a b\u00f3ng, b\u1ec1 m\u1eb7t cong d\u1ec5 ch\u00f3i',
            ttSampleMech: 'Linh ki\u1ec7n c\u01a1 kh\u00ed \u0111\u1ee5c l\u1ed7, bi\u00ean d\u1ea1ng r\u0103ng c\u01b0a',
            ttSampleMetal: 'T\u1ea5m kim lo\u1ea1i b\u00f3ng, c\u00f3 v\u1ebft x\u01b0\u1edbc v\u00e0 m\u00e3 kh\u1eafc laser',
            ttSamplePcb: 'Bo m\u1ea1ch: n\u1ec1n xanh nh\u00e1m, chip IC, m\u1ed1i h\u00e0n thi\u1ebfc b\u00f3ng',
            ttSettings: 'C\u00e0i \u0111\u1eb7t (Admin)',
            ttTheme: 'Giao di\u1ec7n / Theme',
            ttToggleSidebar: 'Thu g\u1ecdn / M\u1edf r\u1ed9ng menu b\u00ean tr\u00e1i',
            ttWlBlue: 'LED lam 470 nm',
            ttWlGreen: 'LED l\u1ee5c 525 nm',
            ttWlRed: 'LED \u0111\u1ecf 630 nm',
            ttWlWhite: 'LED tr\u1eafng 6500K',
            userEditEmail: 'Email',
            userEditResetHint: '(\u0111\u1ec3 tr\u1ed1ng n\u1ebfu gi\u1eef nguy\u00ean)',
            userEditResetPwd: '\u0110\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u m\u1edbi',
            userEditSave: 'L\u01b0u thay \u0111\u1ed5i',
            userEditSubtitle: 'C\u1eadp nh\u1eadt t\u00ean hi\u1ec3n th\u1ecb, t\u00ean \u0111\u0103ng nh\u1eadp ho\u1eb7c email',
            userEditTitle: 'Ch\u1ec9nh s\u1eeda t\u00e0i kho\u1ea3n',
            userEditUsername: 'T\u00ean \u0111\u0103ng nh\u1eadp',
            usersColAccount: 'T\u00e0i kho\u1ea3n / Email',
            usersColCalc: 'T\u00ednh To\u00e1n',
            usersColCrud: 'Th\u00eam/S\u1eeda/X\u00f3a',
            usersColExt: 'V\u00f2ng N\u1ed1i (EXT)',
            usersColLab: 'Ph\u00f2ng Th\u1eed',
            usersColRole: 'Vai tr\u00f2',
            usersColStatus: 'Tr\u1ea1ng th\u00e1i',
            usersEmpty: 'Kh\u00f4ng c\u00f3 t\u00e0i kho\u1ea3n n\u00e0o',
            usersEmptyFiltered: 'Kh\u00f4ng c\u00f3 t\u00e0i kho\u1ea3n n\u00e0o trong b\u1ed9 l\u1ecdc n\u00e0y.',
            usersFilterAll: 'T\u1ea5t c\u1ea3',
            usersFilterLocked: 'B\u1ecb kh\u00f3a',
            usersFilterPending: 'Ch\u1edd duy\u1ec7t',
            usersFilterUnlocked: '\u0110\u00e3 m\u1edf kh\u00f3a',
            usersPageSubtitle: 'Ph\u00ea duy\u1ec7t y\u00eau c\u1ea7u m\u1edf quy\u1ec1n, b\u1eadt/t\u1eaft quy\u1ec1n theo ph\u00e2n h\u1ec7 v\u00e0 theo d\u00f5i l\u1ecbch s\u1eed truy c\u1eadp',
            usersPageTitle: 'Qu\u1ea3n L\u00fd T\u00e0i Kho\u1ea3n & Ph\u00e2n Quy\u1ec1n',
            usersTabList: 'Danh s\u00e1ch t\u00e0i kho\u1ea3n',
            usersTabLog: 'L\u1ecbch s\u1eed truy c\u1eadp'
        }
    };
    const selectedCameraModels = new Set();

    function getCameraDimensions(cam) {
        if (cam.dimensions) return cam.dimensions;
        // 51 of the 398 catalogue rows carry no `dimensions` - mostly the 'V4'/'V5'
        // reruns of a camera whose fully specified sibling sits a line or two away.
        // The nominal-format map is a last resort only: for the MV-CS200 (5472 px of
        // 2.4 um = 13.13 mm) it answers 12.80 mm, and that 2.5% error was enough to
        // hand the stub row a better match score than the real camera. Inherit from a
        // sibling with the same pixel grid and the same sensor format first.
        const twin = cameraData.find(c => c !== cam && c.dimensions
            && c.resolution === cam.resolution && c.sensorSize === cam.sensorSize);
        if (twin) return twin.dimensions;
        return sensorDimensionsMap[cam.sensorSize] || 'N/A';
    }

    function getCameraPixelSizeNumber(cam) {
        if (cam.pixelSize !== undefined && cam.pixelSize !== null && String(cam.pixelSize).trim() !== '') {
            const parsed = parseFloat(String(cam.pixelSize).replace(/[^\d.]/g, ''));
            if (!isNaN(parsed) && parsed > 0) return parsed;
        }
        const dims = getCameraDimensions(cam);
        if (!dims || dims === 'N/A' || !cam.resolution) return null;
        const dimParts = dims.split(/[×xX]/).map(s => parseFloat(s.trim()));
        const resParts = cam.resolution.split(/[×xX]/).map(s => parseFloat(s.trim()));
        if (dimParts[0] > 0 && resParts[0] > 0) {
            return (dimParts[0] * 1000) / resParts[0];
        }
        return null;
    }

    function getCameraPixelSizeLabel(cam) {
        const px = getCameraPixelSizeNumber(cam);
        return px ? `${px.toFixed(2)} µm` : '—';
    }

    function getCameraInterface(cam) {
        if (cam.interface && cam.interface.trim()) return cam.interface.trim();
        const m = (cam.model || '').toUpperCase();
        if (/(10G|-\d+(T|F)[MC]|10GM)/.test(m)) return '10GigE';
        if (/(CXP|-\d+(X|C|Y|V)[MC])/.test(m)) return 'CXP';
        if (/(\d+U[MC]|USB|U3|-\d+U)/.test(m) || /\d+u[mc]\b/i.test(cam.model || '')) return 'USB3';
        if (/(\d+G[MCN]|GIGE|^IS|^CIC|^DM)/.test(m) || /\d+g[mc]\b/i.test(cam.model || '')) return 'GigE';
        return 'GigE';
    }

    function getCameraMount(cam) {
        if (cam.mount && cam.mount.trim()) return cam.mount.trim();
        const m = (cam.model || '').toUpperCase();
        const s = (cam.sensorSize || '').toLowerCase();
        if (m.includes('M72')) return 'M72';
        if (m.includes('M58')) return 'M58';
        if (m.includes('M42')) return 'M42';
        if (m.includes('-F-') || s.includes('full frame') || s.includes('aps-c') || s.includes('aps-h') || s.includes('large format') || s.includes('medium format')) return 'F-Mount';
        return 'C-Mount';
    }

    function getCameraFpsShutter(cam) {
        if (cam.fpsShutter && cam.fpsShutter.trim()) return cam.fpsShutter.trim();
        const m = (cam.model || '').toUpperCase();
        if (/CS200|CS120|CS060|IMX178|IMX183/.test(m)) return 'Rolling';
        return 'Global';
    }

    function updateSidebarDataCounts() {
        const camCountEl = document.getElementById('sidebar-cam-count');
        const lensCountEl = document.getElementById('sidebar-lens-count');
        if (camCountEl) camCountEl.textContent = cameraData.length;
        if (lensCountEl) lensCountEl.textContent = lensData.length + teleLensData.length;
    }

    function updateBulkCameraActions() {
        const editBtn = document.getElementById('edit-camera-btn');
        const delBtn = document.getElementById('delete-camera-btn');
        const editLabel = document.getElementById('bulk-edit-label');
        const delLabel = document.getElementById('bulk-delete-label');
        const count = selectedCameraModels.size;
        const isVi = (typeof currentLang !== 'undefined' ? currentLang : 'vi') === 'vi';

        if (editBtn) {
            editBtn.classList.toggle('visible', count === 1);
            if (editLabel) editLabel.textContent = isVi ? 'Sửa (1)' : 'Edit (1)';
        }
        if (delBtn) {
            delBtn.classList.toggle('visible', count >= 1);
            if (delLabel) delLabel.textContent = isVi ? `Xóa (${count})` : `Delete (${count})`;
        }

        if (cameraSelectAll) {
            const visibleCheckboxes = Array.from(document.querySelectorAll('#camera-tbody .camera-row-cb'));
            const checkedCount = visibleCheckboxes.filter(cb => cb.checked).length;
            cameraSelectAll.checked = visibleCheckboxes.length > 0 && checkedCount === visibleCheckboxes.length;
            cameraSelectAll.indeterminate = checkedCount > 0 && checkedCount < visibleCheckboxes.length;
        }
    }

    if (cameraSelectAll) {
        cameraSelectAll.addEventListener('change', () => {
            const checked = cameraSelectAll.checked;
            document.querySelectorAll('#camera-tbody .camera-row-cb').forEach(cb => {
                cb.checked = checked;
                const model = cb.dataset.model;
                if (checked) selectedCameraModels.add(model);
                else selectedCameraModels.delete(model);
                const rowEl = cb.closest('tr');
                if (rowEl) rowEl.classList.toggle('selected-row', checked);
            });
            updateBulkCameraActions();
        });
    }

    function useCameraInCalculator(cam) {
        if (!cam) return;
        if (!canAccessModule(currentUser, 'analytics')) {
            showLockedModuleModal('analytics');
            return;
        }
        const dimensions = getCameraDimensions(cam);
        const pixelUm = getCameraPixelSizeNumber(cam);
        const pixelLabel = getCameraPixelSizeLabel(cam);

        switchTab('analytics');
        if (currentUser) {
            logUserActivity('calc', 'analytics', trf('logPickCameraFmt', cam.model));
        }

        const faCamInput = document.getElementById('calc-camera-type');
        const faSensorInput = document.getElementById('calc-sensor-size');
        const faPixelInput = document.getElementById('calc-pixel-size');
        const specBar = document.getElementById('calc-camera-spec-bar');
        const specRes = document.getElementById('calc-spec-res');
        const specPixel = document.getElementById('calc-spec-pixel');

        if (faCamInput) {
            faCamInput.value = cam.model;
            faCamInput.dataset.currentRes = cam.resolution || '';
        }
        if (faSensorInput) {
            faSensorInput.value = dimensions;
        }
        if (faPixelInput && pixelUm) {
            faPixelInput.value = (pixelUm / 1000).toFixed(4);
        }
        if (specBar) {
            specBar.classList.add('active');
            if (specRes) specRes.textContent = cam.resolution || '—';
            if (specPixel) specPixel.textContent = pixelLabel;
        }

        // Sync FA selected camera MP & lens compatibility if defined
        if (cam.resolution) {
            const resParts = cam.resolution.split(/[×xX]/).map(s => parseInt(s.trim(), 10));
            if (resParts[0] && resParts[1] && typeof faSelectedCameraMP !== 'undefined') {
                faSelectedCameraMP = (resParts[0] * resParts[1]) / 1000000;
                const calcLensInput = document.getElementById('calc-lens-type');
                if (calcLensInput && calcLensInput.value && typeof isLensCompatibleWithCameraMP === 'function') {
                    const currentLens = lensData.find(l => l.model === calcLensInput.value);
                    if (currentLens && !isLensCompatibleWithCameraMP(currentLens, faSelectedCameraMP)) {
                        calcLensInput.value = '';
                        const flEl = document.getElementById('calc-focal-length');
                        const imgEl = document.getElementById('calc-image-size');
                        if (flEl) flEl.value = '';
                        if (imgEl) imgEl.value = '';
                    }
                }
            }
        }

        // Also prefill Telecentric Calculator camera for convenience
        const teleCamInput = document.getElementById('tele-calc-camera-type');
        const teleSensorInput = document.getElementById('tele-calc-sensor-size');
        if (teleCamInput) {
            teleCamInput.value = cam.model;
            teleCamInput.dataset.currentRes = cam.resolution || '';
        }
        if (teleSensorInput) {
            teleSensorInput.value = dimensions;
        }
        if (typeof teleSelectedCamera !== 'undefined') {
            teleSelectedCamera = cam;
        }
        if (cam.resolution && typeof teleSelectedCameraMP !== 'undefined') {
            const rp = cam.resolution.split(/[×xX]/).map(s => parseInt(s.trim(), 10));
            if (rp[0] && rp[1]) teleSelectedCameraMP = (rp[0] * rp[1]) / 1000000;
        }

        // Highlight pre-filled inputs & scroll to top
        [faCamInput, faSensorInput].forEach(el => {
            if (!el) return;
            el.classList.remove('calc-prefill-pulse');
            void el.offsetWidth;
            el.classList.add('calc-prefill-pulse');
        });
        const tabArea = document.querySelector('.tab-content-area');
        if (tabArea) tabArea.scrollTo({ top: 0, behavior: 'smooth' });
    }

    let cameraSortKey = null;
    let cameraSortDir = null; // 'asc' | 'desc' | null
    let cameraSensorFilterVal = 'all';

    function populateCameraSensorFilter() {
        const sel = document.getElementById('camera-sensor-filter');
        if (!sel) return;
        const prev = sel.value || 'all';
        const uniqueSensors = Array.from(new Set(cameraData.map(c => c.sensorSize).filter(Boolean)));
        sel.innerHTML = `<option value="all">${tr('filterAllSensors')} (${cameraData.length})</option>` +
            uniqueSensors.map(s => `<option value="${s.replace(/"/g, '&quot;')}">${s}</option>`).join('');
        sel.value = uniqueSensors.includes(prev) ? prev : 'all';
        cameraSensorFilterVal = sel.value;
    }

    const cameraSensorFilterEl = document.getElementById('camera-sensor-filter');
    if (cameraSensorFilterEl) {
        cameraSensorFilterEl.addEventListener('change', () => {
            cameraSensorFilterVal = cameraSensorFilterEl.value || 'all';
            currentPage = 1;
            renderTable(currentFilteredData);
        });
    }

    document.querySelectorAll('#camera-table th.sortable-th').forEach(th => {
        th.addEventListener('click', () => {
            const key = th.dataset.sortKey;
            if (cameraSortKey === key) {
                cameraSortDir = cameraSortDir === 'asc' ? 'desc' : (cameraSortDir === 'desc' ? null : 'asc');
                if (!cameraSortDir) cameraSortKey = null;
            } else {
                cameraSortKey = key;
                cameraSortDir = 'asc';
            }
            document.querySelectorAll('#camera-table th.sortable-th').forEach(h => {
                h.classList.remove('sort-asc', 'sort-desc');
                const ind = h.querySelector('.sort-indicator');
                if (ind) ind.textContent = '↕';
            });
            if (cameraSortKey && cameraSortDir) {
                th.classList.add(cameraSortDir === 'asc' ? 'sort-asc' : 'sort-desc');
                const ind = th.querySelector('.sort-indicator');
                if (ind) ind.textContent = cameraSortDir === 'asc' ? '↑' : '↓';
            }
            renderTable(currentFilteredData);
        });
    });

    function getCameraResolutionPixels(cam) {
        if (!cam || !cam.resolution) return 0;
        const p = cam.resolution.split(/[×xX]/).map(s => parseInt(s.trim(), 10));
        return (p[0] > 0 && p[1] > 0) ? p[0] * p[1] : 0;
    }

    function getCameraSensorDiagForSort(cam) {
        const dims = getCameraDimensions(cam);
        if (!dims || dims === 'N/A') return 0;
        const p = dims.split(/[×xX]/).map(s => parseFloat(s.trim()));
        return (p[0] > 0 && p[1] > 0) ? Math.sqrt(p[0] * p[0] + p[1] * p[1]) : 0;
    }

    // Cameras outside the visible band need matching optics: a normal lens blocks UV
    // and a visible-light lens is not corrected for SWIR, so the band is flagged in the table.
    function cameraSpectrumBadge(cam) {
        const sp = (cam && cam.spectrum) ? String(cam.spectrum) : '';
        if (!sp || /^visible$/i.test(sp)) return '';
        const isUV = /UV/i.test(sp);
        const label = isUV ? 'UV' : 'SWIR';
        const title = isUV
            ? 'C\u1ea3m bi\u1ebfn UV (~200-400nm) \u2014 c\u1ea7n \u1ed1ng k\u00ednh th\u1ea1ch anh truy\u1ec1n UV v\u00e0 ngu\u1ed3n s\u00e1ng UV; k\u00ednh th\u01b0\u1eddng ch\u1eb7n h\u1ebft tia UV.'
            : 'C\u1ea3m bi\u1ebfn nh\u1ea1y SWIR (~900-1700nm) \u2014 c\u1ea7n \u1ed1ng k\u00ednh hi\u1ec7u ch\u1ec9nh SWIR; \u1ed1ng k\u00ednh \u00e1nh s\u00e1ng kh\u1ea3 ki\u1ebfn s\u1ebd b\u1ecb l\u1ec7ch ti\u00eau.';
        return `<span class="spectrum-badge" title="${title}">${label}</span>`;
    }

    function renderTable(data) {
        tbody.innerHTML = '';

        // Apply Sensor Size filter + Column Sort without mutating source array
        let viewData = Array.isArray(data) ? [...data] : [];
        if (cameraSensorFilterVal && cameraSensorFilterVal !== 'all') {
            viewData = viewData.filter(c => c.sensorSize === cameraSensorFilterVal);
        }
        if (cameraSortKey && cameraSortDir) {
            const mult = cameraSortDir === 'asc' ? 1 : -1;
            viewData.sort((a, b) => {
                if (cameraSortKey === 'model') return (a.model || '').localeCompare(b.model || '') * mult;
                if (cameraSortKey === 'resolution') return (getCameraResolutionPixels(a) - getCameraResolutionPixels(b)) * mult;
                if (cameraSortKey === 'sensorSize') return (getCameraSensorDiagForSort(a) - getCameraSensorDiagForSort(b)) * mult;
                if (cameraSortKey === 'pixelSize') return ((getCameraPixelSizeNumber(a) || 0) - (getCameraPixelSizeNumber(b) || 0)) * mult;
                if (cameraSortKey === 'shutter') return (a.shutter || '\uffff').localeCompare(b.shutter || '\uffff') * mult;
                return 0;
            });
        }

        const totalPages = Math.ceil(viewData.length / itemsPerPage);
        if (currentPage > totalPages) currentPage = totalPages || 1;

        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const paginatedItems = viewData.slice(start, end);
        const isVi = (typeof currentLang !== 'undefined' ? currentLang : 'vi') === 'vi';
        const calcTooltip = isVi
            ? 'Dùng camera này để tính toán quang học'
            : 'Use this camera for optical calculation';
        const editTooltip = isVi ? 'Sửa Camera' : 'Edit Camera';
        const delTooltip = isVi ? 'Xóa Camera' : 'Delete Camera';

        paginatedItems.forEach((cam, index) => {
            const dimensions = getCameraDimensions(cam);
            const pixelLabel = getCameraPixelSizeLabel(cam);
            const isChecked = selectedCameraModels.has(cam.model);

            const row = document.createElement('tr');
            if (isChecked) row.classList.add('selected-row');
            row.innerHTML = `
                <td class="admin-only-col card-cell-check" style="text-align: center;">
                    <input type="checkbox" class="row-checkbox camera-row-cb" data-model="${cam.model.replace(/"/g, '&quot;')}" ${isChecked ? 'checked' : ''} aria-label="Chọn ${cam.model}">
                </td>
                <td class="numeric card-cell-index"><span class="num-cell">${start + index + 1}</span></td>
                <td class="card-cell-thumb">
                    <span class="lens-thumb lens-thumb--sm${cam.image ? '' : ' is--empty'}" title="${cam.model}">
                        ${cam.image
                            ? `<img class="lens-thumb-img" src="${cam.image}" alt="${cam.model}" loading="lazy"
                                    onerror="this.closest('.lens-thumb').classList.add('is--empty'); this.remove();">`
                            : ''}<i data-lucide="camera" class="lens-thumb-fallback"></i>
                    </span>
                </td>
                <td class="card-cell-model"><span class="model-name font-mono">${cam.model}</span>${cam.colorMode
                    ? `<span class="color-badge color-badge--${cam.colorMode.toLowerCase()}">${cam.colorMode}</span>`
                    : ''}${cameraSpectrumBadge(cam)}</td>
                <td class="numeric card-cell-spec" data-label="Resolution"><span class="num-cell">${cam.resolution || '—'}</span></td>
                <td class="card-cell-badge" data-label="Sensor"><span class="sensor-badge font-mono">${cam.sensorSize || '—'}</span></td>
                <td class="numeric card-cell-spec" data-label="W × H (mm)"><span class="num-cell">${dimensions}</span></td>
                <td class="numeric card-cell-spec" data-label="Pixel Size"><span class="num-cell">${pixelLabel}</span></td>
                <td class="card-cell-spec" data-label="${cam.interface ? 'Interface' : 'Shutter'}">${cam.shutter
                    ? `<span class="shutter-badge shutter-badge--${cam.shutter.toLowerCase()}">${cam.shutter}</span>`
                    : '<span class="spec-muted">—</span>'}${cam.interface ? ` <span class="spec-muted" style="font-size:0.72rem;">${cam.interface}</span>` : ''}</td>
                <td class="card-cell-actions" style="text-align: center;">
                    <div class="row-action-btns">
                        <button type="button" class="row-action-btn row-btn-calc" title="${calcTooltip}" aria-label="${calcTooltip}"><i data-lucide="calculator"></i><span class="mobile-calc-label">${isVi ? 'Tính toán' : 'Calculate'}</span></button>
                        <button type="button" class="row-action-btn row-btn-edit admin-only-btn" title="${editTooltip}" aria-label="${editTooltip}"><i data-lucide="edit-2"></i></button>
                        <button type="button" class="row-action-btn row-btn-delete admin-only-btn" title="${delTooltip}" aria-label="${delTooltip}"><i data-lucide="trash-2"></i></button>
                    </div>
                </td>
            `;
            const cb = row.querySelector('.camera-row-cb');
            if (cb) {
                cb.addEventListener('click', (e) => e.stopPropagation());
                cb.addEventListener('change', () => {
                    if (cb.checked) selectedCameraModels.add(cam.model);
                    else selectedCameraModels.delete(cam.model);
                    row.classList.toggle('selected-row', cb.checked);
                    updateBulkCameraActions();
                });
            }
            row.addEventListener('click', () => {
                const parentTbody = row.parentElement;
                parentTbody.querySelectorAll('tr').forEach(r => {
                    const rcb = r.querySelector('.camera-row-cb');
                    if (!rcb || !rcb.checked) r.classList.remove('selected-row');
                });
                row.classList.add('selected-row');
            });
            const calcBtn = row.querySelector('.row-btn-calc');
            const editBtn = row.querySelector('.row-btn-edit');
            const delBtn = row.querySelector('.row-btn-delete');
            if (calcBtn) calcBtn.addEventListener('click', (e) => { e.stopPropagation(); useCameraInCalculator(cam); });
            if (cam.image) {
                const thumbEl = row.querySelector('.lens-thumb');
                if (thumbEl) thumbEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!thumbEl.classList.contains('is--empty')) openLensImagePreview(cam);
                });
            }
            if (editBtn) editBtn.addEventListener('click', (e) => { e.stopPropagation(); openProductCrudModal('camera', 'edit', cam.model); });
            if (delBtn) delBtn.addEventListener('click', (e) => { e.stopPropagation(); deleteProductByModel('camera', cam.model); });
            tbody.appendChild(row);
        });

        // Mirror the lens catalogs: show the visible range once the list is paged,
        // against the number of rows the current brand tab / filter actually matches.
        showingCount.textContent = viewData.length > itemsPerPage
            ? `${(currentPage - 1) * itemsPerPage + 1}-${Math.min(currentPage * itemsPerPage, viewData.length)}`
            : String(viewData.length);
        totalCount.textContent = viewData.length;
        updateSidebarDataCounts();
        updateBulkCameraActions();
        renderPagination(viewData.length);
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function renderPagination(totalItems) {
        if (!paginationContainer) return;
        paginationContainer.innerHTML = '';
        const totalPages = Math.ceil(totalItems / itemsPerPage);

        if (totalPages <= 1) return;

        const prevBtn = document.createElement('button');
        prevBtn.className = `page-btn ${currentPage === 1 ? 'disabled' : ''}`;
        prevBtn.innerHTML = '<i data-lucide="chevron-left"></i>';
        prevBtn.disabled = currentPage === 1;
        prevBtn.onclick = () => {
            if (currentPage > 1) {
                currentPage--;
                renderTable(currentFilteredData);
            }
        };
        paginationContainer.appendChild(prevBtn);

        // Show max 5 page buttons
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);

        for (let i = startPage; i <= endPage; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.onclick = () => {
                currentPage = i;
                renderTable(currentFilteredData);
            };
            paginationContainer.appendChild(pageBtn);
        }

        const nextBtn = document.createElement('button');
        nextBtn.className = `page-btn ${currentPage === totalPages ? 'disabled' : ''}`;
        nextBtn.innerHTML = '<i data-lucide="chevron-right"></i>';
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.onclick = () => {
            if (currentPage < totalPages) {
                currentPage++;
                renderTable(currentFilteredData);
            }
        };
        paginationContainer.appendChild(nextBtn);
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // Initial render: Filter for HIK by default to match the active tab
    populateCameraSensorFilter();
    currentFilteredData = cameraData.filter(cam => cam.model.startsWith('MV-'));
    renderTable(currentFilteredData);



    // Search functionality
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();

        // Filter Cameras
        currentFilteredData = cameraData.filter(cam =>
            cam.model.toLowerCase().includes(query) ||
            (cam.sensorSize && cam.sensorSize.toLowerCase().includes(query)) ||
            (cam.resolution && cam.resolution.toLowerCase().includes(query)) ||
            (cam.colorMode && cam.colorMode.toLowerCase().includes(query)) ||
            (cam.interface && cam.interface.toLowerCase().includes(query)) ||
            (cam.shutter && cam.shutter.toLowerCase().includes(query)) ||
            (cam.sensor && cam.sensor.toLowerCase().includes(query)) ||
            (cam.series && cam.series.toLowerCase().includes(query)) ||
            (cam.spectrum && cam.spectrum.toLowerCase().includes(query))
        );
        currentPage = 1;
        renderTable(currentFilteredData);

        // A new query restarts both lens catalogs at page 1
        resetLensPage('fa');
        resetLensPage('tele');

        // Filter FA Lenses
        const filteredFALenses = lensData.filter(lens =>
            lens.model.toLowerCase().includes(query) ||
            (lens.brand || '').toLowerCase().includes(query) ||
            (lens.resolution || '').toLowerCase().includes(query) ||
            lens.focalLength.toLowerCase().includes(query) ||
            lens.imageSize.toLowerCase().includes(query)
        );
        renderLensTable(filteredFALenses);

        // Filter Tele Lenses
        const filteredTeleLenses = teleLensData.filter(lens =>
            lens.model.toLowerCase().includes(query) ||
            (lens.brand || '').toLowerCase().includes(query) ||
            lens.sensorSize.toLowerCase().includes(query) ||
            String(getTeleLensMag(lens)).toLowerCase().includes(query) ||
            (lens.spectrum || '').toLowerCase().includes(query) ||
            (lens.resolution || '').toLowerCase().includes(query) ||
            lens.workingDistance.toLowerCase().includes(query)
        );
        renderTeleTable(filteredTeleLenses);
    });

    // =========================================================================
    // MODULE-BASED RBAC & AUTHENTICATION SYSTEM
    // =========================================================================
    const USERS_STORAGE_KEY = 'vision_rbac_users_v1';
    const SESSION_STORAGE_KEY = 'vision_rbac_session_v1';
    const ACCESS_LOGS_STORAGE_KEY = 'vision_rbac_access_logs_v1';
    const MAX_ACCESS_LOGS = 300;

    let isLoggedIn = false;
    let currentUserRole = '';
    let currentUser = null;
    let usersList = [];
    let accessLogs = [];
    let currentAuthMode = 'login';
    let currentUserFilter = 'all';
    let currentLogFilter = 'all';
    let lastLockedModuleId = 'analytics';
    let lastLoggedViewKey = '';
    let lastLoggedViewTs = 0;

    function loadAccessLogs() {
        try {
            const raw = localStorage.getItem(ACCESS_LOGS_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    accessLogs = parsed;
                    return;
                }
            }
        } catch (e) { }
        accessLogs = [];
    }

    function saveAccessLogs() {
        try {
            localStorage.setItem(ACCESS_LOGS_STORAGE_KEY, JSON.stringify(accessLogs.slice(0, MAX_ACCESS_LOGS)));
        } catch (e) { }
    }

    function updateLogsCountBadge() {
        const el = document.getElementById('logs-count-badge');
        if (el) el.textContent = accessLogs.length;
    }

    function logUserActivity(type, moduleId, detail, overrideUser = null) {
        const u = overrideUser || currentUser;
        // Deduplicate rapid repeated view logs for the exact same module within 3s
        if (type === 'view') {
            const now = Date.now();
            const key = `${u ? u.id : 'guest'}::${moduleId}`;
            if (key === lastLoggedViewKey && now - lastLoggedViewTs < 3000) return;
            lastLoggedViewKey = key;
            lastLoggedViewTs = now;
        }

        const entry = {
            id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            timestamp: new Date().toISOString(),
            userId: u ? u.id : 'guest',
            userName: u ? (u.name || u.username) : '',
            userEmail: u ? (u.email || u.username) : '—',
            userRole: u ? u.role : 'guest',
            type,
            module: moduleName || 'Hệ thống',
            detail: detail || ''
        };
        accessLogs.unshift(entry);
        if (accessLogs.length > MAX_ACCESS_LOGS) accessLogs.length = MAX_ACCESS_LOGS;
        saveAccessLogs();
        updateLogsCountBadge();

        // Sync activity log to Neon DB in background when running on server
        if (typeof pushRemoteLog === 'function') {
            pushRemoteLog(entry);
        }

        // Live refresh if Admin is currently viewing the Logs tab
        const logsView = document.getElementById('users-logs-view');
        if (logsView && logsView.style.display !== 'none' && canAccessModule(currentUser, 'users')) {
            renderAccessLogsTable();
        }
    }

    // Synchronous SHA-256 fallback (works identically on file://, http://, https://)
    function sha256Sync(ascii) {
        function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
        const maxWord = Math.pow(2, 32);
        let result = '';
        const words = [];
        const asciiBitLength = ascii.length * 8;
        const hash = [];
        const k = [];
        let primeCounter = 0;
        const isComposite = {};
        for (let candidate = 2; primeCounter < 64; candidate++) {
            if (!isComposite[candidate]) {
                for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
                hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
                k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
            }
        }
        ascii += '\x80';
        while ((ascii.length % 64) - 56) ascii += '\x00';
        for (let i = 0; i < ascii.length; i++) {
            const j = ascii.charCodeAt(i);
            words[i >> 2] |= j << (((3 - i) % 4) * 8);
        }
        words[words.length] = (asciiBitLength / maxWord) | 0;
        words[words.length] = asciiBitLength;
        for (let j = 0; j < words.length;) {
            const w = words.slice(j, (j += 16));
            const oldHash = hash.slice(0);
            for (let i = 0; i < 64; i++) {
                const w15 = w[i - 15], w2 = w[i - 2];
                const a = hash[0], e = hash[4];
                const temp1 = hash[7]
                    + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
                    + ((e & hash[5]) ^ ((~e) & hash[6]))
                    + k[i]
                    + (w[i] = i < 16 ? w[i] : (
                        w[i - 16]
                        + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
                        + w[i - 7]
                        + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
                    ) | 0);
                const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
                    + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
                hash.unshift((temp1 + temp2) | 0);
                hash[4] = (hash[4] + temp1) | 0;
                hash.pop();
            }
            for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
        }
        for (let i = 0; i < 8; i++) {
            for (let j = 3; j + 1; j--) {
                const b = (hash[i] >> (j * 8)) & 255;
                result += (b < 16 ? '0' : '') + b.toString(16);
            }
        }
        return result;
    }

    function hashPassword(plain) {
        return sha256Sync('vs_rbac_salt_2026::' + String(plain));
    }

    function getDefaultUsers() {
        return [
            {
                id: 'usr_admin_default',
                username: 'admin',
                email: 'admin@vision.local',
                name: 'Administrator',
                role: 'admin',
                status: 'active',
                passwordHash: hashPassword('Admin@123'),
                permissions: {
                    catalogRead: true,
                    analytics: true,
                    extCalc: true,
                    visionLab: true,
                    dataCrud: true
                },
                pendingApproval: false,
                requestedModules: [],
                createdAt: new Date().toISOString()
            },
            {
                id: 'usr_free_demo',
                username: 'demo',
                email: 'demo@vision.local',
                // Only used the first time the app seeds its accounts.
                name: tr('demoUserName'),
                role: 'free',
                status: 'active',
                passwordHash: hashPassword('123456'),
                permissions: {
                    catalogRead: true,
                    analytics: false,
                    extCalc: false,
                    visionLab: false,
                    dataCrud: false
                },
                pendingApproval: false,
                requestedModules: [],
                createdAt: new Date().toISOString()
            }
        ];
    }

    function loadUsers() {
        try {
            const raw = localStorage.getItem(USERS_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    usersList = parsed;
                    if (!usersList.some(u => u.role === 'admin')) {
                        usersList.unshift(getDefaultUsers()[0]);
                        saveUsers();
                    }
                    return;
                }
            }
        } catch (e) { }
        usersList = getDefaultUsers();
        saveUsers();
    }

    const AUTH_TOKEN_KEY = 'vision_auth_token';
    let useRemoteDb = typeof window !== 'undefined' && /^https?:$/i.test(window.location.protocol);

    function getAuthToken() {
        try { return localStorage.getItem(AUTH_TOKEN_KEY) || ''; } catch (e) { return ''; }
    }

    function setAuthToken(token) {
        try {
            if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
            else localStorage.removeItem(AUTH_TOKEN_KEY);
        } catch (e) { }
    }

    async function apiCall(path, options = {}) {
        if (!useRemoteDb) return { offline: true };
        const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
        const token = getAuthToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;
        try {
            const res = await fetch(path, { ...options, headers });
            const data = await res.json().catch(() => ({}));
            if (res.status === 503 || res.status === 404) {
                useRemoteDb = false;
                return { offline: true, status: res.status, data };
            }
            return { offline: false, ok: res.ok, status: res.status, data };
        } catch (e) {
            useRemoteDb = false;
            return { offline: true };
        }
    }

    function pushRemoteLog(entry) {
        if (!useRemoteDb) return;
        apiCall('/api/logs', { method: 'POST', body: JSON.stringify(entry) }).catch(() => { });
    }

    async function syncRemoteUsers() {
        if (!useRemoteDb || !currentUser || currentUser.role !== 'admin') return;
        const r = await apiCall('/api/users', { method: 'GET' });
        if (!r.offline && r.ok && Array.isArray(r.data.users)) {
            usersList = r.data.users;
            saveUsers();
            updatePendingBadge();
            if (typeof renderUsersTable === 'function') renderUsersTable();
        }
    }

    async function syncRemoteLogs() {
        if (!useRemoteDb || !currentUser || currentUser.role !== 'admin') return;
        const r = await apiCall('/api/logs', { method: 'GET' });
        if (!r.offline && r.ok && Array.isArray(r.data.logs)) {
            accessLogs = r.data.logs;
            saveAccessLogs();
            updateLogsCountBadge();
            if (typeof renderAccessLogsTable === 'function') renderAccessLogsTable();
        }
    }

    async function syncRemoteSession() {
        if (!useRemoteDb) return;
        const r = await apiCall('/api/auth', { method: 'GET' });
        if (r.offline) return;
        if (r.ok && r.data && r.data.authenticated && r.data.user) {
            currentUser = r.data.user;
            isLoggedIn = true;
            currentUserRole = currentUser.role === 'admin' ? 'Admin' : currentUser.role;
            saveSession(currentUser);
            const idx = usersList.findIndex(u => u.id === currentUser.id);
            if (idx >= 0) usersList[idx] = { ...usersList[idx], ...currentUser };
            else usersList.push(currentUser);
            saveUsers();
            if (typeof updateProtectedTabsUI === 'function') updateProtectedTabsUI();
            if (currentUser.role === 'admin') {
                syncRemoteUsers();
                syncRemoteLogs();
            }
        } else if (r.ok && r.data && !r.data.authenticated && getAuthToken()) {
            setAuthToken(null);
            currentUser = null;
            isLoggedIn = false;
            currentUserRole = '';
            saveSession(null);
            if (typeof updateProtectedTabsUI === 'function') updateProtectedTabsUI();
        }
    }

    async function syncPatchUser(userObj, extra = {}) {
        if (!useRemoteDb) return { offline: true };
        const payload = {
            id: userObj.id,
            name: userObj.name,
            username: userObj.username,
            email: userObj.email,
            role: userObj.role,
            status: userObj.status,
            permissions: userObj.permissions,
            pendingApproval: !!userObj.pendingApproval,
            requestedModules: userObj.requestedModules || [],
            ...extra
        };
        return apiCall('/api/users', { method: 'PATCH', body: JSON.stringify(payload) });
    }

    async function syncDeleteUser(uid) {
        if (!useRemoteDb) return { offline: true };
        return apiCall('/api/users', { method: 'DELETE', body: JSON.stringify({ id: uid }) });
    }

    function saveUsers() {
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(usersList));
    }

    function restoreSession() {
        try {
            const raw = localStorage.getItem(SESSION_STORAGE_KEY);
            if (!raw) return;
            const sess = JSON.parse(raw);
            const found = usersList.find(u => u.id === sess.userId && u.status === 'active');
            if (found) {
                currentUser = found;
                isLoggedIn = true;
                currentUserRole = found.role === 'admin' ? 'Admin' : found.role;
            } else {
                localStorage.removeItem(SESSION_STORAGE_KEY);
            }
        } catch (e) { }
    }

    function saveSession(user, token = undefined) {
        if (user) {
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ userId: user.id }));
            if (token !== undefined) setAuthToken(token);
        } else {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            setAuthToken(null);
        }
    }

    // Centralized Permission Checks
    function canAccessModule(user, moduleName) {
        if (moduleName === 'cameras' || moduleName === 'lenses') return true;
        if (!user || user.status !== 'active') return false;
        if (user.role === 'admin') return true;
        if (moduleName === 'users') return false;
        const perms = user.permissions || {};
        if (moduleName === 'analytics') return !!perms.analytics;
        if (moduleName === 'ext-calc') return !!perms.extCalc;
        if (moduleName === 'vision-lab') return !!perms.visionLab;
        return false;
    }

    function canPerformAction(user, action) {
        if (!user || user.status !== 'active') return false;
        if (user.role === 'admin') return true;
        if (action === 'create' || action === 'edit' || action === 'delete') {
            return !!(user.permissions && user.permissions.dataCrud);
        }
        return false;
    }

    // Expose for auditability / debugging
    window.canAccessModule = canAccessModule;
    window.canPerformAction = canPerformAction;

    loadUsers();
    loadAccessLogs();
    restoreSession();
    updateLogsCountBadge();
    syncRemoteSession();

    const navItems = document.querySelectorAll('.nav-item');
    const tabPanels = document.querySelectorAll('.tab-panel');
    const loginModal = document.getElementById('login-modal');
    const loginTrigger = document.getElementById('user-login-trigger');
    const loginForm = document.getElementById('login-form');
    const closeLoginBtn = document.getElementById('close-login-btn');
    const loginError = document.getElementById('login-error');
    const authSuccess = document.getElementById('auth-success');
    const lockedModal = document.getElementById('locked-module-modal');
    const lockedRequestBtn = document.getElementById('locked-request-access-btn');
    const lockedOpenLoginBtn = document.getElementById('locked-open-login-btn');
    const lockedRequestStatus = document.getElementById('locked-request-status');
    const changePassModal = document.getElementById('change-password-modal');
    const changePassTrigger = document.getElementById('change-pass-trigger');
    const changePassForm = document.getElementById('change-password-form');
    const userAvatarTrigger = document.getElementById('user-avatar-trigger');
    const mobileLoginBtn = document.getElementById('mobile-login-btn');

    // Module ids map to dictionary keys, so the name follows the language switch.
    const MODULE_NAME_KEYS = {
        cameras: 'modCameras', lenses: 'modLenses', analytics: 'modAnalytics',
        'ext-calc': 'modExtCalc', 'vision-lab': 'modVisionLab', users: 'modUsers'
    };
    const moduleName = (id) => MODULE_NAME_KEYS[id] ? tr(MODULE_NAME_KEYS[id]) : id;

    function showLockedModuleModal(moduleId) {
        lastLockedModuleId = moduleId || 'analytics';
        if (!lockedModal) return;
        const titleEl = document.getElementById('locked-modal-title');
        const descEl = document.getElementById('locked-modal-desc');
        const modName = moduleName(moduleId);
        if (titleEl) titleEl.textContent = trf('lockedTitleFmt', modName);
        if (descEl) {
            descEl.textContent = tr('lockedDesc');
        }
        if (lockedRequestStatus) {
            lockedRequestStatus.style.display = 'none';
            lockedRequestStatus.textContent = '';
        }

        if (currentUser && currentUser.status === 'active') {
            if (lockedOpenLoginBtn) lockedOpenLoginBtn.style.display = 'none';
            if (lockedRequestBtn) {
                lockedRequestBtn.style.display = 'inline-flex';
                if (currentUser.pendingApproval) {
                    lockedRequestBtn.disabled = true;
                    lockedRequestBtn.style.opacity = '0.65';
                    if (lockedRequestStatus) {
                        lockedRequestStatus.textContent = tr('lockedPending');
                        lockedRequestStatus.style.display = 'block';
                    }
                } else {
                    lockedRequestBtn.disabled = false;
                    lockedRequestBtn.style.opacity = '1';
                }
            }
        } else {
            if (lockedRequestBtn) lockedRequestBtn.style.display = 'none';
            if (lockedOpenLoginBtn) lockedOpenLoginBtn.style.display = 'inline-flex';
        }

        lockedModal.style.display = 'flex';
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeLockedModuleModal() {
        if (lockedModal) lockedModal.style.display = 'none';
    }

    if (document.getElementById('close-locked-modal-btn')) {
        document.getElementById('close-locked-modal-btn').addEventListener('click', closeLockedModuleModal);
    }
    if (document.getElementById('close-locked-modal-x')) {
        document.getElementById('close-locked-modal-x').addEventListener('click', closeLockedModuleModal);
    }
    if (lockedModal) {
        lockedModal.addEventListener('click', (e) => {
            if (e.target === lockedModal) closeLockedModuleModal();
        });
    }
    if (lockedOpenLoginBtn) {
        lockedOpenLoginBtn.addEventListener('click', () => {
            closeLockedModuleModal();
            openAuthModal('login');
        });
    }
    if (lockedRequestBtn) {
        lockedRequestBtn.addEventListener('click', async () => {
            if (!currentUser) {
                closeLockedModuleModal();
                openAuthModal('login');
                return;
            }
            const r = await apiCall('/api/auth', {
                method: 'POST',
                body: JSON.stringify({ action: 'request-access', moduleId: lastLockedModuleId })
            });
            if (!r.offline && r.ok && r.data.user) {
                currentUser = r.data.user;
            }
            const userRef = usersList.find(u => u.id === currentUser.id);
            if (userRef) {
                userRef.pendingApproval = true;
                userRef.requestedModules = Array.from(new Set([...(userRef.requestedModules || []), lastLockedModuleId]));
                userRef.requestedAt = new Date().toISOString();
                saveUsers();
                currentUser = userRef;
            }
            if (lockedRequestStatus) {
                lockedRequestStatus.textContent = tr('lockedRequestSent');
                lockedRequestStatus.style.display = 'block';
            }
            lockedRequestBtn.disabled = true;
            lockedRequestBtn.style.opacity = '0.65';
            logUserActivity('denied', lastLockedModuleId, tr('logRequestAccess'));
            updateProtectedTabsUI();
        });
    }

    // Hardened route/tab switcher with direct logic-level permission check
    function switchTab(targetTabId, opts = {}) {
        if (!canAccessModule(currentUser, targetTabId)) {
            if (currentUser) {
                logUserActivity('denied', targetTabId, tr('logDeniedAccess'));
            }
            showLockedModuleModal(targetTabId);
            return false;
        }

        const prevPanel = document.querySelector('.tab-panel.active');
        const prevTabId = prevPanel ? prevPanel.id.replace(/^tab-/, '') : 'cameras';

        navItems.forEach(i => i.classList.remove('active'));
        const targetNav = document.querySelector(`.nav-item[data-tab="${targetTabId}"]`);
        if (targetNav) targetNav.classList.add('active');

        tabPanels.forEach(panel => {
            panel.classList.remove('active');
            if (panel.id === `tab-${targetTabId}`) {
                panel.classList.add('active');
            }
        });

        // Sync tab navigation with browser History API (skip when triggered by popstate)
        if (!opts.fromHistory && targetTabId !== prevTabId && typeof window._pushTabHistory === 'function') {
            window._pushTabHistory(targetTabId);
        }

        // A hidden panel measures zero, so the catalog offsets can only be taken
        // once its panel is the one on screen.
        if (targetTabId === 'cameras' || targetTabId === 'lenses') {
            requestAnimationFrame(updateStickyTabsTop);
        }

        if (targetTabId === 'users') {
            renderUsersTable();
            renderAccessLogsTable();
            syncRemoteUsers();
            syncRemoteLogs();
        } else if (currentUser) {
            logUserActivity('view', targetTabId, trf('logOpenedFmt', moduleName(targetTabId)));
        }

        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            const t = (typeof translations !== 'undefined' && translations[currentLang]) ? translations[currentLang] : null;
            if (targetTabId === 'lenses') {
                searchInput.placeholder = t ? t.searchLenses : 'Tìm kiếm ống kính...';
            } else if (targetTabId === 'cameras') {
                searchInput.placeholder = t ? t.searchPlaceholder : 'Tìm kiếm camera...';
            } else if (targetTabId === 'vision-lab') {
                searchInput.placeholder = t ? t.searchTools : 'Tìm kiếm công cụ...';
            } else {
                searchInput.placeholder = t ? t.searchGeneric : 'Tìm kiếm...';
            }
        }

        if (typeof lucide !== 'undefined') lucide.createIcons();
        requestAnimationFrame(updateStickyTabsTop);
        return true;
    }

    // Logic-level capture guard: blocks ALL clicks/submits inside restricted panels if user lacks permission
    ['analytics', 'ext-calc', 'vision-lab', 'users'].forEach(modId => {
        const panel = document.getElementById(`tab-${modId}`);
        if (!panel) return;
        const guardHandler = (e) => {
            if (!canAccessModule(currentUser, modId)) {
                e.stopImmediatePropagation();
                e.preventDefault();
                panel.classList.remove('active');
                switchTab('cameras');
                showLockedModuleModal(modId);
            }
        };
        panel.addEventListener('click', guardHandler, true);
        panel.addEventListener('submit', guardHandler, true);
    });


    // ===== LANGUAGE / I18N SYSTEM =====

    const LANG_FLAGS_SVG = {
        vi: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="22" height="15" style="border-radius: 2px; box-shadow: 0 0 0 1px rgba(255,255,255,0.2);">
                <rect width="30" height="20" fill="#da251d"/>
                <polygon points="15,4 16.76,9.42 22.46,9.42 17.85,12.77 19.61,18.19 15,14.84 10.39,18.19 12.15,12.77 7.54,9.42 13.24,9.42" fill="#ffde00"/>
             </svg>`,
        en: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="22" height="15" style="border-radius: 2px; box-shadow: 0 0 0 1px rgba(255,255,255,0.2);">
                <clipPath id="uk-clip"><rect width="30" height="20"/></clipPath>
                <g clip-path="url(#uk-clip)">
                    <rect width="30" height="20" fill="#012169"/>
                    <path d="M0,0 L30,20 M30,0 L0,20" stroke="#ffffff" stroke-width="4"/>
                    <path d="M0,0 L30,20 M30,0 L0,20" stroke="#c8102e" stroke-width="2"/>
                    <path d="M15,0 V20 M0,10 H30" stroke="#ffffff" stroke-width="6.5"/>
                    <path d="M15,0 V20 M0,10 H30" stroke="#c8102e" stroke-width="3.8"/>
                </g>
             </svg>`
    };

    // One place to ask for a translated string from code that builds UI at
    // runtime. Falls back to the key so a missing entry is visible, not silent.
    function tr(key, fallback) {
        const dict = translations[currentLang] || translations.vi;
        if (dict && dict[key]) return dict[key];
        if (fallback !== undefined) return fallback;
        const vi = translations.vi;
        return (vi && vi[key]) ? vi[key] : key;
    }
    const isEN = () => currentLang === 'en';
    // tr() with {0}, {1}... placeholders filled in order.
    function trf(key) {
        const args = Array.prototype.slice.call(arguments, 1);
        return String(tr(key)).replace(/\{(\d+)\}/g, (m, i) => (args[i] !== undefined ? args[i] : m));
    }

    function setI18nText(el, val) {
        const textNodes = [];
        el.childNodes.forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) textNodes.push(n); });
        if (textNodes.length === 0) {
            if (el.children.length === 0) el.textContent = val;
            else el.appendChild(document.createTextNode(val));
            return;
        }
        const n = textNodes[0];
        // Keep the whitespace that separated the text from a sibling icon.
        const lead = (n.textContent.match(/^\s*/) || [''])[0];
        const tail = (n.textContent.match(/\s*$/) || [''])[0];
        n.textContent = lead + val + tail;
        for (let i = 1; i < textNodes.length; i++) textNodes[i].textContent = '';
    }

    // Panels built by JS re-render themselves when the language changes.
    const langListeners = [];
    function onLanguageChange(fn) { langListeners.push(fn); }

    function updateLanguageUI() {
        const langFlagIcon = document.getElementById('lang-flag-icon');
        if (langFlagIcon) {
            langFlagIcon.innerHTML = LANG_FLAGS_SVG[currentLang] || LANG_FLAGS_SVG.vi;
        }
        const langBtn = document.getElementById('lang-toggle-btn');
        if (langBtn) {
            langBtn.title = currentLang === 'vi'
                ? 'Tiếng Việt (Bấm để chuyển sang English)'
                : 'English (Click to switch to Tiếng Việt)';
        }

        const t = translations[currentLang] || translations.vi;

        // Nav items
        const navCam = document.querySelector('.nav-item[data-tab="cameras"] span');
        const navLens = document.querySelector('.nav-item[data-tab="lenses"] span');
        const navCalc = document.querySelector('.nav-item[data-tab="analytics"] span');
        const navExt = document.querySelector('.nav-item[data-tab="ext-calc"] span');
        const navLab = document.querySelector('.nav-item[data-tab="vision-lab"] span');
        const navUsers = document.querySelector('.nav-item[data-tab="users"] span');

        if (navCam) navCam.textContent = t.navCameras;
        if (navLens) navLens.textContent = t.navLenses;
        if (navCalc) navCalc.textContent = t.navCalc;
        if (navExt) navExt.textContent = t.navExtCalc;
        if (navLab) navLab.textContent = t.navVisionLab;
        if (navUsers) navUsers.textContent = t.navUsers;

        // Declarative elements. Only the element's own text nodes are rewritten,
        // so an icon or a nested <b> inside a button survives the switch.
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (!key || !t[key]) return;
            setI18nText(el, t[key]);
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (key && t[key]) el.placeholder = t[key];
        });
        document.querySelectorAll('[data-i18n-title]').forEach(el => {
            const key = el.getAttribute('data-i18n-title');
            if (key && t[key]) el.title = t[key];
        });

        // Search input placeholder based on active tab
        const searchInput = document.getElementById('search-input');
        const activeTabEl = document.querySelector('.nav-item.active');
        const activeTabId = activeTabEl ? activeTabEl.getAttribute('data-tab') : 'cameras';
        if (searchInput) {
            if (activeTabId === 'lenses') searchInput.placeholder = t.searchLenses;
            else if (activeTabId === 'vision-lab') searchInput.placeholder = t.searchTools;
            else if (activeTabId === 'cameras') searchInput.placeholder = t.searchPlaceholder;
            else searchInput.placeholder = t.searchGeneric;
        }

        const exportBtn = document.getElementById('export-data-btn');
        if (exportBtn) {
            exportBtn.innerHTML = `<i data-lucide="download" style="width: 14px; height: 14px;"></i> ${t.exportData}`;
        }

        const importBtn = document.getElementById('import-data-btn');
        if (importBtn) {
            importBtn.innerHTML = `<i data-lucide="upload" style="width: 14px; height: 14px;"></i> ${t.importData}`;
        }

        updateProtectedTabsUI();
        updateBulkCameraActions();
        if (currentFilteredData && currentFilteredData.length > 0) {
            renderTable(currentFilteredData);
        }
        langListeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    }

    function toggleLanguage() {
        currentLang = (currentLang === 'en') ? 'vi' : 'en';
        localStorage.setItem('vision_app_lang', currentLang);
        updateLanguageUI();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    const langToggleBtn = document.getElementById('lang-toggle-btn');
    if (langToggleBtn) {
        langToggleBtn.addEventListener('click', toggleLanguage);
    }
    updateLanguageUI();

    function getUserRoleBadgeInfo(user) {
        if (!user) return { label: tr('roleGuest'), cls: 'role-free' };
        if (user.status === 'locked') return { label: tr('roleLocked'), cls: 'role-locked' };
        if (user.role === 'admin') return { label: 'Admin', cls: 'role-admin' };
        const p = user.permissions || {};
        if (user.role === 'member' || p.analytics || p.extCalc || p.visionLab || p.dataCrud) {
            return { label: tr('roleUnlocked'), cls: 'role-member' };
        }
        return { label: 'Free', cls: 'role-free' };
    }

    function updatePendingBadge() {
        const badge = document.getElementById('nav-pending-count');
        if (!badge) return;
        const pendingCount = usersList.filter(u => u.pendingApproval && u.role !== 'admin').length;
        badge.textContent = pendingCount;
        badge.classList.toggle('has-pending', pendingCount > 0);
    }

    function updateProtectedTabsUI() {
        const lockBtn = document.getElementById('user-login-trigger');
        const lockIcon = document.getElementById('lock-auth-icon');
        const headerAuthLabel = document.getElementById('header-auth-label');
        const headerPill = document.getElementById('header-account-pill');
        const headerUserName = document.getElementById('header-user-name');
        const headerRoleBadge = document.getElementById('header-user-role-badge');
        const adminControls = document.querySelector('.admin-data-controls');
        const protectedNavItems = document.querySelectorAll('.protected-nav');
        const t = translations[currentLang] || translations.vi;

        const isAdmin = !!(currentUser && currentUser.status === 'active' && currentUser.role === 'admin');
        const canCrud = canPerformAction(currentUser, 'create');
        isLoggedIn = !!(currentUser && currentUser.status === 'active');
        currentUserRole = isAdmin ? 'Admin' : (currentUser ? currentUser.role : '');

        document.body.classList.toggle('is-admin', isAdmin);
        document.body.classList.toggle('can-crud', canCrud);

        if (isLoggedIn && currentUser) {
            if (headerPill) headerPill.style.display = 'inline-flex';
            if (headerUserName) headerUserName.textContent = currentUser.name || currentUser.username;
            if (headerRoleBadge) {
                const info = getUserRoleBadgeInfo(currentUser);
                headerRoleBadge.textContent = info.label;
                headerRoleBadge.className = `role-pill ${info.cls}`;
            }
            if (changePassTrigger) changePassTrigger.style.display = 'inline-flex';
            if (lockBtn) {
                lockBtn.classList.remove('primary');
                lockBtn.title = currentLang === 'vi' ? 'Đăng xuất' : 'Log Out';
            }
            if (lockIcon) lockIcon.setAttribute('data-lucide', 'log-out');
            if (adminControls) adminControls.style.display = isAdmin ? 'flex' : 'none';
        } else {
            if (headerPill) headerPill.style.display = 'none';
            if (changePassTrigger) changePassTrigger.style.display = 'none';
            if (lockBtn) {
                lockBtn.classList.add('primary');
                lockBtn.title = currentLang === 'vi' ? 'Đăng nhập / Đăng ký' : 'Log In / Register';
            }
            if (lockIcon) lockIcon.setAttribute('data-lucide', 'log-in');
            if (adminControls) adminControls.style.display = 'none';
        }

        // Update per-module lock indicators in Sidebar (never disable click so user sees the Locked Modal!)
        protectedNavItems.forEach(item => {
            const tabId = item.dataset.tab;
            const allowed = canAccessModule(currentUser, tabId);
            item.style.display = 'flex';
            item.style.opacity = '';
            item.style.pointerEvents = 'auto';
            item.style.cursor = 'pointer';
            item.classList.remove('disabled');
            item.classList.toggle('nav-locked', !allowed);
            const lockBadge = item.querySelector('.nav-lock-badge');
            if (lockBadge) lockBadge.style.display = allowed ? 'none' : 'inline-flex';
            if (!allowed) {
                item.title = tr('ttNeedsApproval');
            } else {
                item.removeAttribute('title');
            }
        });

        updatePendingBadge();

        // If user is currently on a module they no longer have access to, return to cameras
        const activeNav = document.querySelector('.nav-item.active');
        if (activeNav) {
            const activeId = activeNav.dataset.tab;
            if (!canAccessModule(currentUser, activeId)) {
                switchTab('cameras');
            }
        }

        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // Tab Navigation (Sidebar) -> always routed through hardened switchTab()
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = item.dataset.tab;
            switchTab(tabId);
        });
    });

    // Auth Modal Mode Switching (Login vs Register)
    function openAuthModal(mode = 'login') {
        currentAuthMode = mode === 'register' ? 'register' : 'login';
        const isReg = currentAuthMode === 'register';
        const tabLogin = document.getElementById('auth-tab-login');
        const tabReg = document.getElementById('auth-tab-register');
        const nameGrp = document.getElementById('register-name-group');
        const confirmGrp = document.getElementById('register-confirm-group');
        const heading = document.getElementById('auth-modal-heading');
        const submitLabel = document.getElementById('auth-submit-label');

        if (tabLogin) tabLogin.classList.toggle('active', !isReg);
        if (tabReg) tabReg.classList.toggle('active', isReg);
        if (nameGrp) nameGrp.style.display = isReg ? 'block' : 'none';
        if (confirmGrp) confirmGrp.style.display = isReg ? 'block' : 'none';
        if (heading) heading.textContent = isReg ? tr('authHeadingRegister') : tr('authTitle');
        if (submitLabel) submitLabel.textContent = isReg ? tr('authSubmitRegister') : tr('authSubmit');

        if (loginError) { loginError.textContent = ''; loginError.style.display = 'none'; }
        if (authSuccess) { authSuccess.textContent = ''; authSuccess.style.display = 'none'; }
        if (loginModal) loginModal.style.display = 'flex';
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    document.querySelectorAll('.auth-mode-tab').forEach(btn => {
        btn.addEventListener('click', () => openAuthModal(btn.dataset.authMode));
    });

    function handleUserLoginClick() {
        const t = translations[currentLang] || translations.vi;
        if (isLoggedIn) {
            if (confirm(t.logoutConfirm)) {
                const leavingUser = currentUser;
                logUserActivity('logout', 'system', tr('logSignedOut'), leavingUser);
                currentUser = null;
                isLoggedIn = false;
                currentUserRole = '';
                saveSession(null);
                updateProtectedTabsUI();
                switchTab('cameras');
            }
        } else {
            openAuthModal('login');
        }
    }

    if (loginTrigger) loginTrigger.addEventListener('click', handleUserLoginClick);
    if (userAvatarTrigger) userAvatarTrigger.addEventListener('click', handleUserLoginClick);
    if (mobileLoginBtn) mobileLoginBtn.addEventListener('click', handleUserLoginClick);

    if (closeLoginBtn) {
        closeLoginBtn.addEventListener('click', () => {
            if (loginModal) loginModal.style.display = 'none';
        });
    }

    if (loginModal) {
        loginModal.addEventListener('click', (e) => {
            if (e.target === loginModal) loginModal.style.display = 'none';
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const showErr = (msg) => {
                if (loginError) { loginError.textContent = msg; loginError.style.display = 'block'; }
                if (authSuccess) authSuccess.style.display = 'none';
            };
            const idVal = (document.getElementById('login-id')?.value || '').trim();
            const passVal = (document.getElementById('login-pass')?.value || '').trim();

            if (!idVal || !passVal) {
                showErr(tr('errFillUserPass'));
                return;
            }

            if (currentAuthMode === 'register') {
                const fullName = (document.getElementById('register-name')?.value || '').trim() || idVal;
                const confirmVal = (document.getElementById('register-confirm-pass')?.value || '').trim();
                if (passVal.length < 6) {
                    showErr(tr('errPassMin6'));
                    return;
                }
                if (passVal !== confirmVal) {
                    showErr(tr('errPassMismatch'));
                    return;
                }

                // Try Neon Postgres API first
                const r = await apiCall('/api/auth', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'register', identifier: idVal, password: passVal, name: fullName })
                });
                if (!r.offline) {
                    if (!r.ok) {
                        showErr(tr(r.data?.error || 'errAccountExists'));
                        return;
                    }
                    const newUser = r.data.user;
                    currentUser = newUser;
                    isLoggedIn = true;
                    currentUserRole = newUser.role;
                    saveSession(newUser, r.data.token);
                    usersList = [...usersList.filter(u => u.id !== newUser.id), newUser];
                    saveUsers();
                    logUserActivity('register', 'system', tr('logRegistered'), newUser);
                    loginForm.reset();
                    if (loginModal) loginModal.style.display = 'none';
                    updateProtectedTabsUI();
                    return;
                }

                const lowerId = idVal.toLowerCase();
                const exists = usersList.some(u => u.username.toLowerCase() === lowerId || u.email.toLowerCase() === lowerId);
                if (exists) {
                    showErr(tr('errAccountExists'));
                    return;
                }
                const newUser = {
                    id: 'usr_' + Date.now(),
                    username: idVal,
                    email: idVal.includes('@') ? idVal : `${idVal}@vision.local`,
                    name: fullName,
                    role: 'free',
                    status: 'active',
                    passwordHash: hashPassword(passVal),
                    permissions: {
                        catalogRead: true,
                        analytics: false,
                        extCalc: false,
                        visionLab: false,
                        dataCrud: false
                    },
                    pendingApproval: false,
                    requestedModules: [],
                    createdAt: new Date().toISOString()
                };
                usersList.push(newUser);
                saveUsers();
                currentUser = newUser;
                saveSession(newUser);
                logUserActivity('register', 'system', tr('logRegistered'), newUser);
                loginForm.reset();
                if (loginModal) loginModal.style.display = 'none';
                updateProtectedTabsUI();
            } else {
                // Try Neon Postgres API first
                const r = await apiCall('/api/auth', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'login', identifier: idVal, password: passVal })
                });
                if (!r.offline) {
                    if (!r.ok) {
                        showErr(tr(r.data?.error || 'errWrongCredentials'));
                        return;
                    }
                    const found = r.data.user;
                    currentUser = found;
                    isLoggedIn = true;
                    currentUserRole = found.role === 'admin' ? 'Admin' : found.role;
                    saveSession(found, r.data.token);
                    usersList = [...usersList.filter(u => u.id !== found.id), found];
                    saveUsers();
                    logUserActivity('login', 'system', tr('logSignedIn'), found);
                    loginForm.reset();
                    if (loginModal) loginModal.style.display = 'none';
                    updateProtectedTabsUI();
                    if (found.role === 'admin') {
                        syncRemoteUsers();
                        syncRemoteLogs();
                    }
                    return;
                }

                const lowerId = idVal.toLowerCase();
                const found = usersList.find(u =>
                    u.username.toLowerCase() === lowerId || u.email.toLowerCase() === lowerId
                );
                if (!found || found.passwordHash !== hashPassword(passVal)) {
                    showErr(tr('errWrongCredentials'));
                    return;
                }
                if (found.status === 'locked') {
                    showErr(tr('errAccountLocked'));
                    return;
                }
                currentUser = found;
                saveSession(found);
                logUserActivity('login', 'system', tr('logSignedIn'), found);
                loginForm.reset();
                if (loginModal) loginModal.style.display = 'none';
                updateProtectedTabsUI();
            }
        });
    }

    // Change Password Modal Logic
    function closeChangePassModal() {
        if (changePassModal) changePassModal.style.display = 'none';
    }
    if (changePassTrigger) {
        changePassTrigger.addEventListener('click', () => {
            if (!currentUser) return;
            const lbl = document.getElementById('change-pass-user-label');
            const err = document.getElementById('cp-error');
            const ok = document.getElementById('cp-success');
            if (lbl) lbl.textContent = trf('accountLabelFmt', currentUser.name, currentUser.username);
            if (err) { err.textContent = ''; err.style.display = 'none'; }
            if (ok) { ok.textContent = ''; ok.style.display = 'none'; }
            if (changePassForm) changePassForm.reset();
            if (changePassModal) changePassModal.style.display = 'flex';
        });
    }
    if (document.getElementById('close-cp-modal-btn')) {
        document.getElementById('close-cp-modal-btn').addEventListener('click', closeChangePassModal);
    }
    if (changePassModal) {
        changePassModal.addEventListener('click', (e) => {
            if (e.target === changePassModal) closeChangePassModal();
        });
    }
    if (changePassForm) {
        changePassForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!currentUser) return;
            const cur = document.getElementById('cp-current').value;
            const nw = document.getElementById('cp-new').value;
            const cf = document.getElementById('cp-confirm').value;
            const err = document.getElementById('cp-error');
            const ok = document.getElementById('cp-success');
            if (err) err.style.display = 'none';
            if (ok) ok.style.display = 'none';

            if (nw.length < 6) {
                if (err) { err.textContent = tr('errNewPassMin6'); err.style.display = 'block'; }
                return;
            }
            if (nw !== cf) {
                if (err) { err.textContent = tr('errNewPassMismatch'); err.style.display = 'block'; }
                return;
            }

            const r = await apiCall('/api/auth', {
                method: 'POST',
                body: JSON.stringify({ action: 'change-password', currentPassword: cur, newPassword: nw })
            });
            if (!r.offline) {
                if (!r.ok) {
                    if (err) { err.textContent = tr(r.data?.error || 'errCurrentPassWrong'); err.style.display = 'block'; }
                    return;
                }
                const userRef = usersList.find(u => u.id === currentUser.id);
                if (userRef) {
                    userRef.passwordHash = hashPassword(nw);
                    saveUsers();
                    currentUser = userRef;
                }
                if (ok) { ok.textContent = tr('okPassChanged'); ok.style.display = 'block'; }
                changePassForm.reset();
                setTimeout(closeChangePassModal, 900);
                return;
            }

            if (currentUser.passwordHash !== hashPassword(cur)) {
                if (err) { err.textContent = tr('errCurrentPassWrong'); err.style.display = 'block'; }
                return;
            }
            const userRef = usersList.find(u => u.id === currentUser.id);
            if (userRef) {
                userRef.passwordHash = hashPassword(nw);
                saveUsers();
                currentUser = userRef;
                if (ok) { ok.textContent = tr('okPassChanged'); ok.style.display = 'block'; }
                changePassForm.reset();
                setTimeout(closeChangePassModal, 900);
            }
        });
    }

    // ===== ADMIN USER MANAGEMENT UI (#tab-users) =====
    document.querySelectorAll('#users-filter-tabs .inner-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#users-filter-tabs .inner-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentUserFilter = btn.dataset.userFilter || 'all';
            renderUsersTable();
        });
    });

    function renderUsersTable() {
        if (!canAccessModule(currentUser, 'users')) return;
        const usersTbody = document.getElementById('users-tbody');
        if (!usersTbody) return;
        usersTbody.innerHTML = '';

        const filtered = usersList.filter(u => {
            if (currentUserFilter === 'pending') return !!u.pendingApproval && u.role !== 'admin';
            if (currentUserFilter === 'member') return u.role === 'member' && u.status === 'active';
            if (currentUserFilter === 'free') return u.role === 'free' && u.status === 'active';
            if (currentUserFilter === 'locked') return u.status === 'locked';
            return true;
        });

        if (filtered.length === 0) {
            usersTbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding: 1.5rem; color: var(--text-secondary);">${tr('usersEmptyFiltered')}</td></tr>`;
            return;
        }

        filtered.forEach(u => {
            const isPrimaryAdmin = u.id === 'usr_admin_default' || (currentUser && u.id === currentUser.id);
            const p = u.permissions || {};
            const isAdminRow = u.role === 'admin';
            const badge = getUserRoleBadgeInfo(u);
            const reqModsText = (u.requestedModules || []).map(m => moduleName(m)).join(', ');

            const rowEl = document.createElement('tr');
            rowEl.innerHTML = `
                <td>
                    <div style="font-weight: 600; color: var(--text-primary);">${u.name || u.username}</div>
                    <div style="font-size: 0.76rem; color: var(--text-secondary);" class="font-mono">${u.email || u.username}</div>
                    ${u.pendingApproval ? `<span class="pending-request-tag">⏳ ${tr('tagPending')}${reqModsText ? ': ' + reqModsText : ''}</span>` : ''}
                </td>
                <td>
                    <select class="user-role-select" data-uid="${u.id}" ${isPrimaryAdmin ? 'disabled' : ''}>
                        <option value="free" ${u.role === 'free' ? 'selected' : ''}>Free</option>
                        <option value="member" ${u.role === 'member' ? 'selected' : ''}>Member</option>
                        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                    </select>
                </td>
                <td>
                    <span class="role-pill ${badge.cls}">${u.status === 'locked' ? tr('statusLocked') : tr('statusActive')}</span>
                </td>
                <td style="text-align: center;">
                    <label class="perm-toggle"><input type="checkbox" checked disabled><span class="perm-slider"></span></label>
                </td>
                <td style="text-align: center;">
                    <label class="perm-toggle">
                        <input type="checkbox" class="perm-cb" data-uid="${u.id}" data-perm="analytics" ${(isAdminRow || p.analytics) ? 'checked' : ''} ${isAdminRow ? 'disabled' : ''}>
                        <span class="perm-slider"></span>
                    </label>
                </td>
                <td style="text-align: center;">
                    <label class="perm-toggle">
                        <input type="checkbox" class="perm-cb" data-uid="${u.id}" data-perm="extCalc" ${(isAdminRow || p.extCalc) ? 'checked' : ''} ${isAdminRow ? 'disabled' : ''}>
                        <span class="perm-slider"></span>
                    </label>
                </td>
                <td style="text-align: center;">
                    <label class="perm-toggle">
                        <input type="checkbox" class="perm-cb" data-uid="${u.id}" data-perm="visionLab" ${(isAdminRow || p.visionLab) ? 'checked' : ''} ${isAdminRow ? 'disabled' : ''}>
                        <span class="perm-slider"></span>
                    </label>
                </td>
                <td style="text-align: center;">
                    <label class="perm-toggle">
                        <input type="checkbox" class="perm-cb" data-uid="${u.id}" data-perm="dataCrud" ${(isAdminRow || p.dataCrud) ? 'checked' : ''} ${isAdminRow ? 'disabled' : ''}>
                        <span class="perm-slider"></span>
                    </label>
                </td>
                <td style="text-align: center;">
                    <div class="row-action-btns">
                        ${u.pendingApproval && !isAdminRow ? `<button type="button" class="btn-approve-quick" data-uid="${u.id}">${tr('btnApproveQuick')}</button>` : ''}
                        <button type="button" class="row-action-btn row-btn-edit btn-edit-user" data-uid="${u.id}" title="${tr('ttEditUser')}"><i data-lucide="edit-2"></i></button>
                        ${!isPrimaryAdmin ? `<button type="button" class="btn-status-toggle" data-uid="${u.id}">${u.status === 'locked' ? tr('btnUnlock') : tr('btnLock')}</button>` : ''}
                        ${!isPrimaryAdmin ? `<button type="button" class="row-action-btn row-btn-delete btn-delete-user" data-uid="${u.id}" title="${tr('ttDeleteUser')}"><i data-lucide="trash-2"></i></button>` : ''}
                    </div>
                </td>
            `;
            usersTbody.appendChild(rowEl);
        });

        // Edit user buttons
        usersTbody.querySelectorAll('.btn-edit-user').forEach(btn => {
            btn.addEventListener('click', () => {
                const u = usersList.find(x => x.id === btn.dataset.uid);
                if (!u) return;
                openEditUserModal(u);
            });
        });

        // Delete user buttons
        usersTbody.querySelectorAll('.btn-delete-user').forEach(btn => {
            btn.addEventListener('click', async () => {
                const u = usersList.find(x => x.id === btn.dataset.uid);
                if (!u || u.id === 'usr_admin_default' || (currentUser && u.id === currentUser.id)) return;
                if (!confirm(trf('confirmDeleteUserFmt', u.name || u.username, u.email))) return;
                await syncDeleteUser(u.id);
                usersList = usersList.filter(x => x.id !== u.id);
                saveUsers();
                updatePendingBadge();
                renderUsersTable();
            });
        });

        // Role select handlers
        usersTbody.querySelectorAll('.user-role-select').forEach(sel => {
            sel.addEventListener('change', async () => {
                const u = usersList.find(x => x.id === sel.dataset.uid);
                if (!u) return;
                u.role = sel.value;
                if (u.role === 'admin') {
                    u.permissions = { catalogRead: true, analytics: true, extCalc: true, visionLab: true, dataCrud: true };
                    u.pendingApproval = false;
                } else if (u.role === 'member') {
                    u.permissions = { catalogRead: true, analytics: true, extCalc: true, visionLab: true, dataCrud: !!u.permissions?.dataCrud };
                    u.pendingApproval = false;
                } else {
                    u.permissions = { catalogRead: true, analytics: false, extCalc: false, visionLab: false, dataCrud: false };
                }
                saveUsers();
                await syncPatchUser(u);
                updatePendingBadge();
                renderUsersTable();
            });
        });

        // Individual permission toggles
        usersTbody.querySelectorAll('.perm-cb').forEach(cb => {
            cb.addEventListener('change', async () => {
                const u = usersList.find(x => x.id === cb.dataset.uid);
                if (!u) return;
                if (!u.permissions) u.permissions = { catalogRead: true };
                u.permissions[cb.dataset.perm] = cb.checked;
                const anyAdvanced = !!(u.permissions.analytics || u.permissions.extCalc || u.permissions.visionLab);
                if (anyAdvanced && u.role === 'free') {
                    u.role = 'member';
                    u.pendingApproval = false;
                } else if (!anyAdvanced && !u.permissions.dataCrud && u.role === 'member') {
                    u.role = 'free';
                }
                saveUsers();
                await syncPatchUser(u);
                updatePendingBadge();
                renderUsersTable();
            });
        });

        // Quick approve buttons
        usersTbody.querySelectorAll('.btn-approve-quick').forEach(btn => {
            btn.addEventListener('click', async () => {
                const u = usersList.find(x => x.id === btn.dataset.uid);
                if (!u) return;
                u.role = 'member';
                u.status = 'active';
                u.pendingApproval = false;
                u.requestedModules = [];
                u.permissions = {
                    catalogRead: true,
                    analytics: true,
                    extCalc: true,
                    visionLab: true,
                    dataCrud: !!(u.permissions && u.permissions.dataCrud)
                };
                saveUsers();
                await syncPatchUser(u);
                updatePendingBadge();
                renderUsersTable();
            });
        });

        // Lock / Unlock account buttons
        usersTbody.querySelectorAll('.btn-status-toggle').forEach(btn => {
            btn.addEventListener('click', async () => {
                const u = usersList.find(x => x.id === btn.dataset.uid);
                if (!u) return;
                u.status = u.status === 'locked' ? 'active' : 'locked';
                saveUsers();
                await syncPatchUser(u);
                renderUsersTable();
            });
        });

        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // Edit User Modal (Admin Only)
    const editUserModal = document.getElementById('edit-user-modal');
    const editUserForm = document.getElementById('edit-user-form');
    const closeEuBtn = document.getElementById('close-eu-modal-btn');

    function openEditUserModal(user) {
        if (!canAccessModule(currentUser, 'users') || !editUserModal || !user) return;
        document.getElementById('eu-id').value = user.id;
        document.getElementById('eu-name').value = user.name || '';
        document.getElementById('eu-username').value = user.username || '';
        document.getElementById('eu-email').value = user.email || '';
        document.getElementById('eu-new-pass').value = '';
        const err = document.getElementById('eu-error');
        if (err) { err.textContent = ''; err.style.display = 'none'; }
        editUserModal.style.display = 'flex';
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeEditUserModal() {
        if (editUserModal) editUserModal.style.display = 'none';
    }

    if (closeEuBtn) closeEuBtn.addEventListener('click', closeEditUserModal);
    if (editUserModal) {
        editUserModal.addEventListener('click', (e) => {
            if (e.target === editUserModal) closeEditUserModal();
        });
    }

    if (editUserForm) {
        editUserForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!canAccessModule(currentUser, 'users')) return;
            const uid = document.getElementById('eu-id').value;
            const name = document.getElementById('eu-name').value.trim();
            const username = document.getElementById('eu-username').value.trim();
            const email = document.getElementById('eu-email').value.trim();
            const newPass = document.getElementById('eu-new-pass').value;
            const err = document.getElementById('eu-error');

            const showErr = (msg) => {
                if (err) { err.textContent = msg; err.style.display = 'block'; }
            };

            if (!name || !username || !email) {
                showErr(tr('errFillNameUserEmail'));
                return;
            }
            if (newPass && newPass.length < 6) {
                showErr(tr('errNewPassMin6'));
                return;
            }
            const dup = usersList.some(x =>
                x.id !== uid &&
                (x.username.toLowerCase() === username.toLowerCase() || x.email.toLowerCase() === email.toLowerCase())
            );
            if (dup) {
                showErr(tr('errUserEmailTaken'));
                return;
            }

            const target = usersList.find(x => x.id === uid);
            if (!target) return;

            const r = await syncPatchUser(
                { ...target, name, username, email },
                newPass ? { newPassword: newPass } : {}
            );
            if (!r.offline && !r.ok) {
                showErr(tr(r.data?.error || 'errUserEmailTaken'));
                return;
            }

            target.name = name;
            target.username = username;
            target.email = email;
            if (newPass) {
                target.passwordHash = hashPassword(newPass);
            }
            saveUsers();
            if (currentUser && currentUser.id === target.id) {
                currentUser = target;
                updateProtectedTabsUI();
            }
            renderUsersTable();
            closeEditUserModal();
        });
    }

    // ===== ACCESS & ACTIVITY LOGS UI + AUTOMATIC CALCULATION TRACKING =====
    function formatLogTime(iso) {
        try {
            const d = new Date(iso);
            const pad = (n) => String(n).padStart(2, '0');
            return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        } catch (e) { return iso || '—'; }
    }

    // A function, not a const object: the labels have to follow the language
    // switch, and a const would freeze whatever language was active at load.
    const LOG_TYPE_CLS = {
        login: 'log-type-login', logout: 'log-type-logout', register: 'log-type-register',
        view: 'log-type-view', calc: 'log-type-calc', denied: 'log-type-denied'
    };
    const LOG_TYPE_KEYS = {
        login: 'logTypeLogin', logout: 'logTypeLogout', register: 'logTypeRegister',
        view: 'logTypeView', calc: 'logTypeCalc', denied: 'logTypeDenied'
    };
    const logTypeMeta = (type) => LOG_TYPE_KEYS[type]
        ? { label: tr(LOG_TYPE_KEYS[type]), cls: LOG_TYPE_CLS[type] }
        : null;

    onLanguageChange(() => {
        // Both admin tables write their own cells, so they have to redraw.
        if (typeof renderUsersTable === 'function') renderUsersTable();
        if (typeof renderAccessLogsTable === 'function') renderAccessLogsTable();
    });

    function renderAccessLogsTable() {
        if (!canAccessModule(currentUser, 'users')) return;
        const logsTbody = document.getElementById('access-logs-tbody');
        if (!logsTbody) return;
        updateLogsCountBadge();

        const q = (document.getElementById('logs-search-input')?.value || '').trim().toLowerCase();
        const filtered = accessLogs.filter(item => {
            if (currentLogFilter !== 'all') {
                if (currentLogFilter === 'login' && item.type !== 'login' && item.type !== 'register' && item.type !== 'logout') return false;
                if (currentLogFilter !== 'login' && item.type !== currentLogFilter) return false;
            }
            if (q) {
                const hay = `${item.userName} ${item.userEmail} ${item.module} ${item.detail}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        logsTbody.innerHTML = '';
        if (filtered.length === 0) {
            logsTbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 1.5rem; color: var(--text-secondary);">${tr('logEmptyFiltered')}</td></tr>`;
            return;
        }

        filtered.forEach(item => {
            const meta = logTypeMeta(item.type) || { label: item.type, cls: 'log-type-view' };
            const roleLabel = item.userRole === 'admin' ? 'Admin' : (item.userRole === 'member' ? 'Member' : (item.userRole === 'free' ? 'Free' : tr('roleGuest')));
            const roleCls = item.userRole === 'admin' ? 'role-admin' : (item.userRole === 'member' ? 'role-member' : 'role-free');
            const rowEl = document.createElement('tr');
            rowEl.innerHTML = `
                <td class="numeric"><span class="num-cell" style="font-size:0.78rem;">${formatLogTime(item.timestamp)}</span></td>
                <td>
                    <div style="display:flex; align-items:center; gap:0.45rem;">
                        <span style="font-weight:600; color:var(--text-primary);">${item.userName || tr('logGuest')}</span>
                        <span class="role-pill ${roleCls}">${roleLabel}</span>
                    </div>
                    <div class="font-mono" style="font-size:0.74rem; color:var(--text-secondary);">${item.userEmail}</div>
                </td>
                <td><span class="log-type-badge ${meta.cls}">${meta.label}</span></td>
                <td><span style="font-weight:500; color:var(--text-primary);">${moduleName(item.module)}</span></td>
                <td style="white-space:normal; max-width:340px; color:var(--text-secondary); font-size:0.82rem;">${item.detail}</td>
            `;
            logsTbody.appendChild(rowEl);
        });
    }

    // Sub-tabs inside #tab-users: Accounts vs Access Logs
    document.querySelectorAll('#users-section-tabs .inner-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#users-section-tabs .inner-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const view = btn.dataset.usersView;
            const accView = document.getElementById('users-accounts-view');
            const logView = document.getElementById('users-logs-view');
            if (accView) accView.style.display = view === 'accounts' ? 'block' : 'none';
            if (logView) logView.style.display = view === 'logs' ? 'block' : 'none';
            if (view === 'logs') renderAccessLogsTable();
            else renderUsersTable();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        });
    });

    document.querySelectorAll('#logs-filter-tabs .inner-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#logs-filter-tabs .inner-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentLogFilter = btn.dataset.logFilter || 'all';
            renderAccessLogsTable();
        });
    });

    const logsSearchInput = document.getElementById('logs-search-input');
    if (logsSearchInput) logsSearchInput.addEventListener('input', renderAccessLogsTable);

    const clearLogsBtn = document.getElementById('clear-logs-btn');
    if (clearLogsBtn) {
        clearLogsBtn.addEventListener('click', async () => {
            if (!canAccessModule(currentUser, 'users')) return;
            if (!confirm(tr('confirmClearLog'))) return;
            await apiCall('/api/logs', { method: 'DELETE' });
            accessLogs = [];
            saveAccessLogs();
            renderAccessLogsTable();
        });
    }

    const exportLogsBtn = document.getElementById('export-logs-btn');
    if (exportLogsBtn) {
        exportLogsBtn.addEventListener('click', () => {
            if (!canAccessModule(currentUser, 'users')) return;
            const header = ['Thoi gian', 'Ten', 'Email', 'Vai tro', 'Hanh dong', 'Phan he', 'Chi tiet'];
            const rows = accessLogs.map(i => [
                formatLogTime(i.timestamp), i.userName, i.userEmail, i.userRole, i.type, i.module, i.detail
            ].map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','));
            const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `vision_access_logs_${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        });
    }

    // Track optical calculation actions automatically
    const calcTrackBindings = [
        { id: 'calc-fov-btn', mod: 'analytics', detail: () => trf('logFaWdToFovFmt', document.getElementById('calc-camera-type')?.value || '\u2014', document.getElementById('calc-lens-type')?.value || '\u2014') },
        { id: 'calc-wd-btn', mod: 'analytics', detail: () => trf('logFaFovToWdFmt', document.getElementById('calc-camera-type')?.value || '\u2014', document.getElementById('calc-lens-type')?.value || '\u2014') },
        { id: 'calculate-recommendation-btn', mod: 'analytics', detail: () => tr('logRecFa') },
        { id: 'show-fa-3d-btn', mod: 'analytics', detail: () => trf('logOpen3dFaFmt', document.getElementById('calc-camera-type')?.value || '\u2014') },
        { id: 'tele-calc-fov-btn', mod: 'analytics', detail: () => trf('logTeleFovFmt', document.getElementById('tele-calc-camera-type')?.value || '\u2014', document.getElementById('tele-calc-lens-type')?.value || '\u2014') },
        { id: 'tele-calculate-recommendation-btn', mod: 'analytics', detail: () => tr('logRecTele') },
        { id: 'show-tele-3d-btn', mod: 'analytics', detail: () => tr('logOpen3dTele') },
        { id: 'show-ext-3d-btn', mod: 'ext-calc', detail: () => trf('logOpen3dExtFmt', document.getElementById('ext-lens-select')?.value || '\u2014') }
    ];
    calcTrackBindings.forEach(b => {
        const el = document.getElementById(b.id);
        if (el) {
            el.addEventListener('click', () => {
                if (currentUser && canAccessModule(currentUser, b.mod)) {
                    logUserActivity('calc', b.mod, b.detail());
                }
            });
        }
    });

    // Initialize Protected Tabs UI State
    updateProtectedTabsUI();

    // Mobile Sidebar Logic
    const mobileToggle = document.getElementById('mobile-sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            sidebar.classList.add('mobile-active');
        });
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('mobile-active');
        });
    }

    // Close sidebar when clicking nav items on mobile
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            if (window.innerWidth <= 1024) {
                sidebar.classList.remove('mobile-active');
            }
        });
    });

    // Inner Tab Navigation (Camera Categories)
    const innerTabBtns = document.querySelectorAll('.inner-tab-btn');
    innerTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Find parent panel to only target buttons within the same group if needed, 
            // but here we can just use the data attribute to distinguish
            if (btn.dataset.category) {
                // Camera categories
                const cameraBtns = document.querySelectorAll('.inner-tab-btn[data-category]');
                cameraBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const category = btn.dataset.category;
                if (category === 'hik') {
                    currentFilteredData = cameraData.filter(cam => cam.brand === 'hik' || (!cam.brand && cam.model.startsWith('MV-')));
                } else if (category === 'basler') {
                    currentFilteredData = cameraData.filter(cam => cam.brand === 'basler' || (!cam.brand && (cam.model.toLowerCase().includes('basler') || cam.model.startsWith('acA') || cam.model.startsWith('daA') || cam.model.startsWith('a2A') || cam.model.startsWith('a4A') || cam.model.startsWith('puA'))));
                } else if (category === 'cognex') {
                    currentFilteredData = cameraData.filter(cam => cam.brand === 'cognex' || (!cam.brand && (cam.model.toLowerCase().includes('cognex') || cam.model.startsWith('CIC') || cam.model.startsWith('IS') || cam.model.startsWith('DM'))));
                } else {
                    currentFilteredData = cameraData;
                }
                currentPage = 1;
                renderTable(currentFilteredData);
            } else if (btn.dataset.lensCategory) {
                // Lens categories
                const lensBtns = document.querySelectorAll('.inner-tab-btn[data-lens-category]');
                lensBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const lensCategory = btn.dataset.lensCategory;
                const faContent = document.getElementById('lens-fa-content');
                const teleContent = document.getElementById('lens-tele-content');

                // Both page strips live on the tab row now, so only the active
                // category's may be on screen.
                const faPages = document.getElementById('lens-pagination-container');
                const telePages = document.getElementById('tele-pagination-container');

                if (lensCategory === 'fa') {
                    faContent.style.display = 'block';
                    teleContent.style.display = 'none';
                    if (faPages) faPages.style.display = 'flex';
                    if (telePages) telePages.style.display = 'none';
                } else if (lensCategory === 'tele') {
                    faContent.style.display = 'none';
                    teleContent.style.display = 'block';
                    if (faPages) faPages.style.display = 'none';
                    if (telePages) telePages.style.display = 'flex';
                }
            } else if (btn.dataset.calcLens) {
                // FA / Telecentric calculator panes. Display only - both engines keep
                // their own inputs, their own buttons and their own result grids, and
                // nothing is recalculated on a switch.
                document.querySelectorAll('.inner-tab-btn[data-calc-lens]').forEach(b => {
                    const on = b.dataset.calcLens === btn.dataset.calcLens;
                    b.classList.toggle('active', on);
                    b.setAttribute('aria-selected', on ? 'true' : 'false');
                });
                const isFa = btn.dataset.calcLens === 'fa';
                const paneFa = document.getElementById('calc-fa-content');
                const paneTele = document.getElementById('calc-tele-content');
                if (paneFa) paneFa.style.display = isFa ? 'block' : 'none';
                if (paneTele) paneTele.style.display = isFa ? 'none' : 'block';
            } else if (btn.dataset.visionTool) {
                // Vision Lab tools
                const visionBtns = document.querySelectorAll('.inner-tab-btn[data-vision-tool]');
                visionBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const tool = btn.dataset.visionTool;
                const lightingContent = document.getElementById('vision-lighting-content');
                const converterContent = document.getElementById('vision-converter-content');

                if (tool === 'lighting') {
                    lightingContent.style.display = 'block';
                    converterContent.style.display = 'none';
                } else if (tool === 'converter') {
                    lightingContent.style.display = 'none';
                    converterContent.style.display = 'block';

                    // Sync processed image from Lighting Sim if available
                    const convCanvas = document.getElementById('conv-source-canvas');
                    const convSourcePlaceholder = document.getElementById('conv-source-placeholder');
                    // Grab the frame the lighting rig is showing right now
                    if (typeof window.__visionLabCapture === 'function') window.__visionLabCapture();
                    if (processingCanvas && processingCanvas.width > 0 && processingCanvas.height > 0 && convCanvas) {
                        const ctx = convCanvas.getContext('2d');
                        convCanvas.width = processingCanvas.width;
                        convCanvas.height = processingCanvas.height;
                        ctx.drawImage(processingCanvas, 0, 0);

                        // Hide source placeholder since we have an image
                        if (convSourcePlaceholder) convSourcePlaceholder.style.display = 'none';

                        // Update the internal state for conversion with processed image data
                        if (typeof updateConverterState === 'function') {
                            updateConverterState(ctx.getImageData(0, 0, convCanvas.width, convCanvas.height));
                        }
                    }
                }
            }
            requestAnimationFrame(updateStickyTabsTop);
        });
    });



    // System Status Animation
    setInterval(() => {
        const bars = document.querySelectorAll('.progress');
        bars.forEach(bar => {
            const current = parseInt(bar.style.width) || 50;
            const change = (Math.random() - 0.5) * 10;
            const next = Math.max(10, Math.min(95, current + change));
            bar.style.width = next + '%';
        });
    }, 2000);

    // ===== FOV CALCULATOR =====
    const calcLensType = document.getElementById('calc-lens-type');
    const calcFocalLength = document.getElementById('calc-focal-length');
    const calcImageSize = document.getElementById('calc-image-size');
    const calcCameraType = document.getElementById('calc-camera-type');
    const calcSensorSize = document.getElementById('calc-sensor-size');
    const calcWorkingDistance = document.getElementById('calc-working-distance');
    const calcFovWidth = document.getElementById('calc-fov-width');
    const calcFovHeight = document.getElementById('calc-fov-height');
    const calcPixelSize = document.getElementById('calc-pixel-size');
    const calcVisionError = document.getElementById('calc-vision-error');
    const calcFovBtn = document.getElementById('calc-fov-btn');
    const useAdapterRing = document.getElementById('use-adapter-ring');
    const ringLengthContainer = document.getElementById('ring-length-container');
    const calcRingLength = document.getElementById('calc-ring-length');

    // HIK Lens Extension Tube Chart Data (Empirical)
    const HIK_EXTENSION_CHART = {
        // [FocalLength]: { [RingLength]: WD, ... }
        8: { 1: 39, 2: 30 },
        16: { 1: 188, 2: 111, 3: 51, 5: 39, 6: 30, 7: 30 },
        25: { 1: 414, 2: 111, 5: 86, 10: 66, 12: 51, 23: 30, 25: 30, 26: 30, 27: 30 },
        50: { 1: 318, 2: 245, 5: 188, 7: 188, 10: 145, 12: 145, 15: 188, 17: 111, 24: 86, 25: 145, 30: 111, 35: 66, 40: 51, 45: 86, 50: 86 }
    };

    // Toggle Adapter Ring visibility
    if (useAdapterRing) {
        useAdapterRing.addEventListener('change', () => {
            ringLengthContainer.style.display = useAdapterRing.checked ? 'flex' : 'none';
            if (useAdapterRing.checked) {
                syncRingToWD();
            }
        });
    }

    // Link Ring Length and Working Distance
    function syncRingToWD() {
        if (!useAdapterRing.checked) return;
        const focalLength = parseFloat(calcFocalLength.value.replace(/[^\d.]/g, ''));
        const ringLength = parseFloat(calcRingLength.value);
        if (!focalLength || isNaN(ringLength)) return;

        const chart = HIK_EXTENSION_CHART[focalLength];
        if (chart && chart[ringLength]) {
            calcWorkingDistance.value = chart[ringLength];
        } else {
            // Priority 2 removed: No theoretical fallback
            alert('Note: This Lens and Ring combination is outside the standard manufacturer test chart.');
            calcWorkingDistance.value = '';
        }
    }

    function syncWDToRing() {
        if (!useAdapterRing.checked) return;
        const focalLength = parseFloat(calcFocalLength.value.replace(/[^\d.]/g, ''));
        const wd = parseFloat(calcWorkingDistance.value);
        if (!focalLength || !wd) return;

        const chart = HIK_EXTENSION_CHART[focalLength];
        if (chart) {
            // Find ring length that points to this WD (or closest)
            let bestRing = null;
            let minDiff = Infinity;
            for (const [ring, chartWD] of Object.entries(chart)) {
                const diff = Math.abs(chartWD - wd);
                if (diff < minDiff) {
                    minDiff = diff;
                    bestRing = ring;
                }
            }
            if (minDiff < 5) { // If close enough to a chart value
                calcRingLength.value = bestRing;
                return;
            }
        }

        // Priority 2 removed: No theoretical fallback
        calcRingLength.value = '';
    }

    if (calcRingLength) {
        calcRingLength.addEventListener('input', syncRingToWD);
    }
    if (calcWorkingDistance) {
        calcWorkingDistance.addEventListener('input', syncWDToRing);
    }

    // Reusable function for searchable select (Autocomplete)
    // filterFn is an optional function(item) => boolean to dynamically filter data
    function initSearchableSelect(inputId, resultsId, data, onSelect, filterFn) {
        const input = document.getElementById(inputId);
        const results = document.getElementById(resultsId);
        if (!input || !results) return;

        input.addEventListener('focus', () => {
            const rawPool = (typeof data === 'function') ? data() : data;
            const exactMatch = rawPool.some(item => item.model === input.value.trim());
            renderResults(exactMatch ? '' : input.value);
            results.classList.add('active');
        });

        input.addEventListener('input', () => {
            renderResults(input.value);
            results.classList.add('active');
        });

        document.addEventListener('click', (e) => {
            if (!input.contains(e.target) && !results.contains(e.target)) {
                results.classList.remove('active');
            }
        });

        function renderResults(query) {
            results.innerHTML = '';
            const rawPool = (typeof data === 'function') ? data() : data;
            let pool = rawPool;
            let usedFallbackAll = false;
            // Apply dynamic filter if provided; fall back to full list if 0 compatible items
            if (typeof filterFn === 'function') {
                const compatPool = rawPool.filter(filterFn);
                if (compatPool.length > 0) {
                    pool = compatPool;
                } else if (rawPool.length > 0) {
                    pool = rawPool;
                    usedFallbackAll = true;
                }
            }
            const q = (query || '').trim().toLowerCase();
            const filtered = pool.filter(item =>
                item.model.toLowerCase().includes(q)
            ).slice(0, 60);

            if (filtered.length === 0) {
                results.innerHTML = '<div class="search-select-item">' + tr('noResults') + '</div>';
                return;
            }

            if (usedFallbackAll) {
                const hint = document.createElement('div');
                hint.className = 'search-select-hint';
                hint.textContent = tr('hintFullList');
                results.appendChild(hint);
            }

            filtered.forEach(item => {
                const div = document.createElement('div');
                div.className = 'search-select-item';

                const regex = q ? new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi') : null;
                const highlighted = regex ? item.model.replace(regex, '<b>$1</b>') : item.model;
                div.innerHTML = highlighted;

                div.addEventListener('click', () => {
                    input.value = item.model;
                    results.classList.remove('active');
                    onSelect(item);
                });
                results.appendChild(div);
            });
        }
    }

    // === Camera-Lens FA Resolution Compatibility ===
    // Track currently selected camera MP for FA calculator
    let faSelectedCameraMP = null;
    let faSelectedCamera = null;

    /**
     * Returns the allowed lens MP range [min, max] for a given camera megapixel count.
     * Rules (using adjusted thresholds for actual pixel counts vs nominal MP):
     *   Camera ≤ 5MP   → Lens ≤ 6MP   (e.g. CS050: 2448×2048 = 5.01MP actual)
     *   Camera 6–12MP  → Lens 8–12MP  (e.g. CU120: 4024×3036 = 12.22MP actual)
     *   Camera ≥ 16MP  → Lens ≥ 25MP  (e.g. CS200: 5472×3648 = 19.96MP actual)
     *
     * Thresholds: 5.5 and 13 to avoid nominal 5MP/12MP cameras spilling into wrong tier.
     */
    function getAllowedLensMPRange(cameraMP) {
        if (cameraMP <= 5.5) return [0, 6];
        if (cameraMP <= 13) return [8, 12];
        return [25, Infinity];
    }

    /**
     * Check if a given FA lens is compatible with the current camera MP.
     * If no camera is selected yet, all lenses are shown.
     */
    function isLensCompatibleWithCameraMP(lens, cameraMP) {
        if (cameraMP === null || cameraMP === undefined) return true;
        const lensMP = getLensMP(lens);
        const [minMP, maxMP] = getAllowedLensMPRange(cameraMP);
        return lensMP >= minMP && lensMP <= maxMP;
    }

    // ===== SPECTRUM / DEPTH OF FIELD / NEAR-FIELD HELPERS =====

    // 'Visible', 'UV', 'SWIR' - everything the catalog does not mark is visible light.
    function spectrumBand(item) {
        const raw = String((item && item.spectrum) || '').trim();
        if (!raw) return 'VIS';
        if (/UV/i.test(raw)) return 'UV';
        if (/SWIR|NIR|infrared/i.test(raw)) return 'SWIR';
        return 'VIS';
    }

    /**
     * A UV sensor behind ordinary glass, or a SWIR lens on a visible-light camera,
     * produces no usable image at all - this is not a tolerance, it is a dead rig.
     * 'Visible + SWIR' lenses and cameras work in both bands, so they pair with either.
     */
    function isSpectrumCompatible(cam, lens) {
        if (!cam || !lens) return true;
        const dual = (x) => /visible\s*\+\s*swir/i.test(String((x && x.spectrum) || ''));
        if (dual(cam) || dual(lens)) return true;
        return spectrumBand(cam) === spectrumBand(lens);
    }

    function spectrumLabel(band) {
        return band === 'UV' ? 'UV' : (band === 'SWIR' ? 'SWIR' : tr('spectrumVisible'));
    }

    const parseMicrons = (str) => {
        const m = String(str || '').match(/([\d.]+)/);
        return m ? parseFloat(m[1]) : 0;
    };

    const parseFNumber = (str) => {
        const m = String(str || '').match(/F\s*\/?\s*([\d.]+)/i);
        return m ? parseFloat(m[1]) : 0;
    };

    /**
     * Total depth of field for a fixed-focus lens:
     *   DOF = 2 * N * c * (1 + m) / m^2
     * with N the f-number, c the circle of confusion (one pixel pitch here, the
     * usual machine-vision choice) and m the magnification.
     */
    function computeDepthOfField(magnification, fNumber, cocMm) {
        if (!(magnification > 0) || !(fNumber > 0) || !(cocMm > 0)) return null;
        return (2 * fNumber * cocMm * (1 + magnification)) / (magnification * magnification);
    }

    function setCalcNote(text, show) {
        const el = document.getElementById('calc-nearfield-note');
        if (!el) return;
        el.textContent = text || '';
        el.style.display = show ? 'block' : 'none';
    }

    // FOV = sensor * WD / f is the far-field shortcut every vendor calculator uses.
    // It drifts once WD approaches the focal length, so say so and show the exact
    // thin-lens figure rather than quietly being wrong.
    let nearFieldNote = '';
    function warnIfNearField(focalLength, workingDistance, sensorWidth, fovApprox) {
        nearFieldNote = '';
        if (!(focalLength > 0) || !(workingDistance > 0) || !(sensorWidth > 0)) return;
        if (workingDistance <= focalLength) {
            nearFieldNote = trf('noteWdBelowFocalFmt', workingDistance.toFixed(0), focalLength);
            return;
        }
        if (workingDistance >= focalLength * 10) return;
        const exact = sensorWidth * (workingDistance - focalLength) / focalLength;
        const diff = Math.abs(fovApprox - exact) / exact * 100;
        nearFieldNote = trf('noteNearFieldFmt',
            (workingDistance / focalLength).toFixed(1), diff.toFixed(0), exact.toFixed(2));
    }

    // Depth of field, minimum-object-distance and near-field notes for the FA calculator.
    function updateFaDerivedReadouts() {
        const dofRow = document.getElementById('calc-dof-row');
        const dofVal = document.getElementById('calc-dof-value');
        const focalLength = parseFloat(String(calcFocalLength.value).replace(/[^\d.]/g, ''));
        const sensorParts = String(calcSensorSize.value).split(/[×xX]/).map(v => parseFloat(v.trim()));
        const sensorWidth = sensorParts[0] || 0;
        const fovWidth = parseFloat(calcFovWidth.value) || 0;
        const wd = parseFloat(calcWorkingDistance.value) || 0;

        const notes = [];
        if (nearFieldNote) notes.push(nearFieldNote);

        // Minimum object distance from the catalog
        const mod = parseFloat(String(calcFocalLength.dataset.mod || '').replace(/[^\d.]/g, ''));
        if (mod > 0 && wd > 0 && wd < mod) {
            notes.push(trf('noteBelowModFmt', wd.toFixed(0), mod.toFixed(0)));
        }

        if (dofRow && dofVal) {
            const mag = (sensorWidth > 0 && fovWidth > 0) ? sensorWidth / fovWidth : 0;
            const fNum = parseFNumber(calcFocalLength.dataset.aperture);
            const coc = parseMicrons(calcCameraType.dataset.pixelUm) / 1000;
            const dof = computeDepthOfField(mag, fNum, coc);
            if (dof) {
                dofVal.textContent = `${dof.toFixed(2)} mm  (F${fNum}, β=${mag.toFixed(3)}, CoC ${(coc * 1000).toFixed(2)} µm)`;
                dofRow.style.display = 'flex';
            } else {
                const missing = [];
                if (!fNum) missing.push(tr('dofMissingAperture'));
                if (!coc) missing.push(tr('dofMissingPixel'));
                dofVal.textContent = missing.length ? trf('dofMissingFmt', missing.join(tr('dofAnd'))) : '—';
                dofRow.style.display = (focalLength > 0) ? 'flex' : 'none';
            }
        }

        setCalcNote(notes.join(' '), notes.length > 0);
    }

    // Initialize Searchable Selects for FA Calculator
    // Lens list is filtered based on the currently selected camera resolution
    initSearchableSelect('calc-lens-type', 'calc-lens-results', () => lensData, (lens) => {
        calcFocalLength.value = lens.focalLength || '';
        calcImageSize.value = lens.imageSize || '';
        // Needed for depth of field and for the minimum-object-distance check
        calcFocalLength.dataset.aperture = lens.aperture || '';
        calcFocalLength.dataset.mod = lens.workingDistance || '';
        calcFocalLength.dataset.spectrum = lens.spectrum || '';
        syncRingToWD();
        updateFaDerivedReadouts();
    }, (lens) => isLensCompatibleWithCameraMP(lens, faSelectedCameraMP) && isSpectrumCompatible(faSelectedCamera, lens));

    initSearchableSelect('calc-camera-type', 'calc-camera-results', () => cameraData, (cam) => {
        const dimensions = getCameraDimensions(cam);
        calcSensorSize.value = dimensions;
        calcCameraType.dataset.currentRes = cam.resolution || '';
        // Fall back to sensor size / resolution when the row has no pixelSize field,
        // so the DOF readout works for every camera in the catalog.
        const pxNum = (typeof getCameraPixelSizeNumber === 'function') ? getCameraPixelSizeNumber(cam) : 0;
        calcCameraType.dataset.pixelUm = cam.pixelSize || (pxNum ? pxNum.toFixed(3) + ' µm' : '');
        calcCameraType.dataset.spectrum = cam.spectrum || '';
        faSelectedCamera = cam;
        if (dimensions === 'N/A') {
            showToast(trf('toastNoSensorDimsFmt', cam.model), 'error', 5000);
        }

        const specBar = document.getElementById('calc-camera-spec-bar');
        const specRes = document.getElementById('calc-spec-res');
        const specPixel = document.getElementById('calc-spec-pixel');
        if (specBar) {
            specBar.classList.add('active');
            if (specRes) specRes.textContent = cam.resolution || '—';
            if (specPixel) specPixel.textContent = getCameraPixelSizeLabel(cam);
        }

        // Update selected camera MP and clear lens selection if incompatible.
        // Accept 'x' as well as '×' so a camera typed in by hand still parses.
        const resParts = String(cam.resolution || '').split(/[×xX]/).map(s => parseInt(s.trim(), 10));
        faSelectedCameraMP = (resParts[0] > 0 && resParts[1] > 0)
            ? (resParts[0] * resParts[1]) / 1000000
            : (parseFloat(cam.mp) || 0);

        // Clear current lens selection since compatibility may have changed
        const calcLensType = document.getElementById('calc-lens-type');
        if (calcLensType) {
            const currentLensModel = calcLensType.value;
            if (currentLensModel) {
                const currentLens = lensData.find(l => l.model === currentLensModel);
                const badMP = currentLens && !isLensCompatibleWithCameraMP(currentLens, faSelectedCameraMP);
                const badBand = currentLens && !isSpectrumCompatible(cam, currentLens);
                if (badMP || badBand) {
                    if (badBand) {
                        showToast(trf('toastSpectrumDropFmt', currentLens.model,
                            spectrumLabel(spectrumBand(currentLens)), spectrumLabel(spectrumBand(cam))), 'error', 6000);
                    }
                    calcLensType.value = '';
                    calcFocalLength.value = '';
                    calcImageSize.value = '';
                    calcFocalLength.dataset.aperture = '';
                    calcFocalLength.dataset.mod = '';
                }
            }
        }
        updateFaDerivedReadouts();
    });

    // Calculate FOV from Working Distance (WD → FOV)
    if (calcFovBtn) {
        calcFovBtn.addEventListener('click', () => {
            // Get focal length in mm
            const focalLengthStr = calcFocalLength.value;
            const focalLength = parseFloat(focalLengthStr.replace(/[^\d.]/g, ''));

            // Get sensor dimensions
            const sensorStr = calcSensorSize.value;
            const sensorParts = sensorStr.split(/[×xX]/).map(s => parseFloat(s.trim()));
            const sensorWidth = sensorParts[0] || 0;
            const sensorHeight = sensorParts[1] || 0;

            // Get working distance
            const workingDistance = parseFloat(calcWorkingDistance.value) || 0;

            if (!focalLength || !sensorWidth || !sensorHeight) {
                alert('Please select both Lens and Camera first!');
                return;
            }

            if (!workingDistance || (useAdapterRing.checked && workingDistance <= focalLength)) {
                alert('Please enter a valid Working Distance (must be greater than Focal Length when using an Adapter Ring)!');
                return;
            }

            if (useAdapterRing && useAdapterRing.checked) {
                const ringLength = parseFloat(calcRingLength.value) || 0;
                if (ringLength <= 0) {
                    alert('Please select an Extension Ring length from the lookup chart!');
                    return;
                }
            }

            // The extension ring's only job is to set the working distance, which the
            // manufacturer chart supplies. Once WD is known the field of view follows
            // the same relation with or without a ring, so both modes agree and
            // FOV -> WD -> FOV round-trips. (The old ring branch used M = L/f, which
            // only holds for a lens focused at infinity and made the FOV grow when a
            // ring was fitted - backwards, since a ring always magnifies.)
            const fovWidth = (sensorWidth * workingDistance) / focalLength;
            const fovHeight = (sensorHeight * workingDistance) / focalLength;
            warnIfNearField(focalLength, workingDistance, sensorWidth, fovWidth);

            calcFovWidth.value = fovWidth.toFixed(2);
            calcFovHeight.value = fovHeight.toFixed(2) + ' mm';

            // Calculate Pixel Size and Vision Error
            const resStr = calcCameraType.dataset.currentRes || '';
            const resWidth = parseInt((resStr.split(/[×xX]/)[0] || '').trim(), 10) || 1;
            const pixelSizeVal = fovWidth / resWidth;
            calcPixelSize.value = pixelSizeVal.toFixed(4);
            calcVisionError.value = (pixelSizeVal * 3).toFixed(4);
            updateFaDerivedReadouts();

            if (typeof lucide !== 'undefined') lucide.createIcons();
        });
    }

    // Calculate Working Distance from FOV (FOV → WD)
    const calcWdBtn = document.getElementById('calc-wd-btn');
    if (calcWdBtn) {
        calcWdBtn.addEventListener('click', () => {
            // Get focal length in mm
            const focalLengthStr = calcFocalLength.value;
            const focalLength = parseFloat(focalLengthStr.replace(/[^\d.]/g, ''));

            // Get sensor dimensions
            const sensorStr = calcSensorSize.value;
            const sensorParts = sensorStr.split(/[×xX]/).map(s => parseFloat(s.trim()));
            const sensorWidth = sensorParts[0] || 0;
            const sensorHeight = sensorParts[1] || 0;

            // Get FOV Width
            const fovWidth = parseFloat(calcFovWidth.value) || 0;

            if (!focalLength || !sensorWidth || !sensorHeight) {
                alert('Please select both Lens and Camera first!');
                return;
            }

            if (!fovWidth) {
                alert('Please enter FOV Width!');
                return;
            }

            // Exact inverse of the WD -> FOV direction, in both modes.
            const workingDistance = (fovWidth * focalLength) / sensorWidth;
            const fovHeight = (sensorHeight * workingDistance) / focalLength;
            warnIfNearField(focalLength, workingDistance, sensorWidth, fovWidth);

            calcWorkingDistance.value = workingDistance.toFixed(1);
            calcFovHeight.value = fovHeight.toFixed(2) + ' mm';

            // If adapter ring is used, update its length too
            if (useAdapterRing && useAdapterRing.checked) {
                syncWDToRing();
            }

            // Calculate Pixel Size and Vision Error
            const resStr = calcCameraType.dataset.currentRes || '';
            const resWidth = parseInt((resStr.split(/[×xX]/)[0] || '').trim(), 10) || 1;
            const pixelSizeVal = fovWidth / resWidth;
            calcPixelSize.value = pixelSizeVal.toFixed(4);
            calcVisionError.value = (pixelSizeVal * 3).toFixed(4);
            updateFaDerivedReadouts();

            if (typeof lucide !== 'undefined') lucide.createIcons();
        });
    }


    // ===== TELECENTRIC CALCULATOR =====
    let teleSelectedCameraMP = null;

    let teleSelectedCamera = null;

    // Diagonal (mm) of a camera sensor, from its dimensions string or sensor-size map
    function getCameraSensorDiagonal(cam) {
        if (!cam) return null;
        const dimStr = getCameraDimensions(cam);
        const p = dimStr.split(/[×xX]/).map(s => parseFloat(s.trim()));
        if (p.length >= 2 && p[0] > 0 && p[1] > 0) return Math.sqrt(p[0] * p[0] + p[1] * p[1]);
        return null;
    }

    // Image-circle diagonal (mm) a telecentric lens can cover, from its format
    function getTeleLensImageCircle(lens) {
        // Preferred: the catalog states the image circle directly (25 MP Myutron models)
        if (typeof lens.imageCircle === 'number' && lens.imageCircle > 0) return lens.imageCircle;

        const raw = (lens.sensorSize || '');
        // Same value written into sensorSize, e.g. "Ø 18.1 mm" (rows cached before imageCircle existed)
        const dia = raw.match(/\u00d8\s*([\d.]+)\s*mm/);
        if (dia) {
            const v = parseFloat(dia[1]);
            if (v > 0) return v;
        }

        const s = raw.replace(/\s/g, '').replace(',', '.');
        // Explicit values for the three legacy Computar formats
        if (s.startsWith('1.1')) return 17.6;
        if (s.startsWith('2/3')) return 11;
        if (s.startsWith('1"') || s === '1') return 16;
        // Derive from the shared sensor table (covers 1/1.8", 1/2.5", 4/3", ...)
        const dims = sensorDimensionsMap[s];
        if (dims) {
            const p = dims.split(/[×xX]/).map(v => parseFloat(v.trim()));
            if (p.length >= 2 && p[0] > 0 && p[1] > 0) {
                return Math.sqrt(p[0] * p[0] + p[1] * p[1]);
            }
        }
        return null;
    }

    // A lens is compatible when its image circle covers the camera sensor.
    // (Fallback to MP rule only when the camera diagonal is unknown.)
    function isTeleLensCompatibleWithCameraMP(lens, cameraMP, cam) {
        const camera = cam || teleSelectedCamera;
        // A SWIR lens on a visible-light camera (or the reverse) forms no usable
        // image at all, so rule the pair out before anything else.
        if (!isSpectrumCompatible(camera, lens)) return false;
        const diag = getCameraSensorDiagonal(camera);
        const circle = getTeleLensImageCircle(lens);
        if (diag !== null) {
            if (circle === null) return true;
            return diag <= circle + 0.6;
        }
        if (cameraMP === null || cameraMP === undefined) return true;
        if (circle === 11) return cameraMP <= 5.5;
        if (circle !== null) return cameraMP > 5.5;
        return true;
    }

    function getTeleLensMag(lens) {
        if (lens.mag) return String(lens.mag);
        const m = lens.model || '';
        if (/^TEC-M55/.test(m)) return '0.55';
        if (m.startsWith('TEC-M')) {
            const n = parseInt(m.substring(5, 7), 10);
            if (!isNaN(n)) return (n / 10).toFixed(1);
        } else if (m.startsWith('TEC-V')) {
            if (m.includes('0345')) return '0.34';
            if (m.startsWith('TEC-V05')) return '0.5';
            if (m.startsWith('TEC-V10')) return '1.0';
            if (m.startsWith('TEC-V03')) return '0.34';
            if (m.startsWith('TEC-V7X')) return '1.0';
        }
        const xMatch = m.match(/(\d+(?:\.\d+)?)\s*x\b/i);
        if (xMatch) return xMatch[1];
        return '1.0';
    }

    const teleCalcLensType = document.getElementById('tele-calc-lens-type');
    const teleCalcMagnification = document.getElementById('tele-calc-magnification');
    const teleCalcWdRange = document.getElementById('tele-calc-wd-range');
    const teleCalcCameraType = document.getElementById('tele-calc-camera-type');
    const teleCalcSensorSize = document.getElementById('tele-calc-sensor-size');
    const teleCalcFovWidth = document.getElementById('tele-calc-fov-width');
    const teleCalcFovHeight = document.getElementById('tele-calc-fov-height');
    const teleCalcPixelSize = document.getElementById('tele-calc-pixel-size');
    const teleCalcVisionError = document.getElementById('tele-calc-vision-error');
    const teleCalcFovBtn = document.getElementById('tele-calc-fov-btn');

    // Initialize Searchable Selects for Tele Calculator
    // Always show all Tele lenses (compatible ones sorted first) so engineers can freely test any lens
    initSearchableSelect('tele-calc-lens-type', 'tele-calc-lens-results', () => {
        if (!teleSelectedCamera) return teleLensData;
        return [...teleLensData].sort((a, b) => {
            const aOk = isTeleLensCompatibleWithCameraMP(a, teleSelectedCameraMP, teleSelectedCamera) ? 0 : 1;
            const bOk = isTeleLensCompatibleWithCameraMP(b, teleSelectedCameraMP, teleSelectedCamera) ? 0 : 1;
            return aOk - bOk;
        });
    }, (lens) => {
        teleCalcWdRange.value = lens.workingDistance || '';

        const mag = getTeleLensMag(lens);
        teleCalcMagnification.value = mag;
        // The list deliberately shows every lens, so say it out loud when the pair
        // cannot form an image at all.
        if (teleSelectedCamera && !isSpectrumCompatible(teleSelectedCamera, lens)) {
            showToast(trf('toastSpectrumBlockFmt', lens.model, spectrumLabel(spectrumBand(lens)),
                teleSelectedCamera.model, spectrumLabel(spectrumBand(teleSelectedCamera))), 'error', 6000);
        }
    });

    initSearchableSelect('tele-calc-camera-type', 'tele-calc-camera-results', () => cameraData, (cam) => {
        teleSelectedCamera = cam;
        const dimensions = getCameraDimensions(cam);
        teleCalcSensorSize.value = dimensions;
        teleCalcCameraType.dataset.currentRes = cam.resolution || '';
        if (dimensions === 'N/A') {
            showToast(trf('toastNoSensorFovFmt', cam.model), 'warning', 5000);
        }
        // Re-check the lens already in the box against the new camera's band.
        const curTeleLens = teleCalcLensType ? teleLensData.find(l => l.model === teleCalcLensType.value) : null;
        if (curTeleLens && !isSpectrumCompatible(cam, curTeleLens)) {
            showToast(trf('toastTelePairFmt', curTeleLens.model, spectrumLabel(spectrumBand(curTeleLens)),
                cam.model, spectrumLabel(spectrumBand(cam))), 'error', 6000);
            teleCalcLensType.value = '';
            if (teleCalcMagnification) teleCalcMagnification.value = '';
            if (teleCalcWdRange) teleCalcWdRange.value = '';
        }

        const resParts = cam.resolution.split(/[×xX]/).map(s => parseInt(s.trim(), 10));
        teleSelectedCameraMP = (resParts[0] * resParts[1]) / 1000000;
    });

    if (teleCalcCameraType) {
        teleCalcCameraType.addEventListener('input', () => {
            if (!teleCalcCameraType.value.trim()) {
                teleSelectedCamera = null;
                teleSelectedCameraMP = null;
                if (teleCalcSensorSize) teleCalcSensorSize.value = '';
                teleCalcCameraType.dataset.currentRes = '';
            }
        });
    }

    // Tele FOV Calculation
    if (teleCalcFovBtn) {
        teleCalcFovBtn.addEventListener('click', () => {
            const mag = parseFloat(teleCalcMagnification.value);
            const sensorStr = teleCalcSensorSize.value;
            const sensorParts = sensorStr.split(/[×xX]/).map(s => parseFloat(s.trim()));
            const sensorWidth = sensorParts[0] || 0;
            const sensorHeight = sensorParts[1] || 0;

            if (!mag || !sensorWidth || !sensorHeight) {
                alert(tr('alertPickCamLens'));
                return;
            }

            // FOV = Sensor Size / Magnification
            const fovWidth = sensorWidth / mag;
            const fovHeight = sensorHeight / mag;

            teleCalcFovWidth.value = fovWidth.toFixed(2);
            teleCalcFovHeight.value = fovHeight.toFixed(2) + ' mm';

            // Calculate Pixel Size and Vision Error
            let resStr = teleCalcCameraType.dataset.currentRes || '';
            if (!resStr && teleCalcCameraType.value) {
                const matchedCam = cameraData.find(c => c.model === teleCalcCameraType.value.trim());
                if (matchedCam && matchedCam.resolution) resStr = matchedCam.resolution;
            }
            const resWidth = parseInt((resStr.split(/[×xX]/)[0] || '').trim(), 10) || 1;
            const pixelSizeVal = fovWidth / resWidth;
            teleCalcPixelSize.value = pixelSizeVal.toFixed(4);
            teleCalcVisionError.value = (pixelSizeVal * 3).toFixed(4);

            if (typeof lucide !== 'undefined') lucide.createIcons();
        });
    }

    // Helper to extract Megapixel resolution from model name (e.g., -6MPE, -10MP, -25MP)
    // Moved before first usage (used by compatibility functions above)
    /**
     * Megapixel class of a lens. The MaxxVision catalogs state it explicitly
     * (lens.mp), so only fall back to guessing from the model name for older
     * rows that predate that field.
     */
    function getLensMP(lens) {
        if (lens && typeof lens.mp === 'number' && lens.mp > 0) return lens.mp;
        return getMPFromModel((lens && lens.model) || '');
    }

    function getMPFromModel(model) {
        const match = model.match(/-(\d+)MP/);
        if (match) return parseInt(match[1]);
        const matchE = model.match(/-(\d+)MPE/);
        if (matchE) return parseInt(matchE[1]);

        // Large Format Autofocus (AF) and Large Format (LF) default to high resolution (25MP)
        if (model.startsWith('MVL-AF') || model.startsWith('MVL-LF')) {
            return 25;
        }

        // Telecentric fallback patterns
        if (model.includes('10MP')) return 10;
        if (model.includes('5MP')) return 5;
        if (model.includes('MPC')) return 6; // Often used for 5-6MP
        return 2; // Default low resolution
    }

    // ===== VISION ACCURACY SYNC =====
    if (teleCalcVisionError && teleCalcPixelSize) {
        teleCalcVisionError.addEventListener('input', () => {
            const acc = parseFloat(teleCalcVisionError.value);
            if (!isNaN(acc)) {
                teleCalcPixelSize.value = (acc / 3).toFixed(4);
            }
        });

        teleCalcPixelSize.addEventListener('input', () => {
            const px = parseFloat(teleCalcPixelSize.value);
            if (!isNaN(px)) {
                teleCalcVisionError.value = (px * 3).toFixed(4);
            }
        });
    }

    // ===== TELE HARDWARE RECOMMENDATION (Item 4) =====
    const teleFindHardwareBtn = document.getElementById('tele-calculate-recommendation-btn');
    const teleRecGrid = document.getElementById('tele-rec-grid');

    if (teleFindHardwareBtn) {
        teleFindHardwareBtn.addEventListener('click', () => {
            const desiredFov = parseFloat(teleCalcFovWidth.value);
            const desiredAcc = parseFloat(teleCalcVisionError.value);

            if (!desiredFov || !desiredAcc) {
                alert('Please enter expected FOV Width and Target Accuracy for the Telecentric system!');
                return;
            }

            const targetPixelSize = desiredAcc / 3;
            const requiredResWidth = desiredFov / targetPixelSize;

            let recommendations = [];

            cameraData.forEach(cam => {
                const resParts = String(cam.resolution || '').split(/[×xX]/).map(s => parseInt(s.trim(), 10));
                const resW = resParts[0];
                const resH = resParts[1];

                if (resW >= requiredResWidth * 0.8) {
                    const sensorStr = getCameraDimensions(cam);
                    const sensorParts = sensorStr.split(/[×xX]/).map(s => parseFloat(s.trim()));
                    const sW = sensorParts[0];
                    const sH = sensorParts[1];

                    if (sW > 0) {
                        const recMag = sW / desiredFov;

                        let bestLens = null;
                        let minMagDiff = Infinity;

                        teleLensData.forEach(lens => {
                            // Extract magnification consistently via getTeleLensMag
                            let lensMag = parseFloat(getTeleLensMag(lens));
                            if (isNaN(lensMag) || lensMag <= 0) {
                                lensMag = 1.0;
                            }

                            const camMP = (resW * resH) / 1000000;

                            // Filter by tele compatibility rules
                            if (!isTeleLensCompatibleWithCameraMP(lens, camMP, cam)) {
                                return;
                            }

                            const diff = Math.abs(lensMag - recMag);
                            const lensMP = getLensMP(lens);
                            const resMatch = true; // Telecentric matching rules are already strictly enforced above

                            if (diff < minMagDiff) {
                                minMagDiff = diff;
                                bestLens = { ...lens, mag: lensMag, mp: lensMP, resMatch: resMatch };
                            }
                        });

                        if (bestLens) {
                            const actualFov = sW / bestLens.mag;
                            const actualPxSize = actualFov / resW;
                            const actualAcc = actualPxSize * 3;

                            const camMP = (resW * resH) / 1000000;
                            const resPenalty = bestLens.resMatch ? 0 : (camMP - bestLens.mp) * 5;

                            // Calculate match percentage for display (prioritizing accuracy)
                            const accScore = Math.max(0, 100 - (Math.abs(actualAcc - desiredAcc) / desiredAcc) * 100);
                            const fovScore = Math.max(0, 100 - (Math.abs(actualFov - desiredFov) / desiredFov) * 100);
                            const matchPercent = accScore * 0.9 + fovScore * 0.1;

                            recommendations.push({
                                camera: cam,
                                lens: bestLens,
                                actualWd: parseFloat(bestLens.workingDistance.replace(/[^\d.]/g, '')),
                                actualAcc: actualAcc,
                                actualFov: actualFov,
                                score: matchPercent
                            });
                        }
                    }
                }
            });

            // Option 1 is the closest match, so it must be the card with the highest
            // score on screen: sort by the very number the card prints. Accuracy
            // already carries 90% of that score; |d accuracy| then |d FOV| only
            // break exact ties.
            recommendations.sort((a, b) => {
                if (Math.abs(b.score - a.score) > 0.0001) {
                    return b.score - a.score;
                }
                const aAccDiff = Math.abs(a.actualAcc - desiredAcc);
                const bAccDiff = Math.abs(b.actualAcc - desiredAcc);
                if (Math.abs(aAccDiff - bAccDiff) > 0.00001) {
                    return aAccDiff - bAccDiff; // Smaller difference is better (ascending)
                }
                const aFovDiff = Math.abs(a.actualFov - desiredFov);
                const bFovDiff = Math.abs(b.actualFov - desiredFov);
                return aFovDiff - bFovDiff; // Smaller difference is better (ascending)
            });
            const top2 = pickDistinctOptions(recommendations, 2);

            if (top2.length > 0) {
                renderTeleRecommendations(top2);
            } else {
                teleRecGrid.innerHTML = '<div class="recommendation-card placeholder"><p>No matching Telecentric hardware configuration found.</p></div>';
            }
        });
    }

    // Option 1 and Option 2 have to be genuinely different hardware. The catalogue
    // carries plenty of cameras that are optically identical twins - mono/colour
    // pairs (GM/GC), or one sensor sold as two product lines (BAS/PRO) - so a plain
    // "take the top two by score" printed the same configuration twice. Collapse
    // every entry that resolves to the same optics (same lens model, same pixel
    // grid, same sensor dimensions) into one card, keep the best-scoring camera of
    // the group as its representative, and list the rest as variants so nothing is
    // hidden from the engineer.
    function optionIdentity(rec) {
        // Nominal sensor format, not the millimetre dimensions: a handful of catalogue
        // rows (e.g. 'MV-CS200-10GM V5') omit `dimensions` and fall back to the generic
        // format map, which disagrees with the explicit figure on the sibling row and
        // would otherwise pass the same physical sensor off as a second option.
        const res = String(rec.camera.resolution || '').replace(/\s+/g, '');
        const fmt = String(rec.camera.sensorSize || '').replace(/\s+/g, '');
        return [rec.lens.model, res, fmt].join('|');
    }

    function pickDistinctOptions(recs, count) {
        // recs must already be sorted best-first: the first entry of each group is
        // therefore its best, and the groups come out in representative-score order.
        const groups = new Map();
        recs.forEach(rec => {
            const key = optionIdentity(rec);
            const g = groups.get(key);
            if (!g) {
                groups.set(key, { best: rec, variants: [] });
            } else if (g.variants.length < 4
                    && rec.camera.model !== g.best.camera.model
                    && g.variants.indexOf(rec.camera.model) === -1) {
                g.variants.push(rec.camera.model);
            }
        });
        return Array.from(groups.values())
            .slice(0, count)
            .map(g => Object.assign({}, g.best, { variants: g.variants }));
    }

    function renderTeleRecommendations(recs) {
        teleRecGrid.innerHTML = '';
        recs.forEach((rec, index) => {
            const card = document.createElement('div');
            card.className = 'recommendation-card';
            card.innerHTML = `
                <div class="rec-header">
                    <span class="rec-badge" style="background: var(--purple);">TELE OPTION ${index + 1}</span>
                    <i data-lucide="check-circle" style="color: var(--purple); width: 16px;"></i>
                </div>
                <div class="rec-item">
                    <div class="rec-icon"><i data-lucide="camera" style="color: var(--purple);"></i></div>
                    <div class="rec-details">
                        <h4>${rec.camera.model}</h4>
                        <p>${rec.camera.resolution} | ${rec.camera.sensorSize}</p>
                    </div>
                </div>
                <div class="rec-item">
                    <div class="rec-icon"><i data-lucide="focus" style="color: var(--purple);"></i></div>
                    <div class="rec-details">
                        <h4>${rec.lens.model}</h4>
                        <p>Res: ${rec.lens.mp}MP | Mag: ${rec.lens.mag}x | WD: ${rec.lens.workingDistance}</p>
                    </div>
                </div>
                ${rec.variants && rec.variants.length ? `<p class="rec-variants"><i data-lucide="copy"></i> ${tr('recVariants')}: ${rec.variants.join(', ')}</p>` : ''}
                <div class="rec-stats">
                    <div class="rec-stat">
                        <span class="rec-stat-label">Actual FOV</span>
                        <span class="rec-stat-value" style="color: var(--purple);">${rec.actualFov.toFixed(2)} mm</span>
                    </div>
                    <div class="rec-stat">
                        <span class="rec-stat-label">Accuracy</span>
                        <span class="rec-stat-value" style="color: var(--purple);">${rec.actualAcc.toFixed(4)} mm</span>
                    </div>
                    <div class="rec-stat">
                        <span class="rec-stat-label">Score</span>
                        <span class="rec-stat-value" style="color: var(--purple);">${rec.score.toFixed(1)}%</span>
                    </div>
                </div>
                <button class="action-btn view-tele-rec-3d-btn" style="margin-top: 0.75rem; width: 100%; justify-content: center; gap: 0.5rem; background: rgba(139, 92, 246, 0.15); border-color: var(--purple); color: var(--purple); font-weight: 500;">
                    <i data-lucide="box"></i> Simulate 3D Telecentric Concept
                </button>
            `;
            const btn3d = card.querySelector('.view-tele-rec-3d-btn');
            if (btn3d) {
                btn3d.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const wdRange = rec.lens.workingDistance || '100';
                    const wdVal = parseFloat(wdRange.replace(/[^\d.]/g, '')) || 100;
                    // Keep the 3D rig's aspect ratio honest: take it from the sensor,
                    // not from a hard-coded 4:3.
                    const tDims = String(getCameraDimensions(rec.camera)).split(/[×xX]/).map(v => parseFloat(v.trim()));
                    const tAspect = (tDims[0] > 0 && tDims[1] > 0) ? tDims[1] / tDims[0] : 0.75;
                    open3DConceptModal({
                        cameraName: rec.camera.model,
                        sensorSize: getCameraDimensions(rec.camera),
                        lensName: rec.lens.model + ' (Telecentric)',
                        focalLength: 'β=' + (rec.lens.mag || '1.0') + 'x',
                        extensionLength: 0,
                        workingDistance: wdVal,
                        fovWidth: rec.actualFov,
                        fovHeight: rec.actualFov * tAspect,
                        pixelSize: rec.actualAcc / 3,
                        isTelecentric: true
                    });
                });
            }

            // Clicking the Option card applies its Camera & Tele Lens directly to the calculator fields
            card.title = (typeof currentLang !== 'undefined' && currentLang === 'en')
                ? 'Click to apply this Camera & Tele Lens'
                : 'Bấm để áp dụng Camera & Ống kính này vào thông số';
            card.addEventListener('click', () => {
                teleSelectedCamera = rec.camera;
                const dims = getCameraDimensions(rec.camera);
                if (teleCalcCameraType) {
                    teleCalcCameraType.value = rec.camera.model || '';
                    teleCalcCameraType.dataset.currentRes = rec.camera.resolution || '';
                }
                if (teleCalcSensorSize) teleCalcSensorSize.value = dims;
                const resParts = String(rec.camera.resolution || '').split(/[×xX]/).map(s => parseInt(s.trim(), 10));
                teleSelectedCameraMP = (resParts[0] > 0 && resParts[1] > 0)
                    ? (resParts[0] * resParts[1]) / 1000000
                    : (parseFloat(rec.camera.mp) || 0);

                if (teleCalcLensType) teleCalcLensType.value = rec.lens.model || '';
                if (teleCalcMagnification) teleCalcMagnification.value = rec.lens.mag || '';
                if (teleCalcWdRange) teleCalcWdRange.value = rec.lens.workingDistance || '';

                teleRecGrid.querySelectorAll('.recommendation-card').forEach(c => c.classList.remove('is-applied'));
                card.classList.add('is-applied');

                if (typeof showToast === 'function') {
                    const isVi = (typeof currentLang !== 'undefined' ? currentLang : 'vi') === 'vi';
                    showToast(
                        isVi
                            ? `Đã áp dụng Tele Option ${index + 1}: ${rec.camera.model} + ${rec.lens.model}`
                            : `Applied Tele Option ${index + 1}: ${rec.camera.model} + ${rec.lens.model}`,
                        'success',
                        2600
                    );
                }
            });
            teleRecGrid.appendChild(card);
        });
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }



    // ===== ADMIN PRODUCT CRUD (ADD / EDIT / DELETE MODAL) =====
    const crudModal = document.getElementById('modal-product-crud');
    const crudForm = document.getElementById('product-crud-form');
    const crudTitle = document.getElementById('crud-modal-title');
    const crudErrorMsg = document.getElementById('crud-error-msg');
    const closeCrudBtn = document.getElementById('close-crud-modal-btn');
    const cancelCrudBtn = document.getElementById('cancel-crud-modal-btn');

    let crudState = { type: 'camera', mode: 'add', originalModel: null };

    function inferCameraBrand(cam) {
        if (cam.brand) return cam.brand;
        const m = (cam.model || '');
        if (m.toLowerCase().includes('basler') || /^(acA|daA|a2A|a4A|puA)/.test(m)) return 'basler';
        if (m.toLowerCase().includes('cognex') || /^(CIC|IS|DM)/.test(m)) return 'cognex';
        return 'hik';
    }

    function refreshCatalogView(type) {
        if (type === 'camera') {
            if (searchInput && searchInput.value.trim()) {
                searchInput.dispatchEvent(new Event('input'));
            } else {
                const activeBtn = document.querySelector('.inner-tab-btn[data-category].active');
                if (activeBtn) activeBtn.click();
                else renderTable(cameraData);
            }
        } else if (type === 'fa') {
            resetLensPage('fa');
            if (searchInput && searchInput.value.trim()) {
                searchInput.dispatchEvent(new Event('input'));
            } else {
                renderLensTable(lensData);
            }
        } else if (type === 'tele') {
            resetLensPage('tele');
            if (searchInput && searchInput.value.trim()) {
                searchInput.dispatchEvent(new Event('input'));
            } else {
                renderTeleTable(teleLensData);
            }
        }
        updateSidebarDataCounts();
    }

    function closeProductCrudModal() {
        if (crudModal) {
            crudModal.style.display = 'none';
            crudModal.classList.remove('active');
        }
        if (crudErrorMsg) {
            crudErrorMsg.style.display = 'none';
            crudErrorMsg.textContent = '';
        }
    }

    // Editing must not silently drop catalog data the form never shows
    // (image, sensor model, shutter, spectrum, aperture, ...). Fields the form
    // DOES show are authoritative, so clearing one actually clears it.
    function applyProductEdit(existing, newItem, formOptionalKeys) {
        const merged = Object.assign({}, existing, newItem);
        formOptionalKeys.forEach(key => {
            if (!(key in newItem)) delete merged[key];
        });
        return merged;
    }

    // ===== PRODUCT IMAGE PICKER (CRUD modal) =====
    const CRUD_IMAGE_MAX_PX = 480;              // table thumb is 52px, lightbox ~300px
    const CRUD_IMAGE_MAX_BYTES = 180 * 1024;    // keeps localStorage well inside quota
    let crudImageData = '';                     // data: URL once an admin uploads a file

    const crudImageEls = () => ({
        box: document.getElementById('crud-product-image-preview'),
        img: document.getElementById('crud-product-image-img'),
        path: document.getElementById('crud-product-image-path'),
        file: document.getElementById('crud-product-image-file'),
        hint: document.getElementById('crud-product-image-hint')
    });

    function setCrudImageHint(text, kind) {
        const { hint } = crudImageEls();
        if (!hint) return;
        hint.textContent = text || '';
        hint.classList.toggle('is--error', kind === 'error');
        hint.classList.toggle('is--warn', kind === 'warn');
    }

    function refreshCrudImagePreview() {
        const { box, img, path } = crudImageEls();
        if (!box || !img) return;
        const src = crudImageData || (path ? path.value.trim() : '');
        if (path) path.disabled = !!crudImageData;
        if (!src) {
            img.removeAttribute('src');
            box.classList.add('is--empty');
            return;
        }
        img.onerror = () => box.classList.add('is--empty');
        img.onload = () => box.classList.remove('is--empty');
        img.src = src;
    }

    function resetCrudImage(value) {
        const { path, file } = crudImageEls();
        const val = value || '';
        crudImageData = /^data:image\//i.test(val) ? val : '';
        if (path) path.value = crudImageData ? '' : val;
        if (file) file.value = '';
        setCrudImageHint(crudImageData ? tr('imgUsingUploaded') : '');
        refreshCrudImagePreview();
    }

    function currentCrudImageValue() {
        const { path } = crudImageEls();
        return crudImageData || (path ? path.value.trim() : '');
    }

    const dataUrlBytes = (url) => {
        const i = url.indexOf(',');
        return i < 0 ? url.length : Math.ceil((url.length - i - 1) * 0.75);
    };

    // Shrink in the browser: the app has no server, so the picture is stored
    // inline and has to stay small enough for localStorage.
    function downscaleImageFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error(tr('errReadFile')));
            reader.onload = () => {
                const im = new Image();
                im.onerror = () => reject(new Error(tr('errNotImage')));
                im.onload = () => {
                    const scale = Math.min(1, CRUD_IMAGE_MAX_PX / Math.max(im.width, im.height));
                    const w = Math.max(1, Math.round(im.width * scale));
                    const h = Math.max(1, Math.round(im.height * scale));

                    const cv = document.createElement('canvas');
                    cv.width = w; cv.height = h;
                    cv.getContext('2d').drawImage(im, 0, 0, w, h);
                    const png = cv.toDataURL('image/png');

                    const cv2 = document.createElement('canvas');
                    cv2.width = w; cv2.height = h;
                    const c2 = cv2.getContext('2d');
                    c2.fillStyle = '#ffffff';
                    c2.fillRect(0, 0, w, h);
                    c2.drawImage(im, 0, 0, w, h);
                    const jpg = cv2.toDataURL('image/jpeg', 0.85);

                    // Keep transparency when the source had it and PNG stays small;
                    // otherwise take whichever encoding is smaller.
                    const alphaSource = /png|webp|gif/i.test(file.type || '');
                    const pick = (alphaSource && dataUrlBytes(png) <= CRUD_IMAGE_MAX_BYTES)
                        ? png
                        : (png.length <= jpg.length ? png : jpg);
                    resolve({ dataUrl: pick, bytes: dataUrlBytes(pick), w, h });
                };
                im.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function openProductCrudModal(type, mode, targetModel = null) {
        if (!canPerformAction(currentUser, mode === 'edit' ? 'edit' : 'create')) {
            alert(tr('errNoWritePerm'));
            return;
        }
        if (!crudModal) return;

        crudState = { type, mode, originalModel: targetModel };

        const fieldsCam = document.getElementById('crud-fields-camera');
        const fieldsFa = document.getElementById('crud-fields-fa');
        const fieldsTele = document.getElementById('crud-fields-tele');
        if (fieldsCam) fieldsCam.style.display = type === 'camera' ? 'flex' : 'none';
        if (fieldsFa) fieldsFa.style.display = type === 'fa' ? 'flex' : 'none';
        if (fieldsTele) fieldsTele.style.display = type === 'tele' ? 'flex' : 'none';

        if (crudErrorMsg) {
            crudErrorMsg.style.display = 'none';
            crudErrorMsg.textContent = '';
        }

        const labelMap = { camera: 'Camera', fa: 'FA Lens', tele: 'Telecentric Lens' };
        const iconName = mode === 'edit' ? 'edit-2' : 'plus-circle';
        if (crudTitle) {
            crudTitle.innerHTML = `<i data-lucide="${iconName}"></i> <span>${mode === 'edit' ? 'Edit' : 'Add'} ${labelMap[type]}</span>`;
        }

        if (type === 'camera') {
            const activeCatBtn = document.querySelector('.inner-tab-btn[data-category].active');
            const defaultBrand = activeCatBtn ? activeCatBtn.dataset.category : 'hik';
            const item = mode === 'edit' ? cameraData.find(c => c.model === targetModel) : null;
            document.getElementById('crud-cam-brand').value = item ? inferCameraBrand(item) : defaultBrand;
            document.getElementById('crud-cam-model').value = item ? item.model : '';
            document.getElementById('crud-cam-res').value = item ? (item.resolution || '') : '';
            document.getElementById('crud-cam-sensor').value = item ? (item.sensorSize || '') : '';
            document.getElementById('crud-cam-dims').value = item ? (item.dimensions || '') : '';
            const pxEl = document.getElementById('crud-cam-pixel');
            const fpsEl = document.getElementById('crud-cam-fps');
            const ifEl = document.getElementById('crud-cam-interface');
            const mntEl = document.getElementById('crud-cam-mount');
            if (pxEl) pxEl.value = item && item.pixelSize ? item.pixelSize : '';
            if (fpsEl) fpsEl.value = item && item.fpsShutter ? item.fpsShutter : '';
            if (ifEl) ifEl.value = item && item.interface ? item.interface : '';
            if (mntEl) mntEl.value = item && item.mount ? item.mount : '';
            resetCrudImage(item ? item.image : '');
        } else if (type === 'fa') {
            const item = mode === 'edit' ? lensData.find(l => l.model === targetModel) : null;
            document.getElementById('crud-fa-model').value = item ? item.model : '';
            document.getElementById('crud-fa-focal').value = item ? (item.focalLength || '') : '';
            document.getElementById('crud-fa-image').value = item ? (item.imageSize || '') : '';
            resetCrudImage(item ? item.image : '');
        } else if (type === 'tele') {
            const item = mode === 'edit' ? teleLensData.find(l => l.model === targetModel) : null;
            document.getElementById('crud-tele-model').value = item ? item.model : '';
            document.getElementById('crud-tele-sensor').value = item ? (item.sensorSize || '') : '';
            document.getElementById('crud-tele-wd').value = item ? (item.workingDistance || '') : '';
            document.getElementById('crud-tele-mag').value = item ? (item.mag || getTeleLensMag(item) || '') : '';
            resetCrudImage(item ? item.image : '');
        }

        crudModal.style.display = 'flex';
        crudModal.classList.add('active');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function deleteProductByModel(type, modelName) {
        if (!canPerformAction(currentUser, 'delete')) {
            alert(tr('errNoDeletePerm'));
            return;
        }
        if (!modelName) return;
        if (!confirm(`Confirm deletion of: ${modelName}?`)) return;

        if (type === 'camera') {
            const idx = cameraData.findIndex(c => c.model === modelName);
            if (idx !== -1) {
                cameraData.splice(idx, 1);
                markModelDeleted('camera', modelName);
                saveCameraData();
            }
        } else if (type === 'fa') {
            const idx = lensData.findIndex(l => l.model === modelName);
            if (idx !== -1) {
                lensData.splice(idx, 1);
                markModelDeleted('fa', modelName);
                saveLensData();
            }
        } else if (type === 'tele') {
            const idx = teleLensData.findIndex(l => l.model === modelName);
            if (idx !== -1) {
                teleLensData.splice(idx, 1);
                markModelDeleted('tele', modelName);
                saveTeleLensData();
            }
        }
        refreshCatalogView(type);
    }

    if (closeCrudBtn) closeCrudBtn.addEventListener('click', closeProductCrudModal);
    if (cancelCrudBtn) cancelCrudBtn.addEventListener('click', closeProductCrudModal);
    if (crudModal) {
        crudModal.addEventListener('click', (e) => {
            if (e.target === crudModal) closeProductCrudModal();
        });
    }

    // ----- image picker wiring -----
    (function wireCrudImagePicker() {
        const pickBtn = document.getElementById('crud-product-image-pick');
        const clearBtn = document.getElementById('crud-product-image-clear');
        const { file, path } = crudImageEls();
        if (pickBtn && file) pickBtn.addEventListener('click', () => file.click());
        if (clearBtn) clearBtn.addEventListener('click', () => resetCrudImage(''));
        if (path) path.addEventListener('input', () => {
            crudImageData = '';
            setCrudImageHint('');
            refreshCrudImagePreview();
        });
        if (file) file.addEventListener('change', () => {
            const f = file.files && file.files[0];
            if (!f) return;
            if (!/^image\//i.test(f.type)) {
                setCrudImageHint(tr('errPickImageFile'), 'error');
                file.value = '';
                return;
            }
            setCrudImageHint(tr('imgProcessing'));
            downscaleImageFile(f).then(({ dataUrl, bytes, w, h }) => {
                if (bytes > CRUD_IMAGE_MAX_BYTES) {
                    crudImageData = '';
                    file.value = '';
                    setCrudImageHint(trf('imgTooBigFmt', Math.round(bytes / 1024),
                        Math.round(CRUD_IMAGE_MAX_BYTES / 1024)), 'error');
                    refreshCrudImagePreview();
                    return;
                }
                crudImageData = dataUrl;
                if (path) path.value = '';
                setCrudImageHint(trf('imgUploadedFmt', w, h, Math.round(bytes / 1024)));
                refreshCrudImagePreview();
            }).catch(err => {
                crudImageData = '';
                file.value = '';
                setCrudImageHint(err.message || tr('errImageFailed'), 'error');
                refreshCrudImagePreview();
            });
        });
    })();

    if (crudForm) {
        crudForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!canPerformAction(currentUser, crudState.mode === 'edit' ? 'edit' : 'create')) return;

            const showErr = (msg) => {
                if (crudErrorMsg) {
                    crudErrorMsg.textContent = msg;
                    crudErrorMsg.style.display = 'block';
                }
            };

            const { type, mode, originalModel } = crudState;

            const normalizeCross = (str) => str.replace(/\s*[xX*×]\s*/g, ' × ');

            if (type === 'camera') {
                const brand = document.getElementById('crud-cam-brand').value;
                const model = document.getElementById('crud-cam-model').value.trim();
                const resolution = normalizeCross(document.getElementById('crud-cam-res').value.trim());
                const sensorSize = document.getElementById('crud-cam-sensor').value.trim();
                const dimensions = normalizeCross(document.getElementById('crud-cam-dims').value.trim());

                if (!model || !resolution || !sensorSize) {
                    showErr('Please fill in Camera Model, Resolution, and Sensor Size.');
                    return;
                }
                const duplicate = cameraData.some(c => c.model === model && (mode === 'add' || c.model !== originalModel));
                if (duplicate) {
                    showErr(`Camera model "${model}" already exists.`);
                    return;
                }

                const newItem = { model, resolution, sensorSize, brand };
                if (dimensions) newItem.dimensions = dimensions;
                const pixelSize = document.getElementById('crud-cam-pixel')?.value.trim();
                const fpsShutter = document.getElementById('crud-cam-fps')?.value.trim();
                const iface = document.getElementById('crud-cam-interface')?.value.trim();
                const mount = document.getElementById('crud-cam-mount')?.value.trim();
                if (pixelSize) newItem.pixelSize = pixelSize;
                if (fpsShutter) newItem.fpsShutter = fpsShutter;
                if (iface) newItem.interface = iface;
                if (mount) newItem.mount = mount;
                const camImage = currentCrudImageValue();
                if (camImage) newItem.image = camImage;

                if (mode === 'edit') {
                    const idx = cameraData.findIndex(c => c.model === originalModel);
                    if (idx !== -1) cameraData[idx] = applyProductEdit(cameraData[idx], newItem,
                        ['dimensions', 'pixelSize', 'fpsShutter', 'interface', 'mount', 'image']);
                    if (originalModel && originalModel !== model) markModelDeleted('camera', originalModel);
                } else {
                    cameraData.unshift(newItem);
                }
                unmarkModelDeleted('camera', model);
                saveCameraData();
                // Switch to the item's brand tab so the admin sees it immediately
                const brandBtn = document.querySelector(`.inner-tab-btn[data-category="${brand}"]`);
                if (brandBtn) brandBtn.click();
                else refreshCatalogView('camera');
            } else if (type === 'fa') {
                const model = document.getElementById('crud-fa-model').value.trim();
                const focalLength = document.getElementById('crud-fa-focal').value.trim();
                const imageSize = document.getElementById('crud-fa-image').value.trim();

                if (!model || !focalLength || !imageSize) {
                    showErr('Please fill in Model, Focal Length, and Max Sensor Format.');
                    return;
                }
                const duplicate = lensData.some(l => l.model === model && (mode === 'add' || l.model !== originalModel));
                if (duplicate) {
                    showErr(`FA Lens model "${model}" already exists.`);
                    return;
                }

                const newItem = { model, focalLength, imageSize };
                const faImage = currentCrudImageValue();
                if (faImage) newItem.image = faImage;
                if (mode === 'edit') {
                    const idx = lensData.findIndex(l => l.model === originalModel);
                    // Keep catalog data the form does not expose (brand, mp, resolution, ...)
                    if (idx !== -1) lensData[idx] = applyProductEdit(lensData[idx], newItem, ['image']);
                    if (originalModel && originalModel !== model) markModelDeleted('fa', originalModel);
                } else {
                    lensData.unshift(newItem);
                }
                unmarkModelDeleted('fa', model);
                saveLensData();
                refreshCatalogView('fa');
            } else if (type === 'tele') {
                const model = document.getElementById('crud-tele-model').value.trim();
                const sensorSize = document.getElementById('crud-tele-sensor').value.trim();
                const workingDistance = document.getElementById('crud-tele-wd').value.trim();
                const mag = document.getElementById('crud-tele-mag').value.trim();

                if (!model || !sensorSize || !workingDistance) {
                    showErr('Please fill in Model, Sensor Size, and Working Distance.');
                    return;
                }
                const duplicate = teleLensData.some(l => l.model === model && (mode === 'add' || l.model !== originalModel));
                if (duplicate) {
                    showErr(`Telecentric Lens model "${model}" already exists.`);
                    return;
                }

                const newItem = { model, sensorSize, workingDistance };
                if (mag) newItem.mag = mag;
                const teleImage = currentCrudImageValue();
                if (teleImage) newItem.image = teleImage;
                if (mode === 'edit') {
                    const idx = teleLensData.findIndex(l => l.model === originalModel);
                    // Keep catalog metadata the form does not expose (brand, aperture, spectrum, ...)
                    if (idx !== -1) teleLensData[idx] = applyProductEdit(teleLensData[idx], newItem, ['mag', 'image']);
                    if (originalModel && originalModel !== model) markModelDeleted('tele', originalModel);
                } else {
                    teleLensData.unshift(newItem);
                }
                unmarkModelDeleted('tele', model);
                saveTeleLensData();
                refreshCatalogView('tele');
            }

            closeProductCrudModal();
        });
    }

    // Header Admin Buttons: Lens Catalog (FA / Telecentric)
    const addLensBtn = document.getElementById('add-lens-btn');
    const editLensBtn = document.getElementById('edit-lens-btn');
    const deleteLensBtn = document.getElementById('delete-lens-btn');

    const getActiveLensType = () => {
        const activeTab = document.querySelector('.inner-tab-btn[data-lens-category].active');
        return activeTab && activeTab.dataset.lensCategory === 'tele' ? 'tele' : 'fa';
    };

    if (addLensBtn) {
        addLensBtn.addEventListener('click', () => {
            openProductCrudModal(getActiveLensType(), 'add');
        });
    }

    if (editLensBtn) {
        editLensBtn.addEventListener('click', () => {
            const type = getActiveLensType();
            const tbodyId = type === 'fa' ? 'lens-tbody' : 'tele-tbody';
            const selectedRow = document.querySelector(`#${tbodyId} tr.selected-row`);
            if (!selectedRow) {
                alert('Please select a lens row in the table (or click the Edit icon on a row).');
                return;
            }
            const modelName = selectedRow.querySelector('.model-name')?.textContent;
            openProductCrudModal(type, 'edit', modelName);
        });
    }

    if (deleteLensBtn) {
        deleteLensBtn.addEventListener('click', () => {
            const type = getActiveLensType();
            const tbodyId = type === 'fa' ? 'lens-tbody' : 'tele-tbody';
            const selectedRow = document.querySelector(`#${tbodyId} tr.selected-row`);
            if (!selectedRow) {
                alert('Please select a lens row in the table (or click the Delete icon on a row).');
                return;
            }
            const modelName = selectedRow.querySelector('.model-name')?.textContent;
            deleteProductByModel(type, modelName);
        });
    }

    // Header Admin Buttons: Camera Catalog
    const addCameraBtn = document.getElementById('add-camera-btn');
    const editCameraBtn = document.getElementById('edit-camera-btn');
    const deleteCameraBtn = document.getElementById('delete-camera-btn');

    if (addCameraBtn) {
        addCameraBtn.addEventListener('click', () => {
            openProductCrudModal('camera', 'add');
        });
    }

    if (editCameraBtn) {
        editCameraBtn.addEventListener('click', () => {
            const checkedModels = Array.from(selectedCameraModels);
            if (checkedModels.length === 1) {
                openProductCrudModal('camera', 'edit', checkedModels[0]);
                return;
            }
            const selectedRow = document.querySelector('#camera-tbody tr.selected-row');
            if (!selectedRow) {
                alert(tr('alertPickOneCamera'));
                return;
            }
            const modelName = selectedRow.querySelector('.model-name')?.textContent;
            openProductCrudModal('camera', 'edit', modelName);
        });
    }

    if (deleteCameraBtn) {
        deleteCameraBtn.addEventListener('click', () => {
            const checkedModels = Array.from(selectedCameraModels);
            if (checkedModels.length > 0) {
                if (!canPerformAction(currentUser, 'delete')) {
                    alert(tr('errNoDeletePerm'));
                    return;
                }
                const msg = currentLang === 'vi'
                    ? trf('confirmDeleteCamerasFmt', checkedModels.length)
                    : `Confirm deletion of ${checkedModels.length} selected camera(s)?`;
                if (!confirm(msg)) return;
                checkedModels.forEach(modelName => {
                    const idx = cameraData.findIndex(c => c.model === modelName);
                    if (idx !== -1) {
                        cameraData.splice(idx, 1);
                        markModelDeleted('camera', modelName);
                    }
                    selectedCameraModels.delete(modelName);
                });
                saveCameraData();
                refreshCatalogView('camera');
                updateBulkCameraActions();
                return;
            }
            const selectedRow = document.querySelector('#camera-tbody tr.selected-row');
            if (!selectedRow) {
                alert(tr('alertPickCamerasDelete'));
                return;
            }
            const modelName = selectedRow.querySelector('.model-name')?.textContent;
            deleteProductByModel('camera', modelName);
        });
    }

    // Export Data (JSON)
    const exportDataBtn = document.getElementById('export-data-btn');
    if (exportDataBtn) {
        exportDataBtn.addEventListener('click', () => {
            const fullData = {
                cameraData: cameraData,
                lensData: lensData,
                teleLensData: teleLensData,
                exportDate: new Date().toISOString()
            };
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullData, null, 4));
            const downloadAnchorNode = document.createElement('a');
            downloadAnchorNode.setAttribute("href", dataStr);
            downloadAnchorNode.setAttribute("download", "vision_system_data.json");
            document.body.appendChild(downloadAnchorNode);
            downloadAnchorNode.click();
            downloadAnchorNode.remove();
        });
    }

    // Import Data (JSON)
    const importDataBtn = document.getElementById('import-data-btn');
    const importDataInput = document.getElementById('import-data-input');

    if (importDataBtn && importDataInput) {
        importDataBtn.addEventListener('click', () => {
            importDataInput.click();
        });

        importDataInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importedData = JSON.parse(e.target.result);
                    if (importedData.cameraData && importedData.lensData && importedData.teleLensData) {
                        if (confirm('Confirm importing data from file? All current configuration will be replaced.')) {
                            cameraData = importedData.cameraData;
                            lensData = importedData.lensData;
                            teleLensData = importedData.teleLensData;

                            saveCameraData();
                            saveLensData();
                            saveTeleLensData();

                            // Re-render from page 1 (the whole dataset was replaced)
                            resetLensPage('fa');
                            resetLensPage('tele');
                            renderTable(cameraData);
                            renderLensTable(lensData);
                            renderTeleTable(teleLensData);

                            alert('System configuration loaded successfully!');
                        }
                    } else {
                        alert('Invalid file format. Please select a JSON configuration file exported from this application.');
                    }
                } catch (error) {
                    alert('Error reading file. Please select a valid JSON file.');
                }
            };
            reader.readAsText(file);
            importDataInput.value = ''; // Reset input
        });
    }

    const logoutBtn = document.getElementById('user-logout-trigger');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', typeof handleLogout === 'function' ? handleLogout : () => { });
    }

    // ===== LIGHTING SIMULATION — REAL-TIME 3D PBR OPTICAL RIG =====
    // Industrial vision lighting is about where the light comes from, not about
    // filtering a photo. Each light source here is built as real geometry plus a
    // procedural environment map, so a flat mirror face really does reflect the
    // zenith into a top-down camera (bright under coaxial, black under dark field)
    // and a scratch really does catch a low-angle ring. Nothing is loaded from
    // disk: every texture is drawn into a canvas at runtime.
    (function initLightingLab3D() {
        const stage = document.getElementById('lab-stage');
        const canvas3DLab = document.getElementById('light-3d-canvas');
        const fallbackEl = document.getElementById('lab-stage-fallback');
        if (!stage || !canvas3DLab) return;

        if (typeof THREE === 'undefined') {
            if (fallbackEl) fallbackEl.style.display = 'flex';
            return;
        }

        // ---------- State ----------
        const LAB = {
            sample: 'metal',
            mode: 'none',
            wavelength: 'white',
            intensity: 1.0,     // 0 .. 2
            angleDeg: 45,       // elevation of the beam above the part, degrees
            mono: false,
            view: 'camera',
            uploadedTexture: null
        };

        const WAVELENGTHS = {
            white: { hex: 0xffffff, css: '#ffffff', label: ['Tr\u1eafng 6500K', 'White 6500K'] },
            red: { hex: 0xff2a1a, css: '#ff2a1a', label: ['\u0110\u1ecf 630nm', 'Red 630nm'] },
            green: { hex: 0x2bff5a, css: '#2bff5a', label: ['L\u1ee5c 525nm', 'Green 525nm'] },
            blue: { hex: 0x3a7bff, css: '#3a7bff', label: ['Lam 470nm', 'Blue 470nm'] }
        };

        const LIGHT_LABEL = {
            'none': 'Normal',
            'coaxial': 'Coaxial',
            'dome': 'Dome Light',
            'ring-flat': 'Ring Flat',
            'ring-45': 'Ring Low Angle 45°',
            'ring-low': 'Ring Low Angle 90°',
            'bar-1': '1 Bar Light',
            'bar-2': '2 Bar Light',
            'bar-square': 'Square Bar Light',
            'backlight': 'Backlight'
        };

        // The angle slider always means one thing: the elevation of the incoming
        // beam above the surface of the part, in degrees. That is exactly what the
        // environment map and the fixture geometry are built from, so there is no
        // hidden conversion anywhere. The angle printed on a real ring light is
        // measured the other way, from the optical axis, so a catalogue "45°" ring
        // arrives at about 45° above the surface and a "90°" low angle ring arrives
        // almost flat. The defaults below follow that.
        // Takes the Vietnamese or the English half of a [vi, en] pair.
        const pickLang = (p) => Array.isArray(p) ? (isEN() ? p[1] : p[0]) : p;
        const LBL_INCIDENCE = ['G\u00f3c t\u1edbi so v\u1edbi m\u1eb7t v\u1eadt', 'Incidence angle above the part'];
        const LBL_GRAZING = ['G\u00f3c s\u01b0\u1ee3t so v\u1edbi m\u1eb7t v\u1eadt', 'Grazing angle above the part'];
        const LBL_BAR = ['G\u00f3c chi\u1ebfu c\u1ee7a thanh', 'Bar aiming angle'];
        const ANGLE_MODES = {
            'ring-flat': { fam: 'ring-flat', label: LBL_INCIDENCE, min: 55, max: 85, def: 68 },
            'ring-45': { fam: 'ring-45', label: LBL_INCIDENCE, min: 35, max: 58, def: 45 },
            'ring-low': { fam: 'ring-low', label: LBL_GRAZING, min: 3, max: 25, def: 12 },
            'bar-1': { fam: 'bar', label: LBL_BAR, min: 10, max: 75, def: 35 },
            'bar-2': { fam: 'bar', label: LBL_BAR, min: 10, max: 75, def: 35 },
            'bar-square': { fam: 'bar', label: LBL_BAR, min: 10, max: 75, def: 40 }
        };

        function elevDeg() {
            return ANGLE_MODES[LAB.mode] ? LAB.angleDeg : 45;
        }

        // Ring fixtures. R is the nominal radius. The rig keeps the ring below
        // maxY so a steep angle cannot push it up past the camera; it shrinks the
        // radius instead, which is what a real flat ring does.
        const RING_SPEC = {
            'ring-flat': { R: 58, N: 14, E: 0.105, ledR: 3.0, tube: 7, minY: 25, maxY: 165 },
            'ring-45': { R: 76, N: 14, E: 0.105, ledR: 3.0, tube: 7, minY: 12, maxY: 165 },
            'ring-low': { R: 62, N: 18, E: 0.100, ledR: 2.6, tube: 6, minY: 4, maxY: 60, spot: true }
        };

        // Where the bars sit, as azimuth angles around the part. len 0 means the
        // bar is sized from the radius so four of them close into a square.
        const BAR_SPEC = {
            'bar-1': { az: [Math.PI], lux: 3.4, len: 150, uHalf: 0.17 },
            'bar-2': { az: [Math.PI, 0], lux: 2.4, len: 150, uHalf: 0.16 },
            'bar-square': { az: [Math.PI, 0, Math.PI / 2, -Math.PI / 2], lux: 1.8, len: 0, uHalf: 0.13 }
        };

        // Every string is a [Vietnamese, English] pair; pickLang() takes the
        // side that matches the language switch in the top bar.
        const TIPS = {
            'none': {
                text: ['\u00c1nh s\u00e1ng ph\u00f2ng th\u00f4ng th\u01b0\u1eddng \u2014 ch\u1ec9 d\u00f9ng l\u00e0m m\u1ed1c so s\u00e1nh, h\u1ea7u nh\u01b0 kh\u00f4ng l\u00e0m n\u1ed5i l\u1ed7i.', 'Ordinary room light \u2014 a baseline for comparison; it brings out almost no defects.'],
                pros: [['Kh\u00f4ng c\u1ea7n thi\u1ebft b\u1ecb', 'No hardware needed'], ['Th\u1ea5y \u0111\u01b0\u1ee3c m\u00e0u s\u1eafc t\u1ef1 nhi\u00ean', 'Natural colours stay visible']],
                cons: [['T\u01b0\u01a1ng ph\u1ea3n th\u1ea5p, l\u1ed7i b\u1ec1 m\u1eb7t g\u1ea7n nh\u01b0 v\u00f4 h\u00ecnh', 'Low contrast; surface defects are nearly invisible'], ['Thay \u0111\u1ed5i theo \u00e1nh s\u00e1ng nh\u00e0 x\u01b0\u1edfng n\u00ean kh\u00f4ng l\u1eb7p l\u1ea1i \u0111\u01b0\u1ee3c', 'Varies with factory lighting, so results do not repeat']]
            },
            'coaxial': {
                text: ['\u0110\u00e8n \u0111\u1ed3ng tr\u1ee5c \u2014 \u00e1nh s\u00e1ng \u0111i d\u1ecdc tr\u1ee5c camera qua k\u00ednh b\u00e1n m\u1ea1, t\u1edbi vu\u00f4ng g\u00f3c v\u1edbi m\u1eb7t v\u1eadt.', 'Coaxial light \u2014 the beam runs down the camera axis through a splitter and hits the part head-on.'],
                pros: [['B\u1ec1 m\u1eb7t ph\u1eb3ng b\u00f3ng ph\u1ea3n chi\u1ebfu s\u00e1ng r\u1ef1c', 'A flat, glossy face reflects back bright'], ['Kh\u1eafc laser, d\u1eadp ch\u00ecm, DataMatrix tr\u00ean kim lo\u1ea1i n\u1ed5i \u0111en r\u00f5', 'Laser etching, stamped marks and DataMatrix on metal read dark and sharp'], ['Kh\u00f4ng c\u00f3 b\u00f3ng \u0111\u1ed5', 'No cast shadows']],
                cons: [['Ch\u1ec9 hi\u1ec7u qu\u1ea3 v\u1edbi b\u1ec1 m\u1eb7t ph\u1eb3ng v\u00e0 b\u00f3ng', 'Only works on flat, glossy surfaces'], ['M\u1ea5t t\u1edbi m\u1ed9t n\u1eeda \u00e1nh s\u00e1ng qua k\u00ednh b\u00e1n m\u1ea1', 'The beam splitter throws away about half the light'], ['M\u1eb7t cong hay nghi\u00eang s\u1ebd t\u1ed1i \u0111en', 'Curved or tilted faces go black']]
            },
            'dome': {
                text: ['\u0110\u00e8n v\u00f2m khu\u1ebfch t\u00e1n \u2014 \u00e1nh s\u00e1ng t\u1edbi t\u1eeb m\u1ecdi h\u01b0\u1edbng c\u1ee7a b\u00e1n c\u1ea7u, kh\u00f4ng c\u00f3 h\u01b0\u1edbng \u01b0u ti\u00ean.', 'Diffuse dome \u2014 light arrives from every direction of the hemisphere, with no preferred angle.'],
                pros: [['Tri\u1ec7t ti\u00eau \u0111i\u1ec3m l\u00f3a tr\u00ean b\u1ec1 m\u1eb7t cong v\u00e0 m\u1ed1i h\u00e0n thi\u1ebfc', 'Kills hot spots on curved surfaces and solder joints'], ['Chi\u1ebfu \u0111\u1ec1u tr\u00ean v\u1eadt nh\u0103n, g\u1ea5p, kim lo\u1ea1i b\u00f3ng', 'Even light on wrinkled, folded or shiny metal parts'], ['\u1ed4n \u0111\u1ecbnh khi v\u1eadt l\u1ec7ch v\u1ecb tr\u00ed ho\u1eb7c xoay', 'Stable when the part shifts or rotates']],
                cons: [['T\u01b0\u01a1ng ph\u1ea3n th\u1ea5p, kh\u00f4ng l\u00e0m n\u1ed5i v\u1ebft x\u01b0\u1edbc nh\u1ecf', 'Low contrast; fine scratches stay hidden'], ['V\u00f2m che m\u1ea5t kh\u00f4ng gian thao t\u00e1c, c\u1ea7n l\u1ed7 cho \u1ed1ng k\u00ednh', 'The dome eats working space and needs a hole for the lens'], ['Gi\u00e1 cao v\u00e0 c\u1ed3ng k\u1ec1nh nh\u1ea5t trong nh\u00f3m', 'The bulkiest and most expensive of the group']]
            },
            'ring-flat': {
                text: ['\u0110\u00e8n v\u00f2ng ph\u1eb3ng \u2014 v\u00f2ng LED l\u1eafp quanh \u1ed1ng k\u00ednh, chi\u1ebfu g\u1ea7n nh\u01b0 th\u1eb3ng xu\u1ed1ng.', 'Flat ring light \u2014 an LED ring around the lens firing almost straight down.'],
                pros: [['S\u00e1ng m\u1ea1nh, \u0111\u1ec1u, l\u1eafp nhanh v\u00e0 r\u1ebb nh\u1ea5t', 'Bright, even, quick to fit and the cheapest option'], ['H\u1ee3p ki\u1ec3m tra t\u1ed5ng qu\u00e1t, \u0111\u1ecdc k\u00fd t\u1ef1 tr\u00ean n\u1ec1n nh\u00e1m', 'Good for general inspection and reading characters on matt surfaces'], ['Th\u1ea5y \u0111\u01b0\u1ee3c m\u00e0u s\u1eafc v\u00e0 n\u1ed9i dung b\u1ec1 m\u1eb7t', 'Colour and surface content stay readable']],
                cons: [['T\u1ea1o v\u00f2ng l\u00f3a tr\u00ean b\u1ec1 m\u1eb7t b\u00f3ng v\u00e0 m\u1ed1i h\u00e0n thi\u1ebfc', 'Leaves a ring of glare on glossy surfaces and solder'], ['D\u1ec5 ch\u00f3i \u1edf t\u00e2m \u1ea3nh v\u1edbi chi ti\u1ebft cong', 'Blows out the centre of the frame on curved parts'], ['Kh\u00f4ng l\u00e0m n\u1ed5i khuy\u1ebft t\u1eadt n\u00f4ng', 'Does not bring out shallow defects']]
            },
            'ring-45': {
                text: ['\u0110\u00e8n v\u00f2ng g\u00f3c th\u1ea5p 45\u00b0 \u2014 LED nghi\u00eang 45\u00b0, n\u1eb1m gi\u1eefa Ring Flat v\u00e0 Low Angle 90\u00b0.', '45\u00b0 low angle ring \u2014 LEDs tilted 45\u00b0, halfway between a flat ring and a 90\u00b0 low angle ring.'],
                pros: [['V\u1eeba \u0111\u1ee7 s\u00e1ng \u0111\u1ec3 \u0111\u1ecdc b\u1ec1 m\u1eb7t, v\u1eeba l\u00e0m n\u1ed5i bi\u00ean d\u1ea1ng v\u00e0 g\u1edd', 'Bright enough to read the surface while still raising edges and steps'], ['\u00cdt l\u00f3a t\u00e2m h\u01a1n Ring Flat tr\u00ean v\u1eadt h\u01a1i b\u00f3ng', 'Less central glare than a flat ring on semi-glossy parts'], ['Ph\u00f9 h\u1ee3p ki\u1ec3m tra ch\u00e2n linh ki\u1ec7n, bavia, m\u00e9p d\u1eadp', 'Suits component legs, burrs and stamped edges']],
                cons: [['V\u1eabn c\u00f2n v\u1ec7t l\u00f3a d\u1ea1ng v\u00f2ng tr\u00ean m\u1eb7t g\u01b0\u01a1ng', 'A ring of glare still shows on mirror finishes'], ['Nh\u1ea1y v\u1edbi chi\u1ec1u cao \u0111\u1eb7t \u0111\u00e8n, ph\u1ea3i canh l\u1ea1i khi \u0111\u1ed5i v\u1eadt', 'Sensitive to mounting height; needs re-aiming for a new part'], ['Kh\u00f4ng \u0111en n\u1ec1n m\u1ea1nh nh\u01b0 g\u00f3c 90\u00b0', 'Does not darken the background as strongly as 90\u00b0']]
            },
            'ring-low': {
                text: ['\u0110\u00e8n v\u00f2ng g\u00f3c th\u1ea5p 90\u00b0 (dark field) \u2014 chi\u1ebfu s\u01b0\u1ee3t g\u1ea7n song song m\u1eb7t v\u1eadt.', '90\u00b0 low angle ring (dark field) \u2014 grazing light almost parallel to the surface.'],
                pros: [['V\u1ebft x\u01b0\u1edbc, n\u1ee9t, b\u1ee5i, g\u1edd n\u1ed5i s\u00e1ng r\u1ef1c tr\u00ean n\u1ec1n \u0111en', 'Scratches, cracks, dust and raised edges glow against a black field'], ['N\u1ed5i b\u1eadt ch\u1eef d\u1eadp n\u1ed5i v\u00e0 bi\u00ean l\u1ed7', 'Embossed text and hole edges stand out'], ['T\u01b0\u01a1ng ph\u1ea3n cao nh\u1ea5t cho khuy\u1ebft t\u1eadt n\u00f4ng', 'The highest contrast available for shallow defects']],
                cons: [['B\u1ec1 m\u1eb7t ph\u1eb3ng th\u00e0nh \u0111en ho\u00e0n to\u00e0n, kh\u00f4ng \u0111\u1ecdc \u0111\u01b0\u1ee3c n\u1ed9i dung b\u1ec1 m\u1eb7t', 'A flat surface goes completely black, so its content is unreadable'], ['Ph\u1ea3i \u0111\u1eb7t r\u1ea5t s\u00e1t v\u1eadt, kh\u00f3 b\u1ed1 tr\u00ed tr\u00ean line', 'Must sit very close to the part, which is hard to fit on a line'], ['Nh\u1ea1y v\u1edbi dung sai chi\u1ec1u cao c\u1ee7a chi ti\u1ebft', 'Sensitive to part-height tolerance']]
            },
            'bar-1': {
                text: ['M\u1ed9t thanh \u0111\u00e8n \u2014 chi\u1ebfu xi\u00ean t\u1eeb m\u1ed9t ph\u00eda, t\u1ea1o b\u00f3ng \u0111\u1ed5 c\u00f3 h\u01b0\u1edbng.', 'A single bar light \u2014 angled from one side, casting directional shadows.'],
                pros: [['L\u00e0m n\u1ed5i v\u00e2n b\u1ec1 m\u1eb7t, chi\u1ec1u cao, \u0111\u1ed9 d\u00e0y linh ki\u1ec7n', 'Brings out surface texture, height and component thickness'], ['D\u1ec5 ch\u1ec9nh g\u00f3c theo h\u01b0\u1edbng l\u1ed7i c\u1ea7n soi', 'Easy to aim along the direction of the defect'], ['Gi\u00e1 r\u1ebb, d\u1ec5 l\u1eafp tr\u00ean b\u0103ng t\u1ea3i d\u00e0i', 'Cheap and easy to mount along a long conveyor']],
                cons: [['Chi\u1ebfu kh\u00f4ng \u0111\u1ec1u, ph\u00eda xa \u0111\u00e8n b\u1ecb t\u1ed1i', 'Uneven light; the far side falls dark'], ['B\u00f3ng \u0111\u1ed5 c\u00f3 th\u1ec3 che m\u1ea5t l\u1ed7i n\u1eb1m khu\u1ea5t', 'Its shadow can hide a defect behind a feature'], ['K\u1ebft qu\u1ea3 \u0111\u1ed5i theo h\u01b0\u1edbng \u0111\u1eb7t v\u1eadt', 'The result changes with the part orientation']]
            },
            'bar-2': {
                text: ['Hai thanh \u0111\u00e8n \u0111\u1ed1i x\u1ee9ng hai b\u00ean \u2014 v\u1eabn chi\u1ebfu xi\u00ean nh\u01b0ng b\u00f9 v\u00f9ng t\u1ed1i cho nhau.', 'Two bar lights facing each other \u2014 still angled, but each fills the other dark side.'],
                pros: [['Gi\u1eef \u0111\u01b0\u1ee3c hi\u1ec7u \u1ee9ng n\u1ed5i kh\u1ed1i m\u00e0 \u0111\u1ec1u h\u01a1n m\u1ed9t thanh', 'Keeps the relief effect but lights more evenly than one bar'], ['H\u1ebft v\u00f9ng t\u1ed1i m\u1ed9t ph\u00eda, \u1ed5n \u0111\u1ecbnh khi v\u1eadt l\u1ec7ch tr\u00e1i ph\u1ea3i', 'No dark side left; stable when the part shifts left or right'], ['Hay d\u00f9ng soi b\u1ec1 m\u1eb7t d\u00e0i: thanh nh\u00f4m, d\u00e2y, t\u1ea5m', 'Common on long surfaces: extrusions, cable, sheet']],
                cons: [['V\u1eabn c\u00f2n t\u1ed1i \u1edf hai c\u1ea1nh c\u00f2n l\u1ea1i', 'The other two edges are still dark'], ['Hai b\u00f3ng \u0111\u1ed5 ng\u01b0\u1ee3c nhau c\u00f3 th\u1ec3 l\u00e0m m\u1edd g\u1edd c\u1ea1n', 'Two opposing shadows can wash out a shallow step'], ['T\u1ed1n g\u1ea5p \u0111\u00f4i kh\u00f4ng gian v\u00e0 d\u00e2y', 'Twice the space and wiring']]
            },
            'bar-square': {
                text: ['\u0110\u00e8n vu\u00f4ng b\u1ed1n thanh \u2014 b\u1ed1n thanh LED gh\u00e9p th\u00e0nh khung vu\u00f4ng quanh v\u1eadt.', 'Square bar light \u2014 four LED bars joined into a square frame around the part.'],
                pros: [['Chi\u1ebfu xi\u00ean \u0111\u1ec1u t\u1eeb b\u1ed1n ph\u00eda, g\u1ea7n nh\u01b0 kh\u00f4ng c\u00f2n v\u00f9ng t\u1ed1i', 'Angled light from all four sides, with almost no dark area left'], ['Thay \u0111\u01b0\u1ee3c \u0111\u00e8n v\u00f2ng khi c\u1ea7n FOV vu\u00f4ng, r\u1ed9ng', 'Replaces a ring light when the field of view is square and wide'], ['T\u1eebng thanh t\u1eaft b\u1eadt \u0111\u01b0\u1ee3c \u0111\u1ec3 \u0111\u1ed5i h\u01b0\u1edbng chi\u1ebfu', 'Each bar can be switched off to change the lighting direction']],
                cons: [['B\u1ed1n g\u00f3c khung v\u1eabn t\u1ed1i h\u01a1n gi\u1eefa c\u1ea1nh', 'The four corners stay darker than the middle of each side'], ['C\u1ed3ng k\u1ec1nh, chi\u1ebfm di\u1ec7n t\u00edch quanh tr\u1ea1m', 'Bulky; takes up room around the station'], ['Tr\u00ean v\u1eadt b\u00f3ng v\u1eabn th\u1ea5y b\u1ed1n v\u1ec7t l\u00f3a d\u1ea1ng thanh', 'On a glossy part you still see four bar-shaped reflections']]
            },
            'backlight': {
                text: ['\u0110\u00e8n n\u1ec1n \u2014 t\u1ea5m s\u00e1ng \u0111\u1eb7t sau v\u1eadt, camera nh\u00ecn b\u00f3ng \u0111en.', 'Backlight \u2014 a lit panel behind the part; the camera sees a silhouette.'],
                pros: [['Bi\u00ean d\u1ea1ng s\u1eafc n\u00e9t tuy\u1ec7t \u0111\u1ed1i, l\u00fd t\u01b0\u1edfng \u0111\u1ec3 \u0111o k\u00edch th\u01b0\u1edbc 2D', 'Razor-sharp outline, ideal for 2D dimensional measurement'], ['Soi l\u1ed7, soi th\u00f4ng/t\u1eafc, \u0111\u1ebfm chi ti\u1ebft', 'Checks holes, blockages and part counts'], ['K\u1ebft qu\u1ea3 \u1ed5n \u0111\u1ecbnh nh\u1ea5t, \u00edt ph\u1ee5 thu\u1ed9c b\u1ec1 m\u1eb7t', 'The most repeatable result, barely affected by the surface']],
                cons: [['Ch\u1ec9 th\u1ea5y b\u00f3ng, ho\u00e0n to\u00e0n m\u1ea5t th\u00f4ng tin b\u1ec1 m\u1eb7t', 'Only the silhouette; all surface information is lost'], ['C\u1ea7n kh\u00f4ng gian v\u00e0 \u0111\u1ed3 g\u00e1 ph\u00eda sau v\u1eadt', 'Needs space and a fixture behind the part'], ['Kh\u00f4ng d\u00f9ng \u0111\u01b0\u1ee3c cho v\u1eadt \u0111\u1eb7t tr\u00ean m\u1eb7t b\u00e0n \u0111\u1eb7c', 'Unusable for a part lying on a solid table']]
            }
        };

        // ---------- Renderer / scene ----------
        let renderer, scene, camOrtho, camPersp, controls, pmrem;
        let sampleGroup, lightGroup, fixtureGroup, envRT = null;
        let rafId = null, needsRender = true, lastW = 0, lastH = 0;
        const disposables = [];

        try {
            renderer = new THREE.WebGLRenderer({
                canvas: canvas3DLab, antialias: true, alpha: false,
                preserveDrawingBuffer: true   // so the Image Converter can read the frame
            });
        } catch (err) {
            console.error('Vision Lab: WebGL unavailable', err);
            if (fallbackEl) fallbackEl.style.display = 'flex';
            return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        // Inverse-square falloff. Without it every point light reaches the whole
        // stage at full strength, the ring glare stops being local and the table
        // blows out to white.
        renderer.physicallyCorrectLights = true;

        pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x05070b);

        // Camera View: what the vision camera actually records — orthographic,
        // straight down, so there is no perspective distortion to confuse readings.
        const FRAME_MM = 130;
        camOrtho = new THREE.OrthographicCamera(-FRAME_MM / 2, FRAME_MM / 2, FRAME_MM / 2, -FRAME_MM / 2, 1, 2000);
        camOrtho.position.set(0, 320, 0);
        camOrtho.up.set(0, 0, -1);
        camOrtho.lookAt(0, 0, 0);

        camPersp = new THREE.PerspectiveCamera(40, 1, 1, 3000);
        camPersp.position.set(300, 250, 365);

        if (typeof THREE.OrbitControls === 'function') {
            controls = new THREE.OrbitControls(camPersp, canvas3DLab);
            controls.enableDamping = true;
            controls.dampingFactor = 0.08;
            controls.target.set(0, 85, 0);
            controls.minDistance = 120;
            controls.maxDistance = 700;
            controls.enabled = false;        // Camera View is the default
            controls.update();
        }

        const activeCam = () => (LAB.view === 'setup' ? camPersp : camOrtho);

        // ---------- Procedural texture helpers ----------
        function newCanvas(w, h) {
            const c = document.createElement('canvas');
            c.width = w; c.height = h || w;
            return c;
        }

        function asTexture(cv, srgb, repeat) {
            const t = new THREE.CanvasTexture(cv);
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            if (srgb) t.encoding = THREE.sRGBEncoding;
            if (repeat) t.repeat.set(repeat, repeat);
            t.anisotropy = renderer.capabilities.getMaxAnisotropy();
            disposables.push(t);
            return t;
        }

        // Turn a grayscale height canvas into a tangent-space normal map. Light
        // only reveals a scratch if the scratch has a real surface slope.
        function heightToNormal(heightCanvas, strength) {
            const w = heightCanvas.width, h = heightCanvas.height;
            const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
            const out = newCanvas(w, h);
            const octx = out.getContext('2d');
            const img = octx.createImageData(w, h);
            const at = (x, y) => src[((((y % h) + h) % h) * w + (((x % w) + w) % w)) * 4] / 255;
            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
                    const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
                    const nx = -dx, ny = -dy, nz = 1;
                    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
                    const i = (y * w + x) * 4;
                    img.data[i] = (nx / len * 0.5 + 0.5) * 255;
                    img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
                    img.data[i + 2] = (nz / len * 0.5 + 0.5) * 255;
                    img.data[i + 3] = 255;
                }
            }
            octx.putImageData(img, 0, 0);
            return out;
        }

        // Deterministic pseudo-random so the sample looks identical every reload.
        function seeded(seed) {
            let s = seed >>> 0;
            return () => {
                s = (s * 1664525 + 1013904223) >>> 0;
                return s / 4294967296;
            };
        }

        // ---------- Sample 1: brushed metal plate, scratches + laser code ----------
        let metalMaps = null;
        function buildMetalMaps() {
            if (metalMaps) return metalMaps;
            const S = 1024;
            const rnd = seeded(20261220);

            // Height field: 0.5 = flat, darker = engraved, brighter = raised burr
            const hc = newCanvas(S);
            const hx = hc.getContext('2d');
            hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, S);

            // Fine brushing marks along X
            hx.lineWidth = 1;
            for (let i = 0; i < 520; i++) {
                const y = rnd() * S;
                const v = 128 + (rnd() - 0.5) * 4;
                hx.strokeStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
                hx.beginPath();
                hx.moveTo(rnd() * S * 0.4, y);
                hx.lineTo(rnd() * S * 0.4 + S * 0.6, y + (rnd() - 0.5) * 2);
                hx.stroke();
            }

            // Real scratches: deep, thin, random direction
            for (let i = 0; i < 46; i++) {
                const x0 = rnd() * S, y0 = rnd() * S;
                const a = rnd() * Math.PI * 2;
                const len = 40 + rnd() * 260;
                hx.lineWidth = 0.8 + rnd() * 2.2;
                hx.strokeStyle = rnd() > 0.25 ? '#3a3a3a' : '#c8c8c8';
                hx.beginPath();
                hx.moveTo(x0, y0);
                hx.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len);
                hx.stroke();
            }

            // Impact dents
            for (let i = 0; i < 7; i++) {
                const x0 = 80 + rnd() * (S - 160), y0 = 80 + rnd() * (S - 160);
                const r = 10 + rnd() * 26;
                const g = hx.createRadialGradient(x0, y0, 0, x0, y0, r);
                g.addColorStop(0, '#4a4a4a');
                g.addColorStop(0.75, '#6e6e6e');
                g.addColorStop(1, '#808080');
                hx.fillStyle = g;
                hx.beginPath(); hx.arc(x0, y0, r, 0, Math.PI * 2); hx.fill();
            }

            // Laser-etched code + 2D matrix, engraved (dark = below the surface)
            hx.fillStyle = '#2e2e2e';
            hx.font = 'bold 76px "Courier New", monospace';
            hx.textAlign = 'center';
            hx.fillText('DKV-2261-A7', S / 2, S * 0.30);
            hx.font = 'bold 44px "Courier New", monospace';
            hx.fillText('LOT 2026-12-20', S / 2, S * 0.38);
            const mx = S * 0.40, my = S * 0.62, cell = 13, n = 14;
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    const edge = (c === 0) || (r === n - 1);
                    const alt = (c % 2 === 0 && r === 0) || (r % 2 === 1 && c === n - 1);
                    if (edge || alt || rnd() > 0.52) {
                        hx.fillRect(mx + c * cell, my + r * cell, cell - 1.2, cell - 1.2);
                    }
                }
            }

            // Albedo: steel grey, engraving slightly darker (oxide from the laser)
            const ac = newCanvas(S);
            const ax = ac.getContext('2d');
            ax.fillStyle = '#b9bfc6'; ax.fillRect(0, 0, S, S);
            ax.globalAlpha = 0.5;
            ax.drawImage(hc, 0, 0);
            ax.globalAlpha = 1;

            // Roughness: machined steel, not an optical mirror. A true mirror would
            // return nothing at all off-axis, which would make a 65-degree ring look
            // the same as a 14-degree dark field. Scratches and engraving are much
            // rougher still, so they scatter - that is what dark field sees.
            const rc = newCanvas(S);
            const rx = rc.getContext('2d');
            rx.fillStyle = '#4d4d4d'; rx.fillRect(0, 0, S, S);   // 0.30 roughness
            rx.globalCompositeOperation = 'lighten';
            const hData = hx.getImageData(0, 0, S, S);
            const rImg = rx.getImageData(0, 0, S, S);
            for (let i = 0; i < hData.data.length; i += 4) {
                const dev = Math.abs(hData.data[i] - 128) / 128;     // 0 flat .. 1 feature
                const v = Math.min(255, 77 + dev * 170);
                rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = v;
                rImg.data[i + 3] = 255;
            }
            rx.globalCompositeOperation = 'source-over';
            rx.putImageData(rImg, 0, 0);

            metalMaps = {
                map: asTexture(ac, true),
                normalMap: asTexture(heightToNormal(hc, 6)),
                roughnessMap: asTexture(rc)
            };
            return metalMaps;
        }

        // ---------- Sample 2: PCB ----------
        let pcbMaps = null;
        function buildPcbMaps() {
            if (pcbMaps) return pcbMaps;
            const S = 1024;
            const rnd = seeded(77001);

            const ac = newCanvas(S); const ax = ac.getContext('2d');
            const mc = newCanvas(S); const mx2 = mc.getContext('2d');   // metalness
            const rc = newCanvas(S); const rx = rc.getContext('2d');    // roughness
            const hc = newCanvas(S); const hx = hc.getContext('2d');    // height

            ax.fillStyle = '#12502f'; ax.fillRect(0, 0, S, S);          // solder mask
            mx2.fillStyle = '#000000'; mx2.fillRect(0, 0, S, S);        // board: dielectric
            rx.fillStyle = '#c0c0c0'; rx.fillRect(0, 0, S, S);          // board: matte
            hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, S);

            // Copper traces under the mask
            ax.strokeStyle = '#17633a'; ax.lineWidth = 7; ax.lineCap = 'round';
            for (let i = 0; i < 70; i++) {
                let x = rnd() * S, y = rnd() * S;
                ax.beginPath(); ax.moveTo(x, y);
                for (let k = 0; k < 4; k++) {
                    if (rnd() > 0.5) x += (rnd() - 0.5) * 300; else y += (rnd() - 0.5) * 300;
                    ax.lineTo(x, y);
                }
                ax.stroke();
            }

            // Silkscreen
            ax.fillStyle = '#e8eef2';
            ax.font = 'bold 26px Arial'; ax.textAlign = 'left';
            ['U1', 'U2', 'C14', 'R22', 'J3', 'D7'].forEach((t, i) => {
                ax.fillText(t, 70 + (i % 3) * 320, 120 + Math.floor(i / 3) * 460);
            });

            // Solder pads: bright tin, nearly mirror — these are the glare sources
            const pad = (x, y, r) => {
                const g = ax.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
                g.addColorStop(0, '#f6f8fa'); g.addColorStop(1, '#9aa4ad');
                ax.fillStyle = g; ax.beginPath(); ax.arc(x, y, r, 0, Math.PI * 2); ax.fill();

                mx2.fillStyle = '#ffffff';
                mx2.beginPath(); mx2.arc(x, y, r, 0, Math.PI * 2); mx2.fill();

                rx.fillStyle = '#2b2b2b';   // ~0.17 roughness: shiny solder
                rx.beginPath(); rx.arc(x, y, r, 0, Math.PI * 2); rx.fill();

                const hg = hx.createRadialGradient(x, y, 0, x, y, r);
                hg.addColorStop(0, '#c4c4c4'); hg.addColorStop(1, '#808080');
                hx.fillStyle = hg; hx.beginPath(); hx.arc(x, y, r, 0, Math.PI * 2); hx.fill();
            };
            // Everything that must line up with a real part (IC legs, capacitor
            // cans, the connector) is modelled in 3D below. The texture only carries
            // loose SMD pads, so nothing here can drift out of register.
            for (let i = 0; i < 44; i++) {
                const px2 = 60 + rnd() * (S - 120);
                const py2 = 60 + rnd() * (S - 120);
                const r = 6 + rnd() * 5;
                pad(px2, py2, r);
                if (rnd() > 0.45) pad(px2 + r * 3.4, py2, r);   // the other end of a 2-pad passive
            }

            pcbMaps = {
                map: asTexture(ac, true),
                metalnessMap: asTexture(mc),
                roughnessMap: asTexture(rc),
                normalMap: asTexture(heightToNormal(hc, 7))
            };
            return pcbMaps;
        }

        // ---------- Materials & sample geometry ----------
        function makeSample(kind) {
            const g = new THREE.Group();

            if (kind === 'metal') {
                const m = buildMetalMaps();
                const mat = new THREE.MeshStandardMaterial({
                    map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap,
                    metalness: 0.92, roughness: 1.0,
                    normalScale: new THREE.Vector2(1.5, 1.5)
                });
                mat.envMapIntensity = 1;
                const plate = new THREE.Mesh(new THREE.BoxGeometry(100, 6, 100, 1, 1, 1), mat);
                plate.position.y = 3;
                plate.castShadow = true; plate.receiveShadow = true;
                g.add(plate);
                g.userData.mat = [mat];

            } else if (kind === 'pcb') {
                const p = buildPcbMaps();
                const boardMat = new THREE.MeshStandardMaterial({
                    map: p.map, metalnessMap: p.metalnessMap, roughnessMap: p.roughnessMap,
                    normalMap: p.normalMap, metalness: 1.0, roughness: 1.0
                });
                const board = new THREE.Mesh(new THREE.BoxGeometry(100, 3.2, 80), boardMat);
                board.position.y = 1.6;
                board.castShadow = true; board.receiveShadow = true;
                g.add(board);

                // Black epoxy IC packages — matte, so they stay dark under every light
                const icMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.78, metalness: 0.0 });
                const legMat = new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.18, metalness: 0.95 });
                [[-22, 0, 26, 16], [20, 0, 18, 12]].forEach(([x, , w, d]) => {
                    const ic = new THREE.Mesh(new THREE.BoxGeometry(w, 4.5, d), icMat);
                    ic.position.set(x, 3.2 + 2.25, -8);
                    ic.castShadow = true; ic.receiveShadow = true;
                    g.add(ic);
                    const nLeg = Math.round(w / 3.2);
                    for (let i = 0; i < nLeg; i++) {
                        const lx = x - w / 2 + 2 + i * ((w - 4) / (nLeg - 1));
                        [-1, 1].forEach(sgn => {
                            const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 2.6), legMat);
                            leg.position.set(lx, 3.6, -8 + sgn * (d / 2 + 1.3));
                            leg.castShadow = true;
                            g.add(leg);
                        });
                    }
                });

                // Electrolytic capacitors. The top is domed on purpose: a curved shiny
                // cap is what catches a ring light as a hard glare ring, and what a
                // dome light flattens out. A flat top-down disc would show neither.
                const canMat = new THREE.MeshStandardMaterial({ color: 0xd2d8e0, roughness: 0.10, metalness: 0.95 });
                [[-38, 24], [-25, 29], [34, 23]].forEach(([x, z]) => {
                    const body = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 9, 28), canMat);
                    body.position.set(x, 3.2 + 4.5, z);
                    body.castShadow = true; body.receiveShadow = true;
                    g.add(body);
                    const crown = new THREE.Mesh(new THREE.SphereGeometry(5.2, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), canMat);
                    crown.position.set(x, 3.2 + 9, z);
                    crown.scale.y = 0.55;
                    crown.castShadow = true;
                    g.add(crown);
                });

                // Pin header: rows of gold pins, another classic glare source
                const pinMat = new THREE.MeshStandardMaterial({ color: 0xe0bf6a, roughness: 0.16, metalness: 1.0 });
                const shroud = new THREE.Mesh(
                    new THREE.BoxGeometry(42, 5, 9),
                    new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.6, metalness: 0.05 })
                );
                shroud.position.set(10, 3.2 + 2.5, 30);
                shroud.castShadow = true; shroud.receiveShadow = true;
                g.add(shroud);
                for (let i = 0; i < 14; i++) {
                    const pin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6, 1.3), pinMat);
                    pin.position.set(10 - 20 + i * 3.0, 3.2 + 6, 30);
                    pin.castShadow = true;
                    g.add(pin);
                }
                g.userData.mat = [boardMat, icMat, legMat, canMat, pinMat];

            } else if (kind === 'mech') {
                // A toothed, perforated plate: the outline and the holes are what a
                // backlight turns into a clean black silhouette.
                const shape = new THREE.Shape();
                const teeth = 18, R = 46, r = 38;
                for (let i = 0; i <= teeth * 2; i++) {
                    const a = (i / (teeth * 2)) * Math.PI * 2;
                    const rad = (i % 2 === 0) ? R : r;
                    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
                    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
                }
                const bore = new THREE.Path();
                bore.absarc(0, 0, 13, 0, Math.PI * 2, true);
                shape.holes.push(bore);
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * Math.PI * 2 + 0.26;
                    const hole = new THREE.Path();
                    hole.absarc(Math.cos(a) * 26, Math.sin(a) * 26, 5.2, 0, Math.PI * 2, true);
                    shape.holes.push(hole);
                }
                const geo = new THREE.ExtrudeGeometry(shape, {
                    depth: 9, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.7, bevelSegments: 2, curveSegments: 24
                });
                geo.rotateX(-Math.PI / 2);
                const mat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.88, roughness: 0.32 });
                const part = new THREE.Mesh(geo, mat);
                part.position.y = 9;
                part.castShadow = true; part.receiveShadow = true;
                g.add(part);
                g.userData.mat = [mat];

            } else if (kind === 'glossy') {
                // Glossy moulded plastic: a curved surface is the classic case where a
                // ring light leaves a hot ring and only a dome removes it.
                // A hemisphere, not a lathe: a lathe profile written apex-first comes
                // out with its normals facing inward and the whole dome disappears
                // behind backface culling.
                const geo = new THREE.SphereGeometry(34, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2);
                geo.scale(1, 30 / 34, 1);
                // Light moulded plastic, not a dark navy: a pale glossy body is where
                // a hot spot is obvious, which is the whole point of this sample.
                const mat = new THREE.MeshPhysicalMaterial({
                    color: 0x8297b0, roughness: 0.06, metalness: 0.0,
                    clearcoat: 1.0, clearcoatRoughness: 0.02
                });
                const dome = new THREE.Mesh(geo, mat);
                dome.position.y = 2;
                dome.castShadow = true; dome.receiveShadow = true;
                g.add(dome);
                const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.1 });
                const base = new THREE.Mesh(new THREE.CylinderGeometry(40, 42, 4, 64), baseMat);
                base.position.y = 2;
                base.castShadow = true; base.receiveShadow = true;
                g.add(base);
                g.userData.mat = [mat, baseMat];

            } else { // uploaded 2D texture on a flat plane
                const mat = new THREE.MeshStandardMaterial({
                    map: LAB.uploadedTexture || null,
                    color: LAB.uploadedTexture ? 0xffffff : 0x9ca3af,
                    roughness: 0.55, metalness: 0.05
                });
                const plane = new THREE.Mesh(new THREE.BoxGeometry(110, 3, 82), mat);
                plane.position.y = 1.5;
                plane.receiveShadow = true; plane.castShadow = true;
                g.add(plane);
                g.userData.mat = [mat];
            }

            return g;
        }

        // The stage the part sits on. A backlight replaces it with an emitting panel.
        let stagePlate = null;
        function buildStagePlate() {
            // Black anodised stage, as on a real vision cell: a bright table would
            // bounce light back and wreck dark field and backlight contrast.
            const mat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.92, metalness: 0.08 });
            const m = new THREE.Mesh(new THREE.BoxGeometry(200, 4, 200), mat);
            m.position.y = -2;
            m.receiveShadow = true;
            m.userData.mat = mat;
            return m;
        }

        // ---------- Environment map: where the light physically comes from ----------
        // Equirectangular: x = azimuth, y = polar angle (top row = zenith).
        function buildEnvCanvas(mode, elev, cssColor) {
            const W = 768, H = 384;
            const cv = newCanvas(W, H);
            const x = cv.getContext('2d');
            const yFor = (elev) => (90 - elev) / 180 * H;    // elevation in degrees -> row

            x.fillStyle = '#000000';
            x.fillRect(0, 0, W, H);

            const band = (elevLo, elevHi, soft) => {
                const y1 = yFor(elevHi), y2 = yFor(elevLo);
                const g = x.createLinearGradient(0, y1 - soft, 0, y2 + soft);
                g.addColorStop(0, 'rgba(0,0,0,0)');
                g.addColorStop(Math.min(0.49, soft / (y2 - y1 + 2 * soft)), cssColor);
                g.addColorStop(Math.max(0.51, 1 - soft / (y2 - y1 + 2 * soft)), cssColor);
                g.addColorStop(1, 'rgba(0,0,0,0)');
                x.fillStyle = g;
                x.fillRect(0, y1 - soft, W, (y2 - y1) + 2 * soft);
            };

            const sector = (uCenter, uHalf, elevLo, elevHi) => {
                const y1 = yFor(elevHi), y2 = yFor(elevLo);
                const paint = (uc) => {
                    const x0 = (uc - uHalf) * W, x1 = (uc + uHalf) * W;
                    const g = x.createLinearGradient(x0, 0, x1, 0);
                    g.addColorStop(0, 'rgba(0,0,0,0)');
                    g.addColorStop(0.3, cssColor);
                    g.addColorStop(0.7, cssColor);
                    g.addColorStop(1, 'rgba(0,0,0,0)');
                    x.fillStyle = g;
                    x.fillRect(x0, y1, x1 - x0, y2 - y1);
                };
                paint(uCenter);
                // An equirectangular map wraps, so a sector straddling the seam has
                // to be painted a second time on the other edge.
                if (uCenter - uHalf < 0) paint(uCenter + 1);
                if (uCenter + uHalf > 1) paint(uCenter - 1);
            };
            // Three samples the environment with u = atan2(z, x) / 2pi + 0.5, so this
            // puts the bright sector on the same side as the bar that produced it.
            const uFor = (az) => {
                let u = az / (Math.PI * 2) + 0.5;
                while (u < 0) u += 1;
                while (u > 1) u -= 1;
                return u;
            };

            switch (mode) {
                case 'none':
                    // Flat room light: a dim grey sphere, a bit brighter overhead.
                    x.fillStyle = '#23262b'; x.fillRect(0, 0, W, H);
                    x.fillStyle = 'rgba(120,126,134,0.55)'; x.fillRect(0, 0, W, H * 0.5);
                    break;

                case 'coaxial':
                    // On-axis: a bright cap right at the zenith and nothing else, so a
                    // flat face mirrors it back into the lens and a tilted face does not.
                    band(70, 90, 26);
                    break;

                case 'ring-flat':
                case 'ring-45':
                    // Deliberately kept clear of the zenith: a ring never lights the
                    // part straight down the optical axis, that is what coaxial is for.
                    band(Math.max(10, elev - 9), Math.min(86, elev + 9), 11);
                    break;

                case 'ring-low':
                    // A narrow band just above the horizon. A flat face reflects it
                    // sideways, away from the camera, so the field goes black.
                    band(Math.max(3, elev - 5), elev + 5, 5);
                    break;

                case 'backlight':
                    // All emission comes from the panel below the part.
                    break;

                case 'dome':
                    // The whole upper hemisphere emits: no direction, no hot spot.
                    x.fillStyle = cssColor;
                    x.fillRect(0, 0, W, yFor(0));
                    x.fillStyle = 'rgba(0,0,0,0.55)';
                    x.fillRect(0, yFor(14), W, yFor(0) - yFor(14));
                    break;

                case 'bar-1':
                case 'bar-2':
                case 'bar-square': {
                    // One azimuthal sector per bar - that is what gives the directional
                    // shadow, and what makes two bars and four bars look different.
                    const spec = BAR_SPEC[mode];
                    spec.az.forEach(az => sector(uFor(az), spec.uHalf, elev - 13, elev + 13));
                    break;
                }
            }
            return cv;
        }

        function applyEnvironment() {
            const col = WAVELENGTHS[LAB.wavelength].css;
            const cv = buildEnvCanvas(LAB.mode, elevDeg(), col);
            const tex = new THREE.CanvasTexture(cv);
            tex.mapping = THREE.EquirectangularReflectionMapping;
            tex.encoding = THREE.sRGBEncoding;
            const rt = pmrem.fromEquirectangular(tex);
            tex.dispose();
            if (envRT) envRT.dispose();
            envRT = rt;
            scene.environment = rt.texture;
        }

        // ---------- Light rigs ----------
        function clearGroup(grp) {
            if (!grp) return;
            for (let i = grp.children.length - 1; i >= 0; i--) {
                const o = grp.children[i];
                grp.remove(o);
                o.traverse && o.traverse(n => {
                    if (n.geometry) n.geometry.dispose();
                    if (n.material && n.material.dispose && !n.userData.keepMaterial) n.material.dispose();
                });
            }
        }

        function ledMesh(color, r) {
            return new THREE.Mesh(
                new THREE.SphereGeometry(r || 2.4, 10, 8),
                new THREE.MeshBasicMaterial({ color })
            );
        }

        function buildLightRig() {
            clearGroup(lightGroup);
            clearGroup(fixtureGroup);

            const wl = WAVELENGTHS[LAB.wavelength];
            const col = wl.hex;
            const I = LAB.intensity;
            const elev = elevDeg();
            const ang = THREE.MathUtils.degToRad(elev);

            // Keep the plate under the part except for a backlight, where the part
            // must be lit from behind and nothing may bounce off the table.
            if (stagePlate) stagePlate.visible = (LAB.mode !== 'backlight');

            const addDir = (x, y, z, inten, shadow) => {
                // In physical units a directional light is irradiance in lux, so the
                // numbers below are about pi times the old ad-hoc ones.
                const d = new THREE.DirectionalLight(col, inten * I);
                d.position.set(x, y, z);
                if (shadow) {
                    d.castShadow = true;
                    d.shadow.mapSize.set(1024, 1024);
                    const c = d.shadow.camera;
                    c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.near = 1; c.far = 600;
                    d.shadow.bias = -0.0012;
                }
                lightGroup.add(d);
                return d;
            };

            switch (LAB.mode) {
                case 'none':
                    lightGroup.add(new THREE.HemisphereLight(0xdfe6ef, 0x2a2f36, 1.9 * I));
                    addDir(90, 150, 70, 1.5, true);
                    break;

                case 'coaxial': {
                    // The beam splitter sends a broad, perfectly on-axis beam down.
                    addDir(0, 200, 0.001, 1.1, false);
                    lightGroup.add(new THREE.AmbientLight(col, 0.12 * I));
                    // Fixture: housing + 45 degree splitter plate
                    const box = new THREE.Mesh(
                        new THREE.BoxGeometry(54, 44, 54),
                        new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.6, metalness: 0.4, transparent: true, opacity: 0.45 })
                    );
                    box.position.set(0, 120, 0);
                    fixtureGroup.add(box);
                    const split = new THREE.Mesh(
                        new THREE.PlaneGeometry(50, 50),
                        new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, side: THREE.DoubleSide })
                    );
                    split.position.set(0, 120, 0);
                    split.rotation.x = Math.PI / 4;
                    fixtureGroup.add(split);
                    const emitter = new THREE.Mesh(
                        new THREE.PlaneGeometry(44, 40),
                        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
                    );
                    emitter.position.set(-28, 120, 0);
                    emitter.rotation.y = Math.PI / 2;
                    fixtureGroup.add(emitter);
                    break;
                }

                case 'ring-flat':
                case 'ring-45':
                case 'ring-low': {
                    const spec = RING_SPEC[LAB.mode];
                    let R = spec.R, Y = R * Math.tan(ang);
                    if (Y > spec.maxY) { Y = spec.maxY; R = Math.max(26, Y / Math.tan(ang)); }
                    if (Y < spec.minY) { Y = spec.minY; }
                    const d2 = R * R + Y * Y;
                    for (let i = 0; i < spec.N; i++) {
                        const a = (i / spec.N) * Math.PI * 2;
                        const px = Math.cos(a) * R, pz = Math.sin(a) * R;
                        // Normalised to a fixed irradiance at the part: a real ring
                        // light keeps its rated output when you change the angle, so
                        // the slider must change the look, not the overall exposure.
                        let lt;
                        if (spec.spot) {
                            lt = new THREE.SpotLight(col, spec.E * d2 * I, R * 5, Math.PI / 5, 0.6, 2);
                            lt.target.position.set(0, 2, 0);
                            lightGroup.add(lt.target);
                        } else {
                            lt = new THREE.PointLight(col, spec.E * d2 * I, 0, 2);
                        }
                        lt.position.set(px, Y, pz);
                        lightGroup.add(lt);
                        // The LEDs sit on the inner lower edge of the housing, where
                        // they are on a real ring light and where the camera can see
                        // them in the setup view.
                        const lr = (R - spec.tube * 0.55);
                        const led = ledMesh(col, spec.ledR);
                        led.position.set(Math.cos(a) * lr, Y - spec.tube * 0.55, Math.sin(a) * lr);
                        fixtureGroup.add(led);
                    }
                    const ringBody = new THREE.Mesh(
                        new THREE.TorusGeometry(R, spec.tube, 12, 48),
                        new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.55, metalness: 0.5 })
                    );
                    ringBody.position.y = Y;
                    ringBody.rotation.x = Math.PI / 2;
                    fixtureGroup.add(ringBody);
                    break;
                }

                case 'backlight': {
                    // The panel is the only emitter; everything above is off, so the
                    // part reads as a pure silhouette with a razor edge.
                    const panelMat = new THREE.MeshBasicMaterial({ color: col });
                    const panel = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), panelMat);
                    panel.rotation.x = -Math.PI / 2;
                    panel.position.y = -6;
                    panel.userData.keepMaterial = false;
                    lightGroup.add(panel);
                    const frame = new THREE.Mesh(
                        new THREE.BoxGeometry(206, 8, 206),
                        new THREE.MeshStandardMaterial({ color: 0x272c34, roughness: 0.6, metalness: 0.4 })
                    );
                    frame.position.y = -11;
                    fixtureGroup.add(frame);
                    lightGroup.add(new THREE.AmbientLight(0xffffff, 0.10 * I));
                    break;
                }

                case 'dome': {
                    lightGroup.add(new THREE.HemisphereLight(col, 0x3a4048, 2.6 * I));
                    const dome = new THREE.Mesh(
                        new THREE.SphereGeometry(118, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2),
                        new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide, transparent: true, opacity: 0.28 })
                    );
                    dome.position.y = 0;
                    fixtureGroup.add(dome);
                    break;
                }

                case 'bar-1':
                case 'bar-2':
                case 'bar-square': {
                    const spec = BAR_SPEC[LAB.mode];
                    let R = 110, Y = R * Math.tan(ang);
                    if (Y > 170) { Y = 170; R = Math.max(55, Y / Math.tan(ang)); }
                    if (Y < 18) { Y = 18; }
                    const len = spec.len || R * 1.9;
                    spec.az.forEach(az => {
                        const px = Math.cos(az) * R, pz = Math.sin(az) * R;
                        addDir(px, Y, pz, spec.lux, true);
                        // The housing is built on the -X side and the whole group is
                        // turned to its azimuth, so every bar is identical hardware.
                        const grp = new THREE.Group();
                        // The bar itself, built at -X and tilted about its own long
                        // axis so the emitting face aims down at the part, the way an
                        // angled bar light is actually mounted on a bracket.
                        const bl = new THREE.Group();
                        bl.position.set(-R, Y, 0);
                        bl.rotation.z = -ang;
                        const body = new THREE.Mesh(
                            new THREE.BoxGeometry(12, 12, len),
                            new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.55, metalness: 0.5 })
                        );
                        bl.add(body);
                        const face = new THREE.Mesh(
                            new THREE.PlaneGeometry(10, len - 4),
                            new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
                        );
                        face.position.set(6.2, 0, 0);
                        face.rotation.y = Math.PI / 2;
                        face.rotation.z = Math.PI / 2;
                        bl.add(face);
                        grp.add(bl);
                        grp.rotation.y = Math.PI - az;
                        fixtureGroup.add(grp);
                    });
                    break;
                }
            }

            // Camera + lens body, shown only when inspecting the setup
            const camBody = new THREE.Mesh(
                new THREE.BoxGeometry(34, 34, 46),
                new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.45, metalness: 0.7 })
            );
            camBody.position.set(0, 212, 0);
            fixtureGroup.add(camBody);
            const lensBody = new THREE.Mesh(
                new THREE.CylinderGeometry(13, 13, 46, 28),
                new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.35, metalness: 0.8 })
            );
            lensBody.position.set(0, 172, 0);
            fixtureGroup.add(lensBody);

            applyEnvironment();
            applyIntensityToMaterials();
            needsRender = true;
        }

        // Intensity has exactly one meaning: a gain on every emitter, the
        // environment included. It is never applied twice.
        function applyIntensityToMaterials() {
            const k = LAB.intensity;
            scene.traverse(o => {
                if (o.isMesh && o.material && 'envMapIntensity' in o.material) {
                    o.material.envMapIntensity = k;
                    o.material.needsUpdate = false;
                }
            });
            renderer.toneMappingExposure = 0.75 + 0.45 * k;
        }

        // ---------- Scene assembly ----------
        sampleGroup = new THREE.Group();
        lightGroup = new THREE.Group();
        fixtureGroup = new THREE.Group();
        scene.add(sampleGroup, lightGroup, fixtureGroup);
        stagePlate = buildStagePlate();
        scene.add(stagePlate);

        function rebuildSample() {
            clearGroup(sampleGroup);
            sampleGroup.add(makeSample(LAB.sample));
            applyIntensityToMaterials();
            needsRender = true;
        }

        // ---------- UI wiring ----------
        const badgeEl = document.getElementById('lab-stage-badge');
        const tipTextEl = document.getElementById('light-tip-text');
        const tipListEl = document.getElementById('light-tip-list');
        const angleRow = document.getElementById('light-angle-row');
        const angleInput = document.getElementById('light-angle');
        const angleLabel = document.getElementById('light-angle-label');
        const angleVal = document.getElementById('light-angle-val');
        const intensityInput = document.getElementById('light-intensity');
        const intensityVal = document.getElementById('light-intensity-val');
        const monoCheck = document.getElementById('light-mono-mode');
        const viewHint = document.getElementById('lab-view-hint');
        const clearTexBtn = document.getElementById('light-clear-texture');

        function refreshBadge() {
            if (!badgeEl) return;
            const parts = [LIGHT_LABEL[LAB.mode] || 'Normal', pickLang(WAVELENGTHS[LAB.wavelength].label)];
            if (LAB.mono) parts.push('Mono');
            badgeEl.textContent = parts.join(' · ');
        }

        function refreshTip() {
            const t = TIPS[LAB.mode] || TIPS['none'];
            if (tipTextEl) tipTextEl.textContent = pickLang(t.text);
            if (tipListEl) {
                tipListEl.innerHTML = '';
                t.pros.forEach(p => {
                    const li = document.createElement('li');
                    li.textContent = '✔ ' + pickLang(p);
                    tipListEl.appendChild(li);
                });
                t.cons.forEach(c => {
                    const li = document.createElement('li');
                    li.textContent = '✘ ' + pickLang(c);
                    li.style.opacity = '0.8';
                    tipListEl.appendChild(li);
                });
            }
        }

        let lastAngleFam = null;
        function refreshAngleRow() {
            const cfg = ANGLE_MODES[LAB.mode];
            if (!angleRow) return;
            if (!cfg) { angleRow.style.display = 'none'; lastAngleFam = null; return; }
            angleRow.style.display = 'block';
            if (angleInput) {
                angleInput.min = cfg.min; angleInput.max = cfg.max;
                // A different kind of fixture starts at its own catalogue angle. Only
                // inside one family (the bar lights) does the angle carry over, so
                // 1, 2 and 4 bars can be compared at the same setting.
                if (cfg.fam !== lastAngleFam || LAB.angleDeg < cfg.min || LAB.angleDeg > cfg.max) {
                    LAB.angleDeg = cfg.def;
                }
                angleInput.value = LAB.angleDeg;
            }
            lastAngleFam = cfg.fam;
            if (angleLabel) angleLabel.textContent = pickLang(cfg.label);
            if (angleVal) angleVal.textContent = LAB.angleDeg + '°';
        }

        function refreshViewHint() {
            if (!viewHint) return;
            viewHint.textContent = (LAB.view === 'setup') ? tr('labViewHintSetup') : tr('labViewHintCamera');
        }

        function applyMono() {
            canvas3DLab.style.filter = LAB.mono ? 'grayscale(1)' : 'none';
        }

        document.querySelectorAll('.sample-obj-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.sample-obj-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                LAB.sample = btn.dataset.sample;
                rebuildSample();
            });
        });

        document.querySelectorAll('.light-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.light-mode-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                LAB.mode = btn.dataset.light;
                // Let refreshAngleRow fall back to the mode's own default rather than
                // clamping: a 60 degree ring angle carried into dark field would sit
                // at the top of the grazing range, which is not a dark field at all.
                refreshAngleRow();
                refreshTip();
                refreshBadge();
                buildLightRig();
            });
        });

        document.querySelectorAll('.wl-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.wl-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                LAB.wavelength = btn.dataset.wl;
                refreshBadge();
                buildLightRig();
            });
        });

        if (intensityInput) {
            intensityInput.addEventListener('input', () => {
                LAB.intensity = (parseInt(intensityInput.value, 10) || 0) / 100;
                if (intensityVal) intensityVal.textContent = intensityInput.value + '%';
                buildLightRig();
            });
        }

        if (angleInput) {
            angleInput.addEventListener('input', () => {
                LAB.angleDeg = parseInt(angleInput.value, 10) || 0;
                if (angleVal) angleVal.textContent = LAB.angleDeg + '°';
                buildLightRig();
            });
        }

        if (monoCheck) {
            monoCheck.addEventListener('change', () => {
                LAB.mono = monoCheck.checked;
                applyMono();
                refreshBadge();
            });
        }

        document.querySelectorAll('.lab-view-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.lab-view-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                LAB.view = btn.dataset.view;
                const setup = LAB.view === 'setup';
                fixtureGroup.visible = setup;
                if (controls) controls.enabled = setup;
                refreshViewHint();
                lastW = 0;   // force a resize so the camera aspect is recomputed
                needsRender = true;
            });
        });

        // Optional 2D texture on a flat plane
        const labUploadArea = document.getElementById('light-upload-area');
        const labFileInput = document.getElementById('light-file-input');
        function loadUserTexture(file) {
            if (!file || !file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const t = new THREE.Texture(img);
                    t.encoding = THREE.sRGBEncoding;
                    t.needsUpdate = true;
                    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
                    LAB.uploadedTexture = t;
                    LAB.sample = 'upload';
                    document.querySelectorAll('.sample-obj-btn').forEach(b => b.classList.remove('active'));
                    if (clearTexBtn) clearTexBtn.style.display = 'flex';
                    rebuildSample();
                    if (typeof showToast === 'function') showToast(tr('labToastTexture'), 'success');
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }
        if (labUploadArea && labFileInput) {
            labUploadArea.addEventListener('click', () => labFileInput.click());
            labUploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                labUploadArea.style.borderColor = 'var(--accent)';
            });
            labUploadArea.addEventListener('dragleave', () => {
                labUploadArea.style.borderColor = 'var(--glass-border)';
            });
            labUploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                labUploadArea.style.borderColor = 'var(--glass-border)';
                loadUserTexture(e.dataTransfer.files && e.dataTransfer.files[0]);
            });
            labFileInput.addEventListener('change', (e) => loadUserTexture(e.target.files[0]));
        }
        if (clearTexBtn) {
            clearTexBtn.addEventListener('click', () => {
                if (LAB.uploadedTexture) { LAB.uploadedTexture.dispose(); LAB.uploadedTexture = null; }
                clearTexBtn.style.display = 'none';
                LAB.sample = 'metal';
                document.querySelectorAll('.sample-obj-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.sample === 'metal');
                });
                rebuildSample();
            });
        }

        // ---------- Hand the rendered frame to the Image Converter ----------
        // The converter works on what the engineer is actually looking at, mono
        // conversion included, not on an unrelated upload.
        window.__visionLabCapture = () => {
            // Called from the Image Converter tab, by which point the lighting
            // pane is already hidden - so do not test for visibility here.
            const w = canvas3DLab.width, h = canvas3DLab.height;
            if (!renderer || w < 2 || h < 2) return false;
            renderer.render(scene, activeCam());
            processingCanvas.width = w;
            processingCanvas.height = h;
            const ctx = processingCanvas.getContext('2d');
            ctx.drawImage(canvas3DLab, 0, 0);
            if (LAB.mono) {
                const d = ctx.getImageData(0, 0, w, h);
                const px = d.data;
                for (let i = 0; i < px.length; i += 4) {
                    // Rec. 709 luma, the same weighting the CSS grayscale filter uses
                    const y = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
                    px[i] = px[i + 1] = px[i + 2] = y;
                }
                ctx.putImageData(d, 0, 0);
            }
            return true;
        };

        // ---------- Render loop ----------
        function resizeIfNeeded() {
            const w = stage.clientWidth, h = stage.clientHeight;
            if (!w || !h || (w === lastW && h === lastH)) return;
            lastW = w; lastH = h;
            renderer.setSize(w, h, false);
            const aspect = w / h;
            camOrtho.left = -FRAME_MM * aspect / 2;
            camOrtho.right = FRAME_MM * aspect / 2;
            camOrtho.top = FRAME_MM / 2;
            camOrtho.bottom = -FRAME_MM / 2;
            camOrtho.updateProjectionMatrix();
            camPersp.aspect = aspect;
            camPersp.updateProjectionMatrix();
            needsRender = true;
        }

        function tick() {
            rafId = requestAnimationFrame(tick);
            if (!stage.offsetParent) return;        // the tab is hidden: do no work
            resizeIfNeeded();
            if (controls && controls.enabled) controls.update();
            if (needsRender || (controls && controls.enabled)) {
                renderer.render(scene, activeCam());
                needsRender = false;
            }
        }

        window.addEventListener('resize', () => { lastW = 0; needsRender = true; });

        // ---------- Start ----------
        fixtureGroup.visible = false;
        refreshTip();
        refreshBadge();
        refreshAngleRow();
        refreshViewHint();
        applyMono();
        // The lab writes its own tips, badge and hints, so it redraws them itself
        // when the language switch in the top bar fires.
        onLanguageChange(() => { refreshTip(); refreshBadge(); refreshAngleRow(); refreshViewHint(); });
        rebuildSample();
        buildLightRig();
        tick();

        window.__visionLab3D = LAB;   // handy for debugging and for tests
    })();

    // ===== IMAGE CONVERTER LOGIC =====
    const convUploadArea = document.getElementById('conv-upload-area');
    const convFileInput = document.getElementById('conv-file-input');
    const convSourceCanvas = document.getElementById('conv-source-canvas');
    const convResultCanvas = document.getElementById('conv-result-canvas');
    const convModeSelect = document.getElementById('conv-mode-select');
    const convDownloadBtn = document.getElementById('conv-download-btn');
    const convSourcePlaceholder = document.getElementById('conv-source-placeholder');
    const convResultPlaceholder = document.getElementById('conv-result-placeholder');

    let originalImageData = null;

    window.updateConverterState = (imgData) => {
        originalImageData = imgData;
        if (convSourcePlaceholder) convSourcePlaceholder.style.display = 'none';
        processConversion();
        if (convDownloadBtn) convDownloadBtn.disabled = false;
    };

    if (convUploadArea) {
        convUploadArea.addEventListener('click', () => convFileInput.click());
        convFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) handleConverterFile(file);
        });
    }

    function handleConverterFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                // Setup Source Canvas
                convSourceCanvas.width = img.width;
                convSourceCanvas.height = img.height;
                const ctx = convSourceCanvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                originalImageData = ctx.getImageData(0, 0, img.width, img.height);
                convSourcePlaceholder.style.display = 'none';

                // Trigger conversion
                processConversion();
                convDownloadBtn.disabled = false;
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    function encodeBMP(imageData) {
        const width = imageData.width;
        const height = imageData.height;
        const data = imageData.data;

        // Row size in bytes (padded to 4 byte boundary)
        const rowSize = Math.floor((24 * width + 31) / 32) * 4;
        const pixelDataSize = rowSize * height;
        const fileSize = 14 + 40 + pixelDataSize;

        const buffer = new ArrayBuffer(fileSize);
        const view = new DataView(buffer);

        // --- BMP FILE HEADER (14 bytes) ---
        view.setUint16(0, 0x4D42, true); // "BM"
        view.setUint32(2, fileSize, true);
        view.setUint16(6, 0, true); // reserved 1
        view.setUint16(8, 0, true); // reserved 2
        view.setUint32(10, 14 + 40, true); // offset to pixel data

        // --- DIB HEADER (BITMAPINFOHEADER - 40 bytes) ---
        view.setUint32(14, 40, true); // size of this header
        view.setInt32(18, width, true);
        view.setInt32(22, height, true); // positive means bottom-up
        view.setUint16(26, 1, true); // planes
        view.setUint16(28, 24, true); // bit count (24-bit RGB)
        view.setUint32(30, 0, true); // compression (none)
        view.setUint32(34, pixelDataSize, true); // size of raw bitmap data
        view.setInt32(38, 2835, true); // x pixels per meter (approx 72dpi)
        view.setInt32(42, 2835, true); // y pixels per meter
        view.setUint32(46, 0, true); // colors in palette
        view.setUint32(50, 0, true); // important colors

        // --- PIXEL DATA ---
        // BMP is stored bottom-up, BGR
        let offset = 54;
        for (let y = height - 1; y >= 0; y--) {
            const rowStart = y * width * 4;
            for (let x = 0; x < width; x++) {
                const i = rowStart + (x * 4);
                view.setUint8(offset++, data[i + 2]); // B
                view.setUint8(offset++, data[i + 1]); // G
                view.setUint8(offset++, data[i]);     // R
            }
            // Padding
            for (let p = 0; p < rowSize - width * 3; p++) {
                view.setUint8(offset++, 0);
            }
        }

        return new Blob([buffer], { type: 'image/bmp' });
    }

    if (convModeSelect) {
        convModeSelect.addEventListener('change', processConversion);
    }

    function processConversion() {
        if (!originalImageData) return;

        const mode = convModeSelect.value;
        const width = originalImageData.width;
        const height = originalImageData.height;

        convResultCanvas.width = width;
        convResultCanvas.height = height;
        const ctx = convResultCanvas.getContext('2d');
        const resultImageData = ctx.createImageData(width, height);

        const src = originalImageData.data;
        const dst = resultImageData.data;

        for (let i = 0; i < src.length; i += 4) {
            const r = src[i];
            const g = src[i + 1];
            const b = src[i + 2];
            const a = src[i + 3];

            let mono = 0;

            switch (mode) {
                case 'intensity': // G601
                    mono = 0.299 * r + 0.587 * g + 0.114 * b;
                    break;
                case 'red':
                    mono = r;
                    break;
                case 'green':
                    mono = g;
                    break;
                case 'blue':
                    mono = b;
                    break;
                case 'hsi-i':
                    mono = (r + g + b) / 3;
                    break;
                case 'hsi-s': {
                    const max = Math.max(r, g, b);
                    const min = Math.min(r, g, b);
                    mono = max === 0 ? 0 : (1 - min / max) * 255;
                    break;
                }
                case 'hsi-h': {
                    // Approximate Hue calculation (0-360 mapped to 0-255)
                    const max = Math.max(r, g, b);
                    const min = Math.min(r, g, b);
                    const delta = max - min;
                    let h = 0;
                    if (delta === 0) h = 0;
                    else if (max === r) h = 60 * (((g - b) / delta) % 6);
                    else if (max === g) h = 60 * (((b - r) / delta) + 2);
                    else if (max === b) h = 60 * (((r - g) / delta) + 4);
                    if (h < 0) h += 360;
                    mono = (h / 360) * 255;
                    break;
                }
            }

            dst[i] = dst[i + 1] = dst[i + 2] = mono;
            dst[i + 3] = a;
        }

        ctx.putImageData(resultImageData, 0, 0);
        convResultPlaceholder.style.display = 'none';
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    if (convDownloadBtn) {
        convDownloadBtn.addEventListener('click', async () => {
            if (!convResultCanvas) return;

            const ctx = convResultCanvas.getContext('2d');
            const imageData = ctx.getImageData(0, 0, convResultCanvas.width, convResultCanvas.height);
            const bmpBlob = encodeBMP(imageData);
            const fileName = `mono_converted_${convModeSelect.value}.bmp`;

            // Try File System Access API (Save As Dialog)
            if ('showSaveFilePicker' in window) {
                try {
                    const handle = await window.showSaveFilePicker({
                        suggestedName: fileName,
                        types: [{
                            description: 'BMP Image',
                            accept: { 'image/bmp': ['.bmp'] },
                        }],
                    });
                    const writable = await handle.createWritable();
                    await writable.write(bmpBlob);
                    await writable.close();
                } catch (err) {
                    // User cancelled or error
                    console.log('Save cancelled or failed', err);
                }
            } else {
                // Fallback for older browsers
                const url = URL.createObjectURL(bmpBlob);
                const link = document.createElement('a');
                link.download = fileName;
                link.href = url;
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 100);
            }
        });
    }

    // Close modal on background click
    window.addEventListener('click', (e) => {
        if (e.target === loginModal) hideLoginModal();
    });

    // ===== VISION ACCURACY SYNC =====
    if (calcVisionError && calcPixelSize) {
        calcVisionError.addEventListener('input', () => {
            const acc = parseFloat(calcVisionError.value);
            if (!isNaN(acc)) {
                calcPixelSize.value = (acc / 3).toFixed(4);
            }
        });

        calcPixelSize.addEventListener('input', () => {
            const px = parseFloat(calcPixelSize.value);
            if (!isNaN(px)) {
                calcVisionError.value = (px * 3).toFixed(4);
            }
        });
    }

    // ===== HARDWARE RECOMMENDATION ALGORITHM (Item 4) =====
    const findHardwareBtn = document.getElementById('calculate-recommendation-btn');
    const recGrid = document.getElementById('rec-grid');

    if (findHardwareBtn) {
        findHardwareBtn.addEventListener('click', () => {
            const desiredFov = parseFloat(calcFovWidth.value);
            const desiredWd = parseFloat(calcWorkingDistance.value);
            const desiredAcc = parseFloat(calcVisionError.value);

            if (!desiredFov || !desiredWd || !desiredAcc) {
                alert('Please enter expected FOV Width, Working Distance, and Target Accuracy!');
                return;
            }

            const targetPixelSize = desiredAcc / 3;
            const requiredResWidth = desiredFov / targetPixelSize;

            let recommendations = [];

            // Iterate through cameras
            cameraData.forEach(cam => {
                const resParts = String(cam.resolution || '').split(/[×xX]/).map(s => parseInt(s.trim(), 10));
                const resW = resParts[0];
                const resH = resParts[1];

                if (resW >= requiredResWidth * 0.8) { // Allow slight tolerance
                    const sensorStr = getCameraDimensions(cam);
                    const sensorParts = sensorStr.split(/[×xX]/).map(s => parseFloat(s.trim()));
                    const sW = sensorParts[0];
                    const sH = sensorParts[1];

                    if (sW > 0) {
                        const recFL = (sW * desiredWd) / desiredFov;

                        // Find best matching lens
                        let bestLens = null;
                        let minFlDiff = Infinity;

                        lensData.forEach(lens => {
                            const lensFL = parseFloat(lens.focalLength.replace(/[^\d.]/g, ''));
                            const diff = Math.abs(lensFL - recFL);

                            // Image size check
                            // Explicit image-circle diameter when the catalog provides it;
                            // the imageSize string ('Ø17.6 mm (1.1")') is for display only and
                            // digit-scraping it yields nonsense such as 17.61.
                            const lensD = (typeof lens.imageCircle === 'number' && lens.imageCircle > 0)
                                ? lens.imageCircle
                                : (parseFloat(String(lens.imageSize || '').replace(/[^\d.]/g, '')) || 0);
                            const camD = Math.sqrt(sW * sW + sH * sH);

                            // Resolution compatibility check (strict tier matching)
                            const camMP = (resW * resH) / 1000000;
                            const lensMP = getLensMP(lens);
                            const [minAllowedMP, maxAllowedMP] = getAllowedLensMPRange(camMP);
                            const isCompatible = lensMP >= minAllowedMP && lensMP <= maxAllowedMP;

                            // Only consider lenses that are resolution-compatible
                            if (diff < minFlDiff && lensD >= camD * 0.9 && isCompatible) {
                                minFlDiff = diff;
                                bestLens = { ...lens, mp: lensMP, resMatch: true };
                            }
                        });

                        if (bestLens) {
                            const lensFL = parseFloat(bestLens.focalLength.replace(/[^\d.]/g, ''));
                            const actualWd = (desiredFov * lensFL) / sW;
                            const actualPxSize = desiredFov / resW;
                            const actualAcc = actualPxSize * 3;

                            const camMP = (resW * resH) / 1000000;
                            const resPenalty = bestLens.resMatch ? 0 : (camMP - bestLens.mp) * 5;

                            // Same convention as the telecentric engine: 0-100, higher is
                            // better. The old value was an unbounded distance rendered as
                            // (100 - score), which printed negative percentages.
                            const accScore = Math.max(0, 100 - (Math.abs(actualAcc - desiredAcc) / desiredAcc) * 100);
                            const wdScore = Math.max(0, 100 - (Math.abs(actualWd - desiredWd) / desiredWd) * 100);
                            const matchPercent = Math.max(0, Math.min(100,
                                accScore * 0.7 + wdScore * 0.3 - resPenalty));
                            const wdOffPercent = Math.abs(actualWd - desiredWd) / desiredWd * 100;

                            recommendations.push({
                                camera: cam,
                                lens: bestLens,
                                actualWd: actualWd,
                                actualAcc: actualAcc,
                                actualFov: desiredFov,
                                wdOffPercent: wdOffPercent,
                                score: matchPercent
                            });
                        }
                    }
                }
            });

            // Higher score is better now (0-100), matching the telecentric engine.
            // Equal scores are broken by whichever configuration lands nearer the
            // requested working distance, so Option 1 is always the closest match.
            recommendations.sort((a, b) => {
                if (Math.abs(b.score - a.score) > 0.0001) {
                    return b.score - a.score;
                }
                return Math.abs(a.actualWd - desiredWd) - Math.abs(b.actualWd - desiredWd);
            });
            const top2 = pickDistinctOptions(recommendations, 2);

            if (top2.length > 0) {
                renderRecommendations(top2);
            } else {
                recGrid.innerHTML = '<div class="recommendation-card placeholder"><p>No matching hardware configuration found. Try adjusting accuracy or modifying FOV / Working Distance.</p></div>';
            }
        });
    }

    function renderRecommendations(recs) {
        recGrid.innerHTML = '';
        recs.forEach((rec, index) => {
            const card = document.createElement('div');
            card.className = 'recommendation-card';
            card.innerHTML = `
                <div class="rec-header">
                    <span class="rec-badge">OPTION ${index + 1}</span>
                    <i data-lucide="check-circle" style="color: var(--green); width: 16px;"></i>
                </div>
                <div class="rec-item">
                    <div class="rec-icon"><i data-lucide="camera"></i></div>
                    <div class="rec-details">
                        <h4>${rec.camera.model}</h4>
                        <p>${rec.camera.resolution} | ${rec.camera.sensorSize}</p>
                    </div>
                </div>
                <div class="rec-item">
                    <div class="rec-icon"><i data-lucide="aperture"></i></div>
                    <div class="rec-details">
                        <h4>${rec.lens.model}</h4>
                        <p>Res: ${rec.lens.mp}MP | FL: ${rec.lens.focalLength} | ${rec.lens.imageSize}</p>
                    </div>
                </div>
                ${rec.variants && rec.variants.length ? `<p class="rec-variants"><i data-lucide="copy"></i> ${tr('recVariants')}: ${rec.variants.join(', ')}</p>` : ''}
                ${rec.wdOffPercent > 20 ? `<p class="rec-warn">${trf('recWdOffFmt', rec.wdOffPercent.toFixed(0))}</p>` : ''}
                <div class="rec-stats">
                    <div class="rec-stat">
                        <span class="rec-stat-label">Actual WD</span>
                        <span class="rec-stat-value">${rec.actualWd.toFixed(1)} mm</span>
                    </div>
                    <div class="rec-stat">
                        <span class="rec-stat-label">Accuracy</span>
                        <span class="rec-stat-value">${rec.actualAcc.toFixed(4)} mm</span>
                    </div>
                    <div class="rec-stat">
                        <span class="rec-stat-label">Match Score</span>
                        <span class="rec-stat-value">${rec.score.toFixed(1)}%</span>
                    </div>
                </div>
                <button class="action-btn view-rec-3d-btn" style="margin-top: 0.75rem; width: 100%; justify-content: center; gap: 0.5rem; background: rgba(0, 242, 255, 0.12); border-color: var(--accent); color: var(--accent); font-weight: 500;">
                    <i data-lucide="box"></i> Simulate 3D Concept
                </button>
            `;
            const btn3d = card.querySelector('.view-rec-3d-btn');
            if (btn3d) {
                btn3d.addEventListener('click', (e) => {
                    e.stopPropagation();
                    // Use the numbers this card was built from, not whatever is in the
                    // input boxes now, so the 3D rig matches the card.
                    const dims = String(getCameraDimensions(rec.camera)).split(/[×xX]/).map(v => parseFloat(v.trim()));
                    const aspect = (dims[0] > 0 && dims[1] > 0) ? dims[1] / dims[0] : 0.75;
                    const fovW = rec.actualFov;
                    const extLen = document.getElementById('use-adapter-ring')?.checked ? (parseFloat(document.getElementById('calc-ring-length')?.value) || 5) : 0;
                    open3DConceptModal({
                        cameraName: rec.camera.model,
                        sensorSize: getCameraDimensions(rec.camera),
                        lensName: rec.lens.model,
                        focalLength: rec.lens.focalLength,
                        extensionLength: extLen,
                        workingDistance: rec.actualWd,
                        fovWidth: fovW,
                        fovHeight: fovW * aspect,
                        pixelSize: rec.actualAcc / 3
                    });
                });
            }

            // Clicking the Option card applies its Camera & FA Lens directly to the calculator fields
            card.title = (typeof currentLang !== 'undefined' && currentLang === 'en')
                ? 'Click to apply this Camera & Lens'
                : 'Bấm để áp dụng Camera & Ống kính này vào thông số';
            card.addEventListener('click', () => {
                const cam = rec.camera;
                const lens = rec.lens;
                faSelectedCamera = cam;
                const dims = getCameraDimensions(cam);
                if (calcCameraType) {
                    calcCameraType.value = cam.model || '';
                    calcCameraType.dataset.currentRes = cam.resolution || '';
                    const pxNum = (typeof getCameraPixelSizeNumber === 'function') ? getCameraPixelSizeNumber(cam) : 0;
                    calcCameraType.dataset.pixelUm = cam.pixelSize || (pxNum ? pxNum.toFixed(3) + ' µm' : '');
                    calcCameraType.dataset.spectrum = cam.spectrum || '';
                }
                if (calcSensorSize) calcSensorSize.value = dims;

                const specBar = document.getElementById('calc-camera-spec-bar');
                const specRes = document.getElementById('calc-spec-res');
                const specPixel = document.getElementById('calc-spec-pixel');
                if (specBar) {
                    specBar.classList.add('active');
                    if (specRes) specRes.textContent = cam.resolution || '—';
                    if (specPixel) specPixel.textContent = getCameraPixelSizeLabel(cam);
                }

                const resParts = String(cam.resolution || '').split(/[×xX]/).map(s => parseInt(s.trim(), 10));
                faSelectedCameraMP = (resParts[0] > 0 && resParts[1] > 0)
                    ? (resParts[0] * resParts[1]) / 1000000
                    : (parseFloat(cam.mp) || 0);

                const calcLensInput = document.getElementById('calc-lens-type');
                if (calcLensInput) calcLensInput.value = lens.model || '';
                if (calcFocalLength) {
                    calcFocalLength.value = lens.focalLength || '';
                    calcFocalLength.dataset.aperture = lens.aperture || '';
                    calcFocalLength.dataset.mod = lens.workingDistance || '';
                    calcFocalLength.dataset.spectrum = lens.spectrum || '';
                }
                if (calcImageSize) calcImageSize.value = lens.imageSize || '';

                if (typeof syncRingToWD === 'function') syncRingToWD();
                if (typeof updateFaDerivedReadouts === 'function') updateFaDerivedReadouts();

                recGrid.querySelectorAll('.recommendation-card').forEach(c => c.classList.remove('is-applied'));
                card.classList.add('is-applied');

                if (typeof showToast === 'function') {
                    const isVi = (typeof currentLang !== 'undefined' ? currentLang : 'vi') === 'vi';
                    showToast(
                        isVi
                            ? `Đã áp dụng Option ${index + 1}: ${cam.model} + ${lens.model}`
                            : `Applied Option ${index + 1}: ${cam.model} + ${lens.model}`,
                        'success',
                        2600
                    );
                }
            });
            recGrid.appendChild(card);
        });
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // ===== THEME TOGGLE LOGIC (DROPDOWN MENU WITH 6 MODES) =====
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const themeIcon = document.getElementById('theme-icon');
    const themePopover = document.getElementById('theme-swatch-popover');
    const themeMenuItems = document.querySelectorAll('.theme-menu-item[data-theme-choice]');
    const VALID_THEMES = ['light', 'dark', 'warm', 'ocean', 'midnight', 'system'];
    const THEME_ICON_MAP = {
        light: 'sun',
        dark: 'moon',
        warm: 'eye',
        ocean: 'droplet',
        midnight: 'sparkles',
        system: 'monitor'
    };

    const sysDarkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    let currentThemeChoice = 'light';

    function applyAppTheme(themeName) {
        const choice = VALID_THEMES.includes(themeName) ? themeName : 'light';
        currentThemeChoice = choice;

        // Reset theme attributes & variant classes
        document.body.removeAttribute('data-theme');
        document.body.classList.remove('theme-warm', 'theme-ocean', 'theme-midnight');

        const resolved = (choice === 'system')
            ? (sysDarkQuery && sysDarkQuery.matches ? 'dark' : 'light')
            : choice;

        if (resolved === 'light') {
            document.body.setAttribute('data-theme', 'light');
        } else if (resolved === 'warm') {
            document.body.setAttribute('data-theme', 'light');
            document.body.classList.add('theme-warm');
        } else if (resolved === 'ocean') {
            document.body.setAttribute('data-theme', 'light');
            document.body.classList.add('theme-ocean');
        } else if (resolved === 'midnight') {
            document.body.classList.add('theme-midnight');
        }

        themeMenuItems.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.themeChoice === choice);
        });
        if (themeIcon) {
            themeIcon.setAttribute('data-lucide', THEME_ICON_MAP[choice] || 'sun');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        localStorage.setItem('vision-theme-v2', choice);
    }

    const savedTheme = localStorage.getItem('vision-theme-v2') || 'light';
    applyAppTheme(savedTheme);

    if (sysDarkQuery && sysDarkQuery.addEventListener) {
        sysDarkQuery.addEventListener('change', () => {
            if (currentThemeChoice === 'system') applyAppTheme('system');
        });
    }

    const settingsToggleBtn = document.getElementById('settings-toggle-btn');
    const settingsPopover = document.getElementById('settings-menu-popover');

    if (themeToggleBtn && themePopover) {
        themeToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (settingsPopover) settingsPopover.classList.remove('open');
            themePopover.classList.toggle('open');
        });
        document.addEventListener('click', (e) => {
            if (!themePopover.contains(e.target) && !themeToggleBtn.contains(e.target)) {
                themePopover.classList.remove('open');
            }
        });
    }

    if (settingsToggleBtn && settingsPopover) {
        settingsToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (themePopover) themePopover.classList.remove('open');
            settingsPopover.classList.toggle('open');
        });
        settingsPopover.addEventListener('click', () => {
            settingsPopover.classList.remove('open');
        });
        document.addEventListener('click', (e) => {
            if (!settingsPopover.contains(e.target) && !settingsToggleBtn.contains(e.target)) {
                settingsPopover.classList.remove('open');
            }
        });
    }

    themeMenuItems.forEach(btn => {
        btn.addEventListener('click', () => {
            applyAppTheme(btn.dataset.themeChoice);
            if (themePopover) themePopover.classList.remove('open');
        });
    });

    // ===== EXT CALCULATOR LOGIC =====
    const extData = {
        computar: {
            title: "Computar lens Extension tube chart",
            columns: ["M0814-MP2", "M1214-MP2", "M1614-MP2", "M2514-MP2", "M3514-MP", "M5018-MP2", "M7528-MP"],
            wds: [30, 39, 51, 66, 86, 111, 145, 188, 245, 318, 414],
            values: {
                "M0814-MP2": { 30: 0.5, 39: 0.5 },
                "M1214-MP2": { 30: 2, 39: 1.5, 51: 1, 66: 1, 86: 0.5 },
                "M1614-MP2": { 30: 5, 39: 4, 51: 3, 66: 2, 86: 1.5, 111: 1, 145: 0.5, 188: 0.5 },
                "M2514-MP2": { 30: 15, 39: 15, 51: 10, 66: 5, 86: 5, 111: 1 },
                "M3514-MP": { 30: 25, 39: 20, 51: 15, 66: 15, 86: 10, 111: 5, 145: 5, 188: 1 },
                "M5018-MP2": { 39: 175, 51: 90, 66: 55, 86: 35, 111: 25, 145: 15, 188: 10, 245: 10, 318: 5, 414: 2 },
                "M7528-MP": { 30: 65, 39: 55, 51: 45, 66: 35, 86: 30, 111: 20, 145: 20, 188: 10, 245: 5 }
            }
        },
        "hik-5mp": {
            title: "HIK lens Extension tube chart 5MP",
            columns: ["8", "12", "16", "25", "35", "50", "75"],
            wds: [30, 39, 51, 66, 86, 111, 145, 188, 245, 318, 414],
            values: {
                "8": { 30: "1;2", 39: "1", 51: "1;2", 66: "1", 86: "1" },
                "12": { 30: "not have ext" },
                "16": { 30: "5;6;7", 39: "5", 51: "2;3", 66: "2;3", 86: "2;3", 111: "2", 145: "2", 188: "1", 245: "1", 318: "1" },
                "25": { 30: "23;25;26;27", 51: "12", 66: "10", 86: "5", 111: "2", 145: "1;2", 188: "1;2", 245: "1;2", 318: "1;2", 414: "1" },
                "35": { 30: "not have ext" },
                "50": { 86: "45;50", 111: "30", 145: "25", 188: "15", 245: "5;10", 318: "5", 414: "1;2;5;7" },
                "75": {}
            }
        },
        "hik-6mp": {
            title: "HIK lens Extension tube chart 6MP",
            columns: ["8", "12", "16", "25", "35", "50", "75"],
            wds: [30, 39, 51, 66, 86, 111, 145, 188, 245, 318, 414],
            values: {
                "8": { 30: "1;2", 39: "1;2", 51: "1", 66: "1", 86: "1", 111: "1", 145: "1", 188: "1" },
                "12": { 30: "not have ext" },
                "16": { 30: "3", 39: "2;3", 51: "2", 66: "1;2", 86: "1;2", 111: "1;2", 145: "1;2", 188: "1", 245: "1", 318: "1", 414: "1" },
                "25": { 30: "EXT problem" },
                "35": { 30: "not have ext" },
                "50": { 51: "40", 66: "35", 86: "24", 111: "17", 145: "10;12", 188: "7;8;10", 245: "2;3;5;7", 318: "1;2;3;5;6;7", 414: "1;2;3;5;6" },
                "75": {}
            }
        }
    };

    // Load custom extension values from localStorage if available
    try {
        const savedExtData = localStorage.getItem('vision_extData');
        if (savedExtData) {
            const parsed = JSON.parse(savedExtData);
            Object.keys(parsed).forEach(brand => {
                if (extData[brand]) {
                    extData[brand].values = parsed[brand].values;
                }
            });
        }
    } catch (e) {
        console.error("Failed to load saved extData:", e);
    }

    const extBrandSelect = document.getElementById('ext-brand-select');
    const extLensSelect = document.getElementById('ext-lens-select');
    const extWdSelect = document.getElementById('ext-wd-select');
    const extResultDisplay = document.getElementById('ext-result-display');
    const extResultNote = document.getElementById('ext-result-note');
    const extInteractiveThead = document.getElementById('ext-interactive-thead');
    const extInteractiveTbody = document.getElementById('ext-interactive-tbody');
    const extEditBtn = document.getElementById('ext-edit-btn');

    function populateLenses(brand) {
        if (!extLensSelect) return;
        extLensSelect.innerHTML = '';
        const columns = extData[brand].columns;
        columns.forEach(col => {
            const opt = document.createElement('option');
            opt.value = col;
            opt.textContent = brand.startsWith('hik') ? `${col} mm` : col;
            extLensSelect.appendChild(opt);
        });
    }

    function populateWds(brand) {
        if (!extWdSelect) return;
        extWdSelect.innerHTML = '';
        const wds = extData[brand].wds;
        wds.forEach(wd => {
            const opt = document.createElement('option');
            opt.value = wd;
            opt.textContent = `${wd} mm`;
            extWdSelect.appendChild(opt);
        });
    }

    function calculateExt() {
        if (!extBrandSelect || !extLensSelect || !extWdSelect || !extResultDisplay || !extResultNote) return;

        const brand = extBrandSelect.value;
        const lens = extLensSelect.value;
        const wd = parseInt(extWdSelect.value, 10);

        if (!brand || !lens || isNaN(wd)) {
            extResultDisplay.textContent = '--';
            extResultNote.textContent = 'Select parameters to calculate';
            return;
        }

        const brandInfo = extData[brand];
        const valMap = brandInfo.values[lens] || {};
        const rawVal = valMap[wd];

        const wrapper = document.querySelector('.ext-result-wrapper');

        if (rawVal === undefined || rawVal === null || rawVal === "") {
            extResultDisplay.textContent = 'N/A';
            extResultDisplay.style.color = 'var(--text-secondary)';
            extResultNote.textContent = 'This configuration is not supported (Grey Area)';
            if (wrapper) {
                wrapper.style.borderColor = 'var(--glass-border)';
                wrapper.style.boxShadow = 'none';
                wrapper.style.background = 'rgba(255, 255, 255, 0.02)';
            }
        } else if (rawVal === 'not have ext') {
            extResultDisplay.textContent = 'None';
            extResultDisplay.style.color = 'var(--orange)';
            extResultNote.textContent = 'Extension ring not required for this working distance';
            if (wrapper) {
                wrapper.style.borderColor = 'var(--orange)';
                wrapper.style.boxShadow = '0 0 15px rgba(245, 158, 11, 0.15)';
                wrapper.style.background = 'rgba(245, 158, 11, 0.03)';
            }
        } else if (rawVal === 'EXT problem') {
            extResultDisplay.textContent = 'Error';
            extResultDisplay.style.color = 'var(--red)';
            extResultNote.textContent = 'Incompatible configuration for extension ring';
            if (wrapper) {
                wrapper.style.borderColor = 'var(--red)';
                wrapper.style.boxShadow = '0 0 15px rgba(239, 68, 68, 0.15)';
                wrapper.style.background = 'rgba(239, 68, 68, 0.03)';
            }
        } else {
            const thickness = typeof rawVal === 'number' ? `${rawVal} mm` : `${rawVal} mm`;
            extResultDisplay.textContent = thickness;
            extResultDisplay.style.color = 'var(--accent)';
            extResultNote.textContent = `Install ${thickness} extension tube ring(s) to achieve this Working Distance`;
            if (wrapper) {
                wrapper.style.borderColor = 'var(--accent)';
                wrapper.style.boxShadow = '0 0 20px var(--accent-glow)';
                wrapper.style.background = 'rgba(0, 242, 255, 0.05)';
            }
        }
    }

    function saveExtData() {
        try {
            localStorage.setItem('vision_extData', JSON.stringify(extData));
        } catch (e) {
            console.error("Failed to save extData:", e);
        }
    }

    function editSelectedExtValue() {
        if (currentUserRole !== 'Admin') {
            alert('Admin privilege required for editing.');
            return;
        }
        const brand = extBrandSelect.value;
        const lens = extLensSelect.value;
        const wd = parseInt(extWdSelect.value, 10);

        if (!brand || !lens || isNaN(wd)) {
            alert('Please select Lens and Working Distance first.');
            return;
        }

        const brandInfo = extData[brand];
        const valMap = brandInfo.values[lens] || {};
        const currentVal = valMap[wd] !== undefined ? valMap[wd] : '';

        const promptMsg = `Enter new Extension Value for:\nBrand: ${brand.toUpperCase()}\nLens: ${lens}\nWD: ${wd} mm\n\n(Example: 1;2 or 5 or "not have ext" or "EXT problem". Leave blank to clear):`;
        const newValRaw = prompt(promptMsg, currentVal);

        if (newValRaw === null) return; // User cancelled
        const newVal = newValRaw.trim();

        // Initialize lens value map if it doesn't exist
        if (!brandInfo.values[lens]) {
            brandInfo.values[lens] = {};
        }

        if (newVal === '') {
            // Remove the value
            delete brandInfo.values[lens][wd];
        } else {
            // Save as number if it is a valid positive number
            if (!isNaN(newVal) && newVal !== '' && !newVal.includes(';') && !newVal.includes(',')) {
                brandInfo.values[lens][wd] = parseFloat(newVal);
            } else {
                brandInfo.values[lens][wd] = newVal;
            }
        }

        // Save to localStorage
        saveExtData();

        // Refresh UI
        renderExtTable(brand);
        calculateExt();
    }

    if (extEditBtn) {
        extEditBtn.addEventListener('click', editSelectedExtValue);
    }

    function updateTableHighlight() {
        if (!extInteractiveTbody || !extInteractiveThead || !extLensSelect || !extWdSelect) return;
        const selectedLens = extLensSelect.value;
        const selectedWd = extWdSelect.value;

        // Remove existing highlights
        const allCells = extInteractiveTbody.querySelectorAll('.ext-cell');
        allCells.forEach(cell => {
            cell.classList.remove('highlight-row', 'highlight-col', 'highlight-cell');
            cell.style.background = '';
            cell.style.boxShadow = '';
            cell.style.borderColor = '';
            cell.style.color = '';
        });

        const allRowHeaders = extInteractiveTbody.querySelectorAll('tr');
        allRowHeaders.forEach(row => {
            const firstCell = row.querySelector('td:first-child');
            if (firstCell) {
                firstCell.style.background = 'rgba(255, 255, 255, 0.02)';
                firstCell.style.color = 'var(--text-secondary)';
            }
        });

        const allColHeaders = extInteractiveThead.querySelectorAll('th');
        allColHeaders.forEach(th => {
            th.style.background = '';
            th.style.color = '';
        });

        if (!selectedLens || !selectedWd) return;

        // Highlight column header
        const colHeader = extInteractiveThead.querySelector(`th[data-col-id="${selectedLens}"]`);
        if (colHeader) {
            colHeader.style.background = 'rgba(0, 242, 255, 0.15)';
            colHeader.style.color = 'var(--accent)';
        }

        // Highlight row first column cell (WD)
        const targetRow = extInteractiveTbody.querySelector(`tr[data-row-wd="${selectedWd}"]`);
        if (targetRow) {
            const rowHeader = targetRow.querySelector('td:first-child');
            if (rowHeader) {
                rowHeader.style.background = 'rgba(0, 242, 255, 0.15)';
                rowHeader.style.color = 'var(--accent)';
            }
        }

        // Highlight column cells
        const colCells = extInteractiveTbody.querySelectorAll(`.ext-cell[data-col-id="${selectedLens}"]`);
        colCells.forEach(cell => {
            cell.classList.add('highlight-col');
            cell.style.background = 'rgba(0, 242, 255, 0.02)';
        });

        // Highlight row cells
        if (targetRow) {
            const rowCells = targetRow.querySelectorAll('.ext-cell');
            rowCells.forEach(cell => {
                cell.classList.add('highlight-row');
                cell.style.background = cell.style.background ? 'rgba(0, 242, 255, 0.04)' : 'rgba(0, 242, 255, 0.02)';
            });
        }

        // Highlight intersection cell
        const intersectionCell = extInteractiveTbody.querySelector(`.ext-cell[data-col-id="${selectedLens}"][data-row-wd="${selectedWd}"]`);
        if (intersectionCell) {
            intersectionCell.classList.add('highlight-cell');
            intersectionCell.style.background = 'rgba(0, 242, 255, 0.2)';
            intersectionCell.style.borderColor = 'var(--accent)';
            intersectionCell.style.boxShadow = '0 0 10px var(--accent-glow)';
            intersectionCell.style.color = '#fff';
        }
    }

    function renderExtTable(brand) {
        if (!extInteractiveThead || !extInteractiveTbody) return;
        const brandInfo = extData[brand];
        const columns = brandInfo.columns;
        const wds = brandInfo.wds;

        // Render Head
        let headHtml = `<tr><th style="width: 100px; text-align: center; background: rgba(0, 242, 255, 0.05); font-weight: 600; border-bottom: 2px solid var(--glass-border); padding: 0.75rem;">WD (mm)</th>`;
        columns.forEach(col => {
            const displayName = brand.startsWith('hik') ? `${col} mm` : col;
            headHtml += `<th style="text-align: center; font-weight: 600; border-bottom: 2px solid var(--glass-border); padding: 0.75rem;" data-col-id="${col}">${displayName}</th>`;
        });
        headHtml += '</tr>';
        extInteractiveThead.innerHTML = headHtml;

        // Render Body
        let bodyHtml = '';
        wds.forEach(wd => {
            bodyHtml += `<tr data-row-wd="${wd}"><td style="text-align: center; font-weight: 600; background: rgba(255, 255, 255, 0.02); border-bottom: 1px solid var(--glass-border); padding: 0.75rem;">${wd}</td>`;
            columns.forEach(col => {
                const valMap = brandInfo.values[col] || {};
                const val = valMap[wd];

                let displayVal = '';
                let cellClass = '';
                let style = 'text-align: center; cursor: pointer; transition: all 0.2s ease; border-bottom: 1px solid var(--glass-border); padding: 0.75rem;';

                if (val === undefined || val === null || val === "") {
                    displayVal = '-';
                    cellClass = 'cell-disabled';
                    if (currentUserRole === 'Admin') {
                        style += ' opacity: 0.45; background: rgba(255, 255, 255, 0.03); cursor: cell; border: 1px dashed var(--glass-border);';
                    } else {
                        style += ' opacity: 0.25; background: rgba(255, 255, 255, 0.01); cursor: not-allowed;';
                    }
                } else if (val === 'not have ext') {
                    displayVal = 'No Ext';
                    cellClass = 'cell-no-ext';
                    style += ' color: var(--orange); font-weight: 500; background: rgba(245, 158, 11, 0.05);';
                } else if (val === 'EXT problem') {
                    displayVal = 'EXT Prob';
                    cellClass = 'cell-error';
                    style += ' color: var(--red); font-weight: 500; background: rgba(239, 68, 68, 0.05);';
                } else {
                    displayVal = val;
                    cellClass = 'cell-value';
                    style += ' color: var(--text-primary);';
                }

                bodyHtml += `<td class="ext-cell ${cellClass}" data-col-id="${col}" data-row-wd="${wd}" style="${style}">${displayVal}</td>`;
            });
            bodyHtml += '</tr>';
        });
        extInteractiveTbody.innerHTML = bodyHtml;

        // Attach click & dblclick listeners to cells
        const cells = extInteractiveTbody.querySelectorAll('.ext-cell');
        cells.forEach(cell => {
            const col = (cell.dataset && cell.dataset.colId) || cell.getAttribute('data-col-id');
            const wd = (cell.dataset && cell.dataset.rowWd) || cell.getAttribute('data-row-wd');

            cell.addEventListener('click', () => {
                if (currentUserRole !== 'Admin' && cell.classList.contains('cell-disabled')) return;

                if (extLensSelect) extLensSelect.value = col;
                if (extWdSelect) extWdSelect.value = wd;

                updateTableHighlight();
                calculateExt();
            });

            cell.addEventListener('dblclick', () => {
                if (currentUserRole === 'Admin') {
                    if (extLensSelect) extLensSelect.value = col;
                    if (extWdSelect) extWdSelect.value = wd;
                    updateTableHighlight();
                    calculateExt();
                    editSelectedExtValue();
                }
            });
        });

        updateTableHighlight();
    }

    function initExtCalculator() {
        if (!extBrandSelect) return;

        // Rebuild dropdowns and table when brand changes
        extBrandSelect.addEventListener('change', () => {
            const brand = extBrandSelect.value;
            populateLenses(brand);
            populateWds(brand);
            renderExtTable(brand);
            calculateExt();
        });

        // Calculate when lens or WD changes
        if (extLensSelect) {
            extLensSelect.addEventListener('change', () => {
                updateTableHighlight();
                calculateExt();
            });
        }

        if (extWdSelect) {
            extWdSelect.addEventListener('change', () => {
                updateTableHighlight();
                calculateExt();
            });
        }

        // Initialize with default brand (computar)
        const initialBrand = extBrandSelect.value || 'computar';
        populateLenses(initialBrand);
        populateWds(initialBrand);
        renderExtTable(initialBrand);
        calculateExt();
    }

    // Call init
    initExtCalculator();

    // ===== 3D CONCEPT SIMULATION ENGINE =====
    let scene3D, camera3D, renderer3D, controls3D, transformControls3D = null;
    let components3DGroup = null;
    let activeLightGroup3D = null;
    let activeLightGroup2_3D = null;     // 2nd (lower) light when dual-light mode is on
    let baseLight2PosY = 0;
    let activeWorkGroup3D = null;
    let activeCamAssemblyGroup3D = null;
    let activeFovGroup3D = null;         // FOV optical cone group — rebuilt when workpiece moves
    let activeTransformTarget = null;
    let baseLightPosY = 0;
    let baseWorkGroupPosY = 0;
    let baseCamAssemblyPosYVal = 0;
    let animFrame3DId = null;
    let dimensionGroup3D = null;
    let showWdLwdAnnotation = true;
    let dimAnnotationWD = 150;   // Y world position of WD top tick (controls line endpoint)
    let dimAnnotationLWD = 30;   // Y world position of LWD 1 top tick (controls line endpoint)
    let dimAnnotationLWD2 = 30;  // Y world position of LWD 2 top tick (when 2 lights active)
    let dimLabelWD = 150;        // displayed text value on WD label (editable independently)
    let dimLabelLWD = 30;        // displayed text value on LWD 1 label (editable independently)
    let dimLabelLWD2 = 30;       // displayed text value on LWD 2 label (when 2 lights active)
    // 3D positions for label projection (world Y values)
    let dimAnnotWDTopY = 0;
    let dimAnnotWDBottomY = 0;
    let dimAnnotLWDTopY = 0;
    let dimAnnotLWDBottomY = 0;
    let dimAnnotLWD2TopY = 0;
    let dimAnnotLWD2BottomY = 0;
    let dimAnnotXPos = 0;        // auto-computed base X offset (read-only reference)
    let dimWDXOffset = 0;        // user-adjustable X position of WD line (horizontal drag)
    let dimLWDXOffset = 0;       // user-adjustable X position of LWD 1 line (horizontal drag)
    let dimLWD2XOffset = 0;      // user-adjustable X position of LWD 2 line (horizontal drag)

    let current3DConfig = {
        cameraName: 'HIKMV-CA050-10GM',
        sensorSize: '2/3" (8.8 × 6.6 mm)',
        lensName: 'FA 12mm F1.4',
        focalLength: '12mm',
        extensionLength: 5,
        workingDistance: 150,
        fovWidth: 80,
        fovHeight: 60,
        pixelSize: 0.025,
        lightType: 'ring',
        lightColor: 'white',
        lightCount: 1,          // 1 or 2 lights
        light2Type: 'bar',      // type of 2nd light (lower)
        light2Color: 'white',
        lightGap: 45,           // vertical distance between light 1 (upper) and light 2 (lower), mm
        workpiece: 'pcb',
        showFov: false,
        showDims: true
    };

    // Snapshot of the config at the moment the modal was first opened — used by the Reset button
    let initialOpen3DConfig = null;

    const modal3D = document.getElementById('modal-3d-concept');
    const close3DBtn = document.getElementById('close-3d-modal-btn');
    const export3DBtnTop = document.getElementById('export-3d-btn-top');
    const export3DBtnBottom = document.getElementById('btn-export-3d-png');
    const reset3DCamBtn = document.getElementById('reset-3d-cam-btn');

    const select3DLightType = document.getElementById('select-3d-light-type');
    const select3DLightColor = document.getElementById('select-3d-light-color');
    const select3DWorkpiece = document.getElementById('select-3d-workpiece');
    const chk3DShowFov = document.getElementById('chk-3d-show-fov');
    const chk3DShowDims = document.getElementById('chk-3d-show-dims');

    function init3DConceptViewer() {
        const canvas = document.getElementById('canvas-3d');
        if (!canvas || typeof THREE === 'undefined') return;

        const container = canvas.parentElement;
        const width = container.clientWidth || 800;
        const height = container.clientHeight || 500;

        scene3D = new THREE.Scene();
        scene3D.background = new THREE.Color(0xffffff);

        camera3D = new THREE.PerspectiveCamera(45, width / height, 0.1, 4000);
        camera3D.position.set(320, 290, 420);

        renderer3D = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true
        });
        renderer3D.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer3D.setSize(width, height);
        renderer3D.setClearColor(0xffffff, 1);
        renderer3D.shadowMap.enabled = true;
        renderer3D.shadowMap.type = THREE.PCFSoftShadowMap;

        if (typeof THREE.OrbitControls !== 'undefined') {
            controls3D = new THREE.OrbitControls(camera3D, renderer3D.domElement);
            controls3D.enableDamping = true;
            controls3D.dampingFactor = 0.05;
            controls3D.maxPolarAngle = Math.PI / 2 + 0.1;
            controls3D.minDistance = 30;
            controls3D.maxDistance = 1500;
        }

        // Ultra-Bright High-Contrast Studio Lighting Setup
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
        scene3D.add(ambientLight);

        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.9);
        hemiLight.position.set(0, 500, 0);
        scene3D.add(hemiLight);

        const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.6);
        dirLight1.position.set(220, 500, 320);
        dirLight1.castShadow = true;
        scene3D.add(dirLight1);

        const dirLight2 = new THREE.DirectionalLight(0x0284c7, 0.6);
        dirLight2.position.set(-220, 180, -220);
        scene3D.add(dirLight2);

        components3DGroup = new THREE.Group();
        scene3D.add(components3DGroup);

        // TransformControls for interactive drag & rotate on Light Unit
        if (typeof THREE.TransformControls !== 'undefined') {
            transformControls3D = new THREE.TransformControls(camera3D, renderer3D.domElement);
            transformControls3D.setSize(0.75);
            transformControls3D.addEventListener('dragging-changed', function (event) {
                if (controls3D) controls3D.enabled = !event.value;
            });
            transformControls3D.addEventListener('change', function () {
                if (activeTransformTarget && transformControls3D.dragging) {
                    syncLightSlidersFrom3D();
                    if (typeof syncDimensionAnnotationsFrom3DObjects === 'function') {
                        syncDimensionAnnotationsFrom3DObjects();
                    }
                }
            });
            scene3D.add(transformControls3D);
        }

        // Canvas Raycaster Click Handler to attach TransformGizmo to 3D targets
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        canvas.addEventListener('pointerdown', (e) => {
            if (!canvas || !camera3D || !scene3D) return;
            if (transformControls3D && transformControls3D.dragging) return;

            const rect = canvas.getBoundingClientRect();
            mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera3D);

            const checkTargets = [];
            if (activeWorkGroup3D) checkTargets.push(activeWorkGroup3D);
            if (activeLightGroup3D) checkTargets.push(activeLightGroup3D);
            if (activeLightGroup2_3D) checkTargets.push(activeLightGroup2_3D);
            if (activeCamAssemblyGroup3D) checkTargets.push(activeCamAssemblyGroup3D);

            const intersects = raycaster.intersectObjects(checkTargets, true);
            if (intersects.length > 0) {
                const hitObj = intersects[0].object;
                if (isChildOfObject(hitObj, activeWorkGroup3D)) {
                    select3DTransformTarget(activeWorkGroup3D, 'Workpiece / Product Specimen');
                } else if (isChildOfObject(hitObj, activeLightGroup3D)) {
                    select3DTransformTarget(activeLightGroup3D, light1Label());
                } else if (activeLightGroup2_3D && isChildOfObject(hitObj, activeLightGroup2_3D)) {
                    select3DTransformTarget(activeLightGroup2_3D, 'Light 2 – Lower');
                } else if (isChildOfObject(hitObj, activeCamAssemblyGroup3D)) {
                    select3DTransformTarget(activeCamAssemblyGroup3D, 'Camera & Lens Assembly');
                }
            }
        });

        initLightTransformControls();
        update3DBrightness(65);
        window.addEventListener('resize', on3DWindowResize);

        // ResizeObserver keeps 3D canvas crisp on mobile rotation, fullscreen toggle, and view mode switch
        if (typeof ResizeObserver !== 'undefined' && container && !container._vs3dResizeObs) {
            let lastAspect = width / Math.max(height, 1);
            const ro = new ResizeObserver(() => {
                on3DWindowResize();
                const nw = container.clientWidth;
                const nh = container.clientHeight;
                if (nw > 0 && nh > 0) {
                    const newAspect = nw / nh;
                    if (Math.abs(newAspect - lastAspect) > 0.2 && typeof window._frame3DCamera === 'function') {
                        const activePreset = document.querySelector('.preset-btn[data-view].active')?.getAttribute('data-view') || 'isometric';
                        window._frame3DCamera(activePreset, current3DConfig);
                    }
                    lastAspect = newAspect;
                }
            });
            ro.observe(container);
            container._vs3dResizeObs = ro;
        }
    }

    function on3DWindowResize() {
        const canvas = document.getElementById('canvas-3d');
        if (!canvas || !renderer3D || !camera3D) return;
        const container = canvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        if (width > 0 && height > 0) {
            renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            camera3D.aspect = width / height;
            camera3D.updateProjectionMatrix();
            renderer3D.setSize(width, height, false);
        }
    }

    function animate3D() {
        animFrame3DId = requestAnimationFrame(animate3D);
        if (controls3D) controls3D.update();

        const wpTopLocal = (activeWorkGroup3D && typeof activeWorkGroup3D.userData.productTopLocalY === 'number')
            ? activeWorkGroup3D.userData.productTopLocalY : 0;
        const curProductY = (activeWorkGroup3D ? activeWorkGroup3D.position.y : 0) + wpTopLocal;

        // ── Dynamic FOV cone: rebuild when workpiece Y has changed ───────────────
        if (activeFovGroup3D && Math.abs(curProductY - (activeFovGroup3D.userData.lastWorkpieceY || 0)) > 0.05) {
            rebuildFovCone(current3DConfig, curProductY);
        }

        // ── Dynamic WD/LWD annotation lines: redraw ONLY when workpiece Y has actually changed ──
        if (showWdLwdAnnotation) {
            if (dimensionGroup3D && (Math.abs(dimAnnotWDBottomY - curProductY) > 0.01 || Math.abs(dimAnnotLWDBottomY - curProductY) > 0.01)) {
                if (!window._dimIsRedrawing && scene3D) {
                    window._dimIsRedrawing = true;
                    drawDimensionAnnotations(current3DConfig);
                    window._dimIsRedrawing = false;
                }
            } else if (dimensionGroup3D) {
                updateDimLabelPositions();
            }
        }

        if (renderer3D && scene3D && camera3D) {
            renderer3D.render(scene3D, camera3D);
        }
    }

    // ── Rebuild only the FOV optical cone without rebuilding the full 3D scene ─────────
    function rebuildFovCone(cfg, workpieceY) {
        if (!scene3D || !components3DGroup) return;

        // Remove old cone from group
        if (activeFovGroup3D) {
            components3DGroup.remove(activeFovGroup3D);
            activeFovGroup3D = null;
        }

        if (cfg.showFov === false) return;

        const nomW = Math.max(10, cfg.fovWidth || 80);
        const nomH = Math.max(10, cfg.fovHeight || 60);
        // Lens bottom face is FIXED in world space at Y = workingDistance (camera does not move with workpiece)
        const topLensY = cfg.workingDistance || 150;
        // Cone bottom follows the workpiece surface
        const botY = workpieceY;
        const isTele = !!cfg.isTelecentric;

        // A telecentric lens' field is a parallel column the full height of the rig,
        // which just boxes in the whole scene and hides the parts. Show the numbers
        // in the HUD and spec panel instead of drawing it.
        if (isTele) {
            updateFovHud(nomW, nomH, 1);
            return;
        }

        // A telecentric lens sees a parallel column: its FOV is the lens' own
        // field, fixed by the magnification, so raising the part changes nothing.
        // An entocentric (FA) lens sees a pyramid: the field grows linearly with
        // the distance from the lens, so lifting the part by h shrinks the FOV by
        // (WD - h) / WD. The nominal FOV is the field at the stage surface (y = 0).
        const distNom = Math.max(1, topLensY);
        const distNow = Math.max(0, topLensY - botY);
        const fovScale = distNow / distNom;
        const fovW = Math.max(0.5, nomW * fovScale);
        const fovH = Math.max(0.5, nomH * fovScale);
        const lightColorHex = getLightColorHex(cfg.lightColor || 'white');

        const fovConeGroup = new THREE.Group();
        fovConeGroup.userData.lastWorkpieceY = workpieceY;
        fovConeGroup.userData.effFovW = fovW;
        fovConeGroup.userData.effFovH = fovH;
        fovConeGroup.userData.isTelecentric = false;

        const lineMat = new THREE.LineBasicMaterial({ color: lightColorHex, linewidth: 2, transparent: true, opacity: 0.8 });

        // An entocentric lens converges to the entrance pupil, so the four corner
        // rays all meet at one point on the lens axis.
        const quad = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const topPts = quad.map(() => new THREE.Vector3(0, topLensY, 0));
        const botPts = quad.map(q => new THREE.Vector3(q[0] * fovW / 2, botY, q[1] * fovH / 2));

        for (let i = 0; i < 4; i++) {
            const geo = new THREE.BufferGeometry().setFromPoints([topPts[i], botPts[i]]);
            fovConeGroup.add(new THREE.Line(geo, lineMat));
        }

        // Translucent side walls: two triangles per face (the top edge is
        // degenerate, so the second triangle collapses).
        const verts = [];
        for (let i = 0; i < 4; i++) {
            const j = (i + 1) % 4;
            verts.push(
                topPts[i].x, topPts[i].y, topPts[i].z,
                botPts[i].x, botPts[i].y, botPts[i].z,
                botPts[j].x, botPts[j].y, botPts[j].z,
                topPts[i].x, topPts[i].y, topPts[i].z,
                botPts[j].x, botPts[j].y, botPts[j].z,
                topPts[j].x, topPts[j].y, topPts[j].z
            );
        }
        const pyShape = new THREE.BufferGeometry();
        pyShape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
        pyShape.computeVertexNormals();
        const pyMat = new THREE.MeshBasicMaterial({
            color: lightColorHex, transparent: true, opacity: 0.12, side: THREE.DoubleSide
        });
        fovConeGroup.add(new THREE.Mesh(pyShape, pyMat));

        components3DGroup.add(fovConeGroup);
        activeFovGroup3D = fovConeGroup;
        updateFovHud(fovW, fovH, fovScale);
    }

    // Keep the HUD's FOV readout in step with the cone actually drawn: lifting the
    // workpiece under an entocentric lens really does shrink the field.
    function updateFovHud(fovW, fovH, fovScale) {
        const hudFov = document.getElementById('hud-fov-val');
        if (!hudFov) return;
        const shrunk = Math.abs(fovScale - 1) > 0.005;
        hudFov.textContent = `${fovW.toFixed(0)} × ${fovH.toFixed(0)} mm`;
        hudFov.title = shrunk
            ? trf('fovAtPartFmt', ((1 - fovScale) * 100).toFixed(0))
            : tr('fovAtPart');
        hudFov.style.color = shrunk ? '#fbbf24' : '';
    }

    // Drag state for dimension annotation handles
    let draggingDim = null;       // 'wd' | 'lwd'
    let dimDragStartMouseX = 0;
    let dimDragStartMouseY = 0;
    let dimDragStartValue = 0;    // initial WD or LWD mm value
    let dimDragStartXOff = 0;    // initial X world offset of the line being dragged

    // ── Helper: project world point → canvas pixel coords ────────────────────────
    function project3DToScreen(wx, wy, wz) {
        if (!camera3D || !renderer3D) return { x: -999, y: -999, behind: true };
        const v = new THREE.Vector3(wx, wy, wz);
        v.project(camera3D);
        const canvas = renderer3D.domElement;
        return {
            x: (v.x * 0.5 + 0.5) * canvas.clientWidth,
            y: (-v.y * 0.5 + 0.5) * canvas.clientHeight,
            behind: v.z > 1
        };
    }

    function computeWorldYUnitsPerPixel(worldY, xOff) {
        if (!camera3D || !renderer3D) return 1;
        const p0 = project3DToScreen(xOff, worldY, 0);
        const p1 = project3DToScreen(xOff, worldY + 10, 0);
        const d = Math.abs(p1.y - p0.y);
        return d > 0 ? 10 / d : 1;
    }

    function computeWorldXUnitsPerPixel(worldY, xOff) {
        if (!camera3D || !renderer3D) return 1;
        const p0 = project3DToScreen(xOff, worldY, 0);
        const p1 = project3DToScreen(xOff + 10, worldY, 0);
        const d = Math.abs(p1.x - p0.x);
        return d > 0 ? 10 / d : 1;
    }

    // ── Draw 3D dimension lines ───────────────────────────────────────────────────
    function drawDimensionAnnotations(cfg) {
        if (!scene3D) return;

        if (dimensionGroup3D) { scene3D.remove(dimensionGroup3D); dimensionGroup3D = null; }

        if (!showWdLwdAnnotation) { clearDimLabelOverlay(); return; }

        const wd = dimAnnotationWD;
        const lwd = dimAnnotationLWD;
        const lwd2 = dimAnnotationLWD2;
        const hasDualLight = !!(activeLightGroup2_3D || (cfg && cfg.lightCount === 2));
        const fovW = cfg ? Math.max(10, cfg.fovWidth || 80) : 80;
        const baseXOffset = fovW / 2 + 55;

        // Initialise per-line X offsets on first draw (or after config rebuild)
        if (dimWDXOffset === 0) dimWDXOffset = baseXOffset;
        if (dimLWDXOffset === 0) dimLWDXOffset = baseXOffset + 28;
        if (hasDualLight && dimLWD2XOffset === 0) dimLWD2XOffset = -baseXOffset;
        dimAnnotXPos = baseXOffset;

        dimensionGroup3D = new THREE.Group();
        const mkMat = (hex) => new THREE.LineBasicMaterial({ color: hex, linewidth: 2 });
        const mkDim = (hex) => new THREE.LineBasicMaterial({ color: (hex & 0x666666) | 0x111111, linewidth: 1 });

        function drawDimLine(yTop, yBottom, xOff, colorHex) {
            const mat = mkMat(colorHex);
            const dim = mkDim(colorHex);
            const tick = 8;
            const guideEndX = xOff >= 0 ? (xOff - 20) : (xOff + 20);
            // Vertical shaft
            dimensionGroup3D.add(new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(xOff, yTop, 0), new THREE.Vector3(xOff, yBottom, 0)]), mat));
            // Top tick
            dimensionGroup3D.add(new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(xOff - tick, yTop, 0), new THREE.Vector3(xOff + tick, yTop, 0)]), mat));
            // Bottom tick
            dimensionGroup3D.add(new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(xOff - tick, yBottom, 0), new THREE.Vector3(xOff + tick, yBottom, 0)]), mat));
            // Horizontal guide lines (dim colour, toward center axis)
            dimensionGroup3D.add(new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, yTop, 0), new THREE.Vector3(guideEndX, yTop, 0)]), dim));
            dimensionGroup3D.add(new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, yBottom, 0), new THREE.Vector3(guideEndX, yBottom, 0)]), dim));
        }

        // Bottom surface of WD & LWD = top surface of the product specimen
        const wpTopLocal = (activeWorkGroup3D && typeof activeWorkGroup3D.userData.productTopLocalY === 'number')
            ? activeWorkGroup3D.userData.productTopLocalY
            : 0;
        const productSurfaceY = (activeWorkGroup3D ? activeWorkGroup3D.position.y : 0) + wpTopLocal;
        const minAllowedY = productSurfaceY + 0.5;   // WD must stay above surface

        // Stationary top tick positions (Lens bottom face & Light bottom faces)
        let wdTopY = (typeof dimAnnotWDTopY !== 'undefined' && dimAnnotWDTopY !== 0 && !window._resetDimTop)
            ? dimAnnotWDTopY
            : wd;
        let lwdTopY = (typeof dimAnnotLWDTopY !== 'undefined' && dimAnnotLWDTopY !== 0 && !window._resetDimTop)
            ? dimAnnotLWDTopY
            : lwd;
        let lwd2TopY = (typeof dimAnnotLWD2TopY !== 'undefined' && dimAnnotLWD2TopY !== 0 && !window._resetDimTop)
            ? dimAnnotLWD2TopY
            : lwd2;

        // WD must always stay above the product surface
        if (wdTopY < minAllowedY) wdTopY = minAllowedY;
        // LWD 1 & LWD 2 allow negative (backlight: light is below the workpiece)

        drawDimLine(wdTopY, productSurfaceY, dimWDXOffset, 0xf97316);   // WD  – orange

        // LWD 1: when backlight (lwdTopY < productSurfaceY), line goes downward
        if (lwdTopY < productSurfaceY) {
            drawDimLine(productSurfaceY, lwdTopY, dimLWDXOffset, 0x22d3ee);
        } else {
            drawDimLine(lwdTopY, productSurfaceY, dimLWDXOffset, 0x22d3ee);
        }

        // LWD 2 (when 2 lights are active): violet on the opposite side for clear separation
        if (hasDualLight) {
            if (lwd2TopY < productSurfaceY) {
                drawDimLine(productSurfaceY, lwd2TopY, dimLWD2XOffset, 0xa855f7);
            } else {
                drawDimLine(lwd2TopY, productSurfaceY, dimLWD2XOffset, 0xa855f7);
            }
            dimAnnotLWD2TopY = lwd2TopY;
            dimAnnotLWD2BottomY = productSurfaceY;
            dimLabelLWD2 = dimAnnotLWD2TopY - dimAnnotLWD2BottomY;
        }

        scene3D.add(dimensionGroup3D);

        dimAnnotWDTopY = wdTopY; dimAnnotWDBottomY = productSurfaceY;
        dimAnnotLWDTopY = lwdTopY; dimAnnotLWDBottomY = productSurfaceY;

        // Label display values — signed: negative when backlight (light below workpiece)
        dimLabelWD = Math.abs(dimAnnotWDTopY - dimAnnotWDBottomY);
        dimLabelLWD = dimAnnotLWDTopY - dimAnnotLWDBottomY;  // signed: negative for backlight

        // Keep sidebar inputs in sync with real-time distance (never overwrite while user is typing)
        const inpWd = document.getElementById('inp-dim-wd');
        const inpLwd = document.getElementById('inp-dim-lwd');
        const inpLwd2 = document.getElementById('inp-dim-lwd2');
        const rowLwd2 = document.getElementById('row-dim-lwd2');
        if (rowLwd2) rowLwd2.style.display = hasDualLight ? 'block' : 'none';
        if (inpWd && document.activeElement !== inpWd) inpWd.value = dimLabelWD.toFixed(0);
        if (inpLwd && document.activeElement !== inpLwd) inpLwd.value = dimLabelLWD.toFixed(0);
        if (hasDualLight && inpLwd2 && document.activeElement !== inpLwd2) inpLwd2.value = dimLabelLWD2.toFixed(0);

        updateDimLabelPositions();
        setupDimDragHandlers();
    }

    function clearDimLabelOverlay() {
        const el = document.getElementById('dim-label-overlay');
        if (el) el.innerHTML = '';
    }

    // ── HTML label overlay (updated every animation frame) ────────────────────────
    function updateDimLabelPositions() {
        if (!camera3D || !renderer3D) return;
        const overlay = document.getElementById('dim-label-overlay');
        if (!overlay) return;
        if (!showWdLwdAnnotation) { overlay.innerHTML = ''; return; }

        const hasDualLight = !!(activeLightGroup2_3D || (current3DConfig && current3DConfig.lightCount === 2));
        const wdMidY = (dimAnnotWDTopY + dimAnnotWDBottomY) / 2;
        const lwdMidY = (dimAnnotLWDTopY + dimAnnotLWDBottomY) / 2;
        const lwd2MidY = (dimAnnotLWD2TopY + dimAnnotLWD2BottomY) / 2;

        const pWDmid = project3DToScreen(dimWDXOffset, wdMidY, 0);
        const pLWDmid = project3DToScreen(dimLWDXOffset, lwdMidY, 0);
        const pWDtop = project3DToScreen(dimWDXOffset, dimAnnotWDTopY, 0);
        const pLWDtop = project3DToScreen(dimLWDXOffset, dimAnnotLWDTopY, 0);
        const pLWD2mid = hasDualLight ? project3DToScreen(dimLWD2XOffset, lwd2MidY, 0) : { behind: true };
        const pLWD2top = hasDualLight ? project3DToScreen(dimLWD2XOffset, dimAnnotLWD2TopY, 0) : { behind: true };

        // Use the independent label values (set by drag OR by the Update button)
        // LWD can be negative (backlight mode: light below workpiece)
        const wdVal = dimLabelWD.toFixed(0);
        const lwdVal = dimLabelLWD.toFixed(0);   // signed – negative shows with minus sign
        const lwd2Val = dimLabelLWD2.toFixed(0);
        const lwd1Title = hasDualLight ? 'LWD 1' : 'LWD';

        // Each label chip: sits next to mid-point, pointer-events:none
        // Each handle circle: sits on top-tick, cursor:move, pointer-events:all
        overlay.innerHTML = `
            ${!pWDmid.behind ? `
            <div style="position:absolute;left:${pWDmid.x + 10}px;top:${pWDmid.y - 14}px;
                background:rgba(10,14,24,0.92);border:1.5px solid #f97316;border-radius:5px;
                padding:3px 10px;font-family:'JetBrains Mono',monospace;font-variant-numeric:tabular-nums;font-size:0.72rem;font-weight:700;
                color:#f97316;white-space:nowrap;user-select:none;pointer-events:none;">
                WD = ${wdVal} mm
            </div>
            <div id="dim-drag-wd-top"
                style="position:absolute;left:${pWDtop.x - 10}px;top:${pWDtop.y - 10}px;
                width:20px;height:20px;border-radius:50%;border:2px solid #f97316;
                background:rgba(249,115,22,0.28);cursor:move;pointer-events:all;
                box-shadow:0 0 8px rgba(249,115,22,0.7);display:flex;align-items:center;justify-content:center;">
                <svg width="10" height="10" viewBox="0 0 10 10" style="opacity:.8">
                    <path d="M5 1v8M1 5h8" stroke="#f97316" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
            </div>` : ''}
            ${!pLWDmid.behind ? `
            <div style="position:absolute;left:${pLWDmid.x + 10}px;top:${pLWDmid.y - 14}px;
                background:rgba(10,14,24,0.92);border:1.5px solid #22d3ee;border-radius:5px;
                padding:3px 10px;font-family:'JetBrains Mono',monospace;font-variant-numeric:tabular-nums;font-size:0.72rem;font-weight:700;
                color:#22d3ee;white-space:nowrap;user-select:none;pointer-events:none;">
                ${lwd1Title} = ${lwdVal} mm
            </div>
            <div id="dim-drag-lwd-top"
                style="position:absolute;left:${pLWDtop.x - 10}px;top:${pLWDtop.y - 10}px;
                width:20px;height:20px;border-radius:50%;border:2px solid #22d3ee;
                background:rgba(34,211,238,0.2);cursor:move;pointer-events:all;
                box-shadow:0 0 8px rgba(34,211,238,0.6);display:flex;align-items:center;justify-content:center;">
                <svg width="10" height="10" viewBox="0 0 10 10" style="opacity:.8">
                    <path d="M5 1v8M1 5h8" stroke="#22d3ee" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
            </div>` : ''}
            ${hasDualLight && !pLWD2mid.behind ? `
            <div style="position:absolute;left:${Math.max(8, pLWD2mid.x - 118)}px;top:${pLWD2mid.y - 14}px;
                background:rgba(10,14,24,0.92);border:1.5px solid #a855f7;border-radius:5px;
                padding:3px 10px;font-family:'JetBrains Mono',monospace;font-variant-numeric:tabular-nums;font-size:0.72rem;font-weight:700;
                color:#c084fc;white-space:nowrap;user-select:none;pointer-events:none;">
                LWD 2 = ${lwd2Val} mm
            </div>
            <div id="dim-drag-lwd2-top"
                style="position:absolute;left:${pLWD2top.x - 10}px;top:${pLWD2top.y - 10}px;
                width:20px;height:20px;border-radius:50%;border:2px solid #a855f7;
                background:rgba(168,85,247,0.22);cursor:move;pointer-events:all;
                box-shadow:0 0 8px rgba(168,85,247,0.65);display:flex;align-items:center;justify-content:center;">
                <svg width="10" height="10" viewBox="0 0 10 10" style="opacity:.8">
                    <path d="M5 1v8M1 5h8" stroke="#c084fc" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
            </div>` : ''}
        `;

        // Wire pointerdown for the 2-D drag handles
        const wdHandle = document.getElementById('dim-drag-wd-top');
        const lwdHandle = document.getElementById('dim-drag-lwd-top');
        const lwd2Handle = document.getElementById('dim-drag-lwd2-top');
        if (wdHandle) {
            wdHandle.addEventListener('pointerdown', (e) => {
                e.stopPropagation(); e.preventDefault();
                draggingDim = 'wd';
                dimDragStartMouseX = e.clientX;
                dimDragStartMouseY = e.clientY;
                dimDragStartValue = dimAnnotationWD;
                dimDragStartXOff = dimWDXOffset;
                wdHandle.setPointerCapture(e.pointerId);
            });
        }
        if (lwdHandle) {
            lwdHandle.addEventListener('pointerdown', (e) => {
                e.stopPropagation(); e.preventDefault();
                draggingDim = 'lwd';
                dimDragStartMouseX = e.clientX;
                dimDragStartMouseY = e.clientY;
                dimDragStartValue = dimAnnotationLWD;
                dimDragStartXOff = dimLWDXOffset;
                lwdHandle.setPointerCapture(e.pointerId);
            });
        }
        if (lwd2Handle) {
            lwd2Handle.addEventListener('pointerdown', (e) => {
                e.stopPropagation(); e.preventDefault();
                draggingDim = 'lwd2';
                dimDragStartMouseX = e.clientX;
                dimDragStartMouseY = e.clientY;
                dimDragStartValue = dimAnnotationLWD2;
                dimDragStartXOff = dimLWD2XOffset;
                lwd2Handle.setPointerCapture(e.pointerId);
            });
        }
    }

    // ── One-time global drag handlers ─────────────────────────────────────────────
    function setupDimDragHandlers() {
        if (window._dimDragListenersAttached) return;
        window._dimDragListenersAttached = true;

        document.addEventListener('pointermove', (e) => {
            if (!draggingDim) return;

            const curXOff = draggingDim === 'wd' ? dimWDXOffset : (draggingDim === 'lwd2' ? dimLWD2XOffset : dimLWDXOffset);
            const curTopY = draggingDim === 'wd' ? dimAnnotWDTopY : (draggingDim === 'lwd2' ? dimAnnotLWD2TopY : dimAnnotLWDTopY);

            // ── Vertical drag → change WD / LWD value (keeps measurement points fixed in world) ──
            const scaleY = computeWorldYUnitsPerPixel(curTopY, curXOff);
            const deltaY = -(e.clientY - dimDragStartMouseY) * scaleY;
            const productSurfaceY = activeWorkGroup3D ? activeWorkGroup3D.position.y : 0;
            const minAllowedY = productSurfaceY + 0.5;

            // WD must stay above surface; LWD is free (backlight allows below surface = negative)
            const newWDVal = Math.max(minAllowedY, dimDragStartValue + deltaY);
            const newLWDVal = dimDragStartValue + deltaY;   // unclamped — can go negative

            // ── Horizontal drag → move the entire dimension line left/right (no value change) ──
            const scaleX = computeWorldXUnitsPerPixel(curTopY, curXOff);
            const deltaX = (e.clientX - dimDragStartMouseX) * scaleX;
            const newXOff = dimDragStartXOff + deltaX;

            if (draggingDim === 'wd') {
                dimAnnotationWD = newWDVal;
                dimAnnotWDTopY = newWDVal;
                dimLabelWD = newWDVal;   // label stays in sync with drag
                dimWDXOffset = newXOff;
                const inp = document.getElementById('inp-dim-wd');
                if (inp) inp.value = newWDVal.toFixed(0);
            } else if (draggingDim === 'lwd2') {
                dimAnnotationLWD2 = newLWDVal;
                dimAnnotLWD2TopY = newLWDVal;
                dimLabelLWD2 = newLWDVal - productSurfaceY;
                dimLWD2XOffset = newXOff;
                const inp2 = document.getElementById('inp-dim-lwd2');
                if (inp2) inp2.value = (newLWDVal - productSurfaceY).toFixed(0);
            } else {
                // LWD signed value: positive = above workpiece (normal), negative = below (backlight)
                dimAnnotationLWD = newLWDVal;
                dimAnnotLWDTopY = newLWDVal;
                dimLabelLWD = newLWDVal - productSurfaceY;  // signed distance from surface
                dimLWDXOffset = newXOff;
                const inp = document.getElementById('inp-dim-lwd');
                if (inp) inp.value = (newLWDVal - productSurfaceY).toFixed(0);
            }

            if (!window._dimIsRedrawing && scene3D) {
                window._dimIsRedrawing = true;
                if (dimensionGroup3D) { scene3D.remove(dimensionGroup3D); dimensionGroup3D = null; }
                drawDimensionAnnotations(current3DConfig);
                window._dimIsRedrawing = false;
            }
        });

        document.addEventListener('pointerup', () => {
            const wasDraggingWd = (draggingDim === 'wd');
            draggingDim = null;
            document.body.style.cursor = '';
            // Dragging the WD line sets a new working distance, so commit it to the
            // optics once the drag ends (not during, which would fight the drag).
            if (wasDraggingWd) {
                const inp = document.getElementById('inp-dim-wd');
                if (inp) inp.value = dimLabelWD.toFixed(0);
                if (typeof applyManualDimLabels === 'function') applyManualDimLabels(true);
            }
        });
    }

    function isChildOfObject(obj, parentGroup) {
        if (!obj || !parentGroup) return false;
        let curr = obj;
        while (curr) {
            if (curr === parentGroup) return true;
            curr = curr.parent;
        }
        return false;
    }

    function light1Label() {
        return current3DConfig.lightCount === 2 ? 'Light 1 – Upper' : 'Lighting Assembly';
    }

    function select3DTransformTarget(targetGroup, nameLabel) {
        if (!targetGroup) return;
        activeTransformTarget = targetGroup;
        if (transformControls3D && is3DGizmoVisible) {
            transformControls3D.attach(targetGroup);
        }
        syncLightSlidersFrom3D();
        const hudLbl = document.getElementById('hud-selected-target');
        if (hudLbl) hudLbl.textContent = nameLabel || '3D Object';

        const selectTargetObj = document.getElementById('select-3d-target-obj');
        if (selectTargetObj) {
            if (targetGroup === activeWorkGroup3D) selectTargetObj.value = 'workpiece';
            else if (targetGroup === activeLightGroup3D) selectTargetObj.value = 'light';
            else if (targetGroup === activeLightGroup2_3D) selectTargetObj.value = 'light2';
            else if (targetGroup === activeCamAssemblyGroup3D) selectTargetObj.value = 'camera';
        }
    }

    let is3DGizmoVisible = true;

    function toggle3DGizmoVisibility(show) {
        if (show === undefined) is3DGizmoVisible = !is3DGizmoVisible;
        else is3DGizmoVisible = !!show;

        const btnGizmo = document.getElementById('btn-toggle-gizmo');
        const chkGizmo = document.getElementById('chk-3d-show-gizmo');

        if (chkGizmo) chkGizmo.checked = is3DGizmoVisible;

        const target = activeTransformTarget || activeWorkGroup3D || activeLightGroup3D;

        if (is3DGizmoVisible) {
            if (transformControls3D && target) {
                transformControls3D.attach(target);
            }
            if (btnGizmo) {
                btnGizmo.innerHTML = '<i data-lucide="eye-off"></i>';
                btnGizmo.style.background = '#0284c7';
                btnGizmo.style.color = '#ffffff';
                btnGizmo.title = 'Hide RGB Navigation Gizmo';
            }
        } else {
            if (transformControls3D) {
                transformControls3D.detach();
            }
            if (btnGizmo) {
                btnGizmo.innerHTML = '<i data-lucide="eye"></i>';
                btnGizmo.style.background = '#334155';
                btnGizmo.style.color = '#cbd5e1';
                btnGizmo.title = 'Show RGB Navigation Gizmo';
            }
        }
        if (window.lucide) if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function initLightTransformControls() {
        const sY = document.getElementById('slider-light-y');
        const sX = document.getElementById('slider-light-x');
        const sZ = document.getElementById('slider-light-z');
        const sRot = document.getElementById('slider-light-rot');
        const sScale = document.getElementById('slider-light-scale');

        [sY, sX, sZ, sRot, sScale].forEach(s => {
            if (s) s.addEventListener('input', applyLightTransformFromSliders);
        });

        const selectTargetObj = document.getElementById('select-3d-target-obj');
        if (selectTargetObj) {
            selectTargetObj.addEventListener('change', (e) => {
                const val = e.target.value;
                if (val === 'workpiece' && activeWorkGroup3D) {
                    select3DTransformTarget(activeWorkGroup3D, 'Workpiece / Product Specimen');
                } else if (val === 'light' && activeLightGroup3D) {
                    select3DTransformTarget(activeLightGroup3D, light1Label());
                } else if (val === 'light2' && activeLightGroup2_3D) {
                    select3DTransformTarget(activeLightGroup2_3D, 'Light 2 – Lower');
                } else if (val === 'camera' && activeCamAssemblyGroup3D) {
                    select3DTransformTarget(activeCamAssemblyGroup3D, 'Camera & Lens Assembly');
                }
            });
        }

        const btnTrans = document.getElementById('btn-transform-translate');
        const btnRot = document.getElementById('btn-transform-rotate');
        const btnScale = document.getElementById('btn-transform-scale');
        const btnReset = document.getElementById('btn-transform-reset');
        const btnToggleGizmo = document.getElementById('btn-toggle-gizmo');
        const chkGizmo = document.getElementById('chk-3d-show-gizmo');

        if (btnToggleGizmo) {
            btnToggleGizmo.addEventListener('click', () => toggle3DGizmoVisibility());
        }
        if (chkGizmo) {
            chkGizmo.addEventListener('change', (e) => toggle3DGizmoVisibility(e.target.checked));
        }

        if (btnTrans) {
            btnTrans.addEventListener('click', () => {
                if (btnTrans) btnTrans.classList.add('active');
                if (btnRot) btnRot.classList.remove('active');
                if (btnScale) btnScale.classList.remove('active');
                toggle3DGizmoVisibility(true);
                if (transformControls3D) transformControls3D.setMode('translate');
            });
        }

        if (btnRot) {
            btnRot.addEventListener('click', () => {
                if (btnRot) btnRot.classList.add('active');
                if (btnTrans) btnTrans.classList.remove('active');
                if (btnScale) btnScale.classList.remove('active');
                toggle3DGizmoVisibility(true);
                if (transformControls3D) transformControls3D.setMode('rotate');
            });
        }

        if (btnScale) {
            btnScale.addEventListener('click', () => {
                if (btnScale) btnScale.classList.add('active');
                if (btnTrans) btnTrans.classList.remove('active');
                if (btnRot) btnRot.classList.remove('active');
                toggle3DGizmoVisibility(true);
                if (transformControls3D) transformControls3D.setMode('scale');
            });
        }

        if (btnReset) {
            btnReset.addEventListener('click', resetLightSliders);
        }
    }

    function applyLightTransformFromSliders() {
        const target = activeTransformTarget || activeWorkGroup3D || activeLightGroup3D;
        if (!target) return;
        const dy = parseFloat(document.getElementById('slider-light-y')?.value || 0);
        const dx = parseFloat(document.getElementById('slider-light-x')?.value || 0);
        const dz = parseFloat(document.getElementById('slider-light-z')?.value || 0);
        const rot = parseFloat(document.getElementById('slider-light-rot')?.value || 0);
        const scalePct = parseFloat(document.getElementById('slider-light-scale')?.value || 100);
        const scaleVal = scalePct / 100;

        let baseY = baseLightPosY;
        if (target === activeWorkGroup3D) baseY = baseWorkGroupPosY;
        else if (target === activeCamAssemblyGroup3D) baseY = baseCamAssemblyPosYVal;
        else if (target === activeLightGroup2_3D) baseY = baseLight2PosY;

        target.position.set(dx, baseY + dy, dz);
        target.rotation.y = (rot * Math.PI) / 180;
        target.scale.set(scaleVal, scaleVal, scaleVal);

        if (target === activeWorkGroup3D) {
            const curWorkY = target.position.y;
            if (activeCamAssemblyGroup3D && typeof baseCamAssemblyPosYVal !== 'undefined') {
                activeCamAssemblyGroup3D.position.y = baseCamAssemblyPosYVal + curWorkY;
            }
            if (activeLightGroup3D && typeof baseLightPosY !== 'undefined') {
                activeLightGroup3D.position.y = baseLightPosY + curWorkY;
            }
            if (activeLightGroup2_3D) {
                activeLightGroup2_3D.position.y = baseLight2PosY + curWorkY;
            }
        }

        const lblY = document.getElementById('lbl-light-y');
        const lblX = document.getElementById('lbl-light-x');
        const lblZ = document.getElementById('lbl-light-z');
        const lblRot = document.getElementById('lbl-light-rot');
        const lblScale = document.getElementById('lbl-light-scale');

        if (lblY) lblY.textContent = dy + ' mm';
        if (typeof syncDimensionAnnotationsFrom3DObjects === 'function') {
            syncDimensionAnnotationsFrom3DObjects();
        }
        if (lblX) lblX.textContent = dx + ' mm';
        if (lblZ) lblZ.textContent = dz + ' mm';
        if (lblRot) lblRot.textContent = rot + '°';
        if (lblScale) lblScale.textContent = Math.round(scalePct) + '%';

        if (showWdLwdAnnotation) {
            drawDimensionAnnotations(current3DConfig);
        }
    }

    function syncLightSlidersFrom3D() {
        const target = activeTransformTarget || activeLightGroup3D;
        if (!target) return;
        let baseY = baseLightPosY;
        if (target === activeWorkGroup3D) baseY = baseWorkGroupPosY;
        else if (target === activeCamAssemblyGroup3D) baseY = baseCamAssemblyPosYVal;
        else if (target === activeLightGroup2_3D) baseY = baseLight2PosY;

        const dy = Math.round(target.position.y - baseY);
        const dx = Math.round(target.position.x);
        const dz = Math.round(target.position.z);
        const rot = Math.round((target.rotation.y * 180) / Math.PI);
        const scalePct = Math.round(target.scale.x * 100);

        const sY = document.getElementById('slider-light-y');
        const sX = document.getElementById('slider-light-x');
        const sZ = document.getElementById('slider-light-z');
        const sRot = document.getElementById('slider-light-rot');
        const sScale = document.getElementById('slider-light-scale');

        if (sY) sY.value = dy;
        if (sX) sX.value = dx;
        if (sZ) sZ.value = dz;
        if (sRot) sRot.value = rot;
        if (sScale) sScale.value = scalePct;

        const lblY = document.getElementById('lbl-light-y');
        const lblX = document.getElementById('lbl-light-x');
        const lblZ = document.getElementById('lbl-light-z');
        const lblRot = document.getElementById('lbl-light-rot');
        const lblScale = document.getElementById('lbl-light-scale');

        if (lblY) lblY.textContent = dy + ' mm';
        if (typeof syncDimensionAnnotationsFrom3DObjects === 'function') {
            syncDimensionAnnotationsFrom3DObjects();
        }
        if (lblX) lblX.textContent = dx + ' mm';
        if (lblZ) lblZ.textContent = dz + ' mm';
        if (lblRot) lblRot.textContent = rot + '°';
        if (lblScale) lblScale.textContent = scalePct + '%';
    }

    function resetLightSliders() {
        const sY = document.getElementById('slider-light-y');
        const sX = document.getElementById('slider-light-x');
        const sZ = document.getElementById('slider-light-z');
        const sRot = document.getElementById('slider-light-rot');
        const sScale = document.getElementById('slider-light-scale');

        if (sY) sY.value = 0;
        if (sX) sX.value = 0;
        if (sZ) sZ.value = 0;
        if (sRot) sRot.value = 0;
        if (sScale) sScale.value = 100;

        if (activeTransformTarget && activeTransformTarget === activeLightGroup2_3D) {
            activeLightGroup2_3D.position.set(0, baseLight2PosY, 0);
            activeLightGroup2_3D.rotation.set(0, 0, 0);
            activeLightGroup2_3D.scale.set(1, 1, 1);
        } else if (activeLightGroup3D) {
            activeLightGroup3D.position.set(0, baseLightPosY, 0);
            activeLightGroup3D.rotation.set(0, 0, 0);
            activeLightGroup3D.scale.set(1, 1, 1);
        }

        const lblY = document.getElementById('lbl-light-y');
        const lblX = document.getElementById('lbl-light-x');
        const lblZ = document.getElementById('lbl-light-z');
        const lblRot = document.getElementById('lbl-light-rot');
        const lblScale = document.getElementById('lbl-light-scale');

        if (lblY) lblY.textContent = '0 mm';
        if (lblX) lblX.textContent = '0 mm';
        if (lblZ) lblZ.textContent = '0 mm';
        if (lblRot) lblRot.textContent = '0°';
        if (lblScale) lblScale.textContent = '100%';
    }

    function windowToModalConfig(inputConfig) {
        current3DConfig = { ...current3DConfig, ...inputConfig };

        const isTele = !!(inputConfig.isTelecentric || (inputConfig.lensName && /telecentric|tec-|tele/i.test(inputConfig.lensName)));
        current3DConfig.isTelecentric = isTele;

        // Reset annotation position overrides so new config calculates fresh values
        dimAnnotWDTopY = 0;
        dimAnnotLWDTopY = 0;
        dimAnnotLWD2TopY = 0;
        dimAnnotWDBottomY = 0;
        dimAnnotLWDBottomY = 0;
        dimAnnotLWD2BottomY = 0;
        dimWDXOffset = 0;
        dimLWDXOffset = 0;
        dimLWD2XOffset = 0;

        const selectLensType = document.getElementById('select-3d-lens-type');
        if (selectLensType) {
            selectLensType.value = isTele ? 'telecentric' : 'fa';
        }

        // Update DOM text elements
        const elCam = document.getElementById('spec-3d-cam');
        const elSensor = document.getElementById('spec-3d-sensor');
        const elLens = document.getElementById('spec-3d-lens');
        const elExt = document.getElementById('spec-3d-ext');
        const elWd = document.getElementById('spec-3d-wd');
        const elFov = document.getElementById('spec-3d-fov');
        const elAcc = document.getElementById('spec-3d-acc');

        const hudWd = document.getElementById('hud-wd-val');
        const hudFov = document.getElementById('hud-fov-val');
        const hudExt = document.getElementById('hud-ext-val');

        if (elCam) elCam.textContent = current3DConfig.cameraName || 'Camera';
        if (elSensor) elSensor.textContent = current3DConfig.sensorSize || 'Sensor';
        if (elLens) elLens.textContent = current3DConfig.lensName || (isTele ? 'Industrial Telecentric Coaxial Lens' : 'FA Lens');
        if (elExt) elExt.textContent = (current3DConfig.extensionLength || 0).toFixed(1) + ' mm';
        if (elWd) elWd.textContent = (current3DConfig.workingDistance || 150).toFixed(1) + ' mm';
        if (elFov) elFov.textContent = `${(current3DConfig.fovWidth || 80).toFixed(1)} × ${(current3DConfig.fovHeight || 60).toFixed(1)} mm`;
        if (elAcc) elAcc.textContent = (current3DConfig.pixelSize || 0.025).toFixed(4) + ' mm/px';

        if (hudWd) hudWd.textContent = (current3DConfig.workingDistance || 150).toFixed(0) + ' mm';
        if (hudFov) hudFov.textContent = `${(current3DConfig.fovWidth || 80).toFixed(0)} × ${(current3DConfig.fovHeight || 60).toFixed(0)} mm`;
        if (hudExt) hudExt.textContent = (current3DConfig.extensionLength || 0).toFixed(1) + ' mm';

        build3DVisionSystem(current3DConfig);
    }

    function open3DConceptModal(config) {
        if (typeof THREE === 'undefined') {
            alert('Three.js library is loading, please wait a moment or refresh the page (F5)!');
            return;
        }
        const m3d = document.getElementById('modal-3d-concept');
        if (!m3d) return;

        m3d.style.display = 'flex';
        m3d.classList.add('active');

        if (!renderer3D) {
            init3DConceptViewer();
        }

        if (!animFrame3DId) {
            animate3D();
        }

        // Save the config passed at open time — Reset button will restore to this snapshot
        initialOpen3DConfig = JSON.parse(JSON.stringify(config || {}));

        windowToModalConfig(config || {});
        if (typeof window._frame3DCamera === 'function') {
            window._frame3DCamera('isometric', current3DConfig);
        }

        const forceResize = () => {
            on3DWindowResize();
            if (renderer3D && scene3D && camera3D) {
                renderer3D.render(scene3D, camera3D);
            }
        };

        forceResize();
        requestAnimationFrame(forceResize);
        setTimeout(forceResize, 50);
        setTimeout(forceResize, 150);
        setTimeout(forceResize, 350);
    }

    function close3DConceptModal() {
        const m3d = document.getElementById('modal-3d-concept') || modal3D;
        if (m3d) {
            m3d.style.display = 'none';
            m3d.classList.remove('active');
        }
        if (animFrame3DId) {
            cancelAnimationFrame(animFrame3DId);
            animFrame3DId = null;
        }
        if (transformControls3D) {
            transformControls3D.detach();
        }
    }

    // Helper color resolver
    function getLightColorHex(colorName) {
        switch (colorName) {
            case 'red': return 0xff2233;
            case 'blue': return 0x00d8ff;
            case 'green': return 0x00ff66;
            case 'yellow': return 0xffd700;
            default: return 0xffffff;
        }
    }

    function build3DVisionSystem(cfg) {
        if (!components3DGroup) return;

        // Safely detach transform gizmo
        if (transformControls3D) {
            transformControls3D.detach();
        }

        // Remove previous 3D dimension lines group
        if (dimensionGroup3D && scene3D) {
            scene3D.remove(dimensionGroup3D);
            dimensionGroup3D = null;
        }

        // Clear previous meshes
        while (components3DGroup.children.length > 0) {
            const obj = components3DGroup.children[0];
            components3DGroup.remove(obj);
        }

        activeLightGroup3D = null;
        activeLightGroup2_3D = null;
        activeWorkGroup3D = null;
        activeCamAssemblyGroup3D = null;

        const wd = Math.max(30, cfg.workingDistance || 150);
        const fovW = Math.max(10, cfg.fovWidth || 80);
        const fovH = Math.max(10, cfg.fovHeight || 60);
        const extLen = Math.max(0, cfg.extensionLength || 0);
        const lightColorHex = getLightColorHex(cfg.lightColor || 'white');

        // Scale factors for visualization
        const visExtLen = extLen > 0 ? Math.max(8, extLen * 1.5) : 0;
        const select3DLensType = document.getElementById('select-3d-lens-type');
        const isTelecentricLens = cfg.isTelecentric || (cfg.lensName && /telecentric|tec-|tele/i.test(cfg.lensName)) || (select3DLensType && select3DLensType.value === 'telecentric');
        const currentLensLen = isTelecentricLens ? 95 : 50;
        const camLen = 55;
        const camSize = 44;

        // Scale camera + lens + extension ring assembly down by 30% (0.7x) relative to lighting & workpiece
        const camLensScale = 0.7;

        // Base Positions (Y-axis pointing UP, Workpiece surface at Y=0)
        // Ensure bottom edge of lens is ALWAYS positioned at EXACTLY Y = wd
        const baseCamAssemblyPosY = wd + (currentLensLen + visExtLen / 2) * camLensScale;

        // Helper: Frame 3D camera cleanly so full optical rig fits on both PC and portrait/mobile viewports
        window._frame3DCamera = function (view, cfgOverride) {
            if (!camera3D || !controls3D) return;
            const c = cfgOverride || current3DConfig || {};
            const cWd = Math.max(30, c.workingDistance || 150);
            const cExt = Math.max(0, c.extensionLength || 0);
            const cVisExt = cExt > 0 ? Math.max(8, cExt * 1.5) : 0;
            const selLens = document.getElementById('select-3d-lens-type');
            const cTele = !!(c.isTelecentric || (c.lensName && /telecentric|tec-|tele/i.test(c.lensName)) || (selLens && selLens.value === 'telecentric'));
            const cLensLen = cTele ? 95 : 50;
            const totalH = cWd + (cLensLen + cVisExt + 55) * 0.7;

            // Detect portrait / narrow mobile canvas and zoom out automatically so top camera & bottom workpiece never clip
            const canvasEl = document.getElementById('canvas-3d');
            const rect = canvasEl?.parentElement?.getBoundingClientRect();
            const aspect = (rect && rect.height > 0) ? (rect.width / rect.height) : (camera3D.aspect || 1.5);
            const isCompact = document.body.classList.contains('ui-mode-mobile') || aspect < 1.15;
            const portraitZoomFactor = aspect < 1.15
                ? Math.max(1.16, Math.min(1.58, 1.32 / Math.max(aspect, 0.6)))
                : 1.0;

            const targetY = isCompact ? totalH * 0.50 : totalH * 0.58;
            const dist = Math.max(500, totalH * 2.15) * portraitZoomFactor;

            if (view === 'front') {
                camera3D.position.set(0, targetY + 12, dist * 1.08);
            } else if (view === 'side') {
                camera3D.position.set(dist * 1.08, targetY + 12, 0);
            } else if (view === 'top') {
                camera3D.position.set(0, totalH + dist * 0.92, 0.1);
            } else {
                camera3D.position.set(dist * 0.62, targetY + dist * 0.34, dist * 0.82);
            }
            controls3D.target.set(0, targetY, 0);
            controls3D.update();
        };

        if (controls3D) {
            const totalH = wd + (currentLensLen + visExtLen + camLen) * camLensScale;
            controls3D.target.set(0, totalH * 0.58, 0);
        }

        // ==================== 1. UNIFIED CAMERA + LENS ASSEMBLY ====================
        const camLensAssemblyGroup = new THREE.Group();
        camLensAssemblyGroup.position.set(0, baseCamAssemblyPosY, 0);

        const camLensScaleWrapper = new THREE.Group();
        camLensScaleWrapper.scale.set(camLensScale, camLensScale, camLensScale);
        camLensAssemblyGroup.add(camLensScaleWrapper);

        // Helper: High-Contrast Full-Face Daekhon Vina Camera Sticker Texture (Unlit / Anti-Glare)
        function createDaekhonCameraLabelTexture(camModelText) {
            const canvas = document.createElement('canvas');
            canvas.width = 640;
            canvas.height = 480;
            const ctx = canvas.getContext('2d');

            // Soft off-white sticker base (prevents harsh glare)
            ctx.fillStyle = '#f1f5f9';
            ctx.fillRect(0, 0, 640, 480);
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 8;
            ctx.strokeRect(4, 4, 632, 472);

            // Large Centered Official Segmented Blue Circle Logo
            const cx = 320, cy = 128, r = 82;
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fillStyle = '#6c9dce';
            ctx.fill();
            // Crisp white 6-segment cuts matching official logo
            ctx.fillStyle = '#f1f5f9';
            ctx.fillRect(cx - 5.5, cy - r - 4, 11, r * 2 + 8);
            ctx.fillRect(cx - r - 4, cy - 30, r * 2 + 8, 10);
            ctx.fillRect(cx - r - 4, cy + 20, r * 2 + 8, 10);
            ctx.restore();

            // Large Bold Company Name (Official Serif Style)
            ctx.textAlign = 'center';
            ctx.fillStyle = '#0f172a';
            ctx.font = '700 58px Georgia, "Times New Roman", serif';
            ctx.fillText('DAEKHON VINA', 320, 276);

            ctx.fillStyle = '#1e293b';
            ctx.font = '700 34px Georgia, "Times New Roman", serif';
            ctx.fillText('CO., LTD', 320, 322);

            // Divider
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(44, 348);
            ctx.lineTo(596, 348);
            ctx.stroke();

            // Bold Camera Model Name
            const modelStr = (camModelText || 'MV-CS050-10GM').slice(0, 24);
            ctx.fillStyle = '#1d4ed8';
            ctx.font = '700 30px "JetBrains Mono", Consolas, monospace';
            ctx.fillText(modelStr, 320, 392);

            // Clean Bold Barcode Bars at bottom
            const barY = 412;
            const barH = 44;
            let bx = 90;
            const pattern = [4,2,2,3,5,2,3,4,2,3,2,5,2,4,3,2,4,3,2,2,5,3,2,3,4,2,3,5,3,2,4,3,2,3,4];
            ctx.fillStyle = '#0f172a';
            pattern.forEach((w, idx) => {
                const pxW = w * 3.8;
                if (idx % 2 === 0 && bx + pxW < 550) {
                    ctx.fillRect(bx, barY, pxW, barH);
                }
                bx += pxW + 2.5;
            });
            ctx.textAlign = 'left';

            const tex = new THREE.CanvasTexture(canvas);
            tex.anisotropy = 8;
            return tex;
        }

        // Helper: Engraved FA Lens Barrel Marking Texture (16mm 1:2.8 1.1" / 2.8 4 8 16 ∞)
        function createLensEngravingTexture(lensNameStr) {
            const canvas = document.createElement('canvas');
            canvas.width = 1024;
            canvas.height = 192;
            const ctx = canvas.getContext('2d');

            // Matte anodized black barrel background
            ctx.fillStyle = '#1b1e24';
            ctx.fillRect(0, 0, 1024, 192);

            // Subtle machined horizontal highlight lines
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 10); ctx.lineTo(1024, 10);
            ctx.moveTo(0, 182); ctx.lineTo(1024, 182);
            ctx.stroke();

            // Extract focal length if available in lensName
            let focalText = '16mm';
            if (lensNameStr) {
                const m = String(lensNameStr).match(/(\d{1,3})\s*mm/i) || String(lensNameStr).match(/[A-Z]{2}(\d{2})\d{2}/);
                if (m) focalText = `${parseInt(m[1], 10)}mm`;
            }

            // Crisp white laser-engraved markings (front side + rear side)
            ctx.fillStyle = '#f1f5f9';
            ctx.font = '600 34px Inter, Arial, sans-serif';
            ctx.fillText(focalText, 55, 118);
            ctx.fillText('1:2.8', 195, 118);
            ctx.fillText('1.1"', 335, 118);

            // White alignment tick above focal length
            ctx.fillRect(92, 24, 8, 24);

            // Aperture & focus scale on opposite side (matching right lens in photo)
            ctx.fillText('2.8', 540, 118);
            ctx.fillText('4', 655, 118);
            ctx.fillText('8', 755, 118);
            ctx.fillText('16', 840, 118);

            // Infinity symbol & index dot
            ctx.font = '700 38px Inter, Arial, sans-serif';
            ctx.fillText('∞', 705, 58);
            ctx.fillRect(830, 26, 8, 22);

            // White index dot below
            ctx.beginPath();
            ctx.arc(755, 158, 9, 0, Math.PI * 2);
            ctx.fill();

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.anisotropy = 4;
            return tex;
        }

        // 1A. CAMERA BODY (Matte Black Anodized Industrial Housing + Mounting Screws + Daekhon Vina Sticker)
        const camGroup = new THREE.Group();
        camGroup.position.set(0, visExtLen / 2 + camLen / 2, 0);

        const camBodyMat = new THREE.MeshStandardMaterial({
            color: 0x1d2128,
            metalness: 0.55,
            roughness: 0.45
        });
        const camSeamMat = new THREE.MeshStandardMaterial({
            color: 0x13161c,
            metalness: 0.65,
            roughness: 0.35
        });
        const screwMetalMat = new THREE.MeshStandardMaterial({
            color: 0x3b4252,
            metalness: 0.85,
            roughness: 0.25
        });

        // Main anodized camera housing block
        const camGeo = new THREE.BoxGeometry(camSize, camLen, camSize);
        const camMesh = new THREE.Mesh(camGeo, camBodyMat);
        camMesh.castShadow = true;
        camGroup.add(camMesh);

        // Front faceplate seam groove (matching machined front plate near lens mount)
        const seamGeo = new THREE.BoxGeometry(camSize + 0.5, 1.4, camSize + 0.5);
        const seamMesh = new THREE.Mesh(seamGeo, camSeamMat);
        seamMesh.position.y = -camLen / 2 + 10;
        camGroup.add(seamMesh);

        // 4 small mounting screws on front (+Z) & back (-Z) faces (top and bottom pairs)
        const camScrewGeo = new THREE.CylinderGeometry(1.7, 1.7, 0.8, 12);
        const screwCoords = [
            [-camSize * 0.32, -camLen / 2 + 6.5],
            [ camSize * 0.32, -camLen / 2 + 6.5],
            [-camSize * 0.32,  camLen / 2 - 5.5],
            [ camSize * 0.32,  camLen / 2 - 5.5]
        ];
        [1, -1].forEach(zSign => {
            screwCoords.forEach(([sx, sy]) => {
                const sc = new THREE.Mesh(camScrewGeo, screwMetalMat);
                sc.rotation.x = Math.PI / 2;
                sc.position.set(sx, sy, zSign * (camSize / 2 + 0.2));
                camGroup.add(sc);
            });
        });

        // Daekhon Vina Full-Face Sticker on Front (+Z) and Back (-Z) faces (MeshBasicMaterial prevents whiteout glare)
        const labelTex = createDaekhonCameraLabelTexture(cfg.cameraName);
        const labelMat = new THREE.MeshBasicMaterial({
            map: labelTex,
            toneMapped: false
        });
        const labelGeo = new THREE.PlaneGeometry(camSize * 0.92, camLen * 0.68);
        const frontLabel = new THREE.Mesh(labelGeo, labelMat);
        frontLabel.position.set(0, 5.5, camSize / 2 + 0.35);
        camGroup.add(frontLabel);

        const backLabel = new THREE.Mesh(labelGeo, labelMat);
        backLabel.rotation.y = Math.PI;
        backLabel.position.set(0, 5.5, -camSize / 2 - 0.35);
        camGroup.add(backLabel);

        // Side Logo Sticker ("DAEKHON VINA CO., LTD") on +X and -X faces (full width, anti-glare)
        const sideCanvas = document.createElement('canvas');
        sideCanvas.width = 640;
        sideCanvas.height = 240;
        const sctx = sideCanvas.getContext('2d');
        sctx.fillStyle = '#f1f5f9';
        sctx.fillRect(0, 0, 640, 240);
        sctx.strokeStyle = '#94a3b8';
        sctx.lineWidth = 6;
        sctx.strokeRect(3, 3, 634, 234);
        const scx = 84, scy = 120, sr = 58;
        sctx.beginPath();
        sctx.arc(scx, scy, sr, 0, Math.PI * 2);
        sctx.fillStyle = '#6c9dce';
        sctx.fill();
        sctx.fillStyle = '#f1f5f9';
        sctx.fillRect(scx - 4.2, scy - sr - 3, 8.4, sr * 2 + 6);
        sctx.fillRect(scx - sr - 3, scy - 22, sr * 2 + 6, 7.5);
        sctx.fillRect(scx - sr - 3, scy + 14.5, sr * 2 + 6, 7.5);
        sctx.fillStyle = '#0f172a';
        sctx.font = '700 44px Georgia, "Times New Roman", serif';
        sctx.fillText('DAEKHON VINA', 162, 112);
        sctx.fillStyle = '#1e293b';
        sctx.font = '700 32px Georgia, "Times New Roman", serif';
        sctx.fillText('CO., LTD', 162, 158);
        const sideTex = new THREE.CanvasTexture(sideCanvas);
        sideTex.anisotropy = 8;
        const sideLabelMat = new THREE.MeshBasicMaterial({ map: sideTex, toneMapped: false });
        const sideLabelGeo = new THREE.PlaneGeometry(camSize * 0.92, camSize * 0.36);

        const rightLabel = new THREE.Mesh(sideLabelGeo, sideLabelMat);
        rightLabel.rotation.y = Math.PI / 2;
        rightLabel.position.set(camSize / 2 + 0.35, 5.5, 0);
        camGroup.add(rightLabel);

        const leftLabel = new THREE.Mesh(sideLabelGeo, sideLabelMat);
        leftLabel.rotation.y = -Math.PI / 2;
        leftLabel.position.set(-camSize / 2 - 0.35, 5.5, 0);
        camGroup.add(leftLabel);

        // Dark anodized C-mount collar protruding from front of camera body
        const flangeGeo = new THREE.CylinderGeometry(15.5, 16.5, 7, 36);
        const flangeMat = new THREE.MeshStandardMaterial({ color: 0x222730, metalness: 0.7, roughness: 0.35 });
        const flangeMesh = new THREE.Mesh(flangeGeo, flangeMat);
        flangeMesh.position.y = -camLen / 2 - 3.5;
        camGroup.add(flangeMesh);

        // Rear GigE / Power connector port on top (+Y) face
        const portGeo = new THREE.CylinderGeometry(5.5, 5.5, 6, 16);
        const portMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
        const portMesh = new THREE.Mesh(portGeo, portMat);
        portMesh.position.set(8, camLen / 2 + 2.5, 0);
        camGroup.add(portMesh);

        // Status LED
        const ledGeo = new THREE.SphereGeometry(1.6, 14, 14);
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const ledMesh = new THREE.Mesh(ledGeo, ledMat);
        ledMesh.position.set(-camSize / 3, camLen / 2 + 0.6, camSize / 3);
        camGroup.add(ledMesh);

        camLensScaleWrapper.add(camGroup);

        // 1B. EXTENSION RING
        if (extLen > 0) {
            const extGroup = new THREE.Group();
            extGroup.position.set(0, 0, 0);

            const ringGeo = new THREE.CylinderGeometry(16, 16, visExtLen, 32);
            const ringMat = new THREE.MeshStandardMaterial({
                color: 0xa0aab5,
                metalness: 0.95,
                roughness: 0.2
            });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            extGroup.add(ringMesh);

            const grooveGeo = new THREE.TorusGeometry(16.2, 0.8, 16, 32);
            const grooveMat = new THREE.MeshStandardMaterial({ color: 0x333b48, metalness: 0.8 });
            const grooveMesh = new THREE.Mesh(grooveGeo, grooveMat);
            grooveMesh.rotation.x = Math.PI / 2;
            extGroup.add(grooveMesh);

            camLensScaleWrapper.add(extGroup);
        }

        // 1C. LENS ASSEMBLY
        const lensGroup = new THREE.Group();

        if (isTelecentricLens) {
            // Sleek Industrial Standard Telecentric Lens (Matching Reference Photo: Wide Gunmetal C-Mount Flange, 2-Stage Stepped Black Barrel, Multi-Coated Front Lens)
            const teleLen = 95;
            lensGroup.position.set(0, -visExtLen / 2 - teleLen / 2, 0);

            const teleBlackMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, metalness: 0.62, roughness: 0.34 });
            const teleGunmetalMat = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, metalness: 0.88, roughness: 0.24 });
            const teleDarkGrooveMat = new THREE.MeshStandardMaterial({ color: 0x101318, metalness: 0.7, roughness: 0.35 });

            // 1. Wide Brushed Gunmetal-Silver C-Mount Flange Collar (Camera Side, top)
            const cMountTopGeo = new THREE.CylinderGeometry(16.2, 16.6, 5.0, 44);
            const cMountTop = new THREE.Mesh(cMountTopGeo, teleGunmetalMat);
            cMountTop.position.y = teleLen / 2 - 2.5;
            lensGroup.add(cMountTop);

            // Fine dark groove on gunmetal collar
            const collarGroove = new THREE.Mesh(new THREE.TorusGeometry(16.5, 0.35, 10, 44), teleDarkGrooveMat);
            collarGroove.rotation.x = Math.PI / 2;
            collarGroove.position.y = teleLen / 2 - 4.8;
            lensGroup.add(collarGroove);

            // Main wide gunmetal mounting ring with chamfered lower lip
            const wideFlangeGeo = new THREE.CylinderGeometry(17.2, 17.2, 9.5, 44);
            const wideFlange = new THREE.Mesh(wideFlangeGeo, teleGunmetalMat);
            wideFlange.position.y = teleLen / 2 - 9.8;
            lensGroup.add(wideFlange);

            const flangeBevelGeo = new THREE.CylinderGeometry(17.2, 15.6, 2.2, 44);
            const flangeBevel = new THREE.Mesh(flangeBevelGeo, teleGunmetalMat);
            flangeBevel.position.y = teleLen / 2 - 15.6;
            lensGroup.add(flangeBevel);

            // Small recessed set-screw hole on side of gunmetal flange
            const setScrewHole = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.0, 14), teleDarkGrooveMat);
            setScrewHole.rotation.z = Math.PI / 2;
            setScrewHole.position.set(17.1, teleLen / 2 - 9.8, 0);
            lensGroup.add(setScrewHole);

            // 2. Upper Slender Smooth Matte-Black Barrel
            const upperTubeGeo = new THREE.CylinderGeometry(12.6, 12.6, 37, 44);
            const upperTube = new THREE.Mesh(upperTubeGeo, teleBlackMat);
            upperTube.position.y = teleLen / 2 - 34.5;
            lensGroup.add(upperTube);

            // Subtle hairline machined seam on upper barrel
            const barrelSeam = new THREE.Mesh(new THREE.TorusGeometry(12.68, 0.18, 8, 44), teleGunmetalMat);
            barrelSeam.rotation.x = Math.PI / 2;
            barrelSeam.position.y = teleLen / 2 - 26.5;
            lensGroup.add(barrelSeam);

            // 3. Smooth Beveled Step Transition to Lower Wider Barrel
            const stepBevelGeo = new THREE.CylinderGeometry(12.6, 15.4, 3.5, 44);
            const stepBevel = new THREE.Mesh(stepBevelGeo, teleBlackMat);
            stepBevel.position.y = teleLen / 2 - 54.5;
            lensGroup.add(stepBevel);

            // 4. Lower Wider Straight Cylindrical Objective Barrel (Object Side)
            const lowerBarrelGeo = new THREE.CylinderGeometry(15.4, 15.2, 39, 44);
            const lowerBarrel = new THREE.Mesh(lowerBarrelGeo, teleBlackMat);
            lowerBarrel.position.y = -teleLen / 2 + 19.5;
            lensGroup.add(lowerBarrel);

            // Inner black recessed bezel wall at front objective
            const frontRim = new THREE.Mesh(new THREE.TorusGeometry(14.0, 1.1, 14, 44), teleDarkGrooveMat);
            frontRim.rotation.x = Math.PI / 2;
            frontRim.position.y = -teleLen / 2 + 0.6;
            lensGroup.add(frontRim);

            // 5. Multi-Coated Iridescent Green/Cyan Curved Front Optical Glass Element
            const glassOuterGeo = new THREE.CylinderGeometry(13.2, 13.2, 1.8, 40);
            const glassOuterMat = new THREE.MeshPhysicalMaterial({
                color: 0x34d399,
                emissive: 0x065f46,
                emissiveIntensity: 0.22,
                transparent: true,
                opacity: 0.78,
                roughness: 0.06,
                metalness: 0.18,
                transmission: 0.85
            });
            const glassOuter = new THREE.Mesh(glassOuterGeo, glassOuterMat);
            glassOuter.position.y = -teleLen / 2 + 1.2;
            lensGroup.add(glassOuter);

            // Subtle inner blue-violet anti-reflective coating ring
            const glassInnerRing = new THREE.Mesh(
                new THREE.TorusGeometry(9.2, 1.2, 12, 36),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
            );
            glassInnerRing.rotation.x = Math.PI / 2;
            glassInnerRing.position.y = -teleLen / 2 + 0.4;
            lensGroup.add(glassInnerRing);

        } else {
            // Detailed Industrial FA Lens (Matching Reference Photo: Silver C-Mount Ring, Ribbed Rings, Engraved Markings, Locking Thumbscrews)
            const lensLen = 50;
            lensGroup.position.set(0, -visExtLen / 2 - lensLen / 2, 0);

            const lensBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.58, roughness: 0.38 });
            const lensGripMat = new THREE.MeshStandardMaterial({ color: 0x22272f, metalness: 0.5, roughness: 0.48 });
            const silverRingMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.9, roughness: 0.22 });
            const thumbScrewMat = new THREE.MeshStandardMaterial({ color: 0x717a87, metalness: 0.88, roughness: 0.28 });

            // 1. Brushed Silver Anodized C-Mount Base Ring (at top of lens meeting camera collar)
            const silverBaseGeo = new THREE.CylinderGeometry(18.6, 19.2, 4.2, 40);
            const silverBaseMesh = new THREE.Mesh(silverBaseGeo, silverRingMat);
            silverBaseMesh.position.y = 22.8;
            lensGroup.add(silverBaseMesh);

            // 2. Upper Ribbed Iris Grip Ring (near camera side)
            const irisCoreGeo = new THREE.CylinderGeometry(18.5, 18.8, 12.5, 40);
            const irisCoreMesh = new THREE.Mesh(irisCoreGeo, lensGripMat);
            irisCoreMesh.position.y = 14.2;
            lensGroup.add(irisCoreMesh);

            // Vertical fluted ribs around Iris Grip Ring
            const ribGeo = new THREE.BoxGeometry(1.1, 10.5, 1.0);
            const ribCount = 28;
            for (let i = 0; i < ribCount; i++) {
                const ang = (i / ribCount) * Math.PI * 2;
                const rib = new THREE.Mesh(ribGeo, lensBlackMat);
                rib.position.set(Math.cos(ang) * 18.7, 14.2, Math.sin(ang) * 18.7);
                rib.rotation.y = -ang;
                lensGroup.add(rib);
            }

            // 2 Protruding Knurled Locking Thumbscrews on Iris Ring (left & right, matching reference photo)
            const addThumbScrew = (angleRad, yPos) => {
                const tsGroup = new THREE.Group();
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 4.5, 12), thumbScrewMat);
                shaft.rotation.z = Math.PI / 2;
                shaft.position.x = 2.0;
                const head = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 3.6, 16), thumbScrewMat);
                head.rotation.z = Math.PI / 2;
                head.position.x = 4.6;
                tsGroup.add(shaft, head);
                tsGroup.position.set(Math.cos(angleRad) * 18.5, yPos, Math.sin(angleRad) * 18.5);
                tsGroup.rotation.y = -angleRad;
                lensGroup.add(tsGroup);
            };
            addThumbScrew(0, 13.5);
            addThumbScrew(Math.PI, 13.5);

            // 3. Middle Smooth Engraved Ring with White Focal/Aperture Markings
            const engravingTex = createLensEngravingTexture(cfg.lensName);
            const midEngraveMat = new THREE.MeshStandardMaterial({
                map: engravingTex,
                metalness: 0.45,
                roughness: 0.42
            });
            const lMidGeo = new THREE.CylinderGeometry(19.0, 19.0, 12.2, 48, 1, true);
            const lMidMesh = new THREE.Mesh(lMidGeo, midEngraveMat);
            lMidMesh.position.y = 1.6;
            lensGroup.add(lMidMesh);

            // Solid inner core for middle ring + subtle divider grooves
            const midCoreMesh = new THREE.Mesh(new THREE.CylinderGeometry(18.8, 18.8, 12.4, 36), lensBlackMat);
            midCoreMesh.position.y = 1.6;
            lensGroup.add(midCoreMesh);

            // Third thumbscrew on middle/focus ring (matching right lens in photo)
            addThumbScrew(Math.PI * 0.15, 0.5);

            // 4. Lower Ribbed Focus Ring + Front Barrel (object side)
            const focusCoreGeo = new THREE.CylinderGeometry(19.0, 19.5, 14.5, 40);
            const focusCoreMesh = new THREE.Mesh(focusCoreGeo, lensBlackMat);
            focusCoreMesh.position.y = -12.0;
            lensGroup.add(focusCoreMesh);

            // Horizontal recessed grooves on front focus barrel (like reference photo)
            [-7.2, -11.5, -16.2].forEach(gy => {
                const gRing = new THREE.Mesh(
                    new THREE.TorusGeometry(19.35, 0.45, 12, 40),
                    camSeamMat
                );
                gRing.rotation.x = Math.PI / 2;
                gRing.position.y = gy;
                lensGroup.add(gRing);
            });

            // Front objective bezel lip
            const frontLipGeo = new THREE.CylinderGeometry(19.4, 19.0, 5.5, 40);
            const frontLipMesh = new THREE.Mesh(frontLipGeo, lensBlackMat);
            frontLipMesh.position.y = -21.8;
            lensGroup.add(frontLipMesh);

            // 5. Recessed Multi-coated Optical Front Glass Element
            const glassGeo = new THREE.CylinderGeometry(16.2, 16.2, 2, 36);
            const glassMat = new THREE.MeshPhysicalMaterial({
                color: 0x38bdf8,
                emissive: 0x0c4a6e,
                emissiveIntensity: 0.2,
                transparent: true,
                opacity: 0.72,
                roughness: 0.08,
                metalness: 0.15,
                transmission: 0.85
            });
            const glassMesh = new THREE.Mesh(glassGeo, glassMat);
            glassMesh.position.y = -lensLen / 2 + 0.5;
            lensGroup.add(glassMesh);
        }

        camLensScaleWrapper.add(lensGroup);
        window._activeLensGroup3D = lensGroup;

        components3DGroup.add(camLensAssemblyGroup);
        activeCamAssemblyGroup3D = camLensAssemblyGroup;
        baseCamAssemblyPosYVal = baseCamAssemblyPosY;

        // ==================== 4. LIGHTING UNIT ====================
        // Factory: builds one light unit of the given type/color (used for Light 1 and Light 2)
        const buildLightUnit = (lightType, lightColorHex) => {
        const lightGroup = new THREE.Group();

        if (lightType === 'ring') {
            // Detailed Angle Ring Light Model RLAD Series (RLAD-090050A30, RLAD-120050A30, etc.)
            lightGroup.position.set(0, 63, 0);

            const ringOuterR = 38;
            const ringInnerR = 18;
            const ringH = 26;

            // 1. Outer Cylindrical Main Housing Body (Dark Matte Metal)
            const housingGeo = new THREE.CylinderGeometry(ringOuterR, ringOuterR, ringH, 48);
            const housingMat = new THREE.MeshStandardMaterial({
                color: 0x1e222e,
                metalness: 0.85,
                roughness: 0.25
            });
            const housingMesh = new THREE.Mesh(housingGeo, housingMat);
            lightGroup.add(housingMesh);

            // Center View Pass-Through Bore Hole
            const innerBoreGeo = new THREE.CylinderGeometry(ringInnerR - 2, ringInnerR - 2, ringH + 2, 48);
            const innerBoreMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.8 });
            const innerBoreMesh = new THREE.Mesh(innerBoreGeo, innerBoreMat);
            lightGroup.add(innerBoreMesh);

            // 2. Angled Conical Inner Recess Face (Angle 30 degrees)
            const coneRecessGeo = new THREE.CylinderGeometry(ringInnerR, ringOuterR - 4, ringH - 4, 48, 1, true);
            const coneRecessMat = new THREE.MeshStandardMaterial({ color: 0x151822, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide });
            const coneRecessMesh = new THREE.Mesh(coneRecessGeo, coneRecessMat);
            coneRecessMesh.position.y = -1;
            lightGroup.add(coneRecessMesh);

            // 3. Glowing LED Angled Diffuser Ring Face
            const diffRingGeo = new THREE.CylinderGeometry(ringInnerR + 2, ringOuterR - 6, 2, 48, 1, true);
            const diffRingMat = new THREE.MeshStandardMaterial({
                color: lightColorHex,
                emissive: lightColorHex,
                emissiveIntensity: 0.85,
                roughness: 0.2,
                side: THREE.DoubleSide
            });
            const diffRingMesh = new THREE.Mesh(diffRingGeo, diffRingMat);
            diffRingMesh.position.y = -ringH / 2 + 3;
            lightGroup.add(diffRingMesh);

            // Inner & Outer Bezel Rims
            const outerRimGeo = new THREE.TorusGeometry(ringOuterR - 2, 1.2, 16, 48);
            const rimMat = new THREE.MeshStandardMaterial({ color: 0x0f121a, metalness: 0.9, roughness: 0.2 });
            const outerRimMesh = new THREE.Mesh(outerRimGeo, rimMat);
            outerRimMesh.rotation.x = Math.PI / 2;
            outerRimMesh.position.y = -ringH / 2 + 1;
            lightGroup.add(outerRimMesh);

            const innerRimGeo = new THREE.TorusGeometry(ringInnerR + 1, 1.2, 16, 48);
            const innerRimMesh = new THREE.Mesh(innerRimGeo, rimMat);
            innerRimMesh.rotation.x = Math.PI / 2;
            innerRimMesh.position.y = -ringH / 2 + 1;
            lightGroup.add(innerRimMesh);

            // 4. Side Screw Mounting Holes
            const holeGeo = new THREE.CylinderGeometry(1.6, 1.6, 4, 16);
            const holeMat = new THREE.MeshStandardMaterial({ color: 0x080a0f, roughness: 0.8 });
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 2) {
                const hMesh = new THREE.Mesh(holeGeo, holeMat);
                hMesh.position.set((ringOuterR + 1) * Math.cos(a), ringH / 4, (ringOuterR + 1) * Math.sin(a));
                hMesh.rotation.x = Math.PI / 2;
                hMesh.rotation.z = a;
                lightGroup.add(hMesh);
            }

            // 5. Power Cable, Strain Relief Boot & Connector Plug
            const cableGroup = new THREE.Group();
            cableGroup.userData.isAccessory = true;
            cableGroup.position.set(-ringOuterR, -ringH / 4, 0);

            // Boot sleeve
            const bootGeo = new THREE.CylinderGeometry(3.5, 4.5, 10, 16);
            const bootMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.6 });
            const bootMesh = new THREE.Mesh(bootGeo, bootMat);
            bootMesh.rotation.z = Math.PI / 2;
            bootMesh.position.x = -5;
            cableGroup.add(bootMesh);

            // Cable curve path
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-10, 0, 0),
                new THREE.Vector3(-22, -4, 0),
                new THREE.Vector3(-30, -12, 10),
                new THREE.Vector3(-38, -18, 18)
            ]);
            const tubeGeo = new THREE.TubeGeometry(curve, 16, 2.5, 12, false);
            const cableMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.5 });
            const tubeMesh = new THREE.Mesh(tubeGeo, cableMat);
            tubeMesh.userData.isAccessory = true;
            cableGroup.add(tubeMesh);

            // Connector Plug
            const plugGeo = new THREE.BoxGeometry(10, 8, 14);
            const plugMat = new THREE.MeshStandardMaterial({ color: 0x1c202b, roughness: 0.3, metalness: 0.5 });
            const plugMesh = new THREE.Mesh(plugGeo, plugMat);
            plugMesh.userData.isAccessory = true;
            plugMesh.position.set(-40, -20, 22);
            plugMesh.rotation.y = Math.PI / 4;
            cableGroup.add(plugMesh);

            lightGroup.add(cableGroup);

            // Downward Point Light
            const pointLight = new THREE.PointLight(lightColorHex, 1.6, wd * 2.2);
            pointLight.position.set(0, -ringH / 2 - 5, 0);
            lightGroup.add(pointLight);

        } else if (lightType === 'ring-flat') {
            // Detailed Ring Flat Light Model (Low-Profile Wide Diffuse Ring)
            lightGroup.position.set(0, 63, 0);

            const ringOuterR = 46;
            const ringInnerR = 16;
            const ringH = 15;

            // 1. Low-Profile Cylindrical Outer Main Housing Body
            const housingGeo = new THREE.CylinderGeometry(ringOuterR, ringOuterR, ringH, 48);
            const housingMat = new THREE.MeshStandardMaterial({
                color: 0x1c202a,
                metalness: 0.85,
                roughness: 0.25
            });
            const housingMesh = new THREE.Mesh(housingGeo, housingMat);
            lightGroup.add(housingMesh);

            // Center View Pass-Through Bore Hole
            const innerBoreGeo = new THREE.CylinderGeometry(ringInnerR - 2, ringInnerR - 2, ringH + 2, 48);
            const innerBoreMat = new THREE.MeshStandardMaterial({ color: 0x0e2e1a, roughness: 0.7 }); // Inner PCB green rim detail
            const innerBoreMesh = new THREE.Mesh(innerBoreGeo, innerBoreMat);
            lightGroup.add(innerBoreMesh);

            // 2. Flat Wide LED Diffuser Ring Face
            const diffRingGeo = new THREE.RingGeometry(ringInnerR + 2, ringOuterR - 2, 48);
            const diffRingMat = new THREE.MeshStandardMaterial({
                color: lightColorHex,
                emissive: lightColorHex,
                emissiveIntensity: 0.85,
                roughness: 0.2,
                side: THREE.DoubleSide
            });
            const diffRingMesh = new THREE.Mesh(diffRingGeo, diffRingMat);
            diffRingMesh.rotation.x = Math.PI / 2;
            diffRingMesh.position.y = -ringH / 2 - 0.5;
            lightGroup.add(diffRingMesh);

            // Inner & Outer Bezel Rims
            const outerRimGeo = new THREE.TorusGeometry(ringOuterR - 1, 1, 16, 48);
            const rimMat = new THREE.MeshStandardMaterial({ color: 0x0f121a, metalness: 0.9, roughness: 0.2 });
            const outerRimMesh = new THREE.Mesh(outerRimGeo, rimMat);
            outerRimMesh.rotation.x = Math.PI / 2;
            outerRimMesh.position.y = -ringH / 2 - 0.5;
            lightGroup.add(outerRimMesh);

            const innerRimGeo = new THREE.TorusGeometry(ringInnerR + 1, 1, 16, 48);
            const innerRimMesh = new THREE.Mesh(innerRimGeo, rimMat);
            innerRimMesh.rotation.x = Math.PI / 2;
            innerRimMesh.position.y = -ringH / 2 - 0.5;
            lightGroup.add(innerRimMesh);

            // 3. Front Face Screw Rivets (6 Screw Heads along flat diffuser rim)
            const screwGeo = new THREE.CylinderGeometry(1.5, 1.5, 2, 12);
            const screwMat = new THREE.MeshStandardMaterial({ color: 0x808c9c, metalness: 0.9, roughness: 0.2 });
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
                const sRadius = (ringOuterR + ringInnerR) / 2;
                const sMesh = new THREE.Mesh(screwGeo, screwMat);
                sMesh.position.set(sRadius * Math.cos(a), -ringH / 2 - 1, sRadius * Math.sin(a));
                lightGroup.add(sMesh);
            }

            // 4. Power Cable, Strain Relief Boot & Connector Plug
            const cableGroup = new THREE.Group();
            cableGroup.userData.isAccessory = true;
            cableGroup.position.set(-ringOuterR, 0, 0);

            // Boot sleeve
            const bootGeo = new THREE.CylinderGeometry(3.5, 4.5, 10, 16);
            const bootMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.6 });
            const bootMesh = new THREE.Mesh(bootGeo, bootMat);
            bootMesh.rotation.z = Math.PI / 2;
            bootMesh.position.x = -5;
            cableGroup.add(bootMesh);

            // Cable curve path
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-10, 0, 0),
                new THREE.Vector3(-22, -4, 0),
                new THREE.Vector3(-30, -12, 10),
                new THREE.Vector3(-38, -18, 18)
            ]);
            const tubeGeo = new THREE.TubeGeometry(curve, 16, 2.5, 12, false);
            const cableMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.5 });
            const tubeMesh = new THREE.Mesh(tubeGeo, cableMat);
            tubeMesh.userData.isAccessory = true;
            cableGroup.add(tubeMesh);

            // Connector Plug
            const plugGeo = new THREE.BoxGeometry(10, 8, 14);
            const plugMat = new THREE.MeshStandardMaterial({ color: 0x1c202b, roughness: 0.3, metalness: 0.5 });
            const plugMesh = new THREE.Mesh(plugGeo, plugMat);
            plugMesh.userData.isAccessory = true;
            plugMesh.position.set(-40, -20, 22);
            plugMesh.rotation.y = Math.PI / 4;
            cableGroup.add(plugMesh);

            lightGroup.add(cableGroup);

            // Wide Downward Point Light
            const pointLight = new THREE.PointLight(lightColorHex, 1.8, wd * 2.5);
            pointLight.position.set(0, -ringH / 2 - 5, 0);
            lightGroup.add(pointLight);

        } else if (lightType === 'coaxial') {
            // Detailed Coaxial Light Model CO-060060 based on industrial design specs
            lightGroup.position.set(0, 74, 0);

            const coaxW = 55;
            const coaxH = 48;
            const coaxD = 55;

            // 1. Main Matte Dark Metallic Body Box
            const boxGeo = new THREE.BoxGeometry(coaxW, coaxH, coaxD);
            const boxMat = new THREE.MeshStandardMaterial({
                color: 0x222733,
                metalness: 0.85,
                roughness: 0.25
            });
            const boxMesh = new THREE.Mesh(boxGeo, boxMat);
            lightGroup.add(boxMesh);

            // Inner Pass-Through Hole for Lens View
            const boreGeo = new THREE.CylinderGeometry(14, 14, coaxH + 2, 32);
            const boreMat = new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.8 });
            const boreMesh = new THREE.Mesh(boreGeo, boreMat);
            lightGroup.add(boreMesh);

            // 2. Top Cyan Glass Aperture Window
            const topFrameGeo = new THREE.BoxGeometry(coaxW - 6, 2, coaxD - 6);
            const topFrameMat = new THREE.MeshStandardMaterial({ color: 0x181d28, metalness: 0.9, roughness: 0.2 });
            const topFrameMesh = new THREE.Mesh(topFrameGeo, topFrameMat);
            topFrameMesh.position.y = coaxH / 2 + 1;
            lightGroup.add(topFrameMesh);

            const cyanGlassGeo = new THREE.BoxGeometry(coaxW - 14, 2.5, coaxD - 14);
            const cyanGlassMat = new THREE.MeshStandardMaterial({
                color: 0x00f2ff,
                emissive: 0x00c4d4,
                emissiveIntensity: 0.7,
                roughness: 0.1,
                metalness: 0.1
            });
            const cyanGlassMesh = new THREE.Mesh(cyanGlassGeo, cyanGlassMat);
            cyanGlassMesh.position.y = coaxH / 2 + 1.5;
            lightGroup.add(cyanGlassMesh);

            // Top Corner Screw Rivets
            const screwGeo = new THREE.CylinderGeometry(1.5, 1.5, 3, 12);
            const screwMat = new THREE.MeshStandardMaterial({ color: 0x808c9c, metalness: 0.9, roughness: 0.2 });

            [[-coaxW / 2 + 6, -coaxD / 2 + 6], [coaxW / 2 - 6, -coaxD / 2 + 6],
            [-coaxW / 2 + 6, coaxD / 2 - 6], [coaxW / 2 - 6, coaxD / 2 - 6]].forEach(pos => {
                const screwMesh = new THREE.Mesh(screwGeo, screwMat);
                screwMesh.position.set(pos[0], coaxH / 2 + 2, pos[1]);
                lightGroup.add(screwMesh);
            });

            // 3. Side Panel with Horizontal Heat-Sink Fins Slits
            const finGroup = new THREE.Group();
            finGroup.position.set(0, 0, coaxD / 2 + 1);

            for (let i = -2; i <= 2; i++) {
                const finGeo = new THREE.BoxGeometry(coaxW - 12, 3, 2);
                const finMat = new THREE.MeshStandardMaterial({ color: 0x141822, metalness: 0.8, roughness: 0.4 });
                const finMesh = new THREE.Mesh(finGeo, finMat);
                finMesh.position.y = i * 7;
                finGroup.add(finMesh);
            }
            lightGroup.add(finGroup);

            // 4. Power Cable & Industrial Connector Plug
            const cableGroup = new THREE.Group();
            cableGroup.userData.isAccessory = true;
            cableGroup.position.set(coaxW / 2 + 2, coaxH / 4, 0);

            // Cable curve path
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(12, 5, 0),
                new THREE.Vector3(25, 2, -10),
                new THREE.Vector3(32, -4, -18)
            ]);
            const tubeGeo = new THREE.TubeGeometry(curve, 20, 2.5, 12, false);
            const cableMat = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.6 });
            const tubeMesh = new THREE.Mesh(tubeGeo, cableMat);
            tubeMesh.userData.isAccessory = true;
            cableGroup.add(tubeMesh);

            // Black 2-Pin Connector Plug at tip
            const plugGeo = new THREE.BoxGeometry(10, 8, 14);
            const plugMat = new THREE.MeshStandardMaterial({ color: 0x1a1d26, roughness: 0.3, metalness: 0.5 });
            const plugMesh = new THREE.Mesh(plugGeo, plugMat);
            plugMesh.userData.isAccessory = true;
            plugMesh.position.set(33, -5, -22);
            plugMesh.rotation.y = -Math.PI / 4;
            cableGroup.add(plugMesh);

            lightGroup.add(cableGroup);

            // 5. Internal 45-Degree Beam Splitter Glass Mirror
            const mirrorGeo = new THREE.PlaneGeometry(30, 30);
            const mirrorMat = new THREE.MeshPhysicalMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.4,
                roughness: 0.1,
                metalness: 0.9,
                side: THREE.DoubleSide
            });
            const mirrorMesh = new THREE.Mesh(mirrorGeo, mirrorMat);
            mirrorMesh.rotation.x = Math.PI / 4;
            lightGroup.add(mirrorMesh);

            // Downward Coaxial Point Light
            const coaxialLight = new THREE.PointLight(lightColorHex, 1.4, wd * 2);
            coaxialLight.position.set(0, -coaxH / 2 - 5, 0);
            lightGroup.add(coaxialLight);

        } else if (lightType === 'dome') {
            // Detailed Industrial Dome Diffuse Light DM Series (DM-090, DM-120, DM-160)
            lightGroup.position.set(0, 80, 0);

            const domeR = Math.max(38, fovW * 0.65);
            const domeH = domeR * 0.85;

            // 1. Outer Dark Matte Anodized Metallic Hemispherical Dome Hood (Curving UPWARDS)
            const domeGeo = new THREE.SphereGeometry(domeR, 48, 32, 0, Math.PI * 2, 0.22, Math.PI / 2 - 0.22);
            const domeMat = new THREE.MeshStandardMaterial({
                color: 0x1b1f2b,
                metalness: 0.85,
                roughness: 0.25,
                side: THREE.DoubleSide
            });
            const domeMesh = new THREE.Mesh(domeGeo, domeMat);
            domeMesh.rotation.x = 0; // Dome curves UPWARDS with top camera opening
            lightGroup.add(domeMesh);

            // Inner Diffuse White Reflective Dome Cavity Coating
            const innerDomeGeo = new THREE.SphereGeometry(domeR - 2, 48, 32, 0, Math.PI * 2, 0.24, Math.PI / 2 - 0.24);
            const innerDomeMat = new THREE.MeshStandardMaterial({
                color: 0xf5f7fa,
                roughness: 0.95,
                metalness: 0.05,
                side: THREE.DoubleSide
            });
            const innerDomeMesh = new THREE.Mesh(innerDomeGeo, innerDomeMat);
            innerDomeMesh.rotation.x = 0;
            lightGroup.add(innerDomeMesh);

            // 2. Top Circular Camera Lens View Hole Ring (Top Aperture Opening under Camera)
            const topRingGeo = new THREE.CylinderGeometry(domeR * 0.28, domeR * 0.32, 6, 32);
            const topRingMat = new THREE.MeshStandardMaterial({
                color: 0xeef2f7,
                metalness: 0.2,
                roughness: 0.3
            });
            const topRingMesh = new THREE.Mesh(topRingGeo, topRingMat);
            topRingMesh.position.y = domeR * 0.92;
            lightGroup.add(topRingMesh);

            // 3. Heavy Bottom Base Flange Plate at Rim Base
            const baseRingGeo = new THREE.CylinderGeometry(domeR + 5, domeR + 5, 12, 48);
            const baseRingMat = new THREE.MeshStandardMaterial({ color: 0x141822, metalness: 0.9, roughness: 0.2 });
            const baseRingMesh = new THREE.Mesh(baseRingGeo, baseRingMat);
            baseRingMesh.position.y = 4;
            lightGroup.add(baseRingMesh);

            const baseLipGeo = new THREE.CylinderGeometry(domeR + 9, domeR + 9, 4, 48);
            const baseLipMesh = new THREE.Mesh(baseLipGeo, baseRingMat);
            baseLipMesh.position.y = -1;
            lightGroup.add(baseLipMesh);

            // Base Perimeter Mounting Screw Rivets (6 Screws)
            const screwGeo = new THREE.CylinderGeometry(1.6, 1.6, 3, 12);
            const screwMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95, roughness: 0.1 });
            for (let i = 0; i < 6; i++) {
                const angle = (i * Math.PI) / 3;
                const screwMesh = new THREE.Mesh(screwGeo, screwMat);
                screwMesh.position.set((domeR + 6) * Math.cos(angle), 1, (domeR + 6) * Math.sin(angle));
                lightGroup.add(screwMesh);
            }

            // 4. Side Metallic Cable Gland & Strain Relief Boot
            const glandGeo = new THREE.CylinderGeometry(5, 5, 12, 16);
            const glandMat = new THREE.MeshStandardMaterial({ color: 0xa0aab5, metalness: 0.95, roughness: 0.2 });
            const glandMesh = new THREE.Mesh(glandGeo, glandMat);
            glandMesh.userData.isAccessory = true;
            glandMesh.rotation.z = Math.PI / 2;
            glandMesh.position.set(domeR + 8, 4, 0);
            lightGroup.add(glandMesh);

            // Catmull-Rom Cable Path
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(domeR + 12, 4, 0),
                new THREE.Vector3(domeR + 24, 6, 8),
                new THREE.Vector3(domeR + 32, 2, 20)
            ]);
            const tubeGeo = new THREE.TubeGeometry(curve, 16, 2.5, 12, false);
            const cableMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.6 });
            const tubeMesh = new THREE.Mesh(tubeGeo, cableMat);
            tubeMesh.userData.isAccessory = true;
            lightGroup.add(tubeMesh);

            // Black 2-Pin Connector Plug
            const plugGeo = new THREE.BoxGeometry(9, 7, 14);
            const plugMat = new THREE.MeshStandardMaterial({ color: 0x1c202b, roughness: 0.3, metalness: 0.5 });
            const plugMesh = new THREE.Mesh(plugGeo, plugMat);
            plugMesh.userData.isAccessory = true;
            plugMesh.position.set(domeR + 33, 1, 26);
            plugMesh.rotation.y = Math.PI / 4;
            lightGroup.add(plugMesh);

            // 5. Internal Glowing LED Ring Array at Bottom Perimeter
            const ledRingGeo = new THREE.RingGeometry(domeR - 12, domeR - 3, 32);
            const ledRingMat = new THREE.MeshBasicMaterial({ color: lightColorHex, side: THREE.DoubleSide });
            const ledRingMesh = new THREE.Mesh(ledRingGeo, ledRingMat);
            ledRingMesh.rotation.x = Math.PI / 2;
            ledRingMesh.position.y = 8;
            lightGroup.add(ledRingMesh);

            // Downward Shadowless Diffuse Point Light
            const domeLightSource = new THREE.PointLight(lightColorHex, 1.8, wd * 2.2);
            domeLightSource.position.set(0, domeH * 0.4, 0);
            lightGroup.add(domeLightSource);

        } else if (lightType === 'backlight') {
            // Detailed Industrial Edge-lit Backlight Plate FL Series (FL-100100, FL-150150, FL-200200)
            // Positioned UNDERNEATH/BEHIND the target workpiece for silhouette imaging
            lightGroup.position.set(0, -32, 0);

            const backW = Math.max(160, fovW * 1.6);
            const backD = Math.max(130, fovH * 1.6);
            const backH = 16;

            // 1. Dark Anodized Aluminum Outer Housing Frame
            const frameGeo = new THREE.BoxGeometry(backW, backH, backD);
            const frameMat = new THREE.MeshStandardMaterial({
                color: 0x181c26,
                metalness: 0.85,
                roughness: 0.25
            });
            const frameMesh = new THREE.Mesh(frameGeo, frameMat);
            lightGroup.add(frameMesh);

            // Silver Anodized Outer Bevel Trim Lip
            const lipGeo = new THREE.BoxGeometry(backW + 4, 3, backD + 4);
            const lipMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
            const lipMesh = new THREE.Mesh(lipGeo, lipMat);
            lipMesh.position.y = -backH / 2 + 1.5;
            lightGroup.add(lipMesh);

            // 2. Uniform High-Diffusion Translucent Glowing Acrylic Top Plate Surface
            const diffPlateGeo = new THREE.BoxGeometry(backW - 12, 2.5, backD - 12);
            const diffPlateMat = new THREE.MeshStandardMaterial({
                color: lightColorHex,
                emissive: lightColorHex,
                emissiveIntensity: 0.95,
                roughness: 0.1,
                metalness: 0.05
            });
            const diffPlateMesh = new THREE.Mesh(diffPlateGeo, diffPlateMat);
            diffPlateMesh.position.y = backH / 2 + 1;
            lightGroup.add(diffPlateMesh);

            // Inner Recessed Dark Rim Border around Glowing Diffuser
            const rimBorderGeo = new THREE.BoxGeometry(backW - 6, 2, backD - 6);
            const rimBorderMat = new THREE.MeshStandardMaterial({ color: 0x0e1117, roughness: 0.6 });
            const rimBorderMesh = new THREE.Mesh(rimBorderGeo, rimBorderMat);
            rimBorderMesh.position.y = backH / 2 + 0.5;
            lightGroup.add(rimBorderMesh);

            // 3. Side Metallic Cable Gland & Strain Relief Boot
            const glandGeo = new THREE.CylinderGeometry(4.5, 4.5, 10, 16);
            const glandMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
            const glandMesh = new THREE.Mesh(glandGeo, glandMat);
            glandMesh.userData.isAccessory = true;
            glandMesh.rotation.z = Math.PI / 2;
            glandMesh.position.set(backW / 2 + 5, 0, 0);
            lightGroup.add(glandMesh);

            // Flexible Black Power Cable
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(backW / 2 + 10, 0, 0),
                new THREE.Vector3(backW / 2 + 20, 2, 8),
                new THREE.Vector3(backW / 2 + 28, -2, 18)
            ]);
            const tubeGeo = new THREE.TubeGeometry(curve, 16, 2.5, 12, false);
            const cableMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.6 });
            const tubeMesh = new THREE.Mesh(tubeGeo, cableMat);
            tubeMesh.userData.isAccessory = true;
            lightGroup.add(tubeMesh);

            // Connector Plug at tip
            const plugGeo = new THREE.BoxGeometry(9, 7, 14);
            const plugMat = new THREE.MeshStandardMaterial({ color: 0x1c202b, roughness: 0.3, metalness: 0.5 });
            const plugMesh = new THREE.Mesh(plugGeo, plugMat);
            plugMesh.userData.isAccessory = true;
            plugMesh.position.set(backW / 2 + 29, -3, 24);
            plugMesh.rotation.y = Math.PI / 4;
            lightGroup.add(plugMesh);

            // 4. Upward Projecting Backlight Illumination Light Source
            const backLightSource = new THREE.PointLight(lightColorHex, 2.0, wd * 2.5);
            backLightSource.position.set(0, 8, 0);
            lightGroup.add(backLightSource);

        } else if (lightType === 'bar') {
            // Sleek Industrial Dual Bar Light Fixtures (BA Series) with flat bright-white inner diffuser
            lightGroup.position.set(0, 61, 0);

            function createSingleBarLightMesh(length, height, depth, colorHex) {
                const barGroup = new THREE.Group();

                // 1. Slim Dark Anodized Aluminum Main Housing
                const bodyGeo = new THREE.BoxGeometry(length - 4, height, depth);
                const bodyMat = new THREE.MeshStandardMaterial({
                    color: 0x1e2433,
                    metalness: 0.78,
                    roughness: 0.28
                });
                const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
                barGroup.add(bodyMesh);

                // 2. Machined Aluminum End-Caps (clean flush industrial caps on both ends)
                const capGeo = new THREE.BoxGeometry(3.2, height + 0.6, depth + 0.6);
                const capMat = new THREE.MeshStandardMaterial({
                    color: 0x334155,
                    metalness: 0.85,
                    roughness: 0.24
                });
                [-length / 2 + 1.4, length / 2 - 1.4].forEach(xPos => {
                    const capMesh = new THREE.Mesh(capGeo, capMat);
                    capMesh.position.set(xPos, 0, 0);
                    barGroup.add(capMesh);
                });

                // 3. Sleek Back Heat-Sink Cooling Fins (outer +Y face)
                const finMat = new THREE.MeshStandardMaterial({
                    color: 0x141925,
                    metalness: 0.82,
                    roughness: 0.32
                });
                const finCount = 4;
                const finSpan = depth - 10;
                for (let i = 0; i < finCount; i++) {
                    const zPos = -finSpan / 2 + (finSpan / (finCount - 1)) * i;
                    const finGeo = new THREE.BoxGeometry(length - 10, 1.8, 1.6);
                    const finMesh = new THREE.Mesh(finGeo, finMat);
                    finMesh.position.set(0, height / 2 + 0.9, zPos);
                    barGroup.add(finMesh);
                }

                // 4. Recessed Dark Bezel + Perfectly Flat Bright-White Inner Diffuser Face (inner -Y face)
                const bezelGeo = new THREE.BoxGeometry(length - 6, 0.8, depth - 3);
                const bezelMat = new THREE.MeshStandardMaterial({
                    color: 0x0f172a,
                    metalness: 0.4,
                    roughness: 0.55
                });
                const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
                bezelMesh.position.set(0, -height / 2 - 0.25, 0);
                barGroup.add(bezelMesh);

                // Flat opal-white acrylic diffuser plate covering the inner face cleanly
                const diffPanelGeo = new THREE.BoxGeometry(length - 10, 0.6, depth - 7);
                const diffPanelMat = new THREE.MeshStandardMaterial({
                    color: 0xffffff,
                    emissive: 0xffffff,
                    emissiveIntensity: 1.15,
                    roughness: 0.18,
                    metalness: 0.0
                });
                const diffPanelMesh = new THREE.Mesh(diffPanelGeo, diffPanelMat);
                diffPanelMesh.position.set(0, -height / 2 - 0.55, 0);
                barGroup.add(diffPanelMesh);

                // Subtle specular acrylic sheen strip (MeshBasicMaterial guarantees crisp pure-white face from every angle)
                const glowPlaneGeo = new THREE.PlaneGeometry(length - 10.5, depth - 7.5);
                const glowPlaneMat = new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    side: THREE.FrontSide
                });
                const glowPlane = new THREE.Mesh(glowPlaneGeo, glowPlaneMat);
                glowPlane.rotation.x = Math.PI / 2; // faces -Y (inward toward workpiece)
                glowPlane.position.set(0, -height / 2 - 0.88, 0);
                barGroup.add(glowPlane);

                // 5. Four Subtle Stainless Hex Screws on the outer back corners
                const screwGeo = new THREE.CylinderGeometry(1.1, 1.1, 1.2, 12);
                const screwMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.18 });
                [
                    [-length / 2 + 6, -depth / 2 + 4.5],
                    [length / 2 - 6, -depth / 2 + 4.5],
                    [-length / 2 + 6, depth / 2 - 4.5],
                    [length / 2 - 6, depth / 2 - 4.5]
                ].forEach(([sx, sz]) => {
                    const screwMesh = new THREE.Mesh(screwGeo, screwMat);
                    screwMesh.position.set(sx, height / 2 + 0.5, sz);
                    barGroup.add(screwMesh);
                });

                // 6. Sleek Power Cable Gland & Connector on one end
                const glandGeo = new THREE.CylinderGeometry(2.6, 3.0, 5.5, 16);
                const glandMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.45 });
                const glandMesh = new THREE.Mesh(glandGeo, glandMat);
            glandMesh.userData.isAccessory = true;
                glandMesh.position.set(length / 2 + 2.5, 0, 0);
                glandMesh.rotation.z = Math.PI / 2;
                barGroup.add(glandMesh);

                return barGroup;
            }

            const barLen = Math.max(76, fovW * 0.88);
            const barH = 18;
            const barD = 28;

            // Left Bar Light Fixture (Lying horizontally along Z-axis, angled 45° inwards & downwards directly aiming at workpiece, identical to square-bar)
            const leftBar = createSingleBarLightMesh(barLen, barH, barD, lightColorHex);
            leftBar.position.set(-fovW * 0.75 - 25, 0, 0);
            leftBar.rotation.order = 'YXZ';
            leftBar.rotation.set(-Math.PI / 4, Math.PI / 2, 0);
            lightGroup.add(leftBar);

            // Right Bar Light Fixture (Lying horizontally along Z-axis, angled 45° inwards & downwards directly aiming at workpiece, identical to square-bar)
            const rightBar = createSingleBarLightMesh(barLen, barH, barD, lightColorHex);
            rightBar.position.set(fovW * 0.75 + 25, 0, 0);
            rightBar.rotation.order = 'YXZ';
            rightBar.rotation.set(Math.PI / 4, Math.PI / 2, 0);
            lightGroup.add(rightBar);

            // Spotlights pointing directly down-inward at center target workpiece
            const spot1 = new THREE.SpotLight(lightColorHex, 1.8, wd * 2.2, Math.PI / 4, 0.5);
            spot1.position.set(-fovW * 0.75 - 25, 0, 0);
            spot1.target.position.set(0, -wd * 0.45, 0);
            lightGroup.add(spot1);
            lightGroup.add(spot1.target);

            const spot2 = new THREE.SpotLight(lightColorHex, 1.8, wd * 2.2, Math.PI / 4, 0.5);
            spot2.position.set(fovW * 0.75 + 25, 0, 0);
            spot2.target.position.set(0, -wd * 0.45, 0);
            lightGroup.add(spot2);
            lightGroup.add(spot2.target);

        } else if (lightType === 'square-bar') {
            // Detailed 4-Side Square Bar Light BA4 Series (BA4-020160160, BA4-040120120, BA4-040140140)
            // Matching User CAD Model: Top square frame plate with 4 suspended bar lights & 4-sided light shroud cone
            lightGroup.position.set(0, 61, 0);

            const barLen = Math.max(75, Math.max(fovW, fovH) * 0.85);
            const barH = 22;
            const barD = 32;
            const squareDist = barLen * 0.55 + 14;

            function createSingleBarLightMesh(length, height, depth, colorHex) {
                const barGroup = new THREE.Group();

                // 1. Sleek Dark Anodized Aluminum Main Body Frame Box
                const bodyGeo = new THREE.BoxGeometry(length, height, depth);
                const bodyMat = new THREE.MeshStandardMaterial({
                    color: 0x222838,
                    metalness: 0.85,
                    roughness: 0.2
                });
                const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
                barGroup.add(bodyMesh);

                // 2. Rear Outer Heat-Sink Cooling Fins Slits
                const finMat = new THREE.MeshStandardMaterial({ color: 0x141824, metalness: 0.9, roughness: 0.3 });
                for (let i = -3; i <= 3; i++) {
                    const finGeo = new THREE.BoxGeometry(length - 8, 2, 2);
                    const finMesh = new THREE.Mesh(finGeo, finMat);
                    finMesh.position.set(0, height / 2 + 1, i * 4);
                    barGroup.add(finMesh);
                }

                // 3. Front Inner Flat Recessed Diffuser Panel (Glowing Bright-White LED Surface)
                const diffFrameGeo = new THREE.BoxGeometry(length - 6, 0.8, depth - 4);
                const diffFrameMat = new THREE.MeshStandardMaterial({ color: 0x0d1117, roughness: 0.5 });
                const diffFrameMesh = new THREE.Mesh(diffFrameGeo, diffFrameMat);
                diffFrameMesh.position.y = -height / 2 - 0.3;
                barGroup.add(diffFrameMesh);

                const diffPanelGeo = new THREE.BoxGeometry(length - 10, 0.6, depth - 8);
                const diffPanelMat = new THREE.MeshStandardMaterial({
                    color: 0xffffff,
                    emissive: 0xffffff,
                    emissiveIntensity: 1.15,
                    roughness: 0.15,
                    metalness: 0.0
                });
                const diffPanelMesh = new THREE.Mesh(diffPanelGeo, diffPanelMat);
                diffPanelMesh.position.y = -height / 2 - 0.6;
                barGroup.add(diffPanelMesh);

                // 4. End Mounting Hinge Bracket Plates
                const bracketGeo = new THREE.BoxGeometry(12, 16, 18);
                const bracketMat = new THREE.MeshStandardMaterial({ color: 0x11141f, metalness: 0.8, roughness: 0.4 });

                const bMesh1 = new THREE.Mesh(bracketGeo, bracketMat);
                bMesh1.position.set(-length / 2 + 6, height / 2 + 5, 0);
                barGroup.add(bMesh1);

                const bMesh2 = new THREE.Mesh(bracketGeo, bracketMat);
                bMesh2.position.set(length / 2 - 6, height / 2 + 5, 0);
                barGroup.add(bMesh2);

                return barGroup;
            }

            // 1. Top Central Square Base Mounting Plate Frame
            const frameGroup = new THREE.Group();
            const plateMat = new THREE.MeshStandardMaterial({ color: 0x181c28, metalness: 0.9, roughness: 0.3 });

            const plateOuterW = squareDist * 2 + 36;
            const plateInnerW = squareDist * 1.15;

            // 4 Perimeter Frame Plates forming square cutout plate
            const topPlateGeo = new THREE.BoxGeometry(plateOuterW, 6, (plateOuterW - plateInnerW) / 2);
            const topPlate = new THREE.Mesh(topPlateGeo, plateMat);
            topPlate.position.set(0, 10, -(plateInnerW + (plateOuterW - plateInnerW) / 2) / 2);
            frameGroup.add(topPlate);

            const botPlate = topPlate.clone();
            botPlate.position.set(0, 10, (plateInnerW + (plateOuterW - plateInnerW) / 2) / 2);
            frameGroup.add(botPlate);

            const sidePlateGeo = new THREE.BoxGeometry((plateOuterW - plateInnerW) / 2, 6, plateInnerW);
            const leftPlate = new THREE.Mesh(sidePlateGeo, plateMat);
            leftPlate.position.set(-(plateInnerW + (plateOuterW - plateInnerW) / 2) / 2, 10, 0);
            frameGroup.add(leftPlate);

            const rightPlate = leftPlate.clone();
            rightPlate.position.set((plateInnerW + (plateOuterW - plateInnerW) / 2) / 2, 10, 0);
            frameGroup.add(rightPlate);

            // 4 Corner Hinge Mount Brackets
            const cornerPlateGeo = new THREE.BoxGeometry(26, 8, 26);
            [[-squareDist - 8, -squareDist - 8], [squareDist + 8, -squareDist - 8],
            [-squareDist - 8, squareDist + 8], [squareDist + 8, squareDist + 8]].forEach(cPos => {
                const sMesh = new THREE.Mesh(cornerPlateGeo, plateMat);
                sMesh.position.set(cPos[0], 6, cPos[1]);
                frameGroup.add(sMesh);
            });

            lightGroup.add(frameGroup);

            // 2. Four Perimeter Bar Light Fixtures Suspended Underneath & Angled 45° Inwards Aiming at Workpiece Target
            // North Bar (-Z)
            const topBar = createSingleBarLightMesh(barLen, barH, barD, lightColorHex);
            topBar.position.set(0, -6, -squareDist);
            topBar.rotation.x = -Math.PI / 4;
            lightGroup.add(topBar);

            // South Bar (+Z)
            const bottomBar = createSingleBarLightMesh(barLen, barH, barD, lightColorHex);
            bottomBar.position.set(0, -6, squareDist);
            bottomBar.rotation.x = Math.PI / 4;
            lightGroup.add(bottomBar);

            // West Bar (-X)
            const leftBar = createSingleBarLightMesh(barLen, barH, barD, lightColorHex);
            leftBar.position.set(-squareDist, -6, 0);
            leftBar.rotation.order = 'YXZ';
            leftBar.rotation.set(-Math.PI / 4, Math.PI / 2, 0);
            lightGroup.add(leftBar);

            // East Bar (+X)
            const rightBar = createSingleBarLightMesh(barLen, barH, barD, lightColorHex);
            rightBar.position.set(squareDist, -6, 0);
            rightBar.rotation.order = 'YXZ';
            rightBar.rotation.set(Math.PI / 4, Math.PI / 2, 0);
            lightGroup.add(rightBar);

            // 3. Translucent 4-Sided Light Pyramid Shroud Cone (Projecting down onto Workpiece Target)
            const pyramidGeo = new THREE.BufferGeometry();
            const topY = -12;
            const botY = -wd * 0.45;
            const topW = squareDist * 0.75;
            const topD = squareDist * 0.75;
            const botW = fovW * 0.9;
            const botD = fovH * 0.9;

            const vertices = new Float32Array([
                // North face
                -topW, topY, -topD, topW, topY, -topD, botW, botY, -botD,
                -topW, topY, -topD, botW, botY, -botD, -botW, botY, -botD,
                // South face
                topW, topY, topD, -topW, topY, topD, -botW, botY, botD,
                topW, topY, topD, -botW, botY, botD, botW, botY, botD,
                // East face
                topW, topY, -topD, topW, topY, topD, botW, botY, botD,
                topW, topY, -topD, botW, botY, botD, botW, botY, -botD,
                // West face
                -topW, topY, topD, -topW, topY, -topD, -botW, botY, -botD,
                -topW, topY, topD, -botW, botY, -botD, -botW, botY, botD
            ]);

            pyramidGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
            pyramidGeo.computeVertexNormals();

            const pyramidMat = new THREE.MeshBasicMaterial({
                color: lightColorHex,
                transparent: true,
                opacity: 0.22,
                side: THREE.DoubleSide
            });
            const pyramidMesh = new THREE.Mesh(pyramidGeo, pyramidMat);
            lightGroup.add(pyramidMesh);

            // 4. Power Cable & Industrial Connector Plug Array
            const cableGroup = new THREE.Group();
            cableGroup.userData.isAccessory = true;
            cableGroup.position.set(squareDist + 8, 8, squareDist + 8);

            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(8, 8, 8),
                new THREE.Vector3(16, 12, 16),
                new THREE.Vector3(24, 15, 24)
            ]);
            const tubeGeo = new THREE.TubeGeometry(curve, 16, 2.5, 12, false);
            const cableMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.6 });
            const tubeMesh = new THREE.Mesh(tubeGeo, cableMat);
            tubeMesh.userData.isAccessory = true;
            cableGroup.add(tubeMesh);

            const plugGeo = new THREE.BoxGeometry(10, 8, 14);
            const plugMat = new THREE.MeshStandardMaterial({ color: 0x1c202b, roughness: 0.3, metalness: 0.5 });
            const plugMesh = new THREE.Mesh(plugGeo, plugMat);
            plugMesh.userData.isAccessory = true;
            plugMesh.position.set(25, 16, 25);
            plugMesh.rotation.y = Math.PI / 4;
            cableGroup.add(plugMesh);

            lightGroup.add(cableGroup);

            // Omnidirectional 4-Side Spotlights Aiming at Target Workpiece
            const squareLight = new THREE.PointLight(lightColorHex, 2.2, wd * 2.5);
            squareLight.position.set(0, -10, 0);
            lightGroup.add(squareLight);

        } else if (lightType === 'panel-hole') {
            // Flat Square Panel Light with Central Lens Aperture Hole (NVS600600-PN220 / 619x619 with holecover CAD)
            const panelY = Math.min(Math.max(45, wd - 22), Math.max(61, wd * 0.72));
            lightGroup.position.set(0, panelY, 0);

            const panelSize = Math.max(136, Math.min(240, Math.max(fovW, fovH) * 1.45));
            const half = panelSize / 2;
            const panelThick = 16;
            const holeR = Math.max(20, Math.min(32, panelSize * 0.165));
            const cornerR = 6;

            // Helper: rounded square shape with circular center hole
            function makeSquareWithHole(size, rCorner, rHole) {
                const h = size / 2;
                const s = new THREE.Shape();
                s.moveTo(-h + rCorner, -h);
                s.lineTo(h - rCorner, -h);
                s.quadraticCurveTo(h, -h, h, -h + rCorner);
                s.lineTo(h, h - rCorner);
                s.quadraticCurveTo(h, h, h - rCorner, h);
                s.lineTo(-h + rCorner, h);
                s.quadraticCurveTo(-h, h, -h, h - rCorner);
                s.lineTo(-h, -h + rCorner);
                s.quadraticCurveTo(-h, -h, -h + rCorner, -h);

                const hole = new THREE.Path();
                hole.absarc(0, 0, rHole, 0, Math.PI * 2, true);
                s.holes.push(hole);
                return s;
            }

            // 1. Machined Silver-Anodized Aluminum Outer Body (matches CAD RGB 0.79, 0.82, 0.93)
            const bodyShape = makeSquareWithHole(panelSize, cornerR, holeR);
            const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
                depth: panelThick,
                bevelEnabled: true,
                bevelThickness: 1.0,
                bevelSize: 0.8,
                bevelSegments: 2,
                curveSegments: 48
            });
            bodyGeo.rotateX(Math.PI / 2);
            bodyGeo.translate(0, panelThick / 2, 0);
            const bodyMat = new THREE.MeshStandardMaterial({
                color: 0xcbd5e1,
                metalness: 0.78,
                roughness: 0.26
            });
            const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
            lightGroup.add(bodyMesh);

            // 2. Dark Anodized Rear Cover Plate on Top (+Y)
            const topBackShape = makeSquareWithHole(panelSize - 10, 4, holeR + 2.5);
            const topBackGeo = new THREE.ShapeGeometry(topBackShape, 48);
            topBackGeo.rotateX(-Math.PI / 2);
            const topBackMat = new THREE.MeshStandardMaterial({
                color: 0x1e293b,
                metalness: 0.72,
                roughness: 0.35
            });
            const topBackMesh = new THREE.Mesh(topBackGeo, topBackMat);
            topBackMesh.position.y = panelThick / 2 + 1.15;
            lightGroup.add(topBackMesh);

            // 3. Central Lens Aperture Hole Cover Collar (panel_led_holecover)
            const collarMat = new THREE.MeshStandardMaterial({
                color: 0x1e293b,
                metalness: 0.85,
                roughness: 0.24,
                side: THREE.DoubleSide
            });
            const collarSleeve = new THREE.Mesh(
                new THREE.CylinderGeometry(holeR + 0.5, holeR + 0.5, panelThick + 3.2, 48, 1, true),
                collarMat
            );
            lightGroup.add(collarSleeve);

            // Top & bottom beveled aperture trim rings
            const trimRingGeo = new THREE.TorusGeometry(holeR + 1.4, 1.5, 12, 48);
            const topTrim = new THREE.Mesh(trimRingGeo, collarMat);
            topTrim.rotation.x = Math.PI / 2;
            topTrim.position.y = panelThick / 2 + 1.2;
            lightGroup.add(topTrim);

            const botTrim = new THREE.Mesh(trimRingGeo, collarMat);
            botTrim.rotation.x = Math.PI / 2;
            botTrim.position.y = -panelThick / 2 - 1.0;
            lightGroup.add(botTrim);

            // 4. Flat Bright-White LED Diffuser Face on Bottom (-Y) with Center Hole
            const diffShape = makeSquareWithHole(panelSize - 14, 3, holeR + 2.6);
            const diffGeo = new THREE.ShapeGeometry(diffShape, 48);
            diffGeo.rotateX(Math.PI / 2); // faces -Y (downward toward workpiece)
            const isWhite = (lightColorHex === 0xffffff || lightColorHex === 0xf8fafc);
            const diffColor = isWhite ? 0xffffff : lightColorHex;
            const diffMat = new THREE.MeshBasicMaterial({
                color: diffColor,
                side: THREE.DoubleSide
            });
            const diffMesh = new THREE.Mesh(diffGeo, diffMat);
            diffMesh.position.y = -panelThick / 2 - 1.15;
            lightGroup.add(diffMesh);

            // 5. Perimeter Mounting Screws (matching CAD R2.0 holes along frame)
            const screwGeo = new THREE.CylinderGeometry(1.5, 1.5, 1.6, 12);
            const screwMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.2 });
            const inset = half - 6;
            const screwPositions = [
                [-inset, -inset], [0, -inset], [inset, -inset],
                [-inset, inset], [0, inset], [inset, inset],
                [-inset, 0], [inset, 0]
            ];
            screwPositions.forEach(([sx, sz]) => {
                const sMesh = new THREE.Mesh(screwGeo, screwMat);
                sMesh.position.set(sx, panelThick / 2 + 1.4, sz);
                lightGroup.add(sMesh);
            });

            // 6. Side Power Cable Gland & Connector
            const glandMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(3.2, 3.6, 10, 16),
                new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.6, roughness: 0.4 })
            );
            glandMesh.rotation.z = Math.PI / 2;
            glandMesh.position.set(half + 5, 0, half * 0.45);
            lightGroup.add(glandMesh);

            // 7. Wide Soft Diffuse Downward Illumination
            const panelSpot = new THREE.SpotLight(lightColorHex, 2.1, wd * 2.6, Math.PI / 2.2, 0.75);
            panelSpot.position.set(0, -panelThick / 2 - 2, 0);
            panelSpot.target.position.set(0, -panelY, 0);
            lightGroup.add(panelSpot);
            lightGroup.add(panelSpot.target);
        }

        return lightGroup;
        };   // end buildLightUnit

        const isDualLight = cfg.lightCount === 2;
        const light1Type = cfg.lightType || 'ring';
        const lightGroup = buildLightUnit(light1Type, lightColorHex);
        let lightGroup2 = null;
        if (isDualLight) {
            const light2Type = cfg.light2Type || 'bar';
            lightGroup2 = buildLightUnit(light2Type, getLightColorHex(cfg.light2Color || 'white'));
            // Stack Light 2 BELOW Light 1 by the chosen gap (backlight keeps its own position under the stage)
            if (light1Type !== 'backlight' && light2Type !== 'backlight') {
                const gap = Math.max(10, cfg.lightGap || 45);
                lightGroup2.position.y = Math.max(12, lightGroup.position.y - gap);
            }
        }

        components3DGroup.add(lightGroup);
        activeLightGroup3D = lightGroup;
        baseLightPosY = lightGroup.position.y;
        if (lightGroup2) {
            components3DGroup.add(lightGroup2);
            activeLightGroup2_3D = lightGroup2;
            baseLight2PosY = lightGroup2.position.y;
        }
        if (transformControls3D) {
            transformControls3D.attach(lightGroup);
        }
        resetLightSliders();
        syncDualLightUI();

        // ==================== 5. FOV OPTICAL CONE ====================
        // Drawn after the workpiece exists (see the end of this function), so the
        // cone can start at the real product surface. Clear any stale group now.
        if (activeFovGroup3D) {
            components3DGroup.remove(activeFovGroup3D);
        }
        activeFovGroup3D = null;

        // ==================== 6. TARGET WORKPIECE ====================
        const workGroup = new THREE.Group();
        workGroup.position.set(0, 0, 0);

        // Ground stage base plane — clear optical acrylic/glass when Backlight is used so light shines cleanly through from underneath
        const hasBacklight = (cfg.lightType === 'backlight') || (cfg.lightCount === 2 && cfg.light2Type === 'backlight');
        const stageW = Math.max(200, fovW * 2);
        const stageD = Math.max(160, fovH * 2);
        const stageGeo = new THREE.BoxGeometry(stageW, 6, stageD);
        const stageMat = hasBacklight
            ? new THREE.MeshPhysicalMaterial({
                color: 0xe0f2fe,
                transparent: true,
                opacity: 0.22,
                roughness: 0.08,
                metalness: 0.05,
                depthWrite: false
            })
            : new THREE.MeshStandardMaterial({ color: 0xd4dfeb, roughness: 0.3, metalness: 0.8 });
        const stageMesh = new THREE.Mesh(stageGeo, stageMat);
        stageMesh.position.y = -4;
        stageMesh.receiveShadow = !hasBacklight;
        workGroup.add(stageMesh);

        if (hasBacklight) {
            const stageEdges = new THREE.EdgesGeometry(stageGeo);
            const stageWire = new THREE.LineSegments(
                stageEdges,
                new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
            );
            stageWire.position.y = -4;
            workGroup.add(stageWire);
        }

        // FOV Boundary box outline on workpiece surface
        const fovBoxGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-fovW / 2, 0.5, -fovH / 2),
            new THREE.Vector3(fovW / 2, 0.5, -fovH / 2),
            new THREE.Vector3(fovW / 2, 0.5, fovH / 2),
            new THREE.Vector3(-fovW / 2, 0.5, fovH / 2),
            new THREE.Vector3(-fovW / 2, 0.5, -fovH / 2)
        ]);
        const fovBoxMat = new THREE.LineBasicMaterial({ color: 0x00f2ff, linewidth: 2 });
        const fovBoxLine = new THREE.Line(fovBoxGeo, fovBoxMat);
        workGroup.add(fovBoxLine);

        const wpType = cfg.workpiece || 'pcb';

        if (wpType === 'pcb') {
            // Green PCB Board
            const pcbGeo = new THREE.BoxGeometry(fovW * 0.9, 3, fovH * 0.9);
            const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0a6033, roughness: 0.4 });
            const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
            pcbMesh.position.y = 1.5;
            workGroup.add(pcbMesh);

            // IC Microchips
            const chipGeo = new THREE.BoxGeometry(fovW * 0.25, 4, fovH * 0.25);
            const chipMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.2 });
            const chipMesh = new THREE.Mesh(chipGeo, chipMat);
            chipMesh.position.set(0, 4, 0);
            workGroup.add(chipMesh);

        } else if (wpType === 'cnc') {
            // Aluminium CNC Metal Block
            const cncGeo = new THREE.BoxGeometry(fovW * 0.8, 15, fovH * 0.8);
            const cncMat = new THREE.MeshStandardMaterial({ color: 0xc4cdd5, metalness: 0.9, roughness: 0.2 });
            const cncMesh = new THREE.Mesh(cncGeo, cncMat);
            cncMesh.position.y = 7.5;
            workGroup.add(cncMesh);

            // Drilled Hole
            const holeGeo = new THREE.CylinderGeometry(fovW * 0.15, fovW * 0.15, 16, 32);
            const holeMat = new THREE.MeshStandardMaterial({ color: 0x101520, roughness: 0.8 });
            const holeMesh = new THREE.Mesh(holeGeo, holeMat);
            holeMesh.position.set(0, 8, 0);
            workGroup.add(holeMesh);

        } else if (wpType === 'bottle') {
            // Cylindrical Bottle Container
            const bGeo = new THREE.CylinderGeometry(fovH * 0.35, fovH * 0.35, fovW * 0.8, 32);
            const bMat = new THREE.MeshPhysicalMaterial({ color: 0x0088cc, transparent: true, opacity: 0.7, roughness: 0.1 });
            const bMesh = new THREE.Mesh(bGeo, bMat);
            bMesh.position.y = (fovW * 0.8) / 2;
            workGroup.add(bMesh);

        } else if (wpType === 'grid') {
            // Calibration Grid Target
            const gridGeo = new THREE.PlaneGeometry(fovW * 0.9, fovH * 0.9);
            const gridMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
            const gridMesh = new THREE.Mesh(gridGeo, gridMat);
            gridMesh.rotation.x = -Math.PI / 2;
            gridMesh.position.y = 1;
            workGroup.add(gridMesh);
        }

        // Record exact top surface of the product (in workGroup local Y) so WD & LWD start from the product surface
        const wpTopMap = { pcb: 3, cnc: 15, grid: 1, bottle: 0 };
        workGroup.userData.productTopLocalY = wpTopMap[wpType] !== undefined ? wpTopMap[wpType] : 0;

        components3DGroup.add(workGroup);
        activeWorkGroup3D = workGroup;
        baseWorkGroupPosY = workGroup.position.y;

        select3DTransformTarget(activeWorkGroup3D, 'Workpiece / Product Specimen');

        // Helper: Measure the EXACT bottom-most Y of a light fixture's solid housing/emitting face
        // (ignores power cables/plugs marked isAccessory and translucent light-cone helper meshes)
        window._getLightHousingBottomY = (grp, lType) => {
            if (!grp) return 0;
            grp.updateMatrixWorld(true);
            const box = new THREE.Box3();
            let hasMesh = false;
            const walk = (node) => {
                if (!node || node.userData?.isAccessory) return;
                if (node.isMesh && node.geometry) {
                    const mat = Array.isArray(node.material) ? node.material[0] : node.material;
                    if (!(mat && mat.transparent && typeof mat.opacity === 'number' && mat.opacity < 0.5)) {
                        const childBox = new THREE.Box3().setFromObject(node);
                        if (isFinite(childBox.min.y) && isFinite(childBox.max.y)) {
                            box.union(childBox);
                            hasMesh = true;
                        }
                    }
                }
                if (node.children && node.children.length) {
                    for (let i = 0; i < node.children.length; i++) walk(node.children[i]);
                }
            };
            walk(grp);
            if (hasMesh && isFinite(box.min.y)) {
                return box.min.y;
            }
            return grp.position.y;
        };

        // Align initial 3D camera+lens position so Lens bottom face = product top surface + exact calculated WD.
        // Light fixtures keep their natural positions and LWD 1 / LWD 2 snap directly to each light's actual bottom edge.
        const initProdTopY = workGroup.position.y + (workGroup.userData.productTopLocalY || 0);
        if (camLensAssemblyGroup && window._activeLensGroup3D) {
            camLensAssemblyGroup.updateMatrixWorld(true);
            window._activeLensGroup3D.updateMatrixWorld(true);
            const curLensMinY = new THREE.Box3().setFromObject(window._activeLensGroup3D).min.y;
            if (isFinite(curLensMinY)) {
                camLensAssemblyGroup.position.y += (initProdTopY + wd) - curLensMinY;
                baseCamAssemblyPosYVal = camLensAssemblyGroup.position.y;
            }
        }
        if (lightGroup) baseLightPosY = lightGroup.position.y;
        if (activeLightGroup2_3D) baseLight2PosY = activeLightGroup2_3D.position.y;

        window._syncDimensionAnnotationsFrom3DObjects = () => {
            if (!activeWorkGroup3D) return;
            const prodY = activeWorkGroup3D.position.y + (activeWorkGroup3D.userData.productTopLocalY || 0);

            if (activeCamAssemblyGroup3D && window._activeLensGroup3D) {
                activeCamAssemblyGroup3D.updateMatrixWorld(true);
                window._activeLensGroup3D.updateMatrixWorld(true);
                const lBox = new THREE.Box3().setFromObject(window._activeLensGroup3D);
                if (isFinite(lBox.min.y)) {
                    dimAnnotationWD = Math.max(prodY + 0.5, lBox.min.y);
                    dimAnnotWDTopY = dimAnnotationWD;
                }
            }

            if (activeLightGroup3D) {
                const l1Bot = window._getLightHousingBottomY(activeLightGroup3D, current3DConfig.lightType || 'ring');
                dimAnnotationLWD = (current3DConfig.lightType === 'backlight') ? l1Bot : Math.max(prodY + 0.5, l1Bot);
                dimAnnotLWDTopY = dimAnnotationLWD;
            }
            if (activeLightGroup2_3D) {
                const l2Bot = window._getLightHousingBottomY(activeLightGroup2_3D, current3DConfig.light2Type || 'bar');
                dimAnnotationLWD2 = (current3DConfig.light2Type === 'backlight') ? l2Bot : Math.max(prodY + 0.5, l2Bot);
                dimAnnotLWD2TopY = dimAnnotationLWD2;
            }

            if (showWdLwdAnnotation) {
                drawDimensionAnnotations(current3DConfig);
            }
        };

        // Reset line X offsets so they reinitialise from the new config's base offset
        dimWDXOffset = 0;
        dimLWDXOffset = 0;
        window._syncDimensionAnnotationsFrom3DObjects();

        // Draw the FOV cone now that the workpiece is in place, so it is visible
        // on the first open instead of only after toggling the checkbox.
        const showFov = (cfg.showFov !== undefined)
            ? cfg.showFov
            : (chk3DShowFov ? chk3DShowFov.checked : false);
        cfg.showFov = showFov;
        if (showFov) {
            const topLocal = (activeWorkGroup3D && typeof activeWorkGroup3D.userData.productTopLocalY === 'number')
                ? activeWorkGroup3D.userData.productTopLocalY : 0;
            rebuildFovCone(cfg, (activeWorkGroup3D ? activeWorkGroup3D.position.y : 0) + topLocal);
        }
    }

    // Export 3D Snapshot as High-Resolution Square PNG Image (1:1 Aspect Ratio)
    function export3DConceptImage() {
        if (!renderer3D || !scene3D || !camera3D) return;

        // Temporarily detach TransformControls gizmo so drag arrows are 100% hidden in output image
        const attachedObj = transformControls3D ? transformControls3D.object : null;
        if (transformControls3D && attachedObj) {
            transformControls3D.detach();
        }

        // Save current camera aspect and renderer viewport size
        const origAspect = camera3D.aspect;
        const container = document.querySelector('.viewport-3d-wrapper');
        const origW = container ? container.clientWidth : 800;
        const origH = container ? container.clientHeight : 600;

        // Force 1:1 Square Aspect Ratio Render (1200 × 1200 px)
        const exportWidth = 1200;
        const exportHeight = 1200;

        camera3D.aspect = 1.0;
        camera3D.updateProjectionMatrix();
        renderer3D.setSize(exportWidth, exportHeight, false);
        renderer3D.render(scene3D, camera3D);

        const sourceCanvas = renderer3D.domElement;

        // Composite Square Canvas (1200 × 1200 px)
        const compCanvas = document.createElement('canvas');
        compCanvas.width = exportWidth;
        compCanvas.height = exportHeight;
        const ctx = compCanvas.getContext('2d');

        // Studio Slate Neutral Gradient Background
        const grad = ctx.createLinearGradient(0, 0, 0, exportHeight);
        grad.addColorStop(0, '#f8fafc');
        grad.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, exportWidth, exportHeight);

        // Draw Square WebGL 3D Snapshot
        ctx.drawImage(sourceCanvas, 0, 0, exportWidth, exportHeight);

        // Header Title Banner (Dark Cyber Header)
        ctx.fillStyle = 'rgba(9, 13, 22, 0.90)';
        ctx.fillRect(0, 0, exportWidth, 90);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 90);
        ctx.lineTo(exportWidth, 90);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 24px "Orbitron", sans-serif';
        ctx.fillText('VISION SYSTEM 3D CONCEPT SIMULATION', 30, 42);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '14px "Inter", sans-serif';
        const dateStr = new Date().toLocaleString('vi-VN');
        ctx.fillText(`Exported Date: ${dateStr} | High Resolution Square Render (1:1)`, 30, 70);

        // Bottom Specification Box (Dark Obsidian Overlay Card)
        ctx.fillStyle = 'rgba(9, 13, 22, 0.90)';
        ctx.fillRect(30, exportHeight - 140, exportWidth - 60, 110);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(30, exportHeight - 140, exportWidth - 60, 110);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px "Inter", sans-serif';
        ctx.fillText(`Camera: ${current3DConfig.cameraName || 'MV-CH250'} (${current3DConfig.sensorSize || '2/3"'})`, 50, exportHeight - 105);
        ctx.fillText(`Lens: ${current3DConfig.lensName || 'FA 12mm'} | Extension Ring: ${current3DConfig.extensionLength || 0} mm`, 50, exportHeight - 72);

        const wdValExport = (typeof dimLabelWD !== 'undefined' && dimLabelWD) ? dimLabelWD : (current3DConfig.workingDistance || 150);
        const lwdValExport = (typeof dimLabelLWD !== 'undefined' && dimLabelLWD) ? dimLabelLWD : (dimAnnotationLWD || 30);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 15px "Orbitron", sans-serif';
        ctx.fillText(`WD: ${wdValExport.toFixed(1)} mm | LWD: ${lwdValExport.toFixed(1)} mm | FOV: ${(current3DConfig.fovWidth || 80).toFixed(1)} × ${(current3DConfig.fovHeight || 60).toFixed(1)} mm`, 500, exportHeight - 105);
        ctx.fillText(`Accuracy: ${(current3DConfig.pixelSize || 0.025).toFixed(4)} mm/px`, 500, exportHeight - 72);

        // ── Draw WD & LWD Dimension Annotations on Export Canvas ──────────────────────
        function projectExport(wx, wy, wz) {
            const v = new THREE.Vector3(wx, wy, wz);
            v.project(camera3D);
            return {
                x: (v.x * 0.5 + 0.5) * exportWidth,
                y: (-v.y * 0.5 + 0.5) * exportHeight,
                behind: v.z > 1
            };
        }

        const fovW = Math.max(10, current3DConfig.fovWidth || 80);
        const baseXOffset = fovW / 2 + 55;
        const exportWDX = (typeof dimWDXOffset !== 'undefined' && dimWDXOffset !== 0) ? dimWDXOffset : baseXOffset;
        const exportLWDX = (typeof dimLWDXOffset !== 'undefined' && dimLWDXOffset !== 0) ? dimLWDXOffset : (baseXOffset + 28);
        const exportWDTopY = (typeof dimAnnotWDTopY !== 'undefined' && dimAnnotWDTopY !== 0) ? dimAnnotWDTopY : wdValExport;
        const exportWDBottomY = (typeof dimAnnotWDBottomY !== 'undefined') ? dimAnnotWDBottomY : 0;
        const exportLWDTopY = (typeof dimAnnotLWDTopY !== 'undefined' && dimAnnotLWDTopY !== 0) ? dimAnnotLWDTopY : lwdValExport;
        const exportLWDBottomY = (typeof dimAnnotLWDBottomY !== 'undefined') ? dimAnnotLWDBottomY : 0;

        function drawDimAnnotExport(xOff, yTop, yBottom, colorHex, labelText) {
            const pTop = projectExport(xOff, yTop, 0);
            const pBottom = projectExport(xOff, yBottom, 0);
            const pMid = projectExport(xOff, (yTop + yBottom) / 2, 0);
            if (pTop.behind || pBottom.behind) return;

            const hexStr = '#' + colorHex.toString(16).padStart(6, '0');
            const dimStr = '#' + Math.floor(colorHex * 0.4).toString(16).padStart(6, '0');

            // Vertical shaft
            ctx.strokeStyle = hexStr;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(pTop.x, pTop.y);
            ctx.lineTo(pBottom.x, pBottom.y);
            ctx.stroke();

            // Tick marks
            const tickLen = 12;
            ctx.beginPath();
            ctx.moveTo(pTop.x - tickLen, pTop.y);
            ctx.lineTo(pTop.x + tickLen, pTop.y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(pBottom.x - tickLen, pBottom.y);
            ctx.lineTo(pBottom.x + tickLen, pBottom.y);
            ctx.stroke();

            // Horizontal guide lines to model center
            ctx.strokeStyle = dimStr;
            ctx.lineWidth = 1.5;
            const pModelTop = projectExport(0, yTop, 0);
            const pModelBottom = projectExport(0, yBottom, 0);
            if (!pModelTop.behind) {
                ctx.beginPath();
                ctx.moveTo(pModelTop.x, pModelTop.y);
                ctx.lineTo(pTop.x - 14, pTop.y);
                ctx.stroke();
            }
            if (!pModelBottom.behind) {
                ctx.beginPath();
                ctx.moveTo(pModelBottom.x, pModelBottom.y);
                ctx.lineTo(pBottom.x - 14, pBottom.y);
                ctx.stroke();
            }

            // Label badge
            const badgeText = labelText;
            ctx.font = 'bold 15px "Orbitron", monospace';
            const tw = ctx.measureText(badgeText).width;
            const bx = pMid.x + 14;
            const by = pMid.y - 15;
            const bw = tw + 22;
            const bh = 30;
            const br = 6;

            // Badge background & border
            ctx.fillStyle = 'rgba(10, 14, 24, 0.94)';
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(bx, by, bw, bh, br);
            } else {
                ctx.rect(bx, by, bw, bh);
            }
            ctx.fill();

            ctx.strokeStyle = hexStr;
            ctx.lineWidth = 2;
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(bx, by, bw, bh, br);
            } else {
                ctx.rect(bx, by, bw, bh);
            }
            ctx.stroke();

            // Badge text
            ctx.fillStyle = hexStr;
            ctx.fillText(badgeText, bx + 11, by + 20);

            // Circle indicator on top tick
            ctx.beginPath();
            ctx.arc(pTop.x, pTop.y, 8, 0, Math.PI * 2);
            ctx.fillStyle = hexStr + '55';
            ctx.fill();
            ctx.strokeStyle = hexStr;
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // WD annotation – orange (#f97316)
        drawDimAnnotExport(
            exportWDX, exportWDTopY, exportWDBottomY,
            0xf97316, `WD = ${wdValExport.toFixed(0)} mm`
        );
        // LWD annotation – cyan (#22d3ee)
        drawDimAnnotExport(
            exportLWDX, exportLWDTopY, exportLWDBottomY,
            0x22d3ee, `LWD = ${lwdValExport.toFixed(0)} mm`
        );

        // Restore original camera aspect ratio and renderer size
        camera3D.aspect = origAspect;
        camera3D.updateProjectionMatrix();
        renderer3D.setSize(origW, origH, false);
        renderer3D.render(scene3D, camera3D);

        // Re-attach TransformControls gizmo after rendering snapshot
        if (transformControls3D && attachedObj) {
            transformControls3D.attach(attachedObj);
        }

        // Trigger PNG Download
        const dataUrl = compCanvas.toDataURL('image/png');
        const link = document.createElement('a');
        const filename = `Vision_Concept_3D_Square_${(current3DConfig.cameraName || 'Setup').replace(/\s+/g, '_')}_${Date.now()}.png`;
        link.download = filename;
        link.href = dataUrl;
        link.click();

        // Show Downloaded Image Result Preview Modal with full WD & LWD labels
        showDownloadedImageModal(dataUrl, filename, {
            wd: wdValExport,
            lwd: lwdValExport,
            fovW: current3DConfig.fovWidth || 80,
            fovH: current3DConfig.fovHeight || 60,
            acc: current3DConfig.pixelSize || 0.025
        });
    }

    // ── Helper to Display Downloaded Image Result Preview Modal ───────────────────
    function showDownloadedImageModal(dataUrl, filename, specs) {
        const modal = document.getElementById('modal-downloaded-image');
        const img = document.getElementById('downloaded-image-preview');
        const wdEl = document.getElementById('downloaded-img-wd');
        const lwdEl = document.getElementById('downloaded-img-lwd');
        const fovEl = document.getElementById('downloaded-img-fov');
        const accEl = document.getElementById('downloaded-img-acc');
        const reDownloadBtn = document.getElementById('downloaded-img-re-download');
        const openTabBtn = document.getElementById('downloaded-img-open-tab');

        if (img) img.src = dataUrl;
        if (wdEl) wdEl.textContent = `${specs.wd.toFixed(0)} mm`;
        if (lwdEl) lwdEl.textContent = `${specs.lwd.toFixed(0)} mm`;
        if (fovEl) fovEl.textContent = `${specs.fovW.toFixed(1)} × ${specs.fovH.toFixed(1)} mm`;
        if (accEl) accEl.textContent = `${specs.acc.toFixed(4)} mm/px`;

        if (reDownloadBtn) {
            reDownloadBtn.href = dataUrl;
            reDownloadBtn.download = filename;
        }

        if (openTabBtn) {
            openTabBtn.onclick = () => {
                const win = window.open();
                if (win) {
                    win.document.write(`
                        <html>
                            <head><title>Downloaded Image Result - ${filename}</title></head>
                            <body style="margin:0; background:#0f172a; display:flex; justify-content:center; align-items:center; min-height:100vh;">
                                <img src="${dataUrl}" style="max-width:98vw; max-height:98vh; object-fit:contain; border-radius:8px; box-shadow: 0 0 30px rgba(0,0,0,0.8);" />
                            </body>
                        </html>
                    `);
                }
            };
        }

        if (modal) {
            modal.style.display = 'flex';
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    }

    // Modal Close Event Listeners for Downloaded Image Preview Modal
    const closeDownloadedImgBtn = document.getElementById('close-downloaded-image-btn');
    const closeDownloadedImgBtnFooter = document.getElementById('close-downloaded-image-btn-footer');
    const modalDownloadedImg = document.getElementById('modal-downloaded-image');

    if (closeDownloadedImgBtn) closeDownloadedImgBtn.addEventListener('click', () => {
        if (modalDownloadedImg) modalDownloadedImg.style.display = 'none';
    });
    if (closeDownloadedImgBtnFooter) closeDownloadedImgBtnFooter.addEventListener('click', () => {
        if (modalDownloadedImg) modalDownloadedImg.style.display = 'none';
    });
    if (modalDownloadedImg) {
        modalDownloadedImg.addEventListener('click', (e) => {
            if (e.target === modalDownloadedImg) modalDownloadedImg.style.display = 'none';
        });
    }

    // Attach Modal Controls & Button Event Listeners
    if (close3DBtn) close3DBtn.addEventListener('click', close3DConceptModal);
    if (modal3D) {
        modal3D.addEventListener('click', (e) => {
            if (e.target === modal3D) close3DConceptModal();
        });
    }

    if (export3DBtnTop) export3DBtnTop.addEventListener('click', export3DConceptImage);
    if (export3DBtnBottom) export3DBtnBottom.addEventListener('click', export3DConceptImage);

    // View Presets
    const presetBtns = document.querySelectorAll('.preset-btn[data-view]');
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const view = btn.getAttribute('data-view');
            if (typeof window._frame3DCamera === 'function') {
                window._frame3DCamera(view, current3DConfig);
            }
        });
    });

    if (reset3DCamBtn) {
        reset3DCamBtn.addEventListener('click', () => {
            resetToInitialState();
        });
    }

    // ── Full reset — restore the scene to the state it had when the modal was first opened ──────
    function resetToInitialState() {
        // 1. Restore config to the snapshot saved at open time (falls back to current if not saved)
        const cfg = initialOpen3DConfig ? JSON.parse(JSON.stringify(initialOpen3DConfig)) : JSON.parse(JSON.stringify(current3DConfig));
        if (initialOpen3DConfig) {
            // Dual-light settings fall back to defaults (single light) unless the opener supplied them
            if (cfg.lightCount === undefined) cfg.lightCount = 1;
            if (cfg.light2Type === undefined) cfg.light2Type = 'bar';
            if (cfg.light2Color === undefined) cfg.light2Color = 'white';
            if (cfg.lightGap === undefined) cfg.lightGap = 45;
        }

        // 2. Reset all dimension annotation overrides so they auto-recalculate from cfg
        dimAnnotWDTopY = 0;
        dimAnnotLWDTopY = 0;
        dimAnnotLWD2TopY = 0;
        dimAnnotWDBottomY = 0;
        dimAnnotLWDBottomY = 0;
        dimAnnotLWD2BottomY = 0;
        dimWDXOffset = 0;
        dimLWDXOffset = 0;
        dimLWD2XOffset = 0;
        window._resetDimTop = true;

        // 3. Rebuild the full 3D scene from the initial config
        windowToModalConfig(cfg);

        // 4. Clear the _resetDimTop flag after the rebuild
        window._resetDimTop = false;

        // 5. Restore camera to the initial isometric position
        if (typeof window._frame3DCamera === 'function') {
            window._frame3DCamera('isometric', cfg);
        }

        // 6. Restore dropdowns to initial values
        const initLightType = cfg.lightType || 'ring';
        const initLightColor = cfg.lightColor || 'white';
        const initWorkpiece = cfg.workpiece || 'pcb';
        const initIsTele = !!(cfg.isTelecentric || (cfg.lensName && /telecentric|tec-|tele/i.test(cfg.lensName)));

        if (select3DLightType) select3DLightType.value = initLightType;
        if (select3DLightColor) select3DLightColor.value = initLightColor;
        if (select3DWorkpiece) select3DWorkpiece.value = initWorkpiece;

        const selectLensType = document.getElementById('select-3d-lens-type');
        if (selectLensType) selectLensType.value = initIsTele ? 'telecentric' : 'fa';

        // 7. Restore checkboxes
        showWdLwdAnnotation = true;
        if (chk3DShowFov) chk3DShowFov.checked = false;
        if (chk3DShowDims) { chk3DShowDims.checked = true; }

        // 8. Restore scene brightness to default
        update3DBrightness(65);
        const slider3DBrightnessEl = document.getElementById('slider-3d-brightness');
        if (slider3DBrightnessEl) slider3DBrightnessEl.value = 65;

        // 9. Highlight the isometric preset button as active
        const presetBtnsAll = document.querySelectorAll('.preset-btn[data-view]');
        presetBtnsAll.forEach(b => b.classList.remove('active'));
        const isoBtn = document.querySelector('.preset-btn[data-view="isometric"]');
        if (isoBtn) isoBtn.classList.add('active');
    }

    // =========================================================================
    // MOBILE UI MODE TOGGLE (Auto / Mobile / PC), BOTTOM NAV, 3D MOBILE UX & STICKY RESULT BAR
    // =========================================================================
    (function initMobileAnd3DUX() {
        const VIEW_MODE_KEY = 'vision_ui_view_mode_v2';
        const viewModeBtns = document.querySelectorAll('#view-mode-toggle .view-mode-btn');
        const bottomNavItems = document.querySelectorAll('#mobile-bottom-nav .mbn-item');
        // Default is PC mode; user can switch to Mobile UI anytime from the header toggle
        let currentViewMode = 'pc';
        try {
            const saved = localStorage.getItem(VIEW_MODE_KEY);
            if (saved === 'mobile' || saved === 'pc') currentViewMode = saved;
        } catch (e) { }

        function applyViewMode(mode, persist = true) {
            const normalized = mode === 'mobile' ? 'mobile' : 'pc';
            currentViewMode = normalized;
            if (persist) {
                try { localStorage.setItem(VIEW_MODE_KEY, normalized); } catch (e) { }
            }
            const isMobile = normalized === 'mobile';
            document.body.classList.toggle('ui-mode-mobile', isMobile);
            document.body.classList.toggle('ui-mode-pc', !isMobile);

            viewModeBtns.forEach(btn => {
                const active = btn.dataset.viewMode === normalized;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });

            requestAnimationFrame(() => {
                if (typeof updateStickyTabsTop === 'function') updateStickyTabsTop();
                if (typeof on3DWindowResize === 'function') on3DWindowResize();
                updateMobileStickyResultBar();
            });
        }

        viewModeBtns.forEach(btn => {
            btn.addEventListener('click', () => applyViewMode(btn.dataset.viewMode || 'pc', true));
        });

        // Bottom Navigation Bar: routes through hardened switchTab()
        function syncBottomNavActive() {
            const activePanel = document.querySelector('.tab-panel.active');
            const activeId = activePanel ? activePanel.id.replace(/^tab-/, '') : 'cameras';
            bottomNavItems.forEach(item => {
                item.classList.toggle('active', item.dataset.tab === activeId);
            });
            updateMobileStickyResultBar();
        }

        bottomNavItems.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.dataset.tab;
                if (targetTab && typeof switchTab === 'function') {
                    switchTab(targetTab);
                    syncBottomNavActive();
                }
            });
        });

        // Keep bottom nav synced whenever sidebar nav items or programmatic switchTab change the active panel
        const tabArea = document.querySelector('.tab-content-area');
        if (tabArea && typeof MutationObserver !== 'undefined') {
            const tabObs = new MutationObserver(syncBottomNavActive);
            document.querySelectorAll('.tab-panel').forEach(p => {
                tabObs.observe(p, { attributes: true, attributeFilter: ['class'] });
            });
        }

        // ── 3D Concept Modal Window Maximize / Restore + 1-Finger Zoom +/-, Touch Lock, Labels, Accordions ──
        const m3dOverlay = document.getElementById('modal-3d-concept');
        const btnHeaderMaximize = document.getElementById('btn-3d-header-maximize');
        const btnZoomIn = document.getElementById('btn-3d-zoom-in');
        const btnZoomOut = document.getElementById('btn-3d-zoom-out');
        const btnTouchLock = document.getElementById('btn-3d-touch-lock');
        const lblTouchLock = document.getElementById('lbl-3d-touch-lock');
        const btnLabelsToggle = document.getElementById('btn-3d-labels-toggle');

        function set3DMaximized(enabled) {
            if (!m3dOverlay) return;
            m3dOverlay.classList.toggle('is-3d-maximized', enabled);
            if (btnHeaderMaximize) {
                btnHeaderMaximize.classList.toggle('active', enabled);
                const tip = enabled ? 'Thu nhỏ về kích thước hiện tại' : 'Phóng to toàn màn hình';
                btnHeaderMaximize.title = tip;
                btnHeaderMaximize.setAttribute('aria-label', tip);
                btnHeaderMaximize.innerHTML = `<i data-lucide="${enabled ? 'minimize-2' : 'maximize-2'}"></i>`;
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }
            requestAnimationFrame(() => {
                on3DWindowResize();
                const activePreset = document.querySelector('.preset-btn[data-view].active')?.getAttribute('data-view') || 'isometric';
                if (typeof window._frame3DCamera === 'function') {
                    window._frame3DCamera(activePreset, current3DConfig);
                }
            });
        }

        if (btnHeaderMaximize) {
            btnHeaderMaximize.addEventListener('click', () => {
                set3DMaximized(!m3dOverlay?.classList.contains('is-3d-maximized'));
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && m3dOverlay?.classList.contains('is-3d-maximized')) {
                set3DMaximized(false);
            }
        });

        // 1-Finger Zoom +/- (smooth dolly along camera->target vector)
        function zoom3DCamera(factor) {
            if (!camera3D || !controls3D) return;
            const offset = new THREE.Vector3().subVectors(camera3D.position, controls3D.target);
            const curDist = offset.length();
            const minD = controls3D.minDistance || 30;
            const maxD = controls3D.maxDistance || 1500;
            const nextDist = Math.max(minD, Math.min(maxD, curDist * factor));
            offset.setLength(nextDist);
            camera3D.position.copy(controls3D.target).add(offset);
            controls3D.update();
        }
        if (btnZoomIn) btnZoomIn.addEventListener('click', () => zoom3DCamera(0.82));
        if (btnZoomOut) btnZoomOut.addEventListener('click', () => zoom3DCamera(1.22));

        // Touch Orbit Lock / Unlock (prevents scroll trap on mobile when locked)
        let is3DTouchOrbitUnlocked = true;
        function apply3DTouchLockState(unlocked) {
            is3DTouchOrbitUnlocked = unlocked;
            const canvasEl = document.getElementById('canvas-3d');
            if (canvasEl) canvasEl.style.touchAction = unlocked ? 'none' : 'pan-y';
            if (controls3D) controls3D.enabled = unlocked;
            if (btnTouchLock) {
                btnTouchLock.classList.toggle('active', unlocked);
                btnTouchLock.setAttribute('aria-pressed', unlocked ? 'true' : 'false');
            }
            if (lblTouchLock) lblTouchLock.textContent = unlocked ? 'Xoay 3D' : 'Cuộn trang';
        }
        if (btnTouchLock) {
            btnTouchLock.addEventListener('click', () => apply3DTouchLockState(!is3DTouchOrbitUnlocked));
            apply3DTouchLockState(true);
        }

        // Dimension Label Toggle button synced with #chk-3d-show-dims
        function sync3DLabelsBtn(visible) {
            if (btnLabelsToggle) {
                btnLabelsToggle.classList.toggle('active', visible);
                btnLabelsToggle.setAttribute('aria-pressed', visible ? 'true' : 'false');
            }
            const dimOverlay = document.getElementById('dim-label-overlay');
            if (dimOverlay) dimOverlay.style.display = visible ? 'block' : 'none';
        }
        if (btnLabelsToggle) {
            btnLabelsToggle.addEventListener('click', () => {
                const next = !(chk3DShowDims ? chk3DShowDims.checked : showWdLwdAnnotation);
                if (chk3DShowDims) {
                    chk3DShowDims.checked = next;
                    chk3DShowDims.dispatchEvent(new Event('change'));
                } else {
                    showWdLwdAnnotation = next;
                }
                sync3DLabelsBtn(next);
            });
        }
        if (chk3DShowDims) {
            chk3DShowDims.addEventListener('change', () => sync3DLabelsBtn(chk3DShowDims.checked));
        }

        // Collapsible Accordion sections inside .sidebar-3d-panel on Mobile UI
        document.querySelectorAll('.sidebar-3d-panel .card-3d-section').forEach((sec, idx) => {
            const h3 = sec.querySelector('h3');
            if (!h3) return;
            h3.classList.add('accordion-3d-toggle');
            if (idx >= 1) sec.classList.add('mobile-collapsed');
            h3.addEventListener('click', () => {
                if (!document.body.classList.contains('ui-mode-mobile')) return;
                sec.classList.toggle('mobile-collapsed');
            });
        });

        // Add inputmode="decimal" to all numeric technical inputs for comfortable mobile keypad
        document.querySelectorAll('#tab-analytics input[type="number"], #tab-ext-calc input[type="number"], #modal-3d-concept input[type="number"]')
            .forEach(inp => {
                if (!inp.getAttribute('inputmode')) inp.setAttribute('inputmode', 'decimal');
            });

        // ── Sticky Result Summary Bar on Mobile for Analytics & EXT tabs ──
        const stickyBar = document.getElementById('mobile-sticky-result-bar');
        const msrLbl1 = document.getElementById('msr-lbl-1');
        const msrVal1 = document.getElementById('msr-val-1');
        const msrLbl2 = document.getElementById('msr-lbl-2');
        const msrVal2 = document.getElementById('msr-val-2');
        const msrLbl3 = document.getElementById('msr-lbl-3');
        const msrVal3 = document.getElementById('msr-val-3');

        function updateMobileStickyResultBar() {
            if (!stickyBar) return;
            const isMobile = document.body.classList.contains('ui-mode-mobile');
            const activePanel = document.querySelector('.tab-panel.active');
            const tabId = activePanel ? activePanel.id : '';
            if (!isMobile || (tabId !== 'tab-analytics' && tabId !== 'tab-ext-calc')) {
                stickyBar.style.display = 'none';
                return;
            }
            stickyBar.style.display = 'flex';
            if (tabId === 'tab-analytics') {
                const isTele = document.getElementById('calc-tele-content')?.style.display !== 'none';
                if (isTele) {
                    const fovW = document.getElementById('tele-calc-fov-width')?.value || '';
                    const fovH = document.getElementById('tele-calc-fov-height')?.value || '';
                    const mag = document.getElementById('tele-calc-mag')?.value || '';
                    const px = document.getElementById('tele-calc-pixel-size')?.value || '';
                    if (msrLbl1) msrLbl1.textContent = 'FOV (mm)';
                    if (msrVal1) msrVal1.textContent = fovW ? (fovH ? `${fovW}×${fovH}` : `${fovW} mm`) : '—';
                    if (msrLbl2) msrLbl2.textContent = 'Mag (β)';
                    if (msrVal2) msrVal2.textContent = mag ? `${mag}x` : '—';
                    if (msrLbl3) msrLbl3.textContent = 'µm/px';
                    if (msrVal3) msrVal3.textContent = px ? `${px} µm` : '—';
                } else {
                    const fovW = document.getElementById('calc-fov-width')?.value || '';
                    const fovH = document.getElementById('calc-fov-height')?.value || '';
                    const wd = document.getElementById('calc-working-distance')?.value || '';
                    const px = document.getElementById('calc-pixel-size')?.value || '';
                    if (msrLbl1) msrLbl1.textContent = 'FOV (mm)';
                    if (msrVal1) msrVal1.textContent = fovW ? (fovH ? `${fovW}×${fovH}` : `${fovW} mm`) : '—';
                    if (msrLbl2) msrLbl2.textContent = 'WD';
                    if (msrVal2) msrVal2.textContent = wd ? `${wd} mm` : '—';
                    if (msrLbl3) msrLbl3.textContent = 'µm/px';
                    if (msrVal3) msrVal3.textContent = px ? `${px} µm` : '—';
                }
            } else if (tabId === 'tab-ext-calc') {
                const extLen = document.getElementById('ext-result-length')?.textContent?.trim() || '—';
                const newWd = document.getElementById('ext-target-wd')?.value || '';
                const newFov = document.getElementById('ext-result-fov')?.textContent?.trim() || '—';
                if (msrLbl1) msrLbl1.textContent = 'EXT Tube';
                if (msrVal1) msrVal1.textContent = extLen;
                if (msrLbl2) msrLbl2.textContent = 'Target WD';
                if (msrVal2) msrVal2.textContent = newWd ? `${newWd} mm` : '—';
                if (msrLbl3) msrLbl3.textContent = 'FOV';
                if (msrVal3) msrVal3.textContent = newFov;
            }
        }

        ['#tab-analytics', '#tab-ext-calc'].forEach(sel => {
            const el = document.querySelector(sel);
            if (!el) return;
            el.addEventListener('input', updateMobileStickyResultBar);
            el.addEventListener('change', updateMobileStickyResultBar);
            el.addEventListener('click', () => setTimeout(updateMobileStickyResultBar, 80));
        });

        applyViewMode(currentViewMode, false);
        syncBottomNavActive();
    })();

    // ===== DUAL LIGHT (UPPER / LOWER) UI =====
    const select3DLightCount = document.getElementById('select-3d-light-count');
    const select3DLight2Type = document.getElementById('select-3d-light2-type');
    const select3DLight2Color = document.getElementById('select-3d-light2-color');
    const slider3DLightGap = document.getElementById('slider-3d-light-gap');
    const btn3DSwapLights = document.getElementById('btn-3d-swap-lights');

    function syncDualLightUI() {
        const dual = current3DConfig.lightCount === 2;
        const panel = document.getElementById('dual-light-options');
        if (panel) panel.style.display = dual ? 'block' : 'none';
        if (select3DLightCount) select3DLightCount.value = dual ? '2' : '1';
        if (select3DLight2Type) select3DLight2Type.value = current3DConfig.light2Type || 'bar';
        if (select3DLight2Color) select3DLight2Color.value = current3DConfig.light2Color || 'white';
        if (slider3DLightGap) slider3DLightGap.value = current3DConfig.lightGap || 45;
        const lblGap = document.getElementById('lbl-3d-light-gap');
        if (lblGap) lblGap.textContent = (current3DConfig.lightGap || 45) + ' mm';
        const lbl1 = document.getElementById('lbl-light1-type');
        if (lbl1) lbl1.textContent = dual ? 'Light 1 Type (Upper)' : 'Light Source Type';
        const opt2 = document.querySelector('#select-3d-target-obj option[value="light2"]');
        if (opt2) { opt2.hidden = !dual; opt2.disabled = !dual; }
        const opt1 = document.querySelector('#select-3d-target-obj option[value="light"]');
        if (opt1) opt1.textContent = dual ? 'Light 1 – Upper' : 'Lighting Assembly';
        const hudInfo = document.getElementById('modal-3d-subtitle');
        if (hudInfo) hudInfo.textContent = dual
            ? 'Interactive 3D Rig: Camera + Lens + Extension Ring + 2 Lights (Upper / Lower) + FOV Cone'
            : 'Interactive 3D Rig: Camera + Lens + Extension Ring + Light + FOV Cone';
    }

    if (select3DLightCount) {
        select3DLightCount.addEventListener('change', () => {
            current3DConfig.lightCount = parseInt(select3DLightCount.value, 10) === 2 ? 2 : 1;
            build3DVisionSystem(current3DConfig);
        });
    }
    if (select3DLight2Type) {
        select3DLight2Type.addEventListener('change', () => {
            current3DConfig.light2Type = select3DLight2Type.value;
            build3DVisionSystem(current3DConfig);
        });
    }
    if (select3DLight2Color) {
        select3DLight2Color.addEventListener('change', () => {
            current3DConfig.light2Color = select3DLight2Color.value;
            build3DVisionSystem(current3DConfig);
        });
    }
    if (slider3DLightGap) {
        slider3DLightGap.addEventListener('input', () => {
            current3DConfig.lightGap = parseInt(slider3DLightGap.value, 10) || 45;
            const lblGap = document.getElementById('lbl-3d-light-gap');
            if (lblGap) lblGap.textContent = current3DConfig.lightGap + ' mm';
            // Live update: move only the lower light, keep the upper one where it is
            if (activeLightGroup2_3D && activeLightGroup3D) {
                const curWorkY = activeWorkGroup3D ? activeWorkGroup3D.position.y : 0;
                const newY = Math.max(12, activeLightGroup3D.position.y - curWorkY - current3DConfig.lightGap);
                baseLight2PosY = newY;
                activeLightGroup2_3D.position.y = newY + curWorkY;
                if (activeTransformTarget === activeLightGroup2_3D) syncLightSlidersFrom3D();
                if (showWdLwdAnnotation) drawDimensionAnnotations(current3DConfig);
            }
        });
    }
    if (btn3DSwapLights) {
        btn3DSwapLights.addEventListener('click', () => {
            // Swap upper <-> lower light (type + color)
            const t = current3DConfig.lightType, c = current3DConfig.lightColor;
            current3DConfig.lightType = current3DConfig.light2Type || 'bar';
            current3DConfig.lightColor = current3DConfig.light2Color || 'white';
            current3DConfig.light2Type = t;
            current3DConfig.light2Color = c;
            if (select3DLightType) select3DLightType.value = current3DConfig.lightType;
            if (select3DLightColor) select3DLightColor.value = current3DConfig.lightColor;
            build3DVisionSystem(current3DConfig);
        });
    }

    // Customization Selectors
    if (select3DLightType) {
        select3DLightType.addEventListener('change', () => {
            current3DConfig.lightType = select3DLightType.value;
            build3DVisionSystem(current3DConfig);
        });
    }

    if (select3DLightColor) {
        select3DLightColor.addEventListener('change', () => {
            current3DConfig.lightColor = select3DLightColor.value;
            build3DVisionSystem(current3DConfig);
        });
    }

    if (select3DWorkpiece) {
        select3DWorkpiece.addEventListener('change', () => {
            current3DConfig.workpiece = select3DWorkpiece.value;
            build3DVisionSystem(current3DConfig);
        });
    }

    const select3DLensType = document.getElementById('select-3d-lens-type');
    if (select3DLensType) {
        select3DLensType.addEventListener('change', () => {
            const val = select3DLensType.value;
            current3DConfig.isTelecentric = (val === 'telecentric');
            if (val === 'telecentric') {
                current3DConfig.lensName = current3DConfig.lensName && /telecentric|tec-/i.test(current3DConfig.lensName)
                    ? current3DConfig.lensName
                    : 'Industrial Telecentric Coaxial Lens (TEC-V Series)';
            } else {
                current3DConfig.lensName = current3DConfig.lensName && !/telecentric|tec-/i.test(current3DConfig.lensName)
                    ? current3DConfig.lensName
                    : 'Standard FA Lens (Fixed Focal)';
            }
            const elLens = document.getElementById('spec-3d-lens');
            if (elLens) elLens.textContent = current3DConfig.lensName;
            build3DVisionSystem(current3DConfig);
        });
    }

    // WD & LWD Dimension Annotation Controls
    const chkShowWdLwd = document.getElementById('chk-3d-show-wd-lwd');
    if (chkShowWdLwd) {
        chkShowWdLwd.addEventListener('change', () => {
            showWdLwdAnnotation = chkShowWdLwd.checked;
            const body = document.getElementById('dim-annotation-body');
            if (body) body.style.display = showWdLwdAnnotation ? 'block' : 'none';
            drawDimensionAnnotations(current3DConfig);
        });
    }

    function syncDimensionAnnotationsFrom3DObjects() {
        if (typeof window._syncDimensionAnnotationsFrom3DObjects === 'function') {
            window._syncDimensionAnnotationsFrom3DObjects();
        }
    }

    // commit = false (while typing): only repaint the label text.
    // commit = true  (Apply / blur / Enter): the WD is a real optical parameter, so
    // rebuild the rig at the new distance and rescale the FOV with it.
    const applyManualDimLabels = (commit) => {
        const inpWd = document.getElementById('inp-dim-wd');
        const inpLwd = document.getElementById('inp-dim-lwd');
        const inpLwd2 = document.getElementById('inp-dim-lwd2');
        let newWd = null;
        if (inpWd && inpWd.value.trim() !== '') {
            const parsedWd = parseFloat(inpWd.value);
            if (!isNaN(parsedWd) && parsedWd >= 0) {
                dimLabelWD = parsedWd;
                newWd = parsedWd;
                const hudWd = document.getElementById('hud-wd-val');
                if (hudWd) hudWd.textContent = parsedWd.toFixed(0) + ' mm';
            }
        }
        if (inpLwd && inpLwd.value.trim() !== '') {
            const parsedLwd = parseFloat(inpLwd.value);
            if (!isNaN(parsedLwd)) {
                dimLabelLWD = parsedLwd;
            }
        }
        if (inpLwd2 && inpLwd2.value.trim() !== '') {
            const parsedLwd2 = parseFloat(inpLwd2.value);
            if (!isNaN(parsedLwd2)) {
                dimLabelLWD2 = parsedLwd2;
            }
        }
        updateDimLabelPositions();

        if (!commit || newWd === null || newWd < 10) return;
        const oldWd = current3DConfig.workingDistance || 150;
        if (Math.abs(newWd - oldWd) < 0.5) return;

        current3DConfig.workingDistance = newWd;
        if (!current3DConfig.isTelecentric) {
            // FOV = sensor × WD / f, so the field scales with the working distance;
            // accuracy (mm/px) scales with it too.
            const k = newWd / Math.max(1, oldWd);
            current3DConfig.fovWidth = (current3DConfig.fovWidth || 80) * k;
            current3DConfig.fovHeight = (current3DConfig.fovHeight || 60) * k;
            current3DConfig.pixelSize = (current3DConfig.pixelSize || 0.025) * k;
        }
        // A telecentric lens keeps its FOV whatever the WD, so only the rig moves.

        const elWd = document.getElementById('spec-3d-wd');
        const elFov = document.getElementById('spec-3d-fov');
        const elAcc = document.getElementById('spec-3d-acc');
        if (elWd) elWd.textContent = newWd.toFixed(1) + ' mm';
        if (elFov) elFov.textContent = `${(current3DConfig.fovWidth || 80).toFixed(1)} × ${(current3DConfig.fovHeight || 60).toFixed(1)} mm`;
        if (elAcc) elAcc.textContent = (current3DConfig.pixelSize || 0.025).toFixed(4) + ' mm/px';

        build3DVisionSystem(current3DConfig);
    };

    const btnApplyDim = document.getElementById('btn-apply-dim-annotation');
    if (btnApplyDim) {
        btnApplyDim.addEventListener('click', () => applyManualDimLabels(true));
    }
    ['inp-dim-wd', 'inp-dim-lwd', 'inp-dim-lwd2'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('mousedown', (e) => e.stopPropagation());
            el.addEventListener('pointerdown', (e) => e.stopPropagation());
            el.addEventListener('keydown', (e) => {
                e.stopPropagation();
                if (e.key === 'Enter') {
                    e.preventDefault();
                    applyManualDimLabels(true);
                }
            });
            // Note: the listener must not forward the Event as `commit` — a truthy
            // Event would rebuild the whole rig on every keystroke.
            el.addEventListener('input', () => applyManualDimLabels(false));
            el.addEventListener('change', () => applyManualDimLabels(true));
            el.addEventListener('blur', () => applyManualDimLabels(true));
        }
    });

    const select3DBgTheme = document.getElementById('select-3d-bg-theme');
    if (select3DBgTheme) {
        select3DBgTheme.addEventListener('change', () => {
            const theme = select3DBgTheme.value;
            if (theme === 'clean-white') {
                update3DBrightness(100);
            } else if (theme === 'dark-cyber') {
                update3DBrightness(25);
            } else {
                update3DBrightness(65);
            }
            const slider = document.getElementById('slider-3d-brightness');
            if (slider) slider.value = (theme === 'clean-white' ? 100 : (theme === 'dark-cyber' ? 25 : 65));
        });
    }

    const slider3DBrightness = document.getElementById('slider-3d-brightness');
    if (slider3DBrightness) {
        slider3DBrightness.addEventListener('input', (e) => {
            update3DBrightness(e.target.value);
        });
    }

    function update3DBrightness(percent) {
        const val = parseFloat(percent) / 100;
        let r, g, b;
        if (val < 0.5) {
            const t = val * 2;
            r = Math.round(26 + (80 - 26) * t);
            g = Math.round(34 + (96 - 34) * t);
            b = Math.round(48 + (116 - 48) * t);
        } else {
            const t = (val - 0.5) * 2;
            r = Math.round(80 + (255 - 80) * t);
            g = Math.round(96 + (255 - 96) * t);
            b = Math.round(116 + (255 - 116) * t);
        }

        const hexColor = (r << 16) | (g << 8) | b;
        if (scene3D) scene3D.background = new THREE.Color(hexColor);
        if (renderer3D) renderer3D.setClearColor(hexColor, 1);

        if (scene3D) {
            scene3D.traverse((child) => {
                if (child.isAmbientLight) {
                    child.intensity = 0.8 + val * 0.8;
                }
            });
        }

        const lbl = document.getElementById('lbl-3d-brightness-val');
        if (lbl) lbl.textContent = Math.round(percent) + '%';
    }

    if (chk3DShowFov) {
        chk3DShowFov.addEventListener('change', () => {
            current3DConfig.showFov = chk3DShowFov.checked;
            // Use lightweight cone rebuild instead of full scene rebuild
            const curY = activeWorkGroup3D ? activeWorkGroup3D.position.y : 0;
            if (chk3DShowFov.checked) {
                rebuildFovCone(current3DConfig, curY);
            } else {
                if (activeFovGroup3D && components3DGroup) {
                    components3DGroup.remove(activeFovGroup3D);
                    activeFovGroup3D = null;
                }
            }
        });
    }

    if (chk3DShowDims) {
        chk3DShowDims.addEventListener('change', () => {
            current3DConfig.showDims = chk3DShowDims.checked;
            build3DVisionSystem(current3DConfig);
        });
    }

    // FA Lens Calculator Button trigger
    const showFa3DBtn = document.getElementById('show-fa-3d-btn');
    if (showFa3DBtn) {
        showFa3DBtn.addEventListener('click', () => {
            const camType = document.getElementById('calc-camera-type')?.value || 'Industrial Camera';
            const sensorSize = document.getElementById('calc-sensor-size')?.value || '2/3"';
            const lensType = document.getElementById('calc-lens-type')?.value || 'FA Lens';
            const flStr = document.getElementById('calc-focal-length')?.value || '12mm';
            const fovW = parseFloat(document.getElementById('calc-fov-width')?.value) || 80;
            const fovH = parseFloat(document.getElementById('calc-fov-height')?.value) || (fovW * 0.75);
            const wd = parseFloat(document.getElementById('calc-working-distance')?.value) || 150;
            const pxSize = parseFloat(document.getElementById('calc-pixel-size')?.value) || 0.025;
            const extLen = document.getElementById('use-adapter-ring')?.checked ? (parseFloat(document.getElementById('calc-ring-length')?.value) || 5) : 0;

            open3DConceptModal({
                cameraName: camType,
                sensorSize: sensorSize,
                lensName: lensType,
                focalLength: flStr,
                extensionLength: extLen,
                workingDistance: wd,
                fovWidth: fovW,
                fovHeight: fovH,
                pixelSize: pxSize
            });
        });
    }

    // Telecentric Lens Calculator Button trigger
    const showTele3DBtn = document.getElementById('show-tele-3d-btn');
    if (showTele3DBtn) {
        showTele3DBtn.addEventListener('click', () => {
            const camType = document.getElementById('tele-calc-camera-type')?.value || 'Telecentric Camera';
            const sensorSize = document.getElementById('tele-calc-sensor-size')?.value || '2/3"';
            const lensType = document.getElementById('tele-calc-lens-type')?.value || 'Telecentric Lens';
            const mag = document.getElementById('tele-calc-magnification')?.value || '1.0x';
            const fovW = parseFloat(document.getElementById('tele-calc-fov-width')?.value) || 60;
            const fovH = parseFloat(document.getElementById('tele-calc-fov-height')?.value) || (fovW * 0.75);
            const wdStr = document.getElementById('tele-calc-wd-range')?.value || '110mm';
            const wd = parseFloat(wdStr.replace(/[^\d.]/g, '')) || 110;
            const pxSize = parseFloat(document.getElementById('tele-calc-pixel-size')?.value) || 0.015;

            open3DConceptModal({
                cameraName: camType,
                sensorSize: sensorSize,
                lensName: lensType,
                focalLength: 'β=' + mag,
                extensionLength: 0,
                workingDistance: wd,
                fovWidth: fovW,
                fovHeight: fovH,
                pixelSize: pxSize,
                isTelecentric: true
            });
        });
    }

    // EXT Calculate Button trigger
    const showExt3DBtn = document.getElementById('show-ext-3d-btn');
    if (showExt3DBtn) {
        showExt3DBtn.addEventListener('click', () => {
            const brand = document.getElementById('ext-brand-select')?.value || 'Computar';
            const lensModel = document.getElementById('ext-lens-select')?.value || 'FA Lens';
            const wdStr = document.getElementById('ext-wd-select')?.value || '100';
            const wd = parseFloat(wdStr) || 100;
            const extResultStr = document.getElementById('ext-result-display')?.textContent || '5';
            const extLen = parseFloat(extResultStr) || 5;

            open3DConceptModal({
                cameraName: brand.toUpperCase() + ' System Camera',
                sensorSize: '2/3" Standard',
                lensName: lensModel,
                focalLength: '12mm',
                extensionLength: extLen,
                workingDistance: wd,
                fovWidth: 80,
                fovHeight: 60,
                pixelSize: 0.025
            });
        });
    }

    // ===== COMMAND PALETTE (CTRL+K / CMD+K) =====
    const cmdkOverlay = document.getElementById('cmdk-overlay');
    const cmdkInput = document.getElementById('cmdk-input');
    const cmdkList = document.getElementById('cmdk-list');
    const cmdkTriggerBtn = document.getElementById('cmdk-trigger-btn');
    let cmdkActiveIdx = 0;
    let cmdkFlatItems = [];

    function openCmdk() {
        if (!cmdkOverlay) return;
        cmdkOverlay.classList.add('open');
        if (cmdkInput) {
            cmdkInput.value = '';
            cmdkInput.focus();
        }
        renderCmdkResults('');
    }

    function closeCmdk() {
        if (cmdkOverlay) cmdkOverlay.classList.remove('open');
    }

    function renderCmdkResults(rawQuery) {
        if (!cmdkList) return;
        const q = (rawQuery || '').trim().toLowerCase();
        cmdkList.innerHTML = '';
        cmdkFlatItems = [];
        cmdkActiveIdx = 0;

        const pages = [
            { label: tr('navCameras'), meta: tr('cmdMetaCatalog'), icon: 'camera', action: () => switchTab('cameras') },
            { label: tr('navLenses'), meta: tr('cmdMetaCatalog'), icon: 'aperture', action: () => switchTab('lenses') },
            { label: tr('navCalc'), meta: tr('cmdMetaOptics'), icon: 'calculator', action: () => switchTab('analytics') },
            { label: tr('navExtCalc'), meta: tr('cmdMetaExt'), icon: 'layers', action: () => switchTab('ext-calc') },
            { label: tr('navVisionLab'), meta: tr('cmdMetaLab'), icon: 'wrench', action: () => switchTab('vision-lab') }
        ];
        if (canAccessModule(currentUser, 'users')) {
            pages.push({ label: tr('cmdUsersPage'), meta: 'Admin', icon: 'users', action: () => switchTab('users') });
        }

        const matchedPages = pages.filter(p => !q || p.label.toLowerCase().includes(q) || p.meta.toLowerCase().includes(q));
        const matchedCams = cameraData
            .filter(c => !q || c.model.toLowerCase().includes(q) || (c.sensorSize || '').toLowerCase().includes(q))
            .slice(0, q ? 8 : 4);
        const matchedLenses = [...lensData, ...teleLensData]
            .filter(l => !q || l.model.toLowerCase().includes(q) || (l.focalLength || '').toLowerCase().includes(q))
            .slice(0, q ? 6 : 3);

        const appendGroup = (title, items) => {
            if (items.length === 0) return;
            const grp = document.createElement('div');
            grp.className = 'cmdk-group-label';
            grp.textContent = title;
            cmdkList.appendChild(grp);
            items.forEach(item => {
                const idx = cmdkFlatItems.length;
                cmdkFlatItems.push(item);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `cmdk-item ${idx === 0 ? 'active' : ''}`;
                btn.dataset.idx = idx;
                btn.innerHTML = `
                    <span class="cmdk-item-left">
                        <i data-lucide="${item.icon}"></i>
                        <span class="${item.mono ? 'font-mono' : ''}">${item.label}</span>
                    </span>
                    <span class="cmdk-item-meta">${item.meta}</span>
                `;
                btn.addEventListener('mouseenter', () => setCmdkActive(idx));
                btn.addEventListener('click', () => {
                    closeCmdk();
                    item.action();
                });
                cmdkList.appendChild(btn);
            });
        };

        appendGroup(tr('cmdGroupNav'), matchedPages);
        appendGroup(tr('cmdGroupCams'), matchedCams.map(cam => ({
            label: cam.model,
            meta: `${cam.sensorSize || ''} · ${cam.resolution || ''}`,
            icon: 'camera',
            mono: true,
            action: () => {
                if (canAccessModule(currentUser, 'analytics')) {
                    useCameraInCalculator(cam);
                    showToast(trf('cmdLoadedFmt', cam.model), 'success');
                } else {
                    switchTab('cameras');
                    if (searchInput) {
                        searchInput.value = cam.model;
                        searchInput.dispatchEvent(new Event('input'));
                    }
                }
            }
        })));
        appendGroup(tr('cmdGroupLenses'), matchedLenses.map(lens => ({
            label: lens.model,
            meta: lens.focalLength || lens.workingDistance || '',
            icon: 'aperture',
            mono: true,
            action: () => {
                switchTab('lenses');
                if (searchInput) {
                    searchInput.value = lens.model;
                    searchInput.dispatchEvent(new Event('input'));
                }
            }
        })));

        if (cmdkFlatItems.length === 0) {
            cmdkList.innerHTML = '<div style="padding:1.25rem;text-align:center;color:var(--text-secondary);font-size:0.84rem;">' + tr('cmdNoResults') + '.</div>';
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function setCmdkActive(idx) {
        if (cmdkFlatItems.length === 0) return;
        cmdkActiveIdx = (idx + cmdkFlatItems.length) % cmdkFlatItems.length;
        cmdkList.querySelectorAll('.cmdk-item').forEach(el => {
            const active = Number(el.dataset.idx) === cmdkActiveIdx;
            el.classList.toggle('active', active);
            if (active) el.scrollIntoView({ block: 'nearest' });
        });
    }

    if (cmdkTriggerBtn) cmdkTriggerBtn.addEventListener('click', openCmdk);
    if (cmdkOverlay) {
        cmdkOverlay.addEventListener('click', (e) => {
            if (e.target === cmdkOverlay) closeCmdk();
        });
    }
    if (cmdkInput) {
        cmdkInput.addEventListener('input', () => renderCmdkResults(cmdkInput.value));
        cmdkInput.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setCmdkActive(cmdkActiveIdx + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdkActive(cmdkActiveIdx - 1); }
            else if (e.key === 'Enter') {
                e.preventDefault();
                const chosen = cmdkFlatItems[cmdkActiveIdx];
                if (chosen) { closeCmdk(); chosen.action(); }
            } else if (e.key === 'Escape') {
                closeCmdk();
            }
        });
    }
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (cmdkOverlay && cmdkOverlay.classList.contains('open')) closeCmdk();
            else openCmdk();
        } else if (e.key === 'Escape' && cmdkOverlay && cmdkOverlay.classList.contains('open')) {
            closeCmdk();
        }
    });

    // =========================================================================
    // SPA NAVIGATION & HISTORY API MANAGER (Back Button / Swipe-Back Support)
    // Zero-race design: NEVER calls history.back() from MutationObserver so
    // button clicks inside modals, sidebars, and Cmd+K never race with popstate.
    // =========================================================================
    (function initSpaHistoryNavigation() {
        if (typeof window === 'undefined' || !window.history || typeof window.history.pushState !== 'function') return;

        const VALID_TABS = new Set(['cameras', 'lenses', 'analytics', 'ext-calc', 'vision-lab', 'users']);
        const HOME_TAB = 'cameras';
        let openOverlayStack = [];
        let lastHomeBackTs = 0;

        function getActiveTabId() {
            const p = document.querySelector('.tab-panel.active');
            return p ? p.id.replace(/^tab-/, '') : HOME_TAB;
        }

        function isElVisible(el) {
            if (!el) return false;
            const d = el.style.display;
            if (d === 'flex' || d === 'block' || d === 'grid') return true;
            if (d === 'none') return false;
            return el.classList.contains('active') || el.classList.contains('open') || el.classList.contains('mobile-active');
        }

        // Unified registry of every modal, popup, and mobile drawer in the app
        const OVERLAYS = [
            {
                id: 'modal-3d-concept',
                getEl: () => document.getElementById('modal-3d-concept'),
                isOpen: (el) => !!el && (el.style.display === 'flex' || el.classList.contains('active')),
                close: () => {
                    const el = document.getElementById('modal-3d-concept');
                    if (el && el.classList.contains('is-3d-maximized')) {
                        el.classList.remove('is-3d-maximized');
                    }
                    if (typeof close3DConceptModal === 'function') close3DConceptModal();
                    else if (el) { el.style.display = 'none'; el.classList.remove('active'); }
                }
            },
            {
                id: 'modal-product-crud',
                getEl: () => document.getElementById('modal-product-crud'),
                isOpen: (el) => isElVisible(el),
                close: () => {
                    const el = document.getElementById('modal-product-crud');
                    if (el) { el.style.display = 'none'; el.classList.remove('active'); }
                }
            },
            {
                id: 'login-modal',
                getEl: () => document.getElementById('login-modal'),
                isOpen: (el) => isElVisible(el),
                close: () => {
                    const el = document.getElementById('login-modal');
                    if (el) el.style.display = 'none';
                }
            },
            {
                id: 'change-password-modal',
                getEl: () => document.getElementById('change-password-modal'),
                isOpen: (el) => isElVisible(el),
                close: () => {
                    if (typeof closeChangePassModal === 'function') closeChangePassModal();
                    else {
                        const el = document.getElementById('change-password-modal');
                        if (el) el.style.display = 'none';
                    }
                }
            },
            {
                id: 'edit-user-modal',
                getEl: () => document.getElementById('edit-user-modal'),
                isOpen: (el) => isElVisible(el),
                close: () => {
                    if (typeof closeEditUserModal === 'function') closeEditUserModal();
                    else {
                        const el = document.getElementById('edit-user-modal');
                        if (el) el.style.display = 'none';
                    }
                }
            },
            {
                id: 'locked-module-modal',
                getEl: () => document.getElementById('locked-module-modal'),
                isOpen: (el) => isElVisible(el),
                close: () => {
                    if (typeof closeLockedModuleModal === 'function') closeLockedModuleModal();
                    else {
                        const el = document.getElementById('locked-module-modal');
                        if (el) el.style.display = 'none';
                    }
                }
            },
            {
                id: 'cmdk-overlay',
                getEl: () => document.getElementById('cmdk-overlay'),
                isOpen: (el) => !!el && el.classList.contains('open'),
                close: () => {
                    if (typeof closeCmdk === 'function') closeCmdk();
                    else {
                        const el = document.getElementById('cmdk-overlay');
                        if (el) el.classList.remove('open');
                    }
                }
            },
            {
                id: 'lens-image-preview',
                getEl: () => document.querySelector('.lens-image-preview-modal'),
                isOpen: (el) => !!el && el.classList.contains('active'),
                close: () => {
                    if (typeof closeLensImagePreview === 'function') closeLensImagePreview();
                }
            },
            {
                id: 'mobile-sidebar',
                getEl: () => document.querySelector('.sidebar'),
                isOpen: (el) => !!el && el.classList.contains('mobile-active'),
                close: () => {
                    const el = document.querySelector('.sidebar');
                    if (el) el.classList.remove('mobile-active');
                }
            }
        ];

        function safePushState(state, hash) {
            try {
                window.history.pushState(state, '', hash || ('#' + getActiveTabId()));
            } catch (e) { }
        }

        function safeReplaceState(state, hash) {
            try {
                window.history.replaceState(state, '', hash || ('#' + getActiveTabId()));
            } catch (e) { }
        }

        // Expose tab push helper for switchTab()
        window._pushTabHistory = (tabId) => {
            if (!VALID_TABS.has(tabId)) return;
            lastHomeBackTs = 0;
            const st = window.history.state;
            if (st && st.vsApp && st.kind === 'tab' && st.tab === tabId) return;
            // If current entry is a stale closed overlay, replace it cleanly instead of stacking
            if (st && st.vsApp && st.kind === 'overlay' && openOverlayStack.length === 0) {
                safeReplaceState({ vsApp: true, kind: 'tab', tab: tabId }, '#' + tabId);
                return;
            }
            safePushState({ vsApp: true, kind: 'tab', tab: tabId }, '#' + tabId);
        };

        // Track overlay open/close transitions via MutationObserver WITHOUT ever calling history.back()
        const prevOpenState = new Map();

        function checkOverlaysChanged() {
            OVERLAYS.forEach(ov => {
                const el = ov.getEl();
                const nowOpen = ov.isOpen(el);
                const wasOpen = !!prevOpenState.get(ov.id);
                if (nowOpen === wasOpen) return;
                prevOpenState.set(ov.id, nowOpen);

                if (nowOpen) {
                    if (!openOverlayStack.includes(ov.id)) openOverlayStack.push(ov.id);
                    const curTab = getActiveTabId();
                    const st = window.history.state;
                    if (st && st.vsApp && st.kind === 'overlay' && st.overlayId === ov.id) return;
                    if (st && st.vsApp && st.kind === 'overlay' && openOverlayStack.length === 1) {
                        // Switching from one modal directly to another (e.g. locked -> login)
                        safeReplaceState({ vsApp: true, kind: 'overlay', overlayId: ov.id, tab: curTab }, '#' + curTab);
                    } else {
                        safePushState({ vsApp: true, kind: 'overlay', overlayId: ov.id, tab: curTab }, '#' + curTab);
                    }
                } else {
                    openOverlayStack = openOverlayStack.filter(id => id !== ov.id);
                    // Only normalize the current history state in-place — NEVER call history.back() here!
                    const st = window.history.state;
                    if (openOverlayStack.length === 0 && st && st.vsApp && st.kind === 'overlay') {
                        const curTab = getActiveTabId();
                        safeReplaceState({ vsApp: true, kind: 'tab', tab: curTab }, '#' + curTab);
                    }
                }
            });
        }

        if (typeof MutationObserver !== 'undefined') {
            const mo = new MutationObserver(checkOverlaysChanged);
            OVERLAYS.forEach(ov => {
                const el = ov.getEl();
                if (el) mo.observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
            });
            const bodyMo = new MutationObserver((mutations) => {
                mutations.forEach(m => {
                    m.addedNodes.forEach(node => {
                        if (node.nodeType === 1 && node.classList?.contains('lens-image-preview-modal')) {
                            mo.observe(node, { attributes: true, attributeFilter: ['style', 'class'] });
                            checkOverlaysChanged();
                        }
                    });
                });
            });
            bodyMo.observe(document.body, { childList: true });
        }

        // Seed history stack: [guard sentinel] -> [initial tab]
        const rawHash = (window.location.hash || '').replace(/^#/, '').trim();
        const initialTab = (VALID_TABS.has(rawHash) && canAccessModule(currentUser, rawHash)) ? rawHash : HOME_TAB;
        safeReplaceState({ vsApp: true, kind: 'guard', tab: HOME_TAB }, '#' + HOME_TAB);
        safePushState({ vsApp: true, kind: 'tab', tab: initialTab }, '#' + initialTab);
        if (initialTab !== getActiveTabId()) {
            switchTab(initialTab, { fromHistory: true });
        }

        // Handle Browser Back / Mobile Swipe-Back / Android Hardware Back
        window.addEventListener('popstate', (event) => {
            // Priority 1: If any modal / popup / drawer is open, close ONLY the top-most one and stay on page
            let topOpenOverlay = null;
            for (let i = openOverlayStack.length - 1; i >= 0; i--) {
                const ov = OVERLAYS.find(o => o.id === openOverlayStack[i]);
                if (ov && ov.isOpen(ov.getEl())) {
                    topOpenOverlay = ov;
                    break;
                }
            }
            if (!topOpenOverlay) {
                topOpenOverlay = OVERLAYS.find(ov => ov.isOpen(ov.getEl())) || null;
            }
            if (topOpenOverlay) {
                topOpenOverlay.close();
                prevOpenState.set(topOpenOverlay.id, false);
                openOverlayStack = openOverlayStack.filter(id => id !== topOpenOverlay.id);
                // Keep URL synced to current tab if there are no more overlays open
                if (openOverlayStack.length === 0) {
                    const curTab = getActiveTabId();
                    safeReplaceState({ vsApp: true, kind: 'tab', tab: curTab }, '#' + curTab);
                }
                return;
            }

            const state = event.state;

            // Priority 2: Navigate to previous SPA tab from history
            if (state && state.vsApp && state.kind === 'tab' && VALID_TABS.has(state.tab)) {
                lastHomeBackTs = 0;
                const curTab = getActiveTabId();
                if (state.tab !== curTab) {
                    const ok = switchTab(state.tab, { fromHistory: true });
                    if (!ok) {
                        switchTab(HOME_TAB, { fromHistory: true });
                        safeReplaceState({ vsApp: true, kind: 'tab', tab: HOME_TAB }, '#' + HOME_TAB);
                    }
                    return;
                }
                // Same tab (left over from a manually closed overlay) -> step back once more to real previous entry
                try { window.history.back(); } catch (e) { }
                return;
            }

            // Priority 3: Reached bottom sentinel ('guard') -> if not on Home, go Home first; otherwise Double-Back to exit
            const curTab = getActiveTabId();
            if (curTab !== HOME_TAB) {
                switchTab(HOME_TAB, { fromHistory: true });
                safePushState({ vsApp: true, kind: 'tab', tab: HOME_TAB }, '#' + HOME_TAB);
                return;
            }

            const now = Date.now();
            if (now - lastHomeBackTs < 2500) {
                // 2nd Back press within 2.5s -> allow natural exit
                lastHomeBackTs = 0;
                window.history.back();
                return;
            }

            // 1st Back press on Home -> block accidental exit & notify user
            lastHomeBackTs = now;
            safePushState({ vsApp: true, kind: 'tab', tab: HOME_TAB }, '#' + HOME_TAB);
            const isVi = (typeof currentLang !== 'undefined' ? currentLang : 'vi') === 'vi';
            const msg = isVi
                ? 'Nhấn Back lần nữa để thoát ứng dụng'
                : 'Press Back again to exit the app';
            if (typeof showToast === 'function') {
                showToast(msg, 'info', 2500);
            }
        });
    })();

    // Call init
    initExtCalculator();

});


