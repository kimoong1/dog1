export interface MalteseProfile {
  name: string;
  age: number;
  weight: number;
  gender: 'male' | 'female';
  activityLevel: 'low' | 'medium' | 'high';
  currentFood: string;
  photo?: string; // base64 encoded image
  neuterStatus: 'neutered' | 'intact';
  healthConditions: {
    patellarLuxation: boolean;
    patellarLuxationGrade: 1 | 2 | 3 | 4 | 0;
    tearStains: boolean;
    skinConditions: boolean;
    heartDisease: boolean;
    trachealCollapse: boolean;
  };
  knownAllergies: string[];
}

export enum Screen {
  Dashboard = 'Dashboard',
  HealthCheck = 'HealthCheck',
  Scanner = 'Scanner',
  Community = 'Community',
  VetQA = 'VetQA',
}

export interface IngredientAnalysis {
  summary: string;
  ingredients: Array<{
    name: string;
    category: 'Green' | 'Yellow' | 'Red';
    reason: string;
  }>;
}