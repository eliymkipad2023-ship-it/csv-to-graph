// Global variables
let csvData = null;
let currentChart = null;
let parsedData = null;

// DOM Elements
const csvFileInput = document.getElementById('csvFile');
const uploadArea = document.getElementById('uploadArea');
const fileInfo = document.getElementById('fileInfo');
const dataPreview = document.getElementById('dataPreview');
const configSection = document.getElementById('configSection');
const graphSection = document.getElementById('graphSection');
const generateGraphBtn = document.getElementById('generateGraph');
const downloadGraphBtn = document.getElementById('downloadGraph');

// Initialize event listeners
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
});

function initializeEventListeners() {
    // File input change
    csvFileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);

    // Generate graph button
    generateGraphBtn.addEventListener('click', generateGraph);

    // Download graph button
    downloadGraphBtn.addEventListener('click', downloadGraph);

    // Graph type change
    document.getElementById('graphType').addEventListener('change', updateAxisVisibility);
}

// File handling functions
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processFile(file);
    }
}

function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');

    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
        processFile(file);
    } else {
        alert('CSVファイルを選択してください。');
    }
}

function processFile(file) {
    fileInfo.innerHTML = `<strong>ファイル名:</strong> ${file.name} <strong>サイズ:</strong> ${(file.size / 1024).toFixed(2)} KB`;
    fileInfo.classList.remove('hidden');

    Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: function(results) {
            csvData = results.data;
            parsedData = results;
            displayDataPreview(results);
            setupConfiguration(results);
        },
        error: function(error) {
            alert('CSVファイルの読み込み中にエラーが発生しました: ' + error.message);
        }
    });
}

function displayDataPreview(results) {
    const headers = results.meta.fields;
    const data = results.data.slice(0, 10); // Show first 10 rows

    let tableHTML = '<table><thead><tr>';
    headers.forEach(header => {
        tableHTML += `<th>${header}</th>`;
    });
    tableHTML += '</tr></thead><tbody>';

    data.forEach(row => {
        tableHTML += '<tr>';
        headers.forEach(header => {
            tableHTML += `<td>${row[header] !== null && row[header] !== undefined ? row[header] : ''}</td>`;
        });
        tableHTML += '</tr>';
    });

    tableHTML += '</tbody></table>';

    if (results.data.length > 10) {
        tableHTML += `<p style="text-align: center; margin-top: 10px; color: #666;">全${results.data.length}行中、最初の10行を表示しています</p>`;
    }

    document.getElementById('previewTable').innerHTML = tableHTML;
    dataPreview.classList.remove('hidden');
}

function setupConfiguration(results) {
    const headers = results.meta.fields;
    const xAxisSelect = document.getElementById('xAxis');
    const yAxisSelect = document.getElementById('yAxis');

    // Clear existing options
    xAxisSelect.innerHTML = '';
    yAxisSelect.innerHTML = '';

    // Populate axis selectors
    headers.forEach(header => {
        const xOption = document.createElement('option');
        xOption.value = header;
        xOption.textContent = header;
        xAxisSelect.appendChild(xOption);

        const yOption = document.createElement('option');
        yOption.value = header;
        yOption.textContent = header;
        yAxisSelect.appendChild(yOption);
    });

    // Set default selections
    if (headers.length > 0) {
        xAxisSelect.value = headers[0];
    }
    if (headers.length > 1) {
        yAxisSelect.options[1].selected = true;
    }

    // Update axis visibility for current graph type
    updateAxisVisibility();

    configSection.classList.remove('hidden');
}

function updateAxisVisibility() {
    const graphType = document.getElementById('graphType').value;
    const yAxisSelect = document.getElementById('yAxis');
    const xAxisLabelGroup = document.getElementById('xAxisLabel').closest('.config-group');
    const yAxisLabelGroup = document.getElementById('yAxisLabel').closest('.config-group');
    const xAxisLabelText = document.getElementById('xAxisLabelText');
    const yAxisLabelText = document.getElementById('yAxisLabelText');
    const yAxisHint = document.getElementById('yAxisHint');

    // Check if this is a radial chart type (pie, doughnut, polarArea)
    const isRadialChart = graphType === 'pie' || graphType === 'doughnut' || graphType === 'polarArea';

    if (isRadialChart) {
        // Update labels for radial charts
        xAxisLabelText.textContent = 'カテゴリ列';
        yAxisLabelText.textContent = '値の列';
        yAxisHint.textContent = '1つの列を選択してください';

        // Change to single selection
        yAxisSelect.removeAttribute('multiple');
        yAxisSelect.size = 1;

        // Hide axis labels for radial charts
        xAxisLabelGroup.style.display = 'none';
        yAxisLabelGroup.style.display = 'none';
    } else {
        // Update labels for standard charts
        xAxisLabelText.textContent = 'X軸（横軸）';
        yAxisLabelText.textContent = 'Y軸（縦軸）';
        yAxisHint.textContent = '複数選択可能（Ctrl/Cmd + クリック）';

        // Change to multiple selection
        yAxisSelect.setAttribute('multiple', 'multiple');
        yAxisSelect.size = 0;

        // Show axis labels for standard charts
        xAxisLabelGroup.style.display = 'flex';
        yAxisLabelGroup.style.display = 'flex';
    }
}

function isDateColumn(columnData) {
    // Check if column contains date values
    const sampleSize = Math.min(10, columnData.length);
    let dateCount = 0;

    for (let i = 0; i < sampleSize; i++) {
        const value = columnData[i];
        if (value && !isNaN(Date.parse(value))) {
            dateCount++;
        }
    }

    return dateCount / sampleSize > 0.7; // 70% threshold
}

function groupByMonth(data, xColumn, yColumns) {
    const monthlyData = {};

    data.forEach(row => {
        const dateValue = row[xColumn];
        if (!dateValue) return;

        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return;

        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = {};
            yColumns.forEach(col => {
                monthlyData[monthKey][col] = [];
            });
        }

        yColumns.forEach(col => {
            const value = parseFloat(row[col]);
            if (!isNaN(value)) {
                monthlyData[monthKey][col].push(value);
            }
        });
    });

    // Calculate averages
    const result = {
        labels: [],
        datasets: []
    };

    const sortedMonths = Object.keys(monthlyData).sort();
    result.labels = sortedMonths.map(month => {
        const [year, monthNum] = month.split('-');
        return `${year}年${monthNum}月`;
    });

    yColumns.forEach((col, index) => {
        const values = sortedMonths.map(month => {
            const monthValues = monthlyData[month][col];
            return monthValues.length > 0
                ? monthValues.reduce((a, b) => a + b, 0) / monthValues.length
                : 0;
        });

        result.datasets.push({
            label: col,
            data: values,
            backgroundColor: generateColor(index, 0.6),
            borderColor: generateColor(index, 1),
            borderWidth: 2
        });
    });

    return result;
}

function groupByQuarter(data, xColumn, yColumns) {
    const quarterlyData = {};

    data.forEach(row => {
        const dateValue = row[xColumn];
        if (!dateValue) return;

        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return;

        const quarter = Math.floor(date.getMonth() / 3) + 1;
        const quarterKey = `${date.getFullYear()}-Q${quarter}`;

        if (!quarterlyData[quarterKey]) {
            quarterlyData[quarterKey] = {};
            yColumns.forEach(col => {
                quarterlyData[quarterKey][col] = [];
            });
        }

        yColumns.forEach(col => {
            const value = parseFloat(row[col]);
            if (!isNaN(value)) {
                quarterlyData[quarterKey][col].push(value);
            }
        });
    });

    // Calculate averages
    const result = {
        labels: [],
        datasets: []
    };

    const sortedQuarters = Object.keys(quarterlyData).sort();
    result.labels = sortedQuarters;

    yColumns.forEach((col, index) => {
        const values = sortedQuarters.map(quarter => {
            const quarterValues = quarterlyData[quarter][col];
            return quarterValues.length > 0
                ? quarterValues.reduce((a, b) => a + b, 0) / quarterValues.length
                : 0;
        });

        result.datasets.push({
            label: col,
            data: values,
            backgroundColor: generateColor(index, 0.6),
            borderColor: generateColor(index, 1),
            borderWidth: 2
        });
    });

    return result;
}

function groupByYear(data, xColumn, yColumns) {
    const yearlyData = {};

    data.forEach(row => {
        const dateValue = row[xColumn];
        if (!dateValue) return;

        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return;

        const yearKey = date.getFullYear().toString();

        if (!yearlyData[yearKey]) {
            yearlyData[yearKey] = {};
            yColumns.forEach(col => {
                yearlyData[yearKey][col] = [];
            });
        }

        yColumns.forEach(col => {
            const value = parseFloat(row[col]);
            if (!isNaN(value)) {
                yearlyData[yearKey][col].push(value);
            }
        });
    });

    // Calculate averages
    const result = {
        labels: [],
        datasets: []
    };

    const sortedYears = Object.keys(yearlyData).sort();
    result.labels = sortedYears.map(year => `${year}年`);

    yColumns.forEach((col, index) => {
        const values = sortedYears.map(year => {
            const yearValues = yearlyData[year][col];
            return yearValues.length > 0
                ? yearValues.reduce((a, b) => a + b, 0) / yearValues.length
                : 0;
        });

        result.datasets.push({
            label: col,
            data: values,
            backgroundColor: generateColor(index, 0.6),
            borderColor: generateColor(index, 1),
            borderWidth: 2
        });
    });

    return result;
}

function generateColor(index, alpha = 1) {
    const colors = [
        `rgba(102, 126, 234, ${alpha})`,
        `rgba(118, 75, 162, ${alpha})`,
        `rgba(237, 100, 166, ${alpha})`,
        `rgba(255, 154, 158, ${alpha})`,
        `rgba(250, 208, 196, ${alpha})`,
        `rgba(52, 211, 153, ${alpha})`,
        `rgba(251, 191, 36, ${alpha})`,
        `rgba(239, 68, 68, ${alpha})`,
        `rgba(59, 130, 246, ${alpha})`,
        `rgba(168, 85, 247, ${alpha})`
    ];
    return colors[index % colors.length];
}

function generateGraph() {
    if (!csvData) {
        alert('CSVファイルをアップロードしてください。');
        return;
    }

    const graphType = document.getElementById('graphType').value;
    const xColumn = document.getElementById('xAxis').value;
    const yAxisSelect = document.getElementById('yAxis');
    const yColumns = Array.from(yAxisSelect.selectedOptions).map(option => option.value);
    const dateGrouping = document.getElementById('dateGrouping').value;
    const graphTitle = document.getElementById('graphTitle').value;
    const xAxisLabel = document.getElementById('xAxisLabel').value;
    const yAxisLabel = document.getElementById('yAxisLabel').value;
    const transparentBg = document.getElementById('transparentBg').checked;

    // Validation
    const isRadialChart = graphType === 'pie' || graphType === 'doughnut' || graphType === 'polarArea';

    if (!xColumn) {
        const xLabel = isRadialChart ? 'カテゴリ列' : 'X軸';
        alert(`${xLabel}を選択してください。`);
        return;
    }

    if (yColumns.length === 0) {
        const yLabel = isRadialChart ? '値の列' : 'Y軸の列';
        alert(`${yLabel}を選択してください。`);
        return;
    }

    if (isRadialChart && yColumns.length > 1) {
        alert('円グラフ、ドーナツグラフ、極座標エリアグラフでは、値の列を1つだけ選択してください。');
        return;
    }

    let chartData;

    // Check if date grouping is needed
    if (dateGrouping !== 'none') {
        const xColumnData = csvData.map(row => row[xColumn]);
        if (isDateColumn(xColumnData)) {
            if (dateGrouping === 'month') {
                chartData = groupByMonth(csvData, xColumn, yColumns);
            } else if (dateGrouping === 'quarter') {
                chartData = groupByQuarter(csvData, xColumn, yColumns);
            } else if (dateGrouping === 'year') {
                chartData = groupByYear(csvData, xColumn, yColumns);
            }
        } else {
            chartData = prepareChartData(csvData, xColumn, yColumns, graphType);
        }
    } else {
        chartData = prepareChartData(csvData, xColumn, yColumns, graphType);
    }

    renderChart(chartData, graphType, graphTitle, xAxisLabel, yAxisLabel, transparentBg);
}

function prepareChartData(data, xColumn, yColumns, graphType) {
    const labels = data.map(row => row[xColumn]);

    if (graphType === 'pie' || graphType === 'doughnut' || graphType === 'polarArea') {
        // For pie charts, use first Y column only
        const yColumn = yColumns[0];
        const values = data.map(row => parseFloat(row[yColumn]) || 0);

        return {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: labels.map((_, index) => generateColor(index, 0.8)),
                borderColor: labels.map((_, index) => generateColor(index, 1)),
                borderWidth: 2
            }]
        };
    } else {
        // For other chart types, support multiple Y columns
        const datasets = yColumns.map((yColumn, index) => {
            const values = data.map(row => parseFloat(row[yColumn]) || 0);

            return {
                label: yColumn,
                data: values,
                backgroundColor: generateColor(index, graphType === 'line' ? 0.2 : 0.6),
                borderColor: generateColor(index, 1),
                borderWidth: 2,
                fill: graphType === 'line',
                tension: 0.4
            };
        });

        return {
            labels: labels,
            datasets: datasets
        };
    }
}

function renderChart(chartData, graphType, title, xLabel, yLabel, transparent) {
    // Destroy existing chart
    if (currentChart) {
        currentChart.destroy();
    }

    const ctx = document.getElementById('myChart').getContext('2d');

    // Configure options based on chart type
    const options = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: {
                display: true,
                position: 'top',
            },
            title: {
                display: title ? true : false,
                text: title,
                font: {
                    size: 18,
                    weight: 'bold'
                }
            }
        }
    };

    // Add axis labels for non-pie charts
    if (graphType !== 'pie' && graphType !== 'doughnut' && graphType !== 'polarArea' && graphType !== 'radar') {
        options.scales = {
            x: {
                display: true,
                title: {
                    display: xLabel ? true : false,
                    text: xLabel,
                    font: {
                        size: 14,
                        weight: 'bold'
                    }
                }
            },
            y: {
                display: true,
                beginAtZero: true,
                title: {
                    display: yLabel ? true : false,
                    text: yLabel,
                    font: {
                        size: 14,
                        weight: 'bold'
                    }
                }
            }
        };
    }

    currentChart = new Chart(ctx, {
        type: graphType,
        data: chartData,
        options: options
    });

    graphSection.classList.remove('hidden');
    downloadGraphBtn.disabled = false;

    // Scroll to graph
    graphSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function downloadGraph() {
    if (!currentChart) {
        alert('グラフを生成してください。');
        return;
    }

    const transparent = document.getElementById('transparentBg').checked;
    const canvas = document.getElementById('myChart');

    // Create a temporary canvas for transparent background
    if (transparent) {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext('2d');

        // Don't fill background, keep it transparent
        tempCtx.drawImage(canvas, 0, 0);

        // Download
        const link = document.createElement('a');
        link.download = 'graph.png';
        link.href = tempCanvas.toDataURL('image/png');
        link.click();
    } else {
        // Download with white background
        const link = document.createElement('a');
        link.download = 'graph.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
}
