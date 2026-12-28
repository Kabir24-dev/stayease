import type { Core } from '@strapi/strapi';

const HOTEL = 'api::hotel.hotel';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    strapi.documents.use(async (context, next) => {
      const actions = ['update', 'publish', 'unpublish', 'discardDraft', 'delete'];
      if (context.uid !== HOTEL || !actions.includes(context.action)) return next();

      const { documentId } = context.params as any;
      const imageIds = async (where: object): Promise<number[]> => {
        const rows = await strapi.db.query(HOTEL).findMany({ where, populate: ['image'] });
        return rows.map((r: any) => r.image?.id).filter(Boolean);
      };

      const before = await imageIds({ documentId });
      const result = await next();
      const stillUsed = await imageIds({});

      for (const id of new Set(before)) {
        if (stillUsed.includes(id)) continue;
        const user = await strapi.db.query('plugin::users-permissions.user')
          .findOne({ where: { avatar: { id } } });
        if (user) continue;
        const file = await strapi.db.query('plugin::upload.file').findOne({ where: { id } });
        if (file) await strapi.plugin('upload').service('upload').remove(file);
      }
      return result;
    });
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    const role = await strapi.db.query('plugin::users-permissions.role')
      .findOne({ where: { type: 'authenticated' } });
    const permissions = strapi.db.query('plugin::users-permissions.permission');

    for (const action of [
      'api::profile.profile.me',
      'api::profile.profile.update',
      'api::push.push.register',
      'api::push.push.unregister',
    ]) {
      const found = await permissions.findOne({ where: { action, role: role.id } });
      if (!found) await permissions.create({ data: { action, role: role.id } });
    }
  },
};