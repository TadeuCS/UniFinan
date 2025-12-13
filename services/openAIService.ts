// Service to handle OpenAI API integrations
// NOTE: Sensitive API keys should be handled on the backend in production.
// This client-side implementation is for MVP/Demo purposes.

const OPENAI_API_KEY = (import.meta as any).env.VITE_OPENAI_API_KEY;

export const openAIService = {
  /**
   * Generates text based on a prompt using GPT models.
   */
  async generateText(prompt: string, systemContext: string = 'You are a helpful financial assistant.'): Promise<string> {
    if (!OPENAI_API_KEY) {
      console.warn('OpenAI API Key missing');
      return "Configuração de API da OpenAI pendente.";
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-4o", // Defaults to latest efficient model
          messages: [
            { role: "system", content: systemContext },
            { role: "user", content: prompt }
          ],
          temperature: 0.7
        })
      });

      const data = await response.json();
      
      if (data.error) {
          throw new Error(data.error.message);
      }
      
      return data.choices?.[0]?.message?.content || "";
    } catch (error) {
      console.error("OpenAI API Error:", error);
      return "Não foi possível comunicar com a IA.";
    }
  },

  /**
   * Analyzes an image (Base64) using GPT-4o Vision capabilities.
   * Useful for receipt scanning if Gemini is not available.
   */
  async analyzeImage(base64Image: string, promptText: string = "Analyze this image and extract relevant financial data."): Promise<string> {
      if (!OPENAI_API_KEY) {
        console.warn('OpenAI API Key missing');
        return "";
      }

      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
              model: "gpt-4o",
              messages: [
                {
                  role: "user",
                  content: [
                    { type: "text", text: promptText },
                    {
                      type: "image_url",
                      image_url: {
                        url: `data:image/jpeg;base64,${base64Image}`
                      }
                    }
                  ]
                }
              ],
              max_tokens: 500
            })
          });
    
          const data = await response.json();
          if (data.error) {
            console.error("OpenAI API Error:", data.error);
            return "";
          }
          return data.choices?.[0]?.message?.content || "";
      } catch (error) {
          console.error("OpenAI Vision Error:", error);
          return "";
      }
  }
};
