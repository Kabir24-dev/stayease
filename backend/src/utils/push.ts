export async function sendPush(
  strapi: any, userId: number, title: string, body: string,
  url = '/bookings', params: Record<string, string> = {},
) {
  try {
    const user = await strapi.db.query('plugin::users-permissions.user')
      .findOne({ where: { id: userId } });
    if (!user?.pushToken) return strapi.log.warn('Push skipped: no token saved');

    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: user.pushToken, title, body, sound: 'default',
        channelId: 'default', data: { url, params },
      }),
    });
    strapi.log.info(`Push result: ${await res.text()}`);
  } catch (e: any) {
    strapi.log.error(`Push failed: ${e.message}`);
  }
}