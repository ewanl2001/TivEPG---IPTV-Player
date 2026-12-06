  guideWatch(num) {
    this.setState({ gScreen: 'full', gFull: num, gPlay: num, panel: null, drawer: false, railOpen: false, note: '' });
  }
  guideSelect(num, k, r) {
    const g = this._guide; if (!g) return;
    const ch = g.byNum[num], p = ch.progs[k], live = p.start <= 52 && 52 < p.end;
    const base = { gRow: r, gCol: k, drawer: false, railOpen: false };
    if (!live) { this.setState(Object.assign(base, { panel: { num, k }, pFocus: 0, note: '' })); return; }
    if (this.state.gPlay === num) { this.setState(base); this.guideWatch(num); return; }
    this.setState(Object.assign(base, { gPlay: num, note: 'Now playing ' + ch.name + '. Select it again for full screen.' }));
  }
  guideOpen() {
    const g = this._guide; if (!g) return;
    this.guideSelect(g.row.num, g.row.progs.indexOf(g.fp), g.gRow);
  }
  canBack() {
    const s = this.state;
    if (s.mode === 'guide') return s.gScreen === 'full' || !!s.panel || s.railOpen || s.drawer;
    return s.hubRail || s.screen !== 'hub';
  }
  goBack() {
    const s = this.state;
    if (s.mode === 'guide') {
      if (s.gScreen === 'full') this.setState({ gScreen: 'grid', note: '' });
      else if (s.panel) this.setState({ panel: null, note: '' });
      else if (s.railOpen) this.setState({ railOpen: false, drawer: true, note: '' });
      else if (s.drawer) this.setState({ drawer: false, note: '' });
      return;
    }
    if (s.hubRail) { this.setState({ hubRail: false, note: '' }); return; }
    const back = { match: 'hub', watch: 'match', end: 'hub' }[s.screen];
    if (back) this.go(back);
  }
  guideKey(e) {
    const k0 = e.key, s = this.state, g = this._guide; if (!g) return;
    const nav = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Escape', 'Backspace'];
    if (!nav.includes(k0)) return;
    e.preventDefault();
    if (s.gScreen === 'full') { if (k0 !== 'ArrowUp' && k0 !== 'ArrowDown') this.setState({ gScreen: 'grid', note: '' }); return; }
    if (s.panel) {
      const p = this._panel; if (!p) return;
      if (k0 === 'Escape' || k0 === 'Backspace') this.goBack();
      else if (k0 === 'ArrowRight') this.setState({ pFocus: Math.min(p.total - 1, p.pf + 1) });
      else if (k0 === 'ArrowLeft') this.setState({ pFocus: Math.max(0, p.pf - 1) });
      else if (k0 === 'ArrowDown') { if (p.pf < p.nb && p.total > p.nb) this.setState({ pFocus: p.nb }); }
      else if (k0 === 'ArrowUp') { if (p.pf >= p.nb) this.setState({ pFocus: 0 }); }
      else p.acts[p.pf] && p.acts[p.pf]();
      return;
    }
    if (s.railOpen) {
      if (k0 === 'ArrowDown') this.setState({ rFocus: Math.min(5, s.rFocus + 1), note: '' });
      else if (k0 === 'ArrowUp') this.setState({ rFocus: Math.max(0, s.rFocus - 1), note: '' });
      else if (k0 === 'ArrowRight') this.setState({ railOpen: false, drawer: true, note: '' });
      else if (k0 === 'Escape' || k0 === 'Backspace') this.goBack();
      else if (k0 === 'Enter' || k0 === ' ') { const t = this._rail[s.rFocus]; t && t.go(); }
      return;
    }
    if (s.drawer) {
      const n = g.dr.length;
      if (k0 === 'ArrowLeft') { this.setState({ railOpen: true, rFocus: 1, note: '' }); return; }
      if (k0 === 'ArrowDown') this.setState({ dFocus: Math.min(n - 1, g.dFocus + 1), note: '' });
      else if (k0 === 'ArrowUp') this.setState({ dFocus: Math.max(0, g.dFocus - 1), note: '' });
      else if (k0 === 'ArrowRight' || k0 === 'Escape' || k0 === 'Backspace') this.setState({ drawer: false, note: '' });
      else if (k0 === 'Enter' || k0 === ' ') g.drawerRows[g.dFocus].go();
      return;
    }
    if (k0 === 'ArrowDown' || k0 === 'ArrowUp') { const r = Math.max(0, Math.min(g.vis.length - 1, g.gRow + (k0 === 'ArrowDown' ? 1 : -1))); this.setState({ gRow: r, gCol: g.pick(r, g.anchor), note: '' }); }
    else if (k0 === 'ArrowRight') { this.setState({ gCol: Math.min(g.row.progs.length - 1, g.gCol + 1), note: '' }); }
    else if (k0 === 'ArrowLeft') { if (g.gCol === 0 || g.row.progs[g.gCol - 1].end <= 30) this.setState({ drawer: true, dFocus: Math.max(0, g.dr.findIndex((d) => d.id === s.gCat)), note: '' }); else this.setState({ gCol: g.gCol - 1, note: '' }); }
    else if (k0 === 'Enter' || k0 === ' ') this.guideOpen();
  }
