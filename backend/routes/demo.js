// fullstack-psychology/backend/routes/demo.js - Demo Routes with Psychology Colors
import express from 'express';
import { asyncHandler } from '../middleware/errors.js';
import { checkDatabaseHealth, getDatabaseStats } from '../config/database.js';
import Session from '../models/Session.js';
import Consciousness from '../models/Consciousness.js';
import PsychologyTest from '../models/PsychologyTest.js';
import logger from '../utils/logger.js';

const router = express.Router();

const sanitizeSessionSample = (session) => {
    if (!session) {
        return null;
    }

    const source = typeof session.toJSON === 'function' ? session.toJSON() : session;

    return {
        sessionId: source.sessionId,
        status: source.status,
        createdAt: source.createdAt,
        totalTests: source.totalTests,
        avgPerformance: source.avgPerformance,
        interactions: source.interactions,
        mentalBalance: source.mentalBalance
    };
};

const sanitizeConsciousnessSample = (entry) => {
    if (!entry) {
        return null;
    }

    const source = typeof entry.toJSON === 'function' ? entry.toJSON() : entry;

    return {
        sessionId: source.sessionId,
        timestamp: source.timestamp,
        emotionalState: source.emotionalState,
        cognitiveLoad: source.cognitiveLoad,
        attentionLevel: source.attentionLevel,
        mentalBalance: source.mentalBalance,
        dominantBrainwave: source.dominantBrainwave
    };
};

const sanitizePsychologyTestSample = (test) => {
    if (!test) {
        return null;
    }

    const source = typeof test.toJSON === 'function' ? test.toJSON() : test;

    return {
        sessionId: source.sessionId,
        testType: source.testType,
        accuracy: source.accuracy,
        difficulty: source.difficulty,
        completionTime: source.completionTime,
        performanceScore: source.performanceScore,
        timestamp: source.timestamp
    };
};

const demoSeasonalStyles = `
        .portfolio-season-effects {
            position: fixed;
            inset: 0;
            overflow: hidden;
            pointer-events: none;
            z-index: 35;
        }

        .portfolio-season-snow-layer,
        .portfolio-season-balloon-layer {
            position: absolute;
            inset: 0;
        }

        .portfolio-season-snowflake {
            position: absolute;
            top: -14vh;
            border-radius: 999px;
            background: rgba(250, 253, 255, 0.9);
            opacity: 0;
            box-shadow: 0 0 16px rgba(255, 255, 255, 0.45);
            filter: blur(0.3px);
            animation-name: portfolioSnowfall;
            animation-timing-function: linear;
            animation-iteration-count: infinite;
        }

        .portfolio-season-balloon {
            position: absolute;
            background: transparent;
            border: none;
            padding: 0;
            pointer-events: auto;
            cursor: pointer;
            animation-name: portfolioBalloonFloat;
            animation-timing-function: ease-in-out;
            animation-iteration-count: infinite;
        }

        .portfolio-season-balloon::before {
            content: '';
            position: absolute;
            inset: 0 0 14px;
            border-radius: 54% 54% 48% 48%;
            background:
                radial-gradient(circle at 30% 22%, rgba(255, 255, 255, 0.45), transparent 28%),
                var(--balloon-color, #F4C95D);
            box-shadow:
                inset -10px -16px 18px rgba(0, 0, 0, 0.15),
                0 18px 32px rgba(0, 0, 0, 0.18);
        }

        .portfolio-season-balloon::after {
            content: '';
            position: absolute;
            left: 50%;
            bottom: -26px;
            width: 2px;
            height: 28px;
            background: rgba(248, 251, 255, 0.35);
            transform: translateX(-50%);
        }

        .portfolio-season-balloon-knot {
            position: absolute;
            left: 50%;
            bottom: 9px;
            width: 10px;
            height: 10px;
            border-radius: 3px;
            transform: translateX(-50%) rotate(45deg);
            background: var(--balloon-shadow, rgba(0, 0, 0, 0.24));
        }

        .portfolio-season-balloon.is-jumping {
            animation-name: portfolioBalloonFloat, portfolioBalloonJump;
            animation-timing-function: ease-in-out, cubic-bezier(0.25, 0.9, 0.3, 1.22);
            animation-iteration-count: infinite, 1;
        }

        body[data-season='christmas'] .hero h1,
        body[data-season='christmas'] .header h1 {
            background: linear-gradient(45deg, #C6454F, #1F8A70, #F4C95D);
            background-clip: text;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        body[data-season='new-year'] .hero h1,
        body[data-season='new-year'] .header h1 {
            background: linear-gradient(45deg, #DCE8FF, #7ED7F7, #F4E6A9);
            background-clip: text;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        @keyframes portfolioSnowfall {
            0% {
                transform: translate3d(0, -14vh, 0) scale(var(--snow-scale, 1));
                opacity: 0;
            }

            12% {
                opacity: var(--snow-opacity, 0.82);
            }

            100% {
                transform: translate3d(var(--snow-drift, 0vw), 112vh, 0) scale(var(--snow-scale, 1));
                opacity: 0;
            }
        }

        @keyframes portfolioBalloonFloat {
            0%,
            100% {
                transform: translate3d(0, 0, 0) rotate(-2deg);
            }

            50% {
                transform: translate3d(var(--float-drift, 8px), -14px, 0) rotate(2deg);
            }
        }

        @keyframes portfolioBalloonJump {
            0% {
                transform: translate3d(0, 0, 0) scale(1);
            }

            30% {
                transform: translate3d(0, var(--jump-peak, -68px), 0) scale(1.06);
            }

            58% {
                transform: translate3d(0, var(--jump-settle, -30px), 0) scale(0.99);
            }

            100% {
                transform: translate3d(0, 0, 0) scale(1);
            }
        }

        @media (max-width: 768px) {
            .portfolio-season-balloon:nth-child(n + 5) {
                display: none;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .portfolio-season-snowflake,
            .portfolio-season-balloon,
            .portfolio-season-balloon.is-jumping {
                animation: none !important;
                transform: none !important;
            }

            .portfolio-season-snowflake {
                opacity: 0.7;
            }
        }
`;

const demoSeasonalScript = `
        (function () {
            const EFFECTS_ROOT_ID = 'portfolio-season-effects';
            const BALLOON_COLORS = ['#D1495B', '#1F8A70', '#F4C95D', '#7ED7F7', '#8B5FBF', '#F08C55'];

            const normalizeSeason = (season) => season === 'holiday' ? 'christmas' : season;
            const randomBetween = (min, max) => Math.random() * (max - min) + min;
            const randomInt = (min, max) => Math.floor(randomBetween(min, max + 1));

            const removeEffects = () => {
                const existing = document.getElementById(EFFECTS_ROOT_ID);
                if (existing) {
                    existing.remove();
                }
            };

            const createSnowflake = () => {
                const flake = document.createElement('span');
                const size = randomBetween(4, 10);

                flake.className = 'portfolio-season-snowflake';
                flake.style.left = randomBetween(-4, 102).toFixed(2) + '%';
                flake.style.width = size.toFixed(2) + 'px';
                flake.style.height = size.toFixed(2) + 'px';
                flake.style.animationDuration = randomBetween(9, 18).toFixed(2) + 's';
                flake.style.animationDelay = '-' + randomBetween(0, 18).toFixed(2) + 's';
                flake.style.setProperty('--snow-scale', randomBetween(0.65, 1.45).toFixed(2));
                flake.style.setProperty('--snow-drift', randomBetween(-10, 10).toFixed(2) + 'vw');
                flake.style.setProperty('--snow-opacity', randomBetween(0.38, 0.9).toFixed(2));
                return flake;
            };

            const jumpBalloon = (balloon) => {
                balloon.classList.remove('is-jumping');
                void balloon.offsetWidth;
                balloon.style.setProperty('--jump-peak', '-' + randomInt(52, 92) + 'px');
                balloon.style.setProperty('--jump-settle', '-' + randomInt(20, 38) + 'px');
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
                balloon.style.left = side.toFixed(2) + '%';
                balloon.style.bottom = randomBetween(6, 18).toFixed(2) + 'vh';
                balloon.style.width = randomBetween(38, 62).toFixed(2) + 'px';
                balloon.style.height = randomBetween(62, 92).toFixed(2) + 'px';
                balloon.style.animationDuration = randomBetween(4.5, 7.5).toFixed(2) + 's, 0.95s';
                balloon.style.animationDelay = '-' + randomBetween(0, 6).toFixed(2) + 's, 0s';
                balloon.style.setProperty('--balloon-color', color);
                balloon.style.setProperty('--balloon-shadow', color);
                balloon.style.setProperty('--float-drift', randomBetween(-10, 10).toFixed(2) + 'px');

                knot.className = 'portfolio-season-balloon-knot';
                balloon.append(knot);

                balloon.addEventListener('click', () => {
                    jumpBalloon(balloon);
                });

                return balloon;
            };

            const applyEffects = (season) => {
                if (!document.body) {
                    return;
                }

                removeEffects();

                if (season !== 'christmas' && season !== 'new-year') {
                    return;
                }

                const root = document.createElement('div');
                const snowLayer = document.createElement('div');
                const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                const compactViewport = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
                const snowCount = compactViewport ? 18 : 34;

                root.id = EFFECTS_ROOT_ID;
                root.className = 'portfolio-season-effects';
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

                if (querySeason === 'christmas' || querySeason === 'new-year') {
                    return querySeason;
                }

                try {
                    const storedSeason = normalizeSeason(window.localStorage.getItem('portfolio-season'));
                    if (storedSeason === 'christmas' || storedSeason === 'new-year') {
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
                return 'winter';
            };

            const applySeason = (season) => {
                document.documentElement.dataset.season = season;
                if (document.body) {
                    document.body.dataset.season = season;
                }
                applyEffects(season);
            };

            window.__setPortfolioSeason = (nextSeason) => {
                const normalizedSeason = normalizeSeason(nextSeason);
                if (normalizedSeason !== 'christmas' && normalizedSeason !== 'new-year') {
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

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => applySeason(resolveSeason()), { once: true });
            } else {
                applySeason(resolveSeason());
            }
        })();
`;

// GET /demo - Main demo page with psychology color scheme
router.get('/', (req, res) => {
    const demoHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Psychology Backend Demo - Node.js + MongoDB Showcase</title>
    <style nonce="${res.locals.cspNonce}">
        * { margin: 0; padding: 0; box-sizing: border-box; }

        html {
            min-height: 100%;
            background: linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%);
            overscroll-behavior-y: none;
        }
        
        body {
            font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
            background: linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%);
            background-attachment: fixed;
            color: #F8FAFC;
            line-height: 1.6;
            min-height: 100vh;
            overscroll-behavior-y: none;
        }
${demoSeasonalStyles}
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
        }
        
        .hero {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(20px);
            border-radius: 20px;
            padding: 40px;
            text-align: center;
            margin-bottom: 30px;
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .hero h1 {
            font-size: 2.5rem;
            margin-bottom: 20px;
            background: linear-gradient(45deg, #EC4899, #3B82F6, #F97316);
            background-clip: text;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-weight: 800;
        }
        
        .hero p {
            color: #CBD5E1;
            font-size: 1.2rem;
            margin-bottom: 30px;
        }
        
        .hero p:last-of-type {
            color: #94A3B8;
            font-size: 1rem;
            font-weight: 600;
        }
        
        .demo-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        
        .demo-card {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(10px);
            border-radius: 16px;
            padding: 30px;
            text-align: center;
            transition: all 0.3s ease;
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .demo-card:hover {
            transform: translateY(-8px);
            box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
            background: rgba(255, 255, 255, 0.08);
        }
        
        .demo-card h3 {
            color: #F8FAFC;
            margin-bottom: 15px;
            font-size: 1.5rem;
            font-weight: 600;
        }
        
        .demo-card p {
            color: #CBD5E1;
            margin-bottom: 20px;
            line-height: 1.5;
        }
        
        .btn {
            display: inline-block;
            padding: 12px 24px;
            background: linear-gradient(45deg, #8B5CF6, #EC4899);
            color: white;
            text-decoration: none;
            border-radius: 12px;
            font-weight: 600;
            transition: all 0.3s ease;
            border: none;
            cursor: pointer;
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
        }
        
        .btn:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
            color: white;
            text-decoration: none;
        }
        
        .status-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin: 30px 0;
        }
        
        .status-item {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(10px);
            padding: 20px;
            border-radius: 12px;
            text-align: center;
            border: 1px solid rgba(255, 255, 255, 0.1);
            transition: all 0.3s ease;
        }
        
        .status-item:hover {
            transform: translateY(-2px);
            background: rgba(255, 255, 255, 0.08);
        }
        
        .status-item h4 {
            color: #CBD5E1;
            margin-bottom: 10px;
            font-size: 1rem;
            font-weight: 500;
        }
        
        .status-value {
            font-size: 1.5rem;
            font-weight: bold;
            background: linear-gradient(45deg, #3B82F6, #EC4899);
            background-clip: text;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        
        .endpoints {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(10px);
            border-radius: 16px;
            padding: 30px;
            margin: 20px 0;
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .endpoints h3 {
            margin-bottom: 20px;
            color: #F8FAFC;
            font-size: 1.5rem;
            font-weight: 600;
        }
        
        .endpoint-list {
            display: grid;
            gap: 10px;
        }
        
        .endpoint {
            display: flex;
            align-items: center;
            padding: 12px;
            background: rgba(255, 255, 255, 0.03);
            border-radius: 8px;
            border-left: 4px solid transparent;
            transition: all 0.2s ease;
        }
        
        .endpoint:hover {
            background: rgba(255, 255, 255, 0.08);
            border-left-color: #EC4899;
        }
        
        .method {
            color: white;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.8rem;
            font-weight: bold;
            margin-right: 10px;
            min-width: 50px;
            text-align: center;
        }
        
        .method.get { background: #10B981; }
        .method.post { background: #3B82F6; }
        .method.put { background: #F97316; }
        .method.delete { background: #EF4444; }
        
        .path {
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            flex-grow: 1;
            color: #F8FAFC;
        }
        
        .description {
            color: #94A3B8;
            font-size: 0.9rem;
            margin-left: 10px;
        }
        
        .footer {
            text-align: center;
            margin-top: 40px;
            color: #94A3B8;
            padding: 20px 0;
        }
        
        .footer p {
            margin-bottom: 8px;
        }
        
        .loading {
            display: inline-block;
            width: 12px;
            height: 12px;
            border: 2px solid #94A3B8;
            border-top: 2px solid #EC4899;
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        @media (max-width: 768px) {
            .hero h1 { font-size: 2rem; }
            .demo-grid { grid-template-columns: 1fr; }
            .container { padding: 10px; }
            .status-grid { grid-template-columns: repeat(2, 1fr); }
        }
        
        @media (max-width: 480px) {
            .status-grid { grid-template-columns: 1fr; }
            .hero { padding: 20px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="hero">
            <h1>🧠 Psychology Backend Demo</h1>
            <p>Live demonstration of Node.js + Express + MongoDB backend capabilities</p>
            <p><strong>Full-Stack Portfolio Showcase</strong></p>
        </div>
        
        <div id="status" class="status-grid">
            <div class="status-item">
                <h4>Server Status</h4>
                <div class="status-value" id="server-status"><span class="loading"></span></div>
            </div>
            <div class="status-item">
                <h4>Database</h4>
                <div class="status-value" id="db-status"><span class="loading"></span></div>
            </div>
            <div class="status-item">
                <h4>Total Sessions</h4>
                <div class="status-value" id="total-sessions"><span class="loading"></span></div>
            </div>
            <div class="status-item">
                <h4>Total Tests</h4>
                <div class="status-value" id="total-tests"><span class="loading"></span></div>
            </div>
        </div>
        
        <div class="demo-grid">
            <div class="demo-card">
                <h3>🔍 API Explorer</h3>
                <p>Interactive testing of all API endpoints with live request/response examples</p>
                <a href="/demo/api" class="btn">Explore APIs</a>
            </div>
            
            <div class="demo-card">
                <h3>📊 Database Monitor</h3>
                <p>Live MongoDB operations, collections stats, and query demonstrations</p>
                <a href="/demo/database" class="btn">View Database</a>
            </div>
            
            <div class="demo-card">
                <h3>🧠 Psychology Engine</h3>
                <p>Algorithm demonstrations, consciousness calculations, and brainwave simulations</p>
                <a href="/demo/psychology" class="btn">See Algorithms</a>
            </div>
            
            <div class="demo-card">
                <h3>📈 Analytics Dashboard</h3>
                <p>Real-time analytics, performance metrics, and data visualization</p>
                <a href="/demo/analytics" class="btn">View Analytics</a>
            </div>
        </div>
        
        <div class="endpoints">
            <h3>🚀 Available API Endpoints</h3>
            <div class="endpoint-list">
                <div class="endpoint">
                    <span class="method get">GET</span>
                    <span class="path">/health</span>
                    <span class="description">Server health check</span>
                </div>
                <div class="endpoint">
                    <span class="method post">POST</span>
                    <span class="path">/api/consciousness/session</span>
                    <span class="description">Create new consciousness session</span>
                </div>
                <div class="endpoint">
                    <span class="method get">GET</span>
                    <span class="path">/api/consciousness/session/:id</span>
                    <span class="description">Get session details</span>
                </div>
                <div class="endpoint">
                    <span class="method put">PUT</span>
                    <span class="path">/api/consciousness/session/:id/state</span>
                    <span class="description">Update mental state</span>
                </div>
                <div class="endpoint">
                    <span class="method post">POST</span>
                    <span class="path">/api/psychology/tests/reaction</span>
                    <span class="description">Submit reaction time test</span>
                </div>
                <div class="endpoint">
                    <span class="method get">GET</span>
                    <span class="path">/api/psychology/analytics</span>
                    <span class="description">Get psychology analytics</span>
                </div>
            </div>
        </div>
        
        <div class="footer">
            <p>Backend powered by Node.js + Express + MongoDB | Psychology algorithms in action</p>
            <p>Portfolio demonstration of full-stack development capabilities</p>
        </div>
    </div>
    
    <script nonce="${res.locals.cspNonce}">
        function formatDatabaseStatus(database) {
            if (!database || typeof database !== 'object') {
                return 'Unavailable';
            }

            if (typeof database.status === 'string' && database.status.length > 0) {
                return database.status;
            }

            return database.isConnected ? 'Connected' : 'Unavailable';
        }

        // Load status information
        async function loadStatus() {
            try {
                // Server health
                const healthResponse = await fetch('/health');
                const health = await healthResponse.json();
                document.getElementById('server-status').textContent = health.status;
                document.getElementById('db-status').textContent = formatDatabaseStatus(health.database);
                
                // Get session count
                const sessionsResponse = await fetch('/demo/stats/sessions');
                const sessionStats = await sessionsResponse.json();
                document.getElementById('total-sessions').textContent = sessionStats.totalSessions || '0';
                
                // Get test count
                const testsResponse = await fetch('/demo/stats/tests');
                const testStats = await testsResponse.json();
                document.getElementById('total-tests').textContent = testStats.totalTests || '0';
                
            } catch (error) {
                console.error('Failed to load status:', error);
                document.getElementById('server-status').textContent = 'Error';
                document.getElementById('db-status').textContent = 'Error';
                document.getElementById('total-sessions').textContent = '0';
                document.getElementById('total-tests').textContent = '0';
            }
        }
        
        loadStatus();
        
        // Refresh status every 30 seconds
        setInterval(loadStatus, 30000);
    </script>
    <script nonce="${res.locals.cspNonce}">
${demoSeasonalScript}
    </script>
</body>
</html>`;
    
    res.send(demoHTML);
});

// GET /demo/api - API documentation and testing with psychology colors
router.get('/api', (req, res) => {
    const apiHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>API Explorer - Psychology Backend</title>
    <style nonce="${res.locals.cspNonce}">
        html {
            min-height: 100%;
            background: linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%);
            overscroll-behavior-y: none;
        }

        body {
            font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
            margin: 0;
            background: linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%);
            background-attachment: fixed;
            color: #F8FAFC;
            line-height: 1.6;
            min-height: 100vh;
            overscroll-behavior-y: none;
        }
${demoSeasonalStyles}
        
        .header {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(20px);
            color: #F8FAFC;
            padding: 30px 20px;
            text-align: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .header h1 {
            background: linear-gradient(45deg, #EC4899, #3B82F6);
            background-clip: text;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-size: 2.5rem;
            margin-bottom: 15px;
            font-weight: 700;
        }
        
        .header p {
            color: #CBD5E1;
            font-size: 1.2rem;
            margin-bottom: 20px;
        }
        
        .header a {
            color: #EC4899;
            text-decoration: none;
            font-weight: 600;
            transition: color 0.2s ease;
        }
        
        .header a:hover {
            color: #F472B6;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
        }
        
        .api-section {
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(10px);
            margin: 20px 0;
            border-radius: 16px;
            overflow: hidden;
            border: 1px solid rgba(255, 255, 255, 0.1);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
        }
        
        .api-header {
            background: linear-gradient(45deg, #8B5CF6, #EC4899);
            color: white;
            padding: 20px;
            font-weight: 600;
            font-size: 1.2rem;
        }
        
        .api-content {
            padding: 25px;
        }
        
        .endpoint {
            margin: 20px 0;
            padding: 20px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.02);
            transition: all 0.3s ease;
        }
        
        .endpoint:hover {
            background: rgba(255, 255, 255, 0.05);
            border-color: rgba(236, 72, 153, 0.3);
        }
        
        .method {
            display: inline-block;
            padding: 6px 12px;
            border-radius: 6px;
            color: white;
            font-weight: bold;
            font-size: 0.85rem;
            margin-right: 12px;
        }
        
        .method.get { background: linear-gradient(45deg, #10B981, #059669); }
        .method.post { background: linear-gradient(45deg, #3B82F6, #2563EB); }
        .method.put { background: linear-gradient(45deg, #F97316, #EA580C); }
        .method.delete { background: linear-gradient(45deg, #EF4444, #DC2626); }
        
        .path {
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-weight: 600;
            color: #F8FAFC;
            font-size: 1.1rem;
        }
        
        .description {
            margin: 12px 0;
            color: #CBD5E1;
            line-height: 1.5;
        }
        
        .test-button {
            background: linear-gradient(45deg, #10B981, #059669);
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 8px;
            cursor: pointer;
            margin-top: 12px;
            font-weight: 600;
            transition: all 0.3s ease;
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
        }
        
        .test-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4);
        }
        
        .response-area {
            background: rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 8px;
            padding: 20px;
            margin-top: 15px;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 0.9rem;
            max-height: 400px;
            overflow-y: auto;
            display: none;
        }
        
        .loading { color: #3B82F6; }
        .success { color: #10B981; }
        .error { color: #EF4444; }
        
        pre {
            white-space: pre-wrap;
            word-wrap: break-word;
            color: #E2E8F0;
        }
        
        @media (max-width: 768px) {
            .container { padding: 10px; }
            .api-content { padding: 15px; }
            .endpoint { padding: 15px; }
            .header h1 { font-size: 2rem; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚀 API Explorer</h1>
        <p>Interactive testing of Psychology Backend APIs</p>
        <a href="/demo">← Back to Demo</a>
    </div>
    
    <div class="container">
        <div class="api-section">
            <div class="api-header">Health & Status</div>
            <div class="api-content">
                <div class="endpoint">
                    <span class="method get">GET</span>
                    <span class="path">/health</span>
                    <div class="description">Check server health and status</div>
                    <button class="test-button" onclick="testEndpoint('GET', '/health', 'health')">Test</button>
                    <div class="response-area" id="response-health"></div>
                </div>
            </div>
        </div>
        
        <div class="api-section">
            <div class="api-header">Consciousness API</div>
            <div class="api-content">
                <div class="endpoint">
                    <span class="method post">POST</span>
                    <span class="path">/api/consciousness/session</span>
                    <div class="description">Create a new consciousness session</div>
                    <button class="test-button" onclick="testCreateSession()">Test</button>
                    <div class="response-area" id="response-create-session"></div>
                </div>
                
                <div class="endpoint">
                    <span class="method get">GET</span>
                    <span class="path">/api/consciousness/analytics</span>
                    <div class="description">Get consciousness analytics</div>
                    <button class="test-button" onclick="testEndpoint('GET', '/api/consciousness/analytics', 'consciousness-analytics')">Test</button>
                    <div class="response-area" id="response-consciousness-analytics"></div>
                </div>
            </div>
        </div>
        
        <div class="api-section">
            <div class="api-header">Psychology Tests API</div>
            <div class="api-content">
                <div class="endpoint">
                    <span class="method get">GET</span>
                    <span class="path">/api/psychology/analytics</span>
                    <div class="description">Get psychology test analytics</div>
                    <button class="test-button" onclick="testEndpoint('GET', '/api/psychology/analytics', 'psychology-analytics')">Test</button>
                    <div class="response-area" id="response-psychology-analytics"></div>
                </div>
                
                <div class="endpoint">
                    <span class="method get">GET</span>
                    <span class="path">/api/psychology/stats/overview</span>
                    <div class="description">Get comprehensive psychology overview</div>
                    <button class="test-button" onclick="testEndpoint('GET', '/api/psychology/stats/overview', 'psychology-overview')">Test</button>
                    <div class="response-area" id="response-psychology-overview"></div>
                </div>
            </div>
        </div>
    </div>
    
    <script nonce="${res.locals.cspNonce}">
        function renderResponse(responseArea, statusClass, statusLine, payload) {
            responseArea.replaceChildren();

            const statusNode = document.createElement('div');
            statusNode.className = statusClass;
            statusNode.textContent = statusLine;

            const payloadNode = document.createElement('pre');
            payloadNode.textContent = payload;

            responseArea.append(statusNode, payloadNode);
        }

        function renderError(responseArea, message) {
            responseArea.replaceChildren();

            const errorNode = document.createElement('div');
            errorNode.className = 'error';
            errorNode.textContent = message;

            responseArea.append(errorNode);
        }

        async function testEndpoint(method, path, responseId) {
            const responseArea = document.getElementById('response-' + responseId);
            
            if (!responseArea) {
                console.error('Response area not found for:', responseId);
                return;
            }
            
            responseArea.style.display = 'block';
            responseArea.textContent = 'Loading...';
            
            try {
                const options = {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json'
                    }
                };
                
                const response = await fetch(path, options);
                const data = await response.json();
                
                const statusClass = response.ok ? 'success' : 'error';
                renderResponse(
                    responseArea,
                    statusClass,
                    'Status: ' + response.status + ' ' + response.statusText,
                    JSON.stringify(data, null, 2)
                );
            } catch (error) {
                renderError(responseArea, 'Error: ' + error.message);
            }
        }
        
        async function testCreateSession() {
            const sampleSession = {
                userAgent: 'API Explorer Demo',
                mentalState: {
                    focus: 75,
                    creativity: 68,
                    stress: 32,
                    energy: 82
                },
                location: {
                    country: 'US',
                    timezone: 'America/New_York'
                }
            };
            
            const responseArea = document.getElementById('response-create-session');
            responseArea.style.display = 'block';
            responseArea.textContent = 'Creating session...';
            
            try {
                const response = await fetch('/api/consciousness/session', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(sampleSession)
                });
                
                const data = await response.json();
                
                const statusClass = response.ok ? 'success' : 'error';
                renderResponse(
                    responseArea,
                    statusClass,
                    'Status: ' + response.status + ' ' + response.statusText,
                    JSON.stringify(data, null, 2)
                );
            } catch (error) {
                renderError(responseArea, 'Error: ' + error.message);
            }
        }
    </script>
    <script nonce="${res.locals.cspNonce}">
${demoSeasonalScript}
    </script>
</body>
</html>`;
    
    res.send(apiHTML);
});

// Keep all other routes unchanged
// GET /demo/database - Database operations viewer
router.get('/database', asyncHandler(async (req, res) => {
    const dbHealth = await checkDatabaseHealth();
    const dbStats = await getDatabaseStats();
    
    // Get collection counts
    const sessionCount = await Session.countDocuments();
    const consciousnessCount = await Consciousness.countDocuments();
    const testCount = await PsychologyTest.countDocuments();
    
    // Get sample data
    const sampleSession = await Session.findOne().sort({ createdAt: -1 });
    const sampleConsciousness = await Consciousness.findOne().sort({ timestamp: -1 });
    const sampleTest = await PsychologyTest.findOne().sort({ timestamp: -1 });
    
    res.json({
        databaseHealth: dbHealth,
        statistics: dbStats,
        collections: {
            sessions: {
                count: sessionCount,
                sample: sanitizeSessionSample(sampleSession)
            },
            consciousness: {
                count: consciousnessCount,
                sample: sanitizeConsciousnessSample(sampleConsciousness)
            },
            psychology_tests: {
                count: testCount,
                sample: sanitizePsychologyTestSample(sampleTest)
            }
        },
        timestamp: new Date().toISOString()
    });
}));

// GET /demo/psychology - Psychology algorithms demonstration
router.get('/psychology', asyncHandler(async (req, res) => {
    // Demonstrate consciousness calculation
    const sampleMentalState = {
        focus: 75,
        creativity: 68,
        stress: 32,
        energy: 82
    };
    
    const sampleBrainwaves = {
        alpha: 10.2,
        beta: 22.5,
        theta: 6.8,
        gamma: 42.1,
        delta: 2.3
    };
    
    const consciousnessScore = Consciousness.calculateConsciousnessScore(
        sampleMentalState, 
        sampleBrainwaves
    );
    
    // Get recent test analytics
    const recentAnalytics = await PsychologyTest.getTestAnalytics(null, '24h');
    
    // Demonstrate brainwave calculations
    const brainwaveDemo = {
        input: sampleMentalState,
        calculations: {
            alpha: `8 + (creativity/100) * 5 = 8 + (${sampleMentalState.creativity}/100) * 5 = ${8 + (sampleMentalState.creativity/100) * 5}`,
            beta: `13 + (focus/100) * 17 = 13 + (${sampleMentalState.focus}/100) * 17 = ${13 + (sampleMentalState.focus/100) * 17}`,
            theta: `4 + ((100-stress)/100) * 4 = 4 + ((100-${sampleMentalState.stress})/100) * 4 = ${4 + ((100-sampleMentalState.stress)/100) * 4}`,
            gamma: `30 + ((focus+creativity)/200) * 70 = 30 + ((${sampleMentalState.focus}+${sampleMentalState.creativity})/200) * 70 = ${30 + ((sampleMentalState.focus+sampleMentalState.creativity)/200) * 70}`
        },
        result: sampleBrainwaves
    };
    
    res.json({
        algorithms: {
            consciousnessCalculation: {
                input: { mentalState: sampleMentalState, brainwaves: sampleBrainwaves },
                score: consciousnessScore,
                explanation: "Combines mental state (70%) and brainwave optimization (30%)"
            },
            brainwaveGeneration: brainwaveDemo,
            emotionalStateMapping: {
                rules: [
                    "focus > 80 && creativity > 80 && stress < 30 → peak_performance",
                    "focus > 70 && creativity > 70 && stress < 40 → flow_state",
                    "creativity > 80 && stress < 40 → highly_creative",
                    "stress > 70 → overwhelmed"
                ],
                example: {
                    input: sampleMentalState,
                    result: "focused_creative"
                }
            }
        },
        recentAnalytics,
        timestamp: new Date().toISOString()
    });
}));

// GET /demo/analytics - Analytics dashboard
router.get('/analytics', asyncHandler(async (req, res) => {
    // Get comprehensive analytics
    const sessionAnalytics = await Session.getAnalytics('24h');
    const consciousnessAnalytics = await Consciousness.getAnalytics(null, '24h');
    const psychologyAnalytics = await PsychologyTest.getTestAnalytics(null, '24h');
    
    // Get trend data
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayStart = new Date(date.setHours(0, 0, 0, 0));
        const dayEnd = new Date(date.setHours(23, 59, 59, 999));
        
        const daySessions = await Session.countDocuments({
            createdAt: { $gte: dayStart, $lte: dayEnd }
        });
        
        const dayTests = await PsychologyTest.countDocuments({
            timestamp: { $gte: dayStart, $lte: dayEnd }
        });
        
        last7Days.push({
            date: dayStart.toISOString().split('T')[0],
            sessions: daySessions,
            tests: dayTests
        });
    }
    
    res.json({
        analytics: {
            sessions: sessionAnalytics[0] || {},
            consciousness: consciousnessAnalytics[0] || {},
            psychology: psychologyAnalytics
        },
        trends: {
            last7Days
        },
        realTime: {
            activeSessions: await Session.countDocuments({ endTime: null }),
            todaysSessions: await Session.countDocuments({
                createdAt: { $gte: new Date().setHours(0, 0, 0, 0) }
            }),
            todaysTests: await PsychologyTest.countDocuments({
                timestamp: { $gte: new Date().setHours(0, 0, 0, 0) }
            })
        },
        timestamp: new Date().toISOString()
    });
}));

// GET /demo/stats/sessions - Session statistics
router.get('/stats/sessions', asyncHandler(async (req, res) => {
    const totalSessions = await Session.countDocuments();
    const activeSessions = await Session.countDocuments({ endTime: null });
    const todaySessions = await Session.countDocuments({
        createdAt: { $gte: new Date().setHours(0, 0, 0, 0) }
    });
    
    res.json({
        totalSessions,
        activeSessions,
        todaySessions,
        timestamp: new Date().toISOString()
    });
}));

// GET /demo/stats/tests - Test statistics
router.get('/stats/tests', asyncHandler(async (req, res) => {
    const totalTests = await PsychologyTest.countDocuments();
    const todayTests = await PsychologyTest.countDocuments({
        timestamp: { $gte: new Date().setHours(0, 0, 0, 0) }
    });
    
    const testsByType = await PsychologyTest.aggregate([
        {
            $group: {
                _id: '$testType',
                count: { $sum: 1 }
            }
        }
    ]);
    
    res.json({
        totalTests,
        todayTests,
        testsByType,
        timestamp: new Date().toISOString()
    });
}));

// GET /demo/health - Comprehensive health check
router.get('/health', asyncHandler(async (req, res) => {
    const dbHealth = await checkDatabaseHealth();
    const dbStats = await getDatabaseStats();
    
    const health = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        version: '1.0.0',
        memory: {
            used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
            total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024 * 100) / 100
        },
        database: dbHealth,
        collections: dbStats.collections || {},
        apis: {
            consciousness: '/api/consciousness',
            psychology: '/api/psychology',
            demo: '/demo'
        }
    };
    
    res.json(health);
}));

// Error handling for demo routes
router.use((error, req, res, next) => {
    logger.error('Demo route error:', error);
    
    res.status(500).json({
        error: 'Demo functionality error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Unexpected demo route failure',
        timestamp: new Date().toISOString()
    });
});

export default router;
