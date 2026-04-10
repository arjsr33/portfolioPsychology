// responsive-psychology/js/test-simulation.js - Complete Psychology Test Suite
// Integrated cleanly with psychology-sim.js

class PsychologyTestSuite {
    constructor() {
        this.testResults = {
            reactionTime: null,
            memoryScore: null,
            colorPerception: null
        };
        this.currentTest = null;
        this.testData = new Map();
        this.isRunning = false;
        this.isInitialized = false;
        this.activeIntervals = new Set();
        this.activeTimeouts = new Set();
    }
    
    // Initialize test suite
    initialize() {
        if (this.isInitialized) {
            console.warn('Test suite already initialized');
            return this;
        }
        
        this.setupGlobalFunctions();
        this.isInitialized = true;
        console.log('🧪 Psychology test suite initialized');
        return this;
    }
    
    // Setup global functions for HTML onclick handlers
    setupGlobalFunctions() {
        // Global test functions
        window.startReactionTest = () => this.startReactionTest();
        window.startMemoryTest = () => this.startMemoryTest();
        window.startColorTest = () => this.startColorTest();
        window.resetSimulations = () => this.resetSimulations();
    }
    
    // Helper method to safely set timeout and track it
    safeSetTimeout(callback, delay) {
        const timeoutId = setTimeout(() => {
            this.activeTimeouts.delete(timeoutId);
            callback();
        }, delay);
        this.activeTimeouts.add(timeoutId);
        return timeoutId;
    }
    
    // Helper method to safely set interval and track it
    safeSetInterval(callback, delay) {
        const intervalId = setInterval(callback, delay);
        this.activeIntervals.add(intervalId);
        return intervalId;
    }
    
    // Helper method to clear all active timers
    clearAllTimers() {
        this.activeTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
        this.activeIntervals.forEach(intervalId => clearInterval(intervalId));
        this.activeTimeouts.clear();
        this.activeIntervals.clear();
    }
    
    // Reaction Time Test
    startReactionTest() {
        if (this.isRunning) {
            console.warn('Test already running - stopping current test');
            this.forceStopCurrentTest();
        }
        
        const simulationArea = document.getElementById('simulationArea');
        if (!simulationArea) {
            console.error('Simulation area not found');
            return;
        }
        
        simulationArea.classList.add('active');
        this.currentTest = 'reaction';
        this.isRunning = true;
        
        console.log('🧪 Starting reaction time test');
        
        let reactionTimes = [];
        let testCount = 0;
        const maxTests = 3;
        
        const runSingleTest = () => {
            if (!this.isRunning || this.currentTest !== 'reaction') {
                console.log('Test stopped or changed');
                return;
            }
            
            if (testCount >= maxTests) {
                this.completeReactionTest(reactionTimes);
                return;
            }
            
            const delay = 2000 + Math.random() * 3000; // 2-5 second delay
            
            simulationArea.innerHTML = `
                <div class="rm-test-view">
                    <div class="rm-spinner" role="status" aria-label="Preparing next test"></div>
                    <h5 class="rm-test-title">Get Ready...</h5>
                    <p class="rm-test-copy">Click when the response target appears.</p>
                    <p class="rm-step-note">Test ${testCount + 1} of ${maxTests}</p>
                </div>
            `;
            
            this.safeSetTimeout(() => {
                if (!this.isRunning || this.currentTest !== 'reaction') return;
                
                const startTime = Date.now();
                simulationArea.innerHTML = `
                    <div class="rm-test-view">
                        <div class="reaction-target rm-sim-target" data-start-time="${startTime}"></div>
                        <h5 class="rm-test-title">CLICK NOW!</h5>
                        <p class="rm-step-note">Respond as quickly as you can.</p>
                    </div>
                `;
                
                // Add click handler to the target
                const target = simulationArea.querySelector('.reaction-target');
                if (target) {
                    const clickHandler = () => {
                        if (!this.isRunning || this.currentTest !== 'reaction') return;
                        
                        const reactionTime = Date.now() - startTime;
                        reactionTimes.push(reactionTime);
                        testCount++;
                        
                        // Provide immediate feedback
                        let feedback = '';
                        if (reactionTime < 200) {
                            feedback = 'Excellent reflexes!';
                        } else if (reactionTime < 300) {
                            feedback = 'Good reaction time!';
                        } else if (reactionTime < 400) {
                            feedback = 'Average response.';
                        } else {
                            feedback = 'Take your time next round.';
                        }
                        
                        simulationArea.innerHTML = `
                            <div class="rm-test-view">
                                <div class="rm-icon-circle">
                                    <i class="fas fa-stopwatch"></i>
                                </div>
                                <h5 class="rm-test-title">${reactionTime}ms</h5>
                                <p class="rm-test-copy">${feedback}</p>
                                <p class="rm-step-note">Test ${testCount} of ${maxTests} complete</p>
                                ${testCount < maxTests ? 
                                    '<button class="rm-primary-action" onclick="window.continueReactionTest()">Next Test</button>' :
                                    '<div class="rm-spinner" role="status" aria-label="Calculating results"></div><p class="rm-step-note">Calculating results...</p>'
                                }
                            </div>
                        `;
                        
                        // Add continue method if needed
                        if (testCount < maxTests) {
                            window.continueReactionTest = () => {
                                this.safeSetTimeout(runSingleTest, 1000);
                            };
                        } else {
                            this.safeSetTimeout(() => this.completeReactionTest(reactionTimes), 2000);
                        }
                    };
                    
                    target.addEventListener('click', clickHandler, { once: true });
                }
            }, delay);
        };
        
        runSingleTest();
    }
    
    completeReactionTest(times) {
        if (!this.isRunning || this.currentTest !== 'reaction') return;
        
        const average = times.reduce((a, b) => a + b, 0) / times.length;
        const best = Math.min(...times);
        const worst = Math.max(...times);
        
        // Update UI elements
        const avgReaction = document.getElementById('avgReaction');
        const reactionProgress = document.getElementById('reactionProgress');
        
        if (avgReaction) avgReaction.textContent = Math.round(average) + 'ms';
        if (reactionProgress) {
            const percentage = Math.max(0, Math.min(100, (400 - average) / 250 * 100));
            reactionProgress.style.width = percentage + '%';
        }
        
        // Store results
        this.testResults.reactionTime = average;
        this.testData.set('reaction', {
            average,
            best,
            worst,
            attempts: times,
            timestamp: Date.now()
        });
        
        // Display detailed results
        const simulationArea = document.getElementById('simulationArea');
        if (simulationArea) {
            simulationArea.innerHTML = `
                <div class="rm-test-view">
                    <div class="rm-icon-circle">
                        <i class="fas fa-trophy"></i>
                    </div>
                    <h4 class="rm-test-title">Reaction Test Complete</h4>
                    <div class="rm-stat-grid">
                        <div class="rm-stat-card">
                            <div class="rm-stat-label">Average</div>
                            <div class="rm-stat-value rm-stat-value-info">${Math.round(average)}ms</div>
                        </div>
                        <div class="rm-stat-card">
                            <div class="rm-stat-label">Best</div>
                            <div class="rm-stat-value rm-stat-value-success">${best}ms</div>
                        </div>
                        <div class="rm-stat-card">
                            <div class="rm-stat-label">Worst</div>
                            <div class="rm-stat-value rm-stat-value-warning">${worst}ms</div>
                        </div>
                    </div>
                    <p class="rm-test-copy">${this.getReactionAnalysis(average)}</p>
                </div>
            `;
        }
        
        this.updateOverallProfile();
        this.currentTest = null;
        this.isRunning = false;
        console.log('✅ Reaction test completed');
    }
    
    getReactionAnalysis(average) {
        if (average < 200) {
            return "Outstanding! You have exceptional reflexes. This suggests high alertness and quick neural processing.";
        } else if (average < 250) {
            return "Excellent reaction time! You're very responsive and likely have good hand-eye coordination.";
        } else if (average < 300) {
            return "Good reaction time. This is above average and indicates healthy reflexes.";
        } else if (average < 400) {
            return "Average reaction time. Consider activities that challenge your reflexes to improve.";
        } else {
            return "Your reaction time suggests you might benefit from exercises that improve alertness and focus.";
        }
    }
    
    // Memory Test
    startMemoryTest() {
        if (this.isRunning) {
            console.warn('Test already running - stopping current test');
            this.forceStopCurrentTest();
        }
        
        const simulationArea = document.getElementById('simulationArea');
        if (!simulationArea) {
            console.error('Simulation area not found');
            return;
        }
        
        simulationArea.classList.add('active');
        this.currentTest = 'memory';
        this.isRunning = true;
        
        console.log('🧪 Starting memory test');
        
        const colors = ['#3B82F6', '#06B6D4', '#F59E0B', '#10B981', '#F97316', '#EF4444'];
        const sequence = [];
        let userSequence = [];
        let round = 1;
        const maxRounds = 5;
        
        const addToSequence = () => {
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            sequence.push(randomColor);
        };
        
        const showSequence = () => {
            if (!this.isRunning || this.currentTest !== 'memory') return;
            
            simulationArea.innerHTML = `
                <div class="rm-test-view">
                    <h5 class="rm-test-title">Round ${round} - Watch the sequence</h5>
                    <p class="rm-test-copy">Memorize the order of ${sequence.length} colors.</p>
                    <div id="memoryGrid" class="rm-memory-grid"></div>
                    <div class="rm-mini-progress">
                        <div class="rm-mini-progress-bar" style="width: ${(round / maxRounds) * 100}%"></div>
                    </div>
                </div>
            `;
            
            const grid = document.getElementById('memoryGrid');
            if (!grid) return;
            
            colors.forEach((color, index) => {
                const cell = document.createElement('div');
                cell.className = 'rm-memory-cell';
                cell.textContent = index + 1;
                cell.addEventListener('click', () => {
                    if (!this.isRunning || this.currentTest !== 'memory') return;
                    this.handleMemoryClick(color, colors, userSequence, sequence, round, maxRounds);
                });
                grid.appendChild(cell);
            });
            
            // Show sequence with enhanced animation
            let sequenceIndex = 0;
            const showNextColor = () => {
                if (!this.isRunning || this.currentTest !== 'memory') return;
                
                if (sequenceIndex < sequence.length) {
                    const cells = grid.children;
                    const colorIndex = colors.indexOf(sequence[sequenceIndex]);
                    
                    if (colorIndex !== -1 && cells[colorIndex]) {
                        // Highlight the cell
                        cells[colorIndex].style.background = colors[colorIndex];
                        cells[colorIndex].style.transform = 'scale(1.1)';
                        cells[colorIndex].style.boxShadow = `0 0 20px ${colors[colorIndex]}`;
                        cells[colorIndex].style.color = 'white';
                        
                        this.safeSetTimeout(() => {
                            if (!this.isRunning || this.currentTest !== 'memory') return;
                            
                            cells[colorIndex].style.background = '#333';
                            cells[colorIndex].style.transform = 'scale(1)';
                            cells[colorIndex].style.boxShadow = 'none';
                            cells[colorIndex].style.color = '#888';
                            
                            sequenceIndex++;
                            this.safeSetTimeout(showNextColor, 200);
                        }, 800);
                    }
                } else {
                    this.startUserInput(round);
                }
            };
            
            this.safeSetTimeout(showNextColor, 1000);
        };
        
        // Initialize first round
        addToSequence();
        showSequence();
    }
    
    startUserInput(round) {
        const simulationArea = document.getElementById('simulationArea');
        if (!simulationArea) return;
        
        const header = simulationArea.querySelector('h5');
        if (header) {
            header.textContent = `Round ${round} - Your turn!`;
        }
        const subheader = simulationArea.querySelector('p');
        if (subheader) {
            subheader.textContent = 'Click the colors in the correct order';
        }
    }
    
    handleMemoryClick(color, colors, userSequence, sequence, round, maxRounds) {
        if (!this.isRunning || this.currentTest !== 'memory') return;
        
        userSequence.push(color);
        
        // Visual feedback for click
        const grid = document.getElementById('memoryGrid');
        if (!grid) return;
        
        const colorIndex = colors.indexOf(color);
        const cell = grid.children[colorIndex];
        
        if (cell) {
            cell.style.background = color;
            cell.style.transform = 'scale(0.95)';
            
            this.safeSetTimeout(() => {
                if (cell) {
                    cell.style.background = '#333';
                    cell.style.transform = 'scale(1)';
                }
            }, 200);
        }
        
        // Check if sequence is complete
        if (userSequence.length === sequence.length) {
            this.checkMemorySequence(userSequence, sequence, round, maxRounds);
        }
    }
    
    checkMemorySequence(userSequence, sequence, round, maxRounds) {
        if (!this.isRunning || this.currentTest !== 'memory') return;
        
        const correct = userSequence.every((color, index) => color === sequence[index]);
        
        if (correct && round < maxRounds) {
            // Success feedback
            const simulationArea = document.getElementById('simulationArea');
            if (simulationArea) {
                simulationArea.innerHTML = `
                    <div class="rm-test-view">
                        <div class="rm-icon-circle">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <h5 class="rm-test-title">Perfect! Round ${round} Complete</h5>
                        <p class="rm-test-copy">Get ready for round ${round + 1}.</p>
                        <div class="rm-spinner" role="status" aria-label="Loading next round"></div>
                    </div>
                `;
            }
            
            this.safeSetTimeout(() => {
                if (!this.isRunning || this.currentTest !== 'memory') return;
                this.continueMemoryTest(sequence, round + 1, maxRounds);
            }, 2000);
        } else {
            this.completeMemoryTest(correct ? round : round - 1, maxRounds);
        }
    }
    
    continueMemoryTest(sequence, round, maxRounds) {
        if (!this.isRunning || this.currentTest !== 'memory') return;
        
        // Add new color to sequence
        const colors = ['#3B82F6', '#06B6D4', '#F59E0B', '#10B981', '#F97316', '#EF4444'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        sequence.push(randomColor);
        
        // Continue with new round
        this.showMemorySequence(sequence, [], round, maxRounds);
    }
    
    showMemorySequence(sequence, userSequence, round, maxRounds) {
        if (!this.isRunning || this.currentTest !== 'memory') return;

        const simulationArea = document.getElementById('simulationArea');
        if (!simulationArea) return;

        const colors = ['#3B82F6', '#06B6D4', '#F59E0B', '#10B981', '#F97316', '#EF4444'];

        simulationArea.innerHTML = `
            <div class="rm-test-view">
                <h5 class="rm-test-title">Round ${round} - Watch the sequence</h5>
                <p class="rm-test-copy">Memorize the order of ${sequence.length} colors.</p>
                <div id="memoryGrid" class="rm-memory-grid"></div>
                <div class="rm-mini-progress">
                    <div class="rm-mini-progress-bar" style="width: ${(round / maxRounds) * 100}%"></div>
                </div>
            </div>
        `;

        const grid = document.getElementById('memoryGrid');
        if (!grid) return;

        colors.forEach((color, index) => {
            const cell = document.createElement('div');
            cell.className = 'rm-memory-cell';
            cell.textContent = index + 1;
            cell.addEventListener('click', () => {
                if (!this.isRunning || this.currentTest !== 'memory') return;
                this.handleMemoryClick(color, colors, userSequence, sequence, round, maxRounds);
            });
            grid.appendChild(cell);
        });

        let sequenceIndex = 0;
        const showNextColor = () => {
            if (!this.isRunning || this.currentTest !== 'memory') return;

            if (sequenceIndex < sequence.length) {
                const cells = grid.children;
                const colorIndex = colors.indexOf(sequence[sequenceIndex]);

                if (colorIndex !== -1 && cells[colorIndex]) {
                    cells[colorIndex].style.background = colors[colorIndex];
                    cells[colorIndex].style.transform = 'scale(1.1)';
                    cells[colorIndex].style.boxShadow = `0 0 20px ${colors[colorIndex]}`;
                    cells[colorIndex].style.color = 'white';

                    this.safeSetTimeout(() => {
                        if (!this.isRunning || this.currentTest !== 'memory') return;

                        cells[colorIndex].style.background = '#333';
                        cells[colorIndex].style.transform = 'scale(1)';
                        cells[colorIndex].style.boxShadow = 'none';
                        cells[colorIndex].style.color = '#888';

                        sequenceIndex += 1;
                        this.safeSetTimeout(showNextColor, 200);
                    }, 800);
                }
            } else {
                this.startUserInput(round);
            }
        };

        this.safeSetTimeout(showNextColor, 1000);
    }
    
    completeMemoryTest(score, maxRounds) {
        if (!this.isRunning || this.currentTest !== 'memory') return;
        
        const percentage = (score / maxRounds) * 100;
        
        // Update UI elements
        const memoryScore = document.getElementById('memoryScore');
        const memoryProgress = document.getElementById('memoryProgress');
        
        if (memoryScore) memoryScore.textContent = Math.round(percentage) + '%';
        if (memoryProgress) memoryProgress.style.width = percentage + '%';
        
        // Store results
        this.testResults.memoryScore = percentage;
        this.testData.set('memory', {
            score,
            maxRounds,
            percentage,
            timestamp: Date.now()
        });
        
        // Display results
        const simulationArea = document.getElementById('simulationArea');
        if (simulationArea) {
            simulationArea.innerHTML = `
                <div class="rm-test-view">
                    <div class="rm-icon-circle">
                        <i class="fas fa-brain"></i>
                    </div>
                    <h4 class="rm-test-title">Memory Test Complete</h4>
                    <div class="rm-stat-grid-two">
                        <div class="rm-stat-card">
                            <div class="rm-stat-label">Rounds Completed</div>
                            <div class="rm-stat-value rm-stat-value-success">${score}/${maxRounds}</div>
                        </div>
                        <div class="rm-stat-card">
                            <div class="rm-stat-label">Accuracy</div>
                            <div class="rm-stat-value rm-stat-value-info">${Math.round(percentage)}%</div>
                        </div>
                    </div>
                    <p class="rm-test-copy">${this.getMemoryAnalysis(percentage)}</p>
                </div>
            `;
        }
        
        this.updateOverallProfile();
        this.currentTest = null;
        this.isRunning = false;
        console.log('✅ Memory test completed');
    }
    
    getMemoryAnalysis(percentage) {
        if (percentage >= 90) {
            return "Exceptional memory! You have excellent short-term memory and pattern recognition abilities.";
        } else if (percentage >= 70) {
            return "Great memory performance! Your working memory capacity is above average.";
        } else if (percentage >= 50) {
            return "Good memory skills. With practice, you can improve your sequence recall abilities.";
        } else if (percentage >= 30) {
            return "Average memory performance. Consider memory training exercises to enhance recall.";
        } else {
            return "Memory training could be beneficial. Try practicing with shorter sequences first.";
        }
    }
    
    // Color Perception Test
    startColorTest() {
        if (this.isRunning) {
            console.warn('Test already running - stopping current test');
            this.forceStopCurrentTest();
        }
        
        const simulationArea = document.getElementById('simulationArea');
        if (!simulationArea) {
            console.error('Simulation area not found');
            return;
        }
        
        simulationArea.classList.add('active');
        this.currentTest = 'color';
        this.isRunning = true;
        
        console.log('🧪 Starting color perception test');
        
        let correct = 0;
        let total = 0;
        const maxTests = 5;
        let difficulty = 1;
        
        const showColorTest = () => {
            if (!this.isRunning || this.currentTest !== 'color') return;
            
            if (total >= maxTests) {
                this.completeColorTest(correct, total);
                return;
            }
            
            // Increase difficulty as test progresses
            const baseDifference = 20 - (difficulty * 3);
            const difference = Math.max(8, baseDifference + Math.random() * 10);
            
            // Generate base color
            const baseColor = [
                Math.floor(Math.random() * 200) + 55,  // Red
                Math.floor(Math.random() * 200) + 55,  // Green
                Math.floor(Math.random() * 200) + 55   // Blue
            ];
            
            // Create slightly different color
            const colorChannel = Math.floor(Math.random() * 3);
            const differentColor = [...baseColor];
            differentColor[colorChannel] = Math.min(255, differentColor[colorChannel] + difference);
            
            const color1 = `rgb(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]})`;
            const color2 = `rgb(${differentColor[0]}, ${differentColor[1]}, ${differentColor[2]})`;
            
            // Randomly place the different color
            const differentIndex = Math.random() > 0.5 ? 0 : 1;
            const colors = differentIndex === 0 ? [color2, color1] : [color1, color2];
            
            simulationArea.innerHTML = `
                <div class="rm-test-view">
                    <h5 class="rm-test-title">Color Perception Test ${total + 1}/${maxTests}</h5>
                    <p class="rm-test-copy">Click the different color.</p>
                    <div class="rm-color-choice-grid">
                        <div class="color-test-option rm-color-choice" style="background: ${colors[0]};"></div>
                        <div class="color-test-option rm-color-choice" style="background: ${colors[1]};"></div>
                    </div>
                    <div class="rm-mini-progress">
                        <div class="rm-mini-progress-bar" style="width: ${(total / maxTests) * 100}%"></div>
                    </div>
                    <p class="rm-step-note">Difficulty Level: ${difficulty}</p>
                </div>
            `;
            
            // Add choice checking method
            const options = simulationArea.querySelectorAll('.color-test-option');
            options.forEach((option, index) => {
                option.addEventListener('click', () => {
                    if (!this.isRunning || this.currentTest !== 'color') return;
                    
                    const isCorrect = (index === differentIndex);
                    total++;
                    
                    // Visual feedback
                    options.forEach(opt => {
                        opt.style.transform = 'scale(0.95)';
                        if (isCorrect && opt === option) {
                            opt.style.borderColor = '#10B981';
                            opt.style.boxShadow = '0 0 20px #10B981';
                            correct++;
                        } else if (!isCorrect && opt === option) {
                            opt.style.borderColor = '#EF4444';
                            opt.style.boxShadow = '0 0 20px #EF4444';
                        }
                    });
                    
                    // Increase difficulty
                    if (total % 2 === 0) difficulty++;
                    
                    this.safeSetTimeout(() => {
                        if (!this.isRunning || this.currentTest !== 'color') return;
                        showColorTest();
                    }, 1000);
                }, { once: true });
            });
        };
        
        showColorTest();
    }
    
    completeColorTest(correct, total) {
        if (!this.isRunning || this.currentTest !== 'color') return;
        
        const percentage = (correct / total) * 100;
        
        // Update UI elements
        const colorScore = document.getElementById('colorScore');
        const colorProgress = document.getElementById('colorProgress');
        
        if (colorScore) colorScore.textContent = Math.round(percentage) + '%';
        if (colorProgress) colorProgress.style.width = percentage + '%';
        
        // Store results
        this.testResults.colorPerception = percentage;
        this.testData.set('color', {
            correct,
            total,
            percentage,
            timestamp: Date.now()
        });
        
        // Display results
        const simulationArea = document.getElementById('simulationArea');
        if (simulationArea) {
            simulationArea.innerHTML = `
                <div class="rm-test-view">
                    <div class="rm-icon-circle">
                        <i class="fas fa-palette"></i>
                    </div>
                    <h4 class="rm-test-title">Color Test Complete</h4>
                    <div class="rm-stat-grid-two">
                        <div class="rm-stat-card">
                            <div class="rm-stat-label">Correct</div>
                            <div class="rm-stat-value rm-stat-value-success">${correct}/${total}</div>
                        </div>
                        <div class="rm-stat-card">
                            <div class="rm-stat-label">Accuracy</div>
                            <div class="rm-stat-value rm-stat-value-info">${Math.round(percentage)}%</div>
                        </div>
                    </div>
                    <p class="rm-test-copy">${this.getColorAnalysis(percentage)}</p>
                </div>
            `;
        }
        
        this.updateOverallProfile();
        this.currentTest = null;
        this.isRunning = false;
        console.log('✅ Color test completed');
    }
    
    getColorAnalysis(percentage) {
        if (percentage >= 90) {
            return "Outstanding color discrimination! You have exceptional visual perception abilities.";
        } else if (percentage >= 75) {
            return "Excellent color sensitivity! Your visual system processes subtle differences very well.";
        } else if (percentage >= 60) {
            return "Good color perception. You can distinguish most color variations effectively.";
        } else if (percentage >= 40) {
            return "Average color discrimination. This is normal for most people.";
        } else {
            return "Consider having your color vision checked by an eye care professional.";
        }
    }
    
    // Force stop current test
    forceStopCurrentTest() {
        console.log('🛑 Force stopping current test');
        this.isRunning = false;
        this.currentTest = null;
        this.clearAllTimers();
        
        // Clear any global continuation functions
        if (window.continueReactionTest) {
            delete window.continueReactionTest;
        }
    }
    
    // Reset all simulations - FIXED VERSION
    resetSimulations() {
        console.log('🔄 Resetting all psychology simulations...');
        
        // Force stop any running test
        this.forceStopCurrentTest();
        
        const simulationArea = document.getElementById('simulationArea');
        if (simulationArea) {
            // Remove active class
            simulationArea.classList.remove('active');
            
            // Reset to default state
            simulationArea.innerHTML = `
                <div class="rm-empty-state">
                    <div class="rm-icon-circle">
                        <i class="fas fa-play-circle"></i>
                    </div>
                    <h5>Select a psychology simulation to begin</h5>
                    <p>Each test demonstrates different aspects of human cognition and perception.</p>
                </div>
            `;
        }
        
        // Reset all score displays
        const scoreElements = [
            { id: 'avgReaction', value: '--ms' },
            { id: 'memoryScore', value: '--%' },
            { id: 'colorScore', value: '--' }
        ];
        
        scoreElements.forEach(({ id, value }) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
        
        // Reset all progress bars
        const progressBars = [
            'reactionProgress', 'memoryProgress', 'colorProgress'
        ];
        
        progressBars.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.style.width = '0%';
                element.setAttribute('aria-valuenow', '0');
            }
        });
        
        // Reset profile badge
        const profileBadge = document.getElementById('profileBadge');
        if (profileBadge) {
            profileBadge.textContent = 'Baseline';
            profileBadge.className = 'badge-enhanced badge-neutral';
        }
        
        // Clear stored results
        this.testResults = {
            reactionTime: null,
            memoryScore: null,
            colorPerception: null
        };
        this.testData.clear();
        this.currentTest = null;
        this.isRunning = false;
        
        // Clear all timers
        this.clearAllTimers();
        
        // Show success toast
        this.showToast('All simulations reset successfully', 'info');
        
        console.log('✅ All psychology simulations reset successfully');
    }
    
    // Update overall psychology profile
    updateOverallProfile() {
        const { reactionTime, memoryScore, colorPerception } = this.testResults;
        
        const hasReaction = reactionTime !== null;
        const hasMemory = memoryScore !== null;
        const hasColor = colorPerception !== null;
        
        let profile = 'Baseline';
        let badgeClass = 'badge-enhanced badge-neutral';
        
        if (hasReaction && hasMemory && hasColor) {
            // Calculate composite score
            const reactionScore = reactionTime < 250 ? 100 : Math.max(0, (400 - reactionTime) / 150 * 100);
            const overallScore = (reactionScore + memoryScore + colorPerception) / 3;
            
            if (overallScore >= 85) {
                profile = 'Cognitive Elite';
                badgeClass = 'badge-enhanced badge-success';
            } else if (overallScore >= 70) {
                profile = 'Sharp Mind';
                badgeClass = 'badge-enhanced badge-info';
            } else if (overallScore >= 55) {
                profile = 'Balanced Cognition';
                badgeClass = 'badge-enhanced badge-warning';
            } else if (overallScore >= 40) {
                profile = 'Developing Skills';
                badgeClass = 'badge-enhanced badge-secondary';
            } else {
                profile = 'Needs Practice';
                badgeClass = 'badge-enhanced badge-danger';
            }
        } else if (hasReaction || hasMemory || hasColor) {
            profile = 'Partial Assessment';
            badgeClass = 'badge-enhanced badge-info';
        }
        
        const profileBadge = document.getElementById('profileBadge');
        if (profileBadge) {
            profileBadge.textContent = profile;
            profileBadge.className = badgeClass;
        }
    }
    
    // Toast notification helper
    showToast(message, type = 'info') {
        // Use psychology core's toast if available
        if (window.psychologyCore && typeof window.psychologyCore.showToast === 'function') {
            window.psychologyCore.showToast(message, type);
            return;
        }
        
        // Fallback implementation
        const toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            console.log(`Toast: ${message}`);
            return;
        }
        
        const toastId = 'toast-' + Date.now();
        const toneClass = {
            success: 'rm-toast--success',
            info: 'rm-toast--info',
            warning: 'rm-toast--warning',
            danger: 'rm-toast--danger'
        }[type] || 'rm-toast--info';

        const iconClass = {
            success: 'fa-check-circle',
            info: 'fa-brain',
            warning: 'fa-triangle-exclamation',
            danger: 'fa-circle-exclamation'
        }[type] || 'fa-brain';

        toastContainer.insertAdjacentHTML(
            'beforeend',
            `
                <div class="rm-toast ${toneClass}" role="status" id="${toastId}">
                    <i class="fas ${iconClass} mt-0.5"></i>
                    <div>${message}</div>
                    <button type="button" class="rm-toast-close" data-toast-close="${toastId}" aria-label="Close notification">
                        <i class="fas fa-times text-xs"></i>
                    </button>
                </div>
            `
        );

        const closeButton = toastContainer.querySelector(`[data-toast-close="${toastId}"]`);
        closeButton?.addEventListener('click', () => {
            document.getElementById(toastId)?.remove();
        }, { once: true });

        this.safeSetTimeout(() => {
            document.getElementById(toastId)?.remove();
        }, 3000);
    }
    
    // Get comprehensive test results
    getTestResults() {
        return {
            results: this.testResults,
            rawData: Object.fromEntries(this.testData),
            currentTest: this.currentTest,
            isRunning: this.isRunning
        };
    }
    
    // Clean up
    destroy() {
        console.log('🧪 Destroying psychology test suite...');
        
        // Force stop any running test
        this.forceStopCurrentTest();
        
        // Clear all timers
        this.clearAllTimers();
        
        // Clear global functions
        if (window.startReactionTest) delete window.startReactionTest;
        if (window.startMemoryTest) delete window.startMemoryTest;
        if (window.startColorTest) delete window.startColorTest;
        if (window.resetSimulations) delete window.resetSimulations;
        if (window.continueReactionTest) delete window.continueReactionTest;
        
        // Reset state
        this.isInitialized = false;
        this.isRunning = false;
        this.currentTest = null;
        this.testData.clear();
        
        console.log('🧪 Psychology test suite destroyed');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PsychologyTestSuite;
} else {
    window.PsychologyTestSuite = PsychologyTestSuite;
}
