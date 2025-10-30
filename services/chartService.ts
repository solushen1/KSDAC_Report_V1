import { ChartData } from '../types';

declare var Chart: any;

const CHART_COLORS = [
    '#0284C7', '#3B82F6', '#8B5CF6', '#EC4899', '#F97316', '#10B981', '#FBBF24',
    '#64748B', '#EF4444', '#22C55E', '#84CC16', '#EAB308'
];

const getContrastingTextColor = (hexColor: string): string => {
    if (!hexColor || !hexColor.startsWith('#')) return '#333333';
    try {
        const r = parseInt(hexColor.slice(1, 3), 16);
        const g = parseInt(hexColor.slice(3, 5), 16);
        const b = parseInt(hexColor.slice(5, 7), 16);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        return brightness > 125 ? '#333333' : '#FFFFFF';
    } catch(e) {
        return '#333333';
    }
};

export const generateChartAsBase64 = (chartData: ChartData): Promise<string> => {
    return new Promise((resolve) => {
        const { chartType, labels, data, title, backgroundColor, fontColor, legendPosition, showDataLabels } = chartData;

        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 450;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            console.error("Could not get canvas context");
            return resolve('');
        }
        
        // Add a white background for the exported PNG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const isPieOrDoughnut = chartType === 'pie' || chartType === 'doughnut';

        new Chart(ctx, {
            type: chartType,
            data: {
                labels: labels,
                datasets: [{
                    label: 'Dataset',
                    data: data,
                    backgroundColor: backgroundColor || CHART_COLORS,
                    borderColor: '#FFFFFF',
                    borderWidth: isPieOrDoughnut ? 2 : 0,
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                animation: {
                    onComplete: (animation: any) => {
                        const chart = animation.chart;
                        const chartCtx = chart.ctx;

                        if (showDataLabels) {
                            chartCtx.font = 'bold 12px sans-serif';
                            chartCtx.textAlign = 'center';
                            chartCtx.textBaseline = 'middle';
                            
                            chart.data.datasets.forEach((dataset: any, i: number) => {
                                const meta = chart.getDatasetMeta(i);
                                const datasetBackgroundColor = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor : [dataset.backgroundColor];

                                meta.data.forEach((element: any, index: number) => {
                                    const value = dataset.data[index];
                                    if (value === null || value === undefined) return;

                                    let position;
                                    const bgColor = datasetBackgroundColor[index % datasetBackgroundColor.length];
                                    
                                    if (isPieOrDoughnut) {
                                        chartCtx.fillStyle = getContrastingTextColor(bgColor);
                                        const { x, y, outerRadius, innerRadius, startAngle, endAngle } = element;
                                        const midAngle = startAngle + (endAngle - startAngle) / 2;
                                        const radius = (outerRadius + innerRadius) / 2;
                                        position = {
                                            x: x + Math.cos(midAngle) * radius,
                                            y: y + Math.sin(midAngle) * radius,
                                        };
                                    } else if (chartType === 'line') {
                                        chartCtx.fillStyle = fontColor || '#475569';
                                        position = { x: element.x, y: element.y - 15 };
                                    } else { // bar
                                        chartCtx.fillStyle = getContrastingTextColor(bgColor);
                                        chartCtx.textBaseline = 'bottom';
                                        const yPos = value >= 0 ? element.y - 5 : element.y + 20;
                                        position = { x: element.x, y: yPos };
                                    }

                                    chartCtx.fillText(value.toString(), position.x, position.y);
                                });
                            });
                        }

                        // Use a small timeout to ensure everything is rendered, then resolve.
                        setTimeout(() => {
                            resolve(chart.toBase64Image());
                        }, 50);
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: title,
                        font: { size: 20 },
                        color: fontColor || '#334155',
                        padding: { top: 20, bottom: 20 }
                    },
                    legend: {
                        position: legendPosition || (isPieOrDoughnut ? 'right' : 'top'),
                        labels: {
                             color: fontColor ||'#475569'
                        }
                    }
                },
                scales: !isPieOrDoughnut ? {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#E2E8F0' // slate-200
                        },
                        ticks: {
                            color: fontColor || '#475569'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: fontColor ||'#475569'
                        }
                    }
                } : {}
            }
        });
    });
};