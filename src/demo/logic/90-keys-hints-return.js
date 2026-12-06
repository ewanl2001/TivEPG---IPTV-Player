    const lists = { hub: fixtures, match: channels, watch: watchButtons, end: endButtons };
    const stepIdx = { hub: 0, match: 1, watch: s.replay ? 3 : 2, end: 4 }[s.screen];
    const gIdx = s.railOpen ? 3 : s.panel ? 2 : s.drawer ? 1 : 0;
    const steps = (s.mode === 'guide' ? ['Browse what\u2019s on', 'Open Channels', 'Plan ahead', 'Switch to Sports Hub'] : ['Find the game', 'Find the channel', 'Watch with the live table', 'Replay the goal']).map((label, i, arr) => ({
      n: '0' + (i + 1), label,
      style: 'padding: 7px 14px; border-radius: 999px; border: 1px solid ' + (i === (s.mode === 'guide' ? gIdx : stepIdx) ? 'rgba(79,209,224,.6); background: rgba(79,209,224,.12); color: #F4F7F9' : i < (s.mode === 'guide' ? gIdx : stepIdx) ? 'rgba(255,255,255,.1); color: #8C97A0' : 'rgba(255,255,255,.06); color: #5C6770')
    }));

    let hint = s.note;
    if (s.mode === 'guide') hint = guideHint;
    if (!hint) hint = {
      hub: 'Riverside v Hillport is live. Select it. Press \u25C0 for the app menu.',
      match: 'TivEPG found it on Sports 1 in your playlist. Select it to watch full screen.',
      watch: s.replayDone ? 'That’s Replay. Head back to live.' : s.replay ? 'Rewound to just before the goal…' : s.goal ? 'Goal! Watch the table move, then press Replay.' : 'Watch the table on the right. A goal is coming…',
      end: 'Ready when you are.'
    }[s.screen];

    // Touch screens (set by the website's boot on phones and tablets): tap wording, no remote keys.
    if (typeof window !== 'undefined' && window.TivDemoTouch && hint) {
      hint = hint.replace(' Press \u25C0 for Channels.', ' Tap Channels for categories.').replace(' Press \u25C0 for the app menu.', ' The app menu is on the left.')
        .replace(' Press \u25C0 again for the app menu.', ' Tap the icons beside it to change tab.').replace('Press Back (Esc) or Minimise', 'Tap Minimise or Back').replace(' Esc closes.', ' Back closes it.')
        .replace(/\bSelect\b/g, 'Tap').replace(/\bselect\b/g, 'tap').replace('press Replay', 'tap Replay').replace('with a click', 'with a tap');
    }
    const canBack = self.canBack();

    const tabs = [['guide', 'TV Guide'], ['sports', 'Sports Hub']].map(([m, label]) => ({ label, go: () => self.state.mode !== m && self.setMode(m),
      style: 'height: 34px; padding: 0 18px; border-radius: 999px; border: 0; cursor: pointer; font: 600 14px Inter, sans-serif; ' + (s.mode === m ? 'background: #F4F7F9; color: #06080B' : 'background: transparent; color: #A9B4BD') }));

    return Object.assign(guideVals, {
      hintPos: s.mode === 'guide' && (s.panel || s.drawer || s.railOpen || s.gScreen === 'full') ? 'top: 12px;' : 'bottom: 16px;',
      canBack, goBack: () => self.goBack(),
      tabs, steps, fixtures, channels, pitch, benchHome, benchAway, scoreSpaced: s.goal ? '1 – 0' : '0 – 0', table, watchButtons, endButtons, hint, score, clockMin,
      clockShort: '15:' + (s.goal ? '18' : '17'),
      homeGoals: s.goal ? '1' : '0',
      isHub: s.mode === 'sports' && s.screen === 'hub', isMatch: s.mode === 'sports' && s.screen === 'match', isWatch: s.mode === 'sports' && s.screen === 'watch', isEnd: s.mode === 'sports' && s.screen === 'end',
      isReplay: s.replay && !s.replayDone, showGoalToast: s.goal && !s.replay,
      videoRef: (el) => { self.video = el; },
      wrapRef: (el) => { self.wrap = el; },
      onPreviewMeta: (e) => { const v = e.target; v.currentTime = 2; v.play && v.play().catch(() => {}); },
      onPreviewTime: (e) => { const v = e.target; if (v.currentTime > 18) v.currentTime = 2; },
      onMeta: (e) => { const v = e.target; if (!self.state.replay) { v.currentTime = 12; v.play && v.play().catch(() => {}); } },
      onTime: (e) => {
        const t = e.target.currentTime;
        if (!self.state.goal && t >= 22.6) self.setState({ goal: true, focus: 0 });
        if (self.state.replay && !self.state.replayDone && t >= 27) self.setState({ replayDone: true, focus: 0 });
      },
      onEnded: (e) => { const v = e.target; v.currentTime = 24; v.play(); },
      onKey: (e) => {
        const k0 = e.key;
        if (self.state.mode === 'guide') { self.guideKey(e); return; }
        if (self.state.screen === 'hub') {
          const st = self.state, kk = e.key;
          if (st.hubRail) {
            if (kk === 'ArrowDown') { e.preventDefault(); self.setState({ rFocus: Math.min(5, st.rFocus + 1), note: '' }); }
            else if (kk === 'ArrowUp') { e.preventDefault(); self.setState({ rFocus: Math.max(0, st.rFocus - 1), note: '' }); }
            else if (kk === 'ArrowRight' || kk === 'Escape' || kk === 'Backspace') { e.preventDefault(); self.setState({ hubRail: false, note: '' }); }
            else if (kk === 'Enter' || kk === ' ') { e.preventDefault(); const t = self._hubRail[st.rFocus]; t && t.go(); }
            return;
          }
          if (kk === 'ArrowLeft') { e.preventDefault(); self.setState({ hubRail: true, rFocus: 4, note: 'The app\u2019s menu. Pick Guide to go back to the TV guide.' }); return; }
        }
        const list = lists[self.state.screen] || [];
        const n = list.length; if (!n) return;
        const k = e.key;
        if (['ArrowDown', 'ArrowRight'].includes(k)) { e.preventDefault(); self.setState({ focus: (self.state.focus + 1) % n, note: '' }); }
        else if (['ArrowUp', 'ArrowLeft'].includes(k)) { e.preventDefault(); self.setState({ focus: (self.state.focus - 1 + n) % n, note: '' }); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); const it = list[Math.min(self.state.focus, n - 1)]; it && it.go(); }
        else if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); self.goBack(); }
      }
    });
  }
}
