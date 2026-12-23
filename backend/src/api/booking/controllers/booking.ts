import { factories } from '@strapi/strapi';

const UID = 'api::booking.booking';
const INCLUDED_GUESTS = 3;
const EXTRA_GUEST_FEE = 150;

export default factories.createCoreController(UID, ({ strapi }) => {
  const owned = (ctx: any) => strapi.documents(UID).findFirst({
    filters: { documentId: ctx.params.id, user: { id: ctx.state.user.id } },
    populate: ['hotel'],
  }) as Promise<any>;

  const details = async (body: any, hotelId: string) => {
    const { checkIn, checkOut, guests } = body;
    const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000;
    if (!(nights >= 1) || !Number.isInteger(guests) || guests < 1 || guests > 4 || !hotelId) return null;

    const hotel: any = await strapi.documents('api::hotel.hotel').findOne({ documentId: hotelId });
    if (!hotel) return null;

    const extra = Math.max(0, guests - INCLUDED_GUESTS);
    const totalPrice = (hotel.price + extra * EXTRA_GUEST_FEE) * nights;
    return { checkIn, checkOut, guests, totalPrice };
  };

  return {
    async find(ctx) {
      const data = await strapi.documents(UID).findMany({
        filters: { user: { id: ctx.state.user.id } },
        populate: ['hotel'],
        sort: 'checkIn:asc',
      });
      return { data };
    },
    async create(ctx) {
      const body = (ctx.request as any).body?.data ?? {};
      const values = await details(body, body.hotel);
      if (!values) return ctx.badRequest('Check the dates, guests and hotel');
      const data = await strapi.documents(UID).create({
        data: { ...values, hotel: body.hotel, user: ctx.state.user.documentId } as any,
      });
      return { data };
    },
    async update(ctx) {
      const booking = await owned(ctx);
      if (!booking) return ctx.notFound();
      const values = await details((ctx.request as any).body?.data ?? {}, booking.hotel?.documentId);
      if (!values) return ctx.badRequest('Check the dates and guests');
      const data = await strapi.documents(UID).update({ documentId: ctx.params.id, data: values as any });
      return { data };
    },
    async delete(ctx) {
      if (!(await owned(ctx))) return ctx.notFound();
      await strapi.documents(UID).delete({ documentId: ctx.params.id });
      return { data: null };
    },
  };
});