    // APP RAIL: EPGViewTVOS sidebarView (6 tabs: icon 26pt, frame 36pt, label 24pt; collapsed 100pt, open 360pt; x0.6146)
    const ICON = {
      home: '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
      guide: '<rect x="3" y="5" width="5" height="6" rx="1"/><rect x="9.5" y="5" width="5" height="6" rx="1"/><rect x="16" y="5" width="5" height="6" rx="1"/><rect x="3" y="13" width="5" height="6" rx="1"/><rect x="9.5" y="13" width="5" height="6" rx="1"/><rect x="16" y="13" width="5" height="6" rx="1"/>',
      series: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
      movies: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4"/>',
      sports: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="3"/><path d="M2.5 9.5h3v5h-3M21.5 9.5h-3v5h3"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'
    };
    const mask = (k) => { const u = "url('data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>') + "') center / contain no-repeat"; return '-webkit-mask: ' + u + '; mask: ' + u + ';'; };
    const TABS = [['home', 'Home'], ['guide', 'Guide'], ['series', 'Series'], ['movies', 'Movies'], ['sports', 'Sports Hub'], ['settings', 'Settings']];
    const tabAct = (k) => () => {
      if (k === 'guide') self.state.mode === 'guide' ? self.setState({ drawer: false, railOpen: false, hubRail: false, note: '' }) : self.setMode('guide');
      else if (k === 'sports') self.state.mode === 'sports' ? self.setState({ hubRail: false, screen: 'hub', focus: 0, note: '' }) : self.setMode('sports');
      else self.setState({ note: (k === 'home' ? 'Home' : k === 'series' ? 'Series' : k === 'movies' ? 'Movies' : 'Settings') + ' is in the app. This demo has the Guide and the Sports Hub.' });
    };
    const railBtn = (k, label, i, open, focused, selected, big) => ({
      label, go: tabAct(k),
      style: 'display: flex; align-items: center; gap: 12px; width: 100%; box-sizing: border-box; padding: ' + (big ? '10px 0' : '6px 12px') + '; justify-content: ' + (open ? 'flex-start' : 'center') + '; border-radius: 6px; cursor: pointer; font-family: -apple-system, Inter, sans-serif; transition: transform .2s, background .2s; ' +
        (focused ? 'background: linear-gradient(135deg, rgba(77,204,255,.28), rgba(77,204,255,.16)); border: 1.5px solid rgba(77,204,255,.85); box-shadow: 0 0 6px rgba(77,204,255,.35); transform: scale(1.05); color: #fff;'
          : selected ? 'background: rgba(77,204,255,.18); border: 1.5px solid rgba(77,204,255,.6); color: #fff;' : 'background: transparent; border: 1.5px solid transparent; color: rgba(235,235,245,.6);'),
      iconStyle: 'flex: none; width: ' + (big ? 22 : 16) + 'px; height: ' + (big ? 22 : 16) + 'px; margin: 3px; background: currentColor; ' + mask(k),
      textStyle: open ? 'font-size: 14.7px; font-weight: 600; white-space: nowrap' : 'display: none'
    });
    const railW = s.railOpen ? 221 : s.drawer ? 61 : 0;
    const drawerOpen = s.drawer || s.railOpen;
    const gridLeft = railW + (railW ? 1 : 0) + (drawerOpen ? 271 : 2);
    const rf = Math.min(s.rFocus, TABS.length - 1);
    const railTabs = TABS.map(([k, label], i) => railBtn(k, label, i, s.railOpen, s.railOpen && i === rf, k === 'guide', false));
    const hubRailTabs = TABS.map(([k, label], i) => railBtn(k, label, i, false, s.hubRail && i === rf, k === 'sports', true));
    const ease = 'cubic-bezier(.25,.8,.3,1)';
    const railVals = {
      railTabs, hubRailTabs,
      gSideStyle: 'position: absolute; left: 0; top: 264px; bottom: 0; width: ' + gridLeft + 'px; display: flex; overflow: hidden; transition: width .35s ' + ease,
      gRailStyle: 'flex: none; width: ' + railW + 'px; height: 100%; display: flex; flex-direction: column; overflow: hidden; transition: width .35s ' + ease + '; background: ' + (s.railOpen ? 'linear-gradient(#141F33, #0D1426)' : '#0D1426'),
      gRailListStyle: 'flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 10px; padding: 0 ' + (s.railOpen ? 10 : 5) + 'px',
      gRailDivStyle: railW ? 'flex: none; width: 1px; background: linear-gradient(rgba(255,255,255,.18), rgba(255,255,255,.05))' : 'display: none',
      gDrawerStyle: 'position: relative; flex: none; width: ' + (drawerOpen ? 270 : 2) + 'px; height: 100%; overflow: hidden; transition: width .35s ' + ease + '; background: ' + (drawerOpen ? '#121725' : 'linear-gradient(90deg, #0D1426, #141F33)'),
      gDrawerDivStyle: drawerOpen ? 'flex: none; width: 1px; background: linear-gradient(rgba(255,255,255,.18), rgba(255,255,255,.05))' : 'flex: none; width: 1px; background: rgba(255,255,255,.18)',
      gPaneStyle: 'position: absolute; top: 264px; bottom: 0; width: 1178px; left: ' + gridLeft + 'px; overflow: hidden; transition: left .35s ' + ease
    };
    const guideVals = Object.assign(pv, railVals, {
      gRows, gTicks, gFullButtons, drawerRows,
      isDrawer: s.mode === 'guide' && (s.drawer || s.railOpen),
      drawerListStyle: 'display: flex; flex-direction: column; gap: 5px; padding: 12px; transform: translateY(' + (-dOff) + 'px); transition: transform .25s cubic-bezier(.2,.7,.2,1)',
      openDrawer: () => self.setState({ drawer: !(self.state.drawer || self.state.railOpen), railOpen: false, panel: null, dFocus: Math.max(0, dr.findIndex((d) => d.id === self.state.gCat)), note: '' }),
      closeDrawer: () => self.setState({ drawer: false, note: '' }),
      closePanel: () => self.setState({ panel: null, note: '' }),
      gHeaderTitle: cat.head,
      gCornerStyle: 'position: absolute; left: 0; top: 0; width: 246px; height: 44px; padding: 0 11px; box-sizing: border-box; display: flex; align-items: center; gap: 9px; border: 0; border-right: 1px solid rgba(255,255,255,.05); cursor: pointer; text-align: left; font-family: -apple-system, Inter, sans-serif; color: #fff; ' + (s.drawer ? 'background: rgba(77,204,255,.18);' : 'background: transparent;'),
      gRowsStyle: 'transform: translateY(' + (-off * 61) + 'px); transition: transform .25s cubic-bezier(.2,.7,.2,1)',
      gChannelName: row.name, gTitle: fp.title, gDesc: fp.desc, gTime: hm(fp.start) + '  ·  ' + hm(fp.end),
      gStatus: flive ? 'LIVE' : (fp.end <= NOW ? 'ENDED' : 'UPCOMING'),
      gLiveChipStyle: 'border-radius: 4px; padding: 2px 5px; ' + (flive ? 'border: 1px solid rgba(77,204,255,.6); color: #4DCCFF' : 'border: 1px solid rgba(255,255,255,.22); color: #C9D2E0'),
      gProgressStyle: 'height: 2px; border-radius: 1px; background: #298FFF; width: ' + (flive ? Math.round((NOW - fp.start) / (fp.end - fp.start) * 100) : 0) + '%',
      gRemaining: flive ? (fp.end - NOW) + 'm rem' : (fp.start > NOW ? 'in ' + (fp.start - NOW) + 'm' : ''),
      gPreviewVideo: !!byNum[s.gPlay].video, gPreviewStill: !byNum[s.gPlay].video && !!byNum[s.gPlay].still, gPreviewNone: !byNum[s.gPlay].video && !byNum[s.gPlay].still,
      gStill: byNum[s.gPlay].still || '', gStillFull: fullCh.still || '', gFullVideo: !!fullCh.video, gFullStill: !fullCh.video, gLogo: byNum[s.gPlay].logo, gFullLogo: fullCh.logo, gFullName: fullCh.name, gFullTitle: (fullCh.progs.find(isLiveP) || fullCh.progs[0]).title,
      isGuide: s.mode === 'guide' && s.gScreen !== 'full', isGuideFull: s.mode === 'guide' && s.gScreen === 'full'
    });
    this._rail = railTabs; this._hubRail = hubRailTabs;
    this._guide = { byNum, vis, pick, anchor, gRow, gCol, fp, flive, row, dr, dFocus, drawerRows };


