// Service to handle Push Notifications via OneSignal
// Note: In a production environment, sensitive API calls should be done via Backend/Edge Functions
// For this MVP/Family App, we are calling the REST API directly.

// Accessing env from import.meta requires casting in some TS configurations
const env = (import.meta as any).env || {};
const ONESIGNAL_APP_ID = env.VITE_ONESIGNAL_APP_ID;
const ONESIGNAL_API_KEY = env.VITE_ONESIGNAL_API_KEY;

interface NotificationPayload {
  headings: { en: string };
  contents: { en: string };
  include_external_user_ids?: string[]; // The partner's User ID
  include_player_ids?: string[];
  data?: any; // Custom data to pass to the app
}

export const notificationService = {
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
      console.log('Notification sent:', result);
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  },

  /**
   * Broadcast a message (e.g., "Budget exceeded")
   */
  async broadcast(title: string, message: string) {
    // Similar logic but targeting all segments or multiple users
  }
};