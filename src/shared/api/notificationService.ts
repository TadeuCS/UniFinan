// Service to handle Push Notifications via OneSignal
// Note: In a production environment, sensitive API calls should be done via Backend/Edge Functions
// For this MVP/Family App, we are calling the REST API directly.

// Accessing env from import.meta requires casting in some TS configurations
const env = (import.meta as any).env || {};
const ONESIGNAL_APP_ID = env.VITE_ONESIGNAL_APP_ID;
const ONESIGNAL_API_KEY = env.VITE_ONESIGNAL_API_KEY;

// Extend Window interface for OneSignal SDK
declare global {
  interface Window {
    OneSignal: any;
  }
}

interface NotificationPayload {
  headings: { en: string };
  contents: { en: string };
  include_external_user_ids?: string[]; // The partner's User ID
  included_segments?: string[]; // Targeting segments like 'All'
  data?: any; // Custom data to pass to the app
}

export const notificationService = {
  /**
   * Initializes the OneSignal SDK on the client side.
   * Should be called at the entry point of the application.
   */
  init() {
    if (!ONESIGNAL_APP_ID) {
        console.warn('OneSignal App ID not found in environment variables.');
        return;
    }

    window.OneSignal = window.OneSignal || [];
    
    // Prevent duplicate script injection
    if (document.getElementById('onesignal-sdk')) return;

    const script = document.createElement('script');
    script.id = 'onesignal-sdk';
    script.src = "https://cdn.onesignal.com/sdks/OneSignalSDK.js";
    script.async = true;
    script.onload = () => {
        window.OneSignal.push(() => {
            window.OneSignal.init({
                appId: ONESIGNAL_APP_ID,
                allowLocalhostAsSecureOrigin: true, // Helpful for dev
                notifyButton: {
                    enable: true,
                },
                promptOptions: {
                    slidedown: {
                        prompts: [
                            {
                                type: "push",
                                autoPrompt: true,
                                text: {
                                    actionMessage: "Ative as notificações para receber alertas de gastos e metas!",
                                    acceptButton: "Ativar",
                                    cancelButton: "Agora não"
                                }
                            }
                        ]
                    }
                }
            });
        });
    };
    document.head.appendChild(script);
  },

  /**
   * Identifies the current user in OneSignal to enable targeted notifications.
   */
  identifyUser(userId: string) {
      if (window.OneSignal) {
          window.OneSignal.push(() => {
              window.OneSignal.setExternalUserId(userId);
          });
      }
  },

  /**
   * Sends a push notification to a specific user (Partner)
   */
  async sendToUser(userId: string, title: string, message: string, data?: any) {
    if (!ONESIGNAL_APP_ID || !ONESIGNAL_API_KEY) {
      console.warn("OneSignal credentials missing");
      return;
    }

    const payload: NotificationPayload = {
      headings: { en: title },
      contents: { en: message },
      include_external_user_ids: [userId],
      data: data
    };

    await this._sendRequest(payload);
  },

  /**
   * Broadcast a message to all users
   */
  async broadcast(title: string, message: string, data?: any) {
    if (!ONESIGNAL_APP_ID || !ONESIGNAL_API_KEY) return;

    const payload: NotificationPayload = {
        headings: { en: title },
        contents: { en: message },
        included_segments: ['All'],
        data: data
    };

    await this._sendRequest(payload);
  },

  /**
   * Internal helper to send request to OneSignal REST API
   */
  async _sendRequest(payload: NotificationPayload) {
      try {
        const response = await fetch('https://onesignal.com/api/v1/notifications', {
            method: 'POST',
            headers: {
            'Content-Type': 'application/json',
            'Authorization': `Basic ${ONESIGNAL_API_KEY}`
            },
            body: JSON.stringify({
            app_id: ONESIGNAL_APP_ID,
            ...payload
            })
        });

        const result = await response.json();
        console.log('OneSignal API Result:', result);
      } catch (error) {
        console.error('OneSignal API Error:', error);
      }
  }
};