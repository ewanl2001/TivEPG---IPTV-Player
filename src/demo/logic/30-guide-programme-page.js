    // PROGRAMME PAGE: ProgrammeDetailView tvOS panel (x0.6146)
    let pv = { isPanel: false, pButtons: [], pAirings: [], pChips: [] };
    if (s.mode === 'guide' && s.panel) {
      const pc = byNum[s.panel.num], pk = Math.min(s.panel.k, pc.progs.length - 1), pp = pc.progs[pk];
      const live = isLiveP(pp), ended = pp.end <= NOW, rk = remKey(pc, pp), reminded = !!s.reminders[rk], fav = !!s.favs[pc.num];
      const btns = [{ label: live ? 'Watch Live' : 'Watch Channel Now', icon: '▶', act: () => { if (self.state.gPlay === pc.num) self.guideWatch(pc.num); else self.setState({ gPlay: pc.num, panel: null, note: 'Now playing ' + pc.name + '. Select its live show for full screen.' }); } }];
      if (!live && !ended) btns.push({ label: reminded ? 'Cancel Reminder' : 'Remind Me', icon: reminded ? '🔕' : '🔔', act: () => self.setState({ reminders: Object.assign({}, self.state.reminders, { [rk]: !reminded }), note: reminded ? 'Reminder cancelled.' : 'Reminder set for ' + hm(pp.start) + '. TivEPG nudges you when it starts and jumps straight to it.' }) });
      btns.push({ label: 'Add to Multiview', icon: '▦', act: () => self.setState({ note: 'Multiview puts up to four channels on screen at once. Switch the sound with a click.' }) });
      btns.push({ label: fav ? 'Remove from Favourites' : 'Add to Favourites', icon: fav ? '♡' : '♥', act: () => self.setState({ favs: Object.assign({}, self.state.favs, { [pc.num]: !fav }), note: fav ? pc.name + ' removed from Favourites.' : pc.name + ' added to Favourites. Find it at the top of Channels.' }) });
      const air = pc.progs.map((p, k) => ({ p, k })).filter((x) => x.k !== pk && x.p.title === pp.title && x.p.end > NOW).slice(0, 3);
      const total = btns.length + air.length;
      const pf = Math.min(s.pFocus, total - 1);
      const pbStyle = (primary, f) => 'display: inline-flex; align-items: center; gap: 6px; height: 33px; padding: 0 17px; border-radius: 999px; cursor: pointer; white-space: nowrap; font: 600 13.5px -apple-system, Inter, sans-serif; transition: transform .2s cubic-bezier(.2,.8,.2,1), background .2s, box-shadow .2s; ' +
        (f ? 'background: linear-gradient(#4DCCFF, rgba(77,204,255,.82)); color: #0F0F0F; border: 2px solid rgba(255,255,255,.55); transform: scale(1.07); box-shadow: 0 4px 11px rgba(77,204,255,.45);'
          : primary ? 'background: rgba(77,204,255,.22); color: #fff; border: 1.5px solid rgba(77,204,255,.75);' : 'background: rgba(35,43,61,.9); color: #fff; border: 1.5px solid rgba(107,120,145,.4);');
      const chips = [];
      if (live) chips.push({ text: 'LIVE', style: 'background: #4DCCFF; color: #fff' });
      if (reminded) chips.push({ text: '🔔 REMINDER SET', style: 'background: #EDC76E; color: #291D08' });
      if (pc.num >= 2 && pc.num <= 4) chips.push({ text: '⚽ Sport', style: 'background: rgba(77,204,255,.12); color: #4DCCFF; box-shadow: inset 0 0 0 1.5px rgba(77,204,255,.8)' });
      const dur = pp.end - pp.start;
      pv = {
        isPanel: true, pChips: chips,
        pChannel: pc.name, pLogo: pc.logo, pTitle: pp.title, pDesc: pp.desc,
        pKicker: live ? 'ON NOW' : 'TODAY', pKickerStyle: 'font-size: 11.7px; font-weight: 800; letter-spacing: 1.2px; color: ' + (live ? '#4DCCFF' : '#AEB8C8'),
        pTimes: hm(pp.start) + ' – ' + hm(pp.end), pDur: dur < 60 ? dur + ' min' : Math.floor(dur / 60) + 'h' + (dur % 60 ? ' ' + dur % 60 + 'm' : ''),
        pProgStyle: live ? 'display: flex; align-items: center; gap: 10px' : 'display: none',
        pFillStyle: 'height: 4px; border-radius: 2px; background: linear-gradient(90deg, #298FFF, #0D42D1); width: ' + (live ? Math.round((NOW - pp.start) / dur * 100) : 0) + '%',
        pRem: live ? (pp.end - NOW) + ' min left' : '',
        pStrip: 'position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: ' + (live ? 'linear-gradient(#298FFF, #0D42D1)' : 'linear-gradient(#6B7891, rgba(107,120,145,.5))'),
        pTileStyle: 'width: 129px; height: 80px; border-radius: 11px; box-sizing: border-box; background: linear-gradient(#232B3D, #161B29); display: flex; align-items: center; justify-content: center; border: ' + (live ? '2.5px solid rgba(77,204,255,.7)' : '1.5px solid rgba(107,120,145,.35)'),
        pHasShelf: air.length > 0,
        pButtons: btns.map((b, i) => ({ label: b.label, icon: b.icon, go: b.act, style: pbStyle(i === 0, pf === i) })),
        pAirings: air.map((x, j) => {
          const al = isLiveP(x.p), f = pf === btns.length + j;
          return { kicker: al ? 'ON NOW' : 'TODAY', time: hm(x.p.start), ch: pc.name, bell: s.reminders[remKey(pc, x.p)] ? '🔔' : '',
            go: () => self.setState({ panel: { num: pc.num, k: x.k }, pFocus: 0, note: '' }),
            style: 'width: 154px; box-sizing: border-box; padding: 9px; border-radius: 8.6px; cursor: pointer; text-align: left; font-family: -apple-system, Inter, sans-serif; color: #fff; transition: transform .2s; background: ' + (al ? 'linear-gradient(#298FFF, #0D42D1)' : 'linear-gradient(#232B3D, #161B29)') + '; ' + (f ? 'border: 2px solid #fff; transform: scale(1.06); box-shadow: 0 8px 18px rgba(0,0,0,.5);' : 'border: 1px solid rgba(255,255,255,.08);') };
        })
      };
      this._panel = { total, nb: btns.length, pf, acts: btns.map((b) => b.act).concat(air.map((x) => () => self.setState({ panel: { num: pc.num, k: x.k }, pFocus: 0, note: '' }))) };
    } else this._panel = null;

    const guideHint = s.note || (s.gScreen === 'full' ? 'Press Back (Esc) or the button to return to the guide.'
      : s.panel ? 'Set a reminder, add it to Multiview or favourite the channel. Esc closes.'
      : s.railOpen ? 'The app\u2019s menu. Pick Sports Hub to find the live game.' : s.drawer ? 'Favourites, Pinned and Custom Categories sit above every playlist. Press \u25C0 again for the app menu.'
      : flive ? (row.num === s.gPlay ? (row.video ? 'Riverside v Hillport is playing on Sports 1. Select it for full screen. Press ◀ for Channels.' : row.name + ' is playing. Select it again for full screen.') : 'Select a live show to switch the picture to ' + row.name + '. The guide stays put.')
      : 'Coming up later. Select it to open its programme page.');
    const gFullButtons = [{ label: '← Back to guide', go: () => self.setState({ gScreen: 'grid', note: '' }), style: 'height: 44px; padding: 0 20px; border-radius: 10px; border: 0; background: #ECEAE7; color: #08090C; font: 600 15px Inter, sans-serif' }];
    const fullCh = byNum[s.gFull || 1];

