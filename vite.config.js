import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import weatherHandler from './api/weather.js';

function localWeatherFunction() {
  return {
    name: 'local-weather-function',
    configureServer(server) {
      server.middlewares.use('/api/weather', (request, response, next) => {
        request.query = Object.fromEntries(new URL(request.url ?? '/', 'http://localhost').searchParams.entries());

        const vercelResponse = {
          setHeader: response.setHeader.bind(response),
          status(code) {
            response.statusCode = code;
            return this;
          },
          json(body) {
            response.end(JSON.stringify(body));
            return this;
          },
        };

        Promise.resolve(weatherHandler(request, vercelResponse)).catch(next);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const serverEnv = loadEnv(mode, process.cwd(), '');
  if (!process.env.OPENWEATHER_API_KEY && serverEnv.OPENWEATHER_API_KEY) {
    process.env.OPENWEATHER_API_KEY = serverEnv.OPENWEATHER_API_KEY;
  }

  return {
    plugins: [react(), localWeatherFunction()],
    test: {
      environment: 'happy-dom',
      setupFiles: ['./src/test/setup.js'],
      clearMocks: true,
      restoreMocks: true,
    },
  };
});
