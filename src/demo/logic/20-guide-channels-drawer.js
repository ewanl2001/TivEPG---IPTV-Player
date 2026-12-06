    // DRAWER rows: CollectionCategoryListView (LayoutConstants tvOS x0.6146)
    const dr = [{ t: 'item', id: 'fav', icon: '♥' }];
    dr.push({ t: 'head', id: 'pinned', title: 'Pinned' });
    if (s.gExp.pinned) dr.push({ t: 'item', id: 'pinSports', indent: true });
    dr.push({ t: 'head', id: 'custom', title: 'Custom Categories' });
    if (s.gExp.custom) dr.push({ t: 'action', id: 'create', title: 'Create New Category' }, { t: 'item', id: 'matchday', indent: true }, { t: 'item', id: 'movienight', indent: true });
    dr.push({ t: 'head', id: 'demo', title: 'Demo Playlist' });
    if (s.gExp.demo) ['all', 'tivepg', 'sports', 'movies', 'test'].forEach((id) => dr.push({ t: 'item', id, indent: true }));
    dr.push({ t: 'head', id: 'yours', title: 'Your Playlist' });
    if (s.gExp.yours) dr.push({ t: 'action', id: 'addyours', title: 'Add yours after download' });
    const dFocus = Math.min(s.dFocus, dr.length - 1);
    const drawerRows = dr.map((d, i) => {
      const f = s.drawer && i === dFocus;
      const act = () => {
        if (d.t === 'head') self.setState({ dFocus: i, gExp: Object.assign({}, self.state.gExp, { [d.id]: !self.state.gExp[d.id] }), note: '' });
        else if (d.t === 'action') self.setState({ dFocus: i, note: d.id === 'create' ? 'In the app you name it, then pick channels from any of your playlists.' : 'Add your Xtream Codes or M3U playlist and its categories appear here.' });
        else if (d.id === 'fav' && !favNums.length) self.setState({ dFocus: i, note: 'No favourites yet. Open a programme and choose Add to Favourites.' });
        else self.setState({ gCat: d.id, gRow: 0, gCol: null, drawer: false, railOpen: false, note: '' });
      };
      const base = 'display: flex; align-items: center; gap: 9px; width: 100%; box-sizing: border-box; border: 0; border-radius: 7px; cursor: pointer; text-align: left; font-family: -apple-system, Inter, sans-serif; transition: transform .15s, background .15s; ';
      if (d.t === 'head') return { go: act, title: d.title, icon: '', pin: false, chev: true, chevStyle: 'margin-left: auto; font-size: 14px; display: inline-block; transition: transform .2s; transform: rotate(' + (s.gExp[d.id] ? 90 : 0) + 'deg); color: ' + (f ? '#000' : '#A8A8AE'),
        style: base + 'height: 49px; padding: 0 12px; font-size: 19px; font-weight: 800; ' + (f ? 'background: #fff; color: #000; transform: scale(1.04);' : 'background: rgba(255,255,255,.15); color: #fff;'), pinStyle: 'display: none', iconStyle: 'display: none' };
      if (d.t === 'action') return { go: act, title: d.title, icon: '⊕', chevStyle: 'display: none', pinStyle: 'display: none', iconStyle: 'font-size: 20px; line-height: 1',
        style: base + 'height: 43px; padding: 0 12px 0 18px; font-size: 15.5px; font-weight: 500; ' + (f ? 'background: #30D158; color: #000; transform: scale(1.04);' : 'background: rgba(0,255,0,.15); color: #30D158;') };
      const c = cats[d.id], sel = s.gCat === d.id;
      return { go: act, title: c.title + (d.id === 'fav' ? '  (' + favNums.length + ')' : ''), icon: d.icon || '', chevStyle: 'display: none', iconStyle: d.icon ? 'color: ' + (f ? '#000' : '#EDC76E') : 'display: none',
        pinStyle: c.pinned ? 'margin-left: auto; font-size: 12px; color: ' + (f ? '#000' : '#FFD60A') : 'display: none',
        style: base + 'height: 43px; padding: 0 12px 0 ' + (d.indent ? 30 : 12) + 'px; font-size: 17px; font-weight: 500; ' + (f ? 'background: #fff; color: #000; transform: scale(1.05); box-shadow: 0 5px 12px rgba(0,0,0,.3);' : sel ? 'background: rgba(51,204,255,.3); color: #fff;' : 'background: transparent; color: rgba(235,235,245,.6);') };
    });
    const dOff = Math.max(0, Math.min(dFocus * 48 - 140, dr.length * 48 - 330));

