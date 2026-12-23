export default {
  routes: [
    { method: 'GET', path: '/profile/me', handler: 'profile.me' },
    { method: 'PUT', path: '/profile/me', handler: 'profile.update' },
  ],
};