import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedPassportData } from "../types";

export interface PaymentVerificationResult {
  isPaymentSlip: boolean;
  detectedAmount: number;
  currency: string;
  transactionDate?: string;
  confidence: number;
  description?: string;
  isContentValid?: boolean;
}

export const extractPassportData = async (base64Image: string): Promise<ExtractedPassportData> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Analyze this passport or ID card image. Extract the text fields in JSON format.
            CRITICAL: Also identify the bounding box of the person's ID photo area (including the entire head, hair, and shoulders). Return the bounding box as normalized coordinates (0 to 1) in the 'faceBoundingBox' field.
            
            Fields to extract:
            - fullName (The full name of the person)
            - passportNumber (The passport or ID number)
            - nationality (The country code or name)
            - dateOfBirth (YYYY-MM-DD format)
            - birthProvince (Place of birth or Province of birth - extract just the city/province name if possible)
            - gender (Male or Female)
            - faceBoundingBox (ymin, xmin, ymax, xmax)`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fullName: { type: Type.STRING },
            passportNumber: { type: Type.STRING },
            nationality: { type: Type.STRING },
            dateOfBirth: { type: Type.STRING },
            birthProvince: { type: Type.STRING },
            gender: { type: Type.STRING, enum: ["Male", "Female"] },
            faceBoundingBox: {
              type: Type.OBJECT,
              properties: {
                ymin: { type: Type.NUMBER },
                xmin: { type: Type.NUMBER },
                ymax: { type: Type.NUMBER },
                xmax: { type: Type.NUMBER },
              }
            }
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as ExtractedPassportData;
    }
    throw new Error("No data returned from AI");
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw error;
  }
};

export const verifyPaymentSlip = async (base64Image: string): Promise<PaymentVerificationResult> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const cleanBase64 = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: `Analyze this image carefully. Is it a banking transaction slip / payment receipt (e.g., BCEL One, LDB, JDB)?
            
            Tasks:
            1. Determine if it is a valid payment slip (isPaymentSlip).
            2. Extract the total transfer amount (detectedAmount) as a number. Ignore commas (e.g. 150,000 -> 150000).
            3. Identify the currency (LAK, KIP, etc).
            4. Extract the payment description/content/remark text (description).
            
            Return JSON.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isPaymentSlip: { type: Type.BOOLEAN },
            detectedAmount: { type: Type.NUMBER },
            currency: { type: Type.STRING },
            description: { type: Type.STRING },
            isContentValid: { type: Type.BOOLEAN },
            confidence: { type: Type.NUMBER, description: "Confidence score between 0 and 1" }
          },
          required: ["isPaymentSlip", "detectedAmount"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as PaymentVerificationResult;
    }
    throw new Error("No analysis returned");
  } catch (error) {
    console.error("Payment Verification Error:", error);
    // Return a fallback so the app doesn't crash, but validation will fail safely
    return {
      isPaymentSlip: false,
      detectedAmount: 0,
      currency: "Unknown",
      confidence: 0,
      description: "",
      isContentValid: false
    };
  }
};

export const processWorkerPhoto = async (base64Image: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const cleanBase64 = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;

    // Using gemini-2.5-flash-image for image editing/generation
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg', // Assuming jpeg, model handles png too
              data: cleanBase64
            }
          },
          {
            text: 'Edit this photo to be a professional ID card photo. 1. Change the background to a solid, clean white color. 2. Change the person\'s clothing to a formal black business suit with a white shirt and a tie (if male) or formal blouse (if female). CRITICAL: Ensure the entire head (including hair) and shoulders are visible. Center the person perfectly. There MUST be a small amount of white space above the head. Do not crop the head.'
          }
        ]
      }
    });

    // Iterate through parts to find the image output
    if (response.candidates && response.candidates[0].content && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image generated by AI");
  } catch (error) {
    console.error("Photo Processing Error:", error);
    throw error;
  }
};