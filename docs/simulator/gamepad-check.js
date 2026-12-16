(() => {
  const page = document.querySelector('#briefing');
  const launch = document.querySelector('#launch');
  const panel = document.querySelector('#pad-check');
  const status = panel.querySelector('strong');
  const readout = panel.querySelector('.pad-readout');
  const names = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'Up', 'Down', 'Left', 'Right', 'Home'];
  function show(connected, label, detail) {
    if (launch.disabled !== !connected) launch.disabled = !connected;
    panel.classList.toggle('connected', connected);
    if (status.textContent !== label) status.textContent = label;
    if (readout.textContent !== detail) readout.textContent = detail;
  }

  function check() {
    if (page.hidden) return;
    if (!navigator.getGamepads) {
      show(false, 'Gamepad unavailable', 'Use a supported browser on HTTPS or localhost.');
      return;
    }
    let pads;
    try {
      pads = Array.from(navigator.getGamepads()).filter(pad => pad?.connected);
    } catch {
      show(false, 'Gamepad access blocked', 'Check browser permissions.');
      return;
    }
    requestAnimationFrame(check);
    // Prefer the same controller as the simulator when several are connected.
    const standard = pads.filter(pad => pad.mapping === 'standard' && pad.axes.length >= 4 && pad.buttons.length >= 8);
    const pad = standard.find(pad => /xbox|xinput/i.test(pad.id)) ?? standard[0] ?? pads[0];
    if (!pad) {
      show(false, 'No gamepad detected', 'Press a gamepad button to connect.');
      return;
    }
    const mapped = standard.length > 0;
    const pressed = [];
    pad.buttons.forEach((button, i) => {
      if (button.pressed) pressed.push((mapped && names[i]) || `#${i}`);
    });
    const buttons = `Buttons: ${pressed.slice(0, 3).join(' ') || '—'}${pressed.length > 3 ? ' …' : ''}`;
    const percent = value => `${Math.round(value * 100)}%`.padStart(5);
    if (!mapped) {
      const axes = pad.axes.slice(0, 4).map(percent).join(' ');
      show(false, 'Unsupported gamepad', `Standard mapping required\n${axes}\n${buttons}`);
      return;
    }
    const stick = i => `X ${percent(pad.axes[i])}  Y ${percent(pad.axes[i + 1])}`;
    const triggers = `LT ${percent(pad.buttons[6].value)}  RT ${percent(pad.buttons[7].value)}`;
    show(true, 'Gamepad connected', `L  ${stick(0)}\nR  ${stick(2)}\n${triggers}\n${buttons}`);
  }
  check();
})();
