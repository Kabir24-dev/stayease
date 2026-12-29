const UID = 'plugin::users-permissions.user';
const FILE = 'plugin::upload.file';
const HOTEL = 'api::hotel.hotel';

export default ({ strapi }: any) => {
  const users = () => strapi.db.query(UID);
  const getUser = (id: number) => users().findOne({ where: { id }, populate: ['avatar'] });

  // is this file used by a hotel or a different user?
  const usedElsewhere = async (fileId: number, userId: number) =>
    Boolean(
      (await users().findOne({ where: { avatar: { id: fileId }, id: { $ne: userId } } })) ||
      (await strapi.db.query(HOTEL).findOne({ where: { image: { id: fileId } } })),
    );

  const read = async (id: number) => {
    const u = await getUser(id);
    return {
      username: u.username,
      email: u.email,
      phone: u.phone ?? '',
      birthday: (u.birthday ?? '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3-$2-$1'),
      avatar: u.avatar?.formats?.small?.url ?? u.avatar?.url ?? '',
    };
  };

  return {
    async me(ctx: any) {
      ctx.body = await read(ctx.state.user.id);
    },
    async update(ctx: any) {
      const id = ctx.state.user.id;
      const body = ctx.request.body ?? {};
      const username = String(body.username ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const birthday = String(body.birthday ?? '').trim();
      const phone = String(body.phone ?? '').trim();

      if (username.length < 3) return ctx.badRequest('Name needs at least 3 characters');
      if (!/^\S+@\S+\.\S+$/.test(email)) return ctx.badRequest('Enter a valid email');
      if (phone && !/^\+?\d{10,13}$/.test(phone)) return ctx.badRequest('Enter a valid phone number');
      if (birthday && !/^\d{2}-\d{2}-\d{4}$/.test(birthday))
        return ctx.badRequest('Birthday must be DD-MM-YYYY');
      const iso = birthday.split('-').reverse().join('-');
      if (birthday && (!/^\d{4}-\d{2}-\d{2}$/.test(iso) ||
        Number.isNaN(Date.parse(iso)) ||
        new Date(iso).toISOString().slice(0, 10) !== iso))
        return ctx.badRequest('Invalid birthday');

      const taken = await users().findOne({
        where: { $or: [{ username }, { email }], id: { $ne: id } },
      });
      if (taken) return ctx.badRequest('Name or email is already taken');

      const newId = Number(body.avatar) || null;
      if (newId) {
        const file = await strapi.db.query(FILE).findOne({ where: { id: newId } });
        if (!file?.mime?.startsWith('image/') || (await usedElsewhere(newId, id)))
          return ctx.badRequest('This image cannot be used');
      }

      const oldId = (await getUser(id)).avatar?.id;

      await users().update({
        where: { id },
        data: {
          username, email,
          phone: phone || null,
          birthday: iso || null,
          ...(newId ? { avatar: newId } : {}),
        },
      });

      // remove the previous avatar from the database and the uploads folder
      if (newId && oldId && oldId !== newId && !(await usedElsewhere(oldId, id))) {
        const old = await strapi.db.query(FILE).findOne({ where: { id: oldId } });
        if (old) await strapi.plugin('upload').service('upload').remove(old);
      }

      ctx.body = await read(id);
    },
  };
};