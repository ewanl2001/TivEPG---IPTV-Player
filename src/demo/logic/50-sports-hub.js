    // HUB
    const fx = [
      { home: 'Riverside', away: 'Hillport', h: 'riv', a: 'hil', badge: clockMin, mid: score, live: true },
      { home: 'Kingsmere', away: 'Northbank', h: 'kin', a: 'nor', badge: 'TODAY', mid: '15:00' },
      { home: 'Oakvale', away: 'Eastfield', h: 'oak', a: 'eas', badge: 'TODAY', mid: '17:30' }
    ];
    const fixtures = fx.map((f, i) => {
      const on = s.screen === 'hub' && s.focus === i;
      return Object.assign({}, f, mk(i, () => f.live ? self.go('match') : self.setState({ focus: i, note: 'In the app this opens its match page. For the demo, pick the live game.' })), {
        homeCrest: crest[f.h], awayCrest: crest[f.a],
        style: focusStyle(on, 'position: relative; display: flex; align-items: center; gap: 18px; width: 100%; height: 108px; padding: 0 28px; border-radius: 16px; border: 1px solid ' + (f.live ? 'rgba(204,56,56,.55)' : 'rgba(255,255,255,.08)') + '; background: #1C2A30; color: #E9EEF2;'),
        badgeStyle: (f.live ? "font: 700 10px 'JetBrains Mono', monospace; background: #D33B3B; color: #fff; padding: 1px 6px; border-radius: 4px;" : "font: 800 11px 'Barlow Condensed', sans-serif; letter-spacing: .16em; color: " + (on ? '#3A4A52' : '#8FA3AD') + ';'),
        midStyle: "font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: " + (f.live ? '38px; color: #E8413F' : '28px') + ';'
      });
    });

