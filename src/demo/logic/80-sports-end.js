    // END
    const eb = [
      { label: 'Download on the App Store', act: () => { if (typeof window !== 'undefined') window.open('https://apps.apple.com/gb/app/tivepg-iptv-player-sports-hub/id6755161632', '_blank', 'noopener'); } },
      { label: 'Start again', act: () => self.go('hub', { goal: false, replay: false, replayDone: false }) }
    ];
    const endButtons = eb.map((b, i) => Object.assign({}, b, mk(i, b.act), {
      style: focusStyle(s.screen === 'end' && s.focus === i, 'height: 56px; padding: 0 26px; border-radius: 14px; font-family: Inter, sans-serif; font-weight: 600; font-size: 17px; ' + (i === 0 ? 'background: #F4F7F9; color: #06080B; border: 0;' : 'background: transparent; color: #E9EEF2; border: 1px solid rgba(255,255,255,.2);'))
    }));

