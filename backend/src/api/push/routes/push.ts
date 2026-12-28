export default {
  routes: [
    { method: 'POST', path: '/push/register', handler: 'push.register' },
    { method: 'POST', path: '/push/unregister', handler: 'push.unregister' },
  ],
};