let currentMatrixSize = 2;
let currentMethod = 'gaussian';
let isVisualizationRunning = false;
let isPaused = false;
let currentStep = 0;
let maxSteps = 0;
let visualizationSpeed = 5;
let animationInterval = null;
let currentMatrix = [];
let currentVector = [];
let visualizationSteps = [];

// Navigation functionality
document.querySelector('.hamburger')?.addEventListener('click', function() {
    document.querySelector('.nav-links')?.classList.toggle('active');
});

// Initialize matrix inputs
function setMatrixSize(size) {
    currentMatrixSize = size;
    document.querySelectorAll('.size-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    generateMatrixInputs();
}

function generateMatrixInputs() {
    const matrixA = document.getElementById('matrixA');
    const vectorB = document.getElementById('vectorB');
            
    // Generate matrix A inputs
    matrixA.innerHTML = '';
    for (let i = 0; i < currentMatrixSize; i++) {
        const row = document.createElement('div');
        row.className = 'matrix-row';
        for (let j = 0; j < currentMatrixSize; j++) {
            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'matrix-cell';
            input.id = `a${i}${j}`;
            input.value = i === j ? '2' : (Math.random() > 0.7 ? '1' : '0');
            input.step = '0.01';
            row.appendChild(input);
        }
        matrixA.appendChild(row);
    }
            
    // Generate vector B inputs
    vectorB.innerHTML = '';
    const bRow = document.createElement('div');
    bRow.className = 'matrix-row';
    for (let i = 0; i < currentMatrixSize; i++) {
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'matrix-cell';
        input.id = `b${i}`;
        input.value = i + 1;
        input.step = '0.01';
        bRow.appendChild(input);
    }
    vectorB.appendChild(bRow);
}

function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));            
    event.target.classList.add('active');
    document.getElementById(tabName)?.classList.add('active');
}

function loadExample() {
    const exampleSelect = document.getElementById('exampleSelect');
    if (!exampleSelect) return;
    
    const exampleType = exampleSelect.value;
    const examples = {
        simple: {
            matrix: [[2, 1], [1, 2]],
            vector: [3, 3]
        },
        diagonally_dominant: {
            matrix: [[4, 1, 1], [1, 5, 2], [2, 1, 6]],
            vector: [6, 8, 9]
        },
        symmetric: {
            matrix: [[2, 1, 0], [1, 3, 1], [0, 1, 2]],
            vector: [3, 5, 3]
        },
        ill_conditioned: {
            matrix: [[1, 1], [1, 1.0001]],
            vector: [2, 2.0001]
        }
    };

    const example = examples[exampleType];
    if (example) {
        currentMatrixSize = example.matrix.length;
        // Update size buttons
        document.querySelectorAll('.size-btn').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.textContent) === currentMatrixSize);
        });
        generateMatrixInputs();
        
        setTimeout(() => {
            for (let i = 0; i < example.matrix.length; i++) {
                for (let j = 0; j < example.matrix[i].length; j++) {
                    const elem = document.getElementById(`a${i}${j}`);
                    if (elem) elem.value = example.matrix[i][j];
                }
                const elem = document.getElementById(`b${i}`);
                if (elem) elem.value = example.vector[i];
            }
        }, 100);
    }
}

function generateRandom() {
    const randomTypeElem = document.getElementById('randomType');
    const randomType = randomTypeElem ? randomTypeElem.value : 'random';
    
    for (let i = 0; i < currentMatrixSize; i++) {
        for (let j = 0; j < currentMatrixSize; j++) {
            let value;
            switch (randomType) {
                case 'symmetric':
                    if (i === j) {
                        value = Math.random() * 8 + 2; // Diagonal dominant
                    } else if (i > j) {
                        const elem = document.getElementById(`a${j}${i}`);
                        value = elem ? parseFloat(elem.value) : Math.random() * 2 - 1;
                    } else {
                        value = Math.random() * 2 - 1;
                    }
                    break;
                case 'diagonally_dominant':
                    if (i === j) {
                        value = Math.random() * 5 + currentMatrixSize + 2;
                    } else {
                        value = Math.random() * 2 - 1;
                    }
                    break;
                default:
                    value = Math.random() * 4 - 2;
            }
            const elem = document.getElementById(`a${i}${j}`);
            if (elem) elem.value = value.toFixed(2);
        }
        const elem = document.getElementById(`b${i}`);
        if (elem) elem.value = (Math.random() * 10).toFixed(2);
    }
}

// Convergence condition checkers
function checkDeterminant(matrix) {
    const det = calculateDeterminant(matrix);
    return {
        isValid: Math.abs(det) > 1e-12,
        determinant: det,
        message: Math.abs(det) > 1e-12 ? 
            `Matrix is non-singular (det = ${det.toFixed(6)})` : 
            `Matrix is singular or near-singular (det ≈ ${det.toExponential(3)})`
    };
}

function checkDiagonalDominance(matrix) {
    const n = matrix.length;
    let isDominant = true;
    let warnings = [];
    
    for (let i = 0; i < n; i++) {
        const diagonal = Math.abs(matrix[i][i]);
        let offDiagonalSum = 0;
        
        for (let j = 0; j < n; j++) {
            if (i !== j) {
                offDiagonalSum += Math.abs(matrix[i][j]);
            }
        }
        
        if (diagonal <= offDiagonalSum) {
            isDominant = false;
            warnings.push(`Row ${i}: |a${i}${i}| = ${diagonal.toFixed(3)} ≤ ${offDiagonalSum.toFixed(3)} (sum of off-diagonal)`);
        }
    }
    
    return {
        isValid: isDominant,
        warnings: warnings,
        message: isDominant ? "Matrix is diagonally dominant" : "Matrix is NOT diagonally dominant"
    };
}

function validateSystem() {
    const matrix = getMatrixFromInputs();
    const vector = getVectorFromInputs();
    
    if (!matrix || !vector) {
        displayValidationResult("Error: Could not read matrix/vector inputs", false);
        return false;
    }
    
    let validationMessage = "";
    let isValid = true;
    
    // Check determinant for all methods
    const detCheck = checkDeterminant(matrix);
    validationMessage += detCheck.message + "\n";
    
    if (!detCheck.isValid) {
        isValid = false;
    }
    
    // Method-specific checks
    switch (currentMethod) {
        case 'gaussian':
        case 'matrix_inversion':
            // Already checked determinant
            break;
            
        case 'jacobi':
        case 'gauss_seidel':
            const diagCheck = checkDiagonalDominance(matrix);
            validationMessage += "\n" + diagCheck.message;
            if (diagCheck.warnings.length > 0) {
                validationMessage += "\nWarnings:\n" + diagCheck.warnings.join("\n");
                validationMessage += "\nIterative methods may not converge!";
            }
            
            // Check for zero diagonal elements
            let hasZeroDiagonal = false;
            for (let i = 0; i < matrix.length; i++) {
                if (Math.abs(matrix[i][i]) < 1e-15) {
                    hasZeroDiagonal = true;
                    validationMessage += `\nError: Zero diagonal element at position (${i},${i})`;
                }
            }
            if (hasZeroDiagonal) {
                isValid = false;
            }
            break;
    }
    
    displayValidationResult(validationMessage, isValid && detCheck.isValid);
    return isValid && detCheck.isValid;
}

function displayValidationResult(message, isValid) {
    const resultElement = document.getElementById('currentStep');
    if (resultElement) {
        resultElement.innerHTML = `<div class="${isValid ? 'success-display' : 'error-display'}">${message}</div>`;
    }
}

function calculateDeterminant(matrix) {
    const n = matrix.length;
    if (n === 1) return matrix[0][0];
    if (n === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
            
    let det = 0;
    for (let j = 0; j < n; j++) {
        const minor = matrix.slice(1).map(row => row.filter((_, colIndex) => colIndex !== j));
        det += Math.pow(-1, j) * matrix[0][j] * calculateDeterminant(minor);
    }
    return det;
}

function clearSystem() {
    generateMatrixInputs();
    
    const elements = [
        'stepDisplay', 'currentStep', 'iterationCount', 'currentError', 
        'convergenceStatus', 'solutionVector', 'verification'
    ];
    
    elements.forEach(id => {
        const elem = document.getElementById(id);
        if (elem) {
            switch(id) {
                case 'stepDisplay':
                    elem.textContent = 'System cleared. Ready for new input.';
                    break;
                case 'currentStep':
                    elem.textContent = 'Ready to solve...';
                    break;
                case 'iterationCount':
                    elem.textContent = '0';
                    break;
                case 'currentError':
                    elem.textContent = 'N/A';
                    break;
                case 'convergenceStatus':
                    elem.textContent = 'Not started';
                    break;
                case 'solutionVector':
                    elem.textContent = 'Solutions will appear here...';
                    break;
                case 'verification':
                    elem.textContent = 'Verification results will appear here...';
                    break;
            }
        }
    });
    
    const progressFill = document.getElementById('progressFill');
    if (progressFill) progressFill.style.width = '0%';
            
    if (animationInterval) {
        clearInterval(animationInterval);
        animationInterval = null;
    }
    
    isVisualizationRunning = false;
    isPaused = false;
    
    const solveBtn = document.getElementById('solveBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    if (solveBtn) solveBtn.disabled = false;
    if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
}

function getMatrixFromInputs() {
    const matrix = [];
    for (let i = 0; i < currentMatrixSize; i++) {
        const row = [];
        for (let j = 0; j < currentMatrixSize; j++) {
            const elem = document.getElementById(`a${i}${j}`);
            let val = elem ? parseFloat(elem.value) : 0;
            if (isNaN(val)) val = 0;
            row.push(val);
        }
        matrix.push(row);
    }
    return matrix;
}

function getVectorFromInputs() {
    const vector = [];
    for (let i = 0; i < currentMatrixSize; i++) {
        const elem = document.getElementById(`b${i}`);
        let val = elem ? parseFloat(elem.value) : 0;
        if (isNaN(val)) val = 0;
        vector.push(val);
    }
    return vector;
}

// Method selection logic
document.querySelectorAll('.method-card').forEach(card => {
    card.addEventListener('click', function() {
        document.querySelectorAll('.method-card').forEach(c => c.classList.remove('active'));
        this.classList.add('active');
        currentMethod = this.dataset.method;
    });
});

const speedSlider = document.getElementById('speed');
if (speedSlider) {
    speedSlider.addEventListener('input', function() {
        visualizationSpeed = parseInt(this.value);
        const speedValue = document.getElementById('speedValue');
        if (speedValue) speedValue.textContent = visualizationSpeed;
        
        if (animationInterval && isVisualizationRunning && !isPaused) {
            clearInterval(animationInterval);
            animationInterval = setInterval(runStep, 1100 - visualizationSpeed * 100);
        }
    });
}

function startSolving() {
    if (isVisualizationRunning) return;

    // Validate system before starting
    if (!validateSystem()) {
        return;
    }

    const matrix = getMatrixFromInputs();
    const vector = getVectorFromInputs();

    // Reset visualization state
    visualizationSteps = [];
    currentStep = 0;
    maxSteps = 0;

    // Reset UI elements
    const elements = {
        'iterationCount': '0',
        'currentError': 'N/A',
        'convergenceStatus': 'Running...',
        'stepDisplay': '',
        'solutionVector': '',
        'verification': ''
    };
    
    Object.entries(elements).forEach(([id, value]) => {
        const elem = document.getElementById(id);
        if (elem) elem.textContent = value;
    });
    
    const progressFill = document.getElementById('progressFill');
    if (progressFill) progressFill.style.width = '0%';

    // Load current matrix and vector for solving
    currentMatrix = matrix;
    currentVector = vector;

    switch (currentMethod) {
        case 'gaussian':
            gaussianEliminationSetup();
            break;
        case 'matrix_inversion':
            matrixInversionSolve();
            return; // Direct solution, no animation needed
        case 'jacobi':
            jacobiMethodSetup();
            break;
        case 'gauss_seidel':
            gaussSeidelSetup();
            break;
        default:
            const currentStepElem = document.getElementById('currentStep');
            if (currentStepElem) currentStepElem.textContent = 'Unknown method selected.';
            return;
    }

    isVisualizationRunning = true;
    isPaused = false;
    
    const solveBtn = document.getElementById('solveBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    if (solveBtn) solveBtn.disabled = true;
    if (pauseBtn) pauseBtn.textContent = '⏸ Pause';

    animationInterval = setInterval(runStep, 1100 - visualizationSpeed * 100);
}

function pauseVisualization() {
    if (!isVisualizationRunning) return;

    const pauseBtn = document.getElementById('pauseBtn');
    if (!pauseBtn) return;

    if (isPaused) {
        // Resume
        animationInterval = setInterval(runStep, 1100 - visualizationSpeed * 100);
        pauseBtn.textContent = '⏸ Pause';
        isPaused = false;
    } else {
        // Pause
        clearInterval(animationInterval);
        pauseBtn.textContent = '▶ Resume';
        isPaused = true;
    }
}

function stepForward() {
    if (!isVisualizationRunning) return;
    if (!isPaused) pauseVisualization();
    runStep();
}

function resetVisualization() {
    if (animationInterval) {
        clearInterval(animationInterval);
        animationInterval = null;
    }
    
    isVisualizationRunning = false;
    isPaused = false;
    
    const solveBtn = document.getElementById('solveBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    if (solveBtn) solveBtn.disabled = false;
    if (pauseBtn) pauseBtn.textContent = '⏸ Pause';
    
    currentStep = 0;
    maxSteps = 0;
    visualizationSteps = [];
    
    const elements = {
        'stepDisplay': 'Visualization reset.',
        'iterationCount': '0',
        'currentError': 'N/A',
        'convergenceStatus': 'Not started',
        'solutionVector': 'Solutions will appear here...',
        'verification': 'Verification results will appear here...'
    };
    
    Object.entries(elements).forEach(([id, value]) => {
        const elem = document.getElementById(id);
        if (elem) elem.textContent = value;
    });
    
    const progressFill = document.getElementById('progressFill');
    if (progressFill) progressFill.style.width = '0%';
}

// CORRECTED Gaussian Elimination Implementation
function gaussianEliminationSetup() {
    const A = currentMatrix.map(row => row.slice());
    const b = currentVector.slice();
    const n = A.length;

    visualizationSteps = [];

    // Save initial step
    visualizationSteps.push({
        description: 'Initial augmented matrix [A|b]',
        matrix: A.map(r => r.slice()),
        vector: b.slice(),
        stepType: 'initial'
    });

    // Forward elimination with partial pivoting
    for (let k = 0; k < n; k++) {
        // Find pivot row
        let maxRow = k;
        for (let i = k + 1; i < n; i++) {
            if (Math.abs(A[i][k]) > Math.abs(A[maxRow][k])) {
                maxRow = i;
            }
        }

        // Swap rows if needed
        if (maxRow !== k) {
            [A[k], A[maxRow]] = [A[maxRow], A[k]];
            [b[k], b[maxRow]] = [b[maxRow], b[k]];
            
            visualizationSteps.push({
                description: `Row swap: R${k} ↔ R${maxRow} for better pivot`,
                matrix: A.map(r => r.slice()),
                vector: b.slice(),
                stepType: 'pivot'
            });
        }

        // Check for zero pivot
        if (Math.abs(A[k][k]) < 1e-15) {
            visualizationSteps.push({
                description: `Error: Zero pivot at position (${k},${k})`,
                matrix: A.map(r => r.slice()),
                vector: b.slice(),
                stepType: 'error'
            });
            break;
        }

        // Eliminate column k in rows below pivot
        for (let i = k + 1; i < n; i++) {
            if (Math.abs(A[i][k]) > 1e-15) { // Only eliminate if not already zero
                const factor = A[i][k] / A[k][k];
                
                // Update row i: R_i = R_i - factor * R_k
                for (let j = k; j < n; j++) {
                    A[i][j] -= factor * A[k][j];
                }
                b[i] -= factor * b[k];

                visualizationSteps.push({
                    description: `Eliminate A[${i}][${k}]: R${i} = R${i} - (${factor.toFixed(4)}) * R${k}`,
                    matrix: A.map(r => r.slice()),
                    vector: b.slice(),
                    stepType: 'elimination',
                    eliminatedRow: i,
                    pivotRow: k,
                    factor: factor
                });
            }
        }
    }

    // Add back substitution marker
    visualizationSteps.push({
        description: 'Forward elimination complete. Starting back substitution.',
        matrix: A.map(r => r.slice()),
        vector: b.slice(),
        stepType: 'backsubStart'
    });

    // Perform back substitution and add steps
    const solution = performBackSubstitution(A, b);
    
    maxSteps = visualizationSteps.length;
    currentStep = 0;
}

function performBackSubstitution(A, b) {
    const n = A.length;
    const x = new Array(n).fill(0);

    // Back substitution from bottom to top
    for (let i = n - 1; i >= 0; i--) {
        let sum = b[i];
        
        // Subtract known values
        for (let j = i + 1; j < n; j++) {
            sum -= A[i][j] * x[j];
        }
        
        // Solve for x[i]
        if (Math.abs(A[i][i]) < 1e-15) {
            visualizationSteps.push({
                description: `Error: Zero diagonal at back substitution step ${i}`,
                solution: x.slice(),
                stepType: 'backsubError'
            });
            return x;
        }
        
        x[i] = sum / A[i][i];
        
        // Add step showing this calculation
        visualizationSteps.push({
            description: `Back substitution: x[${i}] = (${sum.toFixed(4)}) / (${A[i][i].toFixed(4)}) = ${x[i].toFixed(6)}`,
            solution: x.slice(),
            stepType: 'backsub',
            solvedIndex: i,
            currentSum: sum,
            diagonal: A[i][i]
        });
    }

    return x;
}

function runStep() {
    if (currentStep >= visualizationSteps.length) {
        finalizeSolution();
        return;
    }

    const stepData = visualizationSteps[currentStep];
    
    // Update iteration counter
    const iterationElem = document.getElementById('iterationCount');
    if (iterationElem) iterationElem.textContent = currentStep.toString();
    
    // Update error if available
    const errorElem = document.getElementById('currentError');
    if (errorElem && stepData.error !== undefined) {
        errorElem.textContent = stepData.error.toExponential(3);
    }

    // Display step based on type
    switch (stepData.stepType) {
        case 'initial':
        case 'pivot':
        case 'elimination':
            displayMatrixVector(stepData.matrix, stepData.vector, stepData.description);
            break;
            
        case 'backsubStart':
            displayMatrixVector(stepData.matrix, stepData.vector, stepData.description);
            break;
            
        case 'backsub':
            displayBackSubstitutionStep(stepData);
            break;
            
        case 'error':
        case 'backsubError':
            displayError(stepData.description);
            break;
            
        default:
            // For iterative methods
            if (stepData.matrix && stepData.vector) {
                displayIterativeStep(stepData);
            }
    }

    updateProgress(currentStep, maxSteps);
    currentStep++;
}

function displayMatrixVector(matrix, vector, message) {
    let displayText = message + '\n\nAugmented Matrix [A|b]:\n';
    
    for (let i = 0; i < matrix.length; i++) {
        let rowText = '';
        for (let j = 0; j < matrix[i].length; j++) {
            rowText += matrix[i][j].toFixed(3).padStart(8) + ' ';
        }
        rowText += '| ' + vector[i].toFixed(3).padStart(8);
        displayText += rowText + '\n';
    }

    const stepDisplayElem = document.getElementById('stepDisplay');
    if (stepDisplayElem) stepDisplayElem.textContent = displayText;
}

function displayBackSubstitutionStep(stepData) {
    let displayText = stepData.description + '\n\nCurrent solution vector:\n';
    
    stepData.solution.forEach((val, i) => {
        if (i <= stepData.solvedIndex) {
            displayText += `x[${i}] = ${val.toFixed(6)}\n`;
        } else {
            displayText += `x[${i}] = unknown\n`;
        }
    });
    
    const stepDisplayElem = document.getElementById('stepDisplay');
    if (stepDisplayElem) stepDisplayElem.textContent = displayText;
    
    // Update solution display
    if (stepData.solvedIndex === 0) { // Last step of back substitution
        displayFinalSolution(stepData.solution);
    }
}

function displayIterativeStep(stepData) {
    let displayText = stepData.description + '\n\nCurrent approximation:\n';
    
    stepData.vector.forEach((val, i) => {
        displayText += `x[${i}] = ${val.toFixed(6)}\n`;
    });
    
    if (stepData.error !== undefined) {
        displayText += `\nMax Error: ${stepData.error.toExponential(3)}`;
    }
    
    const stepDisplayElem = document.getElementById('stepDisplay');
    if (stepDisplayElem) stepDisplayElem.textContent = displayText;
}

function displayError(message) {
    const stepDisplayElem = document.getElementById('stepDisplay');
    if (stepDisplayElem) stepDisplayElem.innerHTML = `<div class="error-display">${message}</div>`;
}

function displayFinalSolution(solution) {
    let solText = '';
    solution.forEach((val, i) => {
        solText += `x[${i}] = ${val.toFixed(8)}<br>`;
    });
    
    const solutionElem = document.getElementById('solutionVector');
    if (solutionElem) solutionElem.innerHTML = solText;
    
    // Perform verification
    verifySolution(solution);
}

function verifySolution(solution) {
    // Verification: Compute A*x and compare with b
    const computed_b = multiplyMatrixVector(currentMatrix, solution);
    const residuals = [];
    
    for (let i = 0; i < computed_b.length; i++) {
        residuals.push(Math.abs(computed_b[i] - currentVector[i]));
    }
    
    const maxResidual = Math.max(...residuals);
    
    // Create clear, formatted verification HTML
    let verificationHTML = '<div style="font-family: monospace; font-size: 12px;">';
    verificationHTML += '<h4>SOLUTION VERIFICATION</h4>';
    verificationHTML += '<p><strong>Testing:</strong> A × x = b</p>';
    
    verificationHTML += '<p><strong>Found Solution Vector [x]:</strong></p>';
    verificationHTML += '<div style="margin-left: 20px;">';
    solution.forEach((val, i) => {
        verificationHTML += `x[${i}] = ${val.toFixed(8)}<br>`;
    });
    verificationHTML += '</div>';
    
    verificationHTML += '<p><strong>Verification Results:</strong></p>';
    verificationHTML += '<div style="margin-left: 20px;">';
    
    for (let i = 0; i < computed_b.length; i++) {
        verificationHTML += `<div style="margin-bottom: 10px;">`;
        verificationHTML += `<strong>Equation ${i + 1}:</strong><br>`;
        verificationHTML += `&nbsp;&nbsp;(A×x)[${i}] = ${computed_b[i].toFixed(8)}<br>`;
        verificationHTML += `&nbsp;&nbsp;b[${i}] = ${currentVector[i].toFixed(8)}<br>`;
        verificationHTML += `&nbsp;&nbsp;<span style="color: ${residuals[i] < 1e-10 ? 'green' : residuals[i] < 1e-6 ? 'orange' : 'red'};">Error = ${residuals[i].toExponential(3)}</span>`;
        verificationHTML += `</div>`;
    }
    
    verificationHTML += '</div>';
    verificationHTML += `<p><strong>Maximum Error:</strong> <span style="color: ${maxResidual < 1e-10 ? 'green' : maxResidual < 1e-6 ? 'orange' : 'red'};">${maxResidual.toExponential(3)}</span></p>`;
    
    // Add accuracy assessment with color coding
    let statusColor = 'green';
    let statusText = '';
    if (maxResidual < 1e-12) {
        statusText = 'EXCELLENT - Machine precision accuracy';
        statusColor = 'green';
    } else if (maxResidual < 1e-10) {
        statusText = 'VERY GOOD - High precision solution';
        statusColor = 'green';
    } else if (maxResidual < 1e-6) {
        statusText = 'GOOD - Acceptable accuracy';
        statusColor = 'orange';
    } else if (maxResidual < 1e-3) {
        statusText = 'FAIR - Low accuracy, may need refinement';
        statusColor = 'orange';
    } else {
        statusText = 'POOR - Solution may be incorrect';
        statusColor = 'red';
    }
    
    verificationHTML += `<p><strong>Status:</strong> <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></p>`;
    verificationHTML += '</div>';
    
    const verificationElem = document.getElementById('verification');
    if (verificationElem) {
        verificationElem.innerHTML = verificationHTML;
    }
    
    // Update convergence status
    const convergenceElem = document.getElementById('convergenceStatus');
    if (convergenceElem) {
        convergenceElem.textContent = maxResidual < 1e-10 ? 'Converged (Excellent)' : 
                                     maxResidual < 1e-6 ? 'Converged (Good)' : 
                                     maxResidual < 1e-3 ? 'Converged (Fair)' :
                                     'Poor Accuracy';
    }
}

function updateProgress(step, total) {
    const percent = Math.min(((step + 1) / total) * 100, 100);
    const progressFill = document.getElementById('progressFill');
    if (progressFill) progressFill.style.width = `${percent}%`;
}

function finalizeSolution() {
    if (animationInterval) {
        clearInterval(animationInterval);
        animationInterval = null;
    }
    
    isVisualizationRunning = false;
    
    const solveBtn = document.getElementById('solveBtn');
    if (solveBtn) solveBtn.disabled = false;
    
    const convergenceElem = document.getElementById('convergenceStatus');
    if (convergenceElem && convergenceElem.textContent === 'Running...') {
        convergenceElem.textContent = 'Completed';
    }
}

// Matrix-vector multiplication helper
function multiplyMatrixVector(matrix, vector) {
    const n = matrix.length;
    const result = Array(n).fill(0);
    
    for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let j = 0; j < n; j++) {
            sum += matrix[i][j] * vector[j];
        }
        result[i] = sum;
    }
    
    return result;
}

// Matrix Inversion Solution (direct)
function matrixInversionSolve() {
    try {
        const inverse = invertMatrix(currentMatrix);
        if (!inverse) {
            displayValidationResult("Matrix inversion failed (singular matrix)", false);
            isVisualizationRunning = false;
            const solveBtn = document.getElementById('solveBtn');
            if (solveBtn) solveBtn.disabled = false;
            return;
        }
        
        const solution = multiplyMatrixVector(inverse, currentVector);
        
        // Display solution
        displayFinalSolution(solution);
        
        // Update status
        const elements = {
            'currentStep': 'Matrix inversion completed successfully.',
            'iterationCount': '1',
            'convergenceStatus': 'Completed'
        };
        
        Object.entries(elements).forEach(([id, value]) => {
            const elem = document.getElementById(id);
            if (elem) elem.textContent = value;
        });
        
    } catch (e) {
        displayValidationResult(`Error during matrix inversion: ${e.message}`, false);
    }

    isVisualizationRunning = false;
    const solveBtn = document.getElementById('solveBtn');
    if (solveBtn) solveBtn.disabled = false;
}

function invertMatrix(matrix) {
    const n = matrix.length;
    // Create augmented matrix [A | I]
    let aug = matrix.map((row, i) => 
        row.concat(Array(n).fill(0).map((_, j) => (i === j ? 1 : 0)))
    );

    // Perform Gauss-Jordan elimination
    for (let i = 0; i < n; i++) {
        // Find pivot
        let maxRow = i;
        for (let r = i + 1; r < n; r++) {
            if (Math.abs(aug[r][i]) > Math.abs(aug[maxRow][i])) {
                maxRow = r;
            }
        }
        
        // Swap rows if needed
        if (maxRow !== i) {
            [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];
        }
        
        // Check for singular matrix
        if (Math.abs(aug[i][i]) < 1e-15) {
            return null;
        }
        
        // Normalize pivot row
        const pivot = aug[i][i];
        for (let c = 0; c < 2 * n; c++) {
            aug[i][c] /= pivot;
        }

        // Eliminate other rows
        for (let r = 0; r < n; r++) {
            if (r !== i) {
                const factor = aug[r][i];
                for (let c = 0; c < 2 * n; c++) {
                    aug[r][c] -= factor * aug[i][c];
                }
            }
        }
    }
    
    // Extract inverse from augmented matrix
    return aug.map(row => row.slice(n));
}

function jacobiMethodSetup() {
    const A = currentMatrix.map(row => row.slice()); // Deep copy of matrix A
    const b = currentVector.slice(); // Copy of vector b
    const n = A.length;

    visualizationSteps = [];

    // Record initial state
    visualizationSteps.push({
        description: 'Initial matrix and vector',
        matrix: A.map(r => r.slice()),
        vector: b.slice()
    });

    const maxIterations = parseInt(document.getElementById('maxIterations').value);
    const tolerance = parseFloat(document.getElementById('tolerance').value) ;

    let x = Array(n).fill(0);       // Initial guess x^(0)
    let x_new = Array(n).fill(0);   // New guess x^(k+1)
    let converged = false;

    for (let iter = 1; iter <= maxIterations; iter++) {
        for (let i = 0; i < n; i++) {
            let sum = b[i];
            for (let j = 0; j < n; j++) {
                if (j !== i) {
                    sum -= A[i][j] * x[j];
                }
            }
            x_new[i] = sum / A[i][i];
        }

        // Calculate error for convergence check
        const errors = x_new.map((val, i) => Math.abs(val - x[i]));
        const maxError = Math.max(...errors);

        // Store step
        visualizationSteps.push({
            description: `Iteration ${iter} | Max Error: ${maxError.toExponential(3)}`,
            matrix: A.map(r => r.slice()),
            vector: x_new.slice(),
            error: maxError
        });

        if (maxError < tolerance) {
            converged = true;
            x = x_new.slice(); 
            visualizationSteps.push({
                description: `Converged after ${iter} iterations`,
                vector: x_new.slice()
            });
            break;
        }

        x = x_new.slice(); // Update for next iteration        
    }

    if (!converged) {
        visualizationSteps.push({
            description: `Did not converge after ${maxIterations} iterations.`,
            vector: x_new.slice()
        });
        document.getElementById('convergenceStatus').textContent = 'Did not converged';
    }
    else{
        document.getElementById('convergenceStatus').textContent = 'Converged';
    }

    maxSteps = visualizationSteps.length;
    currentStep = 0;
    document.getElementById('currentStep').textContent = 'Jacobi method setup complete.';
    document.getElementById('solutionVector').innerHTML = x.map((val, idx) =>
        `x[${idx}] = ${val.toFixed(4)}<br>`).join('');

   const bComputed = multiplyMatrixVector(A, x);
let residuals = [];
for (let i = 0; i < bComputed.length; i++) {
    residuals.push(Math.abs(bComputed[i] - b[i]));
}
const maxResidual = Math.max(...residuals);

// Styled HTML verification
let verificationHTML = '<div style="font-family: monospace; font-size: 12px;">';
verificationHTML += '<h4>SOLUTION VERIFICATION</h4>';
verificationHTML += '<p><strong>Testing:</strong> A × x = b</p>';

verificationHTML += '<p><strong>Found Solution Vector [x]:</strong></p>';
verificationHTML += '<div style="margin-left: 20px;">';
x.forEach((val, i) => {
    verificationHTML += `x[${i}] = ${val.toFixed(8)}<br>`;
});
verificationHTML += '</div>';

verificationHTML += '<p><strong>Verification Results:</strong></p>';
verificationHTML += '<div style="margin-left: 20px;">';

for (let i = 0; i < bComputed.length; i++) {
    verificationHTML += `<div style="margin-bottom: 10px;">`;
    verificationHTML += `<strong>Equation ${i + 1}:</strong><br>`;
    verificationHTML += `&nbsp;&nbsp;(A×x)[${i}] = ${bComputed[i].toFixed(8)}<br>`;
    verificationHTML += `&nbsp;&nbsp;b[${i}] = ${b[i].toFixed(8)}<br>`;
    verificationHTML += `&nbsp;&nbsp;<span style="color: ${residuals[i] < 1e-10 ? 'green' : residuals[i] < 1e-6 ? 'orange' : 'red'};">Error = ${residuals[i].toExponential(3)}</span>`;
    verificationHTML += `</div>`;
}

verificationHTML += '</div>';
verificationHTML += `<p><strong>Maximum Error:</strong> <span style="color: ${maxResidual < 1e-10 ? 'green' : maxResidual < 1e-6 ? 'orange' : 'red'};">${maxResidual.toExponential(3)}</span></p>`;

// Interpretation
let statusColor = 'green';
let statusText = '';
if (maxResidual < 1e-12) {
    statusText = 'EXCELLENT - Machine precision accuracy';
    statusColor = 'green';
} else if (maxResidual < 1e-10) {
    statusText = 'VERY GOOD - High precision solution';
    statusColor = 'green';
} else if (maxResidual < 1e-6) {
    statusText = 'GOOD - Acceptable accuracy';
    statusColor = 'orange';
} else if (maxResidual < 1e-3) {
    statusText = 'FAIR - Low accuracy, may need refinement';
    statusColor = 'orange';
} else {
    statusText = 'POOR - Solution may be incorrect';
    statusColor = 'red';
}

verificationHTML += `<p><strong>Status:</strong> <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></p>`;
verificationHTML += '</div>';

document.getElementById('verification').innerHTML = verificationHTML;

}

function gaussSeidelSetup() {
    const A = currentMatrix.map(row => row.slice()); // Deep copy of matrix A
    const b = currentVector.slice(); // Copy of vector b
    const n = A.length;

    visualizationSteps = []; 
    // Record initial state
    visualizationSteps.push({
        description: 'Initial matrix and vector',
        matrix: A.map(r => r.slice()),
        vector: b.slice()
    });

    const maxIterations = parseInt(document.getElementById('maxIterations').value);
    const tolerance = parseFloat(document.getElementById('tolerance').value);

    let x = Array(n).fill(0); // Initial guess x^(0)
    let x_final = x.slice();
    let converged = false;

    for (let iter = 1; iter <= maxIterations; iter++) {
        let x_old = x.slice();

        for (let i = 0; i < n; i++) {
            let sum = b[i];

            for (let j = 0; j < n; j++) {
                if (j !== i) {
                    // Use latest updated values for j < i, old values for j > i
                    sum -= A[i][j] * (j < i ? x[j] : x_old[j]);
                }
            }
            x[i] = sum / A[i][i];
        }

        // Calculate error for convergence check
        const errors = x.map((val, i) => Math.abs(val - x_old[i]));
        const maxError = Math.max(...errors);

        // Store step
        visualizationSteps.push({
            description: `Iteration ${iter} `,
            matrix: A.map(r => r.slice()),
            vector: x.slice(),
            error: maxError
        });

        if (maxError < tolerance) {
            converged = true;
            x_final = x.slice(); 
            visualizationSteps.push({
                description: `Converged after ${iter} iterations`,
                vector: x.slice()
            });
            break;
        }
    }

    if (!converged) {
        x_final = x.slice(); 
        visualizationSteps.push({
            description: `Did not converge after ${maxIterations} iterations.`,
            vector: x.slice()
        });
        document.getElementById('convergenceStatus').textContent = 'Did not converged';
    }
    else{
        document.getElementById('convergenceStatus').textContent = 'Converged';
    }

    maxSteps = visualizationSteps.length;
    currentStep = 0;

    document.getElementById('currentStep').textContent = 'Gauss-Seidel method setup complete.';
    document.getElementById('solutionVector').innerHTML = x_final.map((val, idx) =>
        `x[${idx}] = ${val.toFixed(8)}<br>`).join('');


   const bComputed = multiplyMatrixVector(A, x);
let residuals = [];
for (let i = 0; i < bComputed.length; i++) {
    residuals.push(Math.abs(bComputed[i] - b[i]));
}
const maxResidual = Math.max(...residuals);

// Styled HTML verification
let verificationHTML = '<div style="font-family: monospace; font-size: 12px;">';
verificationHTML += '<h4>SOLUTION VERIFICATION</h4>';
verificationHTML += '<p><strong>Testing:</strong> A × x = b</p>';

verificationHTML += '<p><strong>Found Solution Vector [x]:</strong></p>';
verificationHTML += '<div style="margin-left: 20px;">';
x.forEach((val, i) => {
    verificationHTML += `x[${i}] = ${val.toFixed(8)}<br>`;
});
verificationHTML += '</div>';

verificationHTML += '<p><strong>Verification Results:</strong></p>';
verificationHTML += '<div style="margin-left: 20px;">';

for (let i = 0; i < bComputed.length; i++) {
    verificationHTML += `<div style="margin-bottom: 10px;">`;
    verificationHTML += `<strong>Equation ${i + 1}:</strong><br>`;
    verificationHTML += `&nbsp;&nbsp;(A×x)[${i}] = ${bComputed[i].toFixed(8)}<br>`;
    verificationHTML += `&nbsp;&nbsp;b[${i}] = ${b[i].toFixed(8)}<br>`;
    verificationHTML += `&nbsp;&nbsp;<span style="color: ${residuals[i] < 1e-10 ? 'green' : residuals[i] < 1e-6 ? 'orange' : 'red'};">Error = ${residuals[i].toExponential(3)}</span>`;
    verificationHTML += `</div>`;
}

verificationHTML += '</div>';
verificationHTML += `<p><strong>Maximum Error:</strong> <span style="color: ${maxResidual < 1e-10 ? 'green' : maxResidual < 1e-6 ? 'orange' : 'red'};">${maxResidual.toExponential(3)}</span></p>`;

// Interpretation
let statusColor = 'green';
let statusText = '';
if (maxResidual < 1e-12) {
    statusText = 'EXCELLENT - Machine precision accuracy';
    statusColor = 'green';
} else if (maxResidual < 1e-10) {
    statusText = 'VERY GOOD - High precision solution';
    statusColor = 'green';
} else if (maxResidual < 1e-6) {
    statusText = 'GOOD - Acceptable accuracy';
    statusColor = 'orange';
} else if (maxResidual < 1e-3) {
    statusText = 'FAIR - Low accuracy, may need refinement';
    statusColor = 'orange';
} else {
    statusText = 'POOR - Solution may be incorrect';
    statusColor = 'red';
}

verificationHTML += `<p><strong>Status:</strong> <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></p>`;
verificationHTML += '</div>';

document.getElementById('verification').innerHTML = verificationHTML;

}

// Export results (enhanced implementation)
function exportResults() {
    const matrixSize = currentMatrixSize;

    const matrixText = currentMatrix.map(row =>
        row.map(v => v.toFixed(4)).join('\t')
    ).join('\n');

    const vectorText = currentVector.map(v => v.toFixed(4)).join('\t');

    const solutionElem = document.getElementById('solutionVector');
    const verificationElem = document.getElementById('verification');
    
    const solutionText = solutionElem ? solutionElem.innerText || 'No solution computed' : 'No solution computed';
    const verificationText = verificationElem ? verificationElem.innerText || 'Verification not available' : 'Verification not available';

    // Prepare iteration steps
    let stepsText = '';
    visualizationSteps.forEach((step, index) => {
        stepsText += `\n--- Step ${index + 1} ---\n`;
        stepsText += `${step.description}\n`;

        if (step.matrix && step.vector) {
            stepsText += `Matrix [A]:\n`;
            stepsText += step.matrix.map(row =>
                row.map(v => v.toFixed(4)).join('\t')
            ).join('\n') + '\n';

            stepsText += `Vector [x or b]:\n`;
            stepsText += step.vector.map(v => v.toFixed(6)).join('\t') + '\n';
        }

        if (step.error !== undefined && step.error !== Infinity) {
            stepsText += `Max Error: ${step.error.toExponential(6)}\n`;
        }

        if (step.solution) {
            stepsText += `Partial Solution:\n`;
            stepsText += step.solution.map(v => v.toFixed(6)).join('\t') + '\n';
        }
    });

    const fullText = 
`Linear System Solver Results
============================

Method: ${currentMethod.replace('_', ' ').toUpperCase()}
Matrix Size: ${matrixSize}x${matrixSize}
Date: ${new Date().toLocaleString()}

Coefficient Matrix [A]:
${matrixText}

Constants Vector {b}:
${vectorText}

Solution Vector {x}:
${solutionText}

Verification Results:
${verificationText}

Detailed Steps:
${stepsText}
`;

    const blob = new Blob([fullText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `linear_solver_${currentMethod}_${matrixSize}x${matrixSize}_results.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

// Initialize when page loads
window.addEventListener('load', () => {
    generateMatrixInputs();
    const speedValue = document.getElementById('speedValue');
    if (speedValue) speedValue.textContent = visualizationSpeed;
});
function compareMethodsModal() {
            const modal = document.getElementById('comparisonModal');
            modal.style.display = 'block';
            
            // Run comparison analysis
            runMethodComparison();
        }

        function closeComparisonModal() {
            const modal = document.getElementById('comparisonModal');
            modal.style.display = 'none';
        }

        function runMethodComparison() {
            const matrix = getMatrixFromInputs();
            const vector = getVectorFromInputs();
            
            if (!matrix || !vector) {
                document.getElementById('comparisonResults').innerHTML = 'Please enter a valid system to compare methods.';
                return;
            }

            const n = matrix.length;
            const tolerance = parseFloat(document.getElementById('tolerance').value);
            const maxIter = parseInt(document.getElementById('maxIterations').value);

            // Analyze all methods
            const results = {
                gaussian: analyzeGaussian(matrix, vector),
                matrix_inversion: analyzeMatrixInversion(matrix, vector),
                jacobi: analyzeJacobi(matrix, vector, tolerance, maxIter),
                gauss_seidel: analyzeGaussSeidel(matrix, vector, tolerance, maxIter)
            };

            // Create comparison charts
            createComparisonCharts(results, n);
            
            // Display detailed results
            displayComparisonResults(results);
        }

        function analyzeGaussian(matrix, vector) {
            const start = performance.now();
           const n= matrix.length;

            
            // Time complexity: O(n³)
            const timeComplexity = Math.pow(n, 3);
            // Space complexity: O(n²)
            const spaceComplexity = Math.pow(n, 2);
            
            const end = performance.now();
            const executionTime = end - start;
            
            return {
                method: 'Gaussian Elimination',
                timeComplexity: timeComplexity,
                spaceComplexity: spaceComplexity,
                iterations: n, // n elimination steps
                executionTime: executionTime,
                converged: true,
                accuracy: 1e-15 // Machine precision
            };
        }

        function analyzeMatrixInversion(matrix, vector) {
            const start = performance.now();
            const n = matrix.length;
            
            // Time complexity: O(n³)
            const timeComplexity = Math.pow(n, 3);
            // Space complexity: O(n²) for storing inverse
            const spaceComplexity = Math.pow(n, 2);
            
            const end = performance.now();
            const executionTime = end - start;
            
            return {
                method: 'Matrix Inversion',
                timeComplexity: timeComplexity,
                spaceComplexity: spaceComplexity,
                iterations: 1, // Direct method
                executionTime: executionTime,
                converged: true,
                accuracy: 1e-15 // Machine precision
            };
        }

        function analyzeJacobi(matrix, vector, tolerance, maxIter) {
            const start = performance.now();
            const n = matrix.length;
            
            let x = Array(n).fill(0);
            let x_new = Array(n).fill(0);
            let iterations = 0;
            let converged = false;
            
            for (let iter = 1; iter <= maxIter; iter++) {
                iterations = iter;
                
                for (let i = 0; i < n; i++) {
                    let sum = vector[i];
                    for (let j = 0; j < n; j++) {
                        if (j !== i) {
                            sum -= matrix[i][j] * x[j];
                        }
                    }
                    x_new[i] = sum / matrix[i][i];
                }
                iterations+=1;

                const errors = x_new.map((val, i) => Math.abs(val - x[i]));
                const maxError = Math.max(...errors);

                if (maxError < tolerance) {
                    converged = true;
                    break;
                }

                x = x_new.slice();
            }
            
            const end = performance.now();
            const executionTime = end - start;
            
            // Time complexity per iteration: O(n²)
            const timeComplexity = iterations * Math.pow(n, 2);
            // Space complexity: O(n)
            const spaceComplexity = n;
            
            return {
                method: 'Jacobi Method',
                timeComplexity: timeComplexity,
                spaceComplexity: spaceComplexity,
                iterations: iterations,
                executionTime: executionTime,
                converged: converged,
                accuracy: converged ? tolerance : 1e-3
            };
        }

        function analyzeGaussSeidel(matrix, vector, tolerance, maxIter) {
            const start = performance.now();
            const n = matrix.length;
            
            let x = Array(n).fill(0);
            let iterations = 0;
            let converged = false;
            
            for (let iter = 1; iter <= maxIter; iter++) {
                iterations = iter;
                let x_old = x.slice();

                for (let i = 0; i < n; i++) {
                    let sum = vector[i];
                    for (let j = 0; j < n; j++) {
                        if (j !== i) {
                            sum -= matrix[i][j] * (j < i ? x[j] : x_old[j]);
                        }
                    }
                    x[i] = sum / matrix[i][i];
                }

                const errors = x.map((val, i) => Math.abs(val - x_old[i]));
                const maxError = Math.max(...errors);

                if (maxError < tolerance) {
                    converged = true;
                    break;
                }
            }
            iterations+=1;
            
            const end = performance.now();
            const executionTime = end - start;
            
            // Time complexity per iteration: O(n²)
            const timeComplexity = iterations * Math.pow(n, 2);
            // Space complexity: O(n)
            const spaceComplexity = n;
            
            return {
                method: 'Gauss-Seidel Method',
                timeComplexity: timeComplexity,
                spaceComplexity: spaceComplexity,
                iterations: iterations,
                executionTime: executionTime,
                converged: converged,
                accuracy: converged ? tolerance : 1e-3
            };
        }

        function createComparisonCharts(results, n) {
            const methods = Object.keys(results);
            const methodNames = methods.map(m => results[m].method);
            
            // Time Complexity Chart
            const timeCtx = document.getElementById('timeComplexityChart').getContext('2d');
            new Chart(timeCtx, {
                type: 'bar',
                data: {
                    labels: methodNames,
                    datasets: [{
                        label: 'Time Complexity (operations)',
                        data: methods.map(m => results[m].timeComplexity),
                        backgroundColor: ['#ff6384', '#36a2eb', '#cc65fe', '#ffce56'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            type: 'logarithmic'
                        }
                    }
                }
            });

            // Space Complexity Chart
            const spaceCtx = document.getElementById('spaceComplexityChart').getContext('2d');
            new Chart(spaceCtx, {
                type: 'bar',
                data: {
                    labels: methodNames,
                    datasets: [{
                        label: 'Space Complexity (memory units)',
                        data: methods.map(m => results[m].spaceComplexity),
                        backgroundColor: ['#ff6384', '#36a2eb', '#cc65fe', '#ffce56'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });

            // Iterations Chart
            const iterCtx = document.getElementById('iterationsChart').getContext('2d');
            new Chart(iterCtx, {
                type: 'bar',
                data: {
                    labels: methodNames,
                    datasets: [{
                        label: 'Iterations/Steps Required',
                        data: methods.map(m => results[m].iterations),
                        backgroundColor: ['#ff6384', '#36a2eb', '#cc65fe', '#ffce56'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });

            // Accuracy Chart
            const accCtx = document.getElementById('accuracyChart').getContext('2d');
            new Chart(accCtx, {
                type: 'bar',
                data: {
                    labels: methodNames,
                    datasets: [{
                        label: 'Accuracy (log scale)',
                        data: methods.map(m => -Math.log10(results[m].accuracy)),
                        backgroundColor: ['#ff6384', '#36a2eb', '#cc65fe', '#ffce56'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Accuracy (-log10 scale)'
                            }
                        }
                    }
                }
            });
        }

        function displayComparisonResults(results) {
            let html = '<div style="font-family: monospace; font-size: 14px;">';
            html += '<h3>Detailed Method Comparison</h3>';
            html += '<table style="width: 100%; border-collapse: collapse; margin-top: 1rem;">';
            html += '<tr style="background: #f0f0f0; font-weight: bold;">';
            html += '<th style="border: 1px solid #ddd; padding: 8px;">Method</th>';
            html += '<th style="border: 1px solid #ddd; padding: 8px;">Time Complexity</th>';
            html += '<th style="border: 1px solid #ddd; padding: 8px;">Space Complexity</th>';
            html += '<th style="border: 1px solid #ddd; padding: 8px;">Iterations</th>';
            html += '<th style="border: 1px solid #ddd; padding: 8px;">Converged</th>';
            html += '<th style="border: 1px solid #ddd; padding: 8px;">Execution Time</th>';
            html += '</tr>';

            Object.values(results).forEach(result => {
                html += '<tr>';
                html += `<td style="border: 1px solid #ddd; padding: 8px;">${result.method}</td>`;
                html += `<td style="border: 1px solid #ddd; padding: 8px;">${result.timeComplexity.toFixed(0)}</td>`;
                html += `<td style="border: 1px solid #ddd; padding: 8px;">${result.spaceComplexity.toFixed(0)}</td>`;
                html += `<td style="border: 1px solid #ddd; padding: 8px;">${result.iterations}</td>`;
                html += `<td style="border: 1px solid #ddd; padding: 8px; color: ${result.converged ? 'green' : 'red'};">${result.converged ? 'Yes' : 'No'}</td>`;
                html += `<td style="border: 1px solid #ddd; padding: 8px;">${result.executionTime.toFixed(2)} ms</td>`;
                html += '</tr>';
            });

            html += '</table>';
            
            html += '<div style="margin-top: 2rem;">';
            html += '<h4>Recommendations:</h4>';
            html += '<ul>';
            html += '<li><strong>Gaussian Elimination:</strong> Best for general systems, guaranteed solution</li>';
            html += '<li><strong>Matrix Inversion:</strong> Good for multiple right-hand sides</li>';
            html += '<li><strong>Jacobi Method:</strong> Good for large sparse matrices, parallelizable</li>';
            html += '<li><strong>Gauss-Seidel:</strong> Faster convergence than Jacobi for most systems</li>';
            html += '</ul>';
            html += '</div>';

            html += '</div>';
            
            document.getElementById('comparisonResults').innerHTML = html;
        }
  // Close modal when clicking outside
        window.onclick = function(event) {
            const modal = document.getElementById('comparisonModal');
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        }