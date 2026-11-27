# Integración MySQL para notificaciones

Estas pruebas son independientes de `npm test` y no cargan `.env` ni usan
`DATABASE_URL`. Solo aceptan `MYSQL_TEST_DATABASE_URL` y requieren que
`MYSQL_TEST_DATABASE_CONFIRM` coincida exactamente con el nombre de la base.
La base debe tener el prefijo `graffiart_test_`.

## Preparación manual

1. Crear manualmente una base MySQL exclusiva y vacía y un usuario MySQL
   exclusivo. Ambos deben comenzar con `graffiart_test_`; la base debe usar
   charset `utf8mb4` y collation `utf8mb4_0900_ai_ci`.
   Un administrador de MySQL puede usar esta plantilla, reemplazando los
   marcadores por valores elegidos y secretos provisionados fuera del repositorio:

   ```sql
   CREATE DATABASE `graffiart_test_<identificador>`
     CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
   CREATE USER 'graffiart_test_<identificador>'@'<host_autorizado>'
     IDENTIFIED BY '<secreto_provisionado>';
   GRANT SELECT, INSERT, DELETE, CREATE, REFERENCES
     ON `graffiart_test_<identificador>`.* TO 'graffiart_test_<identificador>'@'<host_autorizado>';
   ```

2. Proporcionar una URL y credenciales creadas exclusivamente para esa base;
   no copiar valores de `.env` ni usar la base `graffiart_new`.
3. En PowerShell, establecer las dos variables en la sesión actual. La
   confirmación debe ser exactamente el nombre incluido en la URL. La URL se
   solicita como entrada protegida para no imprimir la contraseña en pantalla:

   ```powershell
   $secureUrl = Read-Host "URL MySQL exclusiva de pruebas" -AsSecureString
   $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureUrl)
   try {
     $env:MYSQL_TEST_DATABASE_URL = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
   } finally {
     [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
     Remove-Variable secureUrl, pointer
   }
   $env:MYSQL_TEST_DATABASE_CONFIRM = Read-Host "Nombre exacto de la base de pruebas"
   ```

4. Después de revisar y aprobar la configuración, preparar el esquema:

   ```powershell
   npm --prefix backend run prepare:mysql-test
   ```

El preparador verifica que la base seleccionada coincida y esté vacía. Luego
crea una tabla mínima `usuario` (dependencia de la clave foránea) y ejecuta
directamente solo `1795700000000-CrearNotificaciones`. No invoca el runner
general de TypeORM ni procesa otras migraciones. No elimina tablas ni datos.

## Ejecución

Solo después de aprobar la URL y comprobar el esquema:

```powershell
npm --prefix backend run test:mysql-integration
```

La suite vuelve a verificar el nombre, las tres tablas esperadas y que estén
vacías antes de insertar fixtures. Al finalizar elimina únicamente filas con
IDs y claves registrados por cada prueba; elimina primero las lecturas por ID
o por el par de IDs padre, y luego las notificaciones y usuarios. No depende
de las cascadas probadas para limpiar.

Un cierre forzado del proceso puede impedir que se ejecuten los hooks de
limpieza. Para identificar residuos, inspeccionar primero con consultas de solo
lectura:

```sql
SELECT id, claveEvento FROM notificacion WHERE claveEvento LIKE 'mysql-test:%';
SELECT id FROM usuario WHERE id LIKE 'mysql-test:%';
SELECT l.id, l.notificacionId, l.administradorId
FROM notificacionlectura l
LEFT JOIN notificacion n ON n.id = l.notificacionId
WHERE l.notificacionId LIKE 'mysql-test:%'
   OR l.administradorId LIKE 'mysql-test:%'
   OR n.claveEvento LIKE 'mysql-test:%';
```

Revisar manualmente las filas encontradas antes de cualquier limpieza. La
preparación interrumpida tampoco borra tablas; inspeccionar el esquema aislado
antes de decidir cómo continuar.
