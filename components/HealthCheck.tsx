import React, { useState, useEffect } from 'react';
import { MalteseProfile } from '../types';
import Card from './shared/Card';
import { DocumentCheckIcon, TrendingUpIcon } from './icons';
import HealthTrendChart from './HealthTrendChart';

interface HealthCheckProps {
  profile: MalteseProfile;
}

const CHECKLIST_ITEMS = [
  { id: 'limping', label: "이번 주에 다리를 저는 모습을 보였나요?", concern: 'patellarLuxation' },
  { id: 'coughing', label: "이번 주에 '거위 소리' 같은 기침을 했나요?", concern: 'trachealCollapse' },
  { id: 'tearStains', label: "평소보다 눈물자국이 심했나요?", concern: 'tearStains' },
  { id: 'skinItching', label: "몸을 심하게 긁거나 피부에 자극이 있었나요?", concern: 'skinConditions' },
  { id: 'lethargy', label: "평소보다 활동량이 줄거나 더 피곤해 보였나요?", concern: 'heartDisease' },
];

type CheckState = Record<string, boolean>;

interface HealthSubmission {
  checks: CheckState;
  weight: number;
}

// FIX: Define a new interface for historical data points that includes weekId to match the data structure used for the chart.
interface HistoricalHealthSubmission extends HealthSubmission {
  weekId: string;
}

const HealthCheck: React.FC<HealthCheckProps> = ({ profile }) => {
  const [checks, setChecks] = useState<CheckState>({});
  const [currentWeight, setCurrentWeight] = useState<number>(profile.weight);
  const [submitted, setSubmitted] = useState<boolean>(false);
  // FIX: Use the new HistoricalHealthSubmission interface for the historical data state to correctly type the data.
  const [historicalData, setHistoricalData] = useState<HistoricalHealthSubmission[]>([]);

  const getWeekId = () => {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const weekNumber = Math.ceil(((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7);
    return `${now.getFullYear()}-W${weekNumber}`;
  };
  
  useEffect(() => {
    // Load this week's data
    const savedSubmission = localStorage.getItem(`healthCheck_${profile.name}_${getWeekId()}`);
    if (savedSubmission) {
      const data: HealthSubmission = JSON.parse(savedSubmission);
      setChecks(data.checks);
      setCurrentWeight(data.weight);
      setSubmitted(true);
    } else {
      const initialChecks = CHECKLIST_ITEMS.reduce((acc, item) => ({ ...acc, [item.id]: false }), {});
      setChecks(initialChecks);
      setCurrentWeight(profile.weight);
      setSubmitted(false);
    }

    // Load all historical data for the chart
    // FIX: Use the new interface for the 'allData' array. This resolves the type error when pushing objects with 'weekId'.
    const allData: HistoricalHealthSubmission[] = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(`healthCheck_${profile.name}_`)) {
            const weekData = JSON.parse(localStorage.getItem(key) as string);
            allData.push({ weekId: key.split('_').pop() as string, ...weekData });
        }
    }
    setHistoricalData(allData);
  }, [profile.name, profile.weight]);

  const handleCheckChange = (id: string, checked: boolean) => {
    setChecks(prev => ({ ...prev, [id]: checked }));
  };
  
  const handleWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCurrentWeight(value ? parseFloat(value) : profile.weight);
  };

  const handleSubmit = () => {
    const submission: HealthSubmission = { checks, weight: currentWeight };
    const weekId = getWeekId();
    localStorage.setItem(`healthCheck_${profile.name}_${weekId}`, JSON.stringify(submission));
    setSubmitted(true);
    // Refresh historical data, avoiding duplicates
    setHistoricalData(prev => {
        // FIX: Remove 'any' type casts and use the proper types for items and new data, ensuring type safety.
        const existingIndex = prev.findIndex((item) => item.weekId === weekId);
        if (existingIndex > -1) {
            const updatedData = [...prev];
            updatedData[existingIndex] = { ...submission, weekId };
            return updatedData;
        }
        return [...prev, { ...submission, weekId }];
    });
  };

  const relevantChecks = CHECKLIST_ITEMS.filter(item => {
    const concernKey = item.concern as keyof MalteseProfile['healthConditions'];
    return profile.healthConditions[concernKey] || Object.values(profile.healthConditions).every(v => v === false || v === 0);
  });

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
          <DocumentCheckIcon className="w-6 h-6 text-rose-500 mr-2" />
          주간 건강 체크리스트
        </h2>
        <p className="text-gray-600 mb-6">{profile.name}의 건강 상태를 추적하기 위해 관찰한 내용을 기록하세요. 잠재적인 문제를 조기에 발견하는 데 도움이 됩니다.</p>
        
        {submitted ? (
          <div className="text-center p-6 bg-green-50 rounded-lg">
            <h3 className="text-lg font-semibold text-green-800">이번 주 기록을 제출해주셔서 감사합니다!</h3>
            <p className="text-green-700 mt-1">우려되는 변화가 감지되면 알려드릴게요.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {relevantChecks.map(item => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <label htmlFor={item.id} className="text-gray-700">{item.label}</label>
                <input
                  type="checkbox"
                  id={item.id}
                  checked={checks[item.id] || false}
                  onChange={(e) => handleCheckChange(item.id, e.target.checked)}
                  className="h-6 w-6 text-rose-600 border-gray-300 rounded-full focus:ring-rose-500 cursor-pointer"
                />
              </div>
            ))}
             <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <label htmlFor="currentWeight" className="text-gray-700 font-medium">이번 주 체중 (kg)</label>
                <input
                  type="number"
                  id="currentWeight"
                  step="0.1"
                  value={currentWeight}
                  onChange={handleWeightChange}
                  className="w-24 text-right px-2 py-1 border border-gray-300 rounded-md focus:ring-rose-500 focus:border-rose-500"
                />
            </div>
            <button onClick={handleSubmit} className="mt-6 w-full bg-rose-500 text-white py-3 rounded-lg font-semibold hover:bg-rose-600 transition-colors">
              이번 주 기록 제출하기
            </button>
          </div>
        )}
      </Card>
      
      <Card>
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
          <TrendingUpIcon className="w-6 h-6 text-purple-500 mr-2" />
          건강 트렌드
        </h2>
        {/* FIX: The type of 'historicalData' is now compatible with what 'HealthTrendChart' expects, fixing the assignment error. */}
        {historicalData.length > 1 ? (
             <HealthTrendChart data={historicalData} checklistItems={CHECKLIST_ITEMS} />
        ) : (
          <div className="text-center p-8 bg-gray-100 rounded-lg">
            <p className="text-gray-600">몇 주간 체크리스트를 기록하면 이곳에 건강 트렌드 차트가 표시됩니다.</p>
            <p className="text-sm text-purple-700 mt-4 font-semibold">이 기능은 말티케어+ 프리미엄 기능입니다.</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default HealthCheck;
