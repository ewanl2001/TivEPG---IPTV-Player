    // MATCH: FixtureChannelGroupCard + FixtureListButtonStyle (FCLMetrics tvOS x0.6146)
    const ch = [
      { name: 'Sports 1', sub: '2 sources', logo: '/media/demo/logo-sports1.png', act: () => self.go('watch', { goal: false, replay: false, replayDone: false }) }
    ];
    const channels = ch.map((c, i) => {
      const on = s.screen === 'match' && s.focus === i;
      return Object.assign({}, c, mk(i, c.act), {
        style: 'position: relative; display: flex; align-items: center; gap: 11px; width: 100%; padding: 9px 11px; border-radius: 11px; ' + (on
          ? 'background: #ECEAE7; color: #08090C; border: 1px solid transparent; transform: scale(1.02); box-shadow: 0 5px 9px rgba(0,0,0,.35);'
          : 'background: linear-gradient(rgba(230,184,74,.07), rgba(230,184,74,.07)), rgba(236,234,231,.07); color: #ECEAE7; border: 1px solid rgba(204,56,56,.7);'),
        railStyle: 'position: absolute; left: 0; top: 9px; bottom: 9px; width: 2.5px; border-radius: 2px; background: #CC3838',
        subStyle: 'font-weight: 600; letter-spacing: 0; font-size: 10px; color: ' + (on ? '#3B3F47' : '#8B909C'),
        chipStyle: 'margin-left: 3px; border-radius: 3px; padding: 1px 5px; font-size: 8.5px; letter-spacing: 0; ' + (on ? 'background: rgba(8,9,12,.12)' : 'background: rgba(236,234,231,.12)'),
        watchStyle: 'display: flex; align-items: center; gap: 3px; background: #CC3838; color: #fff; border-radius: 999px; padding: 2.4px 5.6px; font-size: 8px; font-weight: 800; letter-spacing: .5px',
        chevStyle: 'width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; ' + (on ? 'background: rgba(8,9,12,.1); color: #08090C' : 'background: rgba(236,234,231,.12); color: #B8BDC7')
      });
    });
    const hillRows = [[['1','Kerr']], [['2','Hughes'],['5','Drake'],['4','Irving'],['3','Lowe']], [['6','Knight'],['8','Young']], [['7','Ellis'],['10','Bishop'],['11','Jones']], [['9','Price']]];
    const rivRows = [[['9','Dawson']], [['11','Turner'],['10','Carter'],['7','Osei']], [['8','Grant'],['4','Moss']], [['3','Bell'],['6','Walsh'],['5','Shaw'],['2','Reid']], [['1','Ashby']]];
    const xs = { 1: [50], 2: [27, 73], 3: [18, 50, 82], 4: [13, 38, 62, 87] };
    const pitch = [];
    const place = (rows, ys, col, col2) => rows.forEach((row, r) => row.forEach(([num, name], k) => pitch.push({
      num, name,
      pos: 'position: absolute; left: ' + xs[row.length][k] + '%; top: ' + ys[r] + '%; transform: translate(-50%, -12px); display: flex; flex-direction: column; align-items: center; gap: 2px',
      dot: 'width: 23px; height: 23px; border-radius: 50%; background: linear-gradient(' + col + ', ' + col2 + '); border: 1.5px solid rgba(0,0,0,.35); box-sizing: border-box; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; box-shadow: 0 2px 4px rgba(0,0,0,.45)'
    })));
    place(hillRows, [7, 16, 25, 34, 43], '#D73A49', 'rgba(215,58,73,.78)');
    place(rivRows, [57, 66, 75, 84, 93], '#1F6FEB', 'rgba(31,111,235,.78)');
    const benchHome = [['14','Fletcher'],['17','Price'],['19','Quinn'],['13','Hale'],['15','Lane'],['16','Cole'],['18','Frost']].map(([n, name]) => ({ n, name }));
    const benchAway = [['14','Vance'],['12','Frost'],['16','Walsh'],['13','Shaw'],['15','Carter'],['17','Nash'],['18','Lane']].map(([n, name]) => ({ n, name }));

