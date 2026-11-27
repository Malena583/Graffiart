require('dotenv').config();
const express = require('express');
const cors = require('cors');
const materialRoutes = require('./src/routes/material.routes');
const authRoutes = require('./src/routes/auth.routes');
const usuarioRoutes = require('./src/routes/usuario.routes');
const disenoRoutes = require('./src/routes/diseno.routes');
const carritoRoutes = require('./src/routes/carrito.routes');
const gabineteRoutes = require('./src/routes/gabinete.routes');
const categoriaRoutes = require('./src/routes/categoria.routes');
const productoRoutes = require('./src/routes/producto.routes');
const tamanoRoutes = require('./src/routes/tamano.routes');
const colorRoutes = require('./src/routes/Color.routes');
const inventarioRoutes = require('./src/routes/inventario.routes');
const pedidoRoutes = require('./src/routes/pedido.routes');
const notificacionRoutes = require('./src/routes/notificacion.routes');
const categoriasAccesoriosRoutes = require('./src/routes/categoriasAccesorios.routes');
const accesoriosRoutes = require('./src/routes/accesorios.routes');
const categoriasComponentesRoutes = require('./src/routes/categoriasComponentes.routes');
const componentesPCRoutes = require('./src/routes/componentesPC.routes');
const posicionesMontajeDisenoRoutes = require('./src/routes/posicionesMontajeDiseno.routes');
const configuradorRoutes = require('./src/routes/configurador.routes');
const { initDataSource } = require('./src/lib/data-source');

const app = express();

app.use(cors());
app.use(express.json({ limit: '7mb' }));

app.get('/', (req, res) => {
  res.json({ ok: true, message: 'API GraffiArt funcionando' });
});

app.use('/api/categorias', categoriaRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/tamanos', tamanoRoutes);
app.use('/api/colores', colorRoutes);
app.use('/api/materiales', materialRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/disenos', disenoRoutes);
app.use('/api/carrito', carritoRoutes);
app.use('/api/gabinetes', gabineteRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/notificaciones', notificacionRoutes);
app.use('/api/categorias-accesorios', categoriasAccesoriosRoutes);
app.use('/api/accesorios', accesoriosRoutes);
app.use('/api/categorias-componentes', categoriasComponentesRoutes);
app.use('/api/componentes-pc', componentesPCRoutes);
app.use('/api/disenos-gabinete', posicionesMontajeDisenoRoutes);
app.use('/api/configurador', configuradorRoutes);

const PORT = process.env.PORT || 3000;
initDataSource()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('No se pudo conectar a la base de datos:', error.message);
    process.exit(1);
  });
