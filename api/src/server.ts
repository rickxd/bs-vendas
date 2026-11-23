import cors from 'cors'
import express from 'express'
import { errorHandler } from './middlewares/error-handler.js'
import categoryRoutes from './routes/category.routes.js'
import orderRoutes from './routes/order.routes.js'
import productRoutes from './routes/product.routes.js'
import redeWebhookRoutes from './routes/rede-webhook.routes.js'

const app = express()
const PORT = 3000

app.use(cors())
app.use(express.json())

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
app.use('/orders', orderRoutes)
app.use('/webhooks/rede', redeWebhookRoutes)
app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`)
})
