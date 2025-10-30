

import { GoogleGenAI, GenerateContentResponse, FunctionDeclaration, Modality, Type } from "@google/genai";

// FIX: Initialize with API_KEY from environment variables as per guidelines, removing placeholder logic.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateImageWithGemini = async (prompt: string, style: string, aspectRatio: '16:9' | '1:1' | '9:16' | '4:3' | '3:4' = '16:9'): Promise<string> => {
  try {
    const fullPrompt = `${prompt}, in a ${style} style.`;
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: fullPrompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: aspectRatio,
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
        return `data:image/jpeg;base64,${base64ImageBytes}`;
    } else {
        throw new Error("No image generated");
    }
  } catch (error) {
    console.error("Error generating image with Gemini:", error);
    // Return a placeholder image on error
    const ratioParts = aspectRatio.split(':');
    const width = 800;
    const height = Math.round(width * (parseInt(ratioParts[1], 10) / parseInt(ratioParts[0], 10)));
    return `https://picsum.photos/seed/${encodeURIComponent(prompt)}/${width}/${height}`;
  }
};

const fileToGenerativePart = (dataUrl: string) => {
    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (!match) {
        throw new Error('Invalid data URL');
    }
    const mimeType = match[1];
    const data = match[2];
    return {
        inlineData: {
            mimeType,
            data
        }
    };
};

export const editImageWithGemini = async (base64ImageData: string, prompt: string): Promise<string> => {
    try {
        const imagePart = fileToGenerativePart(base64ImageData);
        const textPart = { text: prompt };

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [imagePart, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                const mimeType = part.inlineData.mimeType;
                return `data:${mimeType};base64,${base64ImageBytes}`;
            }
        }
        throw new Error("No image generated from edit request");

    } catch (error) {
        console.error("Error editing image with Gemini:", error);
        return base64ImageData; // Return original image on error
    }
};

export const generateImageFunctionDeclaration: FunctionDeclaration = {
    name: 'generate_slide_image',
    description: 'Generates a new image for the presentation slide using advanced image generation models. This will replace any existing AI-generated image or chart on the slide.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            prompt: {
                type: Type.STRING,
                description: 'A detailed text description of the image to generate. For example, "a vibrant photo of a church community helping in a garden".'
            },
            style: {
                type: Type.STRING,
                description: `Optional. The artistic style of the image. Examples: 'Photorealistic', 'Anime', 'Watercolor', 'Minimalist', 'Pixel Art'. If not specified, a default style will be used.`
            },
            aspectRatio: {
                type: Type.STRING,
                description: `Optional. The aspect ratio of the generated image. Supported values are "16:9" (widescreen), "1:1" (square), "9:16" (portrait), "4:3" (standard), and "3:4" (portrait). If not specified, a default ratio will be used.`
            }
        },
        required: ['prompt']
    }
};

export const editImageFunctionDeclaration: FunctionDeclaration = {
    name: 'edit_slide_image',
    description: 'Edits the existing image on the slide by applying a user-described change. Use this to add, remove, or modify elements in the current image. This cannot be used on charts.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            prompt: {
                type: Type.STRING,
                description: 'A detailed text description of the change to make to the image. For example, "add a sunset in the background" or "make the person smile".'
            }
        },
        required: ['prompt']
    }
};

export const generateChartFunctionDeclaration: FunctionDeclaration = {
    name: 'generate_chart',
    description: "Generates a 2D chart or graph (e.g., pie, bar, line, doughnut) to visually represent numerical data from the slide. Use this when the user asks to create a chart.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            chartType: {
                type: Type.STRING,
                description: "The type of chart to generate. Supported values are 'pie', 'bar', 'line', 'doughnut'."
            },
            labels: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "An array of strings for the chart labels (e.g., category names)."
            },
            data: {
                type: Type.ARRAY,
                items: { type: Type.NUMBER },
                description: "An array of numbers corresponding to the labels. These are the values to be plotted."
            },
            title: {
                type: Type.STRING,
                description: "A descriptive title for the chart."
            }
        },
        required: ['chartType', 'labels', 'data', 'title']
    }
};

export const generate3dChartFunctionDeclaration: FunctionDeclaration = {
  name: 'generate_3d_chart',
  description: "Generates a 3D-style chart or graph (e.g., pie, bar) as an image. Use this when the user specifically asks for a '3D' version of a chart. This will replace any existing visual on the slide.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      chartType: {
        type: Type.STRING,
        description: "The type of chart. e.g., 'pie', 'bar', 'line'."
      },
      labels: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "The labels for the chart data."
      },
      data: {
        type: Type.ARRAY,
        items: { type: Type.NUMBER },
        description: "The numerical data for the chart."
      },
      title: {
        type: Type.STRING,
        description: "The title of the chart."
      },
      style: {
        type: Type.STRING,
        description: "Optional. The artistic style for the generated 3D chart image. Examples: 'Photorealistic', 'Cartoon', 'Minimalist', 'Steampunk'."
      }
    },
    required: ['chartType', 'labels', 'data', 'title']
  }
};

export const editChartFunctionDeclaration: FunctionDeclaration = {
  name: 'edit_chart',
  description: 'Edits the existing 2D chart on the slide. Use this to change properties like colors, titles, fonts, or to show/hide data labels on the chart segments. This cannot be used to make a chart 3D.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: {
        type: Type.STRING,
        description: 'The new title for the chart.'
      },
      backgroundColor: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'An array of hex color codes (e.g., "#FF0000") for the chart data segments (e.g., bars, pie slices).'
      },
      fontColor: {
        type: Type.STRING,
        description: 'A hex color code (e.g., "#334155") for the text labels and title.'
      },
      legendPosition: {
        type: Type.STRING,
        description: 'The position of the legend. Supported values: "top", "bottom", "left", "right".'
      },
      showDataLabels: {
        type: Type.BOOLEAN,
        description: 'Set to true to display the numerical value on each segment of the chart (e.g., on each bar or pie slice). Set to false to hide them.'
      }
    },
  }
};

export const styleSlideFunctionDeclaration: FunctionDeclaration = {
    name: 'style_slide',
    description: "Styles the slide's background. This does NOT affect the main content image. Use this to set a background color, apply a pre-defined pattern, or generate a new background image from a prompt.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            backgroundColor: {
                type: Type.STRING,
                description: 'A CSS color value (e.g., "lightblue", "#FF0000") for the slide background.'
            },
            pattern: {
                type: Type.STRING,
                description: 'The name of a pattern to apply. Supported values: "stripes", "dots", "checkered".'
            },
            backgroundImagePrompt: {
                type: Type.STRING,
                description: 'A text prompt to generate a new background image. e.g., "a subtle watercolor texture" or "a dark blue starry night".'
            }
        }
    }
};

export const styleTextFunctionDeclaration: FunctionDeclaration = {
    name: 'style_text',
    description: "Styles the text on the slide. You can target the 'title' or the 'body' content.",
    parameters: {
        type: Type.OBJECT,
        properties: {
            target: {
                type: Type.STRING,
                description: "The text element to style. Supported values: 'title', 'body'."
            },
            fontFamily: {
                type: Type.STRING,
                description: 'A CSS font-family value (e.g., "Arial", "Times New Roman").'
            },
            fontSize: {
                type: Type.STRING,
                description: 'A CSS font-size value in pixels (e.g., "24px").'
            },
            color: {
                type: Type.STRING,
                description: 'A CSS color value (e.g., "red", "#0000FF").'
            },
            textAlign: {
                type: Type.STRING,
                description: "The text alignment. Supported values: 'left', 'center', 'right', 'justify'."
            },
            fontWeight: {
                type: Type.STRING,
                description: "The font weight. e.g., 'bold', 'normal'."
            }
        },
        required: ['target']
    }
};

export interface ChatResponse {
    text: string | null;
    functionCalls: { name: string; args: any }[] | null;
}

// FIX: Refactored to support function calling, allowing the AI to trigger actions like image generation.
export const chatWithGemini = async (
    history: { role: string; parts: { text: string }[] }[], 
    newMessage: string,
    tools?: { functionDeclarations: FunctionDeclaration[] }[]
): Promise<ChatResponse> => {
  try {
     const contents = [...history, { role: 'user', parts: [{ text: newMessage }] }];
     const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
          tools: tools,
        },
     });

     const functionCalls = response.functionCalls?.map(fc => ({ name: fc.name, args: fc.args })) || null;

     return {
         text: response.text || null,
         functionCalls: functionCalls,
     };
  } catch (error) {
    console.error("Error chatting with Gemini:", error);
    return { text: "I'm sorry, I encountered an error. Please try again.", functionCalls: null };
  }
};