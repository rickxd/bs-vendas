import cors from 'cors'
import 'dotenv/config'
import express from 'express'
import { errorHandler } from './middlewares/error-handler.js'
import authRoutes from './routes/auth.routes.js'
import categoryRoutes from './routes/category.routes.js'
import customerAddressRoutes from './routes/customer-address.routes.js'
import melhorEnvioRoutes from './routes/melhor-envio.routes.js'
import orderRoutes from './routes/order.routes.js'
import productRoutes from './routes/product.routes.js'
import redeWebhookRoutes from './routes/rede-webhook.routes.js'
import { getFrontendOrigin } from './utils/security-config.js'
import adminAuthRoutes from './routes/admin-auth.routes.js'
import productionBatchRoutes from './routes/production-batch.routes.js'
import adminOrderRoutes from './routes/admin-order.routes.js'

const app = express()
const PORT = 3000

const frontendOrigin = getFrontendOrigin()
app.use(
  cors({
    origin: frontendOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Checkout-Token'],
  }),
)
app.use(express.json({ limit: '16kb' }))

app.get('/', (req, res) => {
  res.json({
    message: 'API Bryan Sports funcionando!',
  })
})

app.use('/categories', categoryRoutes)

// app.get('/health/db', async (_req, res) => {
//   try {
//     await prisma.$queryRaw`SELECT 1`

//     res.json({
//       message: 'Conexão com o PostgreSQL funcionando!',
//     })
//   } catch (error) {
//     console.error('Erro ao conectar ao banco:', error)

//     res.status(500).json({
//       message: 'Não foi possível conectar ao banco de dados.',
//     })
//   }
// })

app.use('/products', productRoutes)
app.use('/auth', authRoutes)
app.use('/account/addresses', customerAddressRoutes)
app.use('/orders', orderRoutes)
app.use('/webhooks/rede', redeWebhookRoutes)
app.use('/integrations/melhor-envio', melhorEnvioRoutes)
app.use('/admin/auth', adminAuthRoutes)
app.use('/admin/production', productionBatchRoutes)
app.use('/admin/orders', adminOrderRoutes)
app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`)
})
