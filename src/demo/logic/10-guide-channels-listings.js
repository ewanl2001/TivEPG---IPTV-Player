    // GUIDE data: the demo playlist's channels and listings (demo-worker/worker.js SCHEDULES)
    const L = { tour: '/media/demo/logo-tour.png', s1: '/media/demo/logo-sports1.png', s2: '/media/demo/logo-sports2.png', s3: '/media/demo/logo-sports3.png', coffee: '/media/demo/logo-coffee.png', wingit: '/media/demo/logo-wingit.png', testcard: '/media/demo/logo-testcard.png', news: '/media/demo/logo-news.png' };
    const ST = { tour: '/media/demo/ch-tour.jpg', s2: '/media/demo/ch-sports2.jpg', s3: '/media/demo/ch-sports3.jpg', coffee: '/media/demo/ch-coffee.jpg', wingit: '/media/demo/ch-wingit.jpg', testcard: '/media/demo/ch-testcard.jpg' };
    const BL = 'Blender Studio open film, CC BY 4.0.';
    const MATCH = ['Demo League: Riverside v Hillport', 'Live from Riverside Park: Riverside host Hillport in the Demo League.'];
    const chans = [
      { num: 1, name: 'TivEPG Tour', logo: L.tour, still: ST.tour, mins: 30, shows: [['How TivEPG Works', 'A quick tour of TivEPG: the TV guide, the Sports Hub, Multiview and the player.'], ['Sports Hub: Every Fixture, Every Score', 'See how the Sports Hub finds which of your channels is showing each match, with live scores and tables.'], ['The TV Guide, Done Properly', 'Browse what’s on while you watch, set reminders and catch up on missed shows.'], ['Multiview: Several Games at Once', 'Watch up to four channels side by side and switch the sound with a tap.']] },
      { num: 2, name: 'Sports 1', logo: L.s1, video: true, mins: 21, shows: [MATCH] },
      { num: 3, name: 'Sports 2', logo: L.s2, still: ST.s2, mins: 90, shows: [['Demo Basketball: Harbour Hawks v City Lights', 'Live demo basketball. A made-up game on a demo channel.'], ['Courtside', 'Highlights and analysis from the demo season.']] },
      { num: 4, name: 'Sports 3', logo: L.s3, still: ST.s3, mins: 60, shows: [['Sports Tonight', 'The day’s demo sport in one hour.'], ['Classic Matches', 'Great games from the demo archive.'], ['Pre-Match Build-Up', 'Previews of tomorrow’s demo fixtures.']] },
      { num: 5, name: 'Cinema One', logo: L.coffee, still: ST.coffee, mins: 30, shows: [['Coffee Run', 'A caffeine-fuelled sprint through a strange day. ' + BL], ['Coffee Run (Encore)', 'Another chance to see the short film. ' + BL]] },
      { num: 6, name: 'Cinema Two', logo: L.wingit, still: ST.wingit, mins: 30, shows: [['Wing It!', 'A farmyard rocket launch goes wonderfully wrong. ' + BL], ['Wing It! (Encore)', 'Another chance to see the short film. ' + BL]] },
      { num: 7, name: 'Test Card', logo: L.testcard, still: ST.testcard, mins: 60, shows: [['Test Card', 'Colour bars and tone, for checking your picture and sound.']] },
      { num: 8, name: 'Test News HD', logo: L.news, mins: 60, shows: [['World Tonight', 'A demo news programme on a public test stream.'], ['Headlines', 'The demo headlines, on the hour.']] }
    ];
    const NOW = 52, V0 = 30, V1 = 180, PX = 6.15, COL = 246;
    const hm = (m) => { const t = 20 * 60 + m; return String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
    const byNum = {};
    chans.forEach((c) => {
      byNum[c.num] = c; c.progs = [];
      const first = c.mins === 21 ? 1 : 0;
      for (let st = first, i = 0; st < V1; st += c.mins, i++) {
        const en = st + c.mins;
        if (en <= V0) continue;
        const sh = c.shows[i % c.shows.length];
        c.progs.push({ start: st, end: en, title: sh[0], desc: sh[1] });
      }
    });
    const isLiveP = (p) => p.start <= NOW && NOW < p.end;
    const remKey = (c, p) => c.num + '|' + p.start;

    // Categories: the drawer's Favourites / Pinned / Custom Categories / per-playlist sections
    const favNums = Object.keys(s.favs).filter((k) => s.favs[k]).map(Number).sort((a, b) => a - b);
    const cats = {
      fav: { title: 'Favourites', head: 'Favourites', nums: favNums },
      pinSports: { title: 'Sports', head: 'Pinned | Sports', nums: [2, 3, 4], pinned: true },
      matchday: { title: 'Match Day', head: 'Custom | Match Day', nums: [2, 3, 4, 8] },
      movienight: { title: 'Movie Night', head: 'Custom | Movie Night', nums: [5, 6] },
      all: { title: 'All', head: 'Demo Playlist | All', nums: [1, 2, 3, 4, 5, 6, 7, 8] },
      tivepg: { title: 'TivEPG', head: 'Demo Playlist | TivEPG', nums: [1] },
      sports: { title: 'Sports', head: 'Demo Playlist | Sports', nums: [2, 3, 4], pinned: true },
      movies: { title: 'Movies', head: 'Demo Playlist | Movies', nums: [5, 6] },
      test: { title: 'Test Channels', head: 'Demo Playlist | Test Channels', nums: [7, 8] }
    };
    const cat = cats[s.gCat] && cats[s.gCat].nums.length ? cats[s.gCat] : cats.all;
    const vis = cat.nums.map((n) => byNum[n]);
    const gRow = Math.min(s.gRow, vis.length - 1), row = vis[gRow];
    const pick = (r, t) => { const ps = vis[r].progs; const k = ps.findIndex((p) => p.start <= t && t < p.end); return k < 0 ? 0 : k; };
    const gCol = s.gCol == null ? pick(gRow, NOW) : Math.min(s.gCol, row.progs.length - 1);
    const fp = row.progs[gCol];
    const anchor = isLiveP(fp) ? NOW : Math.max(fp.start, V0) + 1;
    const off = Math.max(0, Math.min(gRow - 2, vis.length - 5));
    const inGrid = s.mode === 'guide' && !s.drawer && !s.panel;
    const gRows = vis.map((c, r) => ({
      num: c.num, name: c.name, logo: c.logo,
      favStyle: s.favs[c.num] ? 'color: #EDC76E; font-size: 9px' : 'display: none',
      chStyle: 'position: absolute; left: 0; top: 0; width: 246px; height: 61px; padding: 0 11px; box-sizing: border-box; display: flex; align-items: center; gap: 9px; border-right: 1px solid rgba(255,255,255,.05); ' + (r === gRow && s.mode === 'guide' ? 'background: rgba(77,204,255,.10);' : ''),
      cells: c.progs.map((p, k) => {
        const a = Math.max(p.start, V0), b = Math.min(p.end, V1);
        const on = r === gRow && k === gCol && !s.drawer;
        const live = isLiveP(p), ended = p.end <= NOW;
        const reminded = !!s.reminders[remKey(c, p)];
        const bg = live ? 'linear-gradient(#298FFF, #0F61F5 55%, #0D42D1)' : ended ? 'linear-gradient(rgba(22,25,34,.92), rgba(13,15,22,.95))' : 'linear-gradient(rgba(35,43,61,.94), rgba(22,27,41,.96))';
        const pct = live ? Math.round((NOW - p.start) / (p.end - p.start) * 100) : 0;
        return {
          title: p.title, time: hm(p.start) + ' – ' + hm(p.end), aria: c.name + ': ' + p.title + ', ' + hm(p.start),
          bellStyle: reminded ? 'color: #EDC76E; margin-right: 4px' : 'display: none',
          go: () => self.guideSelect(c.num, k, r),
          style: 'position: absolute; top: 3px; height: 55px; left: ' + (COL + (a - V0) * PX + 2.5) + 'px; width: ' + Math.max(8, (b - a) * PX - 5) + 'px; box-sizing: border-box; padding: 8px 10px 0; border-radius: 7px; overflow: hidden; background: ' + bg + '; color: ' + (ended ? '#7D879A' : '#FFFFFF') + '; ' + (on ? 'border: 2.5px solid rgba(255,255,255,.95); transform: scale(1.03); z-index: 3; box-shadow: 0 10px 24px rgba(0,0,0,.6);' : reminded ? 'border: 1.5px solid rgba(237,199,110,.85);' : 'border: 1px solid rgba(255,255,255,.07);'),
          barStyle: live ? 'position: absolute; left: 10px; right: 10px; bottom: 6px; height: 3px; border-radius: 1.5px; background: rgba(255,255,255,.2)' : 'display: none',
          fillStyle: 'display: block; height: 3px; border-radius: 1.5px; background: rgba(51,204,255,.8); width: ' + pct + '%'
        };
      })
    }));
    const gTicks = [30, 60, 90, 120, 150].map((m) => ({ label: hm(m), color: m === 30 ? '#4DCCFF' : '#FFFFFF', style: 'position: absolute; top: 15px; left: ' + (COL + (m - V0) * PX + 6) + 'px; border-left: 1px solid rgba(255,255,255,.18); padding-left: 6px; height: 29px' }));
    const flive = isLiveP(fp);

