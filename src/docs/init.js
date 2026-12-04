window.addEventListener('load', function () {
  window.ui = SwaggerUIBundle({
    url: '/openapi.json', dom_id: '#swagger-ui', deepLinking: true,
    validatorUrl: null, withCredentials: true, displayRequestDuration: true,
    defaultModelsExpandDepth: 1,
    requestInterceptor: function (request) {
      request.headers['X-Requested-With'] = 'fhdod';
      return request;
    },
  });
});
