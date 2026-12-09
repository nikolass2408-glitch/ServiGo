
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 15,
  duration: '10s',
};

const BASE_URL = 'http://localhost:3000/api';

export default function () {
  const timestamp = Date.now();

  const payload = JSON.stringify({
    nombre: `Usuario_${__VU}_${__ITER}`,
    username: `usuario_${__VU}_${__ITER}_${timestamp}`,
    email: `usuario_${__VU}_${__ITER}_${timestamp}@test.com`,
    password: 'ServiGo123!',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(
    `${BASE_URL}/registro/`,
    payload,
    params
  );

  check(res, {
    'Usuario registrado (200 o 201)': (r) =>
      r.status === 200 || r.status === 201,
  });

  if (res.status >= 400) {
    console.log(`ERROR HTTP: ${res.status}`);
    console.log(`RESPUESTA: ${res.body}`);
  }

  sleep(1);
}
