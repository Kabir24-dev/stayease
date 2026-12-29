import { factories } from '@strapi/strapi';
import { sendPush } from '../../../utils/push';

const UID = 'api::booking.booking';

export default factories.createCoreController(UID, ({ strapi }) => {
  const owned = (ctx: any) => strapi.documents(UID).findFirst({
    filters: { documentId: ctx.params.id, user: { id: ctx.state.user.id } },
    populate: ['hotel'],
  }) as Promise<any>;

  const details = async (body: any, hotelId: string) => {
    const { checkIn, checkOut, guests } = body;
    if (typeof checkIn !== 'string' || typeof checkOut !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(checkIn) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(checkOut)) return null;
    if (Number.isNaN(Date.parse(checkIn)) || Number.isNaN(Date.parse(checkOut))) return null;
    if (new Date(checkIn).toISOString().slice(0, 10) !== checkIn ||
      new Date(checkOut).toISOString().slice(0, 10) !== checkOut) return null;
    const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000;
    if (!(nights >= 1) || !Number.isInteger(guests) || guests < 1 || guests > 4 || !hotelId) return null;
    const hotel: any = await strapi.documents('api::hotel.hotel')
      .findOne({ documentId: hotelId, status: 'published' });
    if (!hotel) return null;
    const totalPrice = (hotel.price + Math.max(0, guests - 3) * 150) * nights;
    return { checkIn, checkOut, guests, totalPrice };
  };

  const notify = (ctx: any, status: string, b: any) =>
    void sendPush(strapi, ctx.state.user.id, 'StayEase',
      `Booking ${status.toLowerCase()}: ${b.hotel?.name ?? 'your hotel'}`, '/booking-info', {
        id: b.documentId, status, hotel: b.hotel?.name ?? '', hotelId: b.hotel?.documentId ?? '',
        checkIn: b.checkIn, checkOut: b.checkOut,
        guests: String(b.guests), total: String(b.totalPrice),
      });

  return {
    async find(ctx) {
      const data = await strapi.documents(UID).findMany({
        filters: { user: { id: ctx.state.user.id } },
        populate: ['hotel'], sort: 'checkIn:asc',
      });
      return { data };
    },
    async create(ctx) {
      const body = (ctx.request as any).body?.data ?? {};
      const values = await details(body, body.hotel);
      if (!values) return ctx.badRequest('Check the dates, guests and hotel');
      const data = await strapi.documents(UID).create({
        data: { ...values, hotel: body.hotel, user: ctx.state.user.documentId } as any,
        populate: ['hotel'],
      });
      notify(ctx, 'Confirmed', data);
      return { data };
    },
    async update(ctx) {
      const booking = await owned(ctx);
      if (!booking || booking.cancelled) return ctx.notFound();
      const values = await details((ctx.request as any).body?.data ?? {}, booking.hotel?.documentId);
      if (!values) return ctx.badRequest('Check the dates and guests');
      const data = await strapi.documents(UID).update({
        documentId: ctx.params.id, data: values as any, populate: ['hotel'],
      });
      notify(ctx, 'Updated', data);
      return { data };
    },
    async delete(ctx) {
      const booking = await owned(ctx);
      if (!booking) return ctx.notFound();
      if (!booking.cancelled) {
        await strapi.documents(UID).update({ documentId: ctx.params.id, data: { cancelled: true } as any });
        notify(ctx, 'Cancelled', booking);
      }
      return { data: null };
    },
  };
});