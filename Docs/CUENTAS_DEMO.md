# Cuentas de demostración de ServiGo

Creadas con `npm run seed:demo` (desde la raíz o desde `backend`). Quedan guardadas en MongoDB Atlas, base `servigo`.
El comando es idempotente: si lo ejecutas otra vez, no duplica nada.

**Contraseña de todas las cuentas:** `ServiGo2026`
(se puede cambiar antes de cargar los datos con `SERVIGO_DEMO_PASSWORD=...` en `backend/.env`).

En el login elige el **Tipo de usuario** correcto (Dueño de Empresa, Profesional o Cliente).

## Dueños y sus empresas

| Dueño | Correo | Empresa | Ciudad |
|---|---|---|---|
| Carlos Méndez | dueno.barberia@servigo.test | Barbería Estilo Urbano | Bogotá |
| Laura Gómez | duena.spa@servigo.test | Spa Armonía | Medellín |
| Jorge Herrera | dueno.gimnasio@servigo.test | PowerFit Gym | Cali |
| Ana Torres | duena.veterinaria@servigo.test | VetSalud Mascotas | Barranquilla |
| Ricardo Sánchez | dueno.clinica@servigo.test | Clínica Sonrisa & Salud | Bucaramanga |

## Profesionales (3 servicios cada uno = 30 servicios)

| Profesional | Correo | Empresa | Especialidad | Servicios |
|---|---|---|---|---|
| Andrés Ruiz | andres.ruiz@servigo.test | Barbería Estilo Urbano | Degradados y cortes modernos | Corte moderno, Degradado (fade), Diseño en cabello |
| Felipe Castro | felipe.castro@servigo.test | Barbería Estilo Urbano | Barba y afeitado clásico | Arreglo de barba, Afeitado con toalla caliente, Corte + barba |
| Daniela Rojas | daniela.rojas@servigo.test | Spa Armonía | Masajes terapéuticos | Masaje relajante, Masaje descontracturante, Piedras calientes |
| Valentina Ortiz | valentina.ortiz@servigo.test | Spa Armonía | Cuidado facial y uñas | Limpieza facial profunda, Manicure spa, Pedicure spa |
| Sebastián Mora | sebastian.mora@servigo.test | PowerFit Gym | Fuerza e hipertrofia | Entrenamiento personal, Valoración física, Entrenamiento funcional |
| Camila Vega | camila.vega@servigo.test | PowerFit Gym | Yoga y movilidad | Clase de yoga personalizada, Movilidad y estiramiento, Meditación guiada |
| Dra. Laura Gómez | laura.gomez.vet@servigo.test | VetSalud Mascotas | Medicina preventiva | Consulta veterinaria, Vacunación, Desparasitación |
| Dr. Carlos Pérez | carlos.perez.vet@servigo.test | VetSalud Mascotas | Cirugía y peluquería | Baño y peluquería, Control postoperatorio, Limpieza dental |
| Dra. Paula Díaz | paula.diaz@servigo.test | Clínica Sonrisa & Salud | Odontología estética | Limpieza dental, Blanqueamiento dental, Valoración odontológica |
| Dr. Mateo Gil | mateo.gil@servigo.test | Clínica Sonrisa & Salud | Rehabilitación deportiva | Sesión de fisioterapia, Terapia para dolor de espalda, Recuperación deportiva |

Cada profesional tiene días y horario de atención configurados, y una calificación de muestra
(se reemplaza automáticamente por la real cuando los clientes califiquen citas completadas).

## Clientes

| Cliente | Correo |
|---|---|
| Juan Pérez García | cliente.demo1@servigo.test |
| María López | cliente.demo2@servigo.test |
| Carlos Ramírez | cliente.demo3@servigo.test |

## Notas

- Todo lo que hagas con estas cuentas (reservas, nuevos profesionales, servicios, empresas) se guarda en la base de datos y se ve al instante en los demás paneles.
- También puedes registrar cuentas nuevas desde la pantalla de Registro; se guardan igual.
- Son cuentas de demostración: antes de entregar a producción, bórralas o cambia sus contraseñas.
