import React from 'react';

// Simplified types for props
interface ChartData {
    weekId: string;
    checks: Record<string, boolean>;
    weight: number;
}
interface ChecklistItem {
    id: string;
    label: string;
    concern: string;
}
interface HealthTrendChartProps {
    data: ChartData[];
    checklistItems: ChecklistItem[];
}

const HealthTrendChart: React.FC<HealthTrendChartProps> = ({ data, checklistItems }) => {
    // Sort data by weekId
    const sortedData = data.sort((a, b) => a.weekId.localeCompare(b.weekId));
    
    // Weight Chart Data
    const weights = sortedData.map(d => d.weight);
    const maxWeight = Math.max(...weights, 0);
    const minWeight = Math.min(...weights, 0);
    const weightRange = maxWeight - minWeight;

    const getWeightY = (weight: number) => {
        if (weightRange <= 0) return 50; // Middle if no change
        return 100 - ((weight - minWeight) / weightRange) * 80 - 10; // 10-90% range
    };

    const weightPath = sortedData.length > 1 ? sortedData
        .map((d, i) => {
            const x = (i / (sortedData.length - 1)) * 100;
            const y = getWeightY(d.weight);
            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)},${y.toFixed(2)}`;
        })
        .join(' ') : '';

    // Symptom Data
    const symptomCounts = checklistItems.map(item => {
        const count = sortedData.filter(d => d.checks[item.id]).length;
        return { label: item.label, count };
    });

    return (
        <div className="space-y-6">
            <div>
                <h3 className="font-semibold text-gray-700 mb-2">체중 변화</h3>
                <div className="p-4 bg-gray-50 rounded-lg">
                    <svg viewBox="0 0 100 100" className="w-full h-40" preserveAspectRatio="none">
                        {/* Y-axis labels */}
                        <text x="0" y="15" className="text-xs fill-current text-gray-500" dominantBaseline="middle">{maxWeight.toFixed(1)}kg</text>
                        <text x="0" y="95" className="text-xs fill-current text-gray-500" dominantBaseline="middle">{minWeight.toFixed(1)}kg</text>

                        {/* Line */}
                        <path d={weightPath} stroke="url(#weightGradient)" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        
                        {/* Gradient definition */}
                        <defs>
                            <linearGradient id="weightGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#f43f5e" />
                                <stop offset="100%" stopColor="#a855f7" />
                            </linearGradient>
                        </defs>

                        {/* Points */}
                        {sortedData.length > 1 && sortedData.map((d, i) => {
                            const x = (i / (sortedData.length - 1)) * 100;
                            const y = getWeightY(d.weight);
                            return <circle key={i} cx={x.toFixed(2)} cy={y.toFixed(2)} r="1.5" fill="#a855f7" />
                        })}
                    </svg>
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                        <span>{sortedData[0]?.weekId}</span>
                        <span>{sortedData[sortedData.length - 1]?.weekId}</span>
                    </div>
                </div>
            </div>
            <div>
                <h3 className="font-semibold text-gray-700 mb-2">증상 빈도 ({sortedData.length}주간)</h3>
                <div className="space-y-3">
                    {symptomCounts.map(({ label, count }) => (
                         <div key={label} className="grid grid-cols-3 items-center gap-2">
                             <span className="text-sm text-gray-600 col-span-1 truncate" title={label}>{label.split('?')[0]}</span>
                             <div className="col-span-2 bg-gray-200 rounded-full h-5">
                                 <div 
                                     className="bg-rose-500 h-5 rounded-full text-xs text-white flex items-center justify-end pr-2 font-medium"
                                     style={{ width: `${(count / sortedData.length) * 100}%` }}
                                >
                                  {count > 0 ? count : ''}
                                 </div>
                             </div>
                         </div>
                    ))}
                </div>
            </div>
             <p className="text-xs text-center text-purple-700 mt-4 font-semibold">이 기능은 말티케어+ 프리미엄 기능입니다. 수의사와 상담하여 더 자세한 분석을 받아보세요.</p>
        </div>
    );
};

export default HealthTrendChart;