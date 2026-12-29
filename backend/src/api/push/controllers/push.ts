const UID = 'plugin::users-permissions.user';

export default ({ strapi }: any) => ({
  async register(ctx: any) {
    const token = String(ctx.request.body?.token ?? '');
    if (!/^Expo(nent)?PushToken\[.+\]$/.test(token)) {
      strapi.log.warn(`Rejected push token: "${token.slice(0, 20)}"`);
      return ctx.badRequest('Invalid token');
    }
    const users = strapi.db.query(UID);
    await users.updateMany({ where: { pushToken: token }, data: { pushToken: null } });
    await users.update({ where: { id: ctx.state.user.id }, data: { pushToken: token } });
    ctx.body = { ok: true };
  },

  async unregister(ctx: any) {
    await strapi.db.query(UID).updateMany({
      where: { id: ctx.state.user.id, pushToken: ctx.request.body?.token ?? '' },
      data: { pushToken: null },
    });
    ctx.body = { ok: true };
  },
});