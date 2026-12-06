    // WATCH
    const rows = [['Riverside', 13, 27, 12], ['Kingsmere', 13, 25, 8], ['Hillport', 13, 23, 5], ['Northbank', 13, 21, 2], ['Oakvale', 13, 18, -1], ['Eastfield', 13, 15, -5], ['Westbrook', 13, 12, -8], ['Ashford', 13, 9, -13]];
    const live = rows.map(r => {
      let [n, p, pts, gd] = r;
      if (n === 'Riverside') { p++; pts += s.goal ? 3 : 1; gd += s.goal ? 1 : 0; }
      if (n === 'Hillport') { p++; pts += s.goal ? 0 : 1; gd -= s.goal ? 1 : 0; }
      return { n, pts, gd };
    }).sort((a, b) => b.pts - a.pts || b.gd - a.gd);
    const table = live.map((r, i) => {
      const playing = r.n === 'Riverside' || r.n === 'Hillport';
      return { pos: i + 1, name: r.n.toUpperCase(), gd: (r.gd > 0 ? '+' : '') + r.gd, pts: r.pts,
        style: 'display: flex; align-items: center; height: 36px; font-weight: 700; font-size: 19px; border-bottom: 1px solid rgba(255,255,255,.05); ' + (playing ? 'color: #fff; background: rgba(79,155,255,.12);' : 'color: #C9D6E6;') };
    });
    const wb = [];
    if (s.goal && !s.replay) wb.push({ label: '⟲  Replay the goal', act: () => { self.setState({ replay: true, focus: 0 }); if (self.video) { self.video.currentTime = 18.5; self.video.play(); } } });
    if (s.replayDone) wb.push({ label: 'Back to live  →', act: () => self.go('end') });
    wb.push({ label: '← Back to match', act: () => self.go('match') });
    const watchButtons = wb.map((b, i) => Object.assign({}, b, mk(i, b.act), {
      style: focusStyle(s.screen === 'watch' && s.focus === i, 'width: 100%; height: 46px; padding: 0 16px; border-radius: 10px; border: 1px solid #2D5BA8; background: #13305A; color: #fff; font-family: Inter, sans-serif; font-weight: 600; font-size: 15px;')
    }));

