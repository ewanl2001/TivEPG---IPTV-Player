  go(screen, extra) { this.setState(Object.assign({ screen, focus: 0, note: '' }, extra || {})); }
  renderVals() {
    const s = this.state;
    const crest = { riv: '/media/demo/riverside.png', hil: '/media/demo/hillport.png', kin: '/media/demo/kingsmere.png', nor: '/media/demo/northbank.png', oak: '/media/demo/oakvale.png', eas: '/media/demo/eastfield.png' };
    const score = s.goal ? '1–0' : '0–0';
    const clockMin = s.goal ? '18′' : '17′';
    const focusStyle = (on, base) => base + (on ? 'transform: scale(1.035); background: #D8E3E8; color: #0B1418; box-shadow: 0 18px 40px rgba(0,0,0,.55);' : '');
    const self = this;
    const mk = (i, act) => ({ go: act, focus: () => self.state.focus !== i && self.setState({ focus: i }) });

