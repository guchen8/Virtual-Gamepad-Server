document.addEventListener('DOMContentLoaded', () => {
    const storageKey = 'virtual-gamepad-layout-v1';
    const savedConfigKey = 'virtual-gamepad-saved-config-v1';
    const defaultSize = 1;
    const defaultSensitivity = 1;
    const startBtn = document.getElementById('start-btn');
    const overlay = document.getElementById('start-overlay');
    const container = document.getElementById('gamepad-container');
    const settingsToggle = document.getElementById('settings-toggle');
    const fullscreenToggle = document.getElementById('fullscreen-toggle');
    const settingsPanel = document.getElementById('settings-panel');
    const settingsDragHandle = document.getElementById('settings-drag-handle');
    const settingsClose = document.getElementById('settings-close');
    const selectedControlName = document.getElementById('selected-control-name');
    const sizeControl = document.getElementById('size-control');
    const sizeValue = document.getElementById('size-value');
    const sensitivityControl = document.getElementById('sensitivity-control');
    const sensitivityValue = document.getElementById('sensitivity-value');
    const saveLayout = document.getElementById('save-layout');
    const loadLayout = document.getElementById('load-layout');
    const resetSelected = document.getElementById('reset-selected');
    const resetLayout = document.getElementById('reset-layout');
    const noSleep = new NoSleep();
    const socket = io();

    const controls = Array.from(document.querySelectorAll('.configurable-control'));
    const sensitivityField = sensitivityControl.closest('.settings-field');
    const layoutState = loadLayoutState();
    const stickSensitivity = { LS: defaultSensitivity, RS: defaultSensitivity };
    const triggerSensitivity = { LT: defaultSensitivity, RT: defaultSensitivity };
    const stickManagers = {};
    const panelState = loadPanelState();

    let settingsOpen = false;
    let selectedControl = null;
    let dragState = null;
    let panelDragState = null;
    let gamepadInitialized = false;

    applySavedLayout();
    applyPanelState();
    registerSettingsUi();

    startBtn.addEventListener('click', () => {
        requestFullscreen();
        noSleep.enable();
        overlay.style.display = 'none';
        container.style.visibility = 'visible';

        if (!gamepadInitialized) {
            initGamepad();
            gamepadInitialized = true;
        }
    });
    fullscreenToggle.addEventListener('click', requestFullscreen);

    function loadLayoutState() {
        try {
            return JSON.parse(localStorage.getItem(storageKey) || '{}');
        } catch (error) {
            return {};
        }
    }

    function loadPanelState() {
        try {
            return JSON.parse(localStorage.getItem(`${storageKey}-panel`) || '{"x":0,"y":0}');
        } catch (error) {
            return { x: 0, y: 0 };
        }
    }

    function saveLayoutState() {
        localStorage.setItem(storageKey, JSON.stringify(layoutState));
    }

    function savePanelState() {
        localStorage.setItem(`${storageKey}-panel`, JSON.stringify(panelState));
    }

    function applyPanelState() {
        settingsPanel.style.setProperty('--panel-offset-x', `${panelState.x || 0}px`);
        settingsPanel.style.setProperty('--panel-offset-y', `${panelState.y || 0}px`);
    }

    function getControlState(control) {
        const key = control.dataset.configKey;
        if (!layoutState[key]) {
            layoutState[key] = {
                offsetX: 0,
                offsetY: 0,
                scale: defaultSize,
                sensitivity: defaultSensitivity
            };
        }
        return layoutState[key];
    }

    function applyControlState(control) {
        const state = getControlState(control);
        control.style.setProperty('--offset-x', `${state.offsetX}px`);
        control.style.setProperty('--offset-y', `${state.offsetY}px`);
        control.style.setProperty('--control-scale', state.scale);
        if (control.classList.contains('dpad')) {
            control.style.setProperty('--dpad-button-scale', state.scale);
        }
        syncSensitivityTarget(control, state.sensitivity);
    }

    function applySavedLayout() {
        controls.forEach(applyControlState);
    }

    function syncSensitivityTarget(control, sensitivity) {
        const target = control.dataset.sensitivityTarget;
        if (target === 'left-stick') {
            stickSensitivity.LS = sensitivity;
        } else if (target === 'right-stick') {
            stickSensitivity.RS = sensitivity;
        } else if (target === 'lt') {
            triggerSensitivity.LT = sensitivity;
        } else if (target === 'rt') {
            triggerSensitivity.RT = sensitivity;
        }
    }

    function requestFullscreen() {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
            document.documentElement.webkitRequestFullscreen();
        } else if (document.documentElement.msRequestFullscreen) {
            document.documentElement.msRequestFullscreen();
        }
    }

    function registerSettingsUi() {
        settingsToggle.addEventListener('click', () => setSettingsOpen(!settingsOpen));
        settingsClose.addEventListener('click', () => setSettingsOpen(false));
        settingsDragHandle.addEventListener('pointerdown', handlePanelDragStart);

        controls.forEach(control => {
            control.addEventListener('pointerdown', handleControlPointerDown);
        });

        sizeControl.addEventListener('input', () => {
            if (!selectedControl) return;
            const state = getControlState(selectedControl);
            state.scale = parseFloat(sizeControl.value);
            applyControlState(selectedControl);
            saveLayoutState();
            updatePanelFields();
            refreshStick(selectedControl);
        });

        sensitivityControl.addEventListener('input', () => {
            if (!selectedControl) return;
            const state = getControlState(selectedControl);
            state.sensitivity = parseFloat(sensitivityControl.value);
            applyControlState(selectedControl);
            saveLayoutState();
            updatePanelFields();
        });

        saveLayout.addEventListener('click', () => {
            localStorage.setItem(savedConfigKey, JSON.stringify({
                layout: layoutState,
                panel: panelState
            }));
            flashButtonText(saveLayout, '已保存');
        });

        loadLayout.addEventListener('click', () => {
            const savedConfig = loadSavedConfig();
            if (!savedConfig) {
                flashButtonText(loadLayout, '无配置');
                return;
            }

            replaceObject(layoutState, savedConfig.layout || {});
            replaceObject(panelState, savedConfig.panel || { x: 0, y: 0 });
            applySavedLayout();
            applyPanelState();
            saveLayoutState();
            savePanelState();
            updatePanelFields();
            controls.forEach(refreshStick);
            flashButtonText(loadLayout, '已加载');
        });

        resetSelected.addEventListener('click', () => {
            if (!selectedControl) return;
            layoutState[selectedControl.dataset.configKey] = {
                offsetX: 0,
                offsetY: 0,
                scale: defaultSize,
                sensitivity: defaultSensitivity
            };
            applyControlState(selectedControl);
            saveLayoutState();
            updatePanelFields();
            refreshStick(selectedControl);
        });

        resetLayout.addEventListener('click', () => {
            controls.forEach(control => {
                layoutState[control.dataset.configKey] = {
                    offsetX: 0,
                    offsetY: 0,
                    scale: defaultSize,
                    sensitivity: defaultSensitivity
                };
                applyControlState(control);
                refreshStick(control);
            });
            saveLayoutState();
            updatePanelFields();
        });

        updatePanelFields();
    }

    function loadSavedConfig() {
        try {
            return JSON.parse(localStorage.getItem(savedConfigKey) || 'null');
        } catch (error) {
            return null;
        }
    }

    function replaceObject(target, source) {
        Object.keys(target).forEach(key => delete target[key]);
        Object.assign(target, source);
    }

    function flashButtonText(button, text) {
        const originalText = button.textContent;
        button.textContent = text;
        window.setTimeout(() => {
            button.textContent = originalText;
        }, 900);
    }

    function setSettingsOpen(nextOpen) {
        settingsOpen = nextOpen;
        document.body.classList.toggle('settings-open', nextOpen);
        settingsPanel.classList.toggle('is-open', nextOpen);
        settingsPanel.setAttribute('aria-hidden', String(!nextOpen));

        if (!nextOpen && dragState) {
            finishDrag();
        }

        if (nextOpen && !selectedControl) {
            selectControl(document.querySelector('[data-config-key="btn-a"]') || controls[0]);
        }
    }

    function selectControl(control) {
        if (selectedControl) {
            selectedControl.classList.remove('is-selected');
        }

        selectedControl = control;

        if (selectedControl) {
            selectedControl.classList.add('is-selected');
        }

        updatePanelFields();
    }

    function updatePanelFields() {
        if (!selectedControl) {
            selectedControlName.textContent = '未选择';
            sizeControl.value = String(defaultSize);
            sizeValue.textContent = '100%';
            sensitivityControl.value = String(defaultSensitivity);
            sensitivityValue.textContent = '100%';
            sensitivityField.classList.add('is-disabled');
            sensitivityControl.disabled = true;
            return;
        }

        const state = getControlState(selectedControl);
        const hasSensitivity = Boolean(selectedControl.dataset.sensitivityTarget);
        selectedControlName.textContent = selectedControl.dataset.configLabel || selectedControl.dataset.configKey;
        sizeControl.value = String(state.scale);
        sizeValue.textContent = `${Math.round(state.scale * 100)}%`;
        sensitivityControl.value = String(state.sensitivity);
        sensitivityValue.textContent = `${Math.round(state.sensitivity * 100)}%`;
        sensitivityField.classList.toggle('is-disabled', !hasSensitivity);
        sensitivityControl.disabled = !hasSensitivity;
    }

    function handleControlPointerDown(event) {
        if (!settingsOpen) {
            return;
        }

        if (event.target.closest('#settings-panel')) {
            return;
        }

        const control = event.currentTarget;
        event.preventDefault();
        event.stopPropagation();
        selectControl(control);

        const state = getControlState(control);
        dragState = {
            control,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: state.offsetX,
            originY: state.offsetY
        };

        control.setPointerCapture(event.pointerId);
        control.classList.add('is-dragging');

        window.addEventListener('pointermove', handleDragMove);
        window.addEventListener('pointerup', finishDrag);
        window.addEventListener('pointercancel', finishDrag);
    }

    function handleDragMove(event) {
        if (!dragState || event.pointerId !== dragState.pointerId) {
            return;
        }

        const state = getControlState(dragState.control);
        state.offsetX = Math.round(dragState.originX + (event.clientX - dragState.startX));
        state.offsetY = Math.round(dragState.originY + (event.clientY - dragState.startY));
        applyControlState(dragState.control);
        refreshStick(dragState.control);
        updatePanelFields();
    }

    function finishDrag(event) {
        if (!dragState) {
            return;
        }

        if (event && event.pointerId !== undefined && dragState.pointerId !== event.pointerId) {
            return;
        }

        dragState.control.classList.remove('is-dragging');
        saveLayoutState();
        window.removeEventListener('pointermove', handleDragMove);
        window.removeEventListener('pointerup', finishDrag);
        window.removeEventListener('pointercancel', finishDrag);
        dragState = null;
    }

    function handlePanelDragStart(event) {
        if (event.target.closest('button')) {
            return;
        }

        event.preventDefault();
        panelDragState = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: panelState.x || 0,
            originY: panelState.y || 0
        };

        settingsDragHandle.setPointerCapture(event.pointerId);
        window.addEventListener('pointermove', handlePanelDragMove);
        window.addEventListener('pointerup', finishPanelDrag);
        window.addEventListener('pointercancel', finishPanelDrag);
    }

    function handlePanelDragMove(event) {
        if (!panelDragState || event.pointerId !== panelDragState.pointerId) {
            return;
        }

        panelState.x = Math.round(panelDragState.originX + (event.clientX - panelDragState.startX));
        panelState.y = Math.max(0, Math.round(panelDragState.originY + (event.clientY - panelDragState.startY)));
        applyPanelState();
    }

    function finishPanelDrag(event) {
        if (!panelDragState) {
            return;
        }

        if (event && event.pointerId !== undefined && panelDragState.pointerId !== event.pointerId) {
            return;
        }

        savePanelState();
        window.removeEventListener('pointermove', handlePanelDragMove);
        window.removeEventListener('pointerup', finishPanelDrag);
        window.removeEventListener('pointercancel', finishPanelDrag);
        panelDragState = null;
    }

    function initGamepad() {
        function rumble() {
            if (navigator.vibrate) {
                navigator.vibrate(20);
            }
        }

        function emitButton(btn, action) {
            socket.emit('button', { button: btn, action });
        }

        document.querySelectorAll('button[data-btn]').forEach(btnEl => {
            const btnCode = btnEl.getAttribute('data-btn');

            const press = (event) => {
                if (settingsOpen) {
                    return;
                }

                event.preventDefault();
                if (btnEl.classList.contains('active')) {
                    return;
                }

                btnEl.classList.add('active');
                rumble();
                emitButton(btnCode, 'pressed');
            };

            const release = (event) => {
                if (settingsOpen) {
                    return;
                }

                event.preventDefault();
                if (!btnEl.classList.contains('active')) {
                    return;
                }

                btnEl.classList.remove('active');
                emitButton(btnCode, 'released');
            };

            btnEl.addEventListener('touchstart', press, { passive: false });
            btnEl.addEventListener('touchend', release, { passive: false });
            btnEl.addEventListener('touchcancel', release, { passive: false });
            btnEl.addEventListener('mousedown', press);
            btnEl.addEventListener('mouseup', release);
            btnEl.addEventListener('mouseleave', release);
        });

        setupSlider(document.getElementById('lt-slider'), 'LT');
        setupSlider(document.getElementById('rt-slider'), 'RT');

        stickManagers.LS = createStick('left-stick-zone', 'LS');
        stickManagers.RS = createStick('right-stick-zone', 'RS');
    }

    function setupSlider(slider, triggerName) {
        slider.addEventListener('input', (event) => {
            if (settingsOpen) {
                return;
            }

            const rawValue = parseFloat(event.target.value);
            const sensitivity = triggerSensitivity[triggerName] || defaultSensitivity;
            const scaledValue = clamp(rawValue * sensitivity, 0, 1);
            socket.emit('trigger', { trigger: triggerName, value: scaledValue });
        });

        const releaseSlider = () => {
            slider.value = 0;
            socket.emit('trigger', { trigger: triggerName, value: 0 });
        };

        slider.addEventListener('touchend', releaseSlider);
        slider.addEventListener('touchcancel', releaseSlider);
        slider.addEventListener('mouseup', releaseSlider);
    }

    function createStick(zoneId, stickName) {
        const zone = document.getElementById(zoneId);
        const manager = nipplejs.create({
            zone,
            mode: 'static',
            position: { left: '50%', top: '50%' },
            color: 'white',
            size: computeStickSize(zone)
        });

        manager.on('move', (event, data) => {
            if (settingsOpen || !data?.angle) {
                return;
            }

            const force = Math.min(data.distance / (manager.options.size / 2), 1);
            const angle = data.angle.radian;
            const sensitivity = stickSensitivity[stickName] || defaultSensitivity;
            const scaledForce = clamp(force * sensitivity, 0, 1);
            socket.emit('joystick', {
                stick: stickName,
                x: Math.cos(angle) * scaledForce,
                y: Math.sin(angle) * scaledForce
            });
        });

        manager.on('end', () => {
            socket.emit('joystick', { stick: stickName, x: 0, y: 0 });
        });

        return manager;
    }

    function refreshStick(control) {
        if (!control.classList.contains('stick-zone')) {
            return;
        }

        const stickName = control.id === 'left-stick-zone' ? 'LS' : 'RS';
        const manager = stickManagers[stickName];
        if (!manager) {
            return;
        }

        manager.options.size = computeStickSize(control);
    }

    function computeStickSize(zone) {
        const width = zone.getBoundingClientRect().width;
        return Math.max(60, Math.round(width * 0.72));
    }

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }
});
