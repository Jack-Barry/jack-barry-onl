import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  IS_TEST: { static: true },
  HEAP_API_KEY: { static: true },
  HEAP_APP_ID: { static: true },
  PUBLIC_HEAP_ID: { static: true, public: true }
});
