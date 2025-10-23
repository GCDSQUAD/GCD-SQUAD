
import { GoogleGenAI, Modality, Type } from "@google/genai";

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result.split(',')[1]);
      }
    };
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

export interface GenerationOptions {
    modelGender: string;
    imageStyle: string;
    location: string;
    cameraAngle: string;
    ethnicity: string;
    age: string;
}

export interface EnhancedPrompt {
    positive_prompt: string;
    negative_prompt: string;
}

export const enhancePromptWithNegatives = async (userPrompt: string, imageFiles: File[] | null): Promise<EnhancedPrompt> => {
    if (!userPrompt.trim()) {
        throw new Error("Prompt cannot be empty.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    let systemInstruction: string;
    let contents: any; // Can be string or { parts: ... }

    if (imageFiles && imageFiles.length > 0) {
        systemInstruction = `You are an expert prompt engineer for a hyper-realistic image generation AI. You will be given a user's text prompt and one or more reference images.

Your primary task is to create a detailed, photorealistic prompt in English that accurately describes the main subject(s) in the images. **It is crucial that you DO NOT change the core product, model, brand, or specific characteristics shown in the images.** Your goal is to enhance, not replace.

Instructions:
1.  Carefully analyze the provided image(s) to identify the main subject(s), style, and key features.
2.  Use the user's text prompt (which may be in Indonesian) as guidance for the desired mood, background, or style modifications. Translate the user's intent into English.
3.  Combine your analysis of the image and the user's prompt to generate a highly detailed 'positive_prompt'. This prompt should describe the subject from the image with added professional details (e.g., "photorealistic," "8k," "cinematic lighting," "sharp focus").
4.  Create a comprehensive 'negative_prompt' to avoid common AI image flaws (e.g., "poorly drawn hands, extra fingers, blurry, low quality, jpeg artifacts, ugly, deformed, text, watermarks, bad anatomy, mutation, disfigured").
5.  You MUST respond ONLY with a valid JSON object with two keys: "positive_prompt" and "negative_prompt". Do not add any other text, explanation, or markdown formatting.`;

        const imageParts = await Promise.all(
            imageFiles.map(file => fileToGenerativePart(file))
        );
        const textPart = { text: `User prompt for context: "${userPrompt}"` };
        contents = { parts: [...imageParts, textPart] };
    } else {
        systemInstruction = `You are an expert prompt engineer for a hyper-realistic image generation AI. Your task is to take a user's prompt, which may be in Indonesian, and transform it into a highly detailed, professional, and photorealistic prompt in English. You must also generate a comprehensive negative prompt to avoid common AI image flaws.

Instructions:
1.  Translate the user's core idea into English.
2.  Elaborate on the core idea with vivid details about the subject, environment, lighting, and camera settings. Use keywords like "photorealistic", "hyperrealistic", "8k", "cinematic lighting", "sharp focus", "detailed skin texture", "professional photography".
3.  Create a 'negative_prompt' that excludes things like: poorly drawn hands, extra fingers, blurry, low quality, jpeg artifacts, ugly, deformed, mutations, duplicate, morbid, disfigured, text, watermarks, bad anatomy.
4.  You MUST respond ONLY with a valid JSON object with two keys: "positive_prompt" and "negative_prompt". Do not add any other text, explanation, or markdown formatting.`;
        contents = userPrompt;
    }


    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    positive_prompt: { type: Type.STRING },
                    negative_prompt: { type: Type.STRING },
                },
                required: ["positive_prompt", "negative_prompt"],
            },
        },
    });

    const jsonText = response.text.trim();
    try {
        const parsed = JSON.parse(jsonText);
        if (parsed.positive_prompt && parsed.negative_prompt) {
            return parsed;
        } else {
            throw new Error("Invalid JSON structure received from AI.");
        }
    } catch (e) {
        console.error("Failed to parse JSON from AI:", jsonText);
        throw new Error("Failed to get a valid enhancement from the AI.");
    }
};


export const generateImage = async (
    prompt: string,
    imageFiles: File[] | null,
    aspectRatio: string,
    options: GenerationOptions,
): Promise<string[]> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    const additionalPromptParts: string[] = [];
    if (options.modelGender) additionalPromptParts.push(`model ${options.modelGender}`);
    if (options.age) additionalPromptParts.push(`usia ${options.age}`);
    if (options.ethnicity) additionalPromptParts.push(`wajah ${options.ethnicity}`);
    if (options.imageStyle) additionalPromptParts.push(`gaya ${options.imageStyle}`);
    if (options.location) additionalPromptParts.push(`lokasi ${options.location}`);
    
    // Special handling for cameraAngle to prevent unwanted cropping
    if (options.cameraAngle) {
        if (options.cameraAngle === 'Full-body shot') {
            // Use a more descriptive and forceful prompt to avoid cropping
            additionalPromptParts.push('full-body photograph showing the model from head to toe, do not crop the subject');
        } else {
            additionalPromptParts.push(options.cameraAngle);
        }
    }
    
    const additionalPrompt = additionalPromptParts.join(', ');

    let finalPrompt = prompt;
    if (additionalPrompt) {
        const negativeIndex = finalPrompt.indexOf('--no');
        if (negativeIndex !== -1) {
            const positivePart = finalPrompt.substring(0, negativeIndex).trim();
            const negativePart = finalPrompt.substring(negativeIndex);
            finalPrompt = `${positivePart}, ${additionalPrompt} ${negativePart}`;
        } else {
            finalPrompt = `${finalPrompt}, ${additionalPrompt}`;
        }
    }

    if (imageFiles && imageFiles.length > 0) {
        const imageParts = await Promise.all(
            imageFiles.map(file => fileToGenerativePart(file))
        );
        const promptWithAspectRatio = `Important: The final generated image MUST have a strict aspect ratio of ${aspectRatio}. This is a mandatory requirement. Create an image based on the following prompt: "${finalPrompt}"`;
        const textPart = { text: promptWithAspectRatio };
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [...imageParts, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const firstPart = response.candidates?.[0]?.content?.parts?.[0];
        if (firstPart && 'inlineData' in firstPart && firstPart.inlineData) {
            return [`data:${firstPart.inlineData.mimeType};base64,${firstPart.inlineData.data}`];
        } else {
            throw new Error("No image was generated. The response may have been blocked.");
        }
    } else {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: finalPrompt,
            config: {
                numberOfImages: 2,
                aspectRatio: aspectRatio as "1:1" | "3:4" | "4:3" | "9:16" | "16:9",
            },
        });
        
        if (response.generatedImages && response.generatedImages.length > 0) {
            return response.generatedImages.map(img => `data:image/png;base64,${img.image.imageBytes}`);
        } else {
            throw new Error("No image was generated. The response may have been blocked.");
        }
    }
};
