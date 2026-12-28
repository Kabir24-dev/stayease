export default {
  routes: [
    {
      method: 'POST',
      path: '/auth/google-mobile',
      handler: 'google-auth.login',
      config: { auth: false },
    },
  ],
};