document.addEventListener('DOMContentLoaded', function() {
    // Referencias a elementos del DOM
    const nodeCountInput = document.getElementById('nodeCount');
    const graphTypeSelect = document.getElementById('graphType');
    const matrixInput = document.getElementById('matrixInput');
    const matrixContainer = document.getElementById('matrixContainer');
    const solveBtn = document.getElementById('solveBtn');
    const loading = document.getElementById('loading');
    const resultsSection = document.getElementById('resultsSection');
    const cycleCount = document.getElementById('cycleCount');
    const cycleList = document.getElementById('cycleList');
    const optimalCycle = document.getElementById('optimalCycle');
    const optimalDistance = document.getElementById('optimalDistance');
    const matrixDisplay = document.getElementById('matrixDisplay');
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Variables para almacenar datos
    let nodeCount = 8;
    let distanceMatrix = [];
    let allCycles = [];
    let optimalPath = [];
    
    // Event listeners
    nodeCountInput.addEventListener('change', function() {
        nodeCount = parseInt(this.value);
        if (nodeCount < 8) nodeCount = 8;
        if (nodeCount > 16) nodeCount = 16;
        this.value = nodeCount;
        
        if (graphTypeSelect.value === 'manual') {
            createMatrixInputs();
        }
    });
    
    graphTypeSelect.addEventListener('change', function() {
        if (this.value === 'manual') {
            matrixInput.style.display = 'block';
            createMatrixInputs();
        } else {
            matrixInput.style.display = 'none';
        }
    });
    
    solveBtn.addEventListener('click', solveTSP);
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            // Remover clase active de todas las pestañas y contenidos
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            // Agregar clase active a la pestaña y contenido seleccionados
            this.classList.add('active');
            document.getElementById(tabId + 'Tab').classList.add('active');
            
            // Si es la pestaña de gráfico, dibujar el grafo
            if (tabId === 'graph') {
                drawGraph();
            }
        });
    });
    
    // Función para crear inputs de matriz
    function createMatrixInputs() {
        matrixContainer.innerHTML = '';
        const table = document.createElement('table');
        table.className = 'matrix-table';
        
        // Crear encabezados
        let headerRow = document.createElement('tr');
        headerRow.appendChild(document.createElement('td'));
        for (let i = 0; i < nodeCount; i++) {
            const th = document.createElement('td');
            th.textContent = `N${i}`;
            headerRow.appendChild(th);
        }
        table.appendChild(headerRow);
        
        // Crear filas de la matriz
        for (let i = 0; i < nodeCount; i++) {
            const row = document.createElement('tr');
            const headerCell = document.createElement('td');
            headerCell.textContent = `N${i}`;
            row.appendChild(headerCell);
            
            for (let j = 0; j < nodeCount; j++) {
                const cell = document.createElement('td');
                const input = document.createElement('input');
                input.type = 'number';
                input.min = '0';
                input.value = i === j ? '0' : '1';
                input.id = `cell-${i}-${j}`;
                
                // Hacer la matriz simétrica
                if (i !== j) {
                    input.addEventListener('change', function() {
                        document.getElementById(`cell-${j}-${i}`).value = this.value;
                    });
                }
                
                cell.appendChild(input);
                row.appendChild(cell);
            }
            table.appendChild(row);
        }
        
        matrixContainer.appendChild(table);
    }
    
    // Función para resolver el TSP
    function solveTSP() {
        // Obtener la matriz de distancias
        if (graphTypeSelect.value === 'random') {
            generateRandomMatrix();
        } else {
            if (!readManualMatrix()) {
                alert('Por favor, complete correctamente la matriz de distancias.');
                return;
            }
        }
        
        // Mostrar carga
        loading.style.display = 'block';
        resultsSection.style.display = 'none';
        
        // Usar setTimeout para permitir que la UI se actualice antes del cálculo intensivo
        setTimeout(function() {
            // Encontrar todos los ciclos hamiltonianos
            findAllHamiltonianCycles();
            
            // Encontrar el ciclo óptimo
            findOptimalCycle();
            
            // Mostrar resultados
            displayResults();
            
            // Ocultar carga y mostrar resultados
            loading.style.display = 'none';
            resultsSection.style.display = 'block';
        }, 100);
    }
    
    // Función para generar una matriz aleatoria
    function generateRandomMatrix() {
        distanceMatrix = [];
        
        for (let i = 0; i < nodeCount; i++) {
            distanceMatrix[i] = [];
            for (let j = 0; j < nodeCount; j++) {
                if (i === j) {
                    distanceMatrix[i][j] = 0;
                } else if (j > i) {
                    // Valores aleatorios entre 1 y 100
                    distanceMatrix[i][j] = Math.floor(Math.random() * 100) + 1;
                } else {
                    // Hacer la matriz simétrica
                    distanceMatrix[i][j] = distanceMatrix[j][i];
                }
            }
        }
    }
    
    // Función para leer la matriz ingresada manualmente
    function readManualMatrix() {
        distanceMatrix = [];
        
        try {
            for (let i = 0; i < nodeCount; i++) {
                distanceMatrix[i] = [];
                for (let j = 0; j < nodeCount; j++) {
                    const value = parseInt(document.getElementById(`cell-${i}-${j}`).value);
                    if (isNaN(value) || (i === j && value !== 0) || value < 0) {
                        return false;
                    }
                    distanceMatrix[i][j] = value;
                }
            }
            
            // Verificar simetría
            for (let i = 0; i < nodeCount; i++) {
                for (let j = i + 1; j < nodeCount; j++) {
                    if (distanceMatrix[i][j] !== distanceMatrix[j][i]) {
                        return false;
                    }
                }
            }
            
            return true;
        } catch (e) {
            return false;
        }
    }
    
    // Función para encontrar todos los ciclos hamiltonianos
    function findAllHamiltonianCycles() {
        allCycles = [];
        const nodes = Array.from({length: nodeCount}, (_, i) => i);
        
        // Función recursiva para generar permutaciones
        function permute(arr, start) {
            if (start === arr.length - 1) {
                // Calcular la distancia total para este ciclo
                let totalDistance = 0;
                for (let i = 0; i < arr.length; i++) {
                    const from = arr[i];
                    const to = arr[(i + 1) % arr.length];
                    totalDistance += distanceMatrix[from][to];
                }
                
                // Agregar el ciclo y regresar al inicio
                const cycle = [...arr, arr[0]];
                allCycles.push({
                    path: cycle,
                    distance: totalDistance
                });
                return;
            }
            
            for (let i = start; i < arr.length; i++) {
                // Intercambiar elementos
                [arr[start], arr[i]] = [arr[i], arr[start]];
                
                // Llamar recursivamente
                permute(arr, start + 1);
                
                // Retroceder
                [arr[start], arr[i]] = [arr[i], arr[start]];
            }
        }
        
        // Generar todas las permutaciones comenzando desde el nodo 0
        // Esto evita ciclos duplicados (ya que todos comienzan desde el mismo nodo)
        const remainingNodes = nodes.slice(1);
        permute(remainingNodes, 0);
        
        // Ordenar ciclos por distancia
        allCycles.sort((a, b) => a.distance - b.distance);
    }
    
    // Función para encontrar el ciclo óptimo
    function findOptimalCycle() {
        if (allCycles.length === 0) return;
        
        let minDistance = Infinity;
        let optimalIndex = 0;
        
        for (let i = 0; i < allCycles.length; i++) {
            if (allCycles[i].distance < minDistance) {
                minDistance = allCycles[i].distance;
                optimalIndex = i;
            }
        }
        
        optimalPath = allCycles[optimalIndex];
    }
    
    // Función para mostrar resultados
    function displayResults() {
        // Mostrar conteo de ciclos
        cycleCount.textContent = allCycles.length;
        
        // Mostrar lista de ciclos (solo los primeros 100 por rendimiento)
        cycleList.innerHTML = '';
        const displayCount = Math.min(allCycles.length, 100);
        
        for (let i = 0; i < displayCount; i++) {
            const cycleItem = document.createElement('div');
            cycleItem.className = 'cycle-item';
            if (i === 0) {
                cycleItem.classList.add('optimal-cycle');
            }
            
            const pathString = allCycles[i].path.map(node => `N${node}`).join(' → ');
            cycleItem.textContent = `${pathString} (Distancia: ${allCycles[i].distance})`;
            cycleList.appendChild(cycleItem);
        }
        
        if (allCycles.length > 100) {
            const remaining = document.createElement('div');
            remaining.textContent = `... y ${allCycles.length - 100} ciclos más`;
            cycleList.appendChild(remaining);
        }
        
        // Mostrar ciclo óptimo
        if (optimalPath) {
            const optimalPathString = optimalPath.path.map(node => `N${node}`).join(' → ');
            optimalCycle.textContent = `${optimalPathString}`;
            optimalDistance.textContent = optimalPath.distance;
        }
        
        // Mostrar matriz de distancias
        displayMatrix();
    }
    
    // Función para mostrar la matriz de distancias
    function displayMatrix() {
        let tableHTML = '<table class="matrix-table"><tr><td></td>';
        
        // Encabezados
        for (let i = 0; i < nodeCount; i++) {
            tableHTML += `<td><strong>N${i}</strong></td>`;
        }
        tableHTML += '</tr>';
        
        // Filas de datos
        for (let i = 0; i < nodeCount; i++) {
            tableHTML += `<tr><td><strong>N${i}</strong></td>`;
            for (let j = 0; j < nodeCount; j++) {
                tableHTML += `<td>${distanceMatrix[i][j]}</td>`;
            }
            tableHTML += '</tr>';
        }
        
        tableHTML += '</table>';
        matrixDisplay.innerHTML = tableHTML;
    }
    
    // Función para dibujar el grafo
    function drawGraph() {
        const canvas = document.getElementById('graphCanvas');
        const ctx = canvas.getContext('2d');
        
        // Limpiar canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Calcular posición de los nodos en un círculo
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 50;
        
        const nodePositions = [];
        for (let i = 0; i < nodeCount; i++) {
            const angle = (2 * Math.PI * i) / nodeCount - Math.PI / 2;
            const x = centerX + radius * Math.cos(angle);
            const y = centerY + radius * Math.sin(angle);
            nodePositions.push({ x, y });
        }
        
        // Dibujar aristas
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.font = '12px Arial';
        ctx.fillStyle = '#333';
        
        for (let i = 0; i < nodeCount; i++) {
            for (let j = i + 1; j < nodeCount; j++) {
                if (distanceMatrix[i][j] > 0) {
                    // Dibujar línea
                    ctx.beginPath();
                    ctx.moveTo(nodePositions[i].x, nodePositions[i].y);
                    ctx.lineTo(nodePositions[j].x, nodePositions[j].y);
                    ctx.stroke();
                    
                    // Dibujar peso
                    const midX = (nodePositions[i].x + nodePositions[j].x) / 2;
                    const midY = (nodePositions[i].y + nodePositions[j].y) / 2;
                    
                    ctx.fillStyle = 'white';
                    ctx.fillRect(midX - 15, midY - 10, 30, 20);
                    ctx.fillStyle = '#333';
                    ctx.fillText(distanceMatrix[i][j], midX - 5, midY + 5);
                }
            }
        }
        
        // Dibujar el ciclo óptimo si existe
        if (optimalPath && optimalPath.path) {
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 3;
            
            ctx.beginPath();
            ctx.moveTo(
                nodePositions[optimalPath.path[0]].x, 
                nodePositions[optimalPath.path[0]].y
            );
            
            for (let i = 1; i < optimalPath.path.length; i++) {
                const nodeIndex = optimalPath.path[i];
                ctx.lineTo(nodePositions[nodeIndex].x, nodePositions[nodeIndex].y);
            }
            
            ctx.stroke();
        }
        
        // Dibujar nodos
        for (let i = 0; i < nodeCount; i++) {
            ctx.fillStyle = '#3498db';
            ctx.beginPath();
            ctx.arc(nodePositions[i].x, nodePositions[i].y, 20, 0, 2 * Math.PI);
            ctx.fill();
            
            ctx.fillStyle = 'white';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`N${i}`, nodePositions[i].x, nodePositions[i].y);
        }
    }
    
    // Inicializar la aplicación
    if (graphTypeSelect.value === 'manual') {
        matrixInput.style.display = 'block';
        createMatrixInputs();
    }
});