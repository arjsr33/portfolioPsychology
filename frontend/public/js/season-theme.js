(function () {
  const DISPLAY_SEASONS = ['winter', 'spring', 'summer', 'autumn', 'christmas', 'new-year'];
  const SEASONS = [...DISPLAY_SEASONS, 'holiday'];
  const EFFECTS_ROOT_ID = 'portfolio-season-effects';
  const BALLOON_COLORS = ['#d1495b', '#1f8a70', '#f4c95d', '#7ed7f7', '#8b5fbf', '#f08c55'];
  const SEASON_SELECT_CLASS = 'nav-season-select';

  const normalizeSeason = (season) => (season === 'holiday' ? 'christmas' : season);

  const seasonLabel = (season) =>
    ({
      winter: 'Winter',
      spring: 'Spring',
      summer: 'Summer',
      autumn: 'Autumn',
      christmas: 'Christmas',
      'new-year': 'New Year',
      holiday: 'Christmas'
    })[season] || 'Spring';

  const syncSeasonControls = (season) => {
    document.querySelectorAll(`.${SEASON_SELECT_CLASS}`).forEach((select) => {
      select.value = normalizeSeason(season);
    });

    document.querySelectorAll('[data-nav-season-current]').forEach((element) => {
      element.textContent = seasonLabel(season);
    });
  };

  const createSeasonControl = () => {
    const navContainer = document.querySelector('.nav-container');
    const navActions = navContainer?.querySelector('.nav-actions');
    const controlHost = navActions || navContainer;

    if (!controlHost || navContainer.querySelector('[data-season-control]')) {
      syncSeasonControls(window.__PORTFOLIO_SEASON__ || resolveSeason());
      return;
    }

    const control = document.createElement('div');
    control.className = 'nav-season-control';
    control.dataset.seasonControl = '';

    const label = document.createElement('label');
    label.className = 'nav-season-label';
    label.htmlFor = 'site-season-select';

    const labelText = document.createElement('span');
    labelText.textContent = 'Seasonal theme:';

    const active = document.createElement('span');
    active.className = 'nav-season-current';
    active.dataset.navSeasonCurrent = '';

    const select = document.createElement('select');
    select.id = 'site-season-select';
    select.className = SEASON_SELECT_CLASS;
    select.setAttribute('aria-label', 'Select seasonal theme');

    DISPLAY_SEASONS.forEach((season) => {
      const option = document.createElement('option');
      option.value = season;
      option.textContent = seasonLabel(season);
      select.append(option);
    });

    select.addEventListener('change', () => {
      window.__setPortfolioSeason?.(select.value);
    });

    label.append(labelText, active);
    control.append(label, select);
    controlHost.append(control);
    syncSeasonControls(window.__PORTFOLIO_SEASON__ || resolveSeason());
  };

  const randomBetween = (min, max) => Math.random() * (max - min) + min;
  const randomInt = (min, max) => Math.floor(randomBetween(min, max + 1));

  const removeSeasonEffects = () => {
    document.getElementById(EFFECTS_ROOT_ID)?.remove();
  };

  const createSnowflake = () => {
    const flake = document.createElement('span');
    const size = randomBetween(4, 10);

    flake.className = 'portfolio-season-snowflake';
    flake.style.left = `${randomBetween(-4, 102).toFixed(2)}%`;
    flake.style.width = `${size.toFixed(2)}px`;
    flake.style.height = `${size.toFixed(2)}px`;
    flake.style.animationDuration = `${randomBetween(9, 18).toFixed(2)}s`;
    flake.style.animationDelay = `${-randomBetween(0, 18).toFixed(2)}s`;
    flake.style.setProperty('--snow-scale', randomBetween(0.65, 1.45).toFixed(2));
    flake.style.setProperty('--snow-drift', `${randomBetween(-10, 10).toFixed(2)}vw`);
    flake.style.setProperty('--snow-opacity', randomBetween(0.38, 0.9).toFixed(2));
    return flake;
  };

  const jumpBalloon = (balloon) => {
    balloon.classList.remove('is-jumping');
    void balloon.offsetWidth;

    balloon.style.setProperty('--jump-peak', `-${randomInt(52, 92)}px`);
    balloon.style.setProperty('--jump-settle', `-${randomInt(20, 38)}px`);
    balloon.classList.add('is-jumping');

    window.setTimeout(() => {
      balloon.classList.remove('is-jumping');
    }, 960);
  };

  const createBalloon = (index) => {
    const balloon = document.createElement('button');
    const knot = document.createElement('span');
    const color = BALLOON_COLORS[index % BALLOON_COLORS.length];
    const side = index % 2 === 0 ? randomBetween(4, 18) : randomBetween(78, 92);

    balloon.type = 'button';
    balloon.className = 'portfolio-season-balloon';
    balloon.setAttribute('aria-label', 'Celebrate the new year');
    balloon.tabIndex = -1;
    balloon.style.left = `${side.toFixed(2)}%`;
    balloon.style.bottom = `${randomBetween(6, 18).toFixed(2)}vh`;
    balloon.style.width = `${randomBetween(38, 62).toFixed(2)}px`;
    balloon.style.height = `${randomBetween(62, 92).toFixed(2)}px`;
    balloon.style.animationDuration = `${randomBetween(4.5, 7.5).toFixed(2)}s, 0.95s`;
    balloon.style.animationDelay = `${-randomBetween(0, 6).toFixed(2)}s, 0s`;
    balloon.style.setProperty('--balloon-color', color);
    balloon.style.setProperty('--balloon-shadow', color);
    balloon.style.setProperty('--float-drift', `${randomBetween(-10, 10).toFixed(2)}px`);
    knot.className = 'portfolio-season-balloon-knot';
    balloon.append(knot);

    balloon.addEventListener('click', () => {
      jumpBalloon(balloon);
    });

    return balloon;
  };

  const applySeasonEffects = (season) => {
    if (typeof document === 'undefined' || !document.body) {
      return;
    }

    removeSeasonEffects();

    if (!['christmas', 'new-year'].includes(season)) {
      return;
    }

    const root = document.createElement('div');
    const snowLayer = document.createElement('div');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const compactViewport = window.matchMedia?.('(max-width: 768px)').matches;
    const snowCount = compactViewport ? 18 : 34;

    root.id = EFFECTS_ROOT_ID;
    root.className = 'portfolio-season-effects';
    root.dataset.seasonEffects = season;
    root.setAttribute('aria-hidden', 'true');

    snowLayer.className = 'portfolio-season-snow-layer';
    for (let index = 0; index < snowCount; index += 1) {
      snowLayer.append(createSnowflake());
    }

    root.append(snowLayer);

    if (season === 'new-year' && !reducedMotion) {
      const balloonLayer = document.createElement('div');
      const balloonCount = compactViewport ? 4 : 6;

      balloonLayer.className = 'portfolio-season-balloon-layer';
      balloonLayer.setAttribute('aria-hidden', 'false');

      for (let index = 0; index < balloonCount; index += 1) {
        balloonLayer.append(createBalloon(index));
      }

      root.append(balloonLayer);
    }

    document.body.append(root);
  };

  const resolveSeason = () => {
    const params = new URLSearchParams(window.location.search);
    const querySeason = normalizeSeason(params.get('season'));
    if (DISPLAY_SEASONS.includes(querySeason)) {
      return querySeason;
    }

    try {
      const storedSeason = normalizeSeason(window.localStorage.getItem('portfolio-season'));
      if (DISPLAY_SEASONS.includes(storedSeason)) {
        return storedSeason;
      }
    } catch (error) {
      console.warn('Season storage unavailable:', error);
    }

    const currentDate = new Date();
    const month = currentDate.getMonth() + 1;
    const day = currentDate.getDate();

    if (month === 12 && day >= 20) return 'christmas';
    if (month === 1 && day <= 7) return 'new-year';
    if (month === 12 || month <= 2) return 'winter';
    if (month <= 5) return 'spring';
    if (month <= 8) return 'summer';
    return 'autumn';
  };

  const applySeason = (inputSeason) => {
    const season = normalizeSeason(inputSeason);
    document.documentElement.dataset.season = season;
    document.body?.setAttribute('data-season', season);

    const seasonText = `${seasonLabel(season)} season`;
    document.querySelectorAll('[data-season-label]').forEach((element) => {
      element.textContent = seasonText;
    });

    const themeColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--season-theme-color')
      .trim();
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta && themeColor) {
      themeColorMeta.setAttribute('content', themeColor);
    }

    applySeasonEffects(season);

    window.__PORTFOLIO_SEASON__ = season;
    syncSeasonControls(season);
    window.dispatchEvent(new window.CustomEvent('portfolio-season-change', { detail: { season } }));
    return season;
  };

  const season = resolveSeason();
  applySeason(season);

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        applySeason(resolveSeason());
        createSeasonControl();
      },
      { once: true }
    );
  } else {
    createSeasonControl();
  }

  window.__setPortfolioSeason = (nextSeason) => {
    const normalizedSeason = normalizeSeason(nextSeason);
    if (!DISPLAY_SEASONS.includes(normalizedSeason)) {
      return false;
    }

    try {
      window.localStorage.setItem('portfolio-season', normalizedSeason);
    } catch (error) {
      console.warn('Season storage unavailable:', error);
    }

    applySeason(normalizedSeason);
    return true;
  };

  window.__clearPortfolioSeason = () => {
    try {
      window.localStorage.removeItem('portfolio-season');
    } catch (error) {
      console.warn('Season storage unavailable:', error);
    }

    applySeason(resolveSeason());
  };
})();
