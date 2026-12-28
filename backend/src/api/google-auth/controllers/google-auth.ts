import { OAuth2Client } from 'google-auth-library';

const UID = 'plugin::users-permissions.user';
const google = new OAuth2Client();

export default ({ strapi }: any) => ({
  async login(ctx: any) {
    const { idToken } = ctx.request.body ?? {};
    if (!idToken) return ctx.badRequest('Google token is missing');

    let profile: any;
    try {
      const ticket = await google.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_WEB_CLIENT_ID,
      });
      profile = ticket.getPayload();
    } catch {
      return ctx.unauthorized('Invalid Google token');
    }
    if (!profile?.email || !profile.email_verified)
      return ctx.unauthorized('Google email is not verified');

    const email = profile.email.toLowerCase();
    const users = strapi.db.query(UID);
    let user = await users.findOne({ where: { email } });

    if (user && user.provider !== 'google')
      return ctx.badRequest('This email has a password account. Log in with your password.');

    if (!user) {
      const role = await strapi.db.query('plugin::users-permissions.role')
        .findOne({ where: { type: 'authenticated' } });
      const base = (profile.name || email.split('@')[0]).trim();
      let username = base.length >= 3 ? base : `${base}user`;
      if (await users.findOne({ where: { username } }))
        username = `${username} ${Date.now().toString().slice(-5)}`;

      user = await users.create({
        data: { username, email, provider: 'google', confirmed: true, blocked: false, role: role.id },
      });
    }
    if (user.blocked) return ctx.unauthorized('This account is blocked');

    const jwt = strapi.plugin('users-permissions').service('jwt').issue({ id: user.id });
    ctx.body = { jwt, user: { id: user.id, username: user.username, email: user.email } };
  },
});