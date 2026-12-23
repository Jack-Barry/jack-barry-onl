import { IS_TEST } from '$app/env/private';

export const prerender = true;

export const load = async () => {
  const isTestEnv = IS_TEST.toLowerCase() === 'true';

  return {
    isTestEnv
  };
};
