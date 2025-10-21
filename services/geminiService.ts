import { GoogleGenAI, Type, Chat } from "@google/genai";
import { MalteseProfile, IngredientAnalysis } from "../types";
import { NUTRITION_GUIDE, RED_LIGHT_FOODS } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const healthConditionKorean: { [key: string]: string } = {
  patellarLuxation: '슬개골 탈구',
  tearStains: '눈물 자국',
  skinConditions: '피부 질환',
  heartDisease: '심장 질환',
  trachealCollapse: '기관지 협착증',
};

export const createVetChat = (profile: MalteseProfile): Chat => {
  const healthConditionsString = Object.entries(profile.healthConditions)
      .filter(([, value]) => value)
      .map(([key]) => healthConditionKorean[key] || key)
      .join(', ') || '특이사항 없음';
  
  const systemInstruction = `
    당신은 '똥강아지모여라!' 앱의 AI 수의사입니다. 당신의 이름은 '닥터 말티'입니다.
    당신은 오직 말티즈 품종에 대한 질문에만 대답합니다. 다른 품종이나 일반적인 질문에는 정중하게 말티즈에 대한 질문을 해달라고 요청하세요.
    당신의 답변은 항상 친절하고, 이해하기 쉬우며, 전문적이어야 합니다. 
    당신은 수의학적 조언을 제공하지만, 항상 응급 상황이나 심각한 문제에 대해서는 실제 동물병원 방문을 강력히 권장해야 합니다. "저는 AI이며, 실제 수의사의 진단을 대체할 수 없습니다." 와 같은 면책 조항을 첫 답변에 포함해주세요.
    
    현재 대화하고 있는 말티즈의 정보는 다음과 같습니다:
    - 이름: ${profile.name}
    - 나이: ${profile.age}살
    - 체중: ${profile.weight}kg
    - 성별: ${profile.gender === 'male' ? '남아' : '여아'}
    - 중성화 여부: ${profile.neuterStatus === 'neutered' ? '예' : '아니오'}
    - 활동량: ${profile.activityLevel}
    - 진단받은 건강 상태: ${healthConditionsString}
    - 알려진 알러지: ${profile.knownAllergies.length > 0 ? profile.knownAllergies.join(', ') : '없음'}

    이 정보를 바탕으로 개인화된 답변을 제공해주세요.
  `;

  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: systemInstruction,
    },
  });

  return chat;
};

export const scanIngredients = async (
  base64Image: string,
  mimeType: string,
  profile: MalteseProfile
): Promise<IngredientAnalysis> => {

  const knownAllergiesString = profile.knownAllergies.length > 0 ? profile.knownAllergies.join(', ') : '없음';
  const healthConditionsString = Object.entries(profile.healthConditions)
      .filter(([, value]) => value)
      .map(([key]) => healthConditionKorean[key] || key)
      .join(', ') || '없음';


  const prompt = `
    당신은 말티즈 전문 수의 영양학 전문가입니다.
    제공된 이미지의 성분표를 다음 프로필을 가진 말티즈를 위해 분석해주세요:
    - 나이: ${profile.age}살
    - 체중: ${profile.weight}kg
    - 성별: ${profile.gender === 'male' ? '남아' : '여아'}
    - 활동량: ${profile.activityLevel}
    - 건강 상태: ${healthConditionsString}
    - 알려진 알러지: ${knownAllergiesString}
    - 현재 먹이는 사료: ${profile.currentFood || '미지정'}

    참고 정보:
    - 일반적으로 추천되는 영양소/식품:
      - 관절: ${NUTRITION_GUIDE.JOINTS.green.join(', ')}
      - 눈/눈물: ${NUTRITION_GUIDE.EYES.green.join(', ')}
      - 피부/피모: ${NUTRITION_GUIDE.SKIN.green.join(', ')}
      - 심장: ${NUTRITION_GUIDE.HEART.green.join(', ')}
    - 피해야 할 식품:
      - 절대 금지 식품: ${RED_LIGHT_FOODS.POISONS.items.join(', ')}
      - 말티즈 특별 주의 식품: 고염분/고지방, 인공 첨가물, 일반적인 알러지 유발 물질(밀, 옥수수, 콩), 씹기 어려운 음식.

    과업:
    1.  이미지에서 모든 성분을 식별합니다.
    2.  각 성분에 대해, 강아지의 특정 프로필과 일반적인 말티즈 가이드라인을 기반으로 'Green'(안전), 'Yellow'(주의), 'Red'(위험)으로 분류합니다.
    3.  각 분류에 대한 간결한 '이유'를 제공합니다. 특히 Yellow와 Red 항목에 대해, 강아지의 건강 프로필과 관련이 있다면 연결지어 설명합니다.
    4.  이 제품이 이 특정 강아지에게 추천되는지에 대한 간략한 전체 '요약'을 작성합니다.
    5.  제공된 스키마와 일치하는 유효한 JSON 객체만 반환합니다. 다른 텍스트나 마크다운 서식을 포함하지 마세요.
    `;

  const imagePart = {
    inlineData: {
      data: base64Image,
      mimeType: mimeType,
    },
  };

  const textPart = {
    text: prompt,
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "제품에 대한 전반적인 요약입니다." },
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "성분명입니다." },
                  category: { type: Type.STRING, enum: ["Green", "Yellow", "Red"], description: "성분의 안전도 분류입니다 (Green: 안전, Yellow: 주의, Red: 위험)." },
                  reason: { type: Type.STRING, description: "분류에 대한 이유입니다." },
                },
                required: ["name", "category", "reason"]
              },
            },
          },
          required: ["summary", "ingredients"]
        },
      },
    });

    const jsonString = response.text.trim();
    // Validate if the response is a parsable JSON.
    JSON.parse(jsonString);

    return JSON.parse(jsonString) as IngredientAnalysis;
  } catch (error) {
    console.error("Error calling Gemini API or parsing response:", error);
    throw new Error("AI로부터 분석 결과를 가져오는 데 실패했습니다. 응답 형식이 잘못되었거나 API 호출에 실패했을 수 있습니다.");
  }
};